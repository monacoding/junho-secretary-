// 에이전트 성장 엔진 — 부하 에이전트가 과제를 할 때마다 교훈을 증류·축적하고, 성숙한 교훈을 스킬로 승격(Hermes 패턴).
// 구조: secretary/agents/<slug>/lessons.json — [{id, text, trust, uses, ts, promoted}]
// 신뢰도 역학은 learn.js 와 동일 철학: 재확인 ↑ / 낡음·오류 ↓ / 바닥이면 망각(가지치기).
// 외부 의존성 0 — node 내장 + claude 주입(deps.runJson).
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./config.js";
import { runClaudeJson, WORKER_MODEL } from "./claude-agent.js";
import { atomicWriteJson } from "./util.js";
import { saveSkill } from "./skills-engine.js";

const NEW_TRUST = 0.5;      // 새 교훈 시작 신뢰도
const CONFIRM_BUMP = 0.15;  // 재확인 시 ↑
const OUTDATED_DROP = 0.35; // 낡음/오류 시 ↓
const PRUNE_BELOW = 0.2;    // 이 미만이면 망각
const PROMOTE_TRUST = 0.8;  // 스킬 승격 기준 신뢰도
const PROMOTE_USES = 3;     // 스킬 승격 기준 재확인 횟수
const MAX_LESSONS = 40;     // 에이전트당 교훈 상한(초과 시 신뢰도 낮은 것부터 정리)

function baseDir() { return join(process.env.SECRETARY_DIR || join(ROOT, "secretary"), "agents"); }
function lessonsPath(slug) { return join(baseDir(), slug, "lessons.json"); }

export function listLessons(slug) {
  try { return JSON.parse(readFileSync(lessonsPath(slug), "utf8")); } catch { return []; }
}
function writeLessons(slug, lessons) {
  mkdirSync(join(baseDir(), slug), { recursive: true });
  atomicWriteJson(lessonsPath(slug), lessons);
}

// 교훈을 프롬프트 주입용 블록으로(신뢰도순 상위 N개). 없으면 "".
export function lessonsForPrompt(slug, { limit = 6, maxChars = 1200 } = {}) {
  const top = listLessons(slug)
    .sort((a, b) => b.trust - a.trust)
    .slice(0, limit);
  if (!top.length) return "";
  const lines = top.map((l) => `- ${l.text}`).join("\n");
  return `\n\n## 축적한 교훈 (과거 작업에서 배운 것 — 반드시 반영)\n${lines}`.slice(0, maxChars + 60);
}

// 순수 병합 로직 — distill 결과({new, confirmedIds, outdatedIds})를 기존 교훈에 반영.
// 반환: { lessons(정리 후 전체), fresh(새로 추가), pruned(망각), promotable(승격 후보) }
export function mergeLessons(existing, { newLessons = [], confirmedIds = [], outdatedIds = [] }, now = Date.now()) {
  const lessons = existing.map((l) => ({ ...l }));
  const confirmed = new Set(confirmedIds.map(String));
  const outdated = new Set(outdatedIds.map(String));
  for (const l of lessons) {
    if (confirmed.has(String(l.id))) { l.trust = Math.min(1, l.trust + CONFIRM_BUMP); l.uses = (l.uses || 0) + 1; }
    if (outdated.has(String(l.id))) l.trust = Math.max(0, l.trust - OUTDATED_DROP);
  }
  const nextId = lessons.reduce((m, l) => Math.max(m, Number(l.id) || 0), 0) + 1;
  const known = new Set(lessons.map((l) => l.text.trim()));
  const fresh = [];
  newLessons.map((t) => String(t).trim()).filter(Boolean).forEach((text, i) => {
    if (known.has(text)) return; // 그대로 중복이면 무시(재확인은 confirmedIds 로)
    const l = { id: nextId + i, text, trust: NEW_TRUST, uses: 0, ts: now, promoted: false };
    lessons.push(l);
    fresh.push(l);
  });
  const pruned = lessons.filter((l) => l.trust < PRUNE_BELOW);
  let kept = lessons.filter((l) => l.trust >= PRUNE_BELOW);
  if (kept.length > MAX_LESSONS) {
    kept = kept.sort((a, b) => b.trust - a.trust);
    pruned.push(...kept.slice(MAX_LESSONS));
    kept = kept.slice(0, MAX_LESSONS);
  }
  const promotable = kept.filter((l) => !l.promoted && l.trust >= PROMOTE_TRUST && (l.uses || 0) >= PROMOTE_USES);
  return { lessons: kept, fresh, pruned, promotable };
}

// 과제 1건의 결과에서 교훈을 증류해 축적. 실패해도 본 작업에 영향 없게 ok:false 만 반환.
// 반환: { ok, fresh, pruned, promoted }
export async function growFromTask(slug, { task, output, ok = true, score = null }, { deps = {}, now = new Date() } = {}) {
  const runJson = deps.runJson || runClaudeJson;
  const existing = listLessons(slug);
  const shown = existing.sort((a, b) => b.trust - a.trust).slice(0, 20);
  const prompt = [
    `너는 에이전트 "${slug}"의 사수다. 방금 끝난 과제에서 다음 작업에 도움이 될 교훈만 증류해라.`,
    `과제: ${String(task).slice(0, 300)}`,
    `결과 ${ok ? "성공" : "실패"}${score != null ? ` (평가 ${score}/5)` : ""}. 산출물/오류(발췌):`,
    String(output || "").slice(0, 1500),
    "",
    shown.length ? "기존 교훈 목록(id: 내용):" : "기존 교훈 없음.",
    ...shown.map((l) => `${l.id}: ${l.text}`),
    "",
    "규칙: 이번 일로 재확인된 기존 교훈은 confirmedIds 에, 틀렸거나 낡은 건 outdatedIds 에.",
    "새 교훈(new)은 0~3개, 재사용 가능한 일반 원칙만(일회성 사실 금지), 한 줄씩 한국어로.",
    '출력은 JSON만: {"new":["..."],"confirmedIds":[1],"outdatedIds":[]}',
  ].join("\n");
  let r;
  try { r = await runJson(prompt, { timeoutMs: deps.timeoutMs, model: deps.model || WORKER_MODEL }); }
  catch (e) { return { ok: false, error: e.message }; }
  if (!r.ok || !r.data) return { ok: false, error: r.error || "증류 실패" };

  const merged = mergeLessons(existing, {
    newLessons: Array.isArray(r.data.new) ? r.data.new : [],
    confirmedIds: Array.isArray(r.data.confirmedIds) ? r.data.confirmedIds : [],
    outdatedIds: Array.isArray(r.data.outdatedIds) ? r.data.outdatedIds : [],
  }, now.getTime());

  // 성숙한 교훈 → 자가 스킬 승격(절차적 기억). 실패해도 교훈 저장은 진행.
  const promoted = [];
  for (const l of merged.promotable) {
    try {
      saveSkill({
        name: `${slug} 교훈: ${l.text.slice(0, 24)}`,
        triggers: [slug],
        body: `## ${slug} 가 검증한 원칙\n- ${l.text}\n\n(재확인 ${l.uses}회, 신뢰도 ${l.trust.toFixed(2)})`,
        source: "agent-growth",
      }, now);
      l.promoted = true;
      promoted.push(l.text);
    } catch { /* 승격 실패 무시 */ }
  }
  writeLessons(slug, merged.lessons);
  return { ok: true, fresh: merged.fresh.map((l) => l.text), pruned: merged.pruned.map((l) => l.text), promoted };
}
