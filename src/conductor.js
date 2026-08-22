// Hermes '지휘자(conductor)' 패턴 이식 — 복잡한 목표 하나를 받아서:
//   ① 오케스트레이터 claude 가 서브작업으로 분해(역할·의존성·점수·승인필요 표기)
//   ② 의존성 그래프 + 동시성 제한 아래 전문 서브에이전트를 병렬 fan-out
//   ③ 구조화된 결과를 fan-in 해 한 편으로 합성
//   ④ 되돌리기 어려운/공개 작업은 사람 승인 게이트(approve)를 통과해야 실행
// 외부 의존성 0 — node 내장 + claude 주입(deps.runJson/runText). learn.js 와 같은 주입 패턴.
import { runClaudeJson, runClaudeText, WORKER_MODEL, CLAUDE_MODEL, callWithRetry, isTransientFailure } from "./claude-agent.js";
import { listAgents, runAgent, authorAgent } from "./agents.js";

// 등록된 부하 에이전트 명단(읽기 실패해도 빈 배열).
function safeRoster() { try { return listAgents(); } catch { return []; } }

// 전문 서브에이전트 역할 — Hermes 의 Scout/Researcher/Specialist/Builder 를 본떴다.
export const ROLES = {
  scout: "정보 수집가. 웹/파일에서 사실·자료를 모으되 판단은 미룬다. 출처를 분명히.",
  researcher: "분석가. 모인 자료를 비교·검증·교차확인해 핵심 인사이트를 뽑는다. 불확실하면 그렇게 표기.",
  specialist: "검수자. 정확성·리스크·빠진 점을 비판적으로 점검한다. 틀린 곳을 콕 집는다.",
  builder: "생산자. 최종 산출물(글·코드·메시지)을 실제로 만든다. 군더더기 없이.",
};

const DEFAULT_CONCURRENCY = Number(process.env.CONDUCTOR_CONCURRENCY || 3);
const MAX_TASKS = Number(process.env.CONDUCTOR_MAX_TASKS || 8);

// 지휘자(한준호) 자신의 두뇌 — 분해·합성·자기검토용 모델. .env CONDUCTOR_MODEL 로 override.
const CONDUCTOR_MODEL = process.env.CONDUCTOR_MODEL || CLAUDE_MODEL;

// ── 동시성 제한기(p-limit 경량 구현, 외부 의존성 없음) ───────────────
export function pLimit(n) {
  const queue = [];
  let active = 0;
  const next = () => {
    if (active >= n || !queue.length) return;
    active++;
    const { fn, resolve, reject } = queue.shift();
    Promise.resolve()
      .then(fn)
      .then(resolve, reject)
      .finally(() => { active--; next(); });
  };
  return (fn) => new Promise((resolve, reject) => { queue.push({ fn, resolve, reject }); next(); });
}

// ── ① 분해(plan): 목표 → 서브작업 배열 ────────────────────────────
export async function planTasks(goal, { deps = {}, max = MAX_TASKS, roster = null } = {}) {
  const runJson = deps.runJson || runClaudeJson;
  const agents = roster || safeRoster();
  const agentBlock = agents.length
    ? [
        "사용 가능한 전문 부하 에이전트 — 해당 분야 작업은 익명 역할 대신 agent 필드에 slug 를 지정해 위임해라:",
        ...agents.map((a) => `  · ${a.slug}: ${a.name}(${a.title || a.role}) — ${a.expertise}`),
        "",
      ]
    : [];
  const prompt = [
    "너는 작업 지휘자(orchestrator)다. 아래 목표를 실행 가능한 서브작업으로 분해해라.",
    `목표: ${goal}`,
    "",
    "규칙:",
    `- 최대 ${max}개. 꼭 필요한 것만. 작은 목표면 1~2개로 충분.`,
    `- 각 작업에 역할(role)을 배정: ${Object.keys(ROLES).join(" | ")}`,
    "  · scout=수집, researcher=분석, specialist=검수, builder=최종 산출물 생산",
    ...agentBlock,
    "- score(1~5): 목표 달성 기여도·중요도. 높을수록 우선.",
    "- deps: 먼저 끝나야 하는 작업 id 배열(없으면 []). 순환 금지.",
    "- needsApproval: 되돌리기 어렵거나 공개되는 작업(발행·전송·삭제·결제 등)이면 true.",
    "- 중복·불필요한 작업은 만들지 마라.",
    "- 어떤 작업의 도메인이 명단에 없는 전문 분야이고 앞으로도 반복될 것 같으면, 그 작업에",
    '  newAgent: {"slug":"영문-케밥","name":"한국어 이름","expertise":"전문 분야 한 줄"} 를 붙여 새 전문가 채용을 제안해라.',
    "  일회성 작업엔 붙이지 마라(익명 역할로 충분).",
    "",
    "JSON 배열만 출력. 형식(agent/newAgent 는 선택):",
    '[{"id":"t1","role":"researcher","agent":"lee-haneul","task":"...","deps":[],"score":4,"needsApproval":false}]',
  ].join("\n");

  // 분해 실패는 전체 실행을 죽이므로 재시도 가치가 큼 — 일시 오류 + JSON 파싱 실패까지 재시도.
  const r = await callWithRetry(() => runJson(prompt, { timeoutMs: deps.timeoutMs, model: CONDUCTOR_MODEL }), {
    backoffsMs: deps.retryBackoffsMs,
    isRetryable: (x) => isTransientFailure(x) || (x && !x.ok && /JSON 파싱 실패/.test(x.error || "")),
  });
  if (!r.ok) return { ok: false, error: r.error, raw: r.raw };
  const tasks = normalizeTasks(r.data, new Set(agents.map((a) => a.slug)));
  if (!tasks.length) return { ok: false, error: "유효한 작업 분해 실패", raw: r.raw };
  return { ok: true, tasks };
}

