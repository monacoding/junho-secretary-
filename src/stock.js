// 실시간 주가 조회 — Finnhub Quote API. 인증은 무료 API 키 1개(FINNHUB_API_KEY).
//   node src/stock.js TSLA          # 단건 시세 출력
//   node src/stock.js 테슬라 엔비디아  # 여러 개
// 내장 fetch 만 사용(의존성 0). 키/네트워크 주입 가능 → 테스트/오프라인.
import { USER_CALL } from "./config.js";

const QUOTE_API = "https://finnhub.io/api/v1/quote";
const SEARCH_API = "https://finnhub.io/api/v1/search";

// 한국어/별칭 → 티커. 자주 묻는 미국 대형주 위주(없으면 원문 티커로 시도).
export const SYMBOL_ALIASES = {
  테슬라: "TSLA", tesla: "TSLA",
  애플: "AAPL", apple: "AAPL",
  엔비디아: "NVDA", nvidia: "NVDA",
  구글: "GOOGL", google: "GOOGL", 알파벳: "GOOGL",
  아마존: "AMZN", amazon: "AMZN",
  마이크로소프트: "MSFT", microsoft: "MSFT", ms: "MSFT",
  메타: "META", meta: "META", 페이스북: "META",
  넷플릭스: "NFLX", netflix: "NFLX",
  팔란티어: "PLTR", palantir: "PLTR",
  amd: "AMD", 인텔: "INTC", intel: "INTC",
  코인베이스: "COIN", coinbase: "COIN",
};

