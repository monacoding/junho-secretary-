// 일시 실패 백오프 재시도(callWithRetry) 단위 테스트 — 에이전트·지휘자 연쇄 실패 방지 검증.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const TMP = mkdtempSync(join(tmpdir(), "retry-"));
process.env.SECRETARY_DIR = TMP;

const C = await import("../src/claude-agent.js");
const A = await import("../src/agents.js");
const K = await import("../src/conductor.js");

const NOW = new Date("2026-07-16T09:00:00+09:00");

test("isTransientFailure: 타임아웃·과부하는 true, 일반 실패는 false", () => {
  assert.equal(C.isTransientFailure({ ok: false, error: "시간 초과" }), true);
  assert.equal(C.isTransientFailure({ ok: true, out: "API Error: 529 Overloaded" }), true);
  assert.equal(C.isTransientFailure({ ok: false, error: "boom" }), false);
  assert.equal(C.isTransientFailure({ ok: true, out: "정상 답변" }), false);
  assert.equal(C.isTransientFailure(null), false);
});

test("callWithRetry: 일시 실패면 재시도해 성공을 건진다", async () => {
  let calls = 0;
  const fn = async () => (++calls < 2 ? { ok: false, error: "시간 초과" } : { ok: true, out: "성공" });
  const r = await C.callWithRetry(fn, { backoffsMs: [0, 0] });
  assert.equal(r.ok, true);
  assert.equal(calls, 2);
});

test("callWithRetry: 일반 실패는 재시도하지 않는다", async () => {
  let calls = 0;
  const fn = async () => { calls++; return { ok: false, error: "boom" }; };
  const r = await C.callWithRetry(fn, { backoffsMs: [0, 0] });
  assert.equal(r.ok, false);
  assert.equal(calls, 1);
});

test("callWithRetry: 백오프 소진까지 실패하면 마지막 결과 반환", async () => {
  let calls = 0;
  const fn = async () => { calls++; return { ok: false, error: "시간 초과" }; };
  const r = await C.callWithRetry(fn, { backoffsMs: [0, 0] });
  assert.equal(r.ok, false);
  assert.equal(calls, 3); // 최초 1 + 재시도 2
});

test("runAgent: 타임아웃 후 재시도로 성공", async () => {
  A.saveAgent({ slug: "flaky", name: "플레이키", expertise: "테스트", persona: "너는 테스트 요원." }, NOW);
  let calls = 0;
  const runText = async () => (++calls < 2 ? { ok: false, error: "시간 초과" } : { ok: true, out: "결과" });
  const r = await A.runAgent("flaky", "일해라", { deps: { runText, retryBackoffsMs: [0] }, now: NOW, log: false });
  assert.equal(r.ok, true);
  assert.equal(calls, 2);
});

test("planTasks: JSON 파싱 실패도 재시도한다", async () => {
  let calls = 0;
  const runJson = async () => (++calls < 2
    ? { ok: false, error: "JSON 파싱 실패" }
    : { ok: true, data: [{ id: "t1", role: "researcher", task: "조사", deps: [] }] });
  const r = await K.planTasks("조사해줘", { deps: { runJson, retryBackoffsMs: [0] }, roster: [] });
  assert.equal(r.ok, true);
  assert.equal(calls, 2);
});
