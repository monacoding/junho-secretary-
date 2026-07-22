// ARGUS 종목 리포트 렌더러 — governance DB(corp/price) + 이하늘 분석(JSON) → HTML → PDF.
// daily-stock-report.js 와 수동 생성 양쪽에서 재사용.
import { writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { USER_CALL, BOT_NAME } from "./config.js";

const CHROME = process.env.CHROME_BIN ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const n = (x) => Math.round(x * 100) / 100;
const won = (v) => (v >= 10000 ? (v / 10000).toFixed(v >= 100000 ? 0 : 1) + "만" : v.toLocaleString());
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ---------- 차트 ----------
function priceChart(closes, dates) {
  const W = 520, H = 190, padL = 46, padR = 12, padT = 14, padB = 24;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const min = Math.min(...closes), max = Math.max(...closes), span = max - min || 1;
  const nP = closes.length;
  const X = (i) => padL + (i / (nP - 1)) * plotW;
  const Y = (v) => padT + (1 - (v - min) / span) * plotH;
  const pts = closes.map((c, i) => `${n(X(i))},${n(Y(c))}`).join(" ");
  const area = `${padL},${padT + plotH} ${pts} ${padL + plotW},${padT + plotH}`;
  let grid = "";
  for (let k = 0; k <= 4; k++) {
    const v = min + (span * k) / 4, y = n(Y(v));
    grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e5e9f0" stroke-width="1"/>`;
    grid += `<text x="${padL - 6}" y="${y + 3}" text-anchor="end" font-size="7" fill="#8894a8">${won(v)}</text>`;
  }
  let xl = "";
  for (const i of [0, Math.floor(nP * 0.25), Math.floor(nP * 0.5), Math.floor(nP * 0.75), nP - 1]) {
    const d = dates[i]; const lbl = `${d.slice(2, 4)}.${d.slice(4, 6)}`;
    xl += `<text x="${n(X(i))}" y="${H - 7}" text-anchor="middle" font-size="7" fill="#8894a8">${lbl}</text>`;
  }
  const hiI = closes.indexOf(max);
  const hi = `<circle cx="${n(X(hiI))}" cy="${n(Y(max))}" r="2.5" fill="#c0392b"/><text x="${n(X(hiI))}" y="${n(Y(max)) - 5}" text-anchor="middle" font-size="7" fill="#c0392b" font-weight="700">최고 ${won(max)}</text>`;
  const cur = `<circle cx="${n(X(nP - 1))}" cy="${n(Y(closes[nP - 1]))}" r="2.8" fill="#0a1c33"/><text x="${n(X(nP - 1))}" y="${n(Y(closes[nP - 1])) + 12}" text-anchor="end" font-size="7.5" fill="#0a1c33" font-weight="700">현재 ${won(closes[nP - 1])}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" xmlns="http://www.w3.org/2000/svg">${grid}<polygon points="${area}" fill="#0a1c33" opacity="0.06"/><polyline points="${pts}" fill="none" stroke="#0a1c33" stroke-width="1.4"/>${hi}${cur}${xl}</svg>`;
}

function finChart(fin) {
  const W = 340, H = 190, padL = 40, padR = 40, padT = 16, padB = 26;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const yrs = fin.years, rev = fin.revenue, mgn = fin.opMargin;
  const maxRev = Math.max(...rev) * 1.25 || 1;
  const bw = plotW / yrs.length, cx = (i) => padL + bw * i + bw / 2;
  let bars = "", lbls = "";
  yrs.forEach((yr, i) => {
    const h = (rev[i] / maxRev) * plotH, x = padL + bw * i + bw * 0.2, w = bw * 0.6, y = padT + plotH - h;
    bars += `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="#3d5a80" rx="2"/>`;
    bars += `<text x="${n(cx(i))}" y="${n(y) - 4}" text-anchor="middle" font-size="8" fill="#0a1c33" font-weight="700">${(rev[i] / 10000).toFixed(2)}조</text>`;
    lbls += `<text x="${n(cx(i))}" y="${H - 8}" text-anchor="middle" font-size="8" fill="#56637a">${yr}</text>`;
  });
  const maxM = Math.max(5, Math.ceil(Math.max(...mgn.map((m) => Math.abs(m))) / 5) * 5);
  const my = (m) => padT + (1 - m / maxM) * plotH;
  const mpts = mgn.map((m, i) => `${n(cx(i))},${n(my(m))}`).join(" ");
  let mdots = "";
  mgn.forEach((m, i) => {
    mdots += `<circle cx="${n(cx(i))}" cy="${n(my(m))}" r="2.6" fill="#b7902a"/><text x="${n(cx(i))}" y="${n(my(m)) - 6}" text-anchor="middle" font-size="7.5" fill="#b7902a" font-weight="700">${m}%</text>`;
  });
  let raxis = "";
  [0, maxM / 2, maxM].forEach((m) => { raxis += `<text x="${W - padR + 6}" y="${n(my(m)) + 3}" font-size="7" fill="#b7902a">${m}%</text>`; });
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" xmlns="http://www.w3.org/2000/svg">${bars}<polyline points="${mpts}" fill="none" stroke="#b7902a" stroke-width="1.6"/>${mdots}${lbls}${raxis}</svg>`;
}

function radarChart(axes) {
  const W = 340, H = 210, cx = W / 2, cy = H / 2 + 4, R = 74, N = axes.length;
  const ang = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / N;
  const pt = (i, r) => [cx + r * Math.cos(ang(i)), cy + r * Math.sin(ang(i))];
  let rings = "";
  [0.25, 0.5, 0.75, 1].forEach((f) => {
    rings += `<polygon points="${axes.map((_, i) => pt(i, R * f).map(n).join(",")).join(" ")}" fill="none" stroke="#e5e9f0" stroke-width="1"/>`;
  });
  let spokes = "", labels = "";
  axes.forEach((a, i) => {
    const [x, y] = pt(i, R);
    spokes += `<line x1="${cx}" y1="${cy}" x2="${n(x)}" y2="${n(y)}" stroke="#e5e9f0" stroke-width="1"/>`;
    const [lx, ly] = pt(i, R + 15);
    const anchor = Math.abs(lx - cx) < 8 ? "middle" : lx > cx ? "start" : "end";
    const parts = a.label.split("\n");
    parts.forEach((t, k) => { labels += `<text x="${n(lx)}" y="${n(ly) + k * 9}" text-anchor="${anchor}" font-size="8" fill="#0a1c33" font-weight="600">${esc(t)}</text>`; });
    labels += `<text x="${n(lx)}" y="${n(ly) + parts.length * 9}" text-anchor="${anchor}" font-size="7.5" fill="#b7902a" font-weight="700">${a.v}</text>`;
  });
  const poly = axes.map((a, i) => pt(i, R * (Math.max(0, a.v) / 100)).map(n).join(",")).join(" ");
  let dots = "";
  axes.forEach((a, i) => { const [x, y] = pt(i, R * (Math.max(0, a.v) / 100)); dots += `<circle cx="${n(x)}" cy="${n(y)}" r="2.2" fill="#0a1c33"/>`; });
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" xmlns="http://www.w3.org/2000/svg">${rings}${spokes}<polygon points="${poly}" fill="#b7902a" opacity="0.18" stroke="#b7902a" stroke-width="1.6"/>${dots}${labels}</svg>`;
}

// ---------- HTML ----------
// data: { corp(=corp json), closes, dates, analysis(=이하늘 JSON), selection, docId, dateStr, priceDate }
export function buildReportHtml(data) {
  const { corp, closes, dates, analysis: a, selection, docId, dateStr, priceDate } = data;
  const f = corp.financials || {};
  const axes = [
    { label: "이사회\n독립성", v: corp.axes.board.score },
    { label: "주주권리", v: corp.axes.shareholder.score },
    { label: "감사기구", v: corp.axes.audit.score },
    { label: "공시\n투명성", v: corp.axes.disclosure.score },
    { label: "소유구조", v: corp.axes.ownership.score },
  ];
  const cur = closes[closes.length - 1];
  const mcapJo = (corp.mcap / 10000).toFixed(2);
  const opm = f.opMargin ? f.opMargin[f.opMargin.length - 1] : null;
  const li = (arr) => (arr || []).map((x) => `<li>${esc(x)}</li>`).join("");
  const plan = a.plan || {};
  return `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><style>
@page { size: A4; margin: 16mm 15mm 18mm 15mm; }
* { box-sizing: border-box; }
body { font-family:-apple-system,"Apple SD Gothic Neo","Helvetica Neue",sans-serif; color:#16202e; font-size:10.5px; line-height:1.55; margin:0; }
header { display:flex; align-items:center; justify-content:space-between; border-bottom:2.5px solid #0a1c33; padding-bottom:12px; }
.brand { display:flex; align-items:center; gap:12px; }
.brand h1 { font-size:20px; letter-spacing:3px; margin:0; color:#0a1c33; font-weight:800; }
.brand .tag { font-size:8px; letter-spacing:2px; color:#b7902a; margin-top:2px; font-weight:600; }
.docmeta { text-align:right; font-size:8.5px; color:#56637a; line-height:1.7; } .docmeta b { color:#0a1c33; }
.title-block { margin:14px 0 8px; } .title-block h2 { font-size:17px; margin:0 0 4px; color:#0a1c33; }
.title-block .sub { font-size:10px; color:#56637a; }
.badge { display:inline-block; background:#0a1c33; color:#fff; font-size:8px; padding:2px 8px; border-radius:3px; letter-spacing:1px; margin-right:5px; }
.badge.gold { background:#b7902a; }
h3 { font-size:12px; color:#0a1c33; margin:16px 0 6px; padding-left:8px; border-left:3px solid #b7902a; }
.summary { background:#f4f6fa; border:1px solid #dde3ee; border-radius:6px; padding:11px 14px; margin:10px 0; font-size:10px; } .summary b { color:#0a1c33; }
.pick { background:#fbf8f0; border:1px solid #ece0c0; border-left:4px solid #b7902a; border-radius:6px; padding:8px 12px; margin:8px 0; font-size:9.4px; color:#5a4a1e; }
table { width:100%; border-collapse:collapse; margin:6px 0; font-size:9.3px; }
th { background:#0a1c33; color:#fff; padding:5px 8px; text-align:left; font-weight:600; }
td { padding:4px 8px; border-bottom:1px solid #e5e9f0; } tr:nth-child(even) td { background:#f8fafc; }
.kpi-row { display:flex; gap:9px; margin:10px 0; }
.kpi { flex:1; border:1px solid #dde3ee; border-radius:6px; padding:8px 10px; background:#fff; }
.kpi .label { font-size:8px; color:#56637a; } .kpi .val { font-size:15px; font-weight:800; color:#0a1c33; margin-top:2px; }
.kpi .val.down { color:#c0392b; } .kpi .val.up { color:#1e7d47; }
.charts { display:flex; gap:12px; margin:8px 0; }
.card { flex:1; border:1px solid #dde3ee; border-radius:6px; padding:8px 10px 6px; background:#fff; }
.card .ct { font-size:9px; font-weight:700; color:#0a1c33; } .card .cs { font-size:7.5px; color:#8894a8; margin-bottom:2px; }
.two { display:flex; gap:12px; } .two > div { flex:1; }
ul { margin:4px 0; padding-left:16px; } li { margin:2px 0; }
.verdict { border-left:4px solid #b7902a; background:#fbf8f0; padding:10px 14px; margin:10px 0; font-size:10.5px; font-style:italic; color:#3a2f14; }
.risk { color:#c0392b; font-weight:600; } .up { color:#1e7d47; font-weight:600; }
.plan { background:#0a1c33; color:#eef2f8; border-radius:6px; padding:11px 14px; margin:10px 0; font-size:9.6px; } .plan b { color:#f0c860; } .plan .row { margin:3px 0; }
.sources { font-size:8px; color:#56637a; margin-top:8px; } .sources a { color:#3d5a80; }
.disc { font-size:7.5px; color:#8894a8; margin-top:12px; border-top:1px dashed #ccd4e0; padding-top:6px; }
footer { position:fixed; bottom:7mm; left:15mm; right:15mm; border-top:1px solid #dde3ee; padding-top:5px; display:flex; justify-content:space-between; font-size:7.5px; color:#8894a8; }
</style></head><body>
<header><div class="brand">
  <svg width="42" height="42" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <circle cx="50" cy="50" r="46" fill="none" stroke="#0a1c33" stroke-width="4"/>
    <path d="M12 50 Q50 20 88 50 Q50 80 12 50 Z" fill="none" stroke="#0a1c33" stroke-width="3.5"/>
    <circle cx="50" cy="50" r="13" fill="#0a1c33"/><circle cx="50" cy="50" r="6" fill="#b7902a"/>
    <line x1="50" y1="50" x2="82" y2="30" stroke="#b7902a" stroke-width="2.5"/>
    <path d="M62 50 A12 12 0 0 1 58 59" fill="none" stroke="#b7902a" stroke-width="2"/></svg>
  <div><h1>ARGUS</h1><div class="tag">DAILY EQUITY PICK</div></div>
</div><div class="docmeta">
  <div>DOC. <b>${esc(docId)}</b></div><div>발행일 <b>${esc(dateStr)}</b> (KST)</div>
  <div>기준 종가 <b>${esc(priceDate)}</b></div><div>분석 · <b>이하늘</b> / 승인 · ${BOT_NAME}</div>
</div></header>
<div class="title-block">
  <span class="badge">EQUITY</span><span class="badge gold">KR · ${esc(corp.market)}</span>
  <h2>${esc(corp.name)} (${esc(corp.code)}) — 오늘의 집중 분석</h2>
  <div class="sub">${esc(corp.sector)} · ${esc(corp.industry)} · 거버넌스·재무·차트 통합</div>
</div>
<div class="pick"><b>오늘 이 종목 —</b> ${esc(selection)}</div>
<div class="summary"><b>핵심 요약 —</b> ${esc(a.summary)}</div>
<div class="kpi-row">
  <div class="kpi"><div class="label">현재가 (${esc(priceDate)})</div><div class="val">${cur.toLocaleString()}원</div></div>
  <div class="kpi"><div class="label">시가총액</div><div class="val">${mcapJo}조</div></div>
  <div class="kpi"><div class="label">PER / PBR</div><div class="val">${f.per ?? "-"} / ${f.pbr ?? "-"}</div></div>
  <div class="kpi"><div class="label">최근 OPM</div><div class="val ${opm != null && opm < 5 ? "down" : ""}">${opm != null ? opm + "%" : "-"}</div></div>
  <div class="kpi"><div class="label">거버넌스</div><div class="val up">${esc(corp.score.grade)} · ${corp.score.total}</div></div>
</div>
<div class="charts"><div class="card" style="flex:1.6">
  <div class="ct">주가 추이 (일봉, 종가)</div><div class="cs">${esc(dates[0])} ~ ${esc(dates[dates.length - 1])} · ${dates.length}거래일</div>
  ${priceChart(closes, dates)}
</div></div>
<div class="charts">
  <div class="card"><div class="ct">매출 · 영업이익률 추이</div><div class="cs">막대=매출(조), 금색선=영업이익률(%)</div>${f.revenue ? finChart(f) : "<div style='font-size:8px;color:#8894a8;padding:20px'>재무 데이터 없음</div>"}</div>
  <div class="card"><div class="ct">거버넌스 5축 (자체 산출, ${f.fiscalYear || corp.fiscalYear} 사업연도)</div><div class="cs">DART 공시 기반 · 종합 ${corp.score.total} / ${esc(corp.score.grade)}</div>${radarChart(axes)}</div>
</div>
<h3>① 투자의견</h3>
<div class="verdict">${esc(a.opinion)} — 확신도 ${a.confidence}%. ${esc(a.opinionNote || "")}</div>
<h3>② 강세 vs 약세 논리</h3>
<div class="two">
  <div><p style="font-size:9.5px;font-weight:700;color:#1e7d47;margin:2px 0">▲ 강세 (Bull)</p><ul>${li(a.bull)}</ul></div>
  <div><p style="font-size:9.5px;font-weight:700;color:#c0392b;margin:2px 0">▼ 약세 (Bear)</p><ul>${li(a.bear)}</ul></div>
</div>
<h3>③ 거버넌스가 매매에 주는 함의</h3>
<p style="margin:4px 0">${esc(a.govImplication)}</p>
<h3>④ 매출·마진·밸류 진단</h3>
<p style="margin:4px 0">${esc(a.marginView)}</p>
<h3>⑤ 실전 트레이딩 플랜</h3>
<div class="plan">
  <div class="row"><b>진입</b> · ${esc(plan.entry)}</div>
  <div class="row"><b>손절</b> · ${esc(plan.stop)}</div>
  <div class="row"><b>목표</b> · ${esc(plan.target)}</div>
  <div class="row"><b>사이징</b> · ${esc(plan.sizing)}</div>
  <div class="row"><b>트리거</b> · ${esc(plan.triggers)}</div>
</div>
<h3>⑥ 결론</h3><ul>${li(a.conclusion)}</ul>
<div class="sources"><b>출처 —</b> 거버넌스: 사장님 DART 공시 파이프라인(${corp.fiscalYear} 사업연도) · 재무/주가: governance DB · 최신 이슈: ${(a.sources || []).map((s) => `<a>${esc(s)}</a>`).join(" · ") || "이하늘 WebSearch"}</div>
<div class="disc">본 리포트는 ${USER_CALL}(태형) 내부 참고용으로 이하늘(트레이더)이 작성하고 ${BOT_NAME}가 승인한 자료이며 투자 권유가 아니다. 거버넌스 점수는 DART 공시 기반 자체 산출값(특정 평가기관 공식등급 아님). 종목 선정은 정량 스크리닝 결과이며 매수 추천이 아니다. 최종 판단·책임은 투자자 본인.</div>
<footer><span>ARGUS DAILY EQUITY PICK · ${esc(docId)}</span><span>${esc(corp.name)}(${esc(corp.code)}) · CONFIDENTIAL</span></footer>
</body></html>`;
}

export function htmlToPdf(html, htmlPath, pdfPath) {
  writeFileSync(htmlPath, html);
  execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer",
    `--print-to-pdf=${pdfPath}`, `file://${htmlPath}`], { stdio: ["ignore", "ignore", "ignore"] });
  return pdfPath;
}
