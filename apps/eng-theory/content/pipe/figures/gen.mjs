// 배관 압력강하 보고서용 도해 5종(SVG) 생성기 — 차트는 실계산(Colebrook/L-M) 기반.
// 사용: node apps/eng-theory/content/pipe/figures/gen.mjs  (figures/ 에 svg 5개 생성)
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = dirname(fileURLToPath(import.meta.url));
const INK = "#22252e", EMBER = "#d9481c", STEEL = "#6a7180", GRID = "#e7e3dc", PAPER = "#ffffff";
// 시퀀셜 램프(밝음→어둠) — 크기(ε/D, C값) 인코딩용, 곡선마다 직접 라벨 병기
const RAMP = ["#e08a5c", "#c65a24", "#9c3208", "#66250a"];
const FONT = `font-family="Apple SD Gothic Neo, sans-serif"`;

const svgOpen = (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${PAPER}"/>`;
const text = (x, y, s, size = 11, fill = INK, anchor = "start", extra = "") =>
  `<text x="${x}" y="${y}" ${FONT} font-size="${size}" fill="${fill}" text-anchor="${anchor}" ${extra}>${s}</text>`;

// ── 로그축 차트 공용 ──────────────────────────────────────────────
function logMapper(v0, v1, p0, p1) {
  const l0 = Math.log10(v0), l1 = Math.log10(v1);
  return (v) => p0 + ((Math.log10(v) - l0) / (l1 - l0)) * (p1 - p0);
}
const path = (pts) => `<path d="M${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join("L")}" fill="none"/>`;

// ── fig 1: 압력강하 3요소 도해 ────────────────────────────────────
function figComponents() {
  const W = 700, H = 300;
  let s = svgOpen(W, H);
  // 경사관 (θ≈20°): 아래-왼쪽에서 위-오른쪽으로
  const x1 = 90, y1 = 225, x2 = 570, y2 = 115, t = 26; // 관 중심선 양끝, 관 두께
  const ang = Math.atan2(y2 - y1, x2 - x1), nx = Math.sin(ang) * t / 2, ny = -Math.cos(ang) * t / 2;
  s += `<polygon points="${x1 + nx},${y1 + ny} ${x2 + nx},${y2 + ny} ${x2 - nx},${y2 - ny} ${x1 - nx},${y1 - ny}" fill="#f4ede6" stroke="${INK}" stroke-width="2"/>`;
  // 흐름 화살표 (중심선)
  s += `<defs><marker id="ar" markerWidth="10" markerHeight="8" refX="8" refY="4" orient="auto"><path d="M0,0 L9,4 L0,8 z" fill="${EMBER}"/></marker>
  <marker id="arg" markerWidth="10" markerHeight="8" refX="8" refY="4" orient="auto"><path d="M0,0 L9,4 L0,8 z" fill="${STEEL}"/></marker></defs>`;
  s += `<line x1="${x1 + 40}" y1="${y1 - 40 * Math.tan(-ang) - 9}" x2="${x2 - 120}" y2="${y2 + 120 * Math.tan(-ang) - 28}" stroke="${EMBER}" stroke-width="2.5" marker-end="url(#ar)" transform="translate(0,8)"/>`;
  s += text(300, 148, "유동 방향", 11, EMBER);
  // ① 마찰 — 벽면 지그재그
  s += `<path d="M150,232 l10,-7 l10,7 l10,-7 l10,7 l10,-7" stroke="${EMBER}" stroke-width="2" fill="none"/>`;
  s += text(150, 262, "① 마찰 f·(L/D)·(ρv²/2)", 12, INK);
  s += text(150, 278, "벽면 전단 — 수평 장배관 지배", 10, STEEL);
  // ② 정수두 — Δz 표시
  s += `<line x1="615" y1="${y2}" x2="615" y2="${y1}" stroke="${STEEL}" stroke-width="1.5" stroke-dasharray="4 3"/>`;
  s += `<line x1="600" y1="${y2}" x2="630" y2="${y2}" stroke="${STEEL}" stroke-width="1.5"/>`;
  s += `<line x1="600" y1="${y1}" x2="630" y2="${y1}" stroke="${STEEL}" stroke-width="1.5"/>`;
  s += text(640, 175, "Δz", 12, INK);
  s += text(455, 262, "② 정수두 ρm·g·Δz", 12, INK, "start");
  s += text(455, 278, "고도 변화 — 수직·라이저 지배", 10, STEEL);
  // ③ 가속 — 속도 프로파일 v1 < v2
  s += `<line x1="200" y1="196" x2="230" y2="189" stroke="${STEEL}" stroke-width="2" marker-end="url(#arg)"/>`;
  s += `<line x1="430" y1="143" x2="490" y2="129" stroke="${STEEL}" stroke-width="2" marker-end="url(#arg)"/>`;
  s += text(196, 185, "v₁", 11, STEEL);
  s += text(452, 120, "v₂ > v₁", 11, STEEL);
  s += text(300, 262, "③ 가속 G²·Δ(1/ρ)", 12, INK);
  s += text(300, 278, "팽창·플래싱 — 압축성 지배", 10, STEEL);
  s += text(W / 2, 30, "총 압력강하 = ① 마찰 + ② 정수두 + ③ 가속", 14, INK, "middle", 'font-weight="700"');
  return s + "</svg>";
}

// ── fig 2: Moody 선도 (Colebrook 실계산) ──────────────────────────
function figMoody() {
  const W = 700, H = 400, L = 70, R = 118, T = 56, B = 46;
  const px = logMapper(6e2, 1e8, L, W - R), py = logMapper(5e-3, 0.12, H - B, T);
  let s = svgOpen(W, H);
  // 그리드/축
  for (let e = 3; e <= 8; e++) { const x = px(10 ** e); s += `<line x1="${x}" y1="${T}" x2="${x}" y2="${H - B}" stroke="${GRID}"/>` + text(x, H - B + 18, `10${"⁰¹²³⁴⁵⁶⁷⁸"[e]}`, 10, STEEL, "middle"); }
  for (const f of [0.005, 0.01, 0.02, 0.05, 0.1]) { const y = py(f); s += `<line x1="${L}" y1="${y}" x2="${W - R}" y2="${y}" stroke="${GRID}"/>` + text(L - 8, y + 3, String(f), 10, STEEL, "end"); }
  s += `<rect x="${L}" y="${T}" width="${W - R - L}" height="${H - B - T}" fill="none" stroke="${STEEL}" stroke-width="1"/>`;
  s += text(W / 2 - 20, H - 12, "Reynolds 수 Re (log)", 10.5, INK, "middle");
  s += `<g transform="rotate(-90 20 ${H / 2})">${text(20, H / 2, "Darcy 마찰계수 f (log)", 10.5, INK, "middle")}</g>`;
  // 층류 f=64/Re
  const lam = []; for (let re = 6.5e2; re <= 2300; re *= 1.05) lam.push([px(re), py(64 / re)]);
  s += `<g stroke="${STEEL}" stroke-width="2" stroke-dasharray="5 3">${path(lam)}</g>`;
  s += text(px(700), py(64 / 700) - 8, "층류 64/Re", 9.5, STEEL);
  // 난류 Colebrook (고정점 반복)
  const colebrook = (Re, eD) => { let x = 7; for (let k = 0; k < 60; k++) x = -2 * Math.log10(eD / 3.7 + 2.51 * x / Re); return 1 / (x * x); };
  const cases = [[1e-2, "ε/D = 0.01"], [1e-3, "ε/D = 0.001"], [1e-4, "ε/D = 0.0001"], [0, "매끈한 관"]];
  cases.forEach(([eD, label], i) => {
    const pts = []; for (let re = 4e3; re <= 1e8; re *= 1.12) pts.push([px(re), py(colebrook(re, eD))]);
    s += `<g stroke="${RAMP[3 - i]}" stroke-width="2.2">${path(pts)}</g>`;
    s += text(W - R + 6, py(colebrook(1e8, eD)) + 3.5, label, 9.5, RAMP[3 - i]);
  });
  // 천이영역 음영
  s += `<rect x="${px(2300)}" y="${T}" width="${px(4000) - px(2300)}" height="${H - B - T}" fill="${STEEL}" opacity="0.12"/>`;
  s += text((px(2300) + px(4000)) / 2, T + 14, "천이", 9, STEEL, "middle");
  s += text(L, 24, "난류 마찰계수는 Re 와 상대조도 ε/D 로 정해진다 — Colebrook 식 실계산", 12.5, INK, "start", 'font-weight="700"');
  s += text(L, 40, "조도가 클수록 f 가 크고, 완전난류에선 Re 와 무관해진다", 10, STEEL);
  return s + "</svg>";
}

// ── fig 3: 기체 계산법 결정 플로차트 ──────────────────────────────
function figGasDecision() {
  const W = 700, H = 290;
  let s = svgOpen(W, H);
  const box = (x, y, w, h, label, sub, fill = "#f4ede6", stroke = INK) => {
    let r = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>`;
    r += text(x + w / 2, y + h / 2 + (sub ? -4 : 4), label, 11, INK, "middle", 'font-weight="700"');
    if (sub) r += text(x + w / 2, y + h / 2 + 13, sub, 9, STEEL, "middle");
    return r;
  };
  const dia = (cx, cy, w, h, l1, l2) => `<polygon points="${cx},${cy - h / 2} ${cx + w / 2},${cy} ${cx},${cy + h / 2} ${cx - w / 2},${cy}" fill="#fdf1ea" stroke="${EMBER}" stroke-width="1.8"/>`
    + text(cx, cy - 2, l1, 10.5, INK, "middle", 'font-weight="700"') + text(cx, cy + 12, l2, 10.5, INK, "middle", 'font-weight="700"');
  const arrow = (x1, y1, x2, y2, label = "", lx = 0, ly = 0) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="1.6" marker-end="url(#fa)"/>` + (label ? text(x1 + lx, (y1 + y2) / 2 + ly, label, 10, EMBER, "start", 'font-weight="700"') : "");
  s += `<defs><marker id="fa" markerWidth="9" markerHeight="7" refX="7" refY="3.5" orient="auto"><path d="M0,0 L8,3.5 L0,7 z" fill="${INK}"/></marker></defs>`;
  s += box(25, 121, 125, 56, "기체 배관", "ΔP/P₁ 계산", "#eceef2");
  s += arrow(150, 149, 208, 149);
  s += dia(283, 149, 145, 86, "ΔP/P₁", "&lt; 10% ?");
  s += arrow(283, 106, 283, 72, "예", 8, -8);
  s += box(183, 26, 200, 46, "비압축성 취급", "입구 밀도로 D-W 그대로");
  s += arrow(356, 149, 420, 149, "아니오", 2, -8);
  s += dia(495, 149, 145, 86, "ΔP/P₁", "≤ 40% ?");
  s += arrow(495, 106, 495, 72, "예", 8, -8);
  s += box(395, 26, 200, 46, "준압축성", "입구·출구 평균 밀도 사용");
  s += arrow(495, 192, 495, 214, "아니오", 12, 0);
  s += box(370, 214, 250, 46, "압축성 유동식", "등온(기본·보수적) / 짧은 단열관 Fanno");
  s += text(370, 276, "+ 초킹(Ma=1) 여부 확인 — 릴리프·블로다운 필수", 9.5, EMBER, "start", 'font-weight="700"');
  s += text(25, 15, "ΔP/P₁ 비율 하나로 계산법이 갈린다 — 10% / 40% 룰", 12.5, INK, "start", 'font-weight="700"');
  return s + "</svg>";
}

// ── fig 4: 수평관 유동양식 6종 ────────────────────────────────────
function figRegimes() {
  const W = 700, H = 330, pw = 196, ph = 64;
  let s = svgOpen(W, H);
  const LIQ = "#f3c4ab", GAS = "#ffffff";
  const pipe = (x, y, inner) => `<g><rect x="${x}" y="${y}" width="${pw}" height="${ph}" rx="10" fill="${GAS}" stroke="${INK}" stroke-width="2"/><clipPath id="c${x}${y}"><rect x="${x}" y="${y}" width="${pw}" height="${ph}" rx="10"/></clipPath><g clip-path="url(#c${x}${y})">${inner(x, y)}</g></g>`;
  const bub = (x, y, n, ymin, ymax, r) => { let g = ""; for (let i = 0; i < n; i++) { const bx = x + 12 + ((i * 37 + (i % 3) * 11) % (pw - 20)), by = y + ymin + ((i * 23) % (ymax - ymin)); g += `<circle cx="${bx}" cy="${by}" r="${r + (i % 3)}" fill="${GAS}" stroke="${STEEL}" stroke-width="1"/>`; } return g; };
  const cell = (x, y, title, sub, inner) => pipe(x, y, inner) + text(x + pw / 2, y + ph + 18, title, 11, INK, "middle", 'font-weight="700"') + text(x + pw / 2, y + ph + 32, sub, 9, STEEL, "middle");
  const y1 = 46, y2 = 178, xs = [22, 252, 482];
  // 기포류: 액체 가득 + 위쪽 기포
  s += cell(xs[0], y1, "기포류 Bubble", "기포가 상부로 몰림", (x, y) => `<rect x="${x}" y="${y}" width="${pw}" height="${ph}" fill="${LIQ}"/>` + bub(x, y, 14, 6, 26, 3));
  // 성층류: 하부 액체층
  s += cell(xs[1], y1, "성층류 Stratified", "저유속 — 중력 분리", (x, y) => `<rect x="${x}" y="${y + ph * 0.55}" width="${pw}" height="${ph * 0.45}" fill="${LIQ}"/><line x1="${x}" y1="${y + ph * 0.55}" x2="${x + pw}" y2="${y + ph * 0.55}" stroke="${STEEL}" stroke-width="1"/>`);
  // 파상류: 물결 경계
  s += cell(xs[2], y1, "파상류 Wavy", "기체 유속 증가", (x, y) => `<path d="M${x},${y + 38} q12,-10 24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0 L${x + pw},${y + ph} L${x},${y + ph} z" fill="${LIQ}"/>`);
  // 슬러그류: 큰 기체 포켓
  s += cell(xs[0], y2, "슬러그류 Slug", "압력 맥동·하중 유발 ⚠", (x, y) => `<rect x="${x}" y="${y}" width="${pw}" height="${ph}" fill="${LIQ}"/><ellipse cx="${x + 52}" cy="${y + 24}" rx="40" ry="17" fill="${GAS}" stroke="${STEEL}" stroke-width="1"/><ellipse cx="${x + 150}" cy="${y + 24}" rx="34" ry="15" fill="${GAS}" stroke="${STEEL}" stroke-width="1"/>` + bub(x, y, 5, 44, 58, 2));
  // 환상류: 벽면 액막 + 기체 코어
  s += cell(xs[1], y2, "환상류 Annular", "고속 기체 코어 + 벽 액막", (x, y) => `<rect x="${x}" y="${y}" width="${pw}" height="${ph}" fill="${LIQ}"/><rect x="${x}" y="${y + 12}" width="${pw}" height="${ph - 24}" rx="14" fill="${GAS}"/>` + bub(x, y, 4, 20, 40, 2));
  // 분무류: 액적 분산
  s += cell(xs[2], y2, "분무류 Mist", "액체가 액적으로 분산", (x, y) => { let g = ""; for (let i = 0; i < 26; i++) g += `<circle cx="${x + 8 + ((i * 29 + (i % 5) * 13) % (pw - 14))}" cy="${y + 8 + ((i * 17) % (ph - 14))}" r="1.8" fill="${EMBER}" opacity="0.75"/>`; return g; });
  s += text(22, 26, "수평관 유동양식 — 기체 유량이 늘수록 성층 → 슬러그 → 환상 → 분무로 간다", 12.5, INK, "start", 'font-weight="700"');
  s += text(22, H - 8, "판정: Baker·Mandhane 선도, Taitel-Dukler 기계론적 지도 (수직관은 기포→슬러그→천류→환상→분무)", 9.5, STEEL);
  return s + "</svg>";
}

// ── fig 5: Lockhart-Martinelli 배율 곡선 ──────────────────────────
function figLM() {
  const W = 700, H = 360, L = 64, R = 30, T = 56, B = 46;
  const px = logMapper(0.01, 100, L, W - R), py = logMapper(1, 130, H - B, T);
  let s = svgOpen(W, H);
  for (const v of [0.01, 0.1, 1, 10, 100]) { const x = px(v); s += `<line x1="${x}" y1="${T}" x2="${x}" y2="${H - B}" stroke="${GRID}"/>` + text(x, H - B + 18, String(v), 10, STEEL, "middle"); }
  for (const v of [1, 2, 5, 10, 20, 50, 100]) { const y = py(v); s += `<line x1="${L}" y1="${y}" x2="${W - R}" y2="${y}" stroke="${GRID}"/>` + text(L - 8, y + 3, String(v), 10, STEEL, "end"); }
  s += `<rect x="${L}" y="${T}" width="${W - R - L}" height="${H - B - T}" fill="none" stroke="${STEEL}" stroke-width="1"/>`;
  s += text(W / 2, H - 12, "Martinelli 파라미터 X (log) — 클수록 액체 지배", 10.5, INK, "middle");
  s += `<g transform="rotate(-90 20 ${H / 2})">${text(20, H / 2, "이상 배율 φ_L (log)", 10.5, INK, "middle")}</g>`;
  const cases = [[20, "C=20 (난류-난류)"], [12, "C=12 (층류-난류)"], [10, "C=10 (난류-층류)"], [5, "C=5 (층류-층류)"]];
  const phi = (C, X) => Math.sqrt(1 + C / X + 1 / (X * X));
  cases.forEach(([C, label], i) => {
    const pts = []; for (let X = 0.01; X <= 100; X *= 1.09) pts.push([px(X), py(phi(C, X))]);
    s += `<g stroke="${RAMP[3 - i]}" stroke-width="2.2">${path(pts)}</g>`;
    // 범례 (곡선들이 양끝에서 수렴해 직접 라벨 대신 범례 사용)
    const ly = T + 20 + i * 17, lx = W - R - 195;
    s += `<line x1="${lx}" y1="${ly - 3}" x2="${lx + 22}" y2="${ly - 3}" stroke="${RAMP[3 - i]}" stroke-width="3"/>` + text(lx + 28, ly, label, 9.5, INK);
  });
  s += text(L, 24, "액체 단독 압력강하에 φ_L² 를 곱하면 이상 압력강하가 된다", 12.5, INK, "start", 'font-weight="700"');
  s += text(L, 40, "φ_L² = 1 + C/X + 1/X² — C 는 각 상의 유동영역 조합(Chisholm)", 10, STEEL);
  return s + "</svg>";
}

const figs = { "fig-components.svg": figComponents(), "fig-moody.svg": figMoody(), "fig-gas-decision.svg": figGasDecision(), "fig-flow-regimes.svg": figRegimes(), "fig-lm.svg": figLM() };
for (const [name, svg] of Object.entries(figs)) { writeFileSync(join(OUT, name), svg, "utf8"); console.log("생성:", name); }
