// 패턴포지 조직 상태 대시보드 — org/ 폴더를 읽어 한 장의 HTML '작업지시서(job ticket)'로 렌더.
// 디자인 방향(frontend-design 스킬): 회사의 업(인쇄)에서 어휘를 가져온다 —
// 사이클=쇄(印刷 run), 품질점수=망점(할프톤 도트), 직원=CMYK 잉크판 배정, 승인 대기=교정쇄(PROOF),
// 상단 인쇄 컬러 캘리브레이션 바가 시그니처. 액센트는 마젠타 잉크 하나, 사장님이 봐야 할 곳에만.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";
import { join } from "node:path";
import { BOT_NAME } from "./config.js";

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

// 품질점수(1~5) → 망점(할프톤 도트) 표기. 인쇄 QC 검사 느낌.
function halftone(score) {
  if (score == null) return "<span class=dim>—</span>";
  const filled = Math.round(score);
  let out = "";
  for (let i = 1; i <= 5; i++) out += `<span class="dot ${i <= filled ? "on" : ""}"></span>`;
  return `<span class="dots" title="${score}/5">${out}</span>`;
}

// 직원 → 잉크판 배정(총괄=K판/Key plate, 나머지 C·M·Y·S 순).
const PLATES = [["K", "#101010"], ["C", "#009FD6"], ["M", "#D6006E"], ["Y", "#E8B500"], ["S", "#8C8C8C"]];