// 모델 출력 정규화 + 방어(id 보정, deps 정리, 역할 검증, 순환 차단).
export function normalizeTasks(data, validAgents = null) {
  const arr = Array.isArray(data) ? data : Array.isArray(data?.tasks) ? data.tasks : [];
  const seen = new Set();
  const tasks = [];
  for (let i = 0; i < arr.length; i++) {
    const t = arr[i] || {};
    const id = String(t.id || `t${i + 1}`);
    if (seen.has(id)) continue;
    seen.add(id);
    const agent = t.agent && (!validAgents || validAgents.has(String(t.agent))) ? String(t.agent) : null;
    const na = t.newAgent;
    const newAgent = na && na.slug && na.name && na.expertise
      ? { slug: String(na.slug), name: String(na.name), expertise: String(na.expertise) }
      : null;
    tasks.push({
      id,
      role: ROLES[t.role] ? t.role : "researcher",
      agent, // 지정 시 그 부하 에이전트(페르소나)로 실행, null 이면 익명 역할
      newAgent, // 채용 제안 — runConductor 가 창설 후 이 작업을 그 에이전트에 배정
      task: String(t.task || t.goal || "").trim(),
      deps: Array.isArray(t.deps) ? t.deps.map(String) : [],
      score: Number.isFinite(t.score) ? t.score : 3,
      needsApproval: Boolean(t.needsApproval),
    });
  }
  const ids = new Set(tasks.map((t) => t.id));
  // 존재하지 않는/자기 자신 의존 제거
  for (const t of tasks) t.deps = t.deps.filter((d) => ids.has(d) && d !== t.id);
  return tasks.filter((t) => t.task);
}

// 의존성 위상정렬 — 사이클이면 남은 건 deps 무시하고 풀어준다(데드락 방지).
export function topoLayers(tasks) {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const done = new Set();
  const layers = [];
  let guard = 0;
  while (done.size < tasks.length && guard++ < tasks.length + 2) {
    const ready = tasks.filter((t) => !done.has(t.id) && t.deps.every((d) => done.has(d) || !byId.has(d)));
    const layer = ready.length ? ready : tasks.filter((t) => !done.has(t.id)); // 사이클 탈출
    for (const t of layer) done.add(t.id);
    layers.push(layer);
  }
  return layers;
}

