// detail.press 편집국 디자이너 — 기자가 요청하면 기사 커버 이미지를 만들거나 찾아 준다.
//
// 흐름(기자 → 디자이너, 각 기자가 필요할 때 호출):
//   ① 기자가 requestImage() 로 "이 기사에 이런 커버가 필요하다" 를 디자인 채널에 올린다
//   ② 디자이너(김하린)가 이미지를 만들거나(OpenAI) 찾아서(Pexels) 확보
//   ③ WordPress 미디어에 올려 URL 을 얻고, 그 URL 을 디자인 채널에 게시(형이 슬랙에서 본다)
//   ④ { url, mediaId } 를 돌려줘 기사 대표 이미지로 붙는다
//
// "만들기" 는 OPENAI_API_KEY 가 있을 때, 없으면 "찾기"(Pexels)로 자동 폴백한다.
// (grok·higgsfield 는 자동 노드 루프에서 부르기 어렵다 — grok 은 무거운 파이프라인, higgsfield 는 MCP 라
//  이 프로세스가 아니라 클로드 세션에만 붙는다. 그래서 HTTP 로 되는 두 경로만 쓴다.)
import "./config.js";
import { generateImage, hasImageAgent } from "./image-agent.js";
import { runClaudeJson, WORKER_MODEL } from "./claude-agent.js";
import { uploadMedia } from "./wpapi.js";
import { say } from "./slack.js";
import { identityOf } from "./press-agents.js";

export const DESIGNER = { slug: "design", name: "김하린", channel: process.env.SLACK_CH_DESIGN || "디자인-김하린" };

const PEXELS_KEY = process.env.PEXELS_API_KEY || "";

// 요청 문구에서 검색어(영문)를 고른다. 조선·산업·테크·쇼핑 공통으로 쓰는 넓은 사전.
const PHOTO_QUERIES = [
  [/LNG|메탄|화물창|멤브레인|tanker/i, "lng tanker ship"],
  [/암모니아|메탄올|수소|연료|ammonia|hydrogen/i, "fuel tanker port"],
  [/컨테이너|container|박스선/i, "container ship port"],
  [/조선|조선소|건조|shipyard|newbuild/i, "shipyard crane"],
  [/해양|offshore|시추|FPSO|풍력/i, "offshore platform sea"],
  [/방산|무기|미사일|국방|defense/i, "defense technology"],
  [/배터리|이차전지|battery/i, "battery factory"],
  [/반도체|칩|semiconductor|chip/i, "semiconductor chip"],
  [/자동차|전기차|EV|모빌리티/i, "electric car factory"],
  [/AI|인공지능|반도체|데이터센터|클라우드/i, "artificial intelligence data center"],
  [/에너지|전력|원전|태양광|energy/i, "energy power plant"],
];
export function photoQuery(brief = "", title = "") {
  const text = `${title} ${brief}`;
  for (const [re, q] of PHOTO_QUERIES) if (re.test(text)) return q;
  return "business industry";
}

// 제목·리드로 스톡 검색어 후보(영문, 구체적인 것부터)를 claude 로 뽑는다.
// 실패하면 정규식 사전 한 개로 폴백 — 사전 기본값은 항상 마지막 안전망으로 붙인다.
export async function photoQueries({ title = "", brief = "", desk = "" } = {}, { deps = {} } = {}) {
  const fallback = photoQuery(brief, title);
  const ask = deps.photoQueriesImpl || runClaudeJson;
  const prompt =
    `뉴스 기사 커버용 스톡사진(Pexels) 검색어를 골라라.\n` +
    `기사 제목: ${title}\n리드: ${brief}\n부서: ${desk}\n` +
    `실제 스톡 사이트에 사진이 많을 법한 일반적 피사체로, 구체적인 것부터 영어 검색어 3개.\n` +
    `JSON 배열로만 답하라. 예: ["container ship port", "shipyard crane", "cargo logistics"]`;
  let list = [];
  try {
    const r = await ask(prompt, { model: WORKER_MODEL, timeoutMs: 90000 });
    if (r?.ok && Array.isArray(r.data)) list = r.data.filter((q) => typeof q === "string" && q.trim()).slice(0, 3);
  } catch { /* claude 실패 → 사전 폴백만 */ }
  if (!list.includes(fallback)) list.push(fallback);
  return list;
}

