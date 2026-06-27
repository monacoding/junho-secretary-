// 이미지 생성 에이전트 — 글 제목/주제로 대표 이미지를 만든다.
// 제공자: OpenAI Images API (OPENAI_API_KEY). 키가 없으면 비활성(이미지 생략).
//   .env:
//     OPENAI_API_KEY   이미지 생성용 키 (없으면 이미지 없이 발행)
//     IMAGE_MODEL      기본 gpt-image-1
//     IMAGE_SIZE       기본 1536x1024 (가로형 히어로)
import "./config.js";

const KEY = process.env.OPENAI_API_KEY || "";
const MODEL = process.env.IMAGE_MODEL || "gpt-image-1";
const SIZE = process.env.IMAGE_SIZE || "1536x1024";
// 이미지 끄기 스위치 — IMAGE_DISABLED=true 면 키가 있어도 이미지 생성 안 함(글만).
const DISABLED = /^(1|true|yes|on)$/i.test(process.env.IMAGE_DISABLED || "");

export function hasImageAgent() {
  return Boolean(KEY) && !DISABLED;
}

// 제목/카테고리로 깔끔한 에디토리얼 커버 이미지 프롬프트를 만든다.
// (모델이 한글 텍스트를 잘 못 그리므로 '글자 없는' 일러스트/사진풍을 요청)
export function coverPrompt({ title, category = "", hint = "" } = {}) {
  return [
    `Editorial blog cover image for an article.`,
    `Topic: ${title}.`,
    category ? `Category: ${category}.` : "",
    hint ? `Context: ${hint}.` : "",
    `Style: clean, modern, minimal, high-quality, soft lighting, tasteful color palette.`,
    `No text, no letters, no words, no watermark.`,
  ]
    .filter(Boolean)
    .join(" ");
}

// 이미지를 생성해 업로드용 객체로 반환. 실패/비활성 시 null.
export async function generateImage({ title, category = "", hint = "", prompt = "" } = {}) {
  if (!hasImageAgent()) return null;
  const body = {
    model: MODEL,
    prompt: prompt || coverPrompt({ title, category, hint }),
    size: SIZE,
    n: 1,
  };
  const res = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.error?.message || `이미지 생성 실패 (${res.status})`);
  }
  const item = json?.data?.[0] || {};
  let buffer;
  if (item.b64_json) {
    buffer = Buffer.from(item.b64_json, "base64");
  } else if (item.url) {
    const r = await fetch(item.url);
    if (!r.ok) throw new Error(`이미지 다운로드 실패 (${r.status})`);
    buffer = Buffer.from(await r.arrayBuffer());
  } else {
    throw new Error("이미지 응답에 데이터가 없습니다.");
  }
  return { buffer, filename: "cover.png", mimeType: "image/png" };
}
