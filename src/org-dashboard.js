// 패턴포지 조직 상태 대시보드 — org/ 폴더를 읽어 한 장의 HTML 관제판으로 렌더.
// 디자인 방향: 'AI 슬롭' 클리셰(인디고 그라데이션·둥근 카드·이모지 아이콘) 배제 —
// 공장 관제판/신문 조판 무드: 종이색 배경, 잉크 검정, 모노스페이스 숫자, 1px 헤어라인.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";
import { join } from "node:path";

const COOLDOWN_MS = Number(process.env.ORG_COOLDOWN_MS ?? 90 * 60 * 1000);

function readJson(p, fb) { try { return JSON.parse(readFileSync(p, "utf8")); } catch { return fb; } }
function esc(s) { return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

function readCycles(company, n = 12) {
  try {
    return readFileSync(join(company, "org", "log.jsonl"), "utf8").split("\n").filter(Boolean)
      .map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean).slice(-n);
  } catch { return []; }
}

function readEmployees(company) {
  const base = join(company, "employees");
  const out = [];
  try {
    for (const slug of readdirSync(base)) {
      const persona = join(base, slug, "AGENT.md");
      if (!existsSync(persona)) continue;
      const name = (readFileSync(persona, "utf8").match(/^#\s*([^\n—-]+)/m)?.[1] || slug).trim();
      let last = null;
      try {
        const lines = readFileSync(join(base, slug, "log.jsonl"), "utf8").trim().split("\n");
        last = JSON.parse(lines[lines.length - 1]);
      } catch { /* 이력 없음 */ }
      out.push({ slug, name, last });
    }
  } catch { /* 직원 폴더 없음 */ }
  return out;
}

function isRunning(company) {
  try { return execSync(`pgrep -f "org-cli.js ${company}"`, { encoding: "utf8" }).trim().length > 0; }
  catch { return false; }
}

// 평균점수 스파크라인 — 잉크색 꺾은선 하나(장식 없음).
function sparkline(cycles, w = 220, h = 36) {
  const pts = cycles.filter((c) => c.avgScore != null);
  if (pts.length < 2) return "";
  const xs = pts.map((c, i) => 4 + (i * (w - 8)) / (pts.length - 1));
  const ys = pts.map((c) => h - 4 - ((c.avgScore - 1) / 4) * (h - 8));
  const d = xs.map((x, i) => `${i ? "L" : "M"}${x.toFixed(1)},${ys[i].toFixed(1)}`).join(" ");
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${d}" fill="none" stroke="#1A1A1A" stroke-width="1.5"/></svg>`;
}

export function renderOrgDashboard(company) {
  const state = readJson(join(company, "org", "state.json"), { cycle: 0 });
  const cycles = readCycles(company);
  const backlog = readJson(join(company, "org", "backlog.json"), []);
  const open = backlog.filter((b) => b.status !== "done");
  const learnings = readJson(join(company, "org", "learnings.json"), []).sort((a, b) => b.trust - a.trust).slice(0, 6);
  let approvals = [];
  try { approvals = readFileSync(join(company, "org", "APPROVALS.md"), "utf8").split("\n").filter((l) => l.startsWith("- [ ]")); } catch { /* 없음 */ }
  const plan = readJson(join(company, "org", "cycles", String(state.cycle), "plan.json"), null)
    || readJson(join(company, "org", "cycles", String(state.cycle + 1), "plan.json"), null);
  const employees = readEmployees(company);
  const running = isRunning(company);
  const nextAt = state.lastRunAt ? new Date(state.lastRunAt + COOLDOWN_MS) : null;
  const nextStr = nextAt ? nextAt.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Seoul" }) : "—";

  const cycleRows = [...cycles].reverse().map((c) => `<tr>
    <td class="num">${c.cycle}</td><td class="num">${esc((c.kst || "").slice(5, 16))}</td>
    <td class="num">${c.ran}</td><td class="num">${c.avgScore ?? "—"}</td>
    <td class="num">${c.newLearnings}</td><td class="num">${c.held || 0}</td></tr>`).join("");

  const empRows = employees.map((e) => `<tr>
    <td>${esc(e.name)}</td>
    <td>${e.last ? esc(String(e.last.task).slice(0, 56)) : "<span class=dim>기록 없음</span>"}</td>
    <td class="num">${e.last?.kst ? esc(e.last.kst.slice(5, 16)) : "—"}</td></tr>`).join("");

  return `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="refresh" content="30">
<title>PATTERN FORGE — 운영 관제</title>
<style>
  :root { --ink:#1A1A1A; --dim:#8A8578; --line:#D9D4C8; --paper:#F7F5EF; --ok:#2E6B3C; --bad:#A3372B; }
  * { margin:0; padding:0; box-sizing:border-box; }
  body { background:var(--paper); color:var(--ink); font:14px/1.55 "Apple SD Gothic Neo",-apple-system,sans-serif; padding:28px 32px; }
  .num, .mono { font-family:"SF Mono",Menlo,monospace; font-variant-numeric:tabular-nums; font-size:12.5px; }
  header { display:flex; justify-content:space-between; align-items:baseline; border-bottom:2px solid var(--ink); padding-bottom:10px; }
  h1 { font-size:17px; letter-spacing:.12em; font-weight:800; }
  h1 small { font-weight:400; letter-spacing:0; color:var(--dim); margin-left:10px; font-size:12px; }
  .stat { display:flex; gap:28px; }
  .stat b { font-family:"SF Mono",Menlo,monospace; font-size:15px; font-weight:600; }
  .stat span { font-size:11px; color:var(--dim); display:block; letter-spacing:.08em; }
  .live { color:${running ? "var(--ok)" : "var(--bad)"}; }
  main { display:grid; grid-template-columns:3fr 2fr; gap:0 36px; margin-top:8px; }
  @media (max-width:760px){ main { grid-template-columns:1fr; } }
  section { padding:16px 0 20px; border-bottom:1px solid var(--line); }
  section h2 { font-size:11px; letter-spacing:.14em; color:var(--dim); font-weight:700; margin-bottom:10px; }
  table { width:100%; border-collapse:collapse; }
  th { font-size:10.5px; text-align:left; color:var(--dim); font-weight:600; letter-spacing:.06em; border-bottom:1px solid var(--ink); padding:0 8px 4px 0; }
  td { padding:5px 8px 5px 0; border-bottom:1px solid var(--line); vertical-align:top; }
  td.num, th.num { text-align:left; }
  .dim { color:var(--dim); }
  ul { list-style:none; }
  li { padding:5px 0; border-bottom:1px solid var(--line); font-size:13px; }
  li .t { font-family:"SF Mono",Menlo,monospace; font-size:11px; color:var(--dim); margin-right:8px; }
  .note { font-size:13px; border-left:2px solid var(--ink); padding-left:10px; }
  footer { margin-top:14px; font-size:11px; color:var(--dim); }
</style></head><body>
<header>
  <h1>PATTERN FORGE<small>AI 프린트온디맨드 · 운영 관제판</small></h1>
  <div class="stat">
    <div><b class="live">${running ? "가동 중" : "정지"}</b><span>상태</span></div>
    <div><b>${state.cycle}</b><span>누적 사이클</span></div>
    <div><b>${esc((state.kst || "—").slice(5))}</b><span>마지막 사이클</span></div>
    <div><b>${running ? nextStr : "—"}</b><span>다음 사이클(예정)</span></div>
  </div>
</header>
<main>
<div>
  <section><h2>이번 사이클 방침</h2>
    <p class="note">${esc(plan?.note || "계획 없음")}</p></section>
  <section><h2>사이클 이력 · 평균점수 추이 ${sparkline(cycles)}</h2>
    <table><tr><th class="num">#</th><th class="num">시각</th><th class="num">실행</th><th class="num">평균점수</th><th class="num">새 교훈</th><th class="num">보류</th></tr>${cycleRows}</table></section>
  <section><h2>직원별 최근 작업</h2>
    <table><tr><th>직원</th><th>과제</th><th class="num">시각</th></tr>${empRows}</table></section>
</div>
<div>
  <section><h2>사장님 승인 대기 — ${approvals.length}건</h2>
    ${approvals.length ? `<ul>${approvals.slice(0, 5).map((a) => `<li>${esc(a.replace("- [ ] ", "").slice(0, 90))}</li>`).join("")}</ul>` : `<p class="dim">없음</p>`}</section>
  <section><h2>백로그 — 미결 ${open.length}건</h2>
    <ul>${open.slice(0, 8).map((b) => `<li><span class="t">${esc(b.owner || "미배정")}</span>${esc(String(b.title).slice(0, 64))}</li>`).join("")}</ul></section>
  <section><h2>조직 기억 — 신뢰도 상위</h2>
    <ul>${learnings.map((f) => `<li><span class="t">${f.trust.toFixed(2)}</span>${esc(f.text.slice(0, 90))}</li>`).join("")}</ul></section>
</div>
</main>
<footer>30초마다 자동 갱신 · 원본: ${esc(company)}/org · 정지 명령은 한준호에게</footer>
</body></html>`;
}
