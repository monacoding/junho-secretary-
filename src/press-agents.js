// detail.press 편집국 기자 에이전트 — 한준호의 부하 에이전트(secretary/agents)와 완전히 분리된 조직.
//
// 왜 분리하나: 준호의 부하(이하늘·정만호…)는 형 개인 업무를 돕는 참모다. 편집국 기자는 매체 소속이고,
// 앞으로 슬랙에서 실제 사람 기자처럼 일한다. 보고 대상·말투·축적하는 지식이 전부 다르므로
// 데이터(press/)도 코드도 나눈다. 섞이면 준호 참모가 기사를 쓰고 기자가 형에게 반말하는 사고가 난다.
//
// 구조:
//   press/agents/index.json            — 기자 명부
//   press/agents/<slug>/AGENT.md       — 페르소나(=시스템 프롬프트)
//   press/agents/<slug>/knowledge/*.md — 그 부서가 쌓은 전문 지식(취재 배경·용어·인물·기업)
//   press/agents/<slug>/log.jsonl      — 취재 이력
//
// CLI: npm run press -- list
//      npm run press -- <slug> "<과제>"
import "./config.js";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./config.js";
import { runClaudeText, callWithRetry, WORKER_MODEL } from "./claude-agent.js";
import { epochToKst } from "./secretary-store.js";

export const PRESS_DIR = process.env.PRESS_DIR || join(ROOT, "press");
const baseDir = () => join(PRESS_DIR, "agents");
const indexPath = () => join(baseDir(), "index.json");
const agentDir = (slug) => join(baseDir(), slug);
const personaPath = (slug) => join(agentDir(slug), "AGENT.md");
const knowledgeDir = (slug) => join(agentDir(slug), "knowledge");
const logPath = (slug) => join(agentDir(slug), "log.jsonl");

// 부서 ↔ 담당 기자. 발제·배정이 이 표를 기준으로 돈다.
export const DESKS = {
  "조선·해양": "shipbuilding",
  "산업·글로벌": "industry",
  "테크·AI": "tech",
  "부동산": "realestate",
  "금융": "finance",
  "쇼핑": "living",
};

export function listReporters() {
  if (!existsSync(indexPath())) return [];
  try { return JSON.parse(readFileSync(indexPath(), "utf8")); } catch { return []; }
}

// press-agent slug → 슬랙 표시 신원(이름·얼굴). 자동 글을 담당자 신원으로 게시할 때 쓴다.
export function identityOf(slug) {
  const r = getReporter(slug);
  if (!r) return {};
  return { username: r.name, ...(r.avatarUrl ? { icon_url: r.avatarUrl } : {}) };
}

// 카테고리(부서) → 담당 기자 이름. 작성자 바이라인에 쓴다.
// 계정이 하나뿐이라(김태형=회장) WordPress 작성자로는 못 나눈다 — 이름은 글 안 바이라인으로 붙인다.
// 인사이트 등 담당 없는 카테고리는 기본값(산업부 오세진)으로. 못 찾으면 null → 바이라인 생략.
const CATEGORY_ALIASES = { "뉴스": "조선·해양", "인사이트": "산업·글로벌", "산업": "산업·글로벌" };
export function reporterForCategory(category) {
  const name = CATEGORY_ALIASES[category] || category;
  const slug = DESKS[name];
  if (!slug) return null;
  return getReporter(slug)?.name || null;
}

// 글 맨 앞에 붙이는 기자 바이라인 HTML. class 로 스타일(.dp-byline)을 건다.
export const BYLINE_CLASS = "dp-byline";
export function bylineHtml(reporter) {
  if (!reporter) return "";
  return `<p class="${BYLINE_CLASS}">${reporter} 기자</p>`;
}
// 이미 바이라인이 붙어 있으면 중복으로 또 붙이지 않는다(소급 적용을 여러 번 돌려도 안전).
export function hasByline(html) {
  return new RegExp(`class=["']${BYLINE_CLASS}["']`).test(String(html || ""));
}

// 기사 하단 기자 소개 박스 — 증명사진 + 이름·직함 + 한 줄 소개. class .dp-author 로 스타일.
export const AUTHORBOX_CLASS = "dp-author";
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export function authorBoxHtml(rep) {
  if (!rep || !rep.name) return "";
  // 형 요청(2026-07-23): 소개·직함 다 빼고 사진 + 이름만. 담백하게.
  const photo = rep.avatarUrl
    ? `<img class="dp-author-photo" src="${esc(rep.avatarUrl)}" alt="${esc(rep.name)}" width="72" height="72" />`
    : "";
  return `<div class="${AUTHORBOX_CLASS}">${photo}<div class="dp-author-txt">`
    + `<div class="dp-author-name">${esc(rep.name)}<span class="dp-author-role"> 기자</span></div></div></div>`;
}
export function hasAuthorBox(html) {
  return new RegExp(`class=["']${AUTHORBOX_CLASS}["']`).test(String(html || ""));
}
// 카테고리(부서)로 기자 레코드 전체를 찾는다 — 저자 박스가 사진·소개를 쓰려면 이름만으론 부족하다.
export function reporterRecordForCategory(category) {
  const name = CATEGORY_ALIASES[category] || category;
  const slug = DESKS[name];
  return slug ? getReporter(slug) : null;
}

