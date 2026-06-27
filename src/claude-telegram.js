// 비서 텔레그램 봇 "한준호" — 메시지를 받아 의도대로 처리하고, 리마인더/브리핑을 자동 푸시.
// 흐름: getUpdates(롱폴링) → handleMessage(brain) → sendMessage.
//      + setInterval 틱: dueReminders 푸시 / 정기 브리핑 푸시 (중복 방지).
// 전제: .env 의 TELEGRAM_BOT_TOKEN. (발행/AI브리핑 등 일부 기능은 claude/WP 인증 필요)
//   npm run claude:tg
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { config } from "./config.js";
import { ROOT } from "./config.js";
import { getMe, getUpdates, sendMessage } from "./telegram.js";
import * as store from "./secretary-store.js";
import { handleMessage, buildBriefing } from "./secretary-brain.js";

const REMINDER_TICK_MS = Number(process.env.REMINDER_TICK_MS || 60000);
const DAILY_BRIEF_TIME = process.env.DAILY_BRIEF_TIME || ""; // "" = 비활성, 예 "08:00"
const STALE_HOURS = Number(process.env.REMINDER_STALE_HOURS || 12); // 이보다 오래 밀린 1회성은 조용히 정리

// 푸시 대상 chat id: SECRETARY_PUSH_CHAT_IDS 우선, 없으면 허용 목록.
export function pushTargets() {
  const raw = (process.env.SECRETARY_PUSH_CHAT_IDS || "").split(",").map((s) => s.trim()).filter(Boolean);
  return raw.length ? raw : config.telegramAllowedChatIds;
}
function allowed(chatId) {
  const ids = config.telegramAllowedChatIds;
  return ids.length === 0 || ids.includes(String(chatId));
}

// ── 상태 저장(정기 브리핑 중복 방지) ──────────────────────────
// 데이터 폴더와 함께 격리되도록 SECRETARY_DIR 우선(없으면 data/).
function statePath() {
  return join(process.env.SECRETARY_DIR || join(ROOT, "data"), "secretary-state.json");
}
export function readState() {
  const p = statePath();
  if (!existsSync(p)) return {};
  try { return JSON.parse(readFileSync(p, "utf8")); } catch { return {}; }
}
export function writeState(s) {
  const p = statePath();
  mkdirSync(join(p, ".."), { recursive: true });
  writeFileSync(p, JSON.stringify(s, null, 2), "utf8");
}

// ── 한 메시지 처리(테스트 위해 send 주입 가능) ─────────────────
export async function processMessage(msg, { send = sendMessage, now = new Date(), deps = {} } = {}) {
  if (!msg) return;
  const chatId = msg.chat?.id;
  const text = (msg.text || msg.caption || "").trim();
  if (chatId == null) return;
  if (!allowed(chatId)) {
    await send(chatId, `이 봇은 허가된 사용자만 쓸 수 있어요. (chat id: ${chatId})`);
    return;
  }
  if (!text) return;
  const r = await handleMessage(text, { now }, deps);
  await sendChunked(send, chatId, r.reply);
  return r;
}

// 텔레그램 4096자 제한 → 분할 전송
async function sendChunked(send, chatId, text) {
  const LIM = 3500;
  if (!text) return;
  for (let i = 0; i < text.length; i += LIM) {
    await send(chatId, text.slice(i, i + LIM));
  }
}

// ── 자동 푸시: 리마인더 틱 (중복 방지) ─────────────────────────
export async function reminderTick({ send = sendMessage, now = new Date() } = {}) {
  const targets = pushTargets();
  if (!targets.length) return 0; // 대상 없으면 푸시 안 함
  const due = store.dueReminders(now);
  let pushed = 0;
  for (const it of due) {
    const lateMs = now.getTime() - store.kstToEpoch(it.datetime);
    if (!it.repeat && lateMs > STALE_HOURS * 3600000) {
      // 너무 오래 밀린 1회성: 조용히 완료 처리(과거 폭주 방지)
      store.markReminderFired(it, now);
      continue;
    }
    for (const chatId of targets) await send(chatId, `⏰ 형! "${it.text}" 시간이야 (${it.datetime})`);
    store.markReminderFired(it, now);
    pushed++;
  }
  return pushed;
}

// ── 자동 푸시: 정기 브리핑 틱 (하루 1회 경계) ──────────────────
export async function briefingTick({ send = sendMessage, now = new Date() } = {}) {
  if (!DAILY_BRIEF_TIME) return false;
  const targets = pushTargets();
  if (!targets.length) return false;
  const today = store.todayKst(now);
  const nowHM = store.epochToKst(now.getTime()).slice(11); // "HH:MM"
  if (nowHM < DAILY_BRIEF_TIME) return false; // 아직 시각 전
  const state = readState();
  if (state.lastDailyBrief === today) return false; // 오늘 이미 보냄
  const text = buildBriefing(now);
  for (const chatId of targets) await send(chatId, text);
  writeState({ ...state, lastDailyBrief: today });
  return true;
}

const HELP = [
  "형! 나 한준호야 🤙 텔레그램으로 이렇게 시켜줘:",
  "· 할 일 / 일정 / 리마인더 / 브리핑 / 단위변환 / AI브리핑 / 메시지초안",
  '예) "내일 2시 치과 일정 잡아줘", "매일 9시 약 먹기 알려줘", "오늘 브리핑", "12노트 m/s로"',
].join("\n");

async function main() {
  if (!config.telegramBotToken) throw new Error("TELEGRAM_BOT_TOKEN 이 없어요. .env 를 확인하세요.");
  const me = await getMe();
  console.log(`🤖 비서봇 시작: @${me.username}`);
  if (!pushTargets().length) {
    console.warn("⚠️  푸시 대상 chat id 가 없어 자동 알림이 비활성화됩니다. (SECRETARY_PUSH_CHAT_IDS 또는 TELEGRAM_ALLOWED_CHAT_IDS 설정)");
  }

  // 자동 푸시 틱
  setInterval(() => {
    reminderTick().catch((e) => console.error("reminderTick 오류:", e.message));
    briefingTick().catch((e) => console.error("briefingTick 오류:", e.message));
  }, REMINDER_TICK_MS);

  let offset, busy = false;
  for (;;) {
    let updates;
    try { updates = await getUpdates(offset, 30); }
    catch (e) { console.error("getUpdates 오류:", e.message); await new Promise((r) => setTimeout(r, 3000)); continue; }
    for (const u of updates) {
      offset = u.update_id + 1;
      const msg = u.message;
      if (!msg) continue;
      const text = (msg.text || msg.caption || "").trim();
      if (text === "/start" || text === "/help") { await sendMessage(msg.chat.id, HELP); continue; }
      if (busy) { await sendMessage(msg.chat.id, "⏳ 잠깐, 앞에 거 처리 중이야. 금방 끝나!"); continue; }
      busy = true;
      try { await processMessage(msg); }
      catch (e) { await sendMessage(msg.chat.id, `⚠️ 오류: ${e.message}`); }
      finally { busy = false; }
    }
  }
}

// 직접 실행 시에만 봇 가동(테스트 import 시엔 main 안 돔)
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error("치명적 오류:", e.message); process.exitCode = 1; });
}
