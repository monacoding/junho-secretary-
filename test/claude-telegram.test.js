// 비서 봇 메시지 처리 + 자동 푸시 틱 테스트 (send 주입, 네트워크 없음).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.SECRETARY_DIR = mkdtempSync(join(tmpdir(), "bot-"));
process.env.SECRETARY_PUSH_CHAT_IDS = "555";
process.env.DAILY_BRIEF_TIME = "08:00";

const bot = await import("../src/claude-telegram.js");
const store = await import("../src/secretary-store.js");

function collector() {
  const sent = [];
  return { send: async (chatId, text) => sent.push({ chatId, text }), sent };
}

test("processMessage: 자연어 → 라우팅 + send", async () => {
  const { send, sent } = collector();
  const now = new Date(store.kstToEpoch("2026-06-25 10:00"));
  await bot.processMessage({ chat: { id: 555 }, text: "우유 사기 할 일에 추가해줘" },
    { send, now, deps: { useClaude: false } });
  assert.equal(sent.length, 1);
  assert.match(sent[0].text, /넣어놨어/);
  assert.ok(store.listTodos().some((t) => t.text.includes("우유")));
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

test.after(() => rmSync(process.env.SECRETARY_DIR, { recursive: true, force: true }));
