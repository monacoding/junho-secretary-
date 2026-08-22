// 하석민 전용 실시간 경매 검색 도구 (madangs.com SSR 파싱).
// madangs 검색 리스트는 Next.js SSR 이라 페이지 HTML 에 물건이 그대로 담긴다.
// 매각기일(date)별 페이지를 긁어 파싱·필터해서 '아직 안 끝난(D-day>0)' 물건만 준다.
//   → 이미 매각/유찰된 지난 물건을 주는 사고(2026-07-04 교훈)를 원천 차단.
//
// 사용:
//   node secretary/agents/ha-seok-min/search.mjs [옵션]
//   --region 경기        주소 포함 키워드(기본 경기). 여러 개 쉼표: "경기,인천"
//   --type   아파트      물건종류 키워드(기본 전체). "아파트,오피스텔" 등
//   --max    30000       감정가 상한(만원 단위, 기본 무제한). 예: 3억 → 30000
//   --min    0           감정가 하한(만원)
//   --failMax 2          유찰 최대횟수(기본 무제한). 초보=2
//   --failMin 0          유찰 최소횟수
//   --days   21          오늘부터 며칠까지의 매각기일을 훑을지(기본 21)
//   --limit  20          출력 물건 수(기본 20)
//   --json               JSON 출력(기본은 사람이 읽는 표)
//
// 출력 물건은 매각기일이 미래인 것만. 정렬: 매각기일 가까운 순 → 감정가 낮은 순.

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36";

function arg(name, def = null) {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return def;
  const v = process.argv[i + 1];
  return v && !v.startsWith("--") ? v : true; // 플래그형
}

// "6억4800만원" / "4억" / "5360만원" → 원 단위 정수
function wonToInt(s) {
  if (!s) return null;
  let won = 0;
  const eok = s.match(/(\d+)\s*억/);
  const man = s.match(/억\s*(\d+)\s*만/) || (s.includes("억") ? null : s.match(/(\d+)\s*만/));
  if (eok) won += Number(eok[1]) * 1e8;
  if (man) won += Number(man[1]) * 1e4;
  if (!eok && !man) { const n = s.replace(/[^\d]/g, ""); if (n) won = Number(n); }
  return won || null;
}
const fmtWon = (n) => n == null ? "-" : (n >= 1e8 ? `${(n / 1e8).toFixed(2)}억` : `${Math.round(n / 1e4)}만`);

function ymd(d) { return d.toISOString().slice(0, 10); }

async function fetchDay(date) {
  const url = `https://madangs.com/search/schedule?date=${date}&court=99&view_mode=court`;
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) return [];
  const html = await res.text();
  const blocks = html.split('href="/caview?m_code=').slice(1);
  const out = [];
  for (const raw of blocks) {
    const mcode = (raw.match(/^\d+/) || [])[0];  // m_code 는 가변 자릿수 → 숫자만
    let t = raw.slice(0, 8000).replace(/<img[^>]*>/g, " ").replace(/srcSet="[^"]*"/g, " ")
      .replace(/<[^>]+>/g, " ").replace(/&amp;/g, " ").replace(/\s+/g, " ").trim();
    const caseNo = (t.match(/(\d{4}타경\d+)/) || [])[1] || null;
    const kind = (t.match(/([가-힣()]+)\s+\d{4}타경/) || [])[1] || null;  // 사건번호 바로 앞 한글 = 종류
    const dday = t.match(/(\d{4}\.\d{2}\.\d{2})\s*D-(\d+)/);
    const gam = (t.match(/감\s*([\d억만,]+원)/) || [])[1];
    const choi = (t.match(/최\s*([\d억만,]+원)/) || [])[1];
    const jegam = (t.match(/(\d+)%/) || [])[1];
    const fail = t.match(/유찰(\d+)회/);
    // 주소: 사건번호 뒤 ~ '토지' 전
    let addr = null;
    if (caseNo) { const seg = t.split(caseNo)[1] || ""; addr = (seg.split(/토지|감\s/)[0] || "").trim() || null; }
    out.push({
      mcode, caseNo, kind, addr,
      appraisal: wonToInt(gam), min: wonToInt(choi),
      reducePct: jegam ? Number(jegam) : null,
      failCount: fail ? Number(fail[1]) : 0,
      saleDate: dday ? dday[1] : null, dday: dday ? Number(dday[2]) : null,
      link: `https://madangs.com/caview?m_code=${mcode}`,
    });
  }
  return out;
}

