// ElevenLabs 타임스탬프 TTS — 글자별 발화 시각을 받아 어절 단위 자막 청크로 묶는다.
// 자막이 대사와 어긋나지 않게(말하는 순간에 그 말이 뜨게) 하는 게 목적.
import "./config.js";
import { writeFileSync } from "node:fs";

const MODEL = process.env.ELEVENLABS_MODEL || "eleven_multilingual_v2";
const FETCH_TIMEOUT_MS = 30000;

// text → { mp3 저장, chunks: [{text, start, end}] }  (시각은 배속 적용 전 기준)
export async function ttsTimed(text, outMp3, { voiceId = process.env.ELEVENLABS_VOICE_ID || "21m00Tcm4TlvDq8ikWAM", wordsPerChunk = 5 } = {}) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error("ELEVENLABS_API_KEY 없음");

  // 타임아웃 없는 fetch 는 API 무응답 시 세그먼트 빌드 전체가 무기한 멈춘다 — 30초 제한.
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  let r;
  try {
    r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps`, {
      method: "POST",
      headers: { "xi-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({ text, model_id: MODEL }),
      signal: ctrl.signal,
    });
  } catch (e) {
    if (e.name === "AbortError") throw new Error(`ElevenLabs 요청 시간초과(${FETCH_TIMEOUT_MS / 1000}초)`);
    throw e;
  } finally {
    clearTimeout(timer);
  }
  if (!r.ok) throw new Error(`ElevenLabs ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const d = await r.json();

  writeFileSync(outMp3, Buffer.from(d.audio_base64, "base64"));

  const { characters: ch, character_start_times_seconds: st, character_end_times_seconds: et } = d.alignment;

  // 글자 → 어절(공백 기준)
  const words = [];
  let cur = null;
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i];
    if (c.trim() === "") { cur = null; continue; }
    if (!cur) {
      cur = { text: "", start: st[i], end: et[i] };
      words.push(cur);
    }
    cur.text += c;
    cur.end = et[i];
  }

  // 자막 청크 — 한 청크에 어절 5개까지, 남으면 균등하게 나눈다(끝에 한 어절만 떨어지지 않게).
  const nChunk = Math.max(1, Math.ceil(words.length / wordsPerChunk));
  const per = Math.ceil(words.length / nChunk);
  const chunks = [];
  for (let i = 0; i < words.length; i += per) {
    const grp = words.slice(i, i + per);
    chunks.push({
      text: grp.map((w) => w.text).join(" "),
      start: grp[0].start,
      end: grp[grp.length - 1].end,
    });
  }
  return { chunks, duration: et[et.length - 1] };
}