export function renderOrgDashboard(company) {
  const state = readJson(join(company, "org", "state.json"), { cycle: 0 });
  const cycles = readCycles(company);
  const backlog = readJson(join(company, "org", "backlog.json"), []);
  const open = backlog.filter((b) => b.status !== "done");
  const learnings = readJson(join(company, "org", "learnings.json"), []).sort((a, b) => b.trust - a.trust).slice(0, 5);
  let approvals = [];
  try { approvals = readFileSync(join(company, "org", "APPROVALS.md"), "utf8").split("\n").filter((l) => l.startsWith("- [ ]")); } catch { /* 없음 */ }
  const plan = readJson(join(company, "org", "cycles", String(state.cycle), "plan.json"), null)
    || readJson(join(company, "org", "cycles", String(state.cycle + 1), "plan.json"), null);
  const employees = readEmployees(company);
  const running = isRunning(company);
  const nextAt = state.lastRunAt ? new Date(state.lastRunAt + COOLDOWN_MS) : null;
  const nextStr = nextAt ? nextAt.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Seoul" }) : "—";

  const roadmap = readJson(join(company, "org", "roadmap.json"), []);
  const nowMs = roadmap.find((m) => m.status === "now");

  // 히어로 = 상태를 한 문장으로. 통계 타일 대신 문장이 논지다.
  const hero = running
    ? `${state.cycle}쇄까지 인쇄를 마쳤고, 다음 쇄는 <em>${nextStr}</em>에 걸립니다.`
    : `${state.cycle}쇄에서 인쇄기가 <em>멈춰</em> 있습니다.`;
  const heroSub = approvals.length
    ? `사장님 교정(승인)을 기다리는 안건이 <em>${approvals.length}건</em> 있습니다.`
    : `사장님 결재 대기는 없습니다. 지금 공정은 <em>${esc(nowMs?.title || "—")}</em>${nowMs ? ` — ${esc(nowMs.desc)}` : ""} 단계입니다.`;

  // 공정 진행표 — 마일스톤 타임라인(완료=채운 사각, 진행=마젠타, 게이트=자물쇠 표기)
  const doneCount = roadmap.filter((m) => m.status === "done").length;
  const timeline = roadmap.map((m) => `
    <div class="ms ${m.status}">
      <div class="msdot"></div>
      <p class="mst">${esc(m.title)}</p>
      <p class="msd">${esc(m.desc)}</p>
    </div>`).join("");

  // 지금 걸린 작업 — 이번 사이클 배분(직원 → 과제)
  const nameBySlug = new Map(employees.map((e) => [e.slug, e.name]));
  const assignments = (plan?.assignments || []).map((a) => `<tr>
    <td class="mono" style="white-space:nowrap">${esc(nameBySlug.get(a.employee) || a.employee)}</td>
    <td>${esc(String(a.task).slice(0, 110))}${a.needsApproval ? ' <b style="color:var(--mag)">— 사장님 결재 건</b>' : ""}</td></tr>`).join("");

  const colorbar = ["#009FD6", "#D6006E", "#E8B500", "#101010", "#66C5E8", "#E86FAE", "#F2D466", "#5B5B5B", "#B3E1F2", "#F4B8D7"]
    .map((c) => `<i style="background:${c}"></i>`).join("");

  const cycleRows = [...cycles].reverse().map((c) => `<tr>
    <td class="mono">${c.cycle}쇄</td><td class="mono dim">${esc((c.kst || "").slice(5, 16))}</td>
    <td>${halftone(c.avgScore)}</td><td class="mono">${c.ran}건</td>
    <td class="mono">${c.newLearnings}</td><td class="mono">${c.held ? c.held + "건" : ""}</td></tr>`).join("");

  const empRows = employees.map((e, i) => {
    const [ltr, col] = PLATES[i] || PLATES[4];
    return `<tr>
    <td><span class="plate" style="background:${col}">${ltr}</span>${esc(e.name)}</td>
    <td>${e.last ? esc(String(e.last.task).slice(0, 52)) : "<span class=dim>—</span>"}</td>
    <td class="mono dim">${e.last?.kst ? esc(e.last.kst.slice(11, 16)) : ""}</td></tr>`;
  }).join("");

  return `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="refresh" content="30">
<title>PATTERN FORGE 작업지시서</title>
<style>
  :root { --ink:#101010; --dim:#9A9A9A; --line:#101010; --mag:#D6006E; --paper:#FFFFFF; }
  * { margin:0; padding:0; box-sizing:border-box; }
  body { background:var(--paper); color:var(--ink); font:14px/1.6 "Apple SD Gothic Neo",-apple-system,sans-serif; }
  .mono { font-family:"SF Mono",Menlo,monospace; font-size:12px; font-variant-numeric:tabular-nums; }
  .dim { color:var(--dim); }
  .bar { display:flex; height:12px; } .bar i { flex:1; }
  .wrap { max-width:1080px; margin:0 auto; padding:26px 28px 40px; }
  .ticket { display:flex; justify-content:space-between; align-items:baseline; }
  .ticket h1 { font-family:Futura,"Apple SD Gothic Neo",sans-serif; font-size:15px; font-weight:700; letter-spacing:.22em; }
  .ticket .no { font-family:"SF Mono",Menlo,monospace; font-size:11px; color:var(--dim); }
  .hero { margin:34px 0 8px; font-size:30px; line-height:1.45; font-weight:700; color:var(--ink); letter-spacing:-.01em; max-width:26em; }
  .hero em, .herosub em { font-style:normal; color:var(--mag); }
  .herosub { font-size:16px; margin-bottom:36px; font-weight:400; }
  .cols { display:grid; grid-template-columns:1.6fr 1fr; gap:0 44px; }
  @media (max-width:720px){ .cols { grid-template-columns:1fr; } .hero { font-size:23px; } }
  section { margin-bottom:34px; }
  h2 { font-family:Futura,"Apple SD Gothic Neo",sans-serif; font-size:11.5px; font-weight:700; letter-spacing:.18em; border-bottom:2.5px solid var(--ink); padding-bottom:6px; margin-bottom:2px; }
  h2 .mag { color:var(--mag); }
  table { width:100%; border-collapse:collapse; }
  td { padding:7px 10px 7px 0; border-bottom:1px solid #E8E8E8; vertical-align:baseline; font-size:13px; }
  .dots { display:inline-flex; gap:3px; align-items:center; }
  .dot { width:9px; height:9px; border-radius:50%; border:1.2px solid var(--ink); display:inline-block; }
  .dot.on { background:var(--ink); }
  .plate { display:inline-block; width:17px; height:17px; color:#fff; font:700 10px/17px Futura,sans-serif; text-align:center; margin-right:9px; }
  .proof { border:2px solid var(--mag); padding:14px 16px; position:relative; margin-top:10px; }
  .proof .stamp { position:absolute; top:-11px; right:12px; background:var(--paper); color:var(--mag); font:700 10px/1 Futura,sans-serif; letter-spacing:.2em; padding:2px 8px; border:2px solid var(--mag); }
  .proof p, .proof li { font-size:13px; }
  .proof ul { list-style:none; } .proof li { padding:4px 0; }
  ul.plain { list-style:none; } ul.plain li { padding:6px 0; border-bottom:1px solid #E8E8E8; font-size:13px; }
  ul.plain .t { font-family:"SF Mono",Menlo,monospace; font-size:10.5px; color:var(--dim); margin-right:8px; }
  .note { font-size:13.5px; padding:10px 0 0; }
  /* 공정 진행표 — 마일스톤 타임라인 */
  .road { display:flex; margin:0 0 40px; border-top:2.5px solid var(--ink); }
  .ms { flex:1; padding:12px 10px 0 0; position:relative; }
  .msdot { width:13px; height:13px; border:2px solid var(--ink); background:var(--paper); margin:-20px 0 10px; }
  .ms.done .msdot { background:var(--ink); }
  .ms.now .msdot { border-color:var(--mag); background:var(--mag); }
  .ms.gate .msdot { border-color:var(--mag); background:repeating-linear-gradient(45deg, var(--mag) 0 2px, var(--paper) 2px 4px); }
  .mst { font-family:Futura,"Apple SD Gothic Neo",sans-serif; font-size:11.5px; font-weight:700; letter-spacing:.04em; }
  .ms.now .mst { color:var(--mag); }
  .ms.gate .mst { color:var(--mag); }
  .ms.todo .mst, .ms.todo .msd { color:var(--dim); }
  .msd { font-size:10.5px; color:#6E6E6E; line-height:1.5; padding-right:6px; }
  @media (max-width:720px){ .road { flex-wrap:wrap; } .ms { flex:1 1 44%; margin-bottom:14px; } }
  footer { margin-top:10px; font-size:11px; color:var(--dim); display:flex; justify-content:space-between; }
</style></head><body>
<div class="bar">${colorbar}</div>
<div class="wrap">
  <div class="ticket"><h1>PATTERN FORGE</h1><span class="no">작업지시서 · JOB No. ${String(state.cycle).padStart(4, "0")} · ${esc((state.kst || "").slice(0, 10))}</span></div>
  <p class="hero">${hero}</p>
  <p class="herosub">${heroSub}</p>
  <div class="road">${timeline}</div>
  <div class="cols">
  <div>
    <section><h2>지금 걸린 작업 — ${state.cycle}쇄 배분</h2>
      <table>${assignments || `<tr><td class="dim">배분 정보 없음</td></tr>`}</table></section>
    <section><h2>인쇄 이력 — 쇄별 품질검사</h2>
      <table>${cycleRows}</table>
      <p class="note dim">망점 = 검수 평균점수(5점 만점) · 열: 쇄 / 시각 / 품질 / 실행 / 새 교훈 / 보류</p></section>
    <section><h2>잉크판 배정 — 오늘 공정</h2>
      <table>${empRows}</table></section>
  </div>
  <div>
    <section><h2><span class="mag">교정쇄 대기함</span> — 사장님 결재 ${approvals.length}건</h2>
      <div class="proof"><span class="stamp">PROOF</span>
      ${approvals.length ? `<ul>${approvals.slice(0, 4).map((a) => `<li>${esc(a.replace("- [ ] ", "").slice(0, 84))}</li>`).join("")}</ul>` : `<p class="dim">비어 있음 — 교정 올라오면 여기 걸립니다.</p>`}</div></section>
    <section><h2>이번 쇄 방침</h2><p class="note">${esc(plan?.note || "—")}</p></section>
    <section><h2>작업 대기열 — ${open.length}건</h2>
      <ul class="plain">${open.slice(0, 6).map((b) => `<li><span class="t">${esc(b.owner || "미배정")}</span>${esc(String(b.title).slice(0, 58))}</li>`).join("")}</ul></section>
    <section><h2>공정 노트 — 조직이 배운 것</h2>
      <ul class="plain">${learnings.map((f) => `<li><span class="t">${f.trust.toFixed(2)}</span>${esc(f.text.slice(0, 84))}</li>`).join("")}</ul></section>
  </div>
  </div>
  <footer><span>30초마다 자동 갱신 · 읽기 전용</span><span>${running ? "인쇄기 가동 중" : "인쇄기 정지"} · 정지 명령은 ${BOT_NAME}에게</span></footer>
</div>
</body></html>`;
}
