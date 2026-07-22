// 부하 에이전트 엔진 — 한준호 밑에서 일하는 '이름 가진 전문 에이전트'.
// 각 에이전트: secretary/agents/<slug>/AGENT.md(페르소나=시스템 프롬프트) + index.json(메타) + log.jsonl(작업 이력).
// 페르소나는 claude 의 --append-system-prompt 로 주입 → 그 인격으로 과제 수행.
// conductor 의 익명 역할(scout/researcher/…)을 '이름·전문성 가진 상시 직원'으로 구체화한 층.
import { mkdirSync, writeFileSync, readFileSync, existsSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, ORG_LEAD } from "./config.js";
import { runClaudeText, runClaudeJson, WORKER_MODEL, callWithRetry } from "./claude-agent.js";
import { epochToKst } from "./secretary-store.js";
import { lessonsForPrompt, growFromTask } from "./agent-growth.js";

function baseDir() { return join(process.env.SECRETARY_DIR || join(ROOT, "secretary"), "agents"); }
function indexPath() { return join(baseDir(), "index.json"); }
function agentDir(slug) { return join(baseDir(), slug); }
function personaPath(slug) { return join(agentDir(slug), "AGENT.md"); }
function logPath(slug) { return join(agentDir(slug), "log.jsonl"); }

export function listAgents() {
  try { return JSON.parse(readFileSync(indexPath(), "utf8")); } catch { return []; }
}

export function getAgent(slug) {
  const meta = listAgents().find((a) => a.slug === slug);
  if (!meta) return null;
  let persona = "";
  try { persona = readFileSync(personaPath(slug), "utf8"); } catch { /* 페르소나 없음 */ }
  return { ...meta, persona };
}

// 에이전트 등록(메타 인덱스 갱신 + AGENT.md 보장). persona 주면 새로 쓴다.
export function saveAgent({ slug, name, role = "researcher", expertise = "", persona = null, ...extra }, now = new Date()) {
  mkdirSync(agentDir(slug), { recursive: true });
  if (persona != null) writeFileSync(personaPath(slug), persona);
  const items = listAgents();
  const existing = items.find((a) => a.slug === slug);
  const meta = existing
    ? Object.assign(existing, { name, role, expertise, ...extra })
    : { slug, name, role, expertise, ...extra, createdAt: epochToKst(now.getTime()) };
  if (!existing) items.push(meta);
  writeFileSync(indexPath(), JSON.stringify(items, null, 2) + "\n");
  return meta;
}

// 새 에이전트 창설 — claude 가 집 양식(호칭·정체성·원칙)대로 AGENT.md 페르소나를 써서 등록.
// conductor 가 '맞는 전문가가 없는 도메인'을 만났을 때 호출. 반환: { ok, agent(메타), error }
export async function authorAgent({ slug, name, expertise }, { deps = {}, now = new Date() } = {}) {
  const clean = String(slug || "").trim().toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/^-+|-+$/g, "");
  if (!clean || !name || !expertise) return { ok: false, error: "slug/name/expertise 필요" };
  if (getAgent(clean)) return { ok: true, agent: listAgents().find((a) => a.slug === clean), existed: true };
  const runJson = deps.runJson || runClaudeJson;
  const prompt = [
    `우리 회사(태형 사장님, 총괄 ${ORG_LEAD})의 새 부하 에이전트 페르소나(AGENT.md)를 써라.`,
    `이름: ${name} / slug: ${clean} / 전문 분야: ${expertise}`,
    `양식(기존 직원들과 동일): # 제목(이름·역할 한 줄), ## 호칭(최종 보스는 '사장님', 직속 상사는 총괄 ${ORG_LEAD}, 절대 '형'이라 부르지 않음),`,
    "## 정체성(전문성·일하는 철학 3~5줄), ## 원칙(품질·정확성·보고 방식 등 4~6개), ## 출력 형식(간결한 한국어 보고).",
    '출력은 JSON만: {"persona":"<AGENT.md 전문>","title":"<직함 한 줄>"}',
  ].join("\n");
  let r;
  try { r = await runJson(prompt, { timeoutMs: deps.timeoutMs, model: deps.model || WORKER_MODEL }); }
  catch (e) { return { ok: false, error: e.message }; }
  if (!r.ok || !r.data?.persona) return { ok: false, error: r.error || "페르소나 작성 실패" };
  const meta = saveAgent({
    slug: clean, name, role: "specialist", expertise,
    title: r.data.title || expertise, persona: r.data.persona, source: "conductor-auto",
  }, now);
  return { ok: true, agent: meta };
}

// 에이전트에게 과제 시키기 — 페르소나(+축적한 교훈)를 시스템 프롬프트로 입혀 claude 실행, 작업 이력 기록.
// 완료 후 결과에서 교훈을 증류해 축적(성장 루프, grow:false 로 끔).
// 반환: { ok, agent, task, output, error, growth }
export async function runAgent(slug, task, { deps = {}, context = "", log = true, now = new Date(), notify = null, grow = true, score = null } = {}) {
  const agent = getAgent(slug);
  if (!agent) return { ok: false, error: `에이전트 없음: ${slug}` };
  const runText = deps.runText || runClaudeText;

  const prompt = [
    context ? `참고 맥락:\n${context}\n` : "",
    `맡은 과제: ${task}`,
    "",
    "네 전문성과 출력 형식대로 수행해라.",
  ].filter(Boolean).join("\n");

  // 진행 중계(폰 관전용) — notify 는 fire-and-forget, 실패해도 본 작업엔 영향 없음.
  try { notify?.(`🧑‍💼 ${agent.name} 착수 — ${String(task).slice(0, 80)}`); } catch { /* noop */ }
  // 부하 에이전트는 경량 워커 모델로 실행(모델 티어링). deps.model 로 override 가능.
  // 타임아웃/과부하 같은 일시 실패는 백오프 재시도(연쇄 실패 방지). deps.retryBackoffsMs=[] 로 끔.
  const persona = agent.persona + lessonsForPrompt(slug);
  const r = await callWithRetry(
    () => runText(prompt, { timeoutMs: deps.timeoutMs, appendSystemPrompt: persona, model: deps.model || WORKER_MODEL }),
    { backoffsMs: deps.retryBackoffsMs },
  );
  const out = r.ok ? r.out : "";
  try {
    notify?.(r.ok
      ? `✅ ${agent.name} 완료 — ${out.length}자 응답`
      : `❌ ${agent.name} 실패 — ${r.error}`);
  } catch { /* noop */ }
  if (log) {
    try {
      mkdirSync(agentDir(slug), { recursive: true });
      appendFileSync(logPath(slug), JSON.stringify({
        ts: now.getTime(), kst: epochToKst(now.getTime()), task,
        ok: r.ok, summary: (out || r.error || "").slice(0, 200),
      }) + "\n");
    } catch { /* 로그 실패는 무시 */ }
  }
  // 성장 루프 — 결과에서 교훈 증류(실패해도 본 작업 결과엔 영향 없음).
  let growth = null;
  if (grow) {
    try { growth = await growFromTask(slug, { task, output: out || r.error, ok: r.ok, score }, { deps, now }); }
    catch { /* 성장 실패 무시 */ }
  }
  if (!r.ok) return { ok: false, agent: agent.name, task, error: r.error, growth };
  return { ok: true, agent: agent.name, task, output: out, growth };
}