// 명령/조사 표현을 걷어내고 종목 토큰만 남긴다.
function stripStockWords(s) {
  return String(s)
    .replace(/(?:주가|주식|시세|현재가|종가|얼마|확인|조회|알려줘|알려|좀|지금|실시간|확인해줘|확인해|봐줘|봐|얼마야|얼마니|이?의)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// 텍스트에서 첫 종목 심볼을 뽑는다. 별칭 우선, 없으면 대문자 티커(1~5자) 추정.
export function extractSymbol(text) {
  const lower = String(text).toLowerCase();
  // 별칭은 긴 것 우선(겹침 방지)
  const aliases = Object.keys(SYMBOL_ALIASES).sort((a, b) => b.length - a.length);
  for (const a of aliases) {
    if (lower.includes(a.toLowerCase())) return SYMBOL_ALIASES[a];
  }
  const cleaned = stripStockWords(text);
  // 명시적 티커: 1~5 영문 대문자(.KS 같은 접미사 허용)
  const m = cleaned.match(/\b([A-Za-z]{1,5}(?:\.[A-Za-z]{1,3})?)\b/);
  if (m) return m[1].toUpperCase();
  return null;
}

// 주가 조회처럼 보이는가 (라우팅 보조용)
export function looksLikeStock(text) {
  return /주가|시세|현재가|종가|주식\s*(?:얼마|확인|조회|알려)|stock\s*(?:price|quote)/i.test(String(text));
}

// 더 폭넓은 감지: 명시적 키워드가 없어도 "종목명 + 가격어"면 주가 질의로 본다.
// 예: "테슬라 얼마야", "엔비디아 어때", "애플 올랐어?" (자연스러운 말투/음성 보완)
export function looksLikeStockQuery(text) {
  const t = String(text);
  if (looksLikeStock(t)) return true;
  const lower = t.toLowerCase();
  const hasAlias = Object.keys(SYMBOL_ALIASES).some((a) => lower.includes(a.toLowerCase()));
  if (!hasAlias) return false;
  return /얼마|어때|올랐|내렸|떨어|빠졌|상승|하락|시황|얼만|몇\s*(?:불|달러)|가격|주식/.test(t);
}

// 키 확인(없으면 안내). 우선순위: 인자 > FINNHUB_API_KEY > STOCK_API_KEY
function resolveKey(explicit) {
  return explicit || process.env.FINNHUB_API_KEY || process.env.STOCK_API_KEY || "";
}

// 단건 시세. 반환: {ok, symbol, price, change, percent, open, high, low, prevClose, error}
export async function getQuote(symbol, { apiKey, fetchImpl = fetch } = {}) {
  const key = resolveKey(apiKey);
  if (!key) return { ok: false, symbol, error: "no_key" };
  if (!symbol) return { ok: false, symbol, error: "심볼을 못 찾았어" };
  let data;
  try {
    const res = await fetchImpl(`${QUOTE_API}?symbol=${encodeURIComponent(symbol)}&token=${key}`);
    if (res.status === 401 || res.status === 403) return { ok: false, symbol, error: "auth" };
    if (!res.ok) return { ok: false, symbol, error: `HTTP ${res.status}` };
    data = await res.json();
  } catch (e) {
    return { ok: false, symbol, error: e.message };
  }
  // Finnhub: c=현재가, d=변동, dp=변동%, o/h/l, pc=전일종가. 없는 종목이면 c=0
  if (!data || typeof data.c !== "number" || data.c === 0) {
    return { ok: false, symbol, error: "종목을 못 찾았어" };
  }
  return {
    ok: true,
    symbol,
    price: data.c,
    change: data.d,
    percent: data.dp,
    open: data.o,
    high: data.h,
    low: data.l,
    prevClose: data.pc,
  };
}

// 회사명/티커 검색(보조). 반환: 첫 결과 심볼 or null.
export async function searchSymbol(query, { apiKey, fetchImpl = fetch } = {}) {
  const key = resolveKey(apiKey);
  if (!key) return null;
  try {
    const res = await fetchImpl(`${SEARCH_API}?q=${encodeURIComponent(query)}&token=${key}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data?.result?.[0]?.symbol || null;
  } catch {
    return null;
  }
}

// 한준호 톤 한 줄 응답.
export function formatQuoteReply(q) {
  if (!q.ok) {
    if (q.error === "no_key") return `${USER_CALL}, 주가 조회 키(FINNHUB_API_KEY)가 아직 안 들어갔어. .env에 넣어주면 바로 될 거야!`;
    if (q.error === "auth") return `${USER_CALL}, 핀허브 키가 안 먹혀 😢 키 다시 확인해줄래?`;
    return `${USER_CALL}, ${q.symbol || "그 종목"} 시세를 못 가져왔어 (${q.error}).`;
  }
  const arrow = q.change > 0 ? "▲" : q.change < 0 ? "▼" : "·";
  const sign = q.change > 0 ? "+" : "";
  const pct = typeof q.percent === "number" ? `${sign}${q.percent.toFixed(2)}%` : "";
  const mood = q.change > 0 ? "올랐네 📈" : q.change < 0 ? "빠졌어 📉" : "그대로야";
  return `${USER_CALL}, ${q.symbol} 지금 $${q.price.toLocaleString()} ${arrow} (${sign}${q.change?.toFixed(2)} / ${pct}) ${mood}\n전일 $${q.prevClose} · 오늘 ${q.low}~${q.high}`;
}

// 텍스트 한 줄 → 시세 응답(브레인에서 호출). 심볼 못 찾으면 검색 폴백.
export async function handleStockQuery(text, { deps = {} } = {}) {
  const fetchImpl = deps.fetchImpl || fetch;
  const apiKey = deps.apiKey;
  let symbol = extractSymbol(text);
  let q = symbol ? await getQuote(symbol, { apiKey, fetchImpl }) : { ok: false, symbol: null, error: "심볼을 못 찾았어" };
  // 별칭/티커로 못 찾았으면 회사명 검색으로 한 번 더 시도
  if (!q.ok && q.error === "종목을 못 찾았어") {
    const found = await searchSymbol(stripStockWords(text) || text, { apiKey, fetchImpl });
    if (found && found !== symbol) q = await getQuote(found, { apiKey, fetchImpl });
  }
  if (!q.ok && q.error === "심볼을 못 찾았어") {
    return `${USER_CALL}, 어떤 종목 볼까? '테슬라 주가' 처럼 종목명이나 티커(TSLA)로 말해줘!`;
  }
  return formatQuoteReply(q);
}

// 직접 실행
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  if (!args.length) { console.error("usage: node src/stock.js <종목|티커> ..."); process.exit(1); }
  for (const a of args) {
    // eslint-disable-next-line no-await-in-loop
    console.log(await handleStockQuery(a, {}));
  }
}