// ── ② 단일 서브에이전트 실행 ────────────────────────────────────
async function runWorker(task, upstream, { deps = {} }) {
  const ctx = upstream.length
    ? ["선행 작업 결과(참고):", ...upstream.map((u) => `- [${u.id}/${u.agent || u.role}] ${u.output.slice(0, 800)}`), ""].join("\n")
    : "";

  // 부하 에이전트가 배정됐으면 그 인격(페르소나)으로 위임.
  if (task.agent) {
    const runAgentFn = deps.runAgent || runAgent;
    // score 를 넘겨 성장 루프(교훈 증류)가 과제 중요도까지 알게 한다.
    const r = await runAgentFn(task.agent, task.task, { deps, context: ctx, score: task.score });
    return { ...task, ok: r.ok, output: (r.ok ? r.output : `(실패: ${r.error})`) || "" };
  }

  // 익명 역할로 실행.
  const runText = deps.runText || runClaudeText;
  const prompt = [
    `너의 역할: ${ROLES[task.role]}`,
    "",
    ctx,
    `맡은 작업: ${task.task}`,
    "",
    "이 작업만 충실히 수행하고 결과를 간결한 한국어로 내라. 군더더기·인사말 없이 본론만.",
  ].filter(Boolean).join("\n");

  // 익명 워커도 경량 모델로(모델 티어링). 분해·합성은 오케스트레이터 모델 유지.
  // 일시 실패(타임아웃/과부하)는 백오프 재시도 — 워커 하나의 실패가 합성까지 번지는 걸 막는다.
  const r = await callWithRetry(
    () => runText(prompt, { timeoutMs: deps.timeoutMs, model: WORKER_MODEL }),
    { backoffsMs: deps.retryBackoffsMs },
  );
  return { ...task, ok: r.ok, output: (r.ok ? r.out : `(실패: ${r.error})`) || "" };
}

// ── ③ 합성(fan-in) ────────────────────────────────────────────
async function synthesize(goal, results, { deps = {}, reviseIssues = null }) {
  const runText = deps.runText || runClaudeText;
  const body = results.map((r) => `## [${r.id}/${r.role}] ${r.task}\n${r.output}`).join("\n\n");
  const prompt = [
    "너는 지휘자다. 아래 서브에이전트 결과들을 모아 목표에 답하는 하나의 결과로 합성해라.",
    `목표: ${goal}`,
    "",
    body,
    "",
    ...(reviseIssues?.length
      ? ["검수자가 지적한 문제 — 이번 합성에서 반드시 바로잡아라:", ...reviseIssues.map((i) => `- ${i}`), ""]
      : []),
    "중복은 합치고, 상충하면 밝히고, 빠진 게 있으면 한 줄로 짚어라. 사용자가 바로 이해할 결과만 내라.",
  ].join("\n");
  const r = await callWithRetry(() => runText(prompt, { timeoutMs: deps.timeoutMs, model: CONDUCTOR_MODEL }), { backoffsMs: deps.retryBackoffsMs });
  return r.ok ? r.out : body; // 합성 실패 시 원본 결과라도 반환
}

// ── ④ 검수 게이트(evaluator) — 합성 결과를 specialist 가 점검 ─────────
// 생성과 평가를 분리: 최종 산출물의 정확성·누락·리스크를 별도 호출로 점검하고,
// 불합격이면 지적사항을 반영해 1회 재합성한다(무한 루프 방지 위해 딱 1회).
// 검수 호출 자체가 실패하면 막지 않고 통과 처리(가용성 우선).
export async function reviewSynthesis(goal, synthesis, { deps = {} } = {}) {
  const runJson = deps.runJson || runClaudeJson;
  const prompt = [
    `너의 역할: ${ROLES.specialist}`,
    "",
    "아래는 어떤 목표에 대한 최종 합성 결과다. 목표를 제대로 달성했는지 검수해라.",
    `목표: ${goal}`,
    "",
    "결과:",
    synthesis,
    "",
    "점검: 목표와 어긋난 내용, 사실성 의심 지점, 중요한 누락, 위험한 단정.",
    "사소한 문체·취향 지적은 하지 마라. 고칠 가치가 있는 문제만.",
    "",
    'JSON 만 출력: {"pass":true|false,"issues":["고쳐야 할 문제(불합격일 때만)"]}',
  ].join("\n");
  const r = await callWithRetry(() => runJson(prompt, { timeoutMs: deps.timeoutMs, model: WORKER_MODEL }), {
    backoffsMs: deps.retryBackoffsMs,
    isRetryable: (x) => isTransientFailure(x) || (x && !x.ok && /JSON 파싱 실패/.test(x.error || "")),
  });
  if (!r.ok || typeof r.data?.pass !== "boolean") return { pass: true, issues: [], skipped: true };
  const issues = Array.isArray(r.data.issues) ? r.data.issues.map(String).filter(Boolean) : [];
  return { pass: r.data.pass || !issues.length, issues };
}

