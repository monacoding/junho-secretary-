// 지속 학습 엔진 — 형이 정한 주제를 주기적으로 리서치해 "새로 배운 것만" 누적.
// Hermes 패턴 이식: ① jobs.json 스케줄러 ② 사전수집+wake-gate(새 거 없으면 조용) ③ 2단 기억(log.jsonl 원본 + TOPIC.md 큐레이팅) ④ "뭘 배웠나" 증류.
// 외부 의존성 0 — node 내장 + claude 주입(deps.runJson/runText) + secretary-store KST.
import { mkdirSync, writeFileSync, readFileSync, existsSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, ORG_LEAD, USER_CALL } from "./config.js";
import { runClaudeJson } from "./claude-agent.js";
import { epochToKst, todayKst } from "./secretary-store.js";
import { atomicWrite, atomicWriteJson } from "./util.js";

const TONE = `너는 '${ORG_LEAD}', 태형 사장님의 리서치 담당이야. 새로 알게 된 핵심만 간결하게 정리해.`;

function dir() { return process.env.SECRETARY_DIR || join(ROOT, "secretary"); }
function learnDir() { return join(dir(), "learn"); }
function jobsPath() { return join(learnDir(), "jobs.json"); }
function topicDir(slug) { return join(learnDir(), slug); }
function topicMdPath(slug) { return join(topicDir(slug), "TOPIC.md"); }
function topicLogPath(slug) { return join(topicDir(slug), "log.jsonl"); }

const DEFAULT_INTERVAL_MIN = Number(process.env.LEARN_INTERVAL_MIN || 180); // 기본 3시간

