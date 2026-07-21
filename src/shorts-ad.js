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
// 굵은 자막을 원하지만 이 ffmpeg 빌드는 drawtext 에 fontindex 가 없고(ttc 안의 Bold 를 못 고름),
// fontconfig 로 style=Bold 를 넘기면 한글이 두부(□)로 깨진다 — 실측 확인. 대신 검은 외곽선(borderw)을
// 두껍게 줘서 획을 굵혀 읽히게 한다.
const W = 1080, H = 1920;
const TEMPO = 1.12; // 살짝 빠르게 — 쇼츠는 늘어지면 바로 이탈
// 세그먼트 끝 여운(초) — 말끝이 잘리지 않게 두는 최소한의 무음.
// TTS 가 뱉는 mp3 는 끝에 이미 0.25~0.3초 무음을 달고 오는데, 예전엔 그 위에 TAIL_PAD 0.25 를
// 또 얹고 다음 세그 앞무음(~0.06)까지 붙어 장면 전환마다 0.5~0.63초 정적이 생겼다(실측 #48 전 구간).
// 이제 발화 구간을 실측해 앞뒤 무음을 잘라내고 여기 값만 남긴다 → 전환 공백 약 0.2초.
const TAIL_PAD = 0.1;
// 잘라낼 때 발화에 붙여 남기는 여유(초). 무음 판정이 자음 끝을 살짝 먹는 걸 감안한 안전폭.
const HEAD_KEEP = 0.03;
const TAIL_KEEP = 0.08;
// 자막 박스 여백(세로|가로)과, 자막 밑변이 앉을 화면 하단 기준선(px).
// 500 = 쇼츠 UI 세이프존(하단 480px) 바로 위. 밑변 기준이라 줄 수가 늘어도 세이프존을 안 침범한다.
const BOX_PAD_Y = 16, BOX_PAD_X = 34;
const CAPTION_BOTTOM = 500;
const FETCH_TIMEOUT_MS = 15000;
// loudnorm 목표는 -14 였는데 뒤에 거는 alimiter(limit=0.55, #13 클리핑 재발 방지용 안전판)가 매번
// 일정하게 라운드니스를 깎아 실측 결과가 -16.0~-16.8대로 QC 목표(-14±2, 허용 하한 -16) 밑으로 반복
// 미달했다(#26·#27·#28·#29 4편 연속 같은 항목 FAIL — 개별 영상이 아니라 구조 문제). alimiter의 피크
// 안전판(0.55)은 #13 클리핑 사고 재발 방지용이라 그대로 두고, 그 앞단 loudnorm 목표를 alimiter가
// 깎아낼 몫(~2.4dB)만큼 미리 높여 최종 결과가 -14 근처에 오게 보정한다.
const LOUDNORM_I = -11.5;
// 세그먼트 중간본의 오디오는 무압축(PCM)으로 둔다. 예전엔 세그마다 AAC 로 인코딩한 뒤 concat 으로
// 이어붙였는데, AAC 는 파일마다 앞쪽에 인코더 프라이밍(무음 패딩)이 붙어 이음매마다 미세한 틱이
// 생겼다(실측: 전환 지점에서 무음 판정이 한 번 끊겼다 다시 시작). 최종 합본에서 어차피 한 번
// 인코딩하므로 중간본은 PCM 이 낫다. mp4 는 PCM 을 표준으로 담지 못해 컨테이너는 mkv.
const SEG_AUDIO = ["-c:a", "pcm_s16le", "-ar", "44100"];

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

