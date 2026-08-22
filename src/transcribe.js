// 음성 → 텍스트(STT). OpenAI 호환 transcription API 를 fetch 멀티파트로 호출(외부 의존성 0).
//  - 키: STT_API_KEY > OPENAI_API_KEY > GROQ_API_KEY
//  - 엔드포인트: STT_BASE_URL (기본 https://api.openai.com/v1) → Groq 면 https://api.groq.com/openai/v1
//  - 모델: STT_MODEL (기본 whisper-1), 언어 힌트: STT_LANG (기본 ko)
// Node 18+ 의 전역 fetch/FormData/Blob 사용.
import { USER_CALL } from "./config.js";

export function sttKey() {
  return process.env.STT_API_KEY || process.env.OPENAI_API_KEY || process.env.GROQ_API_KEY || "";
}

// STT API 가 허용하는 확장자. 텔레그램 음성은 .oga 로 와서 거부되므로 보정 필요.
const MIME_EXT = {
  "audio/ogg": "ogg", "audio/opus": "ogg", "audio/oga": "ogg",
  "audio/mpeg": "mp3", "audio/mp3": "mp3",
  "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/m4a": "m4a",
  "audio/wav": "wav", "audio/x-wav": "wav",
  "audio/webm": "webm", "audio/flac": "flac", "video/mp4": "mp4",
};
const ALLOWED_EXT = /\.(flac|mp3|mp4|mpeg|mpga|m4a|ogg|opus|wav|webm)$/i;

// 텔레그램 미디어(voice/audio/video_note) → STT가 받아주는 파일명.
export function audioFilename(media = {}) {
  if (media.file_name && ALLOWED_EXT.test(media.file_name)) return media.file_name;
  const ext = MIME_EXT[(media.mime_type || "").toLowerCase()] || "ogg"; // 보이스 기본 ogg
  return `audio.${ext}`;
}
export function hasSTT() {
  return !!sttKey();
}

const NO_KEY_MSG = `${USER_CALL}, 음성 받았어! 🎙️ 근데 받아쓰기 키가 아직 없어 — .env 에 OPENAI_API_KEY(또는 GROQ_API_KEY) 넣어주면 바로 알아들을게.`;

// 오디오 버퍼 → 텍스트. 반환: {ok, text, message}
export async function transcribeAudio(buffer, { filename = "voice.ogg", mimeType = "audio/ogg", deps = {} } = {}) {
  const key = sttKey();
  if (!key) return { ok: false, message: NO_KEY_MSG };
  const base = (process.env.STT_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.STT_MODEL || "whisper-1";
  const lang = process.env.STT_LANG || "ko";
  const fetchImpl = deps.fetchImpl || fetch;

  const form = new FormData();
  form.append("file", new Blob([buffer], { type: mimeType }), filename);
  form.append("model", model);
  if (lang) form.append("language", lang);

  try {
    const res = await fetchImpl(`${base}/audio/transcriptions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` }, // FormData 면 Content-Type 은 자동(boundary 포함)
      body: form,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, message: `${USER_CALL}, 받아쓰기 실패(${res.status})${json.error?.message ? `: ${json.error.message}` : ""} 😢` };
    const text = (json.text || "").trim();
    if (!text) return { ok: false, message: `${USER_CALL}, 음성에서 말을 못 알아들었어. 다시 또렷하게 보내줄래?` };
    return { ok: true, text };
  } catch (e) {
    return { ok: false, message: `${USER_CALL}, 음성 처리 중 막혔어: ${e.message}` };
  }
}

// 오디오 버퍼 → 단어별 타임스탬프 포함 받아쓰기(자막 싱크 검수용). 반환: {ok, text, words, segments, message}
export async function transcribeAudioTimed(buffer, { filename = "audio.mp3", mimeType = "audio/mpeg", deps = {} } = {}) {
  const key = sttKey();
  if (!key) return { ok: false, message: NO_KEY_MSG };
  const base = (process.env.STT_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.STT_MODEL || "whisper-1";
  const lang = process.env.STT_LANG || "ko";
  const fetchImpl = deps.fetchImpl || fetch;

  const form = new FormData();
  form.append("file", new Blob([buffer], { type: mimeType }), filename);
  form.append("model", model);
  if (lang) form.append("language", lang);
  form.append("response_format", "verbose_json");
  form.append("timestamp_granularities[]", "word");

  try {
    const res = await fetchImpl(`${base}/audio/transcriptions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` },
      body: form,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, message: `받아쓰기 실패(${res.status})${json.error?.message ? `: ${json.error.message}` : ""}` };
    const text = (json.text || "").trim();
    if (!text) return { ok: false, message: "음성에서 말을 못 알아들었어." };
    return { ok: true, text, words: json.words || [], segments: json.segments || [] };
  } catch (e) {
    return { ok: false, message: `음성 처리 중 막혔어: ${e.message}` };
  }
}
