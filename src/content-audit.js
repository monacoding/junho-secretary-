// 발행물 사후 감사 루프 — 이미 나간 영상·글을 주기적으로 다시 읽어 결함(대사 끊김·자막 잘림·손상 파일·
// 고지문 누락 등)을 찾아내고, 고칠 수 있는 건 고치고, 같은 결함이 반복되면 "개별 사고"가 아니라
// "파이프라인 구조 결함"으로 승격해 제작 규칙(RULES.md)에 박아 다음 제작부터 재발을 막는다.
//
// 업로드 전 게이트인 video-qc.js 와 역할이 다르다 — 저쪽은 한 편을 내보낼지 말지 판정하고,
// 여기는 이미 나간 것들을 계속 되짚어 보며 파이프라인 자체를 고쳐나간다.
//
// CLI: node src/content-audit.js [--video] [--post] [--fix] [--limit N]
//   옵션 없으면 영상+글 모두 감사(수정은 안 함), --fix 면 자동 수정까지.
import "./config.js";
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./config.js";
import { wp, hasClient } from "./wpapi.js";
import { DISCLOSURE_TOP_HTML } from "./coupang-post.js";
import { notifyProgress } from "./progress.js";
import { auditRules, RULES_FILE } from "./audit-rules.js";

const ADS_DIR = join(ROOT, "ads", "salkkamalkka");
// 테스트에서 임시 폴더로 격리할 수 있게 env 로 덮어쓸 수 있다.
const AUDIT_DIR = process.env.AUDIT_DIR || join(ROOT, "secretary", "audit");
const DEFECTS_LOG = join(AUDIT_DIR, "defects.jsonl");

const TEMPO = 1.12;             // shorts-ad.js 와 같은 배속 — 세그 검사에서 필요 길이를 되짚는 데 쓴다
const TAIL_TOL = 0.05;          // 캡션이 영상 끝을 이만큼 넘으면 잘린 것으로 본다
const TAIL_PROBE = 0.18;        // 영상 끝 이 구간이 무음이 아니면 말하다 끊긴 것
const TAIL_SILENT_DB = -45;     // 이보다 크면 소리가 남아있다 = 말 도중 절단
const GAP_DB = -45, GAP_MIN = 1.6; // 문장 사이 이만큼 긴 무음은 흐름이 끊긴 것
const PROMOTE_HITS = 3;         // 같은 결함이 이 횟수 이상이면 구조 결함으로 승격

// 결함 유형 → 심각도와, 승격 시 제작 규칙에 박을 문구.
const DEFECT_SPEC = {
  broken:            { sev: "critical", rule: "렌더 직후 ffprobe 로 mp4 를 열어보고 moov atom·길이를 확인해라. 확인 못 한 파일은 업로드 금지." },
  speech_clipped:    { sev: "critical", rule: "세그 오디오는 apad 로 뒤를 무음 패딩한 뒤 -t 로 잘라라. 발화 끝은 mp3 컨테이너 길이가 아니라 TTS alignment 마지막 타임스탬프를 기준으로 잡아라." },
  seg_clipped:       { sev: "critical", rule: "세그먼트별로 (배속 후 필요 길이 ≤ 실제 오디오 길이) 를 렌더 직후 검증해라. 미달이면 그 세그는 말끝이 잘린 것이다." },
  caption_overflow:  { sev: "major",    rule: "마지막 자막 종료 시각이 영상 총 길이를 넘지 않게 세그 길이에 여운(TAIL_PAD)을 두어라." },
  long_gap:          { sev: "minor",    rule: "세그 사이 무음이 1.6초를 넘지 않게 여운 패딩을 과하게 주지 마라 — 쇼츠에서 정적은 이탈 요인이다." },
  no_disclosure_top: { sev: "critical", rule: "쿠팡 글은 본문 최상단(링크·이미지보다 먼저)에 대가성 고지문을 넣어라. 하단만 있으면 반려된다." },
  few_images:        { sev: "minor",    rule: "쿠팡 글에는 사진을 4장 넣어라(상품컷 1 + 상황컷 3)." },
  price_leak:        { sev: "major",    rule: "글·영상에 금액·할인율·'만원대' 같은 가격 표현을 쓰지 마라. 가격은 링크에서 확인하게 둔다." },
  weak_hook:         { sev: "major",    rule: "글 제목·첫 문단과 쇼츠 첫 3초는 '뭘 살지 고민하는 비교 구도'로 열어라 — 두 선택지를 저울질하는 장면이 진입 훅이다. 가격으로 비교하지는 마라." },
  truncated_post:    { sev: "major",    rule: "글 본문이 문장 중간에서 끝나지 않게 생성 결과의 마지막 문장 종결을 확인해라." },
};

