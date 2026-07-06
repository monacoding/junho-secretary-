// 한화시스템(272210) ARGUS 트레이딩 보고서 → HTML → PDF
// usage: node scripts/build-hs-report.mjs
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ROOT } from "../src/config.js";

const OUT_HTML = path.join(ROOT, "reports", "hanwha-systems-report.html");
const OUT_PDF = path.join(ROOT, "reports", "hanwha-systems-report.pdf");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

// ---------- 데이터 ----------
const price = JSON.parse(fs.readFileSync("/tmp/hs_price.json", "utf8")); // [[date, close],...]
const closes = price.map((p) => p[1]);

const fin = {
  years: [2023, 2024, 2025],
  revenue: [24524.9, 28036.9, 36641.5], // 억
  op: [1225.8, 2193.5, 1199.0],
  opMargin: [5.0, 7.8, 3.3],
};
const axes = [
  { label: "이사회", label2: "독립성", v: 94.0 },
  { label: "주주권리", label2: "", v: 91.2 },
  { label: "감사기구", label2: "", v: 100.0 },
  { label: "공시", label2: "투명성", v: 31.2 },
  { label: "소유구조", label2: "", v: 61.0 },
];

// ---------- SVG 유틸 ----------
const n = (x) => Math.round(x * 100) / 100;

// 1) 주가 라인차트
function priceChart() {
  const W = 520, H = 190, padL = 44, padR = 12, padT = 14, padB = 24;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const min = Math.min(...closes), max = Math.max(...closes);
  const nP = closes.length;
  const X = (i) => padL + (i / (nP - 1)) * plotW;
  const Y = (v) => padT + (1 - (v - min) / (max - min)) * plotH;
  const pts = closes.map((c, i) => `${n(X(i))},${n(Y(c))}`).join(" ");
  const area = `${padL},${padT + plotH} ${pts} ${padL + plotW},${padT + plotH}`;
  // y 그리드 (5단계)
  let grid = "";
  const yticks = [40000, 70000, 100000, 130000, 160000];
  for (const t of yticks) {
    if (t < min - 3000 || t > max + 3000) continue;
    const y = n(Y(t));
    grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e5e9f0" stroke-width="1"/>`;
    grid += `<text x="${padL - 6}" y="${y + 3}" text-anchor="end" font-size="7" fill="#8894a8">${(t / 10000).toFixed(0)}만</text>`;
  }
  // x 라벨 (분기)
  let xl = "";
  const marks = [0, Math.floor(nP * 0.25), Math.floor(nP * 0.5), Math.floor(nP * 0.75), nP - 1];
  for (const i of marks) {
    const d = price[i][0];
    const lbl = `${d.slice(2, 4)}.${d.slice(4, 6)}`;
    xl += `<text x="${n(X(i))}" y="${H - 7}" text-anchor="middle" font-size="7" fill="#8894a8">${lbl}</text>`;
  }
  // 고점/현재 마커
  const hiI = closes.indexOf(max);
  const hi = `<circle cx="${n(X(hiI))}" cy="${n(Y(max))}" r="2.5" fill="#c0392b"/><text x="${n(X(hiI))}" y="${n(Y(max)) - 5}" text-anchor="middle" font-size="7" fill="#c0392b" font-weight="700">최고 ${(max / 10000).toFixed(2)}만</text>`;
  const cur = `<circle cx="${n(X(nP - 1))}" cy="${n(Y(closes[nP - 1]))}" r="2.8" fill="#0a1c33"/><text x="${n(X(nP - 1))}" y="${n(Y(closes[nP - 1])) + 12}" text-anchor="end" font-size="7.5" fill="#0a1c33" font-weight="700">현재 ${(closes[nP - 1] / 10000).toFixed(2)}만</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" xmlns="http://www.w3.org/2000/svg">
  ${grid}
  <polygon points="${area}" fill="#0a1c33" opacity="0.06"/>
  <polyline points="${pts}" fill="none" stroke="#0a1c33" stroke-width="1.4"/>
  ${hi}${cur}${xl}
  </svg>`;
}

