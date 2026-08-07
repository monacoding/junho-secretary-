// 슬랙 채널 릴레이 — 형이 부서 채널에서 말하면 그 채널 담당(기자/디자이너/편집장)이 클로드로 답한다.
// 텔레그램의 한준호 릴레이(claude-telegram.js)와 같은 구조: 채널별 세션 유지 + 페르소나 주입.
//
// 채널 → 담당:
//   조선해양-최도현 → 최도현(shipbuilding) · 산업글로벌-오세진 → 오세진(industry)
//   테크ai-오윤성 → 오윤성(tech) · 쇼핑-최수진 → 최수진(living)
//   디자인-김하린 → 김하린(design) · 디테일프레스 → 편집장 남기훈(chief)
import "./config.js";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { ROOT } from "./config.js";
import { runClaudeText, WORKER_MODEL } from "./claude-agent.js";
import { getReporter, knowledgeForPrompt, stylebook, DESKS } from "./press-agents.js";
import { DESK_CHANNELS, PUBLISHED_FEED, OPS_CHANNEL, ADSALES_CHANNEL, postMessage, deleteMessage, channelNameById } from "./slack.js";
import { DESIGNER } from "./designer.js";

const SESS_TTL = Number(process.env.SLACK_RELAY_TTL_MS || 6 * 60 * 60 * 1000);
const sessPath = () => join(process.env.PRESS_DIR || join(ROOT, "press"), "relay", "sessions.json");

// 채널 이름 → 담당 에이전트 slug. 부서 방·디자인 방·발행 피드(편집장)만 응답한다.
export function agentForChannel(channelName) {
  const name = String(channelName || "");
  for (const [desk, ch] of Object.entries(DESK_CHANNELS)) if (ch === name) return DESKS[desk];
  if (name === DESIGNER.channel) return "design";
  if (name === OPS_CHANNEL) return "ops";
  if (name === ADSALES_CHANNEL) return "adsales";
  if (name === PUBLISHED_FEED) return "chief";
  return null;
}

function loadSessions() {
  try { return JSON.parse(readFileSync(sessPath(), "utf8")); } catch { return {}; }
}
function saveSessions(s) {
  mkdirSync(join(process.env.PRESS_DIR || join(ROOT, "press"), "relay"), { recursive: true });
  writeFileSync(sessPath(), JSON.stringify(s, null, 2));
}
// 채널별 세션: TTL 안이면 resume(맥락 유지), 아니면 새 session-id. (claude-telegram 과 동일 규칙)
function channelSession(channelId, now = new Date()) {
  const all = loadSessions();
  const cur = all[channelId];
  if (cur && now.getTime() - (cur.startedAt || 0) < SESS_TTL) return { resume: cur.id, all };
  // claude CLI 의 --session-id 는 UUID 여야 한다. 채널별로 UUID 를 발급해 다음 턴에 resume 한다.
  const id = randomUUID();
  all[channelId] = { id, startedAt: now.getTime() };
  return { sessionId: id, all };
}
// resume 하려던 세션이 사라졌을 때(claude CLI 재설치/세션 만료 등) 그 세션을 버린다.
function clearChannelSession(channelId) {
  const all = loadSessions();
  if (all[channelId]) { delete all[channelId]; saveSessions(all); }
}
// resume 실패 신호: stdout 비었고 "No conversation found" 류 에러. (claude-telegram 과 동일)
function isResumeMiss(r) {
  return r && !r.out && /No conversation found|session id/i.test(r.err || "");
}

// 담당 페르소나 + 지식을 시스템 프롬프트로 만든다. 여기에 "슬랙에서 사장(형)과 대화" 맥락을 덧댄다.
function personaFor(slug) {
  const rep = getReporter(slug);
  if (!rep) return null;
  const know = ["shipbuilding", "industry", "tech", "living"].includes(slug) ? knowledgeForPrompt(slug, { maxChars: 6000 }) : "";
  const relay = `\n\n[슬랙 대화]\n지금 너는 detail.press 편집국 슬랙에서 발행인(사장)과 직접 대화 중이다. 네 페르소나·호칭·말투 그대로 자연스럽게 답하라. 담당 분야 질문엔 아는 대로 답하고, 취재·기사 지시를 받으면 어떻게 하겠다고 답하라. 답은 슬랙 메시지에 맞게 간결하게. 마크다운 문법(**볼드**, ## 제목, 백틱, [링크](url))은 슬랙에서 깨져 보이니 절대 쓰지 말고 평문으로만 쓴다(발행인 지시 2026-07-23).`;
  // 편집국 준칙을 여기서도 앞에 붙인다 — 슬랙에서 답할 때만 매체 노선을 모르면
  // 형이 방향을 물었을 때 엉뚱한 소리를 한다.
  return stylebook() + rep.persona + know + relay;
}