export function getReporter(slug) {
  const meta = listReporters().find((a) => a.slug === slug);
  if (!meta) return null;
  const persona = existsSync(personaPath(slug)) ? readFileSync(personaPath(slug), "utf8") : "";
  return { ...meta, persona };
}

export function saveReporter({ slug, name, desk = "", beat = "", persona = null, ...extra }, now = new Date()) {
  mkdirSync(agentDir(slug), { recursive: true });
  mkdirSync(knowledgeDir(slug), { recursive: true });
  if (persona) writeFileSync(personaPath(slug), persona, "utf8");

  const list = listReporters();
  const meta = {
    slug, name, desk, beat, ...extra,
    joinedAt: list.find((a) => a.slug === slug)?.joinedAt || epochToKst(now.getTime()),
  };
  const next = [...list.filter((a) => a.slug !== slug), meta];
  writeFileSync(indexPath(), JSON.stringify(next, null, 2), "utf8");
  return meta;
}

// 편집국 공통 준칙(press/STYLEBOOK.md) — 매체가 무엇이고 어떤 노선인지, 제목·본문·출처 규범.
//
// 여기까지 이 파일은 만들어만 두고 아무 데서도 안 읽혔다(실측 2026-07-24: src/ 전체에 참조 0건).
// "모든 기자가 공유하는 규범"이라고 써 놓고 정작 기자 프롬프트엔 한 글자도 안 들어갔다는 뜻이다.
// 매체 노선이 바뀔 때마다 에이전트 여덟 명의 AGENT.md 를 다 고칠 수는 없다 — 공통 준칙은 한 곳에 두고
// 모두가 읽어야 한다. 페르소나보다 앞에 붙인다: 먼저 매체를 알고 그다음 자기 역할을 아는 순서다.
export function stylebook() {
  const p = join(PRESS_DIR, "STYLEBOOK.md");
  if (!existsSync(p)) return "";
  try { return `${readFileSync(p, "utf8").trim()}\n\n---\n\n`; } catch { return ""; }
}

// 기자가 쌓아둔 지식을 프롬프트에 실어준다.
// 파일이 늘어나도 프롬프트가 터지지 않게 최근 것 위주로 자른다 — 지식은 무한히 쌓이지만 창은 유한하다.
export function knowledgeForPrompt(slug, { maxChars = 12000 } = {}) {
  const dir = knowledgeDir(slug);
  if (!existsSync(dir)) return "";
  const files = readdirSync(dir).filter((f) => f.endsWith(".md")).sort();
  if (!files.length) return "";
  let out = "\n\n## 네가 쌓아온 취재 지식\n";
  for (const f of files) {
    const body = readFileSync(join(dir, f), "utf8").trim();
    if (out.length + body.length > maxChars) { out += `\n(이하 ${files.length - files.indexOf(f)}건 생략 — 필요하면 press/agents/${slug}/knowledge/ 를 직접 읽어라)\n`; break; }
    out += `\n### ${f.replace(/\.md$/, "")}\n${body}\n`;
  }
  return out;
}

// 지식 축적 — 취재하며 알게 된 걸 파일로 남긴다. 같은 주제면 덮어쓰고, 새 주제면 새 파일.
export function saveKnowledge(slug, topic, body) {
  mkdirSync(knowledgeDir(slug), { recursive: true });
  const safe = String(topic).replace(/[^\p{L}\p{N}\-_]+/gu, "-").slice(0, 60);
  writeFileSync(join(knowledgeDir(slug), `${safe}.md`), body, "utf8");
  return safe;
}

// 기자에게 과제를 준다 — 페르소나 + 축적 지식을 시스템 프롬프트로 입혀 실행하고 이력을 남긴다.
export async function runReporter(slug, task, { deps = {}, context = "", log = true, now = new Date(), notify = null } = {}) {
  const rep = getReporter(slug);
  if (!rep) return { ok: false, error: `기자 없음: ${slug}` };
  const runText = deps.runText || runClaudeText;

  const prompt = [
    context ? `참고 맥락:\n${context}\n` : "",
    `데스크 지시: ${task}`,
    "",
    "네 담당 분야의 전문성과 매체 작법대로 수행해라.",
  ].filter(Boolean).join("\n");

  try { notify?.(`📰 ${rep.name} 기자 착수 — ${String(task).slice(0, 80)}`); } catch { /* noop */ }

  const system = stylebook() + rep.persona + knowledgeForPrompt(slug);
  // 모델 우선순위: 호출자 지정 > 기자별 설정(index.json 의 model) > 기본(WORKER_MODEL=sonnet).
  // 남기훈(편집장/지휘자)은 fable-5, 기자는 sonnet 으로 index.json 에 박아 둔다.
  const r = await callWithRetry(
    () => runText(prompt, { timeoutMs: deps.timeoutMs, appendSystemPrompt: system, model: deps.model || rep.model || WORKER_MODEL }),
    { backoffsMs: deps.retryBackoffsMs },
  );
  const out = r.ok ? r.out : "";

  if (log) {
    try {
      mkdirSync(agentDir(slug), { recursive: true });
      appendFileSync(logPath(slug), JSON.stringify({
        ts: now.getTime(), kst: epochToKst(now.getTime()), task,
        ok: r.ok, summary: (out || r.error || "").slice(0, 200),
      }) + "\n");
    } catch { /* 로그 실패는 무시 */ }
  }
  if (!r.ok) return { ok: false, reporter: rep.name, task, error: r.error };
  return { ok: true, reporter: rep.name, task, output: out };
}
