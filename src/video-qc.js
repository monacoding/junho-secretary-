// 유튜브 업로드 전 3단 자동 검수(QC) 게이트 — #11 숫자오독·자막싱크 사고 재발 방지.
// 완성 mp4 하나를 받아 ①기술(ffprobe/ffmpeg 필터) ②내레이션(STT 대조+싱크) ③시각(claude vision) 검수 후
// pass/fail + 사유 목록을 <영상이름>.qc-report.json 으로 영상 옆에 저장한다.
//
// CLI: node src/video-qc.js <video.mp4> [script.json]
//   script.json: { "script": [{ "say":"...", "cap":"..." }, ...] | "전체 대본 문자열", "captions": [{text,start,end}, ...] }
import "./config.js";
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { join, dirname, basename } from "node:path";
import { transcribeAudioTimed } from "./transcribe.js";
import { runClaudeJson, WORKER_MODEL } from "./claude-agent.js";

const TARGET_W = 1080, TARGET_H = 1920, TARGET_FPS = 30;
const SHORTS_TARGET_MIN = 21, SHORTS_TARGET_MAX = 35, SHORTS_HARD_CAP = 180;
const AV_SYNC_TOL = 0.2;
const LUFS_TARGET = -14, LUFS_TOL = 2;
const CAPTION_SYNC_TOL = 0.4;
const SILENCE_MIN = 1.5;
const BLACK_MAX = 0.3;   // 이보다 긴 블랙프레임만 결함으로 본다(컷 전환 순간 검은틱은 제외)
const FREEZE_MIN = 1.0;  // 정지 판정 최소 지속시간
const CLIP_FAIL_DB = -0.3, CLIP_WARN_DB = -3;
const UNSAFE_BOTTOM_PX = 480, UNSAFE_RIGHT_PX = 140; // 쇼츠 UI(제목/버튼)에 가려지는 영역
const CUT_GAP_WARN = 5.5; // 초 — 컷 전환 없이 이보다 오래 정적이면 리텐션 저하 위험(베스트프랙티스 권고, fail은 아님)
const SCENE_THRESHOLD = 0.35;

function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 128 * 1024 * 1024 });
  return { code: r.status, out: r.stdout || "", err: r.stderr || "" };
}

function qcReportPath(videoPath) {
  const dir = dirname(videoPath);
  const base = basename(videoPath).replace(/\.[^.]+$/, "");
  return join(dir, `${base}.qc-report.json`);
}

function readQCReport(videoPath) {
  const p = qcReportPath(videoPath);
  if (!existsSync(p)) return null;
  try { return JSON.parse(readFileSync(p, "utf8")); } catch { return null; }
}

// ── ffprobe ──────────────────────────────────────────────────────────
function ffprobeInfo(videoPath) {
  const r = run("ffprobe", ["-v", "error", "-print_format", "json", "-show_streams", "-show_format", videoPath]);
  const j = JSON.parse(r.out || "{}");
  const v = (j.streams || []).find((s) => s.codec_type === "video");
  const a = (j.streams || []).find((s) => s.codec_type === "audio");
  let fps = null;
  if (v?.r_frame_rate) {
    const [n, d] = v.r_frame_rate.split("/").map(Number);
    fps = d ? n / d : n;
  }
  return {
    width: v?.width ?? null,
    height: v?.height ?? null,
    fps,
    vcodec: v?.codec_name ?? null,
    acodec: a?.codec_name ?? null,
    vDuration: v?.duration != null ? Number(v.duration) : null,
    aDuration: a?.duration != null ? Number(a.duration) : null,
    formatDuration: j.format?.duration != null ? Number(j.format.duration) : null,
  };
}