// 2) 매출/영업이익 콤보 (매출 막대 + 영업이익률 라인)
function finChart() {
  const W = 340, H = 190, padL = 40, padR = 40, padT = 16, padB = 26;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const maxRev = 40000;
  const bw = plotW / fin.years.length;
  let bars = "", lbls = "";
  const cx = (i) => padL + bw * i + bw / 2;
  fin.years.forEach((yr, i) => {
    const h = (fin.revenue[i] / maxRev) * plotH;
    const x = padL + bw * i + bw * 0.2, w = bw * 0.6, y = padT + plotH - h;
    bars += `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="#3d5a80" rx="2"/>`;
    bars += `<text x="${n(cx(i))}" y="${n(y) - 4}" text-anchor="middle" font-size="8" fill="#0a1c33" font-weight="700">${(fin.revenue[i] / 10000).toFixed(2)}조</text>`;
    lbls += `<text x="${n(cx(i))}" y="${H - 8}" text-anchor="middle" font-size="8" fill="#56637a">${yr}</text>`;
  });
  // 영업이익률 라인 (우축 0~10%)
  const maxM = 10;
  const my = (m) => padT + (1 - m / maxM) * plotH;
  const mpts = fin.opMargin.map((m, i) => `${n(cx(i))},${n(my(m))}`).join(" ");
  let mdots = "";
  fin.opMargin.forEach((m, i) => {
    mdots += `<circle cx="${n(cx(i))}" cy="${n(my(m))}" r="2.6" fill="#b7902a"/>`;
    mdots += `<text x="${n(cx(i))}" y="${n(my(m)) - 6}" text-anchor="middle" font-size="7.5" fill="#b7902a" font-weight="700">${m}%</text>`;
  });
  // 우축 눈금
  let raxis = "";
  [0, 5, 10].forEach((m) => {
    raxis += `<text x="${W - padR + 6}" y="${n(my(m)) + 3}" font-size="7" fill="#b7902a">${m}%</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" xmlns="http://www.w3.org/2000/svg">
  ${bars}
  <polyline points="${mpts}" fill="none" stroke="#b7902a" stroke-width="1.6" stroke-dasharray="1"/>
  ${mdots}${lbls}${raxis}
  </svg>`;
}

// 3) 거버넌스 레이더
function radarChart() {
  const W = 340, H = 210, cx = W / 2, cy = H / 2 + 4, R = 74;
  const N = axes.length;
  const ang = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / N;
  const pt = (i, r) => [cx + r * Math.cos(ang(i)), cy + r * Math.sin(ang(i))];
  let rings = "";
  [0.25, 0.5, 0.75, 1].forEach((f) => {
    const p = axes.map((_, i) => pt(i, R * f).map(n).join(",")).join(" ");
    rings += `<polygon points="${p}" fill="none" stroke="#e5e9f0" stroke-width="1"/>`;
  });
  let spokes = "", labels = "";
  axes.forEach((a, i) => {
    const [x, y] = pt(i, R);
    spokes += `<line x1="${cx}" y1="${cy}" x2="${n(x)}" y2="${n(y)}" stroke="#e5e9f0" stroke-width="1"/>`;
    const [lx, ly] = pt(i, R + 16);
    const anchor = Math.abs(lx - cx) < 8 ? "middle" : lx > cx ? "start" : "end";
    labels += `<text x="${n(lx)}" y="${n(ly)}" text-anchor="${anchor}" font-size="8" fill="#0a1c33" font-weight="600">${a.label}</text>`;
    if (a.label2) labels += `<text x="${n(lx)}" y="${n(ly) + 9}" text-anchor="${anchor}" font-size="8" fill="#0a1c33" font-weight="600">${a.label2}</text>`;
    labels += `<text x="${n(lx)}" y="${n(ly) + (a.label2 ? 19 : 10)}" text-anchor="${anchor}" font-size="7.5" fill="#b7902a" font-weight="700">${a.v}</text>`;
  });
  const poly = axes.map((a, i) => pt(i, R * (a.v / 100)).map(n).join(",")).join(" ");
  let dots = "";
  axes.forEach((a, i) => {
    const [x, y] = pt(i, R * (a.v / 100));
    dots += `<circle cx="${n(x)}" cy="${n(y)}" r="2.2" fill="#0a1c33"/>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" xmlns="http://www.w3.org/2000/svg">
  ${rings}${spokes}
  <polygon points="${poly}" fill="#b7902a" opacity="0.18" stroke="#b7902a" stroke-width="1.6"/>
  ${dots}${labels}
  </svg>`;
}

// ---------- HTML ----------
const html = `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><style>
@page { size: A4; margin: 16mm 15mm 18mm 15mm; }
* { box-sizing: border-box; }
body { font-family:-apple-system,"Apple SD Gothic Neo","Helvetica Neue",sans-serif; color:#16202e; font-size:10.5px; line-height:1.55; margin:0; }
header { display:flex; align-items:center; justify-content:space-between; border-bottom:2.5px solid #0a1c33; padding-bottom:12px; }
.brand { display:flex; align-items:center; gap:12px; }
.brand h1 { font-size:20px; letter-spacing:3px; margin:0; color:#0a1c33; font-weight:800; }
.brand .tag { font-size:8px; letter-spacing:2px; color:#b7902a; margin-top:2px; font-weight:600; }
.docmeta { text-align:right; font-size:8.5px; color:#56637a; line-height:1.7; }
.docmeta b { color:#0a1c33; }
.title-block { margin:14px 0 8px; }
.title-block h2 { font-size:17px; margin:0 0 4px; color:#0a1c33; }
.title-block .sub { font-size:10px; color:#56637a; }
.badge { display:inline-block; background:#0a1c33; color:#fff; font-size:8px; padding:2px 8px; border-radius:3px; letter-spacing:1px; margin-right:5px; }
.badge.gold { background:#b7902a; }
h3 { font-size:12px; color:#0a1c33; margin:16px 0 6px; padding-left:8px; border-left:3px solid #b7902a; }
.summary { background:#f4f6fa; border:1px solid #dde3ee; border-radius:6px; padding:11px 14px; margin:10px 0; font-size:10px; }
.summary b { color:#0a1c33; }
table { width:100%; border-collapse:collapse; margin:6px 0; font-size:9.3px; }
th { background:#0a1c33; color:#fff; padding:5px 8px; text-align:left; font-weight:600; }
td { padding:4px 8px; border-bottom:1px solid #e5e9f0; }
tr:nth-child(even) td { background:#f8fafc; }
.kpi-row { display:flex; gap:9px; margin:10px 0; }
.kpi { flex:1; border:1px solid #dde3ee; border-radius:6px; padding:8px 10px; background:#fff; }
.kpi .label { font-size:8px; color:#56637a; letter-spacing:0.5px; }
.kpi .val { font-size:15px; font-weight:800; color:#0a1c33; margin-top:2px; }
.kpi .val.down { color:#c0392b; } .kpi .val.up { color:#1e7d47; }
.charts { display:flex; gap:12px; margin:8px 0; }
.card { flex:1; border:1px solid #dde3ee; border-radius:6px; padding:8px 10px 6px; background:#fff; }
.card .ct { font-size:9px; font-weight:700; color:#0a1c33; margin-bottom:2px; }
.card .cs { font-size:7.5px; color:#8894a8; margin-bottom:2px; }
.two { display:flex; gap:12px; }
.two > div { flex:1; }
ul { margin:4px 0; padding-left:16px; } li { margin:2px 0; }
.verdict { border-left:4px solid #b7902a; background:#fbf8f0; padding:10px 14px; margin:10px 0; font-size:10.5px; font-style:italic; color:#3a2f14; }
.risk { color:#c0392b; font-weight:600; } .up { color:#1e7d47; font-weight:600; }
.plan { background:#0a1c33; color:#eef2f8; border-radius:6px; padding:11px 14px; margin:10px 0; font-size:9.6px; }
.plan b { color:#f0c860; } .plan .row { margin:3px 0; }
.sources { font-size:8px; color:#56637a; margin-top:8px; }
.sources a { color:#3d5a80; text-decoration:none; }
.disc { font-size:7.5px; color:#8894a8; margin-top:12px; border-top:1px dashed #ccd4e0; padding-top:6px; }
footer { position:fixed; bottom:7mm; left:15mm; right:15mm; border-top:1px solid #dde3ee; padding-top:5px; display:flex; justify-content:space-between; font-size:7.5px; color:#8894a8; }
</style></head><body>
<header>
  <div class="brand">
    <svg width="42" height="42" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="46" fill="none" stroke="#0a1c33" stroke-width="4"/>
      <path d="M12 50 Q50 20 88 50 Q50 80 12 50 Z" fill="none" stroke="#0a1c33" stroke-width="3.5"/>
      <circle cx="50" cy="50" r="13" fill="#0a1c33"/><circle cx="50" cy="50" r="6" fill="#b7902a"/>
      <line x1="50" y1="50" x2="82" y2="30" stroke="#b7902a" stroke-width="2.5"/>
      <path d="M62 50 A12 12 0 0 1 58 59" fill="none" stroke="#b7902a" stroke-width="2"/>
    </svg>
    <div><h1>ARGUS</h1><div class="tag">MARKET INTELLIGENCE</div></div>
  </div>
  <div class="docmeta">
    <div>DOC. <b>ARG-043</b></div>
    <div>발행일 <b>2026-07-06</b> (KST)</div>
    <div>기준 종가 <b>2026-07-03</b></div>
    <div>분석 · <b>이하늘</b> / 승인 · 한준호</div>
  </div>
</header>

<div class="title-block">
  <span class="badge">EQUITY</span><span class="badge gold">KR · KOSPI</span>
  <h2>한화시스템 (272210) — 거버넌스·실적·매매 통합 보고서</h2>
  <div class="sub">방산·위성 구조적 성장 · DART 공시 기반 자체 거버넌스 A등급 · 마진 훼손 vs 고밸류 국면 진단</div>
</div>

<div class="summary">
  <b>핵심 요약 —</b> 매출은 <b>2년 연속 두 자릿수(’25 +30.7%, 3.66조)</b>로 방산·위성 성장 초입.
  그러나 <b>영업이익 -45.3%·OPM 3.3%</b>로 성장의 질이 훼손됐고, <b>PER 89</b>는 이미 마진 회복을 당겨 반영.
  자체 거버넌스 <b>A(78.6)</b>—이사회·감사기구 우수하나 <b class="risk">공시투명성 31점(정정공시 21.3%)</b>이 실전 리스크.
  <b>의견: 중립(비중확대 관점), 확신도 55%</b> — 추격 대신 눌림 분할.
</div>

<div class="kpi-row">
  <div class="kpi"><div class="label">현재가 (7/3)</div><div class="val">75,500원</div></div>
  <div class="kpi"><div class="label">시가총액</div><div class="val">14.26조</div></div>
  <div class="kpi"><div class="label">PER / PBR</div><div class="val down">89.5 / 2.86</div></div>
  <div class="kpi"><div class="label">’25 OPM</div><div class="val down">3.3%</div></div>
  <div class="kpi"><div class="label">거버넌스</div><div class="val up">A · 78.6</div></div>
</div>

<div class="charts">
  <div class="card" style="flex:1.6">
    <div class="ct">주가 추이 (일봉, 종가)</div>
    <div class="cs">2025-06 ~ 2026-07 · 고점 16.27만 → 반토막 되돌림, 현재 박스권</div>
    ${priceChart()}
  </div>
</div>
<div class="charts">
  <div class="card">
    <div class="ct">매출 · 영업이익률 추이</div>
    <div class="cs">막대=매출(조), 금색선=영업이익률(%)</div>
    ${finChart()}
  </div>
  <div class="card">
    <div class="ct">거버넌스 5축 (자체 산출, ’25 사업연도)</div>
    <div class="cs">DART 공시 기반 · 종합 78.6 / A</div>
    ${radarChart()}
  </div>
</div>

<h3>① 투자의견</h3>
<div class="verdict">중립(비중확대 관점) — 확신도 55%. 방향은 상방이나 지금 가격에 매수하긴 이르다. 눌림 분할매수 자리. “좋은 회사, 비싼 주가, 애매한 타이밍 — 눌림 기다렸다 태우는 종목.”</div>

<h3>② 강세 vs 약세 논리</h3>
<div class="two">
  <div>
    <p style="font-size:9.5px;font-weight:700;color:#1e7d47;margin:2px 0">▲ 강세 (Bull)</p>
    <ul>
      <li><b>톱라인 폭발</b>: 2.45→2.80→<b>3.66조(+30.7%)</b>, 방산·위성 구조 성장.</li>
      <li><b>컨센 괴리</b>: 목표 12~15만(현재 대비 +60~100%), 시장은 ’27 이익 회복 베팅.</li>
      <li><b>두꺼운 수주</b>: 2H26 초소형 SAR 6,000억·M-SAM Ⅱ 수출·L-SAM 대기.</li>
      <li><b>거버넌스 A</b>: 이사회 94·감사 100·배당성향 44.7% → 기관 편입 명분.</li>
    </ul>
  </div>
  <div>
    <p style="font-size:9.5px;font-weight:700;color:#c0392b;margin:2px 0">▼ 약세 (Bear)</p>
    <ul>
      <li><b class="risk">마진 훼손</b>: 영업이익 -45.3%, OPM 7.8→3.3% 반토막 = 질 나쁜 성장.</li>
      <li><b class="risk">극단 고밸류</b>: PER 89.5·PBR 2.86, 회복 실패 시 리레이팅 취약.</li>
      <li><b class="risk">차트 되돌림</b>: 16.27만→반토막, 거래량 60만주로 매수세 실종.</li>
      <li><b class="risk">이익 성장 제한</b>: ’26 R&D 선집행, 마진 회복은 빨라야 ’27 스토리.</li>
    </ul>
  </div>
</div>

<h3>③ 거버넌스가 매매에 주는 함의</h3>
<table>
  <tr><th>항목</th><th>수치</th><th>매매 함의</th></tr>
  <tr><td>공시투명성</td><td class="risk">31.2 (정정 21.3%)</td><td>숫자 신뢰 할인 — 첫 급등엔 풀매수 자제, 정정 리스크 감안 후 대응</td></tr>
  <tr><td>최대주주등</td><td>59.5%</td><td>지배력 강함(안정)·유통물량 얇음 → 변동성·수급 쏠림 확대</td></tr>
  <tr><td>타법인출자</td><td>18건</td><td>지분법손익이 순이익 흔듦 → 밸류는 <b>영업이익·OPM 기준</b>이 안전</td></tr>
</table>

<h3>④ 매출 성장 vs 마진·고밸류 충돌</h3>
<p style="margin:4px 0">매출 30% 성장은 진짜지만, PER89는 ‘성장’이 아니라 <b>‘성장의 질이 회복된다’</b>는 미래를 이미 당겨 반영한 값이다. ’25 OPM 3.3%는 개발비 선집행·수출 초기 저마진이 겹친 <b>트로프(바닥)</b>일 가능성. 컨센은 ’26 OPM 회복을 가정. <b>승부처는 매출이 아니라 마진 회복 속도</b> — 2~3개 분기 안에 OPM이 5%대로 올라오면 고밸류 정당화·목표가 수렴, 안 오면 PER89 재평가(하락) 트리거.</p>

<h3>⑤ 실전 트레이딩 플랜</h3>
<div class="plan">
  <div class="row"><b>진입(분할)</b> · 1차 72,000~73,000(박스 하단) / 2차 67,000~68,000(추가 눌림) — <b>75,500 추격 비권장</b></div>
  <div class="row"><b>손절</b> · 종가 기준 66,000 이탈 시 청산(박스+저점 붕괴 = 하락추세 재개)</div>
  <div class="row"><b>목표</b> · 1차 88,000~90,000(매물대) / 2차 105,000~110,000(목표가의 60~70%, 마진 회복 전제)</div>
  <div class="row"><b>사이징</b> · 고베타+PER89+얇은 물량 = 고변동. 계좌 3~5%로 시작, 손절폭 8~10% 역산해 수량 결정. 몰빵 금지·분할 필수</div>
  <div class="row"><b>상방 트리거</b> · ①SAR 6,000억 선정 ②M-SAM 수출 양산·L-SAM 수주 ③2Q26 OPM 반등 확인</div>
  <div class="row"><b>하방 트리거</b> · ①분기 마진 재차 하회 ②정정공시로 실적 하향 ③방산지수 전반 되돌림</div>
</div>

<h3>⑥ 결론</h3>
<ul>
  <li>스토리는 살아있으나(매출 +30%·목표 12~15만), ’25 마진 반토막·PER89가 발목 — 지금 가격은 회복을 미리 산 값.</li>
  <li>추격 대신 72,000·68,000 분할 진입, 66,000 손절, 88,000/105,000 목표의 리스크 관리형 접근.</li>
  <li>승부처는 마진 회복 확인 — 2Q26 실적과 SAR 수주가 방향키. 그 전까진 소규모·분할·중립.</li>
</ul>

<div class="sources"><b>출처 —</b> 형 거버넌스 파이프라인(DART 공시, ’25 사업연도) ·
<a>대신/유진/KB 컨센서스</a> · <a>FnGuide 스냅샷</a> · 주가: 네이버금융 일봉(266거래일)</div>
<div class="disc">본 보고서는 형(태형) 내부 참고용으로 이하늘(트레이더)이 작성하고 한준호가 승인한 자료이며, 투자 권유가 아니다. 거버넌스 점수는 DART 공시 기반 자체 산출값으로 특정 평가기관의 공식 등급이 아니다. 최종 투자 판단과 책임은 투자자 본인에게 있다.</div>

<footer><span>ARGUS MARKET INTELLIGENCE · ARG-043</span><span>한화시스템(272210) · CONFIDENTIAL</span></footer>
</body></html>`;

fs.writeFileSync(OUT_HTML, html);
console.log("HTML written:", OUT_HTML);

execFileSync(CHROME, [
  "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
  `--print-to-pdf=${OUT_PDF}`, `file://${OUT_HTML}`,
], { stdio: ["ignore", "ignore", "ignore"] });
console.log("PDF written:", OUT_PDF);
