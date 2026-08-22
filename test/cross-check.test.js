// 교차검증 엔진 단위 테스트 — claude/CLI 주입(deps)으로 spawn 없이 검증.
import { test } from "node:test";
import assert from "node:assert/strict";
import { claudeCrossCheck, cliCrossCheck, makeCrossCheck } from "../src/cross-check.js";

test("claudeCrossCheck: 독립 모델로 검증하고 verdict 정규화", async () => {
  let capturedModel = null;
  const runJson = async (prompt, opts) => {
    assert.match(prompt, /교차검증자/);
    capturedModel = opts?.model;
    return { ok: true, data: { pass: false, issues: ["출처 불명", ""] } };
  };
  const cc = claudeCrossCheck({ deps: { runJson } });
  const v = await cc("목표", "합성본");
  assert.ok(capturedModel); // 생성과 다른 모델 지정됨
  assert.equal(v.pass, false);
  assert.deepEqual(v.issues, ["출처 불명"]); // 빈 문자열 걸러짐
  assert.match(v.via, /claude:/);
});

test("claudeCrossCheck: 검증 호출 실패는 무해하게 통과(skipped)", async () => {
  const cc = claudeCrossCheck({ deps: { runJson: async () => ({ ok: false, error: "boom" }) } });
  const v = await cc("목표", "합성본");
  assert.equal(v.pass, true);
  assert.equal(v.skipped, true);
});

test("cliCrossCheck: CLI 실패(한도초과 등)는 무해하게 통과", async () => {
  const cc = cliCrossCheck("codex", { deps: { runCli: async () => ({ ok: false, error: "usage limit" }) } });
  const v = await cc("목표", "합성본");
  assert.equal(v.pass, true);
  assert.equal(v.skipped, true);
});

test("cliCrossCheck: CLI 출력에 섞인 로그에서 JSON 만 추출해 verdict 구성", async () => {
  const runCli = async (bin, args) => {
    assert.equal(bin, "codex");
    assert.equal(args[0], "exec");
    return { ok: true, out: 'Codex v0.1\n로그로그\n{"pass":false,"issues":["논리 비약"]}\n끝' };
  };
  const cc = cliCrossCheck("codex", { deps: { runCli } });
  const v = await cc("목표", "합성본");
  assert.equal(v.pass, false);
  assert.deepEqual(v.issues, ["논리 비약"]);
});

test("cliCrossCheck: gemini 는 --skip-trust -p 로 호출", async () => {
  let captured = null;
  const runCli = async (bin, args) => { captured = { bin, args }; return { ok: true, out: '{"pass":true,"issues":[]}' }; };
  const cc = cliCrossCheck("gemini", { deps: { runCli } });
  const v = await cc("목표", "합성본");
  assert.equal(captured.bin, "gemini");
  assert.ok(captured.args.includes("--skip-trust"));
  assert.ok(captured.args.includes("-p"));
  assert.equal(v.pass, true);
});

test("makeCrossCheck: off/미설정/false 는 null, claude/codex 는 함수", () => {
  assert.equal(makeCrossCheck("off"), null);
  assert.equal(makeCrossCheck(""), null);
  assert.equal(makeCrossCheck(undefined), null);
  assert.equal(makeCrossCheck("false"), null);
  assert.equal(typeof makeCrossCheck("claude", { deps: {} }), "function");
  assert.equal(typeof makeCrossCheck("codex", { deps: {} }), "function");
});