// 슬랙은 **볼드**·## 제목·백틱을 렌더링하지 못해 그대로 노출된다(발행인 지시로 전면 제거).
// 모델이 지시를 어겨도 발신 직전에 걷어내는 최종 방어선.
export function stripMarkdown(text) {
  return String(text || "")
    .replace(/^#{1,6}\s+/gm, "")                 // ## 제목
    .replace(/\*\*([^*\n]+)\*\*/g, "$1")          // **볼드**
    .replace(/__([^_\n]+)__/g, "$1")              // __볼드__
    .replace(/```[a-z]*\n?([\s\S]*?)```/g, "$1")  // 코드 펜스
    .replace(/`([^`\n]+)`/g, "$1")                // 인라인 백틱
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, "$1 $2"); // [텍스트](링크)
}

// 봇 자신·다른 봇·시스템 메시지는 무시하고, 사람이 부서 채널에 남긴 말에만 응답한다.
export function shouldHandle(event, botUserId) {
  if (!event || event.type !== "message") return false;
  if (event.subtype) return false;             // channel_join·bot_message 등
  if (event.bot_id) return false;              // 봇이 쓴 글(취재 노트·출고 카드·발행 보고)
  if (event.user && event.user === botUserId) return false;
  if (!event.text || !event.text.trim()) return false;
  return true;
}

// 메시지 하나 처리: 담당 판별 → 클로드(페르소나) → 채널에 답.
export async function handleSlackMessage(event, { botUserId = null, deps = {}, now = new Date() } = {}) {
  if (!shouldHandle(event, botUserId)) return { ok: false, skip: true };
  const name = deps.channelName ? deps.channelName(event.channel) : await channelNameById(event.channel, { deps });
  const slug = agentForChannel(name);
  if (!slug) return { ok: false, skip: true };  // 릴레이 대상 채널이 아니다

  const system = (deps.personaFor || personaFor)(slug);
  if (!system) return { ok: false, skip: true };
  const rep = (deps.getReporter || getReporter)(slug);

  const send = deps.postMessage || postMessage;
  const del = deps.deleteMessage || deleteMessage;

  // 형이 말 건 즉시 "작성 중…" 임시 메시지를 담당자 얼굴로 올린다("받았고 쓰는 중" 신호).
  // 답이 오면 이 임시 메시지를 지우고 답을 새 메시지로 올린다 — chat.update 로 덮으면 슬랙이 알림을
  // 안 줘서, 형이 답 완성을 놓친다. 새 메시지여야 알림이 뜬다. 게시 실패하면 placeholder 없이 진행.
  let placeholderTs = null;
  try {
    const ph = await send({
      channel: event.channel, text: `✍️ ${rep?.name || "담당"} 작성 중…`,
      thread_ts: event.thread_ts || null, username: rep?.name, icon_url: rep?.avatarUrl,
    }, { deps });
    placeholderTs = ph?.ts || null;
  } catch { /* placeholder 실패는 치명적이지 않다 */ }

  let sess = channelSession(event.channel, now);
  const runText = deps.runText || runClaudeText;
  const callOnce = (s) => runText(event.text.trim(), {
    timeoutMs: deps.timeoutMs || 10 * 60 * 1000,
    appendSystemPrompt: system,
    // 모델은 담당자 설정(남기훈=fable-5, 기자=sonnet)을 따른다.
    model: deps.model || rep?.model || WORKER_MODEL,
    ...(s.resume ? { resume: s.resume } : { sessionId: s.sessionId }),
  });
  let r = await callOnce(sess);
  // resume 대상 세션이 사라졌으면 세션 버리고 새 세션으로 한 번 재시도.
  // (이게 없으면 그 채널은 담당자가 영원히 "답을 못 만들었어요" 만 반복한다.)
  if (sess.resume && isResumeMiss(r)) {
    console.log(`   ⚠️ resume 세션 유실(ch=${event.channel}) → 새 세션 재시도`);
    clearChannelSession(event.channel);
    sess = channelSession(event.channel, now);
    r = await callOnce(sess);
  }
  // 새 세션이었으면(발급) 저장해 다음 턴에 resume 한다.
  if (sess.sessionId) saveSessions(sess.all);

  // 사용량 한도·로그인 만료 같은 CLI 안내가 그대로 나가지 않게 부드럽게 바꾼다.
  const out = r && r.ok ? String(r.out || "") : "";
  let reply;
  if (/hit your session limit|usage limit|session limit|rate limit/i.test(out) || /hit your session limit|Not logged in|Invalid API key/i.test(r?.err || "")) {
    reply = `(${rep?.name || "담당"}: 지금 편집국이 잠깐 몰려서 답이 밀렸어요. 조금 뒤 다시 말씀 주세요.)`;
  } else {
    reply = out.trim() ? out : `(${rep?.name || "담당"}: 지금 답을 못 만들었어요. 다시 한 번 말씀해 주세요.)`;
    // 빈 답이면 원인을 로그에 남긴다. 이게 없으면 폴백 문구만 보이고 왜 실패했는지 알 길이 없다.
    if (!out.trim()) console.warn(`   ❌ 빈 응답(slug=${slug}) ok=${r?.ok} error=${r?.error || "-"} err=${String(r?.err || "").slice(0, 300)}`);
  }
  // "작성 중…" 임시 메시지를 먼저 지우고(있으면), 답을 새 메시지로 올린다 → 알림이 뜬다.
  if (placeholderTs) {
    try { await del({ channel: event.channel, ts: placeholderTs }, { deps }); }
    catch { /* 삭제 실패해도 답은 올린다(임시 메시지가 잔재로 남을 뿐) */ }
  }
  // 답은 그 기자 이름·얼굴로 뜬다("Demo App" 대신). chat:write.customize 필요.
  await send({
    channel: event.channel, text: stripMarkdown(reply).slice(0, 3500), thread_ts: event.thread_ts || null,
    username: rep?.name, icon_url: rep?.avatarUrl,
  }, { deps });
  return { ok: true, slug, reply };
}
