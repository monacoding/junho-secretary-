// 부동산 실거래가 — 공공데이터포털 국토부 API 실시간 조회.
// web-reach.js 패턴: 소스별 fetcher + 캐시 + (선택)claude 인사이트. 인증키: DATA_GO_KR_KEY.
// 게이트웨이 간헐 403 대비 재시도. 지역명→법정동코드(시군구 5자리) 로컬 테이블.
// 경매 맥락 근거자료: "이 동네 실거래 시세" 뽑아 하석민 권리분석/입찰가 판단에 물림.
import { runClaudeJson } from "./claude-agent.js";
import { readCache, writeCache, pruneCache } from "./cache.js";
import { sleep as defaultSleep } from "./util.js";
import { USER_CALL } from "./config.js";

const BASE = "https://apis.data.go.kr/1613000";
const CACHE = "realestate-cache.json";
const PYEONG = 3.3058; // 1평 = 3.3058㎡

// 물건종류 → 실거래가 엔드포인트(형 data.go.kr 계정 승인 기준).
// 아파트=상세(Dev)만 승인, 오피스텔=일반 승인. 연립다세대·단독은 미승인(활용신청 시 자동으로 붙음).
export const TRADE_ENDPOINTS = {
  아파트: "RTMSDataSvcAptTradeDev/getRTMSDataSvcAptTradeDev",
  오피스텔: "RTMSDataSvcOffiTrade/getRTMSDataSvcOffiTrade",
  연립다세대: "RTMSDataSvcRHTrade/getRTMSDataSvcRHTrade",
  단독다가구: "RTMSDataSvcSHTrade/getRTMSDataSvcSHTrade",
};
// 종류별 물건명 필드(응답 XML 태그가 다름).
export const NAME_FIELD = { 아파트: "aptNm", 오피스텔: "offiNm", 연립다세대: "mhouseNm", 단독다가구: "houseType" };

// 시군구 법정동코드(앞 5자리) — 서울 25구 + 주요 수도권/광역시. 필요시 확장.
export const LAWD = {
  종로구: "11110", 중구: "11140", 용산구: "11170", 성동구: "11200", 광진구: "11215",
  동대문구: "11230", 중랑구: "11260", 성북구: "11290", 강북구: "11305", 도봉구: "11320",
  노원구: "11350", 은평구: "11380", 서대문구: "11410", 마포구: "11440", 양천구: "11470",
  강서구: "11500", 구로구: "11530", 금천구: "11545", 영등포구: "11560", 동작구: "11590",
  관악구: "11620", 서초구: "11650", 강남구: "11680", 송파구: "11710", 강동구: "11740",
  "성남시 분당구": "41135", "성남시 수정구": "41131", "성남시 중원구": "41133",
  "고양시 덕양구": "41281", "용인시 수지구": "41465", "수원시 영통구": "41117",
  분당구: "41135", 수지구: "41465", 해운대구: "26350", 수영구: "26500",
  파주시: "41480", 운정: "41480", "고양시 일산동구": "41285", "고양시 일산서구": "41287",
  일산동구: "41285", 일산서구: "41287", 식사동: "41285",
};

// 지역명/코드 → 법정동코드 5자리. 숫자 5자리면 그대로. 긴 키 우선 매칭.
export function resolveLawd(region) {
  const s = (region || "").trim();
  const m = s.match(/\b(\d{5})\b/);
  if (m) return m[1];
  const keys = Object.keys(LAWD).sort((a, b) => b.length - a.length);
  for (const k of keys) if (s.includes(k)) return LAWD[k];
  return null;
}

// 텍스트에서 물건종류 감지. 기본 아파트.
export function detectType(text) {
  const s = text || "";
  if (/오피스텔|오피스|op\b/i.test(s)) return "오피스텔";
  if (/빌라|연립|다세대/.test(s)) return "연립다세대";
  if (/단독|다가구/.test(s)) return "단독다가구";
  return "아파트";
}

// 최근 n개월의 YYYYMM 목록(당월 → 과거).
export function recentYms(n = 3, now = new Date()) {
  const out = [];
  const d = new Date(now.getFullYear(), now.getMonth(), 1);
  for (let i = 0; i < n; i++) {
    out.push(`${d.getFullYear()}${pad(d.getMonth() + 1)}`);
    d.setMonth(d.getMonth() - 1);
  }
  return out;
}

