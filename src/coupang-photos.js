// 쿠팡 상품 글에 곁들일 상황 사진 — Pexels 무료 스톡에서 상품 맥락에 맞는 컷을 고른다.
// 쿠팡 API 는 상품당 사진을 1장(productImage)만 주기 때문에, 본문을 사진으로 채우려면
// 상황컷이 따로 필요하다. 상품 사진이 아니라는 건 캡션으로 분명히 밝힌다.
import { runClaudeJson, WORKER_MODEL } from "./claude-agent.js";

const PEXELS_KEY = process.env.PEXELS_API_KEY || "";

export function hasStockPhotos() {
  return Boolean(PEXELS_KEY);
}

// 상품명 → Pexels 에서 잘 먹히는 영문 검색어. 실패하면 빈 배열(사진 없이 진행).
async function stockQueries(productName, count) {
  const r = await runClaudeJson(
    [
      `한국 쇼핑 블로그 글에 넣을 상황 사진을 무료 스톡(Pexels)에서 찾으려고 해.`,
      `상품: ${productName}`,
      "",
      `이 상품을 쓰는 장면·상황을 담을 영어 검색어 ${count}개를 만들어. 조건:`,
      "- 상품 클로즈업이 아니라 '쓰는 상황'(장소, 계절, 행동)을 노리는 검색어",
      "- 2~3단어의 흔한 표현으로 (스톡에 결과가 실제로 있어야 함)",
      "- 서로 다른 장면이 나오게 겹치지 않게",
      "",
      'JSON 만 출력해. {"queries":["...","..."]}',
    ].join("\n"),
    { timeoutMs: 120000, model: WORKER_MODEL }
  );
  const q = r.ok && Array.isArray(r.data?.queries) ? r.data.queries : [];
  return q.filter((s) => typeof s === "string" && s.trim()).slice(0, count);
}

async function searchPexels(query, exclude) {
  const url =
    `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}` +
    `&per_page=15&orientation=landscape&size=medium`;
  const res = await fetch(url, { headers: { Authorization: PEXELS_KEY } });
  if (!res.ok) return null;
  const data = await res.json();
  const hit = (data.photos || []).find((p) => !exclude.has(p.id));
  if (!hit) return null;
  exclude.add(hit.id);
  return {
    url: hit.src?.large || hit.src?.medium,
    alt: hit.alt || query,
    photographer: hit.photographer || "",
    query,
  };
}

// 상품 맥락에 맞는 상황 사진 최대 count 장. 어떤 단계가 실패해도 빈 배열로 삼킨다.
export async function stockPhotos(productName, count = 3) {
  if (!hasStockPhotos()) return [];
  try {
    const queries = await stockQueries(productName, count);
    if (!queries.length) return [];
    const seen = new Set();
    const out = [];
    for (const q of queries) {
      const photo = await searchPexels(q, seen);
      if (photo?.url) out.push(photo);
      if (out.length >= count) break;
    }
    return out;
  } catch {
    return [];
  }
}
