// AI 조직 엔진 — 회사 폴더 하나를 '스스로 굴러가는 조직'으로 돌리는 자율 사이클 러너.
// OpenClaw 패턴(하트비트 사이클·파일 기반 조직기억·사람 승인 게이트)과
// Hermes 패턴(교훈 신뢰도 강화/감쇠/망각 → 고신뢰 교훈의 플레이북 승격)을 회사 단위로 확장.
// 한 사이클 = 인지(회사 상태 읽기) → 계획(CEO가 직원별 과제 배분) → 실행(직원 페르소나 병렬)
//           → 평가(검수자 채점) → 학습(교훈 누적·플레이북 승격) → 적응(백로그 갱신·보고서).
// 외부 의존성 0 — node 내장 + claude 주입(deps.runJson/runText). learn.js·conductor.js 와 같은 주입 패턴.
import { mkdirSync, readFileSync, existsSync, appendFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { runClaudeText, runClaudeJson, WORKER_MODEL, callWithRetry, isTransientFailure } from "./claude-agent.js";
import { pLimit } from "./conductor.js";
import { epochToKst } from "./secretary-store.js";
import { atomicWrite, atomicWriteJson } from "./util.js";

const DEFAULT_CONCURRENCY = Number(process.env.ORG_CONCURRENCY || 3);

// ── 조직 기억(교훈) 신뢰도 상수 — learn.js 와 같은 철학 ─────────────
const NEW_TRUST = 0.5;      // 새 교훈 시작 신뢰도
const RECONFIRM_BUMP = 0.1; // 같은 교훈 재등장 시 ↑
const CYCLE_DECAY = 0.02;   // 사이클마다 자연 감쇠(재확인 없으면 서서히 잊음)
const PRUNE_BELOW = 0.2;    // 이 미만이면 망각
const PROMOTE_TRUST = 0.7;  // 플레이북(절차기억) 승격 문턱
const PROMOTE_HITS = 2;     // 승격에 필요한 재확인 횟수

// ── 경로 헬퍼 ────────────────────────────────────────────────────
function orgDir(company) { return join(company, "org"); }
function statePath(company) { return join(orgDir(company), "state.json"); }
function backlogPath(company) { return join(orgDir(company), "backlog.json"); }
function learningsPath(company) { return join(orgDir(company), "learnings.json"); }
function playbookPath(company) { return join(orgDir(company), "PLAYBOOK.md"); }
function approvalsPath(company) { return join(orgDir(company), "APPROVALS.md"); }
function cycleDir(company, n) { return join(orgDir(company), "cycles", String(n)); }
function logPath(company) { return join(orgDir(company), "log.jsonl"); }

function readJson(path, fallback) {
  try { return JSON.parse(readFileSync(path, "utf8")); } catch { return fallback; }
}
function readHead(path, maxChars = 2500) {
  try { return readFileSync(path, "utf8").slice(0, maxChars); } catch { return ""; }
}
// 산출물 경로는 반드시 회사 폴더 안 — 경로 탈출 차단.
export function safeDeliverablePath(company, rel) {
  const cleaned = String(rel || "").replace(/^\/+/, "").trim();
  if (!cleaned) return null;
  const abs = resolve(company, cleaned);
  if (!abs.startsWith(resolve(company) + "/")) return null;
  return abs;
}

// ── 직원 명단: employees/<slug>/AGENT.md 스캔 ────────────────────
export function loadEmployees(company) {
  const base = join(company, "employees");
  let slugs = [];
  try { slugs = readdirSync(base, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name); } catch { return []; }
  const out = [];
  for (const slug of slugs) {
    const p = join(base, slug, "AGENT.md");
    if (!existsSync(p)) continue;
    const persona = readFileSync(p, "utf8");
    const name = (persona.match(/^#\s*([^\n—-]+)/m)?.[1] || slug).trim();
    out.push({ slug, name, persona });
  }
  // 총괄(CEO/실장/대표)을 맨 앞으로 — 계획 수립은 employees[0]이 맡는다(디렉토리 알파벳순 방지).
  const firstLine = (e) => e.persona.split("\n", 1)[0] || "";
  const bossIdx = out.findIndex((e) => /총괄|CEO|COO|대표|실장|사장/i.test(firstLine(e)));
  if (bossIdx > 0) out.unshift(out.splice(bossIdx, 1)[0]);
  return out;
}

// ── 조직 기억: 교훈 병합(재확인 ↑ / 미확인 감쇠 / 바닥 망각) ─────
function normText(s) { return String(s).toLowerCase().replace(/[\s.,!?·"'()]/g, ""); }
function learnId(text) {
  const n = normText(text); let h = 0;
  for (let i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
export function mergeLearnings(existing, freshTexts, now = Date.now()) {
  const facts = [...existing];
  const byId = new Map(facts.map((f) => [f.id, f]));
  const seenNow = new Set();
  const added = [];
  for (const t of freshTexts.map((x) => String(x).trim()).filter(Boolean)) {
    const id = learnId(t);
    seenNow.add(id);
    const ex = byId.get(id);
    if (ex) { ex.trust = Math.min(1, ex.trust + RECONFIRM_BUMP); ex.hits += 1; ex.lastSeen = now; continue; }
    const f = { id, text: t, trust: NEW_TRUST, hits: 0, added: now, lastSeen: now };
    facts.push(f); byId.set(id, f); added.push(f);
  }
  // 이번 사이클에 재확인 안 된 기존 교훈은 자연 감쇠
  for (const f of facts) if (!seenNow.has(f.id) && f.added !== now) f.trust = Math.max(0, f.trust - CYCLE_DECAY);
  const pruned = facts.filter((f) => f.trust < PRUNE_BELOW);
  return { facts: facts.filter((f) => f.trust >= PRUNE_BELOW), added, pruned };
}

// 고신뢰 교훈 → PLAYBOOK.md(절차기억) 승격. 이미 승격된 건 건너뜀.
export function promoteToPlaybook(company, facts, now = new Date()) {
  const ready = facts.filter((f) => f.trust >= PROMOTE_TRUST && f.hits >= PROMOTE_HITS && !f.promoted);
  if (!ready.length) return [];
  mkdirSync(orgDir(company), { recursive: true });
  let body = "";
  try { body = readFileSync(playbookPath(company), "utf8"); } catch { body = "# 패턴포지 플레이북 — 검증된 운영 절차\n_사이클에서 반복 확인된 고신뢰 교훈만 승격됨_\n"; }
  for (const f of ready) {
    body += `\n- [${epochToKst(now.getTime()).slice(0, 10)}·신뢰 ${f.trust.toFixed(2)}] ${f.text}`;
    f.promoted = true;
  }
  atomicWrite(playbookPath(company), body.trimEnd() + "\n");
  return ready;
}

function renderLearningsMd(company, facts) {
  const sorted = [...facts].sort((a, b) => b.trust - a.trust);
  const L = ["# 조직 기억 — 교훈(신뢰도순)", `_${facts.length}개 · 재확인되면 ↑ · 안 쓰이면 서서히 망각_`, ""];
  for (const f of sorted) L.push(`- [${f.trust.toFixed(2)}${f.promoted ? "·승격" : ""}] ${f.text}`);
  atomicWrite(join(orgDir(company), "LEARNINGS.md"), L.join("\n") + "\n");
}

// ── ① 인지 + ② 계획: CEO(첫 직원=총괄)가 이번 사이클 과제 배분 ──
export async function planCycle(company, { employees, backlog, learnings, lastReport, deps = {} }) {
  const runJson = deps.runJson || runClaudeJson;
  const ceo = employees[0];
  const topLearn = [...learnings].sort((a, b) => b.trust - a.trust).slice(0, 12).map((f) => `- ${f.text}`).join("\n");
  const prompt = [
    "너는 이 회사의 총괄 책임자다. 아래 회사 상태를 보고 '이번 사이클'에 각 직원이 할 과제를 배분해라.",
    "",
    `[회사 헌장 발췌]\n${readHead(join(company, "COMPANY.md"))}`,
    `[운영 지침 발췌]\n${readHead(join(company, "OPERATIONS.md"))}`,
    `[백로그]\n${JSON.stringify(backlog.filter((b) => b.status !== "done").slice(0, 20), null, 1)}`,
    topLearn ? `[조직이 배운 교훈]\n${topLearn}` : "",
    `[플레이북(검증된 절차)]\n${readHead(playbookPath(company), 1200)}`,
    lastReport ? `[직전 사이클 보고]\n${lastReport.slice(0, 1500)}` : "",
    `[직원 명단]\n${employees.map((e) => `- ${e.slug}: ${e.name}`).join("\n")}`,
    "",
    "규칙:",
    "- 직원 1명당 과제 최대 1개, 이번 사이클에 완결 가능한 크기로. 시킬 게 없는 직원은 빼라.",
    "- 각 과제는 구체적 산출물 파일(deliverable, 회사 폴더 상대경로 .md)을 명시.",
    "- 외부 가입·결제·발행·광고 실집행 등 되돌리기 어려운 실행은 절대 과제로 내지 말고, 필요하면 needsApproval:true 로 '사장님 승인 요청' 항목만 만들어라(실행 안 됨).",
    "- 백로그의 미해결·미완 항목을 우선 소화하고, 교훈·플레이북과 모순되는 지시는 내지 마라.",
    "",
    'JSON 만 출력: {"assignments":[{"employee":"slug","task":"...","deliverable":"research/x.md","needsApproval":false}],"backlogAdd":["다음에 할 일"],"note":"이번 사이클 한 줄 방침"}',
  ].filter(Boolean).join("\n\n");
  const r = await callWithRetry(() => runJson(prompt, { timeoutMs: deps.timeoutMs, appendSystemPrompt: ceo?.persona }), {
    backoffsMs: deps.retryBackoffsMs,
    isRetryable: (x) => isTransientFailure(x) || (x && !x.ok && /JSON 파싱 실패/.test(x.error || "")),
  });
  if (!r.ok) return { ok: false, error: r.error };
  const valid = new Set(employees.map((e) => e.slug));
  const assignments = (Array.isArray(r.data?.assignments) ? r.data.assignments : [])
    .filter((a) => a && valid.has(String(a.employee)) && String(a.task || "").trim())
    .map((a) => ({
      employee: String(a.employee), task: String(a.task).trim(),
      deliverable: String(a.deliverable || "").trim(), needsApproval: Boolean(a.needsApproval),
    }));
  return {
    ok: true, assignments,
    backlogAdd: Array.isArray(r.data?.backlogAdd) ? r.data.backlogAdd.map(String).filter(Boolean) : [],
    note: String(r.data?.note || ""),
  };
}

// ── ③ 실행: 직원 페르소나로 과제 수행 → 산출물 파일 저장 ─────────
// 산출물은 직원이 Write 도구로 파일에 직접 저장한다 — 응답 텍스트를 파일로 받으면
// 모델 출력 길이 한계로 긴 문서가 중간에 잘리는 사고가 반복됐다(사이클 2~5 절단 재발 교훈).
async function runEmployee(company, emp, assignment, { learnings, deps = {} }) {
  const runText = deps.runText || runClaudeText;
  const abs = safeDeliverablePath(company, assignment.deliverable);
  const topLearn = [...learnings].sort((a, b) => b.trust - a.trust).slice(0, 8).map((f) => `- ${f.text}`).join("\n");
  const startTs = Date.now();
  const prompt = [
    `맡은 과제: ${assignment.task}`,
    topLearn ? `[조직이 배운 교훈 — 작업에 반영]\n${topLearn}` : "",
    `[플레이북]\n${readHead(playbookPath(company), 1000)}`,
    "",
    "제약: 리서치·문서 작성만. 외부 가입·결제·발행 금지(필요하면 '사장님 승인 필요'라고 문서에 표기만).",
    abs
      ? `산출물은 반드시 Write 도구로 파일 "${abs}" 에 직접 저장해라(응답으로 본문을 출력하지 말 것 — 잘린다). 긴 문서는 절 단위로 나눠 쓰고 마지막에 파일을 읽어 끝까지 완결됐는지 확인해라. 응답에는 "저장 완료: 경로 (글자수)" 한 줄만.`
      : "출력은 산출물 마크다운 본문만 내라. 인사말·군더더기 금지.",
    "근거·수치는 출처나 '추정' 표기를 분명히.",
  ].filter(Boolean).join("\n\n");
  const r = await callWithRetry(
    () => runText(prompt, { timeoutMs: deps.timeoutMs, cwd: company, appendSystemPrompt: emp.persona, model: deps.model || WORKER_MODEL }),
    { backoffsMs: deps.retryBackoffsMs },
  );
  if (!r.ok) return { ok: false, error: r.error };
  // 직원이 파일을 직접 썼으면 그걸 산출물로, 아니면 응답 텍스트를 저장(폴백).
  let saved = null;
  let content = "";
  try {
    if (abs && existsSync(abs) && statSync(abs).mtimeMs >= startTs) { content = readFileSync(abs, "utf8"); saved = assignment.deliverable; }
  } catch { /* 폴백으로 */ }
  if (!content && abs && r.out.trim()) {
    mkdirSync(dirname(abs), { recursive: true });
    atomicWrite(abs, r.out.trim() + "\n");
    saved = assignment.deliverable;
    content = r.out;
  }
  // 직원 개인 이력
  try {
    appendFileSync(join(company, "employees", emp.slug, "log.jsonl"),
      JSON.stringify({ ts: Date.now(), kst: epochToKst(Date.now()), task: assignment.task, saved, chars: (content || r.out).length }) + "\n");
  } catch { /* best-effort */ }
  return { ok: true, output: content || r.out, saved };
}

// ── ④ 평가: 검수자가 산출물 채점 + 조직 교훈 추출 ────────────────
async function evaluateOutput(assignment, output, { deps = {} }) {
  const runJson = deps.runJson || runClaudeJson;
  const prompt = [
    "너는 냉정한 검수자다. 아래 과제와 산출물을 점검해라.",
    `과제: ${assignment.task}`,
    "", "산출물:", output.slice(0, 6000), "",
    "점검: 과제 달성도, 사실성 의심 지점, 근거 없는 수치, 중요한 누락.",
    '그리고 이 작업에서 "조직이 앞으로 기억할 교훈"(일하는 방법·시장 사실·반복 실수)을 0~3개 뽑아라.',
    'JSON 만 출력: {"score":1~5,"issues":["문제(있을 때만)"],"learnings":["교훈"]}',
  ].join("\n");
  const r = await callWithRetry(() => runJson(prompt, { timeoutMs: deps.timeoutMs, model: WORKER_MODEL }), {
    backoffsMs: deps.retryBackoffsMs,
    isRetryable: (x) => isTransientFailure(x) || (x && !x.ok && /JSON 파싱 실패/.test(x.error || "")),
  });
  if (!r.ok || !Number.isFinite(Number(r.data?.score))) return { score: 3, issues: [], learnings: [], skipped: true };
  return {
    score: Math.max(1, Math.min(5, Number(r.data.score))),
    issues: Array.isArray(r.data.issues) ? r.data.issues.map(String).filter(Boolean) : [],
    learnings: Array.isArray(r.data.learnings) ? r.data.learnings.map(String).filter(Boolean) : [],
  };
}

// ── ⑤ 성찰: 사이클 전체를 보고 운영 개선점·다음 일감 제안 ─────────
async function reflectCycle(results, { deps = {} }) {
  const runJson = deps.runJson || runClaudeJson;
  const digest = results.map((r) => `- ${r.employee}: "${r.task}" → ${r.ok ? `점수 ${r.score}` : `실패(${r.error})`}${r.issues?.length ? ` / 지적: ${r.issues.join("; ").slice(0, 200)}` : ""}`).join("\n");
  const prompt = [
    "너는 조직 운영 컨설턴트다. 아래는 이번 사이클 결과 요약이다.",
    digest,
    "이걸 보고 ① 조직 운영 방식 개선점(프로세스 교훈) 0~2개 ② 다음 사이클에 해야 할 일 0~3개를 제안해라.",
    '외부 실행(가입·결제·발행)은 제안하지 마라. JSON 만: {"improve":["교훈"],"nextTasks":["할 일"]}',
  ].join("\n\n");
  const r = await callWithRetry(() => runJson(prompt, { timeoutMs: deps.timeoutMs, model: WORKER_MODEL }), {
    backoffsMs: deps.retryBackoffsMs,
    isRetryable: (x) => isTransientFailure(x) || (x && !x.ok && /JSON 파싱 실패/.test(x.error || "")),
  });
  if (!r.ok) return { improve: [], nextTasks: [] };
  return {
    improve: Array.isArray(r.data?.improve) ? r.data.improve.map(String).filter(Boolean) : [],
    nextTasks: Array.isArray(r.data?.nextTasks) ? r.data.nextTasks.map(String).filter(Boolean) : [],
  };
}

// ── 한 사이클 전체 ────────────────────────────────────────────────
export async function runOrgCycle(company, { deps = {}, concurrency = DEFAULT_CONCURRENCY, onProgress = null, now = new Date() } = {}) {
  const emit = (m) => { try { onProgress?.(m); } catch { /* noop */ } };
  const employees = loadEmployees(company);
  if (!employees.length) return { ok: false, error: `직원 없음: ${join(company, "employees")}` };

  mkdirSync(orgDir(company), { recursive: true });
  const state = readJson(statePath(company), { cycle: 0 });
  const n = state.cycle + 1;
  const backlog = readJson(backlogPath(company), []);
  let learnings = readJson(learningsPath(company), []);
  const lastReport = n > 1 ? readHead(join(cycleDir(company, n - 1), "report.md"), 2000) : "";
  mkdirSync(cycleDir(company, n), { recursive: true });

  // ② 계획
  emit(`🧭 사이클 ${n} 계획 수립 중 (총괄: ${employees[0].name})`);
  const plan = await planCycle(company, { employees, backlog, learnings, lastReport, deps });
  if (!plan.ok) return { ok: false, error: `계획 실패: ${plan.error}` };
  atomicWriteJson(join(cycleDir(company, n), "plan.json"), plan);

  // 승인 필요 항목은 실행하지 않고 APPROVALS.md 에 적재(사람 게이트)
  const held = plan.assignments.filter((a) => a.needsApproval);
  const runnable = plan.assignments.filter((a) => !a.needsApproval);
  const newHeld = [];
  if (held.length) {
    let ap = "";
    try { ap = readFileSync(approvalsPath(company), "utf8"); } catch { ap = "# 사장님 승인 대기함\n"; }
    // 같은 안건이 사이클마다 재상신되며 무한 중복되는 것 방지 — 앞부분이 이미 있으면 건너뜀.
    const norm = (s) => String(s).replace(/\s+/g, "").slice(0, 60);
    const seen = new Set(ap.split("\n").filter((l) => l.includes(": ")).map((l) => norm(l.split(": ").slice(1).join(": "))));
    for (const h of held) {
      if (seen.has(norm(h.task))) continue;
      ap += `\n- [ ] (사이클 ${n}) ${h.employee}: ${h.task}`;
      seen.add(norm(h.task));
      newHeld.push(h); // 처음 올라온 안건만 — 반복 상신은 알림도 안 보낸다
    }
    atomicWrite(approvalsPath(company), ap.trimEnd() + "\n");
  }

  // ③ 실행(병렬) + ④ 평가
  const limit = pLimit(Math.max(1, concurrency));
  const bySlug = new Map(employees.map((e) => [e.slug, e]));
  const results = await Promise.all(runnable.map((a) => limit(async () => {
    const emp = bySlug.get(a.employee);
    emit(`🧑‍💼 ${emp.name} 착수 — ${a.task.slice(0, 60)}`);
    const r = await runEmployee(company, emp, a, { learnings, deps });
    if (!r.ok) { emit(`❌ ${emp.name} 실패 — ${r.error}`); return { ...a, ok: false, error: r.error }; }
    const ev = await evaluateOutput(a, r.output, { deps });
    emit(`✅ ${emp.name} 완료 — 점수 ${ev.score}${r.saved ? ` → ${r.saved}` : ""}`);
    return { ...a, ok: true, saved: r.saved, score: ev.score, issues: ev.issues, learnings: ev.learnings, chars: r.output.length };
  })));

  // ⑤ 성찰 + 학습(교훈 병합·감쇠·망각·플레이북 승격)
  emit("🪞 사이클 성찰·학습 중");
  const reflection = results.length ? await reflectCycle(results, { deps }) : { improve: [], nextTasks: [] };
  const freshLearnings = [...results.flatMap((r) => r.learnings || []), ...reflection.improve];
  const merged = mergeLearnings(learnings, freshLearnings, now.getTime());
  learnings = merged.facts;
  const promoted = promoteToPlaybook(company, learnings, now);
  atomicWriteJson(learningsPath(company), learnings);
  renderLearningsMd(company, learnings);

  // ⑥ 적응: 백로그 갱신(완료 반영·실패 재등록·새 일감 추가)
  const doneTitles = results.filter((r) => r.ok && r.score >= 3).map((r) => r.task);
  for (const b of backlog) if (b.status !== "done" && doneTitles.some((t) => t.includes(b.title) || b.title.includes(t.slice(0, 20)))) b.status = "done";
  for (const r of results.filter((x) => x.ok && x.score < 3)) {
    backlog.push({ id: `c${n}-rework-${r.employee}`, title: `[재작업] ${r.task}`, owner: r.employee, status: "todo", note: (r.issues || []).join("; ").slice(0, 300) });
  }
  for (const r of results.filter((x) => !x.ok)) {
    backlog.push({ id: `c${n}-retry-${r.employee}`, title: `[재시도] ${r.task}`, owner: r.employee, status: "todo", note: r.error });
  }
  let seq = 0;
  for (const t of [...plan.backlogAdd, ...reflection.nextTasks]) {
    if (!backlog.some((b) => b.title === t)) backlog.push({ id: `c${n}-new-${++seq}`, title: t, status: "todo" });
  }
  atomicWriteJson(backlogPath(company), backlog);

  // 보고서 + 상태 저장
  const kst = epochToKst(now.getTime());
  const report = [
    `# 사이클 ${n} 보고 (${kst})`,
    plan.note ? `방침: ${plan.note}` : "",
    "",
    "## 실행 결과",
    ...results.map((r) => `- ${r.employee} — ${r.ok ? `✅ 점수 ${r.score}` : `❌ ${r.error}`} · ${r.task}${r.saved ? ` → \`${r.saved}\`` : ""}${r.issues?.length ? `\n  - 지적: ${r.issues.join("; ")}` : ""}`),
    held.length ? `\n## 🔒 사장님 승인 대기\n${held.map((h) => `- ${h.employee}: ${h.task}`).join("\n")}` : "",
    `\n## 학습\n- 새 교훈 ${merged.added.length}개, 망각 ${merged.pruned.length}개, 플레이북 승격 ${promoted.length}개`,
    reflection.improve.length ? `- 운영 개선: ${reflection.improve.join(" / ")}` : "",
    `\n## 백로그\n- 남은 할 일 ${backlog.filter((b) => b.status !== "done").length}개`,
  ].filter(Boolean).join("\n");
  atomicWrite(join(cycleDir(company, n), "report.md"), report + "\n");
  atomicWriteJson(statePath(company), { cycle: n, lastRunAt: now.getTime(), kst });
  try {
    appendFileSync(logPath(company), JSON.stringify({
      ts: now.getTime(), kst, cycle: n,
      ran: results.length, held: held.length,
      avgScore: results.length ? +(results.reduce((s, r) => s + (r.score || 0), 0) / results.length).toFixed(2) : null,
      newLearnings: merged.added.length, promoted: promoted.length,
    }) + "\n");
  } catch { /* best-effort */ }

  return { ok: true, cycle: n, results, held, newHeld, learnings: merged.added.map((f) => f.text), promoted: promoted.map((f) => f.text), report };
}

// ── 루프: N 사이클 연속(하트비트). cycles=Infinity 로 상시 가동 ──
// 우아한 정지: 회사폴더에 org/STOP 파일이 생기면 진행 중 사이클만 마치고 멈춘다.
// 세션 한도 보호: 사이클 사이 쿨다운(기본 90분) — 연속 가동으로 클로드 구독 한도를 채우는 것 방지.
const COOLDOWN_MS = Number(process.env.ORG_COOLDOWN_MS ?? 90 * 60 * 1000);
export function stopFilePath(company) { return join(orgDir(company), "STOP"); }
export async function runOrg(company, { cycles = 1, deps = {}, concurrency = DEFAULT_CONCURRENCY, onProgress = null, onCycleEnd = null, cooldownMs = COOLDOWN_MS } = {}) {
  const emit = (m) => { try { onProgress?.(m); } catch { /* noop */ } };
  const out = [];
  for (let i = 0; i < cycles; i++) {
    if (existsSync(stopFilePath(company))) { emit("🛑 STOP 파일 감지 — 상시 가동 종료"); break; }
    const r = await runOrgCycle(company, { deps, concurrency, onProgress });
    out.push(r);
    if (out.length > 5) out.shift(); // 상시 가동 시 메모리 무한 증가 방지(최근 5개만 유지)
    try { await onCycleEnd?.(r); } catch { /* 알림 실패가 루프를 막지 않게 */ }
    if (!r.ok) break; // 사이클 자체가 깨지면 중단(무한 헛돎 방지)
    // 쿨다운 대기(1분 단위로 쪼개 STOP 파일을 즉시 반영)
    if (cooldownMs > 0 && i + 1 < cycles) {
      emit(`⏸ 세션 한도 보호 — 다음 사이클까지 ${Math.round(cooldownMs / 60000)}분 대기`);
      const until = Date.now() + cooldownMs;
      while (Date.now() < until) {
        if (existsSync(stopFilePath(company))) break;
        await new Promise((res) => setTimeout(res, Math.min(60000, until - Date.now())));
      }
    }
  }
  return out;
}

export function orgStatus(company) {
  const state = readJson(statePath(company), { cycle: 0 });
  const backlog = readJson(backlogPath(company), []);
  const learnings = readJson(learningsPath(company), []);
  return {
    cycle: state.cycle, lastRunAt: state.kst || null,
    backlogOpen: backlog.filter((b) => b.status !== "done").length,
    learnings: learnings.length,
    promoted: learnings.filter((f) => f.promoted).length,
  };
}
