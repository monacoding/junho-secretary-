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
import { splitTitle } from "./markdown.js";

const ONCE = process.argv.includes("--once");
const DRY = process.argv.includes("--dry-run");
// 링크 지정 발행 — RSS 를 거치지 않고 이 기사로 쓴다.
const URL_ARG = process.argv.slice(2).find((a) => /^https?:\/\//i.test(a)) || null;
const INTERVAL_MS = Number(process.env.SHIPNEWS_INTERVAL_MS || 6 * 60 * 60 * 1000);
const MAX_AGE_DAYS = Number(process.env.SHIPNEWS_MAX_AGE_DAYS || 5);
// 카테고리는 조선·해양이다. 예전 기본값 "뉴스" 는 카테고리를 5개로 정리하면서 없앤 이름이라,
// 그대로 두면 shipnews 글만 유령 "뉴스" 카테고리로 새어 지면이 갈렸다(실측 2026-07-23).
const WP_CATEGORY = process.env.SHIPNEWS_WP_CATEGORY || "조선·해양";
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
  { name: "Maritime Executive", url: "https://maritime-executive.com/articles.rss" },
  { name: "LNG Prime", url: "https://lngprime.com/feed/" },
  { name: "Ship Technology", url: "https://www.ship-technology.com/feed/" },
  { name: "Baird Maritime", url: "https://www.bairdmaritime.com/feed/" },
  { name: "Naval News", url: "https://www.navalnews.com/feed/" },
  { name: "Container News", url: "https://container-news.com/feed/" },
  { name: "DNV", url: "https://www.dnv.com/news/rss/" },
  { name: "쉬핑뉴스넷", url: "https://www.shippingnewsnet.com/rss/allArticle.xml" },
  { name: "해양한국", url: "https://www.monthlymaritimekorea.com/rss/allArticle.xml" },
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
  // 국내 매체용 — 한글 기사는 위 영어 규칙에 하나도 안 걸려 점수가 0 이 된다.
  [6, /(조선소|조선업|조선사|신조|건조|도크|기공식|명명식|진수)/],
  [5, /(HD현대|한화오션|삼성중공업|현대미포|현대삼호|케이조선|대선조선|HJ중공업)/],
  [4, /(수주|발주|계약).{0,20}(선박|호선|척|LNG|컨테이너선|탱커|운반선)/],
  [4, /(암모니아|메탄올|수소|이중연료|탄소포집|원자력).{0,15}(추진|선박|엔진|운반선)/],
  [3, /(선급|IMO|국제해사기구|IACS|DNV|로이드|한국선급)/],
  [3, /(FLNG|FPSO|FSRU|시추선|해상풍력 설치선)/],
  [3, /(LNG운반선|LNG선|LPG선|암모니아 운반선|자동차운반선|컨테이너선|유조선)/],
  [2, /(수주잔고|인도|명명|개조|레트로핏|기자재)/],
];
// 조선과 무관한 주제는 감점 — 같은 매체가 해적·보험·유가 기사도 함께 뱉는다.
const PENALTY = [
  [-5, /\b(piracy|pirate|hijack|sanction\w*|war risk|insurance premium|crude price|freight rate index|cruise passenger)\b/i],
  [-4, /\b(port congestion|terminal operator|customs|tariff|seafarer wage|strike)\b/i],
  [-5, /(해적|나포|제재|보험료|유가|운임지수|크루즈 관광)/],
  // 운임·용선 시황은 해운 기사다 — 배를 짓는 이야기가 아니라 배를 굴리는 이야기.
  [-6, /(운임|용선료|용선 계약|스팟 시장|벌크선 시황)/],
  [-4, /(항만공사|터미널 운영|통관|관세|선원 임금|파업|채용|공모전|봉사활동|세미나 개최|포럼 개최)/],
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

// 제목 지문만으로는 못 잡는 중복이 있다 — 같은 수주를 영문 매체와 국내 매체가 각각 쓰면
// 겹치는 단어가 아예 없어 유사도가 0 이다(실측: 양밍해운 6척 수주 기사가 두 번 나갔다).
// 그래서 사건의 뼈대를 뽑아 비교한다 — 누가 지었나 · 몇 척인가 · 무슨 배인가 · 누가 발주했나.
// 이름은 한글·영문을 같은 열쇠로 모은다.
const BUILDERS = [
  ["hanwha-ocean", /한화오션|hanwha ocean/i],
  ["hd-hyundai", /hd\s?현대|현대중공업|현대미포|현대삼호|한국조선해양|hd\s?hyundai|hyundai heavy|hyundai mipo|hyundai samho|korea shipbuilding/i],
  ["samsung-heavy", /삼성중공업|samsung heavy/i],
  ["hj", /hj중공업|한진중공업|hj shipbuilding/i],
  ["k-shipbuilding", /케이조선|k[\s-]?shipbuilding/i],
  ["daesun", /대선조선|daesun/i],
  ["fincantieri", /핀칸티에리|fincantieri/i],
  ["meyer", /마이어\s?베르프트|meyer werft/i],
  ["hudong", /후둥중화|hudong/i],
  ["jiangnan", /장난조선|jiangnan/i],
  ["yangzijiang", /양쯔장|yangzijiang/i],
  ["cssc", /중국선박공업|cssc/i],
  ["imabari", /이마바리|imabari/i],
  ["hanhwa-philly", /필리조선소|philly shipyard/i],
];
// 발주처 — 같은 조선소가 같은 척수를 다른 선주에게 받는 일도 있어서, 이게 갈리면 다른 사건으로 본다.
const CLIENTS = [
  ["yangming", /양밍|yang ming/i],
  ["qatarenergy", /카타르에너지|qatarenergy|qatar energy/i],
  ["maersk", /머스크|maersk/i],
  ["msc", /\bmsc\b/i],
  ["cmacgm", /cma\s?cgm/i],
  ["evergreen", /에버그린|evergreen/i],
  ["hmm", /\bhmm\b/i],
  ["one", /오션네트워크익스프레스|ocean network express/i],
  ["cosco", /코스코|cosco/i],
  ["zim", /\bzim\b/i],
  ["shell", /쉘|\bshell\b/i],
  ["totalenergies", /토탈에너지스|totalenergies/i],
  ["adnoc", /아부다비국영석유|adnoc/i],
  ["mol", /상선미쓰이|\bmol\b|mitsui o\.?s\.?k/i],
  ["nyk", /\bnyk\b|니혼유센/i],
  ["knutsen", /크누첸|knutsen/i],
  ["capital", /캐피탈가스|capital gas/i],
];
const SHIP_TYPES = [
  ["container", /컨테이너선|박스선|containership|container ship|boxship|feeder ship/i],
  ["lng", /lng\s?(운반선|선|carrier|vessel)|lng carrier|lngc\b/i],
  ["lpg", /lpg\s?(운반선|선|carrier)|vlgc\b/i],
  ["ammonia", /암모니아\s?운반선|ammonia carrier|vlac\b/i],
  ["tanker", /유조선|원유운반선|탱커|tanker|vlcc\b|suezmax|aframax|셔틀탱커|shuttle tanker/i],
  ["bulker", /벌크선|벌커|bulk carrier|bulker|capesize|newcastlemax/i],
  ["pctc", /자동차운반선|pctc\b|car carrier|pcc\b/i],
  ["offshore", /fpso|fsru|flng|시추선|drillship|해상풍력\s?설치선|wtiv\b/i],
  ["naval", /잠수함|구축함|호위함|군함|submarine|destroyer|frigate|corvette/i],
  ["cruise", /크루즈선|cruise ship/i],
  ["ferry", /여객선|페리|ferry|ro-?pax/i],
];

const matchAll = (table, text) => new Set(table.filter(([, re]) => re.test(text)).map(([id]) => id));

export function newsFacts(title) {
  const t = String(title || "");
  // 숫자 표기만 본다 — 영문 숫자단어(six)까지 가면 오탐이 는다.
  // 영문은 숫자와 선종 사이에 수식어가 낀다("6 LNG dual-fuel containerships") — 세 단어까지 건너뛴다.
  const m =
    t.match(/(\d+)\s*척/) ||
    t.match(/\b(\d+)\s+(?:[a-z][a-z-]*\s+){0,3}(?:vessels?|ships?|containerships?|boxships?|carriers?|tankers?|bulkers?|newbuilds?|units?|newbuildings?)\b/i);
  return {
    builders: matchAll(BUILDERS, t),
    clients: matchAll(CLIENTS, t),
    types: matchAll(SHIP_TYPES, t),
    count: m ? Number(m[1]) : null,
  };
}

const overlaps = (a, b) => [...a].some((x) => b.has(x));

// 같은 사건인가 — 조선소가 겹치고, 척수가 같고, 선종이 겹치면 같은 소식으로 본다.
// 발주처가 둘 다 잡혔는데 서로 다르면 다른 사건이다(같은 조선소·같은 척수인 다른 계약).
export function sameEvent(a, b) {
  if (a.count === null || b.count === null || a.count !== b.count) return false;
  if (!overlaps(a.builders, b.builders)) return false;
  if (!overlaps(a.types, b.types)) return false;
  if (a.clients.size && b.clients.size && !overlaps(a.clients, b.clients)) return false;
  return true;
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
  const facts = newsFacts(item.title);
  return seen.items.some((s) => {
    if (s.url === item.link) return true;
    if (similarity(fp, s.fp || []) >= 0.5) return true;
    // 옛 기록엔 facts 가 없다 — 제목이 남아 있으니 그때그때 다시 뽑는다.
    const past = s.facts ? { ...s.facts, builders: new Set(s.facts.builders), clients: new Set(s.facts.clients), types: new Set(s.facts.types) } : newsFacts(s.title);
    return sameEvent(facts, past);
  });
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

// 신문 작법 하드 게이트 10개 — secretary/skills/news-writing/SKILL.md §0 을 코드로 검사한다.
// 위반 문자열은 실제로 걸린 줄/문단을 그대로 담아, 사람이 로그만 보고 바로 어디를 고칠지 알 수 있게 한다.
const MEDIA_NAMES = [
  "더구루", "트레이드윈즈", "스플래시247", "클락슨리서치", "로이즈리스트", "로이터", "블룸버그",
  "비즈니스포스트", "헤럴드경제", "글로벌이코노믹", "오션프레스", "서울경제", "한국경제", "매일경제",
  "조선비즈", "연합뉴스", "가스캡틴", "지캡틴", "씨트레이드", "오프쇼어에너지", "헬레닉쉬핑뉴스",
];

// 소수점(74.2%)을 문장 종결로 오인하지 않도록 자릿수 사이 점을 보호한 뒤 문장 단위로 센다.
function countSentences(text) {
  const guarded = String(text || "").replace(/(\d)\.(\d)/g, "$1<DOT>$2");
  return (guarded.match(/[^.!?]+[.!?]+/g) || []).filter((s) => s.trim()).length;
}

const NUM_UNIT_RE = /\d[\d,.]*\s*(?:억|조|만|달러|원|척|%|TEU|DWT|㎥|cbm)/g;
function extractNumberTokens(text) {
  return [...new Set((String(text || "").match(NUM_UNIT_RE) || []).map((s) => s.replace(/\s+/g, "")))];
}

const BACKGROUND_OPENERS = [
  /^(최근|요즘)\s*(들어)?/,
  /수요가\s*(늘면서|증가하면서|늘어나면서|커지면서)/,
  /업계에서는/,
  /시장(이|에서는)/,
  /(전세계|글로벌)\s*(조선|해운)/,
  /친환경[^.]{0,20}(늘면서|증가하면서|확대되면서)/,
];

export function checkNewsGates(rawBody) {
  const { body: article } = splitTitle(rawBody);
  const lines = article.split("\n").filter((l) => l.trim());
  const paragraphs = article
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const problems = [];

  // 1. 불릿/번호 목록 줄 금지
  for (const line of lines) {
    const t = line.trim();
    if (/^[-*•]\s/.test(t) || /^\d+\.\s/.test(t)) {
      problems.push(`불릿/번호 목록 줄 금지 — "${t.slice(0, 60)}" 를 평문 문장으로 풀어써라(열거는 △로).`);
    }
  }

  // 2. 마크다운 기호(##, **, __) 금지
  for (const line of lines) {
    const t = line.trim();
    if (/^#{2,}\s/.test(t)) problems.push(`마크다운 소제목(##) 금지 — "${t.slice(0, 60)}" 를 소제목 없이 평문으로 이어써라.`);
    if (t.includes("**")) problems.push(`마크다운 굵게(**) 금지 — "${t.slice(0, 60)}" 강조는 작은따옴표로 대체.`);
    if (t.includes("__")) problems.push(`마크다운 강조(__) 금지 — "${t.slice(0, 60)}"`);
  }

  // 3. '~에 따르면' 2회 초과 금지
  const ttMatches = article.match(/에\s*따르면/g) || [];
  if (ttMatches.length > 2) {
    problems.push(`'~에 따르면' 표현이 ${ttMatches.length}회 등장(허용 2회) — 두 번째부터는 간접서술로 바꿔라.`);
  }

  // 4. 같은 매체명 2회 이상 금지
  for (const name of MEDIA_NAMES) {
    const count = article.split(name).length - 1;
    if (count >= 2) {
      problems.push(`매체명 '${name}' 이(가) 본문에 ${count}회 등장(허용 1회) — 두 번째부터는 매체명 없이 사건 주체로 서술하라.`);
    }
  }

  // 5. 물음표로 끝나는 소제목/문장 금지
  for (const line of lines) {
    const t = line.trim();
    if (t && /[?？]\s*$/.test(t)) {
      problems.push(`물음표로 끝나는 문장/소제목 금지 — "${t.slice(0, 60)}" 를 평서형 사실 문장으로 바꿔라.`);
    }
  }

  const lead = paragraphs[0] || "";

  // 6. 리드 3문장 초과 금지
  const leadSentences = countSentences(lead);
  if (lead && leadSentences > 3) {
    problems.push(`리드 문단이 ${leadSentences}문장이다(한도 3문장) — "${lead.slice(0, 80)}"`);
  }

  // 7. 리드 숫자가 본문에서 반복되면 금지
  if (paragraphs.length > 1 && lead) {
    const rest = paragraphs.slice(1).join("\n");
    for (const tok of extractNumberTokens(lead)) {
      if (rest.includes(tok)) {
        problems.push(`리드의 숫자 '${tok}' 가 본문에서 같은 값으로 반복된다 — 본문에서는 새 정보를 추가하거나 다른 표현으로 바꿔라.`);
      }
    }
  }

  // 8. 리드가 배경·시황·업계 동향으로 시작하면 금지
  if (lead && BACKGROUND_OPENERS.some((re) => re.test(lead))) {
    problems.push(`리드가 배경 설명/시장 동향으로 시작한다(사건이 먼저 와야 함) — "${lead.slice(0, 60)}"`);
  }

  // 9. 금지어 — 결론적으로/정리하면/요약하자면
  for (const w of ["결론적으로", "정리하면", "요약하자면"]) {
    if (article.includes(w)) {
      problems.push(`금지어 '${w}' 사용 — 마지막 문단은 요약이 아니라 새 사실이어야 한다.`);
    }
  }

  // 10. 문단 4문장 초과 금지
  paragraphs.forEach((p, i) => {
    const n = countSentences(p);
    if (n > 4) problems.push(`${i + 1}번째 문단이 ${n}문장이다(한도 4문장) — "${p.slice(0, 80)}"`);
  });

  return problems;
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
    gate: checkNewsGates,
    stream: true,
  });
  if (!r.ok) return { ok: false, error: r.error, pick };

  const seen = loadSeen();
  const facts = newsFacts(pick.title);
  seen.items.push({
    url: pick.link,
    title: pick.title,
    fp: fingerprint(pick.title),
    // Set 은 JSON 으로 안 나가니 배열로 남긴다(읽을 때 다시 Set 으로 만든다).
    facts: { builders: [...facts.builders], clients: [...facts.clients], types: [...facts.types], count: facts.count },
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