// 오디오 파일에서 실제 발화가 시작·끝나는 시각(초). TTS mp3 는 앞뒤에 무음을 달고 오는데,
// 컨테이너 길이만 보면 그 무음까지 "말"로 쳐서 세그먼트가 길어지고 전환마다 정적이 생긴다.
// silencedetect 로직: 파일 맨 앞에서 시작하는 무음 → 앞무음, 끝까지 이어지는 무음 → 꼬리무음.
// 임계값 -40dB. -45dB 로 낮춰봤더니 TTS 꼬리 무음의 잡음 바닥(약 -42dB)이 "무음"에 못 미쳐
// 아예 검출되지 않았고, 트리밍이 통째로 무력화됐다(실측: 전환 공백 0.43초 그대로).
// 검출 지점 뒤로 TAIL_KEEP+TAIL_PAD 만큼 여유가 남으므로 말끝이 잘릴 위험은 없다.
export function speechBounds(file, fallbackDur) {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", file,
    "-af", "silencedetect=n=-40dB:d=0.03", "-f", "null", "-"], { encoding: "utf8" });
  const log = r.stderr || "";
  const events = [];
  for (const m of log.matchAll(/silence_(start|end):\s*(-?[\d.]+)/g)) {
    events.push({ kind: m[1], t: parseFloat(m[2]) });
  }
  let start = 0;
  if (events[0]?.kind === "start" && events[0].t <= 0.02 && events[1]?.kind === "end") {
    start = events[1].t;
  }
  // 마지막 이벤트가 start 로 끝나면(닫히지 않은 무음) 그 지점부터 파일 끝까지가 꼬리무음이다.
  const last = events[events.length - 1];
  const end = last?.kind === "start" && last.t > start ? last.t : fallbackDur;
  return { start, end };
}

