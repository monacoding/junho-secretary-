// 부하 에이전트 엔진 — 한준호 밑에서 일하는 '이름 가진 전문 에이전트'.
// 각 에이전트: secretary/agents/<slug>/AGENT.md(페르소나=시스템 프롬프트) + index.json(메타) + log.jsonl(작업 이력).
// 페르소나는 claude 의 --append-system-prompt 로 주입 → 그 인격으로 과제 수행.
// conductor 의 익명 역할(scout/researcher/…)을 '이름·전문성 가진 상시 직원'으로 구체화한 층.
import { mkdirSync, writeFileSync, readFileSync, existsSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./config.js";
import { runClaudeText, WORKER_MODEL, callWithRetry } from "./claude-agent.js";
import { epochToKst } from "./secretary-store.js";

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

// 에이전트에게 과제 시키기 — 페르소나를 시스템 프롬프트로 입혀 claude 실행, 작업 이력 기록.
// 반환: { ok, agent, task, output, error }
export async function runAgent(slug, task, { deps = {}, context = "", log = true, now = new Date(), notify = null } = {}) {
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
  const r = await callWithRetry(
    () => runText(prompt, { timeoutMs: deps.timeoutMs, appendSystemPrompt: agent.persona, model: deps.model || WORKER_MODEL }),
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
  if (!r.ok) return { ok: false, agent: agent.name, task, error: r.error };
  return { ok: true, agent: agent.name, task, output: out };
}