// ── 전체 오케스트레이션 ────────────────────────────────────────
// approve(task) → true 면 승인작업 실행, false/미제공이면 보류(executed=false)로 표기.
// onProgress(evt) 로 단계 알림(plan/start/done/approval/synthesis).
export async function runConductor(goal, {
  deps = {},
  concurrency = DEFAULT_CONCURRENCY,
  approve = null,
  onProgress = null,
  roster = null,
  review = process.env.CONDUCTOR_REVIEW !== "0", // 검수 게이트 기본 켬. env 나 옵션으로 끔.
} = {}) {
  const emit = (type, data) => { try { onProgress?.({ type, ...data }); } catch { /* noop */ } };

  const plan = await planTasks(goal, { deps, roster });
  if (!plan.ok) return { ok: false, error: plan.error, raw: plan.raw };
  const tasks = plan.tasks;
  emit("plan", { tasks });

  // 채용 게이트 — 분해가 제안한 새 전문가를 상한 내에서 창설, 해당 작업을 그 에이전트에 배정.
  // 창설 실패는 막지 않고 익명 역할로 진행(가용성 우선). 같은 slug 중복 제안은 1회만 창설.
  const maxNewAgents = Number(process.env.CONDUCTOR_MAX_NEW_AGENTS || 1);
  const hired = [];
  const authorAgentFn = deps.authorAgent || authorAgent;
  for (const t of tasks) {
    if (!t.newAgent) continue;
    const already = hired.find((h) => h.slug === t.newAgent.slug);
    if (already) { t.agent = already.slug; continue; }
    if (hired.length >= maxNewAgents) continue;
    const c = await authorAgentFn(t.newAgent, { deps });
    if (c.ok) {
      t.agent = t.newAgent.slug;
      if (!c.existed) { hired.push({ ...t.newAgent }); emit("hire", { agent: t.newAgent }); }
    }
  }

  const limit = pLimit(Math.max(1, concurrency));
  const results = new Map();
  const held = [];

  for (const layer of topoLayers(tasks)) {
    await Promise.all(layer.map((task) => limit(async () => {
      // 승인 게이트
      if (task.needsApproval) {
        const okToRun = approve ? await approve(task) : false;
        if (!okToRun) {
          emit("approval", { task });
          held.push(task);
          results.set(task.id, { ...task, ok: false, executed: false, output: "(승인 대기 — 미실행)" });
          return;
        }
      }
      emit("start", { task });
      const upstream = task.deps.map((d) => results.get(d)).filter((u) => u && u.executed !== false);
      const res = await runWorker(task, upstream, { deps });
      res.executed = true;
      results.set(task.id, res);
      emit("done", { task: res });
    })));
  }

  const ordered = tasks.map((t) => results.get(t.id));
  const executed = ordered.filter((r) => r.executed !== false);
  emit("synthesis", {});
  let synthesis = executed.length ? await synthesize(goal, executed, { deps }) : "(실행된 작업 없음)";

  // ④ 검수 게이트 — 합성 결과를 specialist 가 점검, 불합격이면 지적 반영해 재합성.
  // OMC 의 team-verify→fix 루프 차용: CONDUCTOR_REVIEW_ROUNDS 만큼(기본 1, 하위호환) 검수-재합성을
  // 반복하고, 게이트 통과하거나 최대 회차 도달 시 종료(무한 루프 방지).
  // deps.crossCheck(goal, synthesis) 가 주입되면 생성과 독립된 모델/외부 검증자의 지적도 합쳐 더 엄격하게 본다.
  let reviewResult = null;
  if (review && executed.length) {
    const roundsRaw = Number(process.env.CONDUCTOR_REVIEW_ROUNDS);
    const rounds = Number.isFinite(roundsRaw) && roundsRaw >= 1 ? Math.floor(roundsRaw) : 1;
    for (let round = 1; round <= rounds; round++) {
      emit("review", { round });
      const verdict = await reviewSynthesis(goal, synthesis, { deps });
      // 교차검증(독립 모델/외부 CLI)이 붙어 있으면 그 지적도 합친다. 실패해도 막지 않음(가용성 우선).
      if (deps.crossCheck) {
        try {
          const cross = await deps.crossCheck(goal, synthesis);
          if (cross && cross.pass === false && cross.issues?.length) {
            verdict.pass = false;
            verdict.issues = [...(verdict.issues || []), ...cross.issues.map((i) => `[교차검증] ${i}`)];
          }
        } catch { /* 교차검증 실패 무시 */ }
      }
      reviewResult = verdict;
      if (verdict.pass || !verdict.issues.length) break;
      emit("revise", { issues: verdict.issues, round });
      synthesis = await synthesize(goal, executed, { deps, reviseIssues: verdict.issues });
      reviewResult.revised = true;
    }
  }

  return { ok: true, goal, tasks, results: ordered, held, synthesis, review: reviewResult, hired };
}
