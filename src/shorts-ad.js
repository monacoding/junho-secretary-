// 쇼츠 광고 빌더 — Pexels 무료 스톡(9:16) + 한국어 TTS 내레이션 + 자막 번인 → 세로 광고 영상 조립.
// 크레딧 안 드는 양산용. 세그먼트는 { q(스톡 검색어) | img(제품 이미지 URL), say(내레이션), cap(자막 오버라이드) }.
// say 에는 숫자를 반드시 한글로 풀어 쓴다("4700원" 금지 → "사천칠백 원") — ElevenLabs 가 아라비아 숫자를
// 자릿수 오독(전화번호처럼 한 글자씩 읽는 등)하는 사고가 있었다. 화면에는 숫자 표기가 더 잘 읽히므로,
// say 와 화면 자막이 달라야 하는 세그먼트만 cap 에 원래 숫자 표기 문장을 넣는다(생략 시 say 그대로 자막에 씀).
// 가격·리뷰·CTA 등 구매결정 구간(보통 훅 이후 절반)에는 q(범용 Pexels 검색) 대신 clip/img(제품이 실제로
// 화면에 있는 소스)를 우선한다 — 훅이 약속한 제품이 지갑을 여는 순간 화면에서 사라지면 신뢰 이탈+알고리즘
// 페널티가 겹친다(#12 듀라텍스 쿨매트 사고: 가격·CTA 14초 구간이 전부 제품 무관 스톡컷이었음).
import "./config.js";
import { ttsTimed } from "./tts-timed.js";
import { execFileSync, spawnSync } from "node:child_process";
import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const FONT = "/System/Library/Fonts/AppleSDGothicNeo.ttc";
const W = 1080, H = 1920;
const TEMPO = 1.12; // 살짝 빠르게 — 쇼츠는 늘어지면 바로 이탈
// 세그먼트 끝 여운(초). 0.12 였을 땐 여유가 실측 절단폭(최대 34ms)을 겨우 넘는 수준이라 말끝이
// 반복적으로 잘렸다 — 자음 받침이 날아가 "툭툭 끊기는" 체감을 만든다. 넉넉히 잡고 남는 건 무음.
const TAIL_PAD = 0.25;
const FETCH_TIMEOUT_MS = 15000;
// loudnorm 목표는 -14 였는데 뒤에 거는 alimiter(limit=0.55, #13 클리핑 재발 방지용 안전판)가 매번
// 일정하게 라운드니스를 깎아 실측 결과가 -16.0~-16.8대로 QC 목표(-14±2, 허용 하한 -16) 밑으로 반복
// 미달했다(#26·#27·#28·#29 4편 연속 같은 항목 FAIL — 개별 영상이 아니라 구조 문제). alimiter의 피크
// 안전판(0.55)은 #13 클리핑 사고 재발 방지용이라 그대로 두고, 그 앞단 loudnorm 목표를 alimiter가
// 깎아낼 몫(~2.4dB)만큼 미리 높여 최종 결과가 -14 근처에 오게 보정한다.
const LOUDNORM_I = -11.5;

