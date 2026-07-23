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
import { getReporter, knowledgeForPrompt, DESKS } from "./press-agents.js";
import { DESK_CHANNELS, PUBLISHED_FEED, postMessage, channelNameById } from "./slack.js";
import { DESIGNER } from "./designer.js";

const SESS_TTL = Number(process.env.SLACK_RELAY_TTL_MS || 6 * 60 * 60 * 1000);
const sessPath = () => join(process.env.PRESS_DIR || join(ROOT, "press"), "relay", "sessions.json");

// 채널 이름 → 담당 에이전트 slug. 부서 방·디자인 방·발행 피드(편집장)만 응답한다.
export function agentForChannel(channelName) {
  const name = String(channelName || "");
  for (const [desk, ch] of Object.entries(DESK_CHANNELS)) if (ch === name) return DESKS[desk];
  if (name === DESIGNER.channel) return "design";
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

// 담당 페르소나 + 지식을 시스템 프롬프트로 만든다. 여기에 "슬랙에서 사장(형)과 대화" 맥락을 덧댄다.
function personaFor(slug) {
  const rep = getReporter(slug);
  if (!rep) return null;
  const know = ["shipbuilding", "industry", "tech", "living"].includes(slug) ? knowledgeForPrompt(slug, { maxChars: 6000 }) : "";
  const relay = `\n\n[슬랙 대화]\n지금 너는 detail.press 편집국 슬랙에서 발행인(사장)과 직접 대화 중이다. 네 페르소나·호칭·말투 그대로 자연스럽게 답하라. 담당 분야 질문엔 아는 대로 답하고, 취재·기사 지시를 받으면 어떻게 하겠다고 답하라. 답은 슬랙 메시지에 맞게 간결하게.`;
  return rep.persona + know + relay;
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

  const sess = channelSession(event.channel, now);
  const runText = deps.runText || runClaudeText;
  const r = await runText(event.text.trim(), {
    timeoutMs: deps.timeoutMs || 10 * 60 * 1000,
    appendSystemPrompt: system,
    // 모델은 담당자 설정(남기훈=fable-5, 기자=sonnet)을 따른다.
    model: deps.model || rep?.model || WORKER_MODEL,
    ...(sess.resume ? { resume: sess.resume } : { sessionId: sess.sessionId }),
  });
  // 새 세션이었으면(발급) 저장해 다음 턴에 resume 한다.
  if (sess.sessionId) saveSessions(sess.all);

  // 사용량 한도·로그인 만료 같은 CLI 안내가 그대로 나가지 않게 부드럽게 바꾼다.
  const out = r && r.ok ? String(r.out || "") : "";
  let reply;
  if (/hit your session limit|usage limit|session limit|rate limit/i.test(out) || /hit your session limit|Not logged in|Invalid API key/i.test(r?.err || "")) {
    reply = `(${rep?.name || "담당"}: 지금 편집국이 잠깐 몰려서 답이 밀렸어요. 조금 뒤 다시 말씀 주세요.)`;
  } else {
    reply = out.trim() ? out : `(${rep?.name || "담당"}: 지금 답을 못 만들었어요. 다시 한 번 말씀해 주세요.)`;
  }
  const send = deps.postMessage || postMessage;
  // 답은 그 기자 이름·얼굴로 뜬다("Demo App" 대신). chat:write.customize 필요.
  await send({
    channel: event.channel, text: reply.slice(0, 3500), thread_ts: event.thread_ts || null,
    username: rep?.name, icon_url: rep?.avatarUrl,
  }, { deps });
  return { ok: true, slug, reply };
}
