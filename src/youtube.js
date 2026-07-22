// 유튜브 영상 이해 — 링크 → 자막(자동/수동 캡션) 추출 → claude 구조화 요약.
// 자막이 없으면 제목/설명으로 폴백. 결과 캐시(같은 영상 즉답).
// engineer-techdoc.js 의 fetch/claude/폴백 패턴 재사용. 외부 의존성 0(node 내장 fetch만).
import { runClaudeJson } from "./claude-agent.js";
import { readCache, writeCache, pruneCache } from "./cache.js";
import { todayKst } from "./secretary-store.js";
import { USER_CALL } from "./config.js";

const CACHE = "youtube-cache.json";

// URL/짧은링크/순수 ID → videoId(11자) 또는 null.
export function extractVideoId(input) {
  const t = (input || "").trim();
  const m = t.match(/(?:youtube\.com\/(?:watch\?[^#\s]*\bv=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
  if (m) return m[1];
  if (/^[\w-]{11}$/.test(t)) return t;
  return null;
}

export function looksLikeYoutube(text) {
  return /youtu\.?be|youtube\.com/i.test(text || "");
}

// 영상 페이지에서 자막 트랙 + 메타(제목/설명) 확보. 자막 없으면 hasCaptions:false.
export async function fetchTranscript(videoId, { fetchImpl = fetch } = {}) {
  try {
    const res = await fetchImpl(`https://www.youtube.com/watch?v=${videoId}`, {
      headers: { "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8" },
    });
    const html = await res.text();
    const meta = extractMeta(html);
    const tracks = extractCaptionTracks(html);
    if (!tracks.length) return { text: "", meta, hasCaptions: false };
    const track = pickTrack(tracks);
    const capRes = await fetchImpl(track.baseUrl);
    const xml = await capRes.text();
    const text = parseTranscriptXml(xml);
    if (!text) return { text: "", meta, hasCaptions: false };
    return { text, meta, hasCaptions: true, lang: track.languageCode };
  } catch (e) {
    return { text: "", meta: {}, hasCaptions: false, error: e.message };
  }
}

function extractMeta(html) {
  const title = (html.match(/<meta property="og:title" content="([^"]*)"/) || [])[1] || "";
  const description = (html.match(/<meta property="og:description" content="([^"]*)"/) || [])[1] || "";
  return { title: decodeEntities(title), description: decodeEntities(description) };
}

function extractCaptionTracks(html) {
  const m = html.match(/"captionTracks":(\[[\s\S]*?\]),"audioTracks"/);
  if (!m) return [];
  try {
    const raw = JSON.parse(m[1].replace(/\\u0026/g, "&"));
    return raw.filter((t) => t?.baseUrl).map((t) => ({ baseUrl: t.baseUrl, languageCode: t.languageCode, kind: t.kind }));
  } catch { return []; }
}

// 선호 언어: 한국어 > 영어 > 첫 트랙.
function pickTrack(tracks) {
  return tracks.find((t) => t.languageCode === "ko")
    || tracks.find((t) => (t.languageCode || "").startsWith("ko"))
    || tracks.find((t) => t.languageCode === "en")
    || tracks.find((t) => (t.languageCode || "").startsWith("en"))
    || tracks[0];
}

function parseTranscriptXml(xml) {
  const matches = [...xml.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)];
  return matches.map((m) => decodeEntities(m[1].replace(/<[^>]+>/g, ""))).join(" ").replace(/\s+/g, " ").trim();
}

function decodeEntities(s) {
  return (s || "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

// 메인. 반환: {제목,핵심,주요내용[],결론,액션아이템[],source,asOf,cached,ok}
export async function summarizeVideo(input, { now = new Date(), force = false, deps = {} } = {}) {
  const runJson = deps.runJson || runClaudeJson;
  const videoId = extractVideoId(input);
  if (!videoId) return { ok: false, error: "유튜브 링크에서 영상 ID를 못 찾았어" };

  const cache = readCache(CACHE);
  if (!force && cache[videoId]) return { ...cache[videoId], cached: true, ok: true };

  const getTranscript = deps.fetchTranscript || fetchTranscript;
  const { text, meta, hasCaptions } = await getTranscript(videoId, { fetchImpl: deps.fetchImpl });

  const body = hasCaptions ? text.slice(0, 8000) : `${meta.title || ""}\n${meta.description || ""}`.trim();
  if (!body) {
    return { ok: false, error: "영상 내용을 못 가져왔어(자막·설명 둘 다 없음)", source: { videoId, url: watchUrl(videoId) } };
  }

  const prompt = [
    "너는 유튜브 영상 내용을 이해하고 정리하는 비서야. 아래는 영상의 자막(또는 제목/설명) 원문이야. 한국어로 구조화 요약해 JSON만 출력해.",
    hasCaptions ? "" : "(자막이 없어서 제목/설명만으로 요약함 — 불확실한 내용은 추측하지 말고 비워)",
    "원문:", body,
    '출력 형식: {"제목":"","핵심":"","주요내용":[],"결론":"","액션아이템":[]}',
  ].filter(Boolean).join("\n");

  const r = await runJson(prompt, { timeoutMs: deps.timeoutMs });
  if (r.ok && r.data && (r.data.핵심 || r.data.결론)) {
    const entry = {
      제목: r.data.제목 || meta.title || "", 핵심: r.data.핵심 || "",
      주요내용: arr(r.data.주요내용), 결론: r.data.결론 || "", 액션아이템: arr(r.data.액션아이템),
      source: { videoId, url: watchUrl(videoId), hasCaptions },
      asOf: todayKst(now),
    };
    cache[videoId] = entry;
    writeCache(CACHE, pruneCache(cache, 200));
    return { ...entry, cached: false, ok: true };
  }
  // 폴백: 원문 앞부분만이라도.
  return {
    제목: meta.title || "", 핵심: firstSentences(body, 2), 주요내용: [], 결론: "", 액션아이템: [],
    source: { videoId, url: watchUrl(videoId), hasCaptions }, asOf: todayKst(now), ok: false,
  };
}

// 크로스스킬: 액션아이템 → 할 일. 반환: 추가한 개수.
export function pushActionItemsToTodo(res, { addTodo } = {}) {
  if (!addTodo || !res.액션아이템?.length) return 0;
  let n = 0;
  for (const item of res.액션아이템) { addTodo({ text: item, priority: "중간" }); n++; }
  return n;
}

export function formatYoutubeReply(res) {
  if (!res.ok && res.error) return `${USER_CALL}, 영상 내용을 못 가져왔어 😢 ${res.error}`;
  const L = [`${USER_CALL}, 영상 봤어! 🎬`];
  if (res.제목) L.push(res.제목);
  if (res.핵심) L.push("", `🎯 핵심: ${res.핵심}`);
  if (res.주요내용?.length) {
    L.push("", "📌 주요 내용:");
    res.주요내용.forEach((a) => L.push(`  · ${a}`));
  }
  if (res.결론) L.push(`✅ 결론: ${res.결론}`);
  if (res.source && res.source.hasCaptions === false) L.push("", "(자막이 없어서 제목/설명만 보고 정리한 거라 좀 부정확할 수 있어)");
  if (res.액션아이템?.length) {
    L.push("", "📋 액션아이템:");
    res.액션아이템.forEach((a, i) => L.push(`  ${i + 1}. ${a}`));
  }
  return L.join("\n");
}

function watchUrl(id) { return `https://www.youtube.com/watch?v=${id}`; }
function arr(x) { return Array.isArray(x) ? x.filter(Boolean) : []; }
function firstSentences(s, n) { return (s || "").split(/(?<=[.。!?])\s/).slice(0, n).join(" ").slice(0, 300); }
