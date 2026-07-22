// 조선산업 뉴스룸 — 글로벌 해사 매체를 훑어 조선 기사를 골라 detail.press '뉴스'에 발행한다.
//   npm run shipnews -- --dry-run    후보만 점수순으로 출력 (발행 없음)
//   npm run shipnews -- --once       가장 점수 높은 1건을 기사로 써서 발행
//   npm run shipnews                 정기 반복 (기본 6시간 간격)
//
// 흐름: RSS 수집 → 조선 관련도 점수 → 이미 다룬 것 제외 → reporter-post 로 기사 작성·발행 → 기록.
// 중복 차단이 이 봇의 핵심이다(쿠팡 글에서 26편 중복이 났던 전례). 원문 URL 과 제목 지문을 함께 본다.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./config.js";
import { parseRssItems, fetchWebPage } from "./web-reach.js";
import { hasClient } from "./wpapi.js";
import { writeArticle } from "./reporter-post.js";

const ONCE = process.argv.includes("--once");
const DRY = process.argv.includes("--dry-run");
// 링크 지정 발행 — RSS 를 거치지 않고 이 기사로 쓴다.
const URL_ARG = process.argv.slice(2).find((a) => /^https?:\/\//i.test(a)) || null;
const INTERVAL_MS = Number(process.env.SHIPNEWS_INTERVAL_MS || 6 * 60 * 60 * 1000);
const MAX_AGE_DAYS = Number(process.env.SHIPNEWS_MAX_AGE_DAYS || 5);
const WP_CATEGORY = process.env.SHIPNEWS_WP_CATEGORY || "뉴스";
const SEEN_FILE = join(ROOT, "data", "shipnews-seen.json");
const SEEN_KEEP = 400;

// 실측으로 살아있는 피드만 남겼다(2026-07-22). 403/404/429 로 막힌 곳은 넣어봐야
// 매 사이클 실패 로그만 쌓이므로 뺐다 — TradeWinds·Lloyd's List·Riviera·Marine Log 가 그렇다.
export const FEEDS = [
  { name: "Splash 247", url: "https://splash247.com/feed/" },
  { name: "gCaptain", url: "https://gcaptain.com/feed/" },
  { name: "Offshore Energy", url: "https://www.offshore-energy.biz/feed/" },
  { name: "Offshore Energy (조선)", url: "https://www.offshore-energy.biz/tag/shipbuilding/feed/" },
  { name: "Seatrade Maritime", url: "https://www.seatrade-maritime.com/rss.xml" },
  { name: "Hellenic Shipping News", url: "https://www.hellenicshippingnews.com/feed/" },
];

// 관련도 점수 — 조선(야드에서 배를 짓는 이야기)에 가까울수록 높다.
// 해운 시황·항만·물류만 다루는 기사는 이 뉴스룸의 주제가 아니라 걸러낸다.
const SCORE = [
  [6, /\b(shipyard|shipbuild\w*|newbuild\w*|drydock|keel laying|steel cutting|launching ceremony)\b/i],
  [5, /\b(HD Hyundai|Hanwha Ocean|Samsung Heavy|Hyundai Mipo|Hyundai Samho|K-shipbuilding)\b/i],
  [4, /\b(order|contract|LOI|awarded|books|secures)\b.*\b(vessel|ship|carrier|tanker|LNG|containership)\b/i],
  [4, /\b(Fincantieri|Meyer Werft|Chantiers|Hudong|Jiangnan|Yangzijiang|CSSC|Imabari|JMU|Mitsubishi Shipbuilding|COSCO Shipping Heavy)\b/i],
  [4, /\b(ammonia|methanol|hydrogen|LNG dual[- ]fuel|dual[- ]fuel|carbon capture|nuclear propulsion)\b.*\b(vessel|ship|engine|carrier|newbuild\w*)\b/i],
  [3, /\b(IMO|MEPC|IACS|class society|DNV|ABS|Lloyd's Register|Bureau Veritas|ClassNK|KR)\b/i],
  [3, /\b(FLNG|FPSO|FSRU|offshore wind installation vessel|WTIV|drillship)\b/i],
  [3, /\b(LNG carrier|LPG carrier|ammonia carrier|VLCC|VLAC|car carrier|PCTC|boxship|containership)\b/i],
  [2, /\b(orderbook|delivery|delivered|handover|retrofit|conversion|scrubber)\b/i],
  [2, /\b(propulsion|engine|MAN Energy|WinGD|Wärtsilä|cargo handling|containment system|membrane|GTT)\b/i],
];
// 조선과 무관한 주제는 감점 — 같은 매체가 해적·보험·유가 기사도 함께 뱉는다.
const PENALTY = [
  [-5, /\b(piracy|pirate|hijack|sanction\w*|war risk|insurance premium|crude price|freight rate index|cruise passenger)\b/i],
  [-4, /\b(port congestion|terminal operator|customs|tariff|seafarer wage|strike)\b/i],
];

export function scoreItem(item) {
  const text = `${item.title} ${item.description || ""}`;
  let score = 0;
  for (const [w, re] of SCORE) if (re.test(text)) score += w;
  for (const [w, re] of PENALTY) if (re.test(text)) score += w;
  return score;
}

// 제목 지문 — 소문자 영숫자만 남기고 흔한 단어를 뺀 토큰 집합.
// 같은 사건을 다른 매체가 다른 제목으로 쓰는 걸 잡으려면 URL 비교만으로는 부족하다.
const STOP = new Set("the a an of for to in on at and or with by from as is are new says will its".split(" "));
export function fingerprint(title) {
  return [
    ...new Set(
      String(title || "")
        .toLowerCase()
        .replace(/[^a-z0-9가-힣\s]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length > 2 && !STOP.has(w)),
    ),
  ].sort();
}

// 두 지문의 자카드 유사도. 0.5 이상이면 같은 사건으로 본다(실측 감각: 매체별 제목 변주는 대개 0.5~0.8).
export function similarity(a, b) {
  if (!a.length || !b.length) return 0;
  const setB = new Set(b);
  const inter = a.filter((w) => setB.has(w)).length;
  return inter / (a.length + b.length - inter);
}

// 대표 이미지 — OPENAI_API_KEY 가 없어 이미지 생성 에이전트는 못 쓴다(실측: 첫 발행 글이 사진 없이 나갔다).
// 대신 Pexels 무료 스톡에서 주제에 맞는 조선/해운 사진을 가져온다. 키워드는 원문 제목(영어)에서 뽑는다.
const PEXELS_KEY = process.env.PEXELS_API_KEY || "";
const PHOTO_QUERIES = [
  [/\bLNG\b|methane|containment|membrane/i, "lng tanker ship"],
  [/ammonia|methanol|hydrogen|green fuel|bunkering/i, "fuel tanker ship port"],
  [/container|boxship|feeder/i, "container ship"],
  [/tanker|VLCC|crude|product carrier/i, "oil tanker sea"],
  [/car carrier|PCTC|ro-ro/i, "cargo ship port"],
  [/offshore|FPSO|FLNG|FSRU|wind|drillship/i, "offshore platform sea"],
  [/bulk|ore|coal|grain/i, "bulk carrier ship"],
  [/yard|shipbuild|newbuild|drydock|launch|keel/i, "shipyard crane"],
];

export function photoQuery(title = "") {
  for (const [re, q] of PHOTO_QUERIES) if (re.test(title)) return q;
  return "shipyard crane";
}

async function coverImage(item, { fetchImpl = fetch } = {}) {
  if (!PEXELS_KEY) return null;
  try {
    const q = photoQuery(item.title);
    const res = await fetchImpl(
      `https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=15&orientation=landscape&size=large`,
      { headers: { Authorization: PEXELS_KEY }, signal: AbortSignal.timeout(15000) },
    );
    if (!res.ok) return null;
    const photos = (await res.json()).photos || [];
    // 매번 같은 1위 사진이 나오면 뉴스룸이 한 장짜리로 보인다 — 상위 결과 안에서 제목 길이로 흩뜨린다.
    const hit = photos[item.title.length % Math.max(1, Math.min(photos.length, 10))] || photos[0];
    const src = hit?.src?.large;
    if (!src) return null;
    const img = await fetchImpl(src, { signal: AbortSignal.timeout(20000) });
    if (!img.ok) return null;
    return { buffer: Buffer.from(await img.arrayBuffer()), filename: `shipnews-${Date.now()}.jpg`, mimeType: "image/jpeg" };
  } catch (e) {
    console.warn(`   ⚠️ 커버 사진 실패(글은 발행): ${e.message}`);
    return null;
  }
}

export function loadSeen() {
  if (!existsSync(SEEN_FILE)) return { items: [] };
  try {
    const j = JSON.parse(readFileSync(SEEN_FILE, "utf8"));
    return { items: Array.isArray(j.items) ? j.items : [] };
  } catch {
    return { items: [] };
  }
}

function saveSeen(seen) {
  mkdirSync(join(ROOT, "data"), { recursive: true });
  writeFileSync(SEEN_FILE, JSON.stringify({ items: seen.items.slice(-SEEN_KEEP) }, null, 2));
}

export function isDuplicate(item, seen) {
  const fp = fingerprint(item.title);
  return seen.items.some((s) => s.url === item.link || similarity(fp, s.fp || []) >= 0.5);
}

async function fetchFeed(feed, { fetchImpl = fetch } = {}) {
  try {
    const res = await fetchImpl(feed.url, {
      headers: { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)" },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    const xml = await res.text();
    return parseRssItems(xml).map((it) => ({ ...it, source: feed.name }));
  } catch (e) {
    console.warn(`   ⚠️ ${feed.name} 수집 실패: ${e.message}`);
    return [];
  }
}

// 후보 수집 — 전 피드 병렬, 오래된 기사 제외, 점수순 정렬.
export async function collect({ now = new Date(), fetchImpl = fetch, feeds = FEEDS } = {}) {
  const lists = await Promise.all(feeds.map((f) => fetchFeed(f, { fetchImpl })));
  const cutoff = now.getTime() - MAX_AGE_DAYS * 86400000;
  const byUrl = new Map();
  for (const it of lists.flat()) {
    if (!it.link || !it.title) continue;
    const t = Date.parse(it.pubDate);
    if (Number.isFinite(t) && t < cutoff) continue;
    if (byUrl.has(it.link)) continue;
    byUrl.set(it.link, { ...it, score: scoreItem(it), at: Number.isFinite(t) ? t : now.getTime() });
  }
  return [...byUrl.values()].filter((it) => it.score >= 6).sort((a, b) => b.score - a.score || b.at - a.at);
}

// 기사 작법 규칙 — secretary/skills/news-writing/SKILL.md 를 통째로 프롬프트에 싣는다.
// 한국 신문·산업지의 실제 관행에서 뽑은 검증 가능한 규칙(하드 게이트 10개 + 수주 기사 템플릿)이라,
// 요약해서 넣으면 지켜지는 항목이 줄어든다. 규칙을 고치면 그 파일만 고치면 된다.
const RULES_FILE = join(ROOT, "secretary", "skills", "news-writing", "SKILL.md");
export function newsRules() {
  try {
    return readFileSync(RULES_FILE, "utf8");
  } catch {
    return "";
  }
}

// 기사 작성 지침 — RSS 자동 선정과 URL 지정 발행이 같은 양식을 쓰도록 한 곳에 둔다.
export function articleBrief(item) {
  return [
    `${item.title}`,
    "",
    "이 소식을 한국 조선·해운 산업지의 신문 기사로 써. 블로그 글이 아니다.",
    `원문 매체는 ${item.source} 다. 규칙대로 본문에서 딱 한 번만, 성격을 붙여 한글로 표기한다.`,
    "선종·사양·건조 야드·선급·연료 같은 기술 사실은 확인된 것만 쓰고, 원문에 없는 수치는 만들지 않는다.",
    "확인 안 된 항목은 억지로 채우지 말고 그 문단을 비운다.",
  ].join("\n");
}

// 고른 기사 하나를 써서 발행하고 중복 기록에 남긴다.
export async function publishItem(pick) {
  const image = await coverImage(pick);
  const r = await writeArticle({
    topic: articleBrief(pick),
    category: WP_CATEGORY,
    urls: [pick.link],
    image,
    inlineImage: false,
    styleGuide: newsRules(),
    stream: true,
  });
  if (!r.ok) return { ok: false, error: r.error, pick };

  const seen = loadSeen();
  seen.items.push({
    url: pick.link,
    title: pick.title,
    fp: fingerprint(pick.title),
    source: pick.source,
    postedAt: new Date().toISOString(),
    link: r.link,
  });
  saveSeen(seen);
  return { ok: true, pick, link: r.link, title: r.title };
}

// 링크 하나를 직접 지정해 발행 (형이 기사 URL 을 던져줄 때). 제목은 페이지에서 가져온다.
export async function runUrl(url) {
  const page = await fetchWebPage(url).catch(() => null);
  const title = page?.title || url;
  const source = new URL(url).hostname.replace(/^www\./, "");
  console.log(`🎯 지정 [${source}] ${title}`);
  if (DRY) return { ok: true, dry: true, pick: { title, link: url, source } };
  return publishItem({ title, link: url, source });
}

// 기사 하나를 골라 쓰고 발행한다.
export async function runOnce({ now = new Date() } = {}) {
  console.log("📡 해사 매체 수집 중…");
  const candidates = await collect({ now });
  console.log(`   · 후보 ${candidates.length}건`);
  if (!candidates.length) return { ok: false, error: "후보 없음(피드가 전부 막혔거나 조선 기사가 없음)" };

  const seen = loadSeen();
  const pick = candidates.find((c) => !isDuplicate(c, seen));
  if (!pick) return { ok: false, error: "새 소식 없음 — 후보가 전부 이미 다룬 건" };

  console.log(`🎯 선정 [${pick.score}점 · ${pick.source}] ${pick.title}`);
  console.log(`   ${pick.link}`);
  if (DRY) return { ok: true, dry: true, pick };
  return publishItem(pick);
}

async function main() {
  if (!DRY && !hasClient()) {
    console.error("❌ WordPress 자격증명 없음 (.env 의 WPCOM_TOKEN + WORDPRESS_SITE).");
    process.exitCode = 1;
    return;
  }
  if (URL_ARG) {
    const r = await runUrl(URL_ARG);
    if (r.ok && !r.dry) console.log(`✅ 발행: ${r.title}\n   ${r.link}`);
    else if (!r.ok) console.warn(`⚠️ ${r.error}`);
    return;
  }
  for (;;) {
    const r = await runOnce();
    if (r.ok && !r.dry) console.log(`✅ 발행: ${r.title}\n   ${r.link}`);
    else if (!r.ok) console.warn(`⚠️ ${r.error}`);
    if (ONCE || DRY) return;
    console.log(`⏳ ${Math.round(INTERVAL_MS / 60000)}분 후 다음 사이클`);
    await new Promise((s) => setTimeout(s, INTERVAL_MS));
  }
}

if (process.argv[1] && process.argv[1].endsWith("shipnews.js")) await main();
