// 한국부동산원 R-ONE 부동산통계 — 지역별 아파트 매매가격지수 → 상승률 순위.
// realestate.js(실거래가)와 짝: 이쪽은 "지수·추세(상승률)", 저쪽은 "실제 거래가". 인증키 REB_STATS_KEY.
import { USER_CALL } from "./config.js";

const BASE = "https://www.reb.or.kr/r-one/openapi";

// 통계표 — (월) 지역별 아파트 매매지수 = 시도·권역 상승률용, (분기) 시군구별 = 더 세밀.
export const STATBL = {
  아파트매매_지역월: { id: "A_2024_00178", cycle: "MM" },
  아파트매매_시군구분기: { id: "A_2024_00180", cycle: "QY" },
  아파트전세_지역월: { id: "A_2024_00190", cycle: "MM" },
};

// 통계자료 조회. START/END_WRTTIME(YYYYMM/YYYYQ)로 기간 한정.
export async function fetchStat({ id, cycle, start, end, key = process.env.REB_STATS_KEY, pSize = 1000, fetchImpl = fetch } = {}) {
  if (!key) throw new Error("REB_STATS_KEY 없음 — .env에 부동산원 인증키를 넣어줘");
  const qs = new URLSearchParams({ KEY: key, STATBL_ID: id, DTACYCLE_CD: cycle, Type: "json", pIndex: "1", pSize: String(pSize) });
  if (start) qs.set("START_WRTTIME", start);
  if (end) qs.set("END_WRTTIME", end);
  const res = await fetchImpl(`${BASE}/SttsApiTblData.do?${qs}`, { headers: { "User-Agent": "Mozilla/5.0 (junho-secretary)" } });
  const text = await res.text();
  let j;
  try { j = JSON.parse(text); } catch { throw new Error(`부동산원 응답 파싱 실패: ${text.slice(0, 80)}`); }
  const blk = j.SttsApiTblData;
  if (!Array.isArray(blk)) {
    const msg = j?.RESULT?.MESSAGE || text.slice(0, 80);
    throw new Error(`부동산원 조회 실패: ${msg}`);
  }
  const rowObj = blk.find((x) => x.row);
  return rowObj ? rowObj.row : [];
}

// 지역별 시계열 → 최근 vs months 이전 변동률(%) 순위. 지수 항목만 사용.
export function rankByChange(rows, { months = 3, item = "지수" } = {}) {
  const byRegion = {};
  for (const r of rows) {
    if (item && r.ITM_NM && r.ITM_NM !== item) continue;
    const name = r.CLS_NM || r.CLS_FULLNM;
    if (!name) continue;
    (byRegion[name] = byRegion[name] || []).push({ t: String(r.WRTTIME_IDTFR_ID), v: Number(r.DTA_VAL), full: r.CLS_FULLNM || name });
  }
  const out = [];
  for (const series of Object.values(byRegion)) {
    series.sort((a, b) => a.t.localeCompare(b.t));
    if (series.length < months + 1) continue;
    const last = series[series.length - 1];
    const prev = series[series.length - 1 - months];
    if (!prev.v || !last.v) continue;
    out.push({
      region: series[0].full, latest: last.t, from: prev.t,
      index: round2(last.v), change: round2(((last.v - prev.v) / prev.v) * 100),
    });
  }
  return out.sort((a, b) => b.change - a.change);
}

// 최근 상승률 순위(월간 지역별 아파트 매매지수 기준).
export async function riseRanking({ months = 3, top = 10, now = new Date(), deps = {} } = {}) {
  const fetchImpl = deps.fetchImpl || fetch;
  const s = STATBL.아파트매매_지역월;
  // 최근 넉넉히(months+6개월) 범위만 당겨서 최신 시점 확보.
  const end = `${now.getFullYear()}${pad(now.getMonth() + 1)}`;
  const startD = new Date(now.getFullYear(), now.getMonth() - (months + 6), 1);
  const start = `${startD.getFullYear()}${pad(startD.getMonth() + 1)}`;
  const rows = await fetchStat({ id: s.id, cycle: s.cycle, start, end, fetchImpl });
  if (!rows.length) return { ok: false, error: "부동산원 데이터가 비었어(기간/통계표 확인)" };
  const ranked = rankByChange(rows, { months });
  const asOf = ranked[0]?.latest;
  return { ok: true, months, asOf, up: ranked.slice(0, top), down: ranked.slice(-top).reverse(), all: ranked };
}

export function formatRanking(res) {
  if (!res.ok) return `${USER_CALL}, 부동산원 상승률을 못 가져왔어 😢 ${res.error}`;
  const L = [`${USER_CALL}, 전국 아파트 매매가격 상승률 순위야 (한국부동산원 지수, 최근 ${res.months}개월, ${fmtMonth(res.asOf)} 기준)`];
  L.push("", "상승 TOP:");
  res.up.filter((r) => r.change > 0).forEach((r, i) => L.push(`  ${i + 1}. ${r.region} ${sign(r.change)} (지수 ${r.index})`));
  if (res.down?.length) {
    L.push("", "하락/약세:");
    res.down.filter((r) => r.change < 0).slice(0, 5).forEach((r) => L.push(`  · ${r.region} ${sign(r.change)}`));
  }
  return L.join("\n");
}

function pad(n) { return String(n).padStart(2, "0"); }
function round2(n) { return Math.round(n * 100) / 100; }
function fmtMonth(t) { return t ? `${t.slice(0, 4)}.${t.slice(4, 6)}` : "-"; }
function sign(n) { return `${n >= 0 ? "+" : ""}${n}%`; }

// ── CLI: npm run reb -- [--months 3] [--top 10] ──
if (process.argv[1] && process.argv[1].endsWith("reb-stats.js")) {
  const args = process.argv.slice(2);
  let months = 3, top = 10;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--months") months = Number(args[++i]) || 3;
    else if (args[i] === "--top") top = Number(args[++i]) || 10;
  }
  riseRanking({ months, top })
    .then((res) => console.log(formatRanking(res)))
    .catch((e) => { console.error("에러:", e.message); process.exit(1); });
}
