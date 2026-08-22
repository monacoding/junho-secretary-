// LLM CLI 어댑터 단위 테스트 — spawn 없이 인자 조립·에러 시그니처만 검증.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildLlmArgs, isTransientFailure, resolveModel, LLM_PROVIDER, WORKER_MODEL } from "../src/claude-agent.js";

test("buildLlmArgs: grok 은 prompt-file + bypassPermissions", () => {
  const args = buildLlmArgs({
    promptFile: "/tmp/p.txt",
    model: "grok-4.6",
    sessionId: "11111111-1111-1111-1111-111111111111",
    appendSystemPrompt: "너는 한준호",
    provider: "grok",
  });
  assert.deepEqual(args.slice(0, 4), ["--prompt-file", "/tmp/p.txt", "--permission-mode", "bypassPermissions"]);
  assert.ok(args.includes("--model"));
  assert.equal(args[args.indexOf("--model") + 1], "grok-4.6");
  assert.ok(args.includes("--session-id"));
  assert.ok(args.includes("--append-system-prompt"));
  assert.ok(!args.includes("-p"));
  assert.ok(!args.includes("--resume"));
});

test("buildLlmArgs: grok resume 는 --resume 이고 --session-id 는 안 붙는다", () => {
  const args = buildLlmArgs({
    promptFile: "/tmp/p.txt",
    resume: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    provider: "grok",
  });
  assert.ok(args.includes("--resume"));
  assert.ok(!args.includes("--session-id"));
});

test("buildLlmArgs: claude 는 -p + dangerously-skip (stdin 경로)", () => {
  const args = buildLlmArgs({
    model: "claude-sonnet-5",
    sessionId: "11111111-1111-1111-1111-111111111111",
    provider: "claude",
  });
  assert.equal(args[0], "-p");
  assert.ok(args.includes("--dangerously-skip-permissions"));
  assert.ok(!args.includes("--prompt-file"));
});

test("resolveModel: grok 에선 claude-* 를 워커 모델로 치환", () => {
  if (LLM_PROVIDER === "grok") {
    assert.equal(resolveModel("claude-sonnet-5"), WORKER_MODEL);
    assert.equal(resolveModel("claude-fable-5"), WORKER_MODEL);
  } else {
    assert.equal(resolveModel("claude-sonnet-5"), "claude-sonnet-5");
  }
  assert.equal(resolveModel("grok-4.6"), "grok-4.6");
});

test("isTransientFailure: 그록 429/과부하 포함", () => {
  assert.equal(isTransientFailure({ ok: false, error: "시간 초과" }), true);
  assert.equal(isTransientFailure({ ok: false, error: "rate limit exceeded" }), true);
  assert.equal(isTransientFailure({ ok: false, error: "resource_exhausted" }), true);
  assert.equal(isTransientFailure({ ok: false, error: "boom" }), false);
});
