// 비서 봇 메시지 처리 + 자동 푸시 틱 테스트 (send 주입, 네트워크 없음).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.SECRETARY_DIR = mkdtempSync(join(tmpdir(), "bot-"));
process.env.SECRETARY_PUSH_CHAT_IDS = "555";
process.env.DAILY_BRIEF_TIME = "08:00";
// .env 의 실제 허용목록과 무관하게 격리(빈 값=누구나 허용). config.js 가 import 시 덮어쓰지 않음.
process.env.TELEGRAM_ALLOWED_CHAT_IDS = "";

const bot = await import("../src/claude-telegram.js");
const store = await import("../src/secretary-store.js");

function collector() {
  const sent = [];
  return { send: async (chatId, text) => sent.push({ chatId, text }), sent };
}
// 풀 클로드 릴레이 대역(runText 주입). 호출 옵션을 기록해 세션 동작 검증.
function relayStub(reply = "형, 처리했어!") {
  const calls = [];
  return { runText: async (t, o) => { calls.push({ t, o }); return { ok: true, out: reply }; }, calls };
}

test("processMessage: 메시지를 풀 클로드로 릴레이 + 답 전달 + 새 세션", async () => {
  const { runText, calls } = relayStub("형, 할 일에 넣어놨어!");
  const { send, sent } = collector();
  const now = new Date(store.kstToEpoch("2026-06-25 10:00"));
  await bot.processMessage({ chat: { id: 555 }, text: "우유 사기 할 일에 추가해줘" }, { send, now, deps: { runText } });
  assert.match(sent[0].text, /넣어놨어/);
  // 새 세션(맥락 없음)이면 자체 기록에서 복구한 맥락 블록을 원문 앞에 붙여 주입.
  assert.match(calls[0].t, /우유 사기 할 일에 추가해줘/, "원문 포함");
  assert.match(calls[0].t, /지금 형이 보낸 메시지/, "새 세션엔 맥락 블록 주입");
  assert.ok(calls[0].o.sessionId, "첫 메시지는 새 session-id");
  assert.match(calls[0].o.appendSystemPrompt, /텔레그램/); // 릴레이 시스템 프롬프트 주입
});

test("processMessage: 두번째 메시지는 resume 로 같은 세션(맥락 유지)", async () => {
  const { runText, calls } = relayStub("ㅇㅋ");
  const now = new Date(store.kstToEpoch("2026-06-25 10:05"));
  const { send } = collector();
  await bot.processMessage({ chat: { id: 777 }, text: "안녕" }, { send, now, deps: { runText } });
  await bot.processMessage({ chat: { id: 777 }, text: "방금 뭐랬지" }, { send, now, deps: { runText } });
  assert.ok(calls[0].o.sessionId);
  assert.equal(calls[1].o.resume, calls[0].o.sessionId, "두번째는 같은 세션 resume");
});

test("reminderTick: 발화 푸시 후 중복 안 됨", async () => {
  store.addReminder({ datetime: "2026-06-25 09:00", text: "약 먹기" });
  const now = new Date(store.kstToEpoch("2026-06-25 09:30"));
  const { send, sent } = collector();
  const n1 = await bot.reminderTick({ send, now });
  assert.equal(n1, 1);
  assert.match(sent[0].text, /약 먹기/);
  assert.equal(sent[0].chatId, "555");
  // 같은 시점 재호출 → 이미 완료라 0건(중복 방지)
  const n2 = await bot.reminderTick({ send, now });
  assert.equal(n2, 0);
});

test("reminderTick: 반복은 다음 주기로 전진해 재푸시 안 됨", async () => {
  store.addReminder({ datetime: "2026-06-25 18:00", text: "전화", repeat: "매일" });
  const now = new Date(store.kstToEpoch("2026-06-25 18:05"));
  const { send } = collector();
  assert.equal(await bot.reminderTick({ send, now }), 1);
  assert.equal(await bot.reminderTick({ send, now }), 0); // 같은 시점 재호출 → 없음
  const r = store.listReminders().find((x) => x.text === "전화");
  assert.equal(r.datetime, "2026-06-26 18:00");
});

test("briefingTick: 하루 1회 경계", async () => {
  const now = new Date(store.kstToEpoch("2026-06-26 09:00")); // 08:00 지남
  const { send, sent } = collector();
  const first = await bot.briefingTick({ send, now });
  assert.equal(first, true);
  assert.ok(sent.length >= 1);
  // 같은 날 재호출 → 안 보냄
  const second = await bot.briefingTick({ send, now });
  assert.equal(second, false);
});