function tag(block, name) {
  const m = block.match(new RegExp(`<${name}>([^<]*)</${name}>`));
  return m ? m[1].trim() : "";
}
function pad(n) { return String(n).padStart(2, "0"); }

// 실거래가 XML → 거래 배열. 금액 단위는 만원.
export function parseItems(xml, type = "아파트") {
  const nameField = NAME_FIELD[type] || "aptNm";
  return [...(xml || "").matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => {
    const b = m[1];
    const amount = Number((tag(b, "dealAmount") || "").replace(/[,\s]/g, "")) || 0;
    const area = Number(tag(b, "excluUseAr")) || 0;
    return {
      name: tag(b, nameField) || tag(b, "aptNm") || tag(b, "offiNm") || "",
      amount, area, floor: tag(b, "floor"),
      year: tag(b, "dealYear"), month: tag(b, "dealMonth"), day: tag(b, "dealDay"),
      dong: tag(b, "umdNm"), jibun: tag(b, "jibun"),
      buildYear: tag(b, "buildYear"), deal: tag(b, "dealingGbn"),
    };
  });
}

// 한 종류·한 달 실거래 조회(게이트웨이 간헐 403 → 재시도).
export async function fetchTrades({ type = "아파트", lawdCd, ymd, key = process.env.DATA_GO_KR_KEY, numOfRows = 300, fetchImpl = fetch, retries = 3, sleep = defaultSleep } = {}) {
  if (!key) throw new Error("DATA_GO_KR_KEY 없음 — .env에 인증키를 넣어줘");
  const ep = TRADE_ENDPOINTS[type];
  if (!ep) throw new Error(`지원 안 하는 종류: ${type}`);
  const qs = new URLSearchParams({ serviceKey: key, LAWD_CD: lawdCd, DEAL_YMD: ymd, numOfRows: String(numOfRows), pageNo: "1" });
  const url = `${BASE}/${ep}?${qs}`;
  let last = "";
  for (let i = 0; i < retries; i++) {
    const res = await fetchImpl(url, { headers: { "User-Agent": "Mozilla/5.0 (junho-secretary)" } });
    const text = await res.text();
    if (text.includes("<item>") || text.includes("<totalCount>")) return parseItems(text, type);
    if (/NOT_REGISTERED|SERVICE_KEY|UNAUTHORIZED/i.test(text)) throw new Error("인증키 미등록/오류(활용신청·키 확인)");
    last = text.replace(/\s+/g, " ").slice(0, 60);
    if (i < retries - 1) await sleep(400 * (i + 1));
  }
  throw new Error(`조회 실패(게이트웨이 ${type}): ${last || "빈 응답"}`);
}

// 거래 배열 → 시세 통계(만원 단위).
export function computeStats(items) {
  const list = (items || []).filter((i) => i.amount > 0);
  if (!list.length) return { count: 0 };
  const amts = list.map((i) => i.amount).sort((a, b) => a - b);
  const sum = amts.reduce((a, b) => a + b, 0);
  const pp = list.filter((i) => i.area > 0).map((i) => i.amount / (i.area / PYEONG));
  const avgPy = pp.length ? pp.reduce((a, b) => a + b, 0) / pp.length : 0;
  const recent = [...list]
    .sort((a, b) => key(b).localeCompare(key(a)))
    .slice(0, 5);
  return {
    count: list.length,
    avg: Math.round(sum / list.length),
    median: amts[Math.floor(amts.length / 2)],
    min: amts[0], max: amts[amts.length - 1],
    avgPerPyeong: Math.round(avgPy),
    recent,
  };
}
function key(i) { return `${i.year}${pad(Number(i.month))}${pad(Number(i.day))}`; }

// 만원 → "N억 N,NNN만" 표기.
export function won(manwon) {
  if (!manwon) return "-";
  const eok = Math.floor(manwon / 10000);
  const rest = manwon % 10000;
  if (eok && rest) return `${eok}억 ${rest.toLocaleString()}만`;
  if (eok) return `${eok}억`;
  return `${rest.toLocaleString()}만`;
}