// mp3 길이(초)
const durationOf = (f) =>
  parseFloat(sh("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim());

// 자막 escape (ffmpeg drawtext)
const esc = (s) => s.replace(/\\/g, "\\\\").replace(/:/g, "\\:").replace(/'/g, "’").replace(/,/g, "\\,");

// 한 줄이 화면을 넘지 않게 어절 단위로 접는다(drawtext 는 자동 줄바꿈이 없다).
// 한글은 글자폭이 대략 fontsize 와 같아, 좌우 여백(박스 패딩 + 화면 마진)을 빼고 나눈 값이 한 줄 한도다.
function maxCharsFor(fontsize) {
  return Math.max(8, Math.floor((W - 2 * BOX_PAD_X - 60) / fontsize));
}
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
// 스타일은 잘 도는 쇼츠들의 공통형을 따른다 — 굵은 흰 글씨 + 검은 외곽선, 글자에 딱 붙는 얇은 박스,
// 여러 줄이면 가운데 정렬. 예전엔 Regular 폰트에 좌측 정렬 + 두꺼운 박스(24px)라, 두 번째 줄이 짧으면
// 박스 오른쪽이 텅 빈 채로 남아 지저분했다.
function capFilter(chunks, hot) {
  const color = hot ? "yellow" : "white";
  const size = hot ? 68 : 60;
  return chunks
    .map(({ text: raw, start, end }) => {
      const text = wrap(raw, maxCharsFor(size));
      const s = (start / TEMPO).toFixed(2);
      const e = (end / TEMPO + 0.12).toFixed(2);
      // 위(y)가 아니라 아래를 기준으로 앉힌다 — 줄 수가 1줄이든 3줄이든 자막 밑변이 항상 같은 높이에
      // 오게. 예전엔 y 고정이라 한 줄짜리 자막이 화면 중앙에 붕 떠 보였다.
      // 밑변은 세이프존(하단 480px) 위 CAPTION_BOTTOM 에 맞춘다 — 유튜브 쇼츠 UI가 덮는 영역 회피.
      return (
        `drawtext=fontfile='${FONT}':text='${esc(text)}':` +
        // borderw 를 글자색과 같은 색으로 두면 획이 바깥으로 두꺼워진다 — 시스템 폰트의 Bold 를
        // 못 고르는 제약(위 주석)을 우회하는 합성 굵기. 3 은 'ㅁ·ㅂ' 속공간이 메워져 2 가 상한.
        `fontcolor=${color}:fontsize=${size}:borderw=2:bordercolor=${color}:` +
        `box=1:boxcolor=black@0.6:boxborderw=${BOX_PAD_Y}|${BOX_PAD_X}:line_spacing=12:text_align=C:` +
        `x=(w-text_w)/2:y=h-${CAPTION_BOTTOM}-text_h:enable='between(t,${s},${e})'`
      );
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
  const { chunks: rawChunks, duration } = await ttsTimed(seg.say, mp3);
  // 세그먼트 길이는 "실제로 말하는 구간"만으로 잡는다.
  // 컨테이너 길이를 쓰면 TTS 가 달고 오는 앞뒤 무음까지 세그에 포함되고, 거기에 TAIL_PAD 까지
  // 얹혀 장면 전환마다 0.5초 넘는 정적이 생겼다(#48 실측: 전환 6곳 전부 0.48~0.63초).
  // 발화 끝은 무음 판정(실제 음압)만 믿는다 — ElevenLabs alignment 의 마지막 타임스탬프는 꼬리
  // 무음까지 포함해 컨테이너 끝에 가깝게 찍히는 경우가 많아, 그걸 같이 보면 트리밍이 무력화된다
  // (1차 수정본 실측: 전환 공백이 0.42초로 거의 안 줄었음).
  const mp3Dur = durationOf(mp3);
  const bounds = speechBounds(mp3, mp3Dur);
  const cutFrom = Math.max(0, bounds.start - HEAD_KEEP);
  const cutTo = Math.min(mp3Dur, bounds.end + TAIL_KEEP);
  const speechEnd = (cutTo - cutFrom) / TEMPO;
  const dur = speechEnd + TAIL_PAD;

  // 앞무음을 잘라낸 만큼 자막 타임스탬프도 당긴다 — 안 그러면 자막이 발화보다 늦게 뜬다.
  const chunks = rawChunks.map((c) => ({ ...c, start: Math.max(0, c.start - cutFrom), end: Math.max(0, c.end - cutFrom) }));

  // cap 이 있으면 자막 문구만 교체(예: TTS는 "사천칠백 원", 화면은 "4700원").
  // 타이밍(start/end)은 say 를 발화한 ttsTimed 청크 그대로 쓴다 — say 로 실제 소리를 낸 시점이 기준.
  const capChunks = seg.cap
    ? splitByDuration(seg.cap, chunks).map((text, gi) => ({ text, start: chunks[gi].start, end: chunks[gi].end }))
    : chunks;

  const out = join(dir, `seg${i}.mkv`);
  const cap = capFilter(capChunks, seg.hot);
  // apad: 오디오가 dur 보다 짧으면 무음으로 채운다. `-t dur` 가 자르는 건 무음뿐이 되고,
  // 비디오와 오디오 길이가 세그 단위로 정확히 일치해 합본에서 어긋남이 누적되지 않는다(#13 대책 유지).
  // 이음매 10ms 페이드인 — 잘라낸 지점의 파형 단차가 이어붙일 때 "틱" 소리로 들린다.
  // 앞쪽 10ms 는 어차피 무음 구간(HEAD_KEEP)이라 발화에는 영향이 없다.
  const trim = `atrim=start=${cutFrom.toFixed(3)}:end=${cutTo.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.01`;
  const af = `[1:a]${trim},atempo=${TEMPO},apad[a]`;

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
      "-c:v", "libx264", "-preset", "medium", "-pix_fmt", "yuv420p", ...SEG_AUDIO, out]);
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
        `[main][tail]concat=n=2:v=1:a=0,${cap}[v];[2:a]${trim},atempo=${TEMPO},apad[a]`,
        "-map", "[v]", "-map", "[a]", "-t", String(dur),
        "-c:v", "libx264", "-preset", "medium", "-pix_fmt", "yuv420p", ...SEG_AUDIO, out]);
    } else {
      sh("ffmpeg", ["-y", "-i", seg.clip, "-i", mp3,
        "-filter_complex",
        `[0:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},fps=30,${cap}[v];${af}`,
        "-map", "[v]", "-map", "[a]", "-t", String(dur),
        "-c:v", "libx264", "-preset", "medium", "-pix_fmt", "yuv420p", ...SEG_AUDIO, out]);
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
      "-c:v", "libx264", "-preset", "medium", "-pix_fmt", "yuv420p", ...SEG_AUDIO, out]);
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
