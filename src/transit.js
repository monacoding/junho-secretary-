// 대중교통 통근 소요시간 — ODsay 경로탐색. 부동산 후보지→직장 도어투도어 비교.
// 중요: ODsay 앱은 서비스 URI(detail.press)로 도메인 검증 → 호출 시 Referer 헤더 필수.
// 인증키 ODSAY_KEY, 도메인 ODSAY_REFERER(기본 https://detail.press).
import { USER_CALL } from "./config.js";

const BASE = "https://api.odsay.com/v1/api";

// 자주 쓰는 지점 좌표(경도 x, 위도 y). 근사값 — 정확 좌표는 필요시 보정.
export const PLACES = {
  운정중앙역: { x: 126.7715, y: 37.7151 },        // GTX-A 파주 운정
  식사동위시티: { x: 126.7989, y: 37.6836 },       // 위시티일산자이
  서울파이낸스센터: { x: 126.9780, y: 37.5657 },   // 형 근무지(SFC, 시청)
  을지로입구역: { x: 126.9822, y: 37.5660 },
  현대백화점무역센터: { x: 127.0587, y: 37.5087 }, // 아내 근무 후보지
  현대백화점판교: { x: 127.1112, y: 37.3947 },
  현대백화점목동: { x: 126.8666, y: 37.5254 },
};

export function resolvePlace(name) {
  const s = (name || "").replace(/\s/g, "");
  if (PLACES[s]) return { ...PLACES[s], name: s };
  const k = Object.keys(PLACES).find((k) => s.includes(k) || k.includes(s));
  return k ? { ...PLACES[k], name: k } : null;
}

// ODsay 경로탐색 호출(Referer 필수). 반환: 경로 배열.
export async function transitPaths({ sx, sy, ex, ey, key = process.env.ODSAY_KEY, referer = process.env.ODSAY_REFERER || "https://detail.press", fetchImpl = fetch } = {}) {
  if (!key) throw new Error("ODSAY_KEY 없음 — .env에 ODsay 키를 넣어줘");
  const qs = new URLSearchParams({ SX: String(sx), SY: String(sy), EX: String(ex), EY: String(ey), apiKey: key });
  const res = await fetchImpl(`${BASE}/searchPubTransPathT?${qs}`, { headers: { "User-Agent": "Mozilla/5.0 (junho-secretary)", Referer: referer } });
  const j = JSON.parse(await res.text());
  if (j.error) {
    const e = Array.isArray(j.error) ? j.error[0] : j.error;
    throw new Error(`ODsay 오류: ${e.message || JSON.stringify(e)}`);
  }
  return (j.result?.path || []).map((p) => ({
    totalTime: p.info.totalTime, payment: p.info.payment,
    subwayTransit: p.info.subwayTransitCount, busTransit: p.info.busTransitCount,
    walk: p.info.totalWalk, pathType: p.pathType,
  }));
}

// 출발지명→도착지명 통근. 최소 소요시간 경로 반환.
export async function commute(fromName, toName, { deps = {} } = {}) {
  const from = resolvePlace(fromName), to = resolvePlace(toName);
  if (!from) return { ok: false, error: `출발지 좌표를 몰라: "${fromName}"` };
  if (!to) return { ok: false, error: `도착지 좌표를 몰라: "${toName}"` };
  const paths = await transitPaths({ sx: from.x, sy: from.y, ex: to.x, ey: to.y, key: deps.key, referer: deps.referer, fetchImpl: deps.fetchImpl });
  if (!paths.length) return { ok: false, error: "경로를 못 찾았어" };
  const best = [...paths].sort((a, b) => a.totalTime - b.totalTime)[0];
  return { ok: true, from: from.name, to: to.name, best, count: paths.length };
}

// 여러 후보지 → 같은 직장 통근 비교(빠른 순).
export async function compareCommute(fromNames, toName, { deps = {} } = {}) {
  const results = [];
  for (const f of fromNames) {
    try { const r = await commute(f, toName, { deps }); if (r.ok) results.push(r); else results.push({ ok: false, from: f, error: r.error }); }
    catch (e) { results.push({ ok: false, from: f, error: e.message }); }
  }
  results.sort((a, b) => (a.best?.totalTime ?? 1e9) - (b.best?.totalTime ?? 1e9));
  return { ok: true, to: resolvePlace(toName)?.name || toName, results };
}

export function formatCommute(res) {
  if (!res.ok) return `${USER_CALL}, 통근 계산 실패 😢 ${res.error}`;
  const b = res.best;
  const tr = [b.subwayTransit ? `지하철 ${b.subwayTransit}회` : "", b.busTransit ? `버스 ${b.busTransit}회` : ""].filter(Boolean).join("+") || "환승 없음";
  return `${USER_CALL}, ${res.from}→${res.to} 통근이야\n  최속 ${b.totalTime}분 · ${tr} · 요금 ${b.payment}원 · 도보 ${b.walk}m\n  (대안 경로 ${res.count}개 중 가장 빠른 것)`;
}

export function formatCompare(res) {
  const L = [`${USER_CALL}, ${res.to}까지 통근 비교야 (빠른 순)`];
  res.results.forEach((r, i) => {
    if (r.ok) { const b = r.best; L.push(`  ${i + 1}. ${r.from} — ${b.totalTime}분 · 환승 지하철${b.subwayTransit}/버스${b.busTransit} · ${b.payment}원`); }
    else L.push(`  · ${r.from} — 실패(${r.error})`);
  });
  return L.join("\n");
}

// ── CLI: npm run transit -- "운정중앙역" "서울파이낸스센터"  |  npm run transit -- compare "운정중앙역,식사동위시티" "서울파이낸스센터" ──
if (process.argv[1] && process.argv[1].endsWith("transit.js")) {
  const args = process.argv.slice(2);
  (async () => {
    if (args[0] === "compare") {
      const res = await compareCommute(args[1].split(","), args[2]);
      console.log(formatCompare(res));
    } else {
      const res = await commute(args[0], args[1]);
      console.log(formatCommute(res));
    }
  })().catch((e) => { console.error("에러:", e.message); process.exit(1); });
}
