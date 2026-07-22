// transcribe(STT) 단위 테스트 — fetch 주입, 네트워크 없음.
import { test } from "node:test";
import assert from "node:assert/strict";

const T = await import("../src/transcribe.js");

test("audioFilename: 텔레그램 보이스(.oga/opus) → .ogg 로 보정", () => {
  assert.equal(T.audioFilename({ mime_type: "audio/ogg" }), "audio.ogg");   // 보이스
  assert.equal(T.audioFilename({ mime_type: "audio/opus" }), "audio.ogg");
  assert.equal(T.audioFilename({ mime_type: "video/mp4" }), "audio.mp4");    // video_note
  assert.equal(T.audioFilename({ file_name: "memo.m4a" }), "memo.m4a");      // 허용 확장자는 유지
  assert.equal(T.audioFilename({ file_name: "bad.oga" }), "audio.ogg");      // 비허용 확장자는 보정
  assert.equal(T.audioFilename({}), "audio.ogg");                            // 기본
});

test("transcribeAudio: 키 없으면 안내 메시지", async () => {
  const saved = [process.env.STT_API_KEY, process.env.OPENAI_API_KEY, process.env.GROQ_API_KEY];
  delete process.env.STT_API_KEY; delete process.env.OPENAI_API_KEY; delete process.env.GROQ_API_KEY;
  const r = await T.transcribeAudio(Buffer.from("x"));
  assert.equal(r.ok, false);
  assert.match(r.message, /받아쓰기 키/);
  [process.env.STT_API_KEY, process.env.OPENAI_API_KEY, process.env.GROQ_API_KEY] = saved;
});

test("transcribeAudio: 성공(주입 fetch)", async () => {
  process.env.STT_API_KEY = "sk-test";
  let gotAuth = null;
  const fetchImpl = async (url, opts) => {
    gotAuth = opts.headers.Authorization;
    assert.match(url, /audio\/transcriptions$/);
    return { ok: true, json: async () => ({ text: "오늘 브리핑 해줘" }) };
  };
  const r = await T.transcribeAudio(Buffer.from("oggdata"), { deps: { fetchImpl } });
  assert.equal(r.ok, true);
  assert.equal(r.text, "오늘 브리핑 해줘");
  assert.equal(gotAuth, "Bearer sk-test");
  delete process.env.STT_API_KEY;
});

test("transcribeAudio: API 오류 → 실패 메시지", async () => {
  process.env.STT_API_KEY = "sk-test";
  const fetchImpl = async () => ({ ok: false, status: 401, json: async () => ({ error: { message: "bad key" } }) });
  const r = await T.transcribeAudio(Buffer.from("x"), { deps: { fetchImpl } });
  assert.equal(r.ok, false);
  assert.match(r.message, /401|받아쓰기 실패/);
  delete process.env.STT_API_KEY;
});
