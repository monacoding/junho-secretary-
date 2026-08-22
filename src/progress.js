// 에이전트·지휘자 작업의 "진행 과정"을 텔레그램으로 실시간 중계한다.
// 폰에서 최종 결과만이 아니라 "지금 누가 뭘 하는 중"을 관전하려는 용도(2026-07-10 형 요청).
// 원칙: fire-and-forget — 진행 알림이 실패/지연돼도 본 작업을 절대 막지 않는다.
// 스위치: AGENT_PROGRESS=0 이면 끔(기본 켜짐).
// 대상: SECRETARY_PUSH_CHAT_IDS 우선, 없으면 TELEGRAM_ALLOWED_CHAT_IDS.
import { sendMessage } from "./telegram.js";
import { config } from "./config.js";

function targets() {
  return config.pushChatIds.length ? config.pushChatIds : config.telegramAllowedChatIds;
}

export function progressEnabled() {
  return process.env.AGENT_PROGRESS !== "0" && targets().length > 0;
}

// 진행 한 줄 push. await 하지 않아도 되도록 항상 resolve 되는 Promise 를 반환한다.
export function notifyProgress(text) {
  if (!progressEnabled()) return Promise.resolve();
  const msg = String(text || "").trim().slice(0, 800);
  if (!msg) return Promise.resolve();
  return Promise.all(targets().map((id) => sendMessage(id, msg).catch(() => {}))).then(() => {});
}
