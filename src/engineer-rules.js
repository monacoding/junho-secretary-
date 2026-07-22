// 선급·국제해사 규격 조회 — claude(WebSearch/WebFetch)로 구조화 조회 + 로컬 캐시.
// 같은 질의는 캐시로 즉답·오프라인. ai-brief.js 의 claude+폴백 패턴을 따른다.
import { runClaudeJson } from "./claude-agent.js";
import { readCache, writeCache, pruneCache } from "./cache.js";
import { todayKst, kstToEpoch } from "./secretary-store.js";
import { USER_CALL } from "./config.js";

const CACHE = "engineer-rules-cache.json";
const MAX_AGE_DAYS = 90;       // 규격은 천천히 바뀜 → TTL 90일
const DAY_MS = 86400000;

// 안정적 캐시 키: 소문자화 + 명령/조사 제거 + 공백 정리.
export function normalizeQuery(text) {
  return (text || "")
    .toLowerCase()
    .replace(/[?？!.,]/g, " ")
    .replace(/(알려줘|알려|정리해줘|정리|찾아줘|찾아|뭐야|설명해줘|설명|규격|규정|관련|좀|에\s*대해|대해서)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isFresh(entry, now = new Date(), maxAgeDays = MAX_AGE_DAYS) {
  if (!entry?.asOf) return false;
  return (now.getTime() - kstToEpoch(`${entry.asOf} 00:00`)) <= maxAgeDays * DAY_MS;
}

// 메인. 반환: {regId,title,body,sources[],asOf,cached,stale,ok}
export async function lookupRule(text, { now = new Date(), force = false, deps = {} } = {}) {
  const runJson = deps.runJson || runClaudeJson;
  const key = normalizeQuery(text);
  const cache = readCache(CACHE);

  if (!force && cache[key] && isFresh(cache[key], now)) {
    return { ...cache[key], cached: true, stale: false, ok: true };
  }

  const prompt = [
    "너는 조선/해사 규격 전문 비서야. 아래 질문에 대해 WebSearch/WebFetch로 최신·정확히 확인하고 JSON만 출력해.",
    "출처(문서명·조항·발효일)를 반드시 포함하고, 불확실하면 body에 '확인 필요'라고 분명히 적어. 추측 단정 금지.",
    `질문: "${text}"`,
    '출력 형식: {"regId":"","title":"","body":"","sources":[{"name":"","url":"","clause":"","effective":""}]}',
  ].join("\n");

  const r = await runJson(prompt, { timeoutMs: deps.timeoutMs });
  if (r.ok && r.data && (r.data.body || r.data.title)) {
    const entry = {
      regId: r.data.regId || "",
      title: r.data.title || "",
      body: r.data.body || "",
      sources: Array.isArray(r.data.sources) ? r.data.sources : [],
      asOf: todayKst(now),
    };
    cache[key] = entry;
    writeCache(CACHE, pruneCache(cache, 200));
    return { ...entry, cached: false, stale: false, ok: true };
  }

  // 실패 → 오래됐어도 캐시 있으면 그걸(주의 표시), 없으면 미동작 응답.
  if (cache[key]) return { ...cache[key], cached: true, stale: true, ok: true };
  return { ok: false, regId: "", title: "", body: "지금 규격을 못 가져왔어. 잠깐 뒤에 다시 물어봐줘.", sources: [], asOf: todayKst(now) };
}

export function formatRuleReply(res) {
  if (!res.ok) return `${USER_CALL}, ${res.body}`;
  const L = [`${USER_CALL}, ${res.regId ? `[${res.regId}] ` : ""}${res.title || "규격"} 정리했어!`];
  if (res.body) L.push("", res.body);
  if (res.sources?.length) {
    L.push("", "📚 출처:");
    for (const s of res.sources) {
      const bits = [s.name, s.clause, s.effective ? `(발효 ${s.effective})` : "", s.url].filter(Boolean);
      L.push(`· ${bits.join("  ")}`);
    }
  }
  L.push("", `🗓 기준일: ${res.asOf}${res.stale ? " (오래된 캐시야 — '최신으로 다시' 하면 갱신할게)" : ""}`);
  return L.join("\n");
}