// Pexels 스톡에서 한 장 찾아 온다(찾기). 실패하면 null — 사유는 trace 배열에 남긴다(조용한 실패 금지).
export async function findStockPhoto(query, { fetchImpl = fetch, seed = 0, trace = [] } = {}) {
  const note = (why) => trace.push(`“${query}”: ${why}`);
  if (!PEXELS_KEY) { note("PEXELS_API_KEY 없음"); return null; }
  try {
    const res = await fetchImpl(
      `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=15&orientation=landscape&size=large`,
      { headers: { Authorization: PEXELS_KEY }, signal: AbortSignal.timeout(15000) },
    );
    if (!res.ok) { note(`검색 실패 HTTP ${res.status}`); return null; }
    const photos = (await res.json()).photos || [];
    if (!photos.length) { note("검색 결과 0장"); return null; }
    const hit = photos[seed % Math.min(photos.length, 10)] || photos[0];
    const src = hit?.src?.large;
    if (!src) { note("원본 URL 없음"); return null; }
    const img = await fetchImpl(src, { signal: AbortSignal.timeout(20000) });
    if (!img.ok) { note(`다운로드 실패 HTTP ${img.status}`); return null; }
    return { buffer: Buffer.from(await img.arrayBuffer()), filename: `cover-${Date.now()}.jpg`, mimeType: "image/jpeg", source: "stock", credit: hit.photographer, query };
  } catch (e) { note(e.message); return null; }
}

// 만들거나 찾는다 — OPENAI 있으면 생성, 없으면 스톡에서 검색어 후보를 차례로 시도.
// 실패 시 null 대신 { trace }(buffer 없음)를 돌려줘 호출자가 사유를 보고할 수 있게 한다.
export async function makeOrFind({ title = "", brief = "", desk = "" } = {}, { deps = {} } = {}) {
  if (deps.makeOrFindImpl) return deps.makeOrFindImpl({ title, brief, desk });
  const trace = [];
  if (hasImageAgent()) {
    try {
      const img = await generateImage({ title, category: desk, hint: brief });
      if (img?.buffer) return { ...img, source: "generated" };
    } catch (e) { trace.push(`생성 실패: ${e.message}`); console.warn(`⚠️ 이미지 생성 실패, 찾기로 폴백: ${e.message}`); }
  }
  for (const q of await photoQueries({ title, brief, desk }, { deps })) {
    const img = await findStockPhoto(q, { seed: title.length, trace });
    if (img) return img;
  }
  return { trace };
}

// 기자 → 디자이너 요청. 디자인 채널에 요청·결과를 남기고, 대표 이미지 정보를 돌려준다.
export async function requestImage({ from = "기자", desk = "", title = "", brief = "", deps = {} } = {}) {
  const ch = DESIGNER.channel;
  await say(ch, `🎨 [${desk}] ${from} → 디자이너 ${DESIGNER.name}\n요청: “${title}” 커버 이미지\n${brief ? `주문: ${brief}` : ""}`, { deps, ...identityOf(DESIGNER.slug) });

  const img = await makeOrFind({ title, brief, desk }, { deps });
  if (!img?.buffer) {
    const why = (img?.trace || []).join(" · ") || "원인 불명";
    console.warn(`⚠️ 디자이너 이미지 실패 — “${title}” | ${why}`);
    await say(ch, `⚠️ 이미지를 못 구했어 — ${why}\n이 기사는 사진 없이 나가.`, { deps, ...identityOf(DESIGNER.slug) });
    return { ok: false, reason: why };
  }

  // WordPress 미디어에 올려 URL 을 얻는다 — 슬랙에 URL 을 던지면 미리보기로 펼쳐져 형이 바로 본다.
  let uploaded = null;
  try { uploaded = await (deps.uploadMediaImpl || uploadMedia)(img); }
  catch (e) { await say(ch, `⚠️ 이미지는 구했는데 업로드 실패 — ${e.message}`, { deps, ...identityOf(DESIGNER.slug) }); return { ok: false }; }

  const tag = img.source === "generated" ? "🖌️ 생성" : `🔎 스톡에서 찾음(“${img.query || ""}”)`;
  await say(ch, `✅ 납품 (${tag}) — “${title}”\n${uploaded.url}`, { deps, ...identityOf(DESIGNER.slug) });
  return { ok: true, url: uploaded.url, mediaId: uploaded.id, source: img.source };
}
