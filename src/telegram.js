// Telegram Bot API 클라이언트 (외부 의존성 없이 fetch 사용).
// 문서: https://core.telegram.org/bots/api
import { config } from "./config.js";
import { sleep } from "./util.js";

const api = (method) =>
  `https://api.telegram.org/bot${config.telegramBotToken}/${method}`;

async function call(method, params = {}) {
  // 네트워크 순단(fetch failed)은 일시적 — backoff 로 몇 번 재시도한다.
  // 단, 텔레그램 앱 레벨 오류(json.ok=false, 예: chat not found)는 재시도하지 않고 그대로 던진다.
  // fetch 에 Abort 가 없으면 롱폴링/전송이 영원히 걸려 봇이 답을 안 하게 된다.
  const isPoll = method === "getUpdates";
  const timeoutMs = isPoll
    ? (Number(params.timeout || 30) + 15) * 1000
    : Number(process.env.TELEGRAM_FETCH_TIMEOUT_MS || 20000);
  const backoffs = isPoll ? [1000] : [500, 1500, 3000];
  let lastErr;
  for (let attempt = 0; attempt <= backoffs.length; attempt++) {
    let res;
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), timeoutMs);
    try {
      res = await fetch(api(method), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
        signal: ac.signal,
      });
    } catch (e) {
      const msg = e.name === "AbortError" ? "시간 초과" : e.message;
      lastErr = e;
      if (attempt < backoffs.length) { await sleep(backoffs[attempt]); continue; }
      throw new Error(`Telegram ${method} 네트워크 오류: ${msg}`);
    } finally {
      clearTimeout(timer);
    }
    const json = await res.json().catch(() => ({}));
    if (!json.ok) {
      throw new Error(`Telegram ${method} 오류: ${json.description || res.status}`);
    }
    return json.result;
  }
  throw lastErr; // 도달 불가(방어)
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

// 파일(문서) 보내기 — multipart 업로드. node 내장 FormData/Blob 사용.
export async function sendDocument(chatId, { buffer, filename = "file.pdf", caption = "", mimeType = "application/pdf" }) {
  const form = new FormData();
  form.append("chat_id", String(chatId));
  if (caption) form.append("caption", caption.slice(0, 1024));
  form.append("document", new Blob([buffer], { type: mimeType }), filename);
  const res = await fetch(api("sendDocument"), { method: "POST", body: form });
  const json = await res.json().catch(() => ({}));
  if (!json.ok) throw new Error(`Telegram sendDocument 오류: ${json.description || res.status}`);
  return json.result;
}

// 사진 보내기 — 폰에서 바로 미리보기가 뜨는 이미지 전송(스크린샷 등). multipart 업로드.
export async function sendPhoto(chatId, { buffer, filename = "photo.png", caption = "", mimeType = "image/png" }) {
  const form = new FormData();
  form.append("chat_id", String(chatId));
  if (caption) form.append("caption", caption.slice(0, 1024));
  form.append("photo", new Blob([buffer], { type: mimeType }), filename);
  const res = await fetch(api("sendPhoto"), { method: "POST", body: form });
  const json = await res.json().catch(() => ({}));
  if (!json.ok) throw new Error(`Telegram sendPhoto 오류: ${json.description || res.status}`);
  return json.result;
}

// 긴 텍스트를 텔레그램 길이 한도에 맞춰 청크로 나눠 순차 전송.
// (여러 배치/브리핑 모듈이 각자 재구현하던 sendLong 을 통합)
export async function sendLong(chatId, text, { limit = 4000, extra = {} } = {}) {
  const s = String(text || "");
  for (let i = 0; i < s.length; i += limit) {
    await sendMessage(chatId, s.slice(i, i + limit), extra);
  }
}

// "입력 중…" 표시 (best-effort, 실패 무시). 약 5초간 표시됨.
export function sendChatAction(chatId, action = "typing") {
  return call("sendChatAction", { chat_id: chatId, action }).catch(() => {});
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