// 메인: 지역+종류 최근 months개월 실거래 → 통계(+선택 claude 인사이트). 캐시.
export async function analyzeTrades(input, { months = 3, withInsight = false, force = false, now = new Date(), deps = {} } = {}) {
  const fetchImpl = deps.fetchImpl || fetch;
  const runJson = deps.runJson || runClaudeJson;
  const type = deps.type || detectType(input);
  const rawRegion = deps.region || input;
  const lawdCd = resolveLawd(rawRegion);
  if (!lawdCd) return { ok: false, error: `지역을 못 찾았어(시군구명이나 5자리 법정동코드로 알려줘): "${rawRegion}"` };
  // 표시용 지역명: 매칭된 법정동 키(있으면), 없으면 원문.
  const region = Object.keys(LAWD).find((k) => LAWD[k] === lawdCd && rawRegion.includes(k)) || rawRegion;

  const yms = recentYms(months, now);
  const cacheKey = `${type}:${lawdCd}:${yms.join(",")}`;
  const cache = readCache(CACHE);
  if (!force && cache[cacheKey] && !withInsight) return { ...cache[cacheKey], cached: true, ok: true };

  let all = [];
  const errors = [];
  for (const ymd of yms) {
    try { all = all.concat(await fetchTrades({ type, lawdCd, ymd, fetchImpl })); }
    catch (e) { errors.push(`${ymd}: ${e.message}`); }
  }
  if (!all.length) return { ok: false, error: errors[0] || "실거래가 없어(해당 기간 거래 0건)", type, lawdCd, region };

  const stats = computeStats(all);
  const entry = { type, region, lawdCd, months: yms, stats, source: "국토부 실거래가(data.go.kr)" };

  if (withInsight) {
    const prompt = [
      `너는 부동산 시세를 실거래로 브리핑하는 비서야. 아래는 ${region} ${type} 최근 ${months}개월 실거래 통계(만원 단위)야.`,
      JSON.stringify({ 건수: stats.count, 평균: stats.avg, 중앙값: stats.median, 최저: stats.min, 최고: stats.max, 평당평균: stats.avgPerPyeong }),
      "이 시세로 경매 입찰가를 판단할 때의 관점(평균 대비 안전마진, 편차 주의점)을 담아 한국어 JSON만 출력해.",
      '형식: {"핵심":"","시세평":"","경매관점":""}',
    ].join("\n");
    const r = await runJson(prompt);
    if (r.ok && r.data) entry.insight = r.data;
  }

  cache[cacheKey] = entry;
  writeCache(CACHE, pruneCache(cache, 200));
  return { ...entry, cached: false, ok: true };
}

// 텔레그램용 정제 텍스트(볼드 없이).
export function formatReply(res) {
  if (!res.ok) return `${USER_CALL}, 실거래를 못 가져왔어 😢 ${res.error}`;
  const s = res.stats;
  const L = [`${USER_CALL}, ${res.region} ${res.type} 실거래 시세야 (최근 ${res.months.length}개월·${res.source})`];
  L.push("");
  L.push(`거래 ${s.count}건`);
  L.push(`평균 ${won(s.avg)} · 중앙값 ${won(s.median)}`);
  L.push(`최저 ${won(s.min)} ~ 최고 ${won(s.max)}`);
  if (s.avgPerPyeong) L.push(`평당 평균 ${won(s.avgPerPyeong)}`);
  if (s.recent?.length) {
    L.push("", "최근 거래:");
    s.recent.forEach((r) => L.push(`  · ${r.dong} ${r.name} ${r.area}㎡ ${r.floor}층 — ${won(r.amount)} (${r.year}.${r.month}.${r.day})`));
  }
  if (res.insight) {
    if (res.insight.핵심) L.push("", `핵심: ${res.insight.핵심}`);
    if (res.insight.경매관점) L.push(`경매관점: ${res.insight.경매관점}`);
  }
  return L.join("\n");
}

// ── CLI: npm run realestate -- "강남구 오피스텔" [--months 3] [--insight] ──
if (process.argv[1] && process.argv[1].endsWith("realestate.js")) {
  const args = process.argv.slice(2);
  let months = 3, withInsight = false;
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--insight") withInsight = true;
    else if (a === "--months") months = Number(args[++i]) || 3;
    else if (a.startsWith("--months=")) months = Number(a.split("=")[1]) || 3;
    else if (!a.startsWith("--")) rest.push(a);
  }
  const input = rest.join(" ");
  if (!input) { console.log('사용법: npm run realestate -- "강남구 오피스텔" [--months 3] [--insight]'); process.exit(0); }
  analyzeTrades(input, { months, withInsight })
    .then((res) => console.log(formatReply(res)))
    .catch((e) => { console.error("에러:", e.message); process.exit(1); });
}
