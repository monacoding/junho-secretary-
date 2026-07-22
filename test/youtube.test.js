// youtube 단위 테스트 — videoId 추출 + 자막 파싱(주입) + 구조화 요약(주입) + 캐시 + todo 이관.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.JUNHO_DATA_DIR = mkdtempSync(join(tmpdir(), "youtube-"));
const Y = await import("../src/youtube.js");

test("extractVideoId: 여러 URL 형태", () => {
  assert.equal(Y.extractVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(Y.extractVideoId("https://youtu.be/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(Y.extractVideoId("https://www.youtube.com/shorts/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(Y.extractVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30s"), "dQw4w9WgXcQ");
  assert.equal(Y.extractVideoId("dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(Y.extractVideoId("그냥 아무 텍스트"), null);
});

test("looksLikeYoutube", () => {
  assert.equal(Y.looksLikeYoutube("이 영상 요약해줘 https://youtu.be/abc12345678"), true);
  assert.equal(Y.looksLikeYoutube("그냥 문서 요약해줘"), false);
});

test("fetchTranscript: 캡션 트랙 파싱(주입된 fetch)", async () => {
  const html = `<html><meta property="og:title" content="테스트 영상"><meta property="og:description" content="설명입니다">"captionTracks":[{"baseUrl":"https://caption.example/track","languageCode":"ko","kind":"asr"}],"audioTracks":[]</html>`;
  const xml = `<transcript><text start="0" dur="2">안녕하세요 </text><text start="2" dur="2">테스트입니다</text></transcript>`;
  const fetchImpl = async (url) => {
    if (String(url).includes("caption.example")) return { text: async () => xml };
    return { text: async () => html };
  };
  const r = await Y.fetchTranscript("dQw4w9WgXcQ", { fetchImpl });
  assert.equal(r.hasCaptions, true);
  assert.equal(r.text, "안녕하세요 테스트입니다");
  assert.equal(r.meta.title, "테스트 영상");
});

test("fetchTranscript: 자막 없으면 메타만", async () => {
  const html = `<html><meta property="og:title" content="자막없음"><meta property="og:description" content="설명"></html>`;
  const fetchImpl = async () => ({ text: async () => html });
  const r = await Y.fetchTranscript("dQw4w9WgXcQ", { fetchImpl });
  assert.equal(r.hasCaptions, false);
  assert.equal(r.meta.title, "자막없음");
});

test("summarizeVideo: 구조화 + 캐시 히트(claude 미호출)", async () => {
  let calls = 0;
  const runJson = async () => {
    calls++;
    return { ok: true, data: {
      제목: "테스트 영상", 핵심: "AI 트렌드 소개", 주요내용: ["포인트1", "포인트2"],
      결론: "AI가 빠르게 발전 중", 액션아이템: ["관련 논문 찾아보기"],
    } };
  };
  const fetchTranscript = async () => ({ text: "본문 내용...", meta: { title: "테스트 영상" }, hasCaptions: true });
  const url = "https://youtu.be/dQw4w9WgXcQ";

  const r1 = await Y.summarizeVideo(url, { deps: { runJson, fetchTranscript } });
  assert.equal(r1.ok, true);
  assert.equal(r1.cached, false);
  assert.equal(r1.주요내용.length, 2);

  const r2 = await Y.summarizeVideo(url, { deps: { runJson, fetchTranscript } });
  assert.equal(r2.cached, true);
  assert.equal(calls, 1);
});

test("summarizeVideo: 링크 아니면 에러", async () => {
  const r = await Y.summarizeVideo("이건 유튜브 링크가 아님", { deps: {} });
  assert.equal(r.ok, false);
});

test("summarizeVideo: 자막·설명 둘 다 없으면 에러", async () => {
  const fetchTranscript = async () => ({ text: "", meta: {}, hasCaptions: false });
  const r = await Y.summarizeVideo("https://youtu.be/aaaaaaaaaaa", { deps: { fetchTranscript, runJson: async () => ({ ok: false }) } });
  assert.equal(r.ok, false);
});

test("pushActionItemsToTodo: 스파이 addTodo 호출 수", () => {
  const added = [];
  const res = { 액션아이템: ["a", "b"] };
  const n = Y.pushActionItemsToTodo(res, { addTodo: (x) => added.push(x.text) });
  assert.equal(n, 2);
  assert.deepEqual(added, ["a", "b"]);
});

test("formatYoutubeReply: 기본 포맷", () => {
  const res = { ok: true, 제목: "영상", 핵심: "핵심요약", 주요내용: ["a"], 결론: "결론", 액션아이템: [], source: { hasCaptions: true } };
  const s = Y.formatYoutubeReply(res);
  assert.match(s, /핵심요약/);
  assert.match(s, /결론/);
});

test.after(() => rmSync(process.env.JUNHO_DATA_DIR, { recursive: true, force: true }));
