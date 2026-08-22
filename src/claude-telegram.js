// 비서 텔레그램 봇 "한준호" — 메시지를 받아 의도대로 처리하고, 리마인더/브리핑을 자동 푸시.
// 흐름: getUpdates(롱폴링) → handleMessage(brain) → sendMessage.
//      + setInterval 틱: dueReminders 푸시 / 정기 브리핑 푸시 (중복 방지).
// 전제: .env 의 TELEGRAM_BOT_TOKEN. (발행/AI브리핑 등 일부 기능은 grok/WP 인증 필요)
//   npm run claude:tg
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { config, USER_CALL, BOT_NAME } from "./config.js";
import { ROOT } from "./config.js";
import { randomUUID } from "node:crypto";
import { getMe, getUpdates, sendMessage, sendChatAction, getFile, downloadFile } from "./telegram.js";
import { sleep } from "./util.js";
import { transcribeAudio, hasSTT, audioFilename } from "./transcribe.js";
import { runClaudeText, LLM_PROVIDER, CLAUDE_MODEL } from "./claude-agent.js";
import * as store from "./secretary-store.js";
import * as mem from "./secretary-memory.js";
import * as learn from "./learn.js";
import * as skills from "./skills-engine.js";
import { buildBriefing, urgentItems } from "./secretary-brain.js";

const REMINDER_TICK_MS = Number(process.env.REMINDER_TICK_MS || 60000);
// 텔레그램 한 턴 한도. AUTOBOT_TIMEOUT_MS(발행용 15분)를 쓰면 PPT 한 번에 채팅이 통째로 잠긴다.
const RELAY_TIMEOUT_MS = Number(process.env.RELAY_TIMEOUT_MS || 180000);
const DAILY_BRIEF_TIME = process.env.DAILY_BRIEF_TIME || ""; // "" = 비활성, 예 "08:00"
const STALE_HOURS = Number(process.env.REMINDER_STALE_HOURS || 12); // 이보다 오래 밀린 1회성은 조용히 정리
const IMG_DIR = join(ROOT, "tg-images"); // 형이 보낸 사진/이미지문서를 로컬에 저장 → 그록이 read_file 로 봄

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

// 릴레이 시스템 프롬프트 — 텔레그램으로 온 메시지를 풀 그록(한준호)이 직접 처리.
const RELAY_SYS = [
  `지금 ${USER_CALL}이 텔레그램으로 보낸 메시지야. ${BOT_NAME}로서 다정한 반말로, 텔레그램에 맞게 간결히 답해.`,
  "일정·할일·리마인더·메모·학습·주가·메시지초안·발행 같은 실제 작업은 네 도구로 직접 처리해 —",
  `비서 데이터는 secretary/ 폴더의 마크다운이고, \`npm run secretary -- "<명령>"\` CLI 도 쓸 수 있어. 처리한 결과를 ${USER_CALL}한테 알려줘.`,
  `주식·시장 분석은 부하 에이전트 '이하늘'(23세 하버드 천재 트레이더)한테 위임해 — \`npm run agent -- lee-haneul "<분석 과제>"\` 실행하고 결과를 ${USER_CALL}한테 전해줘. ${USER_CALL}이 '이하늘한테 ○○ 물어봐/시켜' 하면 그렇게.`,
  "큰 일거리(조사→정리→발행처럼 여러 단계)는 지휘자로 한 번에 — `npm run conductor -- \"<목표>\"`.",
  `발행처럼 되돌리기 어려운 공개 작업은 실행 전에 ${USER_CALL}한테 한 번 확인해.`,
].join(" ");

// 릴레이 페르소나 오버라이드: RELAY_PERSONA_FILE 이 있으면 그 파일 내용으로 정체성/역할을 갈아끼운다.
// (예: 패턴포지 총괄 '한소연' 봇 — 같은 코드/두뇌, 다른 페르소나·다른 봇 토큰·다른 SECRETARY_DIR)
// 없으면 기본값(한준호). 봇마다 프로세스가 분리되므로 모듈 로드 시 한 번만 결정한다.
const RELAY_SYS_ACTIVE = (() => {
  const f = process.env.RELAY_PERSONA_FILE;
  if (f) {
    try { return readFileSync(f, "utf8").trim(); }
    catch { console.warn(`⚠️ RELAY_PERSONA_FILE 못 읽음(${f}) — 기본 한준호 페르소나로 진행`); }
  }
  return RELAY_SYS;
})();