// 타임아웃 없는 fetch 는 API 가 무응답이면 buildSegment 전체가 무기한 멈춘다(유일한 안전판이 20분짜리
// 백그라운드 워치독 하나뿐이었음) — Pexels/이미지 다운로드마다 15초 제한을 걸어 조기에 실패시킨다.
async function fetchT(url, opts = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal });
  } catch (e) {
    if (e.name === "AbortError") throw new Error(`요청 시간초과(${FETCH_TIMEOUT_MS / 1000}초): ${url}`);
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

const sh = (cmd, args) => {
  try {
    return execFileSync(cmd, args, { stdio: ["ignore", "pipe", "pipe"] });
  } catch (e) {
    const tail = (e.stderr?.toString() || "").trim().split("\n").slice(-6).join("\n");
    throw new Error(`${cmd} 실패\n${tail}`);
  }
};

// mp4 링크 뽑기 — 세로, 1080 이상 중 가장 작은 것
const pickFile = (v) => {
  const files = (v.video_files || []).filter((f) => f.file_type === "video/mp4" && f.height >= 1080);
  files.sort((a, b) => a.height - b.height);
  return files[0]?.link || null;
};

// Pexels 영상 id 를 직접 지정할 때 — 검색에 맡기면 엉뚱한 영상이 걸린다.
async function brollById(id) {
  const r = await fetchT(`https://api.pexels.com/videos/videos/${id}`, {
    headers: { Authorization: process.env.PEXELS_API_KEY },
  });
  if (!r.ok) throw new Error(`Pexels ${id} 조회 실패 (${r.status})`);
  const link = pickFile(await r.json());
  if (!link) throw new Error(`Pexels ${id}: 쓸 만한 화질 없음`);
  return link;
}

// Pexels 세로 스톡 영상 1개 찾기 → mp4 링크. used 에 담긴 영상 id 는 건너뛴다(중복 방지).
async function findBroll(query, minSec = 3, used = new Set()) {
  const key = process.env.PEXELS_API_KEY;
  const r = await fetchT(
    `https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}&per_page=20&orientation=portrait`,
    { headers: { Authorization: key } }
  );
  const d = await r.json();
  for (const v of d.videos || []) {
    if (v.duration < minSec) continue;
    if (used.has(v.id)) continue; // 다른 검색어가 같은 영상을 물어오는 일이 잦다
    const files = (v.video_files || []).filter((f) => f.file_type === "video/mp4" && f.height >= 1080);
    files.sort((a, b) => a.height - b.height);
    if (files[0]) {
      used.add(v.id);
      return files[0].link;
    }
  }
  return null;
}

// URL 이면 받아오고, 로컬 경로면 그대로 쓴다.
async function download(src, out) {
  if (!/^https?:\/\//.test(src)) return src;
  const r = await fetchT(src);
  const buf = Buffer.from(await r.arrayBuffer());
  writeFileSync(out, buf);
  return out;
}

// loudnorm 1차 측정(JSON) — 싱글패스는 TP 제약 때문에 짧은 대사 위주 오디오에서 목표(-14 LUFS)에
// 못 미쳐(-16.5~-16.8대) 매번 QC FAIL 하는 사고가 반복됐다(#26~#28, 3편 연속 같은 항목 재현 — 개별
// 영상 문제가 아니라 파이프라인 구조 문제). 2패스(measured_* 값을 넣어 linear 적용)로 바꿔도 TP=-1.5가
// 여전히 병목이었다(measured_tp가 이미 -1대라 목표 게인을 걸면 TP 제약에 걸려 게인이 깎임, -16.5→-16.4로
// 거의 안 움직임). 최종 피크 안전판은 뒤에 거는 alimiter(level=false, limit=0.55)가 이미 맡고 있으므로
// loudnorm 자체의 TP는 -0.5로 풀어 게인을 더 확보하고, 진짜 클리핑 방지는 alimiter에 맡긴다.
function measureLoudness(listFile) {
  const r = spawnSync("ffmpeg", ["-f", "concat", "-safe", "0", "-i", listFile,
    "-af", `loudnorm=I=${LOUDNORM_I}:TP=-0.5:LRA=11:print_format=json`, "-f", "null", "-"], { encoding: "utf8" });
  const text = r.stderr || "";
  const start = text.lastIndexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("loudnorm 측정 실패: JSON 파싱 불가\n" + text.slice(-500));
  return JSON.parse(text.slice(start, end + 1));
}

// mp3 길이(초)
const durationOf = (f) =>
  parseFloat(sh("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim());

// 자막 escape (ffmpeg drawtext)
const esc = (s) => s.replace(/\\/g, "\\\\").replace(/:/g, "\\:").replace(/'/g, "’").replace(/,/g, "\\,");

// 한 줄이 화면을 넘지 않게 어절 단위로 접는다(drawtext 는 자동 줄바꿈이 없다).
function wrap(text, maxChars = 13) {
  const out = [];
  let line = "";
  for (const w of text.split(" ")) {
    if (line && (line + " " + w).length > maxChars) { out.push(line); line = w; }
    else line = line ? line + " " + w : w;
  }
  if (line) out.push(line);
  return out.join("\n");
}

// cap(표기용 자막) 텍스트를 say 청크의 실제 발화 길이(초) 비율로 나눈다.
// 예전엔 어절 개수 단순 n등분이었는데, say(숫자를 한글로 푼 문장)와 cap(아라비아 숫자 표기)은
// 세그먼트마다 어절 수 분포가 달라(가격 발화 구간이 짧고 할인율 구간이 길거나 그 반대) 등분 위치가
// 실제 발화 내용과 어긋나는 사고가 있었다(예: 가격을 말하는 순간 화면엔 할인율 자막이 뜸).
// say 청크는 ttsTimed 가 준 실제 타임스탬프(end-start)를 갖고 있으니, 그 길이 비율대로 cap 단어를
// 배분하면 "이 구간에서 실제로 어떤 내용을 말했는지"에 훨씬 가깝게 맞아떨어진다.
function splitByDuration(text, chunks) {
  const words = text.trim().split(/\s+/);
  const weights = chunks.map((c) => Math.max(c.end - c.start, 0.01));
  const total = weights.reduce((a, b) => a + b, 0);
  const out = [];
  let idx = 0;
  for (let i = 0; i < chunks.length; i++) {
    const isLast = i === chunks.length - 1;
    const count = isLast ? words.length - idx : Math.round((words.length * weights[i]) / total);
    const slice = words.slice(idx, idx + count);
    out.push(slice.join(" "));
    idx += slice.length;
  }
  return out;
}

// 자막 필터 — 발화 타임스탬프에 맞춰 청크별로 켜고 끈다. 대사와 자막이 어긋나지 않게.
function capFilter(chunks, hot) {
  const color = hot ? "yellow" : "white";
  const size = hot ? 70 : 62;
  return chunks
    .map(({ text: raw, start, end }) => {
      const text = wrap(raw);
      const s = (start / TEMPO).toFixed(2);
      const e = (end / TEMPO + 0.12).toFixed(2);
      // y=h-720 — hot(2줄, fontsize 70) 캡션의 박스 하단이 h-620 기준으론 세이프존(하단 480px, y>h-480)을
      // 30px 침범하는 실측 결함이 있었다(#12 QC 시각검수 사고, vision 판정은 이 실제 침범은 놓치고 다른
      // 프레임에서 오탐했다 — 좌표 추정이 노이즈가 있어 신뢰 불가, 기하학적으로 여유를 둬야 함).
      return `drawtext=fontfile='${FONT}':text='${esc(text)}':fontcolor=${color}:fontsize=${size}:box=1:boxcolor=black@0.7:boxborderw=24:x=(w-text_w)/2:y=h-720:enable='between(t,${s},${e})'`;
    })
    .join(",");
}

// 같은 상품 사진이라도 컷마다 카메라를 다르게 — 안 그러면 정지화면처럼 보인다.
// 줌/팬 속도는 세그먼트 프레임 수에 맞춰 동적으로 계산한다 — 예전엔 고정 속도(0.0018/프레임, 1.6px/프레임)라
// 세그먼트가 ~4초를 넘으면 줌/팬이 목표치에 먼저 도달해 남은 구간이 완전 정지화면으로 남았다(freezedetect
// FAIL 사고, #12 가격/CTA 구간처럼 내레이션이 길어 세그먼트가 5~7초로 늘어날 때 발생). 속도를 프레임 수로
// 나눠 항상 세그먼트 끝에서야 목표치에 도달하게 하면 길이에 상관없이 움직임이 끝까지 이어진다.
function kenBurns(frames) {
  const zoomStep = (0.22 / frames).toFixed(6);
  const panRange = W * (1 - 1 / 1.18);
  const panStep = (panRange / frames).toFixed(4);
  return [
    { z: `min(zoom+${zoomStep},1.22)`, x: `iw/2-(iw/zoom/2)`, y: `ih/2-(ih/zoom/2)` },            // 중앙 줌인
    { z: `if(eq(on,0),1.22,max(zoom-${zoomStep},1.0))`, x: `iw/2-(iw/zoom/2)`, y: `ih/2-(ih/zoom/2)` }, // 줌아웃
    { z: `1.18`, x: `on*${panStep}`, y: `ih/2-(ih/zoom/2)` },                                     // 좌→우 팬
    { z: `1.18`, x: `(iw-iw/zoom)-on*${panStep}`, y: `ih/2-(ih/zoom/2)` },                        // 우→좌 팬
  ];
}

// 세그먼트 하나 → 자막·내레이션 입힌 9:16 클립
async function buildSegment(seg, i, dir, used, imgTurn) {
  const mp3 = join(dir, `seg${i}.mp3`);
  const { chunks, duration } = await ttsTimed(seg.say, mp3);
  // 예전엔 dur = mp3컨테이너길이/TEMPO + 0.12 였는데, 세그마다 말끝이 13~34ms씩 실제로 잘렸다
  // (실측: 16-comet 8세그 전부, 배속 후 필요 5.924s vs 실제 세그 오디오 5.901s). 원인은 두 가지가
  // 겹친 것 — ①mp3 컨테이너 duration 은 인코더 패딩을 포함해 발화 끝과 일치하지 않고 ②atempo 출력이
  // 계산값보다 짧게 끝나는데 `-t dur` 가 그 지점에서 그냥 잘라버려 무음 대신 말끝이 날아갔다.
  // 발화가 실제로 끝나는 시각은 ElevenLabs alignment 의 마지막 타임스탬프(duration)가 정확하므로
  // 그걸 기준으로 잡고(컨테이너 길이와 큰 쪽을 택해 안전하게), 뒤에 말끝 여운을 넉넉히 둔다.
  // 아래 af 의 apad 와 짝이다 — 모자란 만큼은 무음으로 채워지므로 `-t` 가 잘라도 말은 안 잘린다.
  const speechEnd = Math.max(duration || 0, durationOf(mp3)) / TEMPO;
  const dur = speechEnd + TAIL_PAD;

  // cap 이 있으면 자막 문구만 교체(예: TTS는 "사천칠백 원", 화면은 "4700원").
  // 타이밍(start/end)은 say 를 발화한 ttsTimed 청크 그대로 쓴다 — say 로 실제 소리를 낸 시점이 기준.
  const capChunks = seg.cap
    ? splitByDuration(seg.cap, chunks).map((text, gi) => ({ text, start: chunks[gi].start, end: chunks[gi].end }))
    : chunks;

  const out = join(dir, `seg${i}.mp4`);
  const cap = capFilter(capChunks, seg.hot);
  // apad: 오디오가 dur 보다 짧으면 무음으로 채운다. `-t dur` 가 자르는 건 무음뿐이 되고,
  // 비디오와 오디오 길이가 세그 단위로 정확히 일치해 합본에서 어긋남이 누적되지 않는다(#13 대책 유지).
  const af = `[1:a]atempo=${TEMPO},apad[a]`;

  if (seg.img) {
    const img = await download(seg.img, join(dir, `img${i}.jpg`));
    const frames = Math.ceil(dur * 30);
    const kb = kenBurns(frames)[imgTurn % 4];
    // 상품 사진은 대개 정사각/가로 → 크롭하면 잘림. 흰 배경 9:16 캔버스에 얹고 카메라를 움직인다.
    sh("ffmpeg", ["-y", "-loop", "1", "-i", img, "-i", mp3,
      "-filter_complex",
      // 병을 위로 올려 배치 — 가운데 두면 하단 자막이 라벨을 가린다.
      `[0:v]scale=${W}:${Math.round(H * 0.62)}:force_original_aspect_ratio=decrease,` +
      `pad=${W}:${H}:(ow-iw)/2:180:white,` +
      `zoompan=z='${kb.z}':x='${kb.x}':y='${kb.y}':d=${frames}:s=${W}x${H}:fps=30,${cap}[v];${af}`,
      "-map", "[v]", "-map", "[a]", "-t", String(dur),
      "-c:v", "libx264", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-ar", "44100", out]);
  } else if (seg.clip) {
    // grok ref2v 등으로 미리 생성해둔 로컬 연출 클립. 반복 재생(loop)하면 부자연스러운 개그 컷이 튀므로
    // narration이 클립 원본보다 길면 마지막 프레임을 정지 연장해 채운다.
    // 처음엔 tpad(stop_mode=clone) 뒤에 zoompan(d=1)으로 정지 연장 구간에 미세한 연속 줌을 걸었는데,
    // 줌 폭을 0.06→0.20(img 세그 kenBurns 수준)까지 올려도 freezedetect가 계속 FAIL 냈다(#12 seg0
    // 재발, 실측해보니 tpad 클론 프레임 뒤에 zoompan을 이으면 프레임간 픽셀 변화가 사실상 0으로 뭉개짐
    // — 원인 불명, tpad+zoompan 조합 자체가 안 먹힘). tpad 대신, 이미 freezedetect를 통과하는 img
    // 세그와 완전히 같은 경로(정지 이미지를 loop 1로 읽어 zoompan)로 꼬리를 별도 생성해 concat 으로
    // 붙이는 방식으로 교체 — 검증된 경로 재사용이라 더 확실하다.
    const clipDur = durationOf(seg.clip);
    const tailDur = dur - clipDur;
    if (tailDur > 0.05) {
      const lastFrame = join(dir, `lastframe${i}.jpg`);
      sh("ffmpeg", ["-y", "-sseof", "-0.1", "-i", seg.clip, "-frames:v", "1", lastFrame]);
      const tailFrames = Math.ceil(tailDur * 30);
      const kb = kenBurns(tailFrames)[0];
      // 입력이 3개(clip=0, lastFrame=1, mp3=2)라 세그먼트 공통 af([1:a] 기준)를 못 쓴다 — mp3가 2번.
      sh("ffmpeg", ["-y", "-i", seg.clip, "-loop", "1", "-i", lastFrame, "-i", mp3,
        "-filter_complex",
        `[0:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},fps=30,trim=duration=${clipDur},setpts=PTS-STARTPTS[main];` +
        `[1:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},` +
        `zoompan=z='${kb.z}':x='${kb.x}':y='${kb.y}':d=${tailFrames}:s=${W}x${H}:fps=30[tail];` +
        `[main][tail]concat=n=2:v=1:a=0,${cap}[v];[2:a]atempo=${TEMPO},apad[a]`,
        "-map", "[v]", "-map", "[a]", "-t", String(dur),
        "-c:v", "libx264", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-ar", "44100", out]);
    } else {
      sh("ffmpeg", ["-y", "-i", seg.clip, "-i", mp3,
        "-filter_complex",
        `[0:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},fps=30,${cap}[v];${af}`,
        "-map", "[v]", "-map", "[a]", "-t", String(dur),
        "-c:v", "libx264", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-ar", "44100", out]);
    }
  } else {
    const url = seg.vid ? await brollById(seg.vid) : await findBroll(seg.q, Math.min(dur, 8), used);
    if (!url) throw new Error(`스톡 없음: ${seg.q}`);
    const raw = join(dir, `raw${i}.mp4`);
    await download(url, raw);
    sh("ffmpeg", ["-y", "-stream_loop", "-1", "-i", raw, "-i", mp3,
      "-filter_complex",
      `[0:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},fps=30,${cap}[v];${af}`,
      "-map", "[v]", "-map", "[a]", "-t", String(dur),
      "-c:v", "libx264", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-ar", "44100", out]);
  }
  // 자막 표시구간(로컬, TEMPO 반영 전)도 함께 반환 — QC 싱크 검수용 캡션 매니페스트를 만드는 데 쓴다.
  return { out, dur, capChunks };
}

// 세그먼트들 → 완성 쇼츠 mp4 경로
export async function buildShortsAd(segs, { outDir, name }) {
  const dir = join(outDir, name);
  mkdirSync(dir, { recursive: true });

  const clips = [];
  const captions = []; // {text,start,end} — 완성 영상 전체 타임라인 기준(초), QC 자막싱크 검수용
  let globalOffset = 0;
  const used = new Set(); // 이미 쓴 Pexels 영상 id
  let imgTurn = 0;
  for (let i = 0; i < segs.length; i++) {
    const { out: clip, dur, capChunks } = await buildSegment(segs[i], i, dir, used, imgTurn);
    clips.push(clip);
    for (const c of capChunks) {
      // capFilter 와 동일한 TEMPO 변환(s=start/TEMPO, e=end/TEMPO+0.12)을 전역 타임라인으로 옮긴다.
      captions.push({
        text: c.text,
        start: +(globalOffset + c.start / TEMPO).toFixed(3),
        end: +(globalOffset + c.end / TEMPO + 0.12).toFixed(3),
      });
    }
    globalOffset += dur;
    if (segs[i].img) imgTurn++;
    console.log(`  세그 ${i + 1}/${segs.length} 완료`);
  }

  const listFile = join(dir, "concat.txt");
  writeFileSync(listFile, clips.map((c) => `file '${c.split("/").pop()}'`).join("\n"));

  const out = join(outDir, `${name}.mp4`);
  // TTS 원음이 유튜브 정규화 기준(-14 LUFS)보다 한참 조용해(-23~-24대) 최종 합본에서 loudnorm 으로 끌어올린다.
  // loudnorm 싱글패스는 TP(-1.5) 목표를 근사치로만 맞춰 세그먼트가 짧으면(쇼츠 특성상 25~30초) 실제
  // 샘플피크가 0dBFS 근처까지 남는 사고가 있었다(#12 QC 클리핑 FAIL) — alimiter 를 안전판으로 뒤에 건다.
  // alimiter 는 기본값 level=true(auto level)라 리미팅 후 출력을 입력 레벨에 맞춰 재정규화해버려서
  // limit 설정 자체가 무력화되는 사고가 있었다(#12 재발 원인, 피크가 다시 0dBFS 근처로 돌아옴) —
  // level=false 로 auto-normalize 를 꺼야 limit 이 실제로 걸린다. 거기다 AAC 재인코딩이 리미팅된 PCM
  // 피크보다 더 튀어오르는 오버슈트가 있는데(라우드 트랜지언트에서 코덱 링잉), limit=0.80(≈-1.9dB)으로도
  // 실측 오버슈트가 예상(0.3~1dB)보다 커서(-1.9dB→최종 -0.73dB, 약 1.2dB 오버슈트) 목표(-1dBFS 이하)를
  // 못 맞춘 재발 사례가 있었다(#12) — limit 을 0.72(≈-2.85dB)로 더 낮춰 그 오버슈트를 감안하고도
  // 최종 피크가 -1dBFS 아래 남게 여유를 둔다.
  // 세그먼트마다 video(-t dur, 30fps 프레임 단위)와 audio(atempo, 44100Hz 샘플 단위) 컷 지점이
  // 서로 다른 격자에 반올림되어 최소 프레임/샘플만큼씩 어긋난다 — 8세그 합본에서 최대 200ms대까지
  // 누적되어 QC av_sync_diff_sec(허용 0.2s) FAIL 사고가 있었다(#13). -shortest 로 더 짧은 스트림에
  // 맞춰 끝을 잘라내면 무음/정지프레임 꼬리만 잘리므로 체감 손실 없이 어긋남을 없앨 수 있다.
  // limit=0.72(#12) 로도 #13에서 최종 피크 +1.26dBFS(진짜 클리핑) 재발 — 세그먼트 내용(단어 수·트랜지언트)에
  // 따라 AAC 오버슈트 폭이 매번 달라 고정 여유로는 못 막는다. 0.55(-5.2dB)로 더 낮춰 여유를 키운다.
  const m = measureLoudness(listFile);
  const loudnorm = `loudnorm=I=${LOUDNORM_I}:TP=-0.5:LRA=11:linear=true:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}`;
  sh("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", listFile,
    "-af", `${loudnorm},alimiter=limit=0.55:level=false,apad`,
    "-c:v", "libx264", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-ar", "44100", "-shortest", out]);

  writeFileSync(join(outDir, `${name}.captions.json`), JSON.stringify(captions, null, 2));
  return out;
}

export { splitByDuration };
