// 자가 스킬 작성 — 잘 통한 작업/지식을 재사용 가능한 'SKILL.md'로 승격(절차적 기억).
// Hermes skill_manager 패턴 이식: 선언적 기억(사실)과 분리된 절차적 기억(방법).
// 관련 메시지엔 스킬 본문을 claude 프롬프트에 주입해 봇이 '배운 방법'을 실제로 씀.
// 외부 의존성 0 — node 내장 + claude 주입(deps.runJson).
import { mkdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { ROOT, USER_CALL, BOT_NAME } from "./config.js";
import { runClaudeJson } from "./claude-agent.js";
import { todayKst } from "./secretary-store.js";
import { atomicWrite, atomicWriteJson } from "./util.js";

const TONE = `너는 '${BOT_NAME}', 태형 ${USER_CALL}의 동생 같은 개인 비서야.`;

function dir() { return process.env.SECRETARY_DIR || join(ROOT, "secretary"); }
function skillsDir() { return join(dir(), "skills"); }
function indexPath() { return join(skillsDir(), "skills.json"); }
function skillMdPath(slug) { return join(skillsDir(), slug, "SKILL.md"); }

export function slugifySkill(name) {
  return String(name).trim().toLowerCase()
    .replace(/[\/\\:*?"<>|.]/g, " ").replace(/\s+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "skill";
}

export function listSkills() {
  try { return JSON.parse(readFileSync(indexPath(), "utf8")); } catch { return []; }
}
function writeIndex(items) {
  mkdirSync(skillsDir(), { recursive: true });
  atomicWriteJson(indexPath(), items);
}
export function getSkill(slug) {
  const meta = listSkills().find((s) => s.slug === slug);
  if (!meta) return null;
  let body = "";
  try { body = readFileSync(skillMdPath(slug), "utf8"); } catch { /* 본문 없음 */ }
  return { ...meta, body };
}

// 스킬 저장(메타 인덱스 + SKILL.md 본문).
export function saveSkill({ name, triggers = [], body = "", source = "manual" }, now = new Date()) {
  const clean = String(name).trim();
  if (!clean) return null;
  const slug = slugifySkill(clean);
  const items = listSkills();
  const today = todayKst(now);
  const existing = items.find((s) => s.slug === slug);
  const meta = existing
    ? Object.assign(existing, { name: clean, triggers, updated: today })
    : { slug, name: clean, triggers, source, created: today, updated: today, useCount: 0 };
  if (!existing) items.push(meta);
  writeIndex(items);
  mkdirSync(join(skillsDir(), slug), { recursive: true });
  const front = `# ${clean}\n_트리거: ${triggers.join(", ")} · 출처 ${source} · ${today}_\n\n`;
  atomicWrite(skillMdPath(slug), front + body.trim() + "\n");
  return meta;
}
export function removeSkill(matcher) {
  const items = listSkills();
  const needle = String(matcher).trim().toLowerCase();
  const kept = items.filter((s) => s.slug !== slugifySkill(matcher) && !s.name.toLowerCase().includes(needle));
  const removed = items.length - kept.length;
  if (removed) writeIndex(kept);
  return removed;
}

// 트리거 1개가 텍스트에 걸리나: 전체 부분일치 OR (구(句)면 토큰 2개↑, 단어면 그 단어) 일치.
function triggerHit(trigger, t) {
  const trg = String(trigger).toLowerCase().trim();
  if (!trg) return false;
  if (t.includes(trg)) return true;
  const toks = trg.split(/\s+/).filter((w) => w.length >= 2);
  if (!toks.length) return false;
  const present = toks.filter((w) => t.includes(w)).length;
  return toks.length === 1 ? present === 1 : present >= 2;
}

// 메시지에 트리거가 걸리는 스킬들(사용횟수 ↑).
export function matchSkills(text, { now = new Date() } = {}) {
  const t = String(text).toLowerCase();
  const items = listSkills();
  const hits = items.filter((s) => (s.triggers || []).some((kw) => triggerHit(kw, t)));
  if (hits.length) {
    for (const h of hits) h.useCount = (h.useCount || 0) + 1;
    writeIndex(items);
  }
  return hits;
}

// 관련 스킬 본문을 claude 프롬프트용으로 합친다(길이 제한). 없으면 "".
export function injectForPrompt(text, { limit = 2, maxChars = 1500, now = new Date() } = {}) {
  const hits = matchSkills(text, { now }).slice(0, limit);
  if (!hits.length) return "";
  const blocks = hits.map((h) => {
    const sk = getSkill(h.slug);
    return `[익혀둔 방법: ${h.name}]\n${(sk?.body || "").slice(0, maxChars)}`;
  });
  return blocks.join("\n\n");
}

// claude 가 SKILL.md 작성 → {name, triggers, body} 파싱해 저장.
export async function authorSkill(description, { context = "", deps = {}, now = new Date() } = {}) {
  const runJson = deps.runJson || runClaudeJson;
  const prompt = [
    TONE,
    `${USER_CALL}이 알려준/방금 잘 통한 작업을 '재사용 가능한 절차'로 정리해 스킬로 만들어.`,
    context ? `참고 맥락:\n${context}` : "",
    `만들 스킬 설명: "${description}"`,
    "name(짧은 한국어 이름), triggers(이 스킬을 꺼낼 한국어 키워드 3~5개), body(마크다운 단계별 방법, 간결하게)를 정해.",
    '출력은 JSON만: {"name":"","triggers":["",""],"body":"## 단계\\n1. ..."}',
  ].filter(Boolean).join("\n\n");
  let r;
  try { r = await runJson(prompt, { timeoutMs: deps.timeoutMs }); }
  catch (e) { return { ok: false, error: e.message }; }
  if (!r.ok || !r.data?.name || !r.data?.body) return { ok: false, error: "스킬 작성 실패" };
  const triggers = Array.isArray(r.data.triggers) ? r.data.triggers.filter(Boolean) : [];
  const meta = saveSkill({ name: r.data.name, triggers, body: r.data.body, source: "manual" }, now);
  return { ok: true, skill: meta };
}

// 학습 주제의 고신뢰 사실 → '이 분야 답하는 법' 스킬 자동 작성.
export async function autoAuthorFromTopic(topicName, facts, { deps = {}, now = new Date() } = {}) {
  const runJson = deps.runJson || runClaudeJson;
  if (!facts?.length) return { ok: false, error: "no_facts" };
  const prompt = [
    TONE,
    `아래는 "${topicName}"에 대해 학습해 신뢰도가 높은 사실들이야. ${USER_CALL}이 이 주제를 물으면 잘 답하도록 '핵심 요약 + 답변 방법' 스킬로 정리해.`,
    facts.map((f) => `- ${f}`).join("\n"),
    "name, triggers(주제 관련 한국어 키워드 3~5개), body(핵심 요점 + 답변 시 짚을 포인트)를 정해.",
    '출력은 JSON만: {"name":"","triggers":["",""],"body":""}',
  ].join("\n\n");
  let r;
  try { r = await runJson(prompt, { timeoutMs: deps.timeoutMs }); }
  catch (e) { return { ok: false, error: e.message }; }
  if (!r.ok || !r.data?.name || !r.data?.body) return { ok: false, error: "자동 스킬 작성 실패" };
  const triggers = Array.isArray(r.data.triggers) ? r.data.triggers.filter(Boolean) : [];
  const meta = saveSkill({ name: r.data.name, triggers, body: r.data.body, source: "auto" }, now);
  return { ok: true, skill: meta };
}