test("reminderTick: 푸시 대상 없으면 0", async () => {
  const saved = process.env.SECRETARY_PUSH_CHAT_IDS;
  process.env.SECRETARY_PUSH_CHAT_IDS = "";
  store.addReminder({ datetime: "2026-06-25 07:00", text: "x" });
  const now = new Date(store.kstToEpoch("2026-06-25 08:00"));
  const { send } = collector();
  assert.equal(await bot.reminderTick({ send, now }), 0);
  process.env.SECRETARY_PUSH_CHAT_IDS = saved;
});

test("nudgeTick: 마감 지난 할 일 1회 푸시 후 디듀프", async () => {
  store.addTodo({ text: "급한세금", due: "2026-06-20" });
  const now = new Date(store.kstToEpoch("2026-06-25 09:00")); // 조용한 시간 아님
  const { send, sent } = collector();
  const n1 = await bot.nudgeTick({ send, now });
  assert.ok(n1 >= 1);
  assert.ok(sent.some((s) => /급한세금/.test(s.text)));
  const n2 = await bot.nudgeTick({ send, now });
  assert.equal(n2, 0); // 같은 날 재호출 → 디듀프
});

test("processMessage: 음성 → 받아쓰기 → 릴레이", async () => {
  const { runText } = relayStub("형, 오늘 일정 없어!");
  const { send, sent } = collector();
  const now = new Date(store.kstToEpoch("2026-06-25 10:00"));
  const transcribe = async () => ({ ok: true, text: "오늘 일정 뭐 있어" });
  await bot.processMessage(
    { chat: { id: 555 }, voice: { file_id: "abc", mime_type: "audio/ogg" } },
    { send, now, deps: { runText, transcribe } },
  );
  assert.match(sent[0].text, /들은 내용/); // 인식 결과 확인
  assert.ok(sent.some((s) => /일정 없어/.test(s.text))); // 릴레이 답까지
});

test("processMessage: 음성인데 받아쓰기 실패 → 안내", async () => {
  const { send, sent } = collector();
  const now = new Date(store.kstToEpoch("2026-06-25 10:00"));
  const transcribe = async () => ({ ok: false, message: "형, 받아쓰기 키가 없어" });
  await bot.processMessage(
    { chat: { id: 555 }, voice: { file_id: "abc" } },
    { send, now, deps: { useClaude: false, transcribe } },
  );
  assert.equal(sent.length, 1);
  assert.match(sent[0].text, /받아쓰기 키/);
});

test("processMessage: 릴레이 실패 시 안내", async () => {
  const runText = async () => ({ ok: false, error: "timeout" });
  const now = new Date(store.kstToEpoch("2026-06-25 10:00"));
  const { send, sent } = collector();
  await bot.processMessage({ chat: { id: 555 }, text: "뭐든" }, { send, now, deps: { runText } });
  assert.match(sent[0].text, /못 만들|막혔/);
});

test("processMessage: 그록 resume 세션 유실이면 새 세션으로 재시도", async () => {
  const calls = [];
  const runText = async (t, o) => {
    calls.push(o);
    if (o.resume) return { ok: false, error: "Couldn't start session: not found", err: "Session not found" };
    return { ok: true, out: "형, 새 세션으로 왔어" };
  };
  const now = new Date(store.kstToEpoch("2026-06-25 11:00"));
  const { send, sent } = collector();
  await bot.processMessage({ chat: { id: 888 }, text: "안녕" }, { send, now, deps: { runText, apiBackoffsMs: [] } });
  await bot.processMessage({ chat: { id: 888 }, text: "방금 뭐랬지" }, { send, now, deps: { runText, apiBackoffsMs: [] } });
  assert.ok(calls[0].sessionId, "첫 메시지는 새 세션");
  assert.ok(calls[1].resume, "둘째는 resume 시도");
  assert.ok(calls[2].sessionId, "유실 후 새 session-id 재시도");
  assert.notEqual(calls[2].sessionId, calls[0].sessionId);
  assert.match(sent.at(-1).text, /새 세션/);
});

test("isResumeMiss: 그록 세션 없음·클로드 No conversation found", () => {
  assert.equal(bot.isResumeMiss({ ok: false, error: "Couldn't start session: not found" }), true);
  assert.equal(bot.isResumeMiss({ ok: true, out: "", err: "No conversation found" }), true);
  assert.equal(bot.isResumeMiss({ ok: true, out: "형, 처리했어" }), false);
  assert.equal(bot.isResumeMiss({ ok: false, error: "시간 초과" }), false);
});

test("nudgeTick: 조용한 시간엔 0", async () => {
  const now = new Date(store.kstToEpoch("2026-06-25 06:00")); // 08시 전
  const { send } = collector();
  assert.equal(await bot.nudgeTick({ send, now }), 0);
});

test.after(() => rmSync(process.env.SECRETARY_DIR, { recursive: true, force: true }));
