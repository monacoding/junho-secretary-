// ElevenLabs TTS — 텍스트를 자연스러운 사람 목소리 mp3 로.
// 사전: .env 에 ELEVENLABS_API_KEY. 목소리는 ELEVENLABS_VOICE_ID 로 교체 가능.
// 무료 say 폴백: 키 없으면 mac say 로 대체(파일럿용).
import "./config.js";
import { writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

// 시니어 건강 채널용 기본: 차분하고 따뜻한 내레이션 (Rachel). 형이 원하면 교체.
const DEFAULT_VOICE = process.env.ELEVENLABS_VOICE_ID || "21m00Tcm4TlvDq8ikWAM";
const MODEL = process.env.ELEVENLABS_MODEL || "eleven_multilingual_v2";

export function hasElevenLabs() {
  return !!process.env.ELEVENLABS_API_KEY;
}

// text → mp3 파일. 반환: 저장 경로.
export async function tts(text, outMp3, { voiceId = DEFAULT_VOICE } = {}) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) {
    // 폴백: mac say → aiff → (호출측에서 ffmpeg 변환)
    const aiff = outMp3.replace(/\.mp3$/, ".aiff");
    execFileSync("say", ["-v", "Samantha", "-r", "165", "-o", aiff, text]);
    return aiff;
  }
  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
    {
      method: "POST",
      headers: { "xi-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        model_id: MODEL,
        voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.0, use_speaker_boost: true },
      }),
    }
  );
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${await res.text()}`);
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(outMp3, buf);
  return outMp3;
}

// 사용 가능한 목소리 목록 조회 (형이 고르게)
export async function listVoices() {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error("ELEVENLABS_API_KEY 없음");
  const res = await fetch("https://api.elevenlabs.io/v1/voices", { headers: { "xi-api-key": key } });
  const data = await res.json();
  return (data.voices || []).map((v) => ({ id: v.voice_id, name: v.name, labels: v.labels }));
}

// CLI 테스트: node src/tts.js "안녕 형" out.mp3
if (import.meta.url === `file://${process.argv[1]}`) {
  const [text, out = "tts-test.mp3"] = process.argv.slice(2);
  if (process.argv[2] === "--voices") {
    listVoices().then((vs) => vs.forEach((v) => console.log(v.id, v.name, JSON.stringify(v.labels))));
  } else {
    tts(text || "Hello, this is a test of the senior health channel voice.", out)
      .then((p) => console.log("saved:", p, hasElevenLabs() ? "(ElevenLabs)" : "(mac say fallback)"))
      .catch((e) => { console.error(e.message); process.exit(1); });
  }
}