// ── ffmpeg 필터 출력 파싱 ────────────────────────────────────────────
function parseBlack(text) {
  const re = /black_start:\s*([\d.]+)\s+black_end:\s*([\d.]+)\s+black_duration:\s*([\d.]+)/g;
  const out = []; let m;
  while ((m = re.exec(text))) out.push({ start: +m[1], end: +m[2], duration: +m[3] });
  return out;
}
function parseFreeze(text) {
  const starts = [...text.matchAll(/freeze_start:\s*([\d.]+)/g)].map((m) => +m[1]);
  const durs = [...text.matchAll(/freeze_duration:\s*([\d.]+)/g)].map((m) => +m[1]);
  const ends = [...text.matchAll(/freeze_end:\s*([\d.]+)/g)].map((m) => +m[1]);
  return starts.map((s, i) => ({ start: s, duration: durs[i] ?? null, end: ends[i] ?? null }));
}
function parseSilence(text) {
  const starts = [...text.matchAll(/silence_start:\s*(-?[\d.]+)/g)].map((m) => +m[1]);
  const pairs = [...text.matchAll(/silence_end:\s*(-?[\d.]+)\s*\|\s*silence_duration:\s*([\d.]+)/g)]
    .map((m) => ({ end: +m[1], duration: +m[2] }));
  return starts.map((s, i) => ({ start: s, end: pairs[i]?.end ?? null, duration: pairs[i]?.duration ?? null }));
}
function parsePeakDb(text) {
  const vals = [...text.matchAll(/Peak level dB:\s*(-?[\d.]+|-inf)/gi)].map((m) => (m[1] === "-inf" ? -Infinity : +m[1]));
  return vals.length ? Math.max(...vals) : null;
}
function parseLoudnorm(text) {
  const m = text.match(/\{\s*"input_i"[\s\S]*?\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch { return null; }
}
function parseSceneCuts(text) {
  return [...text.matchAll(/pts_time:([\d.]+)/g)].map((m) => +m[1]);
}

// 컷 페이싱 검수 — 3~5초마다 시각적 전환이 있어야 리텐션에 유리하다(쇼핑 숏폼 베스트프랙티스).
// 정지 이미지(Ken Burns) 세그먼트는 장면 점수가 낮게 잡혀 컷으로 안 걸릴 수 있으므로 fail 이 아닌 warning.
function pacingCheck(videoPath, duration) {
  const warnings = [], checks = [];
  const out = run("ffmpeg", ["-v", "info", "-i", videoPath, "-vf", `select='gt(scene,${SCENE_THRESHOLD})',showinfo`, "-an", "-f", "null", "-"]).err;
  const cuts = parseSceneCuts(out);
  checks.push({ name: "scene_cuts", value: cuts.length, detail: cuts });
  const bounds = [0, ...cuts, duration];
  let maxGap = 0, maxGapAt = 0;
  for (let i = 1; i < bounds.length; i++) {
    const gap = bounds[i] - bounds[i - 1];
    if (gap > maxGap) { maxGap = gap; maxGapAt = bounds[i - 1]; }
  }
  checks.push({ name: "max_static_gap_sec", value: +maxGap.toFixed(2) });
  if (maxGap > CUT_GAP_WARN)
    warnings.push(`컷 전환 없이 ${maxGap.toFixed(1)}s 정적 구간 발생(${maxGapAt.toFixed(1)}s~) — 3~5초 페이싱 권장`);
  return { pass: true, fails: [], warnings, checks };
}

// ── ① 기술 검수 ──────────────────────────────────────────────────────
function technicalChecks(videoPath) {
  const fails = [], warnings = [], checks = [];
  const info = ffprobeInfo(videoPath);

  checks.push({ name: "resolution", value: `${info.width}x${info.height}` });
  if (info.width !== TARGET_W || info.height !== TARGET_H)
    fails.push(`해상도 ${info.width}x${info.height} (요구: ${TARGET_W}x${TARGET_H})`);

  checks.push({ name: "fps", value: info.fps });
  if (info.fps == null || Math.round(info.fps) !== TARGET_FPS)
    fails.push(`프레임레이트 ${info.fps}fps (요구: ${TARGET_FPS}fps)`);

  checks.push({ name: "codec", value: `${info.vcodec}/${info.acodec}` });
  if (info.vcodec !== "h264") fails.push(`비디오 코덱 ${info.vcodec} (요구: h264)`);
  if (info.acodec !== "aac") fails.push(`오디오 코덱 ${info.acodec} (요구: aac)`);

  const dur = info.formatDuration ?? 0;
  checks.push({ name: "duration_sec", value: dur });
  if (dur > SHORTS_HARD_CAP) fails.push(`길이 ${dur.toFixed(1)}s — 쇼츠 한도(${SHORTS_HARD_CAP}s) 초과`);
  else if (dur < SHORTS_TARGET_MIN || dur > SHORTS_TARGET_MAX)
    warnings.push(`길이 ${dur.toFixed(1)}s — 목표(${SHORTS_TARGET_MIN}~${SHORTS_TARGET_MAX}s) 벗어남`);

  if (info.vDuration != null && info.aDuration != null) {
    const diff = Math.abs(info.vDuration - info.aDuration);
    checks.push({ name: "av_sync_diff_sec", value: diff });
    if (diff > AV_SYNC_TOL) fails.push(`영상/오디오 길이 차 ${diff.toFixed(2)}s (허용 ${AV_SYNC_TOL}s)`);
  } else {
    warnings.push("영상/오디오 개별 길이를 읽지 못해 A/V 길이차 확인 생략");
  }

  const blackOut = run("ffmpeg", ["-v", "info", "-i", videoPath, "-vf", "blackdetect=d=0.3:pix_th=0.10", "-an", "-f", "null", "-"]).err;
  const blacks = parseBlack(blackOut).filter((b) => b.duration > BLACK_MAX);
  checks.push({ name: "blackdetect", value: blacks.length, detail: blacks });
  if (blacks.length) fails.push(`의도치 않은 블랙프레임 ${blacks.length}건 (예: ${blacks[0].start}s~${blacks[0].end}s, ${blacks[0].duration}s)`);

  const freezeOut = run("ffmpeg", ["-v", "info", "-i", videoPath, "-vf", `freezedetect=n=-60dB:d=${FREEZE_MIN}`, "-an", "-f", "null", "-"]).err;
  const freezes = parseFreeze(freezeOut);
  checks.push({ name: "freezedetect", value: freezes.length, detail: freezes });
  if (freezes.length) fails.push(`정지 프레임 ${freezes.length}건 (예: ${freezes[0].start}s, ${freezes[0].duration ?? "?"}s)`);

  const silenceOut = run("ffmpeg", ["-v", "info", "-i", videoPath, "-af", `silencedetect=noise=-30dB:d=${SILENCE_MIN}`, "-vn", "-f", "null", "-"]).err;
  const silences = parseSilence(silenceOut);
  checks.push({ name: "silencedetect", value: silences.length, detail: silences });
  if (silences.length) fails.push(`내레이션 구간 ${SILENCE_MIN}s 이상 침묵 ${silences.length}건 (예: ${silences[0].start}s~${silences[0].end}s)`);

  const peakDb = parsePeakDb(run("ffmpeg", ["-v", "info", "-i", videoPath, "-af", "astats=metadata=0", "-f", "null", "-"]).err);
  checks.push({ name: "peak_db", value: peakDb });
  if (peakDb != null) {
    if (peakDb >= CLIP_FAIL_DB) fails.push(`오디오 클리핑 위험 — 피크 ${peakDb.toFixed(2)}dB (0dBFS 근접)`);
    else if (peakDb >= CLIP_WARN_DB) warnings.push(`오디오 피크 ${peakDb.toFixed(2)}dB — 클리핑 여유 적음`);
  }

  const loud = parseLoudnorm(run("ffmpeg", ["-v", "info", "-i", videoPath, "-af", `loudnorm=I=${LUFS_TARGET}:TP=-1.5:LRA=11:print_format=json`, "-f", "null", "-"]).err);
  let lufs = null;
  if (loud) {
    lufs = parseFloat(loud.input_i);
    checks.push({ name: "integrated_lufs", value: lufs });
    if (Number.isFinite(lufs) && Math.abs(lufs - LUFS_TARGET) > LUFS_TOL)
      fails.push(`통합 라우드니스 ${lufs.toFixed(1)} LUFS (목표 ${LUFS_TARGET}±${LUFS_TOL})`);
  } else {
    warnings.push("loudnorm 측정 실패 — 라우드니스 확인 못 함");
  }

  const pacing = pacingCheck(videoPath, dur);
  checks.push(...pacing.checks);
  warnings.push(...pacing.warnings);

  return { pass: fails.length === 0, fails, warnings, checks, info, lufs, peakDb };
}

// ── ② 내레이션 검수(STT 대조 + 숫자/가격) ───────────────────────────
function normalizeForCompare(s) {
  return (s || "").replace(/[^\p{L}\p{N}%]/gu, "").toLowerCase();
}
function bigrams(s) {
  const n = normalizeForCompare(s);
  const out = new Set();
  for (let i = 0; i < n.length - 1; i++) out.add(n.slice(i, i + 2));
  if (!out.size && n) out.add(n);
  return out;
}
function textOverlapRatio(a, b) {
  const A = bigrams(a), B = bigrams(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return inter / Math.max(A.size, B.size);
}
// "4700원" "85%" "3165개" 처럼 숫자+단위 토큰 추출 (콤마 제거)
function extractNumberTokens(s) {
  const out = [];
  const re = /(\d[\d,]*\.?\d*)\s*(원|%|퍼센트|개|명|번|년|월|일|시|분|초)?/g;
  let m;
  while ((m = re.exec(s || ""))) {
    const num = m[1].replace(/,/g, "");
    if (num.length) out.push(num + (m[2] === "퍼센트" ? "%" : m[2] || ""));
  }
  return out;
}

// STT 는 "만원" 단위 숫자를 "1만 470원"/"5천 5백 88개"처럼 자릿수를 나눠 표기하기도 하고,
// "사만 9000원"처럼 앞자리만 한글 숫자단어(사=4)로 적기도 한다("49000원"이 STT에서 "사만 9000원"으로
// 나와 대본과 다르다고 오탐 FAIL 난 사고, #12 듀라텍스 쿨매트). 만/천/백/십 바로 앞에 밀착한 한글
// 숫자단어(일~구)를 숫자로 먼저 치환해두면 아래 기존 로직이 그대로 이어붙여 환산한다.
const KOREAN_DIGIT = { 일: 1, 이: 2, 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9 };
function normalizeKoreanDigitUnits(s) {
  return (s || "").replace(/[일이삼사오육칠팔구](?=만|천|백|십)/g, (ch) => String(KOREAN_DIGIT[ch]));
}
// 순우리말 수관형사("두 개", "세 명")는 한자어 숫자(일/이/삼...)와 별개 어휘라 KOREAN_DIGIT 로 안 잡힌다
// — "2개"를 정확히 "두 개"로 발음(맞는 한국어 발화)했는데도 오독으로 오탐 FAIL 나던 사고 재발 방지.
const NATIVE_KOREAN_DIGIT = { 한: 1, 두: 2, 세: 3, 네: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10 };
function extractNativeKoreanCountTokens(s) {
  const out = [];
  const re = /(한|두|세|네|다섯|여섯|일곱|여덟|아홉|열)\s*(개|명|번|살|마리|병|잔|권|대|장|송이)/g;
  let m;
  while ((m = re.exec(s || ""))) out.push(String(NATIVE_KOREAN_DIGIT[m[1]]) + m[2]);
  return out;
}
function extractKoreanUnitNumberTokens(rawS) {
  const s = normalizeKoreanDigitUnits(rawS);
  const unitVal = { 만: 10000, 천: 1000, 백: 100, 십: 10 };
  const out = [];
  const re = /((?:\d+\s*(?:만|천|백|십)?\s*){2,})(원|%|퍼센트|개|명|번|년|월|일|시|분|초)/g;
  let m;
  while ((m = re.exec(s || ""))) {
    let total = 0;
    const partRe = /(\d+)\s*(만|천|백|십)?/g;
    let p;
    while ((p = partRe.exec(m[1]))) {
      const num = parseInt(p[1], 10);
      if (Number.isNaN(num)) continue;
      total += p[2] ? num * unitVal[p[2]] : num;
    }
    out.push(String(total) + (m[2] === "퍼센트" ? "%" : m[2]));
  }
  return out;
}
function scriptExpectedText(script) {
  if (Array.isArray(script)) return script.map((s) => s.cap || s.say || s.text || "").join(" ");
  return String(script || "");
}
function scriptExpectedNumbers(script) {
  const nums = [];
  if (Array.isArray(script)) {
    for (const seg of script) nums.push(...extractNumberTokens(seg.cap || seg.say || seg.text || ""));
  } else {
    nums.push(...extractNumberTokens(String(script || "")));
  }
  return [...new Set(nums)];
}

function extractAudio(videoPath, outPath) {
  run("ffmpeg", ["-y", "-v", "error", "-i", videoPath, "-vn", "-acodec", "libmp3lame", "-q:a", "2", outPath]);
}

async function narrationCheck(videoPath, script, dir) {
  const fails = [], warnings = [], checks = [];
  const audioPath = join(dir, "_qc-audio.mp3");
  extractAudio(videoPath, audioPath);
  if (!existsSync(audioPath)) {
    fails.push("오디오 추출 실패 — 내레이션 검수 불가");
    return { pass: false, fails, warnings, checks, stt: null };
  }
  const buf = readFileSync(audioPath);
  const stt = await transcribeAudioTimed(buf, { filename: "audio.mp3", mimeType: "audio/mpeg" });
  try { rmSync(audioPath); } catch {}

  if (!stt.ok) {
    fails.push(`받아쓰기 실패: ${stt.message}`);
    return { pass: false, fails, warnings, checks, stt: null };
  }
  checks.push({ name: "stt_text", value: stt.text });

  if (script) {
    const expectedFull = scriptExpectedText(script);
    const overlap = textOverlapRatio(stt.text, expectedFull);
    checks.push({ name: "text_overlap_ratio", value: overlap });
    if (overlap < 0.5) fails.push(`내레이션-대본 불일치(유사도 ${(overlap * 100).toFixed(0)}%) — STT: "${stt.text.slice(0, 100)}"`);
    else if (overlap < 0.7) warnings.push(`내레이션-대본 유사도 낮음(${(overlap * 100).toFixed(0)}%) — 확인 권장`);

    const expectedNumbers = scriptExpectedNumbers(script);
    const sttNumbers = [...extractNumberTokens(stt.text), ...extractKoreanUnitNumberTokens(stt.text), ...extractNativeKoreanCountTokens(stt.text)];
    checks.push({ name: "expected_numbers", value: expectedNumbers });
    checks.push({ name: "stt_numbers", value: sttNumbers });
    const missing = expectedNumbers.filter((n) => {
      const bare = n.replace(/(원|%|퍼센트|개|명|번|년|월|일|시|분|초)$/, "");
      return !sttNumbers.some((s) => s.startsWith(bare));
    });
    if (missing.length) fails.push(`숫자/가격 오독 의심 — 대본 "${missing.join(", ")}" 이(가) 받아쓰기에서 확인 안 됨(TTS 오독 가능성)`);
  } else {
    warnings.push("대본 미제공 — 내레이션-대본 대조/숫자 검수 생략(전사 텍스트만 확보)");
  }

  return { pass: fails.length === 0, fails, warnings, checks, stt };
}

// ── ②-2 자막 싱크 검수(단어 타임스탬프 vs 캡션 표시구간) ────────────
function syncCheck(stt, captions) {
  const fails = [], warnings = [], checks = [];
  if (!captions || !captions.length) {
    warnings.push("캡션 타이밍 매니페스트 없음 — 자막 싱크 정밀검수(0.4s 오차 판정) 생략. 매니페스트는 제작 파이프라인이 함께 저장해야 검수 가능.");
    return { pass: true, fails, warnings, checks, skipped: true };
  }
  if (!stt?.words?.length) {
    warnings.push("STT 단어 타임스탬프 없음 — 자막 싱크 검수 생략");
    return { pass: true, fails, warnings, checks, skipped: true };
  }
  // captions 는 시간순으로 정렬돼 있다는 전제하에 커서를 앞으로만 이동시키며 매칭한다.
  // 예전엔 ±1.5s 창에서 무조건 가장 이른 단어를 집었는데, 캡션 두 개가 인접하면 그 창이 겹쳐
  // 직전 캡션의 단어를 이번 캡션의 발화로 오인해 존재하지 않는 어긋남을 만들어냈다.
  let cursor = 0;
  for (const cap of captions) {
    let best = null, bestIdx = -1;
    for (let i = cursor; i < stt.words.length; i++) {
      const w = stt.words[i];
      if (w.start < cap.start - 1.5) continue;
      if (w.start > cap.end + 1.5) break;
      if (best === null || Math.abs(w.start - cap.start) < Math.abs(best.start - cap.start)) { best = w; bestIdx = i; }
    }
    if (!best) { warnings.push(`캡션 "${cap.text}"(${cap.start}s) 근처에서 대응 발화를 못 찾음`); continue; }
    const err = Math.abs(best.start - cap.start);
    checks.push({ caption: cap.text, capStart: cap.start, spokenStart: best.start, errorSec: +err.toFixed(3) });
    if (err > CAPTION_SYNC_TOL) fails.push(`자막 싱크 어긋남 — "${cap.text}" 표시 ${cap.start}s vs 실제 발화 ${best.start}s (오차 ${err.toFixed(2)}s > ${CAPTION_SYNC_TOL}s)`);
    cursor = bestIdx + 1;
  }
  return { pass: fails.length === 0, fails, warnings, checks };
}

// ── ③ 시각 검수(claude vision) ───────────────────────────────────────
function frameTimestamps(duration, captions) {
  if (captions && captions.length) {
    return captions
      .map((c) => Math.min(Math.max((c.start + c.end) / 2, 0.2), duration - 0.2))
      .filter((t, i, arr) => arr.indexOf(t) === i)
      .slice(0, 8);
  }
  const n = 4, out = [];
  for (let i = 1; i <= n; i++) out.push((duration * i) / (n + 1));
  return out;
}

async function visualCheck(videoPath, duration, captions, dir) {
  const fails = [], warnings = [], checks = [];
  const times = frameTimestamps(duration, captions);
  const framesDir = join(dir, "_qc-frames");
  mkdirSync(framesDir, { recursive: true });

  for (let i = 0; i < times.length; i++) {
    const t = times[i];
    const framePath = join(framesDir, `frame-${i}.jpg`);
    run("ffmpeg", ["-y", "-v", "error", "-ss", String(t), "-i", videoPath, "-frames:v", "1", framePath]);
    if (!existsSync(framePath)) { warnings.push(`${t.toFixed(1)}s 프레임 추출 실패`); continue; }

    const prompt = `쇼츠 세로 영상(1080x1920)의 ${t.toFixed(1)}초 지점 프레임을 검수한다. 이 이미지 파일을 Read 도구로 열어서 봐: ${framePath}

판정 기준(모두 이 프레임 기준):
1. 화면 하단에서 위로 ${UNSAFE_BOTTOM_PX}px 구간은 유튜브 쇼츠 UI(제목·설명·구독버튼)에 가려지는 안전하지 않은 영역이다. 자막이나 중요 텍스트가 이 영역을 침범하는가?
2. 화면 우측 ${UNSAFE_RIGHT_PX}px 구간은 좋아요/댓글/공유 버튼에 가려진다. 중요 텍스트·그래픽이 이 영역을 침범하는가?
3. 자막(있다면) 글자가 화면 밖으로 잘리지 않고 온전히 보이는가?
4. 전반적으로 텍스트가 읽기 쉬운가(대비·크기·겹침 문제 없는가)?

다른 설명 없이 이 JSON 형식으로만 답해:
{"safeZoneOk": true|false, "textCutOff": true|false, "readable": true|false, "issues": "문제 있으면 한 줄 설명(한국어), 없으면 빈 문자열"}`;

    let r = await runClaudeJson(prompt, { model: WORKER_MODEL, timeoutMs: 150000 });
    if (!r.ok) r = await runClaudeJson(prompt, { model: WORKER_MODEL, timeoutMs: 150000 }); // 일시 타임아웃 대비 1회 재시도
    if (!r.ok) { fails.push(`${t.toFixed(1)}s — 시각 검수 인프라 오류로 판정 불가(안전하게 실패 처리): ${r.error}`); continue; }
    const d = r.data || {};
    checks.push({ t: +t.toFixed(2), frame: framePath, ...d });
    if (d.safeZoneOk === false) fails.push(`${t.toFixed(1)}s — 자막/텍스트가 쇼츠 UI 안전영역 침범: ${d.issues || ""}`);
    if (d.textCutOff === true) fails.push(`${t.toFixed(1)}s — 자막 글자 잘림: ${d.issues || ""}`);
    if (d.readable === false) fails.push(`${t.toFixed(1)}s — 가독성 문제: ${d.issues || ""}`);
  }
  return { pass: fails.length === 0, fails, warnings, checks };
}

// ── 종합 실행 ────────────────────────────────────────────────────────
// script: 대본(문자열 또는 [{say,cap}] 배열) / captions: [{text,start,end}](영상 전체 타임라인, 초)
export async function runVideoQC({ videoPath, script = null, captions = null, outDir = null } = {}) {
  if (!existsSync(videoPath)) throw new Error(`영상 없음: ${videoPath}`);
  const dir = outDir || dirname(videoPath);
  mkdirSync(dir, { recursive: true });

  const technical = technicalChecks(videoPath);
  const narration = await narrationCheck(videoPath, script, dir);
  const sync = syncCheck(narration.stt, captions);
  const duration = technical.info.formatDuration || 0;
  const visual = await visualCheck(videoPath, duration, captions, dir);

  const fails = [...technical.fails, ...narration.fails, ...sync.fails, ...visual.fails];
  const warnings = [...technical.warnings, ...narration.warnings, ...sync.warnings, ...visual.warnings];
  const pass = fails.length === 0;

  const report = {
    video: videoPath,
    generatedAt: new Date().toISOString(),
    pass,
    fails,
    warnings,
    sections: {
      technical: { pass: technical.pass, fails: technical.fails, warnings: technical.warnings, checks: technical.checks },
      narration: { pass: narration.pass, fails: narration.fails, warnings: narration.warnings, checks: narration.checks, sttText: narration.stt?.text || null },
      sync: { pass: sync.pass, fails: sync.fails, warnings: sync.warnings, checks: sync.checks, skipped: !!sync.skipped },
      visual: { pass: visual.pass, fails: visual.fails, warnings: visual.warnings, checks: visual.checks },
    },
  };

  const reportPath = qcReportPath(videoPath);
  writeFileSync(reportPath, JSON.stringify(report, null, 2));
  return { report, reportPath };
}

// ── 업로드 재시도+보고 오케스트레이션 ────────────────────────────────
// rebuild(): QC 실패 시 재렌더할 콜백(주어지면 최대 maxRetries 회 재시도). 최종 실패 시 업로드 보류하고 텔레그램 보고만.
export async function qcGateAndUpload({ videoPath, thumbPath, meta, script = null, captions = null, rebuild = null, maxRetries = 2, notify = true } = {}) {
  let attempt = 0, report;
  for (;;) {
    ({ report } = await runVideoQC({ videoPath, script, captions }));
    if (report.pass || attempt >= maxRetries || !rebuild) break;
    attempt++;
    await rebuild();
  }
  if (!report.pass) {
    if (notify) await notifyQCFailure(videoPath, report, attempt);
    return { uploaded: false, report };
  }
  const { uploadVideo } = await import("./youtube-upload.js");
  const upload = await uploadVideo({ videoPath, thumbPath, meta });
  return { uploaded: true, report, upload };
}

async function notifyQCFailure(videoPath, report, attempts) {
  const { config } = await import("./config.js");
  const { sendLong } = await import("./telegram.js");
  const raw = (process.env.SECRETARY_PUSH_CHAT_IDS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const ids = raw.length ? raw : config.telegramAllowedChatIds;
  const head = `QC 미통과 — 업로드 보류\n"${videoPath}"\n재시도 ${attempts}회 후에도 실패`;
  const body = `\n\n사유:\n${report.fails.map((f) => `- ${f}`).join("\n")}` +
    (report.warnings.length ? `\n\n경고:\n${report.warnings.map((w) => `- ${w}`).join("\n")}` : "");
  const msg = head + body;
  if (!config.telegramBotToken || !ids.length) {
    console.error("[video-qc] 텔레그램 미설정 — 콘솔에만 보고\n" + msg);
    return;
  }
  for (const id of ids) await sendLong(id, msg);
}

export { qcReportPath, readQCReport, parseSceneCuts };

// ── CLI ──────────────────────────────────────────────────────────────
async function main() {
  const [videoPath, scriptFile] = process.argv.slice(2);
  if (!videoPath) {
    console.error("사용: node src/video-qc.js <video.mp4> [script.json]");
    process.exit(1);
  }
  let script = null, captions = null;
  if (scriptFile) {
    const data = JSON.parse(readFileSync(scriptFile, "utf8"));
    script = data.script ?? data;
    captions = data.captions ?? null;
  }
  const { report, reportPath } = await runVideoQC({ videoPath, script, captions });
  console.log(JSON.stringify(report, null, 2));
  console.log(`\n리포트 저장: ${reportPath} — ${report.pass ? "PASS" : "FAIL"}`);
  process.exit(report.pass ? 0 : 1);
}
if (import.meta.url === `file://${process.argv[1]}`) main();