const sh = (cmd, args) => spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

// 도입부가 "뭘 살지 고민하는 비교 구도"로 열리는지 — 형이 정한 진입 훅 규칙(2026-07-21).
// 판정은 신호어 기반이라 완벽하진 않다. 그래서 자동 수정은 하지 않고 알려만 준다.
const HOOK_RE = /\bvs\b|둘 중|둘 다|어느 쪽|어느 걸|뭐가 [가-힣]+까|뭐가 더|뭐가 다른|뭘 살|살까 말까|살까말까|고민|비교|차이|대신 |사려다|~냐/i;
// "A 쓸까, B로 바꿀까" / "A 챙기냐, B 쓰냐"처럼 어미가 두 번 반복되면 그 자체가 저울질 구도다.
// "그러니까"의 -니까는 접속사라 제외한다.
const TWO_CHOICE_RE = /(?<!니)(까|냐)[?,·]?\s*\S[\s\S]{0,60}?(?<!니)(까|냐)/;
const hasCompareHook = (text) => {
  const t = String(text || "");
  return HOOK_RE.test(t) || TWO_CHOICE_RE.test(t);
};

function ensureDirs() {
  mkdirSync(AUDIT_DIR, { recursive: true });
}

function readJson(path, fallback) {
  try { return JSON.parse(readFileSync(path, "utf8")); } catch { return fallback; }
}

// ── 영상 감사 ────────────────────────────────────────────────────────
function probeDuration(file) {
  const r = sh("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]);
  if (r.status !== 0) return { ok: false, err: (r.stderr || "").trim().split("\n").pop() };
  const d = parseFloat((r.stdout || "").trim());
  if (!Number.isFinite(d) || d <= 0) return { ok: false, err: "길이 0" };
  return { ok: true, duration: d };
}

// 구간 평균 볼륨(dB). 소리가 전혀 없으면 -91 근처가 나온다.
function meanVolume(file, ss, t) {
  const r = sh("ffmpeg", ["-v", "error", "-ss", String(ss), "-t", String(t), "-i", file,
    "-af", "volumedetect", "-f", "null", "-"]);
  const m = (r.stderr || "").match(/mean_volume:\s*(-?[\d.]+) dB/);
  return m ? parseFloat(m[1]) : null;
}

// 말이 끊기지 않고 자연스럽게 잦아들었는지 — 끝 구간에 소리가 남아있으면 도중에 잘린 것이다.
function tailClipped(file, duration) {
  const ss = Math.max(0, duration - TAIL_PROBE);
  const mv = meanVolume(file, ss, TAIL_PROBE);
  if (mv === null) return null;
  return { clipped: mv > TAIL_SILENT_DB, meanDb: mv };
}

function longGaps(file) {
  const r = sh("ffmpeg", ["-v", "info", "-i", file, "-af",
    `silencedetect=noise=${GAP_DB}dB:d=${GAP_MIN}`, "-f", "null", "-"]);
  return [...(r.stderr || "").matchAll(/silence_duration:\s*([\d.]+)/g)].map((m) => parseFloat(m[1]));
}

// 렌더 중간산출물(seg*.mp3 / seg*.mp4)이 남아있으면 세그 단위로 말끝 절단을 되짚는다.
function segmentClips(name) {
  const dir = join(ADS_DIR, name);
  if (!existsSync(dir)) return [];
  const bad = [];
  for (const f of readdirSync(dir).filter((f) => /^seg\d+\.mp3$/.test(f)).sort()) {
    const base = f.replace(/\.mp3$/, "");
    const mp4 = join(dir, `${base}.mp4`);
    if (!existsSync(mp4)) continue;
    const mp3d = probeDuration(join(dir, f));
    if (!mp3d.ok) continue;
    const r = sh("ffprobe", ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=duration",
      "-of", "csv=p=0", mp4]);
    const actual = parseFloat((r.stdout || "").trim());
    if (!Number.isFinite(actual)) continue;
    const need = mp3d.duration / TEMPO;
    if (need - actual > 0.01) bad.push({ seg: base, need: +need.toFixed(3), actual: +actual.toFixed(3), lost: +(need - actual).toFixed(3) });
  }
  return bad;
}

