// Elsevier(ScienceDirect / Scopus) API 클라이언트.
// dev.elsevier.com 에서 무료 발급한 API Key 를 .env 의 ELSEVIER_API_KEY 에 넣으면 동작.
// 기관(한화오션) 네트워크/토큰이 있으면 ELSEVIER_INST_TOKEN 으로 전문(full-text)·초록 접근 범위가 넓어짐.
//
// 제공 함수:
//   searchScienceDirect(query, opts)  → ScienceDirect 논문 검색 (PUT)
//   searchScopus(query, opts)         → Scopus 검색 (GET, 인용수 포함)
//   getAbstract(doi)                  → DOI 로 초록 본문
import "./config.js";

const API_KEY = process.env.ELSEVIER_API_KEY || "";
const INST_TOKEN = process.env.ELSEVIER_INST_TOKEN || "";
const BASE = "https://api.elsevier.com/content";

export function hasKey() {
  return Boolean(API_KEY);
}

function headers(extra = {}) {
  const h = {
    "X-ELS-APIKey": API_KEY,
    Accept: "application/json",
    ...extra,
  };
  if (INST_TOKEN) h["X-ELS-Insttoken"] = INST_TOKEN;
  return h;
}

function ensureKey() {
  if (!API_KEY) {
    throw new Error(
      "ELSEVIER_API_KEY 가 없어. https://dev.elsevier.com 에서 무료 발급 후 .env 에 넣어줘."
    );
  }
}

// ── ScienceDirect 검색 (PUT, JSON body) ───────────────────────────────
// opts: { count=10, offset=0, sortBy="relevance"|"date", year }
export async function searchScienceDirect(query, opts = {}) {
  ensureKey();
  const { count = 10, offset = 0, sortBy = "relevance", year } = opts;
  const body = {
    qs: query,
    display: { show: Math.min(count, 100), offset, sortBy },
  };
  if (year) body.date = String(year); // 예: "2020-2026"

  const res = await fetch(`${BASE}/search/sciencedirect`, {
    method: "PUT",
    headers: headers({ "Content-Type": "application/json" }),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`ScienceDirect 검색 실패 ${res.status}: ${t.slice(0, 200)}`);
  }
  const data = await res.json();
  const results = data.results || [];
  return results.map((r) => ({
    title: (r.title || "").trim(),
    authors: (r.authors || []).map((a) => a.name).filter(Boolean),
    journal: r.sourceTitle || "",
    date: r.publicationDate || "",
    doi: r.doi || "",
    url: r.uri || (r.doi ? `https://doi.org/${r.doi}` : ""),
    pages: r.pages?.first ? `${r.pages.first}-${r.pages.last || ""}` : "",
  }));
}

// ── Scopus 검색 (GET) — 인용수·연도 메타가 더 풍부 ────────────────────
// opts: { count=10, start=0, sortBy="relevancy"|"-citedby-count" }
export async function searchScopus(query, opts = {}) {
  ensureKey();
  const { count = 10, start = 0, sortBy = "relevancy" } = opts;
  const params = new URLSearchParams({
    query,
    count: String(Math.min(count, 25)),
    start: String(start),
    sort: sortBy,
  });
  const res = await fetch(`${BASE}/search/scopus?${params}`, {
    headers: headers(),
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`Scopus 검색 실패 ${res.status}: ${t.slice(0, 200)}`);
  }
  const data = await res.json();
  const entries = data["search-results"]?.entry || [];
  return entries.map((e) => ({
    title: (e["dc:title"] || "").trim(),
    authors: e["dc:creator"] || "",
    journal: e["prism:publicationName"] || "",
    date: e["prism:coverDate"] || "",
    doi: e["prism:doi"] || "",
    url: e["prism:doi"] ? `https://doi.org/${e["prism:doi"]}` : "",
    citedBy: Number(e["citedby-count"] || 0),
  }));
}

// ── 초록 가져오기 (Abstract Retrieval, DOI 기준) ──────────────────────
// 기관 토큰이 없으면 일부 저널은 막힐 수 있음(그땐 null 반환).
export async function getAbstract(doi) {
  ensureKey();
  if (!doi) return null;
  const res = await fetch(`${BASE}/abstract/doi/${encodeURIComponent(doi)}`, {
    headers: headers(),
  });
  if (!res.ok) return null;
  const data = await res.json();
  const core = data["abstracts-retrieval-response"]?.coredata || {};
  let desc = core["dc:description"];
  // Abstract Retrieval 이 초록을 안 주는 저널이 있다(구형 Solar Energy Materials 등).
  // 같은 논문도 Article Retrieval 쪽에는 dc:description 이 들어 있어서, 그쪽으로 한 번 더 물어본다.
  // (예전엔 여기서 null 을 뱉고 끝나 "초록 접근 불가"로 오판했다 — 실제로는 받을 수 있었다.)
  if (!desc) {
    const alt = await fetch(`${BASE}/article/doi/${encodeURIComponent(doi)}`, { headers: headers() });
    if (alt.ok) {
      const aj = await alt.json();
      desc = aj["full-text-retrieval-response"]?.coredata?.["dc:description"];
    }
  }
  if (!desc) return null;
  // dc:description 은 문자열이거나 { para } 구조일 수 있음
  if (typeof desc === "string") return desc.trim();
  const para = desc?.abstract?.ce$para || desc?.para;
  return (typeof para === "string" ? para : JSON.stringify(para)).trim();
}
