// web-reach 단위 테스트 — URL 추출/분류 + 웹/GitHub/Reddit/RSS 파싱(주입) + 구조화 요약(주입) + 캐시.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.JUNHO_DATA_DIR = mkdtempSync(join(tmpdir(), "web-reach-"));
const W = await import("../src/web-reach.js");

test("extractUrl / looksLikeWebLink", () => {
  assert.equal(W.extractUrl("이거 봐줘 https://example.com/post."), "https://example.com/post");
  assert.equal(W.extractUrl("링크 없음"), null);
  assert.equal(W.looksLikeWebLink("https://example.com"), true);
  assert.equal(W.looksLikeWebLink("그냥 텍스트"), false);
});

test("classifyUrl: 도메인별 분류", () => {
  assert.equal(W.classifyUrl("https://github.com/foo/bar"), "github");
  assert.equal(W.classifyUrl("https://github.com/foo/bar/issues/1"), "github");
  assert.equal(W.classifyUrl("https://www.reddit.com/r/programming/"), "reddit");
  assert.equal(W.classifyUrl("https://blog.example.com/feed.xml"), "rss");
  assert.equal(W.classifyUrl("https://news.example.com/article/1"), "web");
});

test("fetchWebPage: og 태그 + 본문 텍스트(주입된 fetch)", async () => {
  const html = `<html><head><meta property="og:title" content="테스트 기사"><meta property="og:description" content="설명"></head><body><script>x</script><p>본문 내용입니다</p></body></html>`;
  const fetchImpl = async () => ({ text: async () => html });
  const r = await W.fetchWebPage("https://example.com", { fetchImpl });
  assert.equal(r.title, "테스트 기사");
  assert.match(r.text, /본문 내용입니다/);
  assert.doesNotMatch(r.text, /x/);
});

test("fetchGithubInfo: 저장소", async () => {
  const fetchImpl = async () => ({ json: async () => ({ full_name: "foo/bar", description: "설명", stargazers_count: 10, language: "JS" }) });
  const r = await W.fetchGithubInfo("https://github.com/foo/bar", { fetchImpl });
  assert.equal(r.type, "repo");
  assert.equal(r.title, "foo/bar");
});

test("fetchGithubInfo: issue", async () => {
  const fetchImpl = async () => ({ json: async () => ({ title: "버그 있음", body: "재현 방법...", state: "open", user: { login: "me" }, comments: 3 }) });
  const r = await W.fetchGithubInfo("https://github.com/foo/bar/issues/5", { fetchImpl });
  assert.equal(r.type, "issue");
  assert.equal(r.title, "버그 있음");
});

test("fetchRedditInfo: 글타래(post+댓글)", async () => {
  const data = [
    { data: { children: [{ data: { title: "제목", selftext: "본문", author: "me", subreddit_name_prefixed: "r/test", score: 5 } }] } },
    { data: { children: [{ kind: "t1", data: { body: "댓글1" } }] } },
  ];
  const fetchImpl = async () => ({ json: async () => data });
  const r = await W.fetchRedditInfo("https://www.reddit.com/r/test/comments/abc/title/", { fetchImpl });
  assert.equal(r.type, "post");
  assert.equal(r.title, "제목");
  assert.deepEqual(r.comments, ["댓글1"]);
});

test("fetchRedditInfo: 서브레딧 목록", async () => {
  const data = { data: { children: [{ data: { title: "글1", score: 1, permalink: "/r/test/1" } }] } };
  const fetchImpl = async () => ({ json: async () => data });
  const r = await W.fetchRedditInfo("https://www.reddit.com/r/test/", { fetchImpl });
  assert.equal(r.type, "listing");
  assert.equal(r.posts.length, 1);
});

test("parseRssItems: RSS 2.0", () => {
  const xml = `<rss><channel><item><title>글1</title><link>https://a.com/1</link><pubDate>Mon</pubDate><description>내용1</description></item></channel></rss>`;
  const items = W.parseRssItems(xml);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, "글1");
  assert.equal(items[0].link, "https://a.com/1");
});

test("summarizeLink: rss는 claude 안 부르고 목록만", async () => {
  const xml = `<rss><channel><item><title>글1</title><link>https://a.com/1</link></item></channel></rss>`;
  let calls = 0;
  const runJson = async () => { calls++; return { ok: true, data: {} }; };
  const fetchImpl = async () => ({ text: async () => xml });
  const r = await W.summarizeLink("https://blog.example.com/feed.xml", { deps: { runJson, fetchImpl } });
  assert.equal(r.ok, true);
  assert.equal(r.kind, "rss");
  assert.equal(r.items.length, 1);
  assert.equal(calls, 0);
});

test("summarizeLink: 일반 웹페이지 구조화 + 캐시 히트(claude 미호출)", async () => {
  let calls = 0;
  const runJson = async () => {
    calls++;
    return { ok: true, data: { 제목: "테스트 기사", 핵심: "핵심 요약", 주요내용: ["a", "b"], 결론: "결론", 액션아이템: ["할 일1"] } };
  };
  const html = `<html><meta property="og:title" content="테스트 기사"><body>본문</body></html>`;
  const fetchImpl = async () => ({ text: async () => html });
  const url = "https://news.example.com/article/1";

  const r1 = await W.summarizeLink(url, { deps: { runJson, fetchImpl } });
  assert.equal(r1.ok, true);
  assert.equal(r1.cached, false);
  assert.equal(r1.주요내용.length, 2);

  const r2 = await W.summarizeLink(url, { deps: { runJson, fetchImpl } });
  assert.equal(r2.cached, true);
  assert.equal(calls, 1);
});

test("summarizeLink: 링크 아니면 에러", async () => {
  const r = await W.summarizeLink("링크가 아닌 텍스트", { deps: {} });
  assert.equal(r.ok, false);
});

test("pushActionItemsToTodo: 스파이 addTodo 호출 수", () => {
  const added = [];
  const res = { 액션아이템: ["a", "b"] };
  const n = W.pushActionItemsToTodo(res, { addTodo: (x) => added.push(x.text) });
  assert.equal(n, 2);
  assert.deepEqual(added, ["a", "b"]);
});

test("formatWebReachReply: rss/일반 포맷", () => {
  const rss = { ok: true, kind: "rss", items: [{ title: "글1", link: "https://a.com/1" }] };
  assert.match(W.formatWebReachReply(rss), /글1/);
  const web = { ok: true, 제목: "기사", 핵심: "핵심요약", 주요내용: ["a"], 결론: "결론", 액션아이템: [] };
  const s = W.formatWebReachReply(web);
  assert.match(s, /핵심요약/);
  assert.match(s, /결론/);
});

test.after(() => rmSync(process.env.JUNHO_DATA_DIR, { recursive: true, force: true }));