export function auditVideo(mp4) {
  const name = mp4.replace(/\.mp4$/, "");
  const file = join(ADS_DIR, mp4);
  const defects = [];
  const add = (type, detail) => defects.push({ type, sev: DEFECT_SPEC[type]?.sev || "minor", target: mp4, detail });

  const d = probeDuration(file);
  if (!d.ok) {
    add("broken", `ffprobe 실패: ${d.err}`);
    return defects; // 열리지도 않는 파일은 더 볼 게 없다
  }

  const capFile = join(ADS_DIR, `${name}.captions.json`);
  if (existsSync(capFile)) {
    const caps = readJson(capFile, []);
    const last = caps.length ? caps[caps.length - 1].end : null;
    if (last !== null && last - d.duration > TAIL_TOL) {
      add("caption_overflow", `마지막 자막 ${last.toFixed(3)}s > 영상 ${d.duration.toFixed(3)}s (${(last - d.duration).toFixed(3)}s 잘림)`);
    }
  }

  const tail = tailClipped(file, d.duration);
  if (tail?.clipped) add("speech_clipped", `끝 ${TAIL_PROBE}s 평균 ${tail.meanDb}dB — 말하는 도중 끊겼다`);

  const segBad = segmentClips(name);
  if (segBad.length) {
    add("seg_clipped", `${segBad.length}개 세그 말끝 절단 (최대 ${Math.max(...segBad.map((s) => s.lost))}s): ` +
      segBad.map((s) => `${s.seg} -${s.lost}s`).join(", "));
  }

  // 첫 세그의 대사·자막이 비교 구도로 열리는지(쇼츠는 첫 3초가 전부다).
  const scriptFile = join(ADS_DIR, `${name}.script.json`);
  if (existsSync(scriptFile)) {
    const seg0 = (readJson(scriptFile, {}).script || [])[0];
    if (seg0 && !hasCompareHook(seg0.say) && !hasCompareHook(seg0.cap)) {
      add("weak_hook", `첫 3초가 비교 구도로 안 열림: "${String(seg0.say || "").slice(0, 40)}…"`);
    }
  }

  const gaps = longGaps(file);
  if (gaps.length) add("long_gap", `${gaps.length}곳 무음 (최장 ${Math.max(...gaps).toFixed(2)}s)`);

  return defects;
}

export function auditVideos({ limit = 12 } = {}) {
  if (!existsSync(ADS_DIR)) return [];
  const files = readdirSync(ADS_DIR)
    .filter((f) => f.endsWith(".mp4"))
    .map((f) => ({ f, t: statSync(join(ADS_DIR, f)).mtimeMs }))
    .sort((a, b) => b.t - a.t)
    .slice(0, limit)
    .map((x) => x.f);
  const out = [];
  for (const f of files) {
    console.log(`  🎬 ${f}`);
    out.push(...auditVideo(f));
  }
  return out;
}

