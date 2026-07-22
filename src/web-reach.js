// 일반 웹링크 이해 — URL(뉴스/블로그/GitHub/Reddit/RSS) → 본문 추출 → claude 구조화 요약.
// youtube.js 패턴 재사용: 캐시(URL 키) + claude 구조화 요약 + 폴백. 외부 의존성 0(node 내장 fetch만).
// agent-reach(외부 파이썬 CLI) 포팅 대신, 쿠키/로그인 없이 되는 플랫폼만 직접 구현: 웹/RSS/GitHub/Reddit.
import { runClaudeJson } from "./claude-agent.js";
import { readCache, writeCache, pruneCache } from "./cache.js";
import { todayKst } from "./secretary-store.js";
import { USER_CALL } from "./config.js";

const CACHE = "web-reach-cache.json";

// 메시지에서 첫 http(s) URL 추출(끝에 붙은 문장부호 정리).
export function extractUrl(text) {
  const m = (text || "").match(/https?:\/\/[^\s"'<>]+/);
  if (!m) return null;
  return m[0].replace(/[)\].,!?]+$/, "");
}

export function looksLikeWebLink(text) {
  return !!extractUrl(text);
}

// URL → 처리 방식 분류.
export function classifyUrl(url) {
  if (/github\.com\/[^/]+\/[^/]+/i.test(url)) return "github";
  if (/reddit\.com\/r\//i.test(url)) return "reddit";
  if (/\.(?:rss|xml)(?:[?#]|$)/i.test(url) || /\/feed\/?(?:[?#]|$)/i.test(url)) return "rss";
  return "web";
}

// ── 일반 웹페이지: HTML → 제목/설명/본문 텍스트 ─────────────────
export async function fetchWebPage(url, { fetchImpl = fetch } = {}) {
  const res = await fetchImpl(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; junho-secretary/1.0)", "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8" },
  });
  const html = await res.text();
  const title = decodeEntities(matchMeta(html, "og:title") || matchTitleTag(html) || "");
  const description = decodeEntities(matchMeta(html, "og:description") || matchMeta(html, "description") || "");
  const text = stripHtml(html).slice(0, 8000);
  return { title, description, text };
}

function matchMeta(html, prop) {
  // content 값은 여는 따옴표와 같은 따옴표까지 읽는다. [^"']* 로 잡으면 값 안의 작은따옴표에서 잘린다
  // (실측: theguru 기사 제목 "…한화오션, '1조8000억 규모'…" 이 "…한화오션, " 로 끊겼다).
  const re1 = new RegExp(`<meta[^>]+property=["']${prop}["'][^>]+content=(["'])((?:(?!\\1).)*)\\1`, "i");
  const re2 = new RegExp(`<meta[^>]+name=["']${prop}["'][^>]+content=(["'])((?:(?!\\1).)*)\\1`, "i");
  return (html.match(re1) || html.match(re2) || [])[2] || "";
}
function matchTitleTag(html) {
  return (html.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1] || "";
}
function stripHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// ── GitHub: 저장소 또는 issue/PR ────────────────────────────────
export async function fetchGithubInfo(url, { fetchImpl = fetch } = {}) {
  const m = url.match(/github\.com\/([^/]+)\/([^/?#]+)(?:\/(issues|pull)\/(\d+))?/i);
  if (!m) return null;
  const [, owner, repoRaw, kind, num] = m;
  const repo = repoRaw.replace(/\.git$/, "");
  const headers = { "User-Agent": "junho-secretary", Accept: "application/vnd.github+json" };
  if (kind && num) {
    const res = await fetchImpl(`https://api.github.com/repos/${owner}/${repo}/issues/${num}`, { headers });
    const data = await res.json();
    if (!data || data.message === "Not Found") return null;
    return {
      type: kind === "pull" ? "pr" : "issue", title: data.title || "", body: data.body || "",
      state: data.state, author: data.user?.login, comments: data.comments, url,
    };
  }
  const res = await fetchImpl(`https://api.github.com/repos/${owner}/${repo}`, { headers });
  const data = await res.json();
  if (!data || data.message === "Not Found") return null;
  return {
    type: "repo", title: data.full_name || `${owner}/${repo}`, body: data.description || "",
    stars: data.stargazers_count, language: data.language, url,
  };
}

// ── Reddit: 글타래(post+댓글) 또는 서브레딧 목록 ────────────────
export async function fetchRedditInfo(url, { fetchImpl = fetch } = {}) {
  const clean = url.replace(/^https?:\/\/(?:old\.|www\.|new\.)?reddit\.com/i, "https://www.reddit.com").split("?")[0].replace(/\/+$/, "");
  const res = await fetchImpl(`${clean}.json`, { headers: { "User-Agent": "junho-secretary/1.0 (personal assistant bot)" } });
  const ct = res.headers?.get?.("content-type") || "";
  if (res.ok === false || (ct && !ct.includes("json"))) throw new Error("레딧이 지금 접근을 막았어(로그인 없인 종종 차단됨)");
  const data = await res.json();
  if (Array.isArray(data)) {
    const post = data[0]?.data?.children?.[0]?.data;
    if (!post) return null;
    const comments = (data[1]?.data?.children || [])
      .filter((c) => c.kind === "t1").slice(0, 8).map((c) => c.data.body).filter(Boolean);
    return { type: "post", title: post.title || "", selftext: post.selftext || "", author: post.author, subreddit: post.subreddit_name_prefixed, score: post.score, comments, url };
  }
  const posts = (data?.data?.children || []).slice(0, 10)
    .map((c) => ({ title: c.data.title, score: c.data.score, url: `https://www.reddit.com${c.data.permalink}` }));
  if (!posts.length) return null;
  return { type: "listing", posts, url };
}

// ── RSS/Atom: 최신 글 목록 ───────────────────────────────────────
export function parseRssItems(xml) {
  const isAtom = /<feed[\s>]/i.test(xml);
  const blockRe = isAtom ? /<entry>([\s\S]*?)<\/entry>/g : /<item>([\s\S]*?)<\/item>/g;
  return [...xml.matchAll(blockRe)].map((m) => {
    const b = m[1];
    // RSS 의 <link> 도 CDATA 로 감싸 오는 매체가 있다 — 안 벗기면 URL 에 마커가 그대로 붙는다.
    const link = isAtom ? ((b.match(/<link[^>]*href=["']([^"']+)["']/) || [])[1] || "") : decodeEntities(stripCdata(tagText(b, "link")));
    return {
      title: decodeEntities(stripCdata(tagText(b, "title"))),
      link,
      pubDate: tagText(b, isAtom ? "updated" : "pubDate"),
      description: decodeEntities(stripHtml(stripCdata(tagText(b, isAtom ? "summary" : "description")))).slice(0, 200),
    };
  });
}
function tagText(block, name) {
  const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, "i"));
  return m ? m[1].trim() : "";
}
function stripCdata(s) {
  return (s || "").replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, "$1");
}

function decodeEntities(s) {
  return (s || "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

// 메인. 반환: rss/reddit-listing → {kind,items/posts,...}, 그 외 → {제목,핵심,주요내용[],결론,액션아이템[],...}
export async function summarizeLink(input, { now = new Date(), force = false, deps = {} } = {}) {
  const runJson = deps.runJson || runClaudeJson;
  const fetchImpl = deps.fetchImpl;
  const url = extractUrl(input);
  if (!url) return { ok: false, error: "링크를 못 찾았어" };
  const kind = classifyUrl(url);

  const cache = readCache(CACHE);
  if (!force && cache[url]) return { ...cache[url], cached: true, ok: true };

  try {
    if (kind === "rss") {
      const res = await (fetchImpl || fetch)(url);
      const items = parseRssItems(await res.text()).slice(0, 10);
      if (!items.length) return { ok: false, error: "피드에서 글을 못 찾았어", source: { url, kind } };
      const entry = { kind: "rss", items, source: { url, kind }, asOf: todayKst(now) };
      cache[url] = entry;
      writeCache(CACHE, pruneCache(cache, 200));
      return { ...entry, cached: false, ok: true };
    }

    if (kind === "reddit") {
      const info = await fetchRedditInfo(url, { fetchImpl });
      if (!info) return { ok: false, error: "레딧 글을 못 읽었어", source: { url, kind } };
      if (info.type === "listing") {
        const entry = { kind: "reddit-listing", posts: info.posts, source: { url, kind }, asOf: todayKst(now) };
        cache[url] = entry;
        writeCache(CACHE, pruneCache(cache, 200));
        return { ...entry, cached: false, ok: true };
      }
      const body = `${info.title}\n${info.selftext}\n\n댓글:\n${(info.comments || []).join("\n")}`.trim().slice(0, 6000);
      return await summarizeBody({ body, fallbackTitle: info.title, url, kind, now, runJson, cache });
    }

    if (kind === "github") {
      const info = await fetchGithubInfo(url, { fetchImpl });
      if (!info) return { ok: false, error: "GitHub 링크를 못 읽었어", source: { url, kind } };
      const body = `[${info.type}] ${info.title}\n${info.body}`.trim().slice(0, 6000);
      return await summarizeBody({ body, fallbackTitle: info.title, url, kind, now, runJson, cache });
    }

    const page = await fetchWebPage(url, { fetchImpl });
    const body = `${page.title}\n${page.description}\n\n${page.text}`.trim().slice(0, 6000);
    if (!body) return { ok: false, error: "페이지 내용을 못 가져왔어", source: { url, kind } };
    return await summarizeBody({ body, fallbackTitle: page.title, url, kind, now, runJson, cache });
  } catch (e) {
    return { ok: false, error: `링크를 못 가져왔어(${e.message})`, source: { url, kind } };
  }
}

async function summarizeBody({ body, fallbackTitle, url, kind, now, runJson, cache }) {
  const prompt = [
    "너는 웹 링크 내용을 이해하고 정리하는 비서야. 아래는 페이지/게시물 원문이야. 한국어로 구조화 요약해 JSON만 출력해.",
    "원문:", body,
    '출력 형식: {"제목":"","핵심":"","주요내용":[],"결론":"","액션아이템":[]}',
  ].join("\n");
  const r = await runJson(prompt);
  if (r.ok && r.data && (r.data.핵심 || r.data.결론)) {
    const entry = {
      제목: r.data.제목 || fallbackTitle || "", 핵심: r.data.핵심 || "",
      주요내용: arr(r.data.주요내용), 결론: r.data.결론 || "", 액션아이템: arr(r.data.액션아이템),
      source: { url, kind }, asOf: todayKst(now),
    };
    cache[url] = entry;
    writeCache(CACHE, pruneCache(cache, 200));
    return { ...entry, cached: false, ok: true };
  }
  return {
    제목: fallbackTitle || "", 핵심: firstSentences(body, 2), 주요내용: [], 결론: "", 액션아이템: [],
    source: { url, kind }, asOf: todayKst(now), ok: false,
  };
}

// 크로스스킬: 액션아이템 → 할 일.
export function pushActionItemsToTodo(res, { addTodo } = {}) {
  if (!addTodo || !res.액션아이템?.length) return 0;
  let n = 0;
  for (const item of res.액션아이템) { addTodo({ text: item, priority: "중간" }); n++; }
  return n;
}

export function formatWebReachReply(res) {
  if (!res.ok && res.error) return `${USER_CALL}, 링크 내용을 못 가져왔어 😢 ${res.error}`;
  if (res.kind === "rss") {
    const L = [`${USER_CALL}, 그 피드 최신 글이야! 📰`];
    res.items.forEach((it, i) => L.push(`${i + 1}. ${it.title}${it.link ? ` — ${it.link}` : ""}`));
    return L.join("\n");
  }
  if (res.kind === "reddit-listing") {
    const L = [`${USER_CALL}, 그 서브레딧 인기글이야! 👽`];
    res.posts.forEach((p, i) => L.push(`${i + 1}. ${p.title} (👍${p.score})`));
    return L.join("\n");
  }
  const L = [`${USER_CALL}, 그 링크 봤어! 🔗`];
  if (res.제목) L.push(res.제목);
  if (res.핵심) L.push("", `🎯 핵심: ${res.핵심}`);
  if (res.주요내용?.length) {
    L.push("", "📌 주요 내용:");
    res.주요내용.forEach((a) => L.push(`  · ${a}`));
  }
  if (res.결론) L.push(`✅ 결론: ${res.결론}`);
  if (res.액션아이템?.length) {
    L.push("", "📋 액션아이템:");
    res.액션아이템.forEach((a, i) => L.push(`  ${i + 1}. ${a}`));
  }
  return L.join("\n");
}

function arr(x) { return Array.isArray(x) ? x.filter(Boolean) : []; }
function firstSentences(s, n) { return (s || "").split(/(?<=[.。!?])\s/).slice(0, n).join(" ").slice(0, 300); }
