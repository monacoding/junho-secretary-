// 웹훅 수신기 테스트 — 본문 파싱·훅 라우팅·notify/claude 액션을 가짜 deps 로 검증.
import test from "node:test";
import assert from "node:assert/strict";
import { handleHook, parseBody } from "../src/webhook.js";

test("parseBody: JSON / 폼 / 원문", () => {
  assert.deepEqual(parseBody('{"a":1}', "application/json"), { a: 1 });
  assert.deepEqual(parseBody("a=1&b=x", "application/x-www-form-urlencoded"), { a: "1", b: "x" });
  assert.deepEqual(parseBody("그냥 텍스트", "text/plain"), { raw: "그냥 텍스트" });
  assert.deepEqual(parseBody("", ""), {});
});

test("notify 액션: 텔레그램 푸시 호출", async () => {
  const sent = [];
  const r = await handleHook("note", { msg: "hello" }, {
    hooks: { note: { action: "notify" } },
    deps: { notify: async (t) => { sent.push(t); return true; } },
  });
  assert.ok(r.ok);
  assert.ok(sent[0].includes("[note]"));
  assert.ok(sent[0].includes("hello"));
});

test("claude 액션: 페이로드가 프롬프트에 들어가고 응답이 형에게 감", async () => {
  const sent = []; let gotPrompt = "";
  const r = await handleHook("junho", { message: "내일 회의 준비" }, {
    hooks: { junho: { action: "claude", prompt: "" } },
    deps: {
      runText: async (p) => { gotPrompt = p; return { ok: true, out: "형, 처리했어" }; },
      notify: async (t) => { sent.push(t); return true; },
    },
  });
  assert.ok(r.ok);
  assert.ok(gotPrompt.includes("내일 회의 준비"));
  assert.ok(sent[0].includes("처리했어"));
});

test("미등록 훅은 404", async () => {
  const r = await handleHook("없는훅", {}, { hooks: {}, deps: { notify: async () => true } });
  assert.equal(r.status, 404);
});
