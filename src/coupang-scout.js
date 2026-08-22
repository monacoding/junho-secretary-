// 쿠팡 상품 자동 선정기 — 웹으로 "지금 뭐가 팔리나"를 조사해 후보를 모으고 1개를 고른다.
// 흐름: 트렌드 조사(WebSearch) → 후보 수집(골드박스+키워드검색+카테고리베스트) → claude 판단.
// 실패해도 루프가 멈추면 안 되므로 각 단계에 폴백이 있다(최악의 경우 골드박스 1위).
import { goldbox, bestCategory, search, CATEGORIES } from "./coupang.js";
import { runClaudeJson, WORKER_MODEL } from "./claude-agent.js";

const SCOUT_TIMEOUT_MS = Number(process.env.COUPANG_SCOUT_TIMEOUT_MS || 420000);
const PER_KEYWORD = Number(process.env.COUPANG_SCOUT_PER_KEYWORD || 5);
const MAX_CANDIDATES = Number(process.env.COUPANG_SCOUT_MAX || 60);

function todayKST() {
  const d = new Date(Date.now() + 9 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}
function seasonKST() {
  const m = Number(todayKST().slice(5, 7));
  if (m <= 2 || m === 12) return "한겨울";
  if (m <= 4) return "봄";
  if (m <= 6) return "초여름";
  if (m <= 8) return "한여름(폭염·휴가철)";
  if (m <= 10) return "가을";
  return "초겨울";
}

// ── 0) 품목 차단 ──────────────────────────────────────────────────
// productId 만으로는 중복을 못 막는다 — 같은 목선풍기가 판매자마다 다른 id 로 올라오기 때문.
// 그래서 발행할 때마다 "품목 라벨"(예: 목걸이 선풍기)을 같이 기록해두고, 그 품목은 다시 안 고른다.
function norm(s) {
  return String(s || "").toLowerCase().replace(/[^0-9a-z가-힣]/g, "");
}

// 상품명이 이 품목에 해당하나? (붙여쓰기 차이·수식어를 흡수하려고 두 가지로 본다)
export function matchesTopic(name, topic) {
  const nn = norm(name);
  const nt = norm(topic);
  if (!nn || nt.length < 3) return false;
  if (nn.includes(nt)) return true;
  const parts = String(topic).split(/\s+/).map(norm).filter((t) => t.length >= 2);
  return parts.length >= 2 && parts.every((t) => nn.includes(t));
}

export function filterByTopics(candidates, topics = []) {
  if (!topics.length) return candidates;
  return candidates.filter((p) => !topics.some((t) => matchesTopic(p.productName, t)));
}

// ── 1) 트렌드 조사 ────────────────────────────────────────────────
// 반환: { keywords: [{keyword, why}], note }
export async function researchTrends({ recentTopics = [] } = {}) {
  const date = todayKST();
  const prompt = [
    "너는 한국 이커머스 상품 소싱 담당자야. 지금 실제로 잘 팔릴 상품 키워드를 찾아야 해.",
    `오늘은 ${date}, 계절은 ${seasonKST()}이야.`,
    "",
    recentTopics.length
      ? [
          "[이미 다 쓴 품목 — 절대 다시 뽑지 마]",
          recentTopics.join(", "),
          "위 품목과 같은 물건은 물론이고, 이름만 다르고 하는 일이 같은 것도 금지야.",
          "(예: '목선풍기'를 이미 썼으면 넥밴드 선풍기·목걸이 선풍기·휴대용 넥팬도 전부 같은 품목이다)",
          "쓸 키워드가 없어 보이면 계절 밖 카테고리(주방·수납·차량·반려동물·헬스·문구)로 넓혀서 찾아.",
          "",
        ].join("\n")
      : "",
    "WebSearch 로 다음을 직접 조사해:",
    "- 지금 한국에서 검색·판매가 급상승 중인 생활 소비재 (네이버쇼핑 트렌드, 쿠팡 인기, 커뮤니티 화제)",
    "- 이 계절/시기 특유의 수요 (날씨, 명절·행사, 개학·휴가 등)",
    "- 유튜브 쇼츠·릴스에서 요즘 반응 좋은 제품 카테고리",
    "",
    "조사 결과로 쿠팡에서 검색할 상품 키워드 8개를 뽑아. 조건:",
    "- 실제 쿠팡 검색어처럼 구체적으로 (예: '차량용 무선 선풍기', '냉감 인견 이불')",
    "- 3만원 이하 충동구매 가능 가격대 위주 (객단가 낮아도 회전이 중요)",
    "- 눈으로 보여주기 쉬운 물건 (쇼츠 영상으로 만들 수 있어야 함)",
    "- 브랜드명 대신 제품 유형으로",
    "",
    "JSON 만 출력해. 다른 말 금지.",
    '{"keywords":[{"keyword":"...","why":"근거 한 줄"}],"note":"이번 조사 요약 2~3줄"}',
  ].join("\n");

  const r = await runClaudeJson(prompt, { timeoutMs: SCOUT_TIMEOUT_MS, model: WORKER_MODEL });
  if (!r.ok || !Array.isArray(r.data?.keywords) || !r.data.keywords.length) {
    return { ok: false, error: r.error || "키워드 없음", keywords: [], note: "" };
  }
  const keywords = r.data.keywords
    .map((k) => (typeof k === "string" ? { keyword: k, why: "" } : k))
    .filter((k) => k?.keyword)
    .slice(0, 10);
  return { ok: true, keywords, note: String(r.data.note || "") };
}

// ── 2) 후보 수집 ──────────────────────────────────────────────────
// 골드박스 + 키워드 검색 + 카테고리 베스트를 합쳐 productId 로 dedupe.
export async function collectCandidates(keywords = [], { excludeIds = new Set(), categoryIds = [] } = {}) {
  const seen = new Set();
  const out = [];
  const push = (list, source) => {
    for (const p of list || []) {
      const id = String(p.productId);
      if (!id || seen.has(id) || excludeIds.has(id)) continue;
      seen.add(id);
      out.push({ ...p, _source: source });
    }
  };

  const tasks = [
    goldbox().then((d) => push(d, "골드박스")).catch(() => {}),
    ...keywords.map((k) =>
      search(k.keyword, PER_KEYWORD)
        .then((d) => push(d, `검색:${k.keyword}`))
        .catch(() => {})
    ),
    ...categoryIds.map((cid) =>
      bestCategory(cid, 10)
        .then((d) => push(d.map((p) => ({ ...p, _categoryId: cid })), `베스트:${CATEGORIES[cid] || cid}`))
        .catch(() => {})
    ),
  ];
  await Promise.all(tasks);
  return out.slice(0, MAX_CANDIDATES);
}

// ── 3) 판단 ───────────────────────────────────────────────────────
// 반환: { index, reason, angle, hook, label }
export async function judge(candidates, { note = "", recentTopics = [] } = {}) {
  const list = candidates
    .map(
      (p, i) =>
        `${i}. ${p.productName} | ${Number(p.productPrice).toLocaleString()}원 | ${p.categoryName || ""}` +
        `${p.isRocket ? " | 로켓배송" : ""}${p.rank ? ` | 인기${p.rank}위` : ""} | 출처:${p._source}`
    )
    .join("\n");

  const prompt = [
    "너는 제휴 마케팅 상품 선정 책임자야. 아래 후보 중 딱 하나만 골라.",
    `오늘은 ${todayKST()}, ${seasonKST()}이야.`,
    note ? `\n[이번 트렌드 조사 요약]\n${note}` : "",
    recentTopics.length
      ? `\n[이미 발행한 품목 — 이 품목에 해당하는 후보는 절대 고르지 마]\n${recentTopics.join(", ")}\n` +
        "이름이 달라도 하는 일이 같으면 같은 품목이다(목선풍기=넥밴드 선풍기=목걸이 선풍기).\n" +
        "후보가 전부 이 품목뿐이면, 그중 아무거나 고르지 말고 index 에 -1 을 넣어."
      : "",
    "",
    "[후보]",
    list,
    "",
    "선정 기준 (모두 만족할수록 좋음):",
    "1. 지금 계절/시기에 실제로 필요한 물건인가",
    "2. 가격이 충동구매 가능한가 (싸거나, 할인폭이 크거나)",
    "3. 30초 세로 영상으로 보여줬을 때 '오' 소리 나는가 (시각적 소구력)",
    "4. 설명이 쉬운가 (기능이 복잡하면 탈락)",
    "5. 특정 취향·사이즈에 안 갇히는가 (옷·신발은 신중히)",
    "",
    "angle 과 hook 에는 가격·할인율을 넣지 마 — 쿠팡 가격은 수시로 바뀌어서 콘텐츠에 박으면 곧 틀린 정보가 된다.",
    "(reason 은 내부 판단 기록이니 가격을 근거로 써도 된다)",
    "",
    "label 은 이 상품의 품목을 브랜드·수식어 없이 일반명사로 (예: '목걸이 선풍기', '냉감 쿨매트').",
    "다음부터 같은 품목을 다시 안 고르려고 기록해두는 값이니 정확하게 써.",
    "",
    "JSON 만 출력해. 다른 말 금지.",
    '{"index":숫자,"label":"품목 일반명","reason":"이걸 고른 이유 2~3줄","angle":"블로그 글의 각도 한 줄(가격 언급 금지)","hook":"쇼츠 첫 3초에 쓸 훅 한 문장(과장·허위·가격 금지)"}',
  ]
    .filter(Boolean)
    .join("\n");

  const r = await runClaudeJson(prompt, { timeoutMs: SCOUT_TIMEOUT_MS, model: WORKER_MODEL });
  const idx = Number(r.data?.index);
  // -1 = "후보가 전부 이미 다룬 품목". 아무거나 집어 중복을 내느니 이번 사이클을 거른다.
  if (r.ok && idx === -1) return { ok: false, exhausted: true, error: "후보가 전부 이미 다룬 품목" };
  if (!r.ok || !Number.isInteger(idx) || idx < 0 || idx >= candidates.length) {
    return { ok: false, error: r.error || "선택 실패" };
  }
  return {
    ok: true,
    index: idx,
    label: String(r.data.label || ""),
    reason: String(r.data.reason || ""),
    angle: String(r.data.angle || ""),
    hook: String(r.data.hook || ""),
  };
}

// ── 전체 파이프라인 ───────────────────────────────────────────────
// 반환: { product, reason, angle, hook, keywords, note, fallback }
export async function scoutProduct({
  excludeIds = new Set(),
  excludeTopics = [],
  categoryIds = [],
  log = console.log,
} = {}) {
  log("🔎 웹에서 지금 뭐가 팔리는지 조사 중…");
  const trends = await researchTrends({ recentTopics: excludeTopics });
  if (trends.ok) {
    log(`   키워드: ${trends.keywords.map((k) => k.keyword).join(", ")}`);
  } else {
    log(`   ⚠️ 트렌드 조사 실패(${trends.error}) — 골드박스/베스트로만 진행`);
  }

  const raw = await collectCandidates(trends.keywords, { excludeIds, categoryIds });
  // 이미 다룬 품목은 후보 단계에서 먼저 쳐낸다(판단 모델에 기대기 전에).
  const candidates = filterByTopics(raw, excludeTopics);
  if (raw.length !== candidates.length) {
    log(`   기발행 품목 ${raw.length - candidates.length}개 제외`);
  }
  if (!candidates.length) return { ok: false, error: "후보 없음(모두 발행했거나 API 응답 빔)" };
  log(`   후보 ${candidates.length}개 수집`);

  const verdict = await judge(candidates, { note: trends.note, recentTopics: excludeTopics });
  if (verdict.exhausted) {
    log("   ⚠️ 후보가 전부 이미 다룬 품목 — 이번 사이클은 건너뜀");
    return { ok: false, exhausted: true, error: verdict.error };
  }
  if (!verdict.ok) {
    log(`   ⚠️ 판단 실패(${verdict.error}) — 첫 후보로 폴백`);
    return {
      ok: true,
      product: candidates[0],
      label: "",
      reason: "자동 판단 실패로 인기순 1순위 폴백",
      angle: "",
      hook: "",
      keywords: trends.keywords,
      note: trends.note,
      fallback: true,
    };
  }

  const product = candidates[verdict.index];
  log(`   ✅ 선정: ${product.productName} (${Number(product.productPrice).toLocaleString()}원)`);
  log(`      이유: ${verdict.reason.replace(/\n/g, " ")}`);
  return {
    ok: true,
    product,
    label: verdict.label,
    reason: verdict.reason,
    angle: verdict.angle,
    hook: verdict.hook,
    keywords: trends.keywords,
    note: trends.note,
    fallback: false,
  };
}
