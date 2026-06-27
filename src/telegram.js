// Telegram Bot API 클라이언트 (외부 의존성 없이 fetch 사용).
// 문서: https://core.telegram.org/bots/api
import { config } from "./config.js";

const api = (method) =>
  `https://api.telegram.org/bot${config.telegramBotToken}/${method}`;

async function call(method, params = {}) {
  const res = await fetch(api(method), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  const json = await res.json().catch(() => ({}));
  if (!json.ok) {
    throw new Error(`Telegram ${method} 오류: ${json.description || res.status}`);
  }
  return json.result;
}

// 봇 정보 확인 (시작 시 토큰 유효성 검증용)
export function getMe() {
  return call("getMe");
}

// 롱폴링으로 업데이트 가져오기.
export function getUpdates(offset, timeout = 30) {
  return call("getUpdates", { offset, timeout, allowed_updates: ["message"] });
}

// 메시지 보내기 (기본 평문)
export function sendMessage(chatId, text, extra = {}) {
  return call("sendMessage", {
    chat_id: chatId,
    text: text.slice(0, 4096), // 텔레그램 메시지 길이 제한
    disable_web_page_preview: true,
    ...extra,
  });
}

// 파일 메타데이터 조회 (file_path 획득).
export function getFile(fileId) {
  return call("getFile", { file_id: fileId });
}

// 텔레그램 서버에서 파일을 내려받아 Buffer 로 반환.
export async function downloadFile(filePath) {
  const url = `https://api.telegram.org/file/bot${config.telegramBotToken}/${filePath}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`파일 다운로드 실패 (${res.status})`);
  return Buffer.from(await res.arrayBuffer());
}
