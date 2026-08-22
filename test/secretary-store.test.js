// secretary-store 단위 테스트 (의존성 0, node --test).
// 파서/포매터는 순수 검증, list/add/complete 류는 임시 SECRETARY_DIR 격리로 검증.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// 임시 데이터 폴더로 격리 (모듈 import 전에 지정)
const TMP = mkdtempSync(join(tmpdir(), "sec-store-"));
process.env.SECRETARY_DIR = TMP;

const S = await import("../src/secretary-store.js");

test("KST 변환 왕복", () => {
  assert.equal(S.epochToKst(S.kstToEpoch("2026-06-25 09:00")), "2026-06-25 09:00");
  // 2026-06-25 00:00 KST == 2026-06-24 15:00 UTC
  assert.equal(S.kstToEpoch("2026-06-25 00:00"), Date.parse("2026-06-24T15:00:00Z"));
});

test("parseScheduleLine: 장소 있음/없음", () => {
  assert.deepEqual(S.parseScheduleLine("- 2026-06-25 14:00  치과 예약  @강남"),
    { date: "2026-06-25", time: "14:00", title: "치과 예약", place: "강남", raw: "- 2026-06-25 14:00  치과 예약  @강남" });
  const noPlace = S.parseScheduleLine("- 2026-06-26 19:00  형 모임");
  assert.equal(noPlace.title, "형 모임");
  assert.equal(noPlace.place, null);
});

test("parseTodoLine: 메타 파싱 + 완료 표시", () => {
  const a = S.parseTodoLine("- [ ] 우유 사기  ·추가 2026-06-25  ·마감 2026-06-27  ·우선 높음");
  assert.equal(a.done, false);
  assert.equal(a.text, "우유 사기");
  assert.equal(a.due, "2026-06-27");
  assert.equal(a.priority, "높음");
  assert.equal(S.parseTodoLine("- [x] 끝난거").done, true);
});

test("parseReminderLine: 반복 분리", () => {
  const r = S.parseReminderLine("- [ ] 2026-06-25 18:00  형한테 전화  ·반복 매일");
  assert.equal(r.datetime, "2026-06-25 18:00");
  assert.equal(r.text, "형한테 전화");
  assert.equal(r.repeat, "매일");
});

test("format 왕복 동일성", () => {
  const line = "- [ ] 2026-06-25 18:00  전화  ·반복 매주";
  assert.equal(S.formatReminderLine(S.parseReminderLine(line)), line);
});

test("todo: add → list 정렬(마감 임박 우선) → complete", () => {
  S.addTodo({ text: "늦은마감", due: "2026-07-10" });
  S.addTodo({ text: "급한거", due: "2026-06-26", priority: "높음" });
  S.addTodo({ text: "마감없음" });
  const list = S.listTodos();
  assert.deepEqual(list.map((t) => t.text), ["급한거", "늦은마감", "마감없음"]);
  const done = S.completeTodo("급한거");
  assert.equal(done.text, "급한거");
  assert.ok(!S.listTodos().some((t) => t.text === "급한거")); // 미완료 목록서 사라짐
  assert.ok(S.listTodos({ includeDone: true }).some((t) => t.text === "급한거" && t.done));
});

test("schedule: 추가/정렬/충돌", () => {
  S.addSchedule({ date: "2026-06-26", time: "19:00", title: "모임" });
  S.addSchedule({ date: "2026-06-25", time: "14:00", title: "치과", place: "강남" });
  assert.deepEqual(S.listSchedule().map((s) => s.title), ["치과", "모임"]);
  assert.equal(S.findScheduleConflicts({ date: "2026-06-25", time: "14:00" }).length, 1);
  assert.equal(S.findScheduleConflicts({ date: "2026-06-25", time: "15:00" }).length, 0);
});

test("reminder: dueReminders 경계 + markReminderFired(1회성/반복)", () => {
  S.addReminder({ datetime: "2026-06-25 09:00", text: "약 먹기" });
  S.addReminder({ datetime: "2026-06-25 18:00", text: "전화", repeat: "매일" });
  // 09:30 시점 → 09:00 약만 due
  const at0930 = new Date(S.kstToEpoch("2026-06-25 09:30"));
  let due = S.dueReminders(at0930);
  assert.deepEqual(due.map((r) => r.text), ["약 먹기"]);
  // 1회성 발화 → 완료
  S.markReminderFired(due[0], at0930);
  assert.ok(!S.dueReminders(at0930).some((r) => r.text === "약 먹기"));
  // 반복 발화 → 다음날로 전진(미완료 유지)
  const at1830 = new Date(S.kstToEpoch("2026-06-25 18:30"));
  due = S.dueReminders(at1830);
  assert.deepEqual(due.map((r) => r.text), ["전화"]);
  S.markReminderFired(due[0], at1830);
  const after = S.listReminders().find((r) => r.text === "전화");
  assert.equal(after.datetime, "2026-06-26 18:00"); // +1일
  assert.equal(after.done, false);
});

test("findFreeSlots: 일정 사이 빈 시간", () => {
  S.addSchedule({ date: "2026-08-01", time: "10:00", title: "A" });
  S.addSchedule({ date: "2026-08-01", time: "13:00", title: "B" });
  const slots = S.findFreeSlots({ date: "2026-08-01" }); // 09~22, 각 60분 점유 가정
  assert.ok(slots.some((s) => s.start === "11:00" && s.end === "13:00"));
  assert.ok(slots.some((s) => s.start === "14:00" && s.end === "22:00"));
  assert.ok(slots.some((s) => s.start === "09:00" && s.end === "10:00"));
});

test("매월 반복: markReminderFired 가 다음달로(말일 클램프)", () => {
  S.addReminder({ datetime: "2026-01-31 09:00", text: "월말보고", repeat: "매월" });
  const at = new Date(S.kstToEpoch("2026-01-31 09:05"));
  const due = S.dueReminders(at).find((r) => r.text === "월말보고");
  S.markReminderFired(due, at);
  const after = S.listReminders().find((r) => r.text === "월말보고");
  assert.equal(after.datetime, "2026-02-28 09:00"); // 2월은 28일로 클램프
  assert.equal(after.done, false);
});

test.after(() => rmSync(TMP, { recursive: true, force: true }));