// ── 글 감사 ──────────────────────────────────────────────────────────
const stripTags = (html) => String(html || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
// 상단 고지문 판정 — 본문 앞부분(태그 제거 후 200자)에 고지 문구가 있어야 한다.
const hasTopDisclosure = (html) => stripTags(html).slice(0, 200).includes("쿠팡 파트너스 활동의 일환");
// 본문 끝 바이라인("최수진 기자")은 문장 종결 판정에서 뺀다 — 정상 마감인데 잘렸다고 오판했다.
const stripByline = (text) => String(text || "").replace(/\s*[가-힣]{2,4}\s*기자\s*$/, "").trim();
const PRICE_RE = /\d{1,3}(?:,\d{3})+\s*원|\d+\s*만\s*원|\d+\s*원대|\d+\s*%\s*할인|할인율/;

export function auditPostHtml(post) {
  const html = post.content?.rendered || post.content || "";
  const defects = [];
  const add = (type, detail) => defects.push({ type, sev: DEFECT_SPEC[type]?.sev || "minor", target: `post#${post.id}`, detail, postId: post.id, link: post.link });

  if (!hasTopDisclosure(html)) add("no_disclosure_top", "본문 최상단에 대가성 고지문 없음");
  const imgs = (html.match(/<img\b/gi) || []).length;
  if (imgs < 4) add("few_images", `사진 ${imgs}장 (기준 4장)`);
  const priceHit = stripTags(html).match(PRICE_RE);
  if (priceHit) add("price_leak", `가격 표현 발견: "${priceHit[0]}"`);
  // 고지문은 문구가 여러 판("이 포스팅은…"/"이 글에는…")이라 쿠팡 파트너스가 든 문장을 통째로 걷어낸다.
  const intro = stripTags(html).replace(/[^.]*쿠팡 파트너스[^.]*\./g, "").trim().slice(0, 300);
  if (!hasCompareHook(stripTags(post.title?.rendered || post.title || "")) && !hasCompareHook(intro)) {
    add("weak_hook", `도입부가 비교 구도로 안 열림: "${intro.slice(0, 50)}…"`);
  }

  const text = stripByline(stripTags(html));
  if (text && !/[.!?~”"』\]]$|[다요죠음함]$/.test(text.trim())) {
    add("truncated_post", `본문이 문장 중간에서 끝남: "…${text.slice(-40)}"`);
  }
  return defects;
}

// 쿠팡 제휴 글 판정 — 본문에 쿠팡 링크가 있으면 제휴 글이다.
// (카테고리로 보면 분류가 실패한 글을 놓친다. 실제로 고지문이 필요한 기준은 링크 유무다.)
export const isCoupangPost = (html) => /(?:link\.)?coupang\.com/i.test(String(html || ""));

// 최근 글 중 쿠팡 제휴 글만 훑는다.
// (여기 규칙은 전부 제휴 글 전용이다 — 조선 뉴스 같은 다른 글에 적용하면 고지문이 잘못 붙는다.)
export async function auditPosts({ limit = 10, fix = false } = {}) {
  if (!hasClient()) {
    console.log("  ⚠️ WordPress 자격증명 없음 — 글 감사 건너뜀");
    return [];
  }
  const posts = await wp("GET", `/posts?per_page=${limit}&status=publish&_fields=id,link,title,content`).catch((e) => {
    console.log(`  ⚠️ 글 조회 실패: ${e.message}`);
    return [];
  });
  const out = [];
  for (const p of Array.isArray(posts) ? posts : []) {
    if (!isCoupangPost(p.content?.rendered || p.content || "")) continue;
    const defects = auditPostHtml(p);
    if (!defects.length) continue;
    console.log(`  📝 ${stripTags(p.title?.rendered || "").slice(0, 30)} — ${defects.map((d) => d.type).join(", ")}`);
    // 고지문 누락은 되돌릴 위험이 없고 규정 위반이라 즉시 고친다(--fix).
    if (fix && defects.some((d) => d.type === "no_disclosure_top")) {
      const html = p.content?.rendered || "";
      await wp("POST", `/posts/${p.id}`, { content: `${DISCLOSURE_TOP_HTML}\n${html}` })
        .then(() => { console.log(`     ↳ 고지문 삽입 완료`); defects.find((d) => d.type === "no_disclosure_top").fixed = true; })
        .catch((e) => console.log(`     ↳ 수정 실패: ${e.message}`));
    }
    out.push(...defects);
  }
  return out;
}

// ── 기록 · 학습 ──────────────────────────────────────────────────────
// 결함을 남기고, 같은 유형이 반복되면 개별 사고가 아니라 구조 결함으로 보고 제작 규칙에 박는다.
export function recordDefects(defects, { at = new Date().toISOString() } = {}) {
  ensureDirs();
  if (defects.length) {
    appendFileSync(DEFECTS_LOG, defects.map((d) => JSON.stringify({ at, ...d })).join("\n") + "\n", "utf8");
  }

  const history = existsSync(DEFECTS_LOG)
    ? readFileSync(DEFECTS_LOG, "utf8").trim().split("\n").map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean)
    : [];

  const rules = existsSync(RULES_FILE) ? readFileSync(RULES_FILE, "utf8") : "";
  const promoted = [];
  for (const type of new Set(defects.map((d) => d.type))) {
    const spec = DEFECT_SPEC[type];
    if (!spec) continue;
    // 이미 규칙으로 올라간 유형은 다시 올리지 않는다.
    if (rules.includes(`<!--${type}-->`)) continue;
    const hits = history.filter((h) => h.type === type).length;
    if (hits < PROMOTE_HITS) continue;
    promoted.push({ type, hits, rule: spec.rule, sev: spec.sev });
  }

  if (promoted.length) {
    const header = rules ? "" : "# 제작 규칙 — 감사 루프가 배운 것\n\n" +
      "발행된 영상·글을 되짚다가 같은 결함이 반복되면(개별 사고가 아니라 구조 문제라는 뜻)\n" +
      "여기에 규칙으로 올라온다. 제작 브리프에 그대로 주입된다. 손으로 지우지 말 것.\n\n";
    const body = promoted
      .map((p) => `- <!--${p.type}--> [${p.sev}] ${p.rule}  (근거: ${p.type} ${p.hits}회 반복, ${at.slice(0, 10)})`)
      .join("\n");
    writeFileSync(RULES_FILE, `${rules || header}${body}\n`, "utf8");
  }
  return promoted;
}

export { auditRules };

// ── CLI ──────────────────────────────────────────────────────────────
async function main() {
  const argv = process.argv.slice(2);
  const fix = argv.includes("--fix");
  const only = argv.includes("--video") ? "video" : argv.includes("--post") ? "post" : "all";
  const limitArg = argv.indexOf("--limit");
  const limit = limitArg >= 0 ? Number(argv[limitArg + 1]) : undefined;

  ensureDirs();
  console.log(`🔍 발행물 감사 시작 — 대상: ${only}${fix ? " (자동 수정 켬)" : ""}`);

  const defects = [];
  if (only !== "post") {
    console.log("\n[영상]");
    defects.push(...auditVideos(limit ? { limit } : {}));
  }
  if (only !== "video") {
    console.log("\n[글]");
    defects.push(...(await auditPosts({ ...(limit ? { limit } : {}), fix })));
  }

  const promoted = recordDefects(defects);

  const bySev = (s) => defects.filter((d) => d.sev === s);
  console.log(`\n📋 결함 ${defects.length}건 — critical ${bySev("critical").length} / major ${bySev("major").length} / minor ${bySev("minor").length}`);
  for (const d of defects) console.log(`  · [${d.sev}] ${d.type} — ${d.target}: ${d.detail}${d.fixed ? " (수정함)" : ""}`);
  if (promoted.length) {
    console.log(`\n🎓 제작 규칙으로 승격 ${promoted.length}건:`);
    for (const p of promoted) console.log(`  · ${p.type} (${p.hits}회) → ${p.rule}`);
  }

  // 형한테는 손댈 게 있을 때만 알린다 — 조용한 날엔 아무 소리도 안 나는 게 맞다.
  const critical = bySev("critical");
  if (critical.length || promoted.length) {
    const lines = [`🔍 발행물 감사 — 결함 ${defects.length}건`];
    if (critical.length) {
      lines.push("", "심각:");
      for (const d of critical.slice(0, 6)) lines.push(`· ${d.target}: ${d.detail}`);
    }
    if (promoted.length) {
      lines.push("", "제작 규칙에 반영했어:");
      for (const p of promoted) lines.push(`· ${p.rule}`);
    }
    await notifyProgress(lines.join("\n"));
  }
}

if (process.argv[1] && process.argv[1].endsWith("content-audit.js")) {
  main().catch((e) => {
    console.error("감사 실패:", e.message);
    process.exitCode = 1;
  });
}