// 채팅별 세션: TTL 안이면 resume(맥락 유지), 아니면 새 session-id 발급.
function relaySession(chatId, now) {
  const SESS_TTL = Number(process.env.RELAY_SESSION_TTL_MS || 6 * 3600000);
  const state = readState();
  const cur = state.relaySessions?.[chatId];
  if (cur && now.getTime() - (cur.startedAt || 0) < SESS_TTL) return { resume: cur.id };
  const id = randomUUID();
  state.relaySessions = { ...(state.relaySessions || {}), [chatId]: { id, startedAt: now.getTime() } };
  writeState(state);
  return { sessionId: id };
}

// resume 하려던 세션이 사라졌을 때(CLI 재설치/프로바이더 전환/저장소 초기화 등) 그 세션을 버린다.
function clearRelaySession(chatId) {
  const state = readState();
  if (state.relaySessions?.[chatId]) {
    delete state.relaySessions[chatId];
    writeState(state);
  }
}
// resume 실패 신호: 클로드는 stdout 비고 "No conversation found", 그록은 종료코드 1 + session not found.
export function isResumeMiss(r) {
  if (!r) return false;
  const s = `${r.out || ""} ${r.err || ""} ${r.error || ""}`;
  if (!/No conversation found|Couldn't start session|session not found|no such session|unknown session|session id/i.test(s)) return false;
  return !r.ok || !String(r.out || "").trim();
}
// API 일시 과부하/서버 오류가 stdout/stderr 로 샌 경우 — 재시도 대상.
function isApiTransient(r) {
  const s = `${(r && r.out) || ""} ${(r && r.err) || ""} ${(r && r.error) || ""}`;
  return /API Error:\s*(5\d\d|429)|Overloaded|overloaded_error|rate.?limit|Too Many Requests|resource_exhausted|503 Service|502 Bad/i.test(s);
}
// CLI 로그인 만료/유실 신호. 원문을 형한테 그대로 릴레이하지 않고 사람용 안내로 치환.
function isAuthError(r) {
  const s = `${(r && r.out) || ""} ${(r && r.err) || ""} ${(r && r.error) || ""}`;
  return /Not logged in|Please run \/login|Invalid API key|authentication_error|OAuth token has expired|XAI_API_KEY|unauthorized|grok login/i.test(s);
}

// ── 한 메시지 처리: 풀 그록(한준호)에게 릴레이 → 답을 텔레그램으로 ─────
export async function processMessage(msg, { send = sendMessage, now = new Date(), deps = {} } = {}) {
  if (!msg) return;
  const chatId = msg.chat?.id;
  let text = (msg.text || msg.caption || "").trim();
  if (chatId == null) return;
  if (!allowed(chatId)) {
    await send(chatId, `이 봇은 허가된 사용자만 쓸 수 있어요. (chat id: ${chatId})`);
    return;
  }
  if (msg.voice || msg.audio || msg.video_note) console.log(`[${chatId}] 📥 음성/오디오 수신`);
  // 음성/오디오 → 받아쓰기로 텍스트화
  if (!text && (msg.voice || msg.audio || msg.video_note)) {
    const heard = await resolveVoice(msg, deps);
    if (!heard.ok) { await send(chatId, heard.message); return; }
    text = heard.text;
    await send(chatId, `🎙️ 들은 내용: "${text}"`);
  }
  // 사진/이미지문서 → 로컬 저장 후, 그록이 read_file 로 직접 보게 경로를 프롬프트에 첨부
  if (msg.photo || (msg.document && /^image\//.test(msg.document.mime_type || ""))) {
    console.log(`[${chatId}] 📥 이미지 수신`);
    const imgs = await resolveImage(msg, deps);
    if (imgs.length) {
      console.log(`[${chatId}] 🖼️ 이미지 ${imgs.length}장 저장 → ${imgs.join(", ")}`);
      const note = `${USER_CALL}이 이미지 ${imgs.length}장을 보냈어. 아래 로컬 경로의 파일을 read_file 도구로 열어서 보고 답해줘:\n${imgs.map((p) => `- ${p}`).join("\n")}`;
      text = text ? `${text}\n\n${note}` : note;
    } else if (!text) {
      await send(chatId, `${USER_CALL}, 이미지를 받긴 했는데 다운로드가 안 됐어 😢 다시 한 번 보내줄래?`);
      return;
    }
  }
  if (!text) return;

  console.log(`[${chatId}] ← "${text.slice(0, 60)}"`);
  const runText = deps.runText || runClaudeText;
  let sessOpt = deps.noSession ? {} : relaySession(chatId, now); // 채팅별 세션으로 맥락 유지
  // 세션이 살아있으면(resume) CLI 가 맥락을 이미 가짐. 하지만 새 세션(발급/유실 재시도)이면
  // CLI 는 백지 → 우리가 쌓아둔 conversation.jsonl 에서 맥락을 복구해 프롬프트에 주입한다.
  // 이게 세션 TTL 만료·유실·프로바이더 전환으로 "아까 그거"가 통째로 날아가던 근본 문제의 안전망.
  const promptFor = (opt) => {
    if (opt.resume) return text;
    const ctx = mem.buildContextBlock({ chatId, now, turns: 10, clipLen: 200 });
    return ctx ? `${ctx}\n\n---\n[지금 ${USER_CALL}이 보낸 메시지]\n${text}` : text;
  };
  const callOnce = (opt) => runText(promptFor(opt), { ...opt, appendSystemPrompt: RELAY_SYS_ACTIVE, timeoutMs: deps.timeoutMs || RELAY_TIMEOUT_MS });
  let reply;
  try {
    let r = await callOnce(sessOpt);
    // resume 대상 세션이 사라졌으면(예: CLI 재설치) 세션 버리고 새 세션으로 한 번 재시도.
    if (sessOpt.resume && isResumeMiss(r) && !deps.noSession) {
      console.log(`[${chatId}] ⚠️ resume 세션 유실 → 새 세션 재시도`);
      clearRelaySession(chatId);
      sessOpt = relaySession(chatId, now);
      r = await callOnce(sessOpt);
    }
    // API 일시 과부하 → backoff 후 재시도. (테스트는 deps.apiBackoffsMs=[] 로 끔)
    const backoffs = deps.apiBackoffsMs || [3000, 8000];
    for (let i = 0; i < backoffs.length && isApiTransient(r); i++) {
      console.log(`[${chatId}] ⏳ API 일시 오류 재시도 ${i + 1}/${backoffs.length}`);
      await sleep(backoffs[i]);
      r = await callOnce(sessOpt);
    }
    // 로그인 만료/유실 → 한 박자 뒤 한 번 더(토큰 자동 리프레시가 붙을 수도). 그래도면 원문 대신 사람용 안내.
    if (isAuthError(r) && !deps.noSession) {
      console.log(`[${chatId}] ⚠️ LLM 로그인 신호 감지 → 재시도`);
      await sleep(2000);
      r = await callOnce(sessOpt);
    }
    if (isAuthError(r)) reply = `${USER_CALL}, 나 잠깐 그록 로그인이 풀렸어. 맥 터미널에서 \`grok login\` 한 번만 해주면 바로 정상 돌아와 🙏`;
    else if (isApiTransient(r)) reply = `${USER_CALL}, 지금 그록 서버가 잠깐 몰려서(과부하) 답이 막혔어 😥 1~2분만 있다 다시 말 걸어줘!`;
    // 시간 초과 = 답을 못 만든 것뿐이고, 백그라운드로 돌려둔 작업은 그대로 돌아간다.
    // 예전엔 "이미지·영상 작업이라"고 단정해서, 전혀 다른 작업을 시켰을 때 형이 오해했다.
    else if (r && !r.ok && /시간 초과/.test(r.error || "")) reply = `${USER_CALL}, 이번 답은 제한 시간 안에 못 만들었어 ⏳ 백그라운드로 돌려둔 작업이 있으면 그건 계속 돌아가니까 걱정 안 해도 돼. 작게 쪼개서 다시 물어보거나, 오래 걸리는 건 백그라운드로 돌리자.`;
    else if (r && r.ok && r.out) reply = r.out;
    else {
      // 원인을 남긴다. 이게 없어서 "답을 못 만들었어" 만 반복될 때 왜인지 추적이 안 됐다.
      console.log(`[${chatId}] ❌ 릴레이 실패: ${(r?.error || r?.err || "출력 없음").slice(0, 300).replace(/\n/g, " ")}`);
      reply = `${USER_CALL}, 미안 지금 답을 못 만들었어. 다시 한 번 말해줄래?`;
    }
  } catch (e) { reply = `${USER_CALL}, 처리 중 막혔어: ${e.message}`; }
  await sendChunked(send, chatId, reply);
  console.log(`[${chatId}] → "${reply.slice(0, 60).replace(/\n/g, " ")}"`);
  mem.logTurn({ chatId, text, intent: "relay", reply }, now);
  return { reply, intent: "relay" };
}

// 음성 메시지 → 텍스트. deps.transcribe 주입 가능(테스트/대체 엔진).
async function resolveVoice(msg, deps = {}) {
  const media = msg.voice || msg.audio || msg.video_note;
  if (!media) return { ok: false, message: `${USER_CALL}, 이건 내가 처리 못 하는 형식이야. 텍스트나 음성으로 줄래?` };
  const transcribe = deps.transcribe || defaultTranscribe;
  try {
    const r = await transcribe(media, deps);
    return r.ok && r.text ? { ok: true, text: r.text.trim() } : { ok: false, message: r.message || `${USER_CALL}, 음성을 글자로 못 바꿨어 😢` };
  } catch (e) {
    return { ok: false, message: `${USER_CALL}, 음성 처리 중 막혔어: ${e.message}` };
  }
}
// 기본 받아쓰기: 텔레그램에서 파일 받아 STT.
async function defaultTranscribe(media) {
  if (!hasSTT()) return { ok: false, message: `${USER_CALL}, 음성 받았어! 🎙️ 근데 받아쓰기 키가 아직 없어 — .env 에 OPENAI_API_KEY(또는 GROQ_API_KEY) 넣어주면 바로 알아들을게.` };
  const meta = await getFile(media.file_id);
  const buf = await downloadFile(meta.file_path);
  // 텔레그램 보이스는 file_path 가 .oga 라 STT가 거부 → 미디어 타입 기반 파일명으로 보정.
  const filename = audioFilename(media);
  return transcribeAudio(buf, { filename, mimeType: media.mime_type || "audio/ogg" });
}

// 텔레그램 사진/이미지문서 → 로컬에 저장하고 절대경로 배열 반환. deps.downloadImage 주입 가능(테스트).
async function resolveImage(msg, deps = {}) {
  const dl = deps.downloadImage || defaultDownloadImage;
  const items = [];
  // 압축 사진: photo 는 해상도별 배열 → 가장 큰(마지막) 것만
  if (Array.isArray(msg.photo) && msg.photo.length) items.push({ media: msg.photo[msg.photo.length - 1], ext: "jpg" });
  // 파일첨부 이미지: mime 이 image/* 인 document
  if (msg.document && /^image\//.test(msg.document.mime_type || "")) {
    const ext = (msg.document.file_name?.split(".").pop() || "png").toLowerCase();
    items.push({ media: msg.document, ext });
  }
  const paths = [];
  for (const it of items) {
    try { paths.push(await dl(it)); } catch (e) { console.warn(`이미지 다운로드 실패: ${e.message}`); }
  }
  return paths;
}
// 기본 이미지 다운로드: 텔레그램에서 받아 tg-images/ 에 저장.
async function defaultDownloadImage({ media, ext = "jpg" }) {
  const meta = await getFile(media.file_id);
  const buf = await downloadFile(meta.file_path);
  mkdirSync(IMG_DIR, { recursive: true });
  const file = join(IMG_DIR, `tg_${Date.now()}_${media.file_unique_id || media.file_id}.${ext}`);
  writeFileSync(file, buf);
  return file;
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
    for (const chatId of targets) await send(chatId, `⏰ ${USER_CALL}! "${it.text}" 시간이야 (${it.datetime})`);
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

// ── 자동 푸시: 선제 넛지(마감 임박/지남/일정 충돌) ─────────────
const NUDGE_QUIET_START = Number(process.env.NUDGE_QUIET_START || 22); // 이 시각부터
const NUDGE_QUIET_END = Number(process.env.NUDGE_QUIET_END || 8);     // 이 시각 전까지 조용히
export async function nudgeTick({ send = sendMessage, now = new Date() } = {}) {
  const targets = pushTargets();
  if (!targets.length) return 0;
  const hour = Number(store.epochToKst(now.getTime()).slice(11, 13));
  if (hour < NUDGE_QUIET_END || hour >= NUDGE_QUIET_START) return 0; // 조용한 시간엔 안 보냄
  const u = urgentItems(now);
  const state = readState();
  const nudges = state.nudges || {};
  const DAY = 86400000;
  let pushed = 0;
  const fire = async (key, msg) => {
    if (nudges[key] && now.getTime() - nudges[key] < DAY) return; // 1일 쿨다운
    for (const chatId of targets) await send(chatId, msg);
    nudges[key] = now.getTime();
    pushed++;
  };
  for (const t of u.overdue) await fire(`todo-overdue:${t.text}`, `🔴 ${USER_CALL}! "${t.text}" 마감 지났어 (${t.due}). 얼른 챙기자!`);
  for (const t of u.dueToday) await fire(`todo-due:${t.text}:${u.today}`, `🟡 ${USER_CALL}, "${t.text}" 오늘까지야! 잊지마~`);
  for (const c of u.conflicts) await fire(`conflict:${c.key}`, `⚠️ ${USER_CALL}, ${c.key}에 일정 ${c.count}개 겹쳐: ${c.titles.join(", ")}`);
  // 7일 지난 넛지 키 정리
  let pruned = 0;
  for (const k of Object.keys(nudges)) if (now.getTime() - nudges[k] > 7 * DAY) { delete nudges[k]; pruned++; }
  if (pushed || pruned) writeState({ ...state, nudges }); // 실제 변경 있을 때만 디스크 기록
  return pushed;
}

// ── 지속 학습 틱: due 주제 1개 학습 + 하루 1번 학습 브리핑 ─────
const LEARN_BRIEF_TIME = process.env.LEARN_BRIEF_TIME || "21:00";
let learnBusy = false;
export async function learnTick({ now = new Date(), deps = {} } = {}) {
  let ran = 0;
  // 1) 학습할 주제(한 번에 하나만 — 봇 과부하/동시 claude 폭주 방지)
  if (!learnBusy) {
    const due = learn.dueTopics(now);
    if (due.length) {
      learnBusy = true;
      try {
        await learn.runLearnCycle(due[0], { now, deps });
        ran = 1;
        // 자가 스킬: 고신뢰 사실이 충분히 쌓이면(1회) 분야 스킬 자동 작성
        const job = learn.getTopic(due[0].slug);
        if (job && !job.autoSkilled) {
          const facts = learn.topFacts(job.slug, { min: 0.6, limit: 15 });
          if (facts.length >= 10) {
            await skills.autoAuthorFromTopic(job.topic, facts, { deps, now });
            learn.markAutoSkilled(job.slug);
            console.log(`[learn] 자가 스킬 작성: ${job.topic}`);
          }
        }
      } catch (e) { console.error("learnCycle 오류:", e.message); }
      finally { learnBusy = false; }
    }
  }
  // 2) 하루 1번 학습 브리핑
  const targets = pushTargets();
  if (targets.length) {
    const nowHM = store.epochToKst(now.getTime()).slice(11);
    if (nowHM >= LEARN_BRIEF_TIME) {
      const state = readState();
      const today = store.todayKst(now);
      if (state.lastLearnBrief !== today) {
        const brief = learn.dailyLearnBrief(now);
        if (brief) for (const chatId of targets) await sendMessage(chatId, brief);
        writeState({ ...state, lastLearnBrief: today });
      }
    }
  }
  return ran;
}

// ── 가지치기 틱: 하루 1번 대화기록 스마트 정리(일회성 잡담 삭제, 용량 절약) ─────
export function pruneTick({ now = new Date() } = {}) {
  const state = readState();
  const today = store.todayKst(now);
  if (state.lastPrune === today) return 0; // 하루 1회
  const r = mem.pruneConversation();
  writeState({ ...state, lastPrune: today });
  if (r.removed) console.log(`[prune] 대화기록 ${r.before}→${r.after}턴 (${r.removed}개 정리)`);
  return r.removed;
}

const HELP = [
  `${USER_CALL}! 나 ${BOT_NAME}야 🤙 텔레그램으로 이렇게 시켜줘:`,
  "· 할 일 / 일정 / 리마인더 / 브리핑 / 단위변환 / AI브리핑 / 메시지초안",
  '예) "내일 2시 치과 일정 잡아줘", "매일 9시 약 먹기 알려줘", "오늘 브리핑", "12노트 m/s로"',
].join("\n");

async function main() {
  if (!config.telegramBotToken) throw new Error("TELEGRAM_BOT_TOKEN 이 없어요. .env 를 확인하세요.");
  const me = await getMe();
  console.log(`🤖 비서봇 시작: @${me.username}  LLM=${LLM_PROVIDER} model=${CLAUDE_MODEL}`);
  if (!pushTargets().length) {
    console.warn("⚠️  푸시 대상 chat id 가 없어 자동 알림이 비활성화됩니다. (SECRETARY_PUSH_CHAT_IDS 또는 TELEGRAM_ALLOWED_CHAT_IDS 설정)");
  }

  // 자동 푸시 틱
  setInterval(() => {
    reminderTick().catch((e) => console.error("reminderTick 오류:", e.message));
    briefingTick().catch((e) => console.error("briefingTick 오류:", e.message));
    nudgeTick().catch((e) => console.error("nudgeTick 오류:", e.message));
    learnTick().catch((e) => console.error("learnTick 오류:", e.message));
    try { pruneTick(); } catch (e) { console.error("pruneTick 오류:", e.message); }
  }, REMINDER_TICK_MS);

  let offset, busy = false;
  for (;;) {
    let updates;
    try { updates = await getUpdates(offset, 30); }
    catch (e) { console.error("getUpdates 오류:", e.message); await sleep(3000); continue; }
    for (const u of updates) {
      offset = u.update_id + 1;
      const msg = u.message;
      if (!msg) continue;
      const text = (msg.text || msg.caption || "").trim();
      if (text === "/start" || text === "/help") { await sendMessage(msg.chat.id, HELP); continue; }
      if (busy) { await sendMessage(msg.chat.id, "⏳ 잠깐, 앞에 거 처리 중이야. 금방 끝나!"); continue; }
      busy = true;
      // "입력 중…" 표시(약 5초 유지되므로 4초마다 갱신) — 응답 느려도 살아있음을 보여줌
      sendChatAction(msg.chat.id, "typing");
      const typing = setInterval(() => sendChatAction(msg.chat.id, "typing"), 4000);
      try { await processMessage(msg); }
      catch (e) {
        // 답장 전송이 또 실패해도(네트워크 순단 등) 봇이 죽지 않게 삼킨다.
        try { await sendMessage(msg.chat.id, `⚠️ 오류: ${e.message}`); }
        catch (e2) { console.error("에러 안내 전송 실패:", e2.message); }
      }
      finally { clearInterval(typing); busy = false; }
    }
  }
}

// 직접 실행 시에만 봇 가동(테스트 import 시엔 main 안 돔)
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error("치명적 오류:", e.message); process.exitCode = 1; });
}