// 주제 → 파일안전 슬러그(한글 유지, 공백/특수문자만 정리).
export function slugify(topic) {
  return String(topic).trim().toLowerCase()
    .replace(/[\/\\:*?"<>|.]/g, " ")
    .replace(/\s+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "topic";
}

// ── jobs.json (원자적) ────────────────────────────────────────
export function listTopics() {
  try { return JSON.parse(readFileSync(jobsPath(), "utf8")); } catch { return []; }
}
function writeJobs(jobs) {
  mkdirSync(learnDir(), { recursive: true });
  atomicWriteJson(jobsPath(), jobs);
}
export function getTopic(slug) { return listTopics().find((j) => j.slug === slug) || null; }
// 자동 스킬 작성 1회 표시(중복 작성 방지).
export function markAutoSkilled(slug) {
  const jobs = listTopics();
  const j = jobs.find((x) => x.slug === slug);
  if (j) { j.autoSkilled = true; writeJobs(jobs); }
}

export function addTopic(topic, { intervalMin = DEFAULT_INTERVAL_MIN, now = new Date() } = {}) {
  const clean = String(topic).trim();
  if (!clean) return null;
  const slug = slugify(clean);
  const jobs = listTopics();
  const existing = jobs.find((j) => j.slug === slug);
  if (existing) return existing; // 같은 주제 중복 방지
  const job = {
    slug, topic: clean, intervalMin,
    createdAt: todayKst(now),
    lastRunAt: null, nextRunAt: now.getTime(), // 바로 첫 사이클 가능
    lastStatus: "대기", totalFacts: 0,
    todayDate: null, todayCount: 0,
  };
  jobs.push(job);
  writeJobs(jobs);
  // TOPIC.md 초기화
  mkdirSync(topicDir(slug), { recursive: true });
  if (!existsSync(topicMdPath(slug))) {
    writeFileSync(topicMdPath(slug), `# 학습 노트: ${clean}\n_시작 ${job.createdAt} · ${intervalMin}분 주기_\n`, "utf8");
  }
  return job;
}
export function removeTopic(matcher) {
  const jobs = listTopics();
  const needle = String(matcher).trim().toLowerCase();
  const kept = jobs.filter((j) => j.slug !== slugify(matcher) && !j.topic.toLowerCase().includes(needle));
  const removed = jobs.length - kept.length;
  if (removed) writeJobs(kept);
  return removed;
}

// 실행할 주제(현재 ≥ nextRunAt). 수동(intervalMin<=0)은 제외.
export function dueTopics(now = new Date()) {
  return listTopics().filter((j) => j.intervalMin > 0 && now.getTime() >= (j.nextRunAt || 0));
}

// ── 사실 저장소: facts.json (신뢰도 포함, 단일 진실원본) ───────
// fact: { id, text, trust(0~1), hits, added, lastSeen }
const PRUNE_BELOW = Number(process.env.LEARN_PRUNE_BELOW || 0.2); // 이 미만이면 망각
const SURVIVE_BUMP = 0.05;   // 사이클 생존/재확인 시 신뢰도 ↑
const OUTDATED_DROP = 0.35;  // 낡음/오류 플래그 시 신뢰도 ↓
const NEW_TRUST = 0.5;       // 새 사실 시작 신뢰도

function norm(s) { return String(s).toLowerCase().replace(/[\s.,!?·"'()]/g, ""); }
function factId(text) {
  const n = norm(text); let h = 0;
  for (let i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
function factsPath(slug) { return join(topicDir(slug), "facts.json"); }
export function loadFacts(slug) {
  try { return JSON.parse(readFileSync(factsPath(slug), "utf8")); }
  catch { return migrateFromMd(slug); } // 구버전 TOPIC.md 불릿 → facts.json 1회 이관
}
// 신뢰도 도입 전 TOPIC.md 에만 있던 사실을 facts.json 으로 이관(신뢰도 0.5).
function migrateFromMd(slug) {
  try {
    const lines = readFileSync(topicMdPath(slug), "utf8").split("\n").filter((l) => /^\s*-\s/.test(l));
    const facts = [], seen = new Set();
    for (const raw of lines) {
      let t = raw.replace(/^\s*-\s*/, "").trim().replace(/^\[\d?\.\d+\]\s*/, ""); // 신형 [0.50] 접두 제거
      if (!t) continue;
      const id = factId(t);
      if (seen.has(id)) continue; seen.add(id);
      facts.push({ id, text: t, trust: 0.5, hits: 0, added: 0, lastSeen: 0 });
    }
    if (facts.length) saveFacts(slug, facts);
    return facts;
  } catch { return []; }
}
function saveFacts(slug, facts, topic) {
  mkdirSync(topicDir(slug), { recursive: true });
  atomicWriteJson(factsPath(slug), facts);
  renderTopicMd(slug, facts, topic); // 사람이 읽는 뷰 재생성
}
// facts.json → TOPIC.md(신뢰도순) 재생성
function renderTopicMd(slug, facts, topic) {
  const sorted = [...facts].sort((a, b) => b.trust - a.trust);
  const title = topic || getTopic(slug)?.topic || slug;
  const L = [`# 학습 노트: ${title}`, `_사실 ${facts.length}개 · 신뢰도순_`, ""];
  for (const f of sorted) L.push(`- [${f.trust.toFixed(2)}] ${f.text}`);
  atomicWrite(topicMdPath(slug), L.join("\n") + "\n");
}
function findJob(matcher) {
  const needle = String(matcher).trim().toLowerCase();
  if (!needle) return null;
  const jobs = listTopics();
  // 1) 슬러그 정확 / 2) 양방향 부분일치
  let hit = jobs.find((j) => j.slug === slugify(matcher))
    || jobs.find((j) => j.topic.toLowerCase().includes(needle) || needle.includes(j.topic.toLowerCase()));
  if (hit) return hit;
  // 3) 토큰 겹침: "주식" 한 단어로도 긴 주제명에 매칭 (가장 많이 겹치는 주제)
  const tokens = needle.split(/\s+/).filter((w) => w.length >= 2);
  let best = null, bestScore = 0;
  for (const j of jobs) {
    const tl = j.topic.toLowerCase();
    let score = 0;
    for (const w of tokens) { const idx = tl.indexOf(w); if (idx >= 0) score += 1 + (idx === 0 ? 0.5 : 0); } // 앞쪽 등장 가중
    if (score > bestScore) { bestScore = score; best = j; }
  }
  return bestScore > 0 ? best : null;
}
// 외부용: 주제 매칭(텍스트→잡). 없으면 null.
export function findTopic(matcher) { return findJob(matcher); }
// 가장 최근 등록한 주제(즉시 학습에서 주제 미지정 시 기본값).
export function latestTopic() { const all = listTopics(); return all[all.length - 1] || null; }

// ── 한 학습 사이클: 수집 → 신뢰도 강화/감쇠/가지치기 ──────────
// 반환: { ok, slug, topic, newFacts:[...], pruned:[...], status }
export async function runLearnCycle(job, { now = new Date(), deps = {} } = {}) {
  const runJson = deps.runJson || runClaudeJson;
  let facts = loadFacts(job.slug);
  const shown = [...facts].sort((a, b) => b.trust - a.trust).slice(0, 40); // 신뢰도 높은 것 위주 제시
  const knownList = shown.map((f, i) => `${i + 1}. ${f.text}`).join("\n");
  const prompt = [
    TONE,
    `주제: "${job.topic}" — 최신 정보를 WebSearch로 조사해.`,
    shown.length ? `[이미 아는 것]\n${knownList}` : "(아직 아는 것 없음)",
    "1) 새로 알게 된, 지속적으로 유효한 사실만 골라(수치·고유명사·출처 포함, 한 줄씩).",
    "2) 위 '이미 아는 것' 중 이제 틀렸거나 낡은 항목이 있으면 그 번호를 골라.",
    '출력은 JSON만: {"new":["사실1","사실2"],"outdated":[번호,...]}  (없으면 빈 배열)',
  ].join("\n\n");

  let r;
  try { r = await runJson(prompt, { timeoutMs: deps.timeoutMs }); }
  catch (e) { return updateAfter(job, { ok: false, status: `error:${e.message}`, newFacts: [], pruned: [] }, now, facts); }

  let newTexts = [], outdatedNums = [];
  if (r.ok && Array.isArray(r.data)) newTexts = r.data; // 배열=전부 new (구버전 호환)
  else if (r.ok && r.data && typeof r.data === "object") {
    newTexts = Array.isArray(r.data.new) ? r.data.new : (Array.isArray(r.data.facts) ? r.data.facts : []);
    outdatedNums = Array.isArray(r.data.outdated) ? r.data.outdated : [];
  } else {
    return updateAfter(job, { ok: false, status: "error:파싱실패", newFacts: [], pruned: [] }, now, facts);
  }

  const tnow = now.getTime();
  const outdatedIds = new Set(outdatedNums.map((n) => shown[Number(n) - 1]?.id).filter(Boolean));

  // 강화/감쇠: 낡음 플래그는 ↓, 그 외 생존 항목은 ↑
  for (const f of facts) {
    if (outdatedIds.has(f.id)) f.trust = Math.max(0, f.trust - OUTDATED_DROP);
    else { f.trust = Math.min(1, f.trust + SURVIVE_BUMP); f.lastSeen = tnow; }
  }
  // 새 사실 추가(중복은 재확인으로 ↑)
  const byId = new Map(facts.map((f) => [f.id, f]));
  const fresh = [];
  for (const t of newTexts.map((x) => String(x).trim()).filter(Boolean)) {
    const id = factId(t);
    const ex = byId.get(id);
    if (ex) { ex.trust = Math.min(1, ex.trust + SURVIVE_BUMP); ex.lastSeen = tnow; continue; }
    const f = { id, text: t, trust: NEW_TRUST, hits: 0, added: tnow, lastSeen: tnow };
    facts.push(f); byId.set(id, f); fresh.push(f);
  }
  // 가지치기: 신뢰도 바닥 → 망각
  const pruned = facts.filter((f) => f.trust < PRUNE_BELOW);
  facts = facts.filter((f) => f.trust >= PRUNE_BELOW);

  saveFacts(job.slug, facts, job.topic);
  try { for (const f of fresh) appendFileSync(topicLogPath(job.slug), JSON.stringify({ ts: tnow, kst: epochToKst(tnow), slug: job.slug, fact: f.text }) + "\n", "utf8"); } catch { /* best-effort */ }

  const base = fresh.length ? `new:${fresh.length}` : "no-new";
  const status = pruned.length ? `${base},forgot:${pruned.length}` : base;
  return updateAfter(job, { ok: true, status, newFacts: fresh.map((f) => f.text), pruned: pruned.map((f) => f.text) }, now, facts);
}

function updateAfter(job, result, now, facts) {
  const jobs = listTopics();
  const j = jobs.find((x) => x.slug === job.slug);
  if (j) {
    j.lastRunAt = now.getTime();
    j.nextRunAt = now.getTime() + j.intervalMin * 60000;
    j.lastStatus = result.status;
    j.totalFacts = (facts || loadFacts(job.slug)).length;
    const today = todayKst(now);
    if (j.todayDate !== today) { j.todayDate = today; j.todayCount = 0; }
    j.todayCount += result.newFacts.length;
    writeJobs(jobs);
  }
  return { ok: result.ok, slug: job.slug, topic: job.topic, newFacts: result.newFacts, pruned: result.pruned || [], status: result.status };
}

// 사용자 피드백: 특정 주제에서 키워드 포함 사실의 신뢰도 조정(틀렸어/맞아).
export function recordFeedback(topicMatcher, factKeyword, helpful = false) {
  const job = findJob(topicMatcher);
  if (!job) return 0;
  let facts = loadFacts(job.slug);
  const kw = String(factKeyword || "").trim().toLowerCase();
  let n = 0;
  for (const f of facts) {
    if (kw && f.text.toLowerCase().includes(kw)) { f.trust = Math.max(0, Math.min(1, f.trust + (helpful ? 0.15 : -0.3))); n++; }
  }
  if (n) saveFacts(job.slug, facts.filter((f) => f.trust >= PRUNE_BELOW), job.topic);
  return n;
}

// ── 조회: "X 뭐 배웠어" (신뢰도순) ───────────────────────────
export function topicDigest(matcher, { limit = 15 } = {}) {
  const job = findJob(matcher);
  if (!job) return null;
  const facts = loadFacts(job.slug).sort((a, b) => b.trust - a.trust);
  const recent = facts.slice(0, limit).map((f) => f.text);
  return { topic: job.topic, total: facts.length, recent, lastRunAt: job.lastRunAt, status: job.lastStatus };
}

// 신뢰도 높은 사실(스킬 자동작성 등 내부용)
export function topFacts(slug, { min = 0.5, limit = 20 } = {}) {
  return loadFacts(slug).filter((f) => f.trust >= min).sort((a, b) => b.trust - a.trust).slice(0, limit).map((f) => f.text);
}

// ── 하루 1번 학습 브리핑(오늘 배운 것 요약) ───────────────────
export function dailyLearnBrief(now = new Date()) {
  const today = todayKst(now);
  const jobs = listTopics();
  const learnedToday = jobs.filter((j) => j.todayDate === today && j.todayCount > 0);
  if (!learnedToday.length) return null; // 보낼 게 없으면 null(스팸 방지)
  const L = [`${USER_CALL}, 오늘의 학습 브리핑이야 📚 (${today})`];
  for (const j of learnedToday) {
    const todays = readTodaysFacts(j.slug, today).slice(0, 5);
    L.push(`\n🧠 ${j.topic} — 오늘 ${j.todayCount}개 배움`);
    for (const f of todays) L.push(`· ${f}`);
  }
  L.push(`\n더 궁금하면 "OO 뭐 배웠어?" 해줘!`);
  return L.join("\n");
}
function readTodaysFacts(slug, today) {
  try {
    return readFileSync(topicLogPath(slug), "utf8").split("\n").filter(Boolean)
      .map((l) => { try { return JSON.parse(l); } catch { return null; } })
      .filter((r) => r && r.kst?.slice(0, 10) === today).map((r) => r.fact);
  } catch { return []; }
}
