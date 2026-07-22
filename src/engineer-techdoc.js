// 기술문서·논문 구조화 요약 — URL/arXiv id/붙여넣은 텍스트 → 핵심·수식·결론·한계·액션아이템.
// 결과 캐시(같은 출처 즉답) + 크로스스킬: 액션아이템을 secretary-todo 로 이관.
// ai-brief.js 의 fetch/claude/폴백 패턴 재사용. 외부 의존성 0(node:crypto 내장).
import { createHash } from "node:crypto";
import { runClaudeJson } from "./claude-agent.js";
import { readCache, writeCache, pruneCache } from "./cache.js";
import { fetchArxiv } from "./ai-brief.js";
import { todayKst } from "./secretary-store.js";
import { USER_CALL } from "./config.js";

const CACHE = "techdoc-cache.json";

// 입력 종류 판별(순수). 반환: {kind:'arxiv'|'url'|'text', id|value}
export function classifySource(text) {
  const t = (text || "").trim();
  const arxiv = t.match(/\b(\d{4}\.\d{4,5})(v\d+)?\b/);
  if (arxiv) return { kind: "arxiv", id: arxiv[1] };
  const url = t.match(/https?:\/\/\S+/);
  if (url) return { kind: "url", value: url[0] };
  return { kind: "text", value: t };
}

export function sourceKey(src) {
  if (src.kind === "arxiv") return `arxiv:${src.id}`;
  if (src.kind === "url") return `url:${src.value}`;
  return `text:${createHash("sha1").update(src.value || "").digest("hex").slice(0, 16)}`;
}

// 출처에서 요약할 원문 텍스트 확보(주입 가능).
export async function fetchSource(src, { fetchImpl = fetch } = {}) {
  if (src.kind === "arxiv") {
    try {
      const entries = await fetchArxiv({ maxResults: 50, fetchImpl });
      const hit = entries.find((e) => (e.link || "").includes(src.id));
      if (hit) return `${hit.title}\n\n${hit.summary}`;
    } catch { /* 폴백 아래 */ }
    return `arXiv:${src.id}`;
  }
  if (src.kind === "url") {
    try {
      const res = await fetchImpl(src.value);
      const html = await res.text();
      return html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 6000);
    } catch { return src.value; }
  }
  return src.value;
}

// 메인. 반환: {핵심,수식[],결론,한계,액션아이템[],source,asOf,cached,ok}
export async function summarizeDoc(text, { now = new Date(), force = false, deps = {} } = {}) {
  const runJson = deps.runJson || runClaudeJson;
  const src = classifySource(text);
  const key = sourceKey(src);
  const cache = readCache(CACHE);
  if (!force && cache[key]) return { ...cache[key], cached: true, ok: true };

  const body = await fetchSource(src, { fetchImpl: deps.fetchImpl });
  const prompt = [
    "너는 조선/엔지니어링 기술문서 요약 비서야. 아래 내용을 한국어로 구조화 요약해 JSON만 출력해.",
    `수식은 핵심만, 액션아이템은 ${USER_CALL}이 실제로 할 수 있는 동사형으로. 모르면 추측 말고 비워.`,
    "원문:", body.slice(0, 6000),
    '출력 형식: {"핵심":"","수식":[],"결론":"","한계":"","액션아이템":[]}',
  ].join("\n");

  const r = await runJson(prompt, { timeoutMs: deps.timeoutMs });
  if (r.ok && r.data && (r.data.핵심 || r.data.결론)) {
    const entry = {
      핵심: r.data.핵심 || "", 수식: arr(r.data.수식), 결론: r.data.결론 || "",
      한계: r.data.한계 || "", 액션아이템: arr(r.data.액션아이템),
      source: { kind: src.kind, id: src.id || null, title: firstLine(body) },
      asOf: todayKst(now),
    };
    cache[key] = entry;
    writeCache(CACHE, pruneCache(cache, 200));
    return { ...entry, cached: false, ok: true };
  }
  // 폴백: 원문 앞부분만이라도.
  return {
    핵심: firstSentences(body, 2), 수식: [], 결론: "", 한계: "(요약 엔진 미동작)", 액션아이템: [],
    source: { kind: src.kind, id: src.id || null, title: firstLine(body) }, asOf: todayKst(now), ok: false,
  };
}

// 크로스스킬: 액션아이템 → 할 일. 반환: 추가한 개수.
export function pushActionItemsToTodo(res, { addTodo } = {}) {
  if (!addTodo || !res.액션아이템?.length) return 0;
  let n = 0;
  for (const item of res.액션아이템) { addTodo({ text: item, priority: "중간" }); n++; }
  return n;
}

export function formatTechdocReply(res) {
  const L = [`${USER_CALL}, 문서 정리했어 📄`];
  if (res.핵심) L.push("", `🎯 핵심: ${res.핵심}`);
  if (res.결론) L.push(`✅ 결론: ${res.결론}`);
  if (res.한계) L.push(`⚠️ 한계: ${res.한계}`);
  if (res.수식?.length) L.push(`🧮 수식: ${res.수식.join(", ")}`);
  if (res.액션아이템?.length) {
    L.push("", "📋 액션아이템:");
    res.액션아이템.forEach((a, i) => L.push(`  ${i + 1}. ${a}`));
  }
  return L.join("\n");
}

function arr(x) { return Array.isArray(x) ? x.filter(Boolean) : []; }
function firstLine(s) { return (s || "").split("\n")[0].slice(0, 120); }
function firstSentences(s, n) { return (s || "").split(/(?<=[.。!?])\s/).slice(0, n).join(" ").slice(0, 300); }