async function main() {
  const regions = String(arg("region", "경기")).split(",").map((s) => s.trim()).filter(Boolean);
  const types = arg("type") ? String(arg("type")).split(",").map((s) => s.trim()) : null;
  const maxMan = arg("max") ? Number(arg("max")) * 1e4 : null;
  const minMan = arg("min") ? Number(arg("min")) * 1e4 : null;
  const failMax = arg("failMax") ? Number(arg("failMax")) : null;
  const failMin = arg("failMin") ? Number(arg("failMin")) : null;
  const days = Number(arg("days", 21));
  const limit = Number(arg("limit", 20));
  const asJson = !!arg("json", false);

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const dates = [];
  for (let i = 1; i <= days; i++) {
    const d = new Date(today); d.setDate(d.getDate() + i);
    const dow = d.getDay();
    if (dow === 0 || dow === 6) continue; // 주말 매각기일 없음
    dates.push(ymd(d));
  }

  const seen = new Set(); let all = [];
  for (const date of dates) {
    try {
      const items = await fetchDay(date);
      for (const it of items) { if (!seen.has(it.mcode)) { seen.add(it.mcode); all.push(it); } }
    } catch { /* 개별 날짜 실패 무시 */ }
  }

  // 필터: 미래 매각기일 + 지역 + 종류 + 감정가 + 유찰
  let res = all.filter((it) => it.dday != null && it.dday > 0)
    .filter((it) => it.addr && regions.some((r) => it.addr.includes(r)))
    .filter((it) => !types || (it.kind && types.some((k) => it.kind.includes(k))))
    .filter((it) => maxMan == null || (it.appraisal && it.appraisal <= maxMan))
    .filter((it) => minMan == null || (it.appraisal && it.appraisal >= minMan))
    .filter((it) => failMax == null || it.failCount <= failMax)
    .filter((it) => failMin == null || it.failCount >= failMin);

  res.sort((a, b) => (a.dday - b.dday) || ((a.appraisal || 9e15) - (b.appraisal || 9e15)));
  res = res.slice(0, limit);

  if (asJson) { console.log(JSON.stringify(res, null, 2)); return; }
  console.log(`🔎 실시간 경매 검색 · 지역[${regions.join("/")}] 종류[${types ? types.join("/") : "전체"}] `
    + `감정가[${minMan ? fmtWon(minMan) : "0"}~${maxMan ? fmtWon(maxMan) : "무제한"}] 유찰[${failMin ?? 0}~${failMax ?? "∞"}] `
    + `· 향후 ${days}일 · ${dates.length}개 기일 스캔 → ${res.length}건`);
  if (!res.length) { console.log("조건에 맞는 '진행중' 물건 없음. 조건을 넓혀봐."); return; }
  for (const it of res) {
    console.log(`\n[${it.saleDate} D-${it.dday}] ${it.kind || "?"} · ${it.caseNo || "?"}`);
    console.log(`  ${it.addr || "주소미상"}`);
    console.log(`  감정 ${fmtWon(it.appraisal)} / 최저 ${fmtWon(it.min)}${it.reducePct ? ` (${it.reducePct}%)` : ""} · 유찰 ${it.failCount}회`);
    console.log(`  ${it.link}`);
  }
  console.log(`\n※ 매각기일이 미래(D-day>0)인 것만. 권리(대항력·인수)는 각 링크 매각물건명세서로 확정 필요.`);
}

main().catch((e) => { console.error("검색 실패:", e.message); process.exit(1); });
