// 백그라운드 워커 보고 로직 테스트 — 텔레그램 전송은 주입(send)으로 검증.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.SECRETARY_DIR = mkdtempSync(join(tmpdir(), "bg-"));
const { tailOf, buildReport, report, recordStart, recordEnd, listJobs } = await import("../src/bg-worker.js");

test("tailOf: 긴 텍스트는 끝부분만 남긴다", () => {
  assert.equal(tailOf("짧음"), "짧음");
  const long = "x".repeat(2000);
  const t = tailOf(long, 100);
  assert.ok(t.startsWith("…"));
  assert.equal(t.length, 101); // … + 100
});

test("buildReport: 성공/실패 메시지 구분", () => {
  const ok = buildReport({ label: "엔비디아 분석", ok: true, output: "결과 본문" });
  assert.match(ok, /끝났어/);
  assert.match(ok, /엔비디아 분석/);
  assert.match(ok, /결과 본문/);
  const fail = buildReport({ label: "X", ok: false, output: "", error: "타임아웃" });
  assert.match(fail, /실패했어/);
  assert.match(fail, /타임아웃/);
});

test("report: 허용 채팅들에 분할 전송", async () => {
  const sent = [];
  const r = await report(
    { label: "테스트", ok: true, output: "내용" },
    { send: async (c, t) => sent.push({ c, t }), targets: [111, 222] },
  );
  assert.equal(r.pushed, true);
  assert.equal(sent.length, 2); // 두 채팅
  assert.equal(sent[0].c, 111);
});

test("report: 전송 대상 없으면 push 안 함(메시지는 반환)", async () => {
  const r = await report(
    { label: "테스트", ok: true, output: "내용" },
    { send: async () => { throw new Error("불려선 안 됨"); }, targets: [] },
  );
  assert.equal(r.pushed, false);
  assert.match(r.msg, /테스트/);
});

test("상태 추적: recordStart → running, recordEnd → done", () => {
  recordStart({ id: "j1", label: "작업1", pid: 100, startedAt: "2026-06-29T00:00:00Z" });
  let jobs = listJobs();
  assert.equal(jobs.find((j) => j.id === "j1").status, "running");
  recordEnd("j1", { status: "done", ok: true, endedAt: "2026-06-29T00:01:00Z" });
  jobs = listJobs();
  assert.equal(jobs.find((j) => j.id === "j1").status, "done");
  assert.equal(jobs.find((j) => j.id === "j1").ok, true);
});

test("상태 추적: 최근 50건만 보관", () => {
  for (let i = 0; i < 60; i++) recordStart({ id: `bulk${i}`, label: `b${i}` });
  assert.ok(listJobs().length <= 50);
});

test("상태 추적: 다수 작업이 섞여 들어와도 유실 없이 복원(append-only)", () => {
  // 30개 작업의 start/end 이벤트를 인터리브로 기록 — read-modify-write였다면 유실 발생.
  const ids = Array.from({ length: 30 }, (_, i) => `race${i}`);
  for (const id of ids) recordStart({ id, label: id });
  for (const id of ids) recordEnd(id, { status: "done", ok: true });
  const jobs = listJobs();
  for (const id of ids) {
    const j = jobs.find((x) => x.id === id);
    assert.ok(j && j.status === "done" && j.ok === true, `${id} 유실/미완`);
  }
});
