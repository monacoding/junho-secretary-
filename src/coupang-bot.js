// 쿠팡 파트너스 자동 포스팅 봇 (정기 반복).
// 흐름: 베스트 상품 1개 선택 → claude(구독)로 소개글 작성 → 제휴링크+수수료 고지 부착
//      → detail.press(WordPress) 자동 발행 → 중복 방지 기록.
//
// 전제: 'claude' CLI 설치+구독 로그인, .env 에 COUPANG_* + WordPress 인증.
// 실행:
//   npm run coupang                정기 반복(기본 8시간 간격)
//   npm run coupang -- --once      1개만 만들고 종료 (cron/테스트용)
//   npm run coupang -- --dry-run   상품만 조회해 미리보기 (claude/발행 안 함)
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, config } from "./config.js";
import { hasCoupangCreds, bestCategory, search, CATEGORIES } from "./coupang.js";
import { scoutProduct, filterByTopics } from "./coupang-scout.js";
import { DISCLOSURE, DISCLOSURE_TOP_HTML } from "./coupang-post.js";
import { stockPhotos } from "./coupang-photos.js";
import { hasClient, createPost, ensureCategory, uploadMedia } from "./wpapi.js";
import { loadBalance } from "./newsroom-balance.js";
import { mdToHtml, splitTitle, assertPublishableArticle } from "./markdown.js";
import { appendToFeed } from "./store.js";
import { personaBlock } from "./prompts.js";
import { auditRules } from "./audit-rules.js";
// 편집국 연결 — 쿠팡 글도 detail.press 편집국 체계로: 최수진 담당 바이라인·저자박스 + 슬랙 노출.
import { bylineHtml, authorBoxHtml, reporterForCategory, reporterRecordForCategory, identityOf } from "./press-agents.js";
import { say, PUBLISHED_FEED, deskChannel } from "./slack.js";

const ONCE = process.argv.includes("--once");
const DRY = process.argv.includes("--dry-run");
// 웹 조사 기반 자동 선정(기본 on). --no-scout 이면 예전 카테고리 로테이션만 쓴다.
const SCOUT = !process.argv.includes("--no-scout");
// 발행 후 서지우에게 쇼츠 제작을 위임할지 (기본 on). --no-shorts 로 끔.
const SHORTS = !process.argv.includes("--no-shorts") && process.env.COUPANG_SHORTS !== "0";

const TIMEOUT_MS = Number(process.env.AUTOBOT_TIMEOUT_MS || 300000);
// 한 편을 다 올리면 이 쿨다운만 쉬고 바로 다음 편으로 이어간다(하루 몇 편 상한 없음).
// 간격은 운영 매니저(배수현)가 press/BALANCE.json 으로 돌린다 — 이게 제휴 글 하루 발행량을 정한다.
// 이 봇은 KeepAlive 상주라 한 번 켜지면 몇 날 며칠 안 죽는다. 그래서 시작할 때 한 번 읽고 굳히면
// 매니저가 조정해도 재시작 전까지 안 먹는다 — 매 편 끝날 때마다 새로 읽는다.
const cooldownMs = () => loadBalance().coupangCooldownMin * 60 * 1000;
// 사이클이 실패했을 때 쉬는 시간(연속 실패로 API 를 두들기지 않도록 더 길게).
const FAIL_BACKOFF_MS = Number(process.env.COUPANG_FAIL_BACKOFF_MS || 30 * 60 * 1000); // 30분
const LIMIT = Number(process.env.COUPANG_LIMIT || 20);
const STATUS = process.env.COUPANG_STATUS || process.env.WORDPRESS_STATUS || "publish";
const WP_CATEGORY = process.env.COUPANG_WP_CATEGORY || "쇼핑추천";

// 대가성 고지문은 coupang-post.js 것을 공유한다. 상단(DISCLOSURE_TOP_HTML)·하단 양쪽에 넣는데,
// 상단 표시가 쿠팡 파트너스 필수 요건이다(2026-07 반려 이력).

// 로테이션할 쿠팡 카테고리 ID 목록 (.env COUPANG_CATEGORIES 로 덮어쓰기).
const CATS = (process.env.COUPANG_CATEGORIES || "1010,1006,1008,1007,1011,1004,1014,1017")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

// 최근 몇 개 품목까지 "이미 다뤘음"으로 차단할지. 넉넉히 잡아야 같은 물건이 안 돈다.
const TOPIC_MEMORY = Number(process.env.COUPANG_TOPIC_MEMORY || 120);

const STORE = join(ROOT, "data", "coupang.json");
// 쇼츠 대기열 — 요청 1건 = 파일 1개. 워커가 오래된 것부터 하나씩 집어간다.
const SHORTS_QUEUE_DIR = join(ROOT, "data", "shorts-queue");
// 워커가 하루 2편만 올리므로 큐를 짧게 유지한다(오래된 상품으로 영상 만드는 것 방지).
const SHORTS_QUEUE_MAX = Number(process.env.COUPANG_SHORTS_QUEUE_MAX || 3);
const RELATED_HEADING = "## 같이 비교해 볼 만한 상품";
// 본문 사진 총 4장 = 대표 상품 사진 1장 + 상황 사진 3장.
const PHOTO_COUNT = Number(process.env.COUPANG_PHOTO_COUNT || 3);

function loadState() {
  const empty = { postedIds: [], postedTopics: [], catIndex: 0 };
  if (!existsSync(STORE)) return empty;
  try {
    const s = JSON.parse(readFileSync(STORE, "utf8"));
    if (!Array.isArray(s.postedTopics)) s.postedTopics = [];
    return s;
  } catch {
    return empty;
  }
}

// 최근 발행한 품목 라벨 — 이게 다음 선정의 차단 목록이 된다.
// productId 만 걸러선 같은 목선풍기가 다른 판매자 id 로 계속 올라온다(2026-07 중복 이슈).
function recentTopics(state) {
  const seen = new Set();
  const out = [];
  for (const t of [...state.postedTopics].reverse()) {
    const label = String(t?.label || "").trim();
    if (!label || seen.has(label)) continue;
    seen.add(label);
    out.push(label);
    if (out.length >= TOPIC_MEMORY) break;
  }
  return out;
}
function saveState(s) {
  mkdirSync(join(ROOT, "data"), { recursive: true });
  writeFileSync(STORE, JSON.stringify(s, null, 2), "utf8");
}

// claude(구독)로 상품 소개 글 본문을 파일에 쓰게 한다. (게시는 우리가 직접 함)
function runClaude(product, file, brief = {}) {
  const prompt = [
    personaBlock(),
    "너는 쿠팡 베스트셀러 상품을 소개하는 한국어 블로그 작성자야.",
    "아래 상품에 대해 독자에게 진짜 도움이 되는 소개 글을 써줘.",
    "",
    `상품명: ${product.productName}`,
    `카테고리: ${product.categoryName || CATEGORIES[product._categoryId] || ""}`,
    product.isRocket ? "로켓배송 상품" : "",
    brief.angle ? `\n[이 글의 각도] ${brief.angle}` : "",
    brief.reason ? `[이 상품을 고른 이유] ${brief.reason.replace(/\n/g, " ")}` : "",
    "",
    "먼저 조사부터 해. WebSearch 로 이 상품(또는 같은 유형 제품)의 실제 스펙, 사용자 후기에서 반복되는 장점과 불만,",
    "고를 때 갈리는 기준을 찾아봐. 조사한 사실만 글에 반영하고, 못 찾은 건 쓰지 마.",
    "",
    "요구사항:",
    "- 첫 줄은 '# 제목' (클릭하고 싶되 과장·허위는 금지)",
    "- ⚠️ 제목과 첫 문단은 반드시 '뭘 살지 고민하는 비교 구도'로 시작해라. 이게 이 글의 진입 훅이다.",
    "  두 선택지를 나란히 놓고 저울질하는 장면으로 열어야 읽는 사람이 자기 고민과 겹쳐 클릭한다.",
    "  예: '목에 거는 거 vs 손에 드는 거, 3일 고민하다 결론 냈다' / '저가형이랑 뭐가 다른데?' /",
    "      'A 사려다 B 샀다 — 이유는 하나였다' / '둘 중 뭘 사야 하나 싶었는데'",
    "  비교 대상은 위 조사에서 실제로 사람들이 저울질하는 걸로 잡아라(경쟁 제품군·타입 차이·구형/신형).",
    "  단, 가격으로 비교하지 마라(아래 가격 금지 규칙과 충돌). 지어낸 비교도 금지.",
    "- 1500~2200자, 자연스러운 한국어 마크다운, 소제목(##) 3~5개",
    "- 구성: 뭘 살지 고민하는 비교 구도(도입) → 이 제품이 푸는 문제 → 고를 때 갈리는 기준 →",
    "  솔직한 단점·주의점 한 단락(반드시 포함) → 이런 사람에게 추천",
    "- 후기에서 나온 실제 불만을 숨기지 마. 단점을 쓰는 글이 더 신뢰받고 더 잘 팔려.",
    "- 광고처럼 들리지 않게 솔직하고 담백하게. 없는 기능·효능을 지어내지 말 것",
    "- ⚠️ 가격은 절대 쓰지 마. 금액도, 할인율도, '2만원대'·'만원 이하' 같은 가격대 표현도 금지.",
    "  쿠팡 가격은 수시로 바뀌어서 글에 박아두면 곧 틀린 정보가 된다. 가격은 링크에서 확인하게 두면 된다.",
    "- 제목에도 가격·할인율을 넣지 마",
    "- 본문 흐름상 상품 사진이 들어가면 좋은 위치에 `[[이미지]]` 를 한 줄로 딱 한 번 넣어.",
    "  (시스템이 실제 상품 이미지로 바꿔 끼운다)",
    "- ⚠️ 상품 이미지 URL·구매 링크·수수료 문구는 직접 넣지 마. (시스템이 자동으로 붙임)",
    auditRules(),
    "",
    `완성한 글(마크다운)만 파일 "${file}" 에 저장해. 게시는 하지 마.`,
    "끝나면 마지막 줄에 정확히 DONE 만 출력하고 종료.",
  ]
    .filter(Boolean)
    .join("\n");

  return new Promise((resolve) => {
    const child = spawn(config.claudeBin, ["-p", prompt, "--dangerously-skip-permissions"], {
      cwd: ROOT,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "";
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      resolve({ ok: false, error: "시간 초과" });
    }, TIMEOUT_MS);
    child.stdout.on("data", (d) => (out += d));
    let err = "";
    child.stderr.on("data", (d) => {
      err += d;
      process.stderr.write(d);
    });
    child.on("error", (e) => {
      clearTimeout(timer);
      resolve({ ok: false, error: e.message });
    });
    child.on("close", () => {
      clearTimeout(timer);
      resolve({ ok: true, out, err, fileExists: existsSync(file) });
    });
  });
}

// 한 사이클: 상품 선택 → 글 생성 → 발행.
async function cycle() {
  const state = loadState();
  const posted = new Set(state.postedIds);

  // 다음 사이클에 섞어 볼 카테고리 2개(로테이션) — 스카우트 후보 풀에 같이 넣는다.
  const categoryId = CATS[state.catIndex % CATS.length];
  const categoryId2 = CATS[(state.catIndex + 1) % CATS.length];
  state.catIndex = (state.catIndex + 2) % CATS.length;

  const topics = recentTopics(state);

  let pick, brief = {};
  if (SCOUT) {
    const scouted = await scoutProduct({
      excludeIds: posted,
      excludeTopics: topics,
      categoryIds: [categoryId, categoryId2],
    });
    if (scouted.ok) {
      pick = scouted.product;
      brief = scouted;
    } else if (scouted.exhausted) {
      // 남은 후보가 전부 기발행 품목이면 폴백도 중복이다. 이번 사이클은 그냥 건너뛴다.
      console.log("   새로 올릴 품목이 없어요. 다음 사이클에서 다시 조사합니다.");
      saveState(state);
      return false;
    } else {
      console.log(`   ⚠️ 스카우트 실패(${scouted.error}) — 카테고리 베스트로 폴백`);
    }
  }
  if (!pick) {
    console.log(`📦 카테고리 ${categoryId}(${CATEGORIES[categoryId] || ""}) 베스트 조회…`);
    const products = await bestCategory(categoryId, LIMIT);
    // 폴백 경로도 품목 차단을 똑같이 통과해야 한다.
    pick = filterByTopics(
      products.filter((p) => !posted.has(String(p.productId))),
      topics
    )[0];
    if (pick) pick._categoryId = categoryId;
  }
  if (!pick) {
    console.log("   새로 올릴 상품이 없어요(모두 게시함). 다음 사이클에서 다시 시도합니다.");
    saveState(state);
    return false;
  }
  console.log(`   선택: ${pick.productName} (${pick.productPrice}원)`);

  if (DRY) {
    console.log("🧪 DRY RUN — 글 생성/발행은 건너뜁니다.");
    console.log(`   링크: ${pick.productUrl}`);
    console.log(`   이미지: ${pick.productImage}`);
    if (brief.angle) console.log(`   글 각도: ${brief.angle}`);
    if (brief.hook) console.log(`   쇼츠 훅: ${brief.hook}`);
    return true;
  }

  // 1) claude 로 본문 작성
  mkdirSync(join(ROOT, "tmp"), { recursive: true });
  const file = join(ROOT, "tmp", `coupang-${pick.productId}-${Date.now()}.md`);
  console.log("✍️  claude 로 소개글 작성 중…");
  const r = await runClaude(pick, file, brief);
  if (!r.ok) {
    console.error(`❌ 글 생성 실패: ${r.error}`);
    return false;
  }

  // 2) 본문 확보 (파일 없으면 claude 출력 사용) + 제휴 링크/이미지/고지 부착
  let article = (r.fileExists ? readFileSync(file, "utf8") : r.out || "").trim();
  article = article.replace(/\n?DONE\s*$/i, "").trim();
  const gate = assertPublishableArticle(article);
  if (!gate.ok) {
    console.error(`❌ 발행 차단 — ${gate.reason}. claude 출력 앞부분: ${article.slice(0, 120)}`);
    return false;
  }
  const { title, body } = splitTitle(article);

  const name = mdText(pick.productName);

  // 본문 중간의 [[이미지]] 마커를 실제 상품 사진으로 교체. 마커가 없으면 맨 앞에 넣는다.
  const hero = `[![${name}](${pick.productImage})](${pick.productUrl})\n\n*▲ ${name}*`;
  // 상황 사진 3장을 소제목 사이에 흩어 대표 사진까지 총 4장이 되게 한다.
  const photos = await stockPhotos(pick.productName, PHOTO_COUNT);
  const spread = spreadPhotos(body, photos);
  const withImage = spread.includes("[[이미지]]")
    ? spread.replace(/\[\[이미지\]\]/g, hero)
    : `${hero}\n\n${spread}`;

  // 같은 카테고리 대안 상품 — 사진 없이 링크·가격만. 사진은 본문 4장으로 이미 충분하다.
  const related = await relatedProducts(pick, brief);
  const relatedBlock = related.length
    ? [
        "",
        RELATED_HEADING,
        "",
        ...related.map(
          (p) => `- **[${mdText(p.productName)}](${p.productUrl})**${p.isRocket ? " · 로켓배송" : ""}`
        ),
        "",
      ].join("\n")
    : "";

  // 하단 CTA 에는 사진을 다시 넣지 않는다 — 맨 위 대표 사진과 같은 컷이라 중복이다.
  const finalBody = [
    withImage,
    "",
    "---",
    "",
    "### 🛒 가격·재고 확인하기",
    `**[${name} 보러 가기](${pick.productUrl})**`,
    "",
    "*가격과 재고는 자주 바뀌니 링크에서 확인하는 게 정확해요.*",
    relatedBlock,
    "",
    `> ${DISCLOSURE}`,
  ].join("\n");

  // 3) detail.press 발행
  console.log("📣 detail.press 에 발행 중…");
  let categories = [];
  try {
    categories = [await ensureCategory(WP_CATEGORY)];
  } catch {
    /* 카테고리 실패해도 글은 올린다 */
  }
  // 대표이미지 — 홈이 뉴스 포털 구성이라 카드·헤드라인이 전부 대표이미지를 쓴다.
  // 이걸 안 걸면 홈 전체가 사진 없는 텍스트 카드로만 채워진다(실측: 발행 40건 중 대표이미지 0건).
  const featuredMedia = await uploadFeatured(pick).catch((e) => {
    console.warn(`   ⚠️ 대표이미지 등록 실패(${e.message}) — 사진 없이 발행`);
    return null;
  });
  // 대가성 고지문은 반드시 최상단(감사 규칙). 그 아래 최수진 바이라인, 맨 끝에 저자 소개 박스.
  const byline = bylineHtml(reporterForCategory(WP_CATEGORY));
  const authorBox = authorBoxHtml(reporterRecordForCategory(WP_CATEGORY));
  const post = await createPost({
    title,
    content: DISCLOSURE_TOP_HTML + "\n" + byline + sizeImages(mdToHtml(finalBody)) + authorBox,
    status: STATUS,
    categories,
    featuredMedia,
    excerpt: leadExcerpt(body),
  });
  const link = post.link || `(#${post.id})`;
  console.log(`✅ 발행 완료! ${link}`);

  // 편집국 슬랙에 노출 — 최수진이 #쇼핑 방에 발행 보고, 편집장이 #디테일프레스 공용 피드에 보고.
  if (STATUS === "publish") {
    try {
      await say(deskChannel(WP_CATEGORY), `📰 발행 — ${title}\n${link}`, { ...identityOf(reporterRecordForCategory(WP_CATEGORY)?.slug || "living") });
      const feed = PUBLISHED_FEED;
      const reporter = reporterForCategory(WP_CATEGORY) || "";
      if (feed && feed !== deskChannel(WP_CATEGORY)) {
        await say(feed, `📰 [${WP_CATEGORY}] ${reporter} 기자 기사를 홈에 발행했습니다.\n「${title}」\n${link}`, { ...identityOf("chief") });
      }
    } catch { /* 슬랙 미연동/실패는 발행에 영향 없음 */ }
  }

  // 4) 기록 (중복 방지 + 피드)
  state.postedIds.push(String(pick.productId));
  // 품목 라벨이 다음 사이클의 차단 목록이 된다. 라벨을 못 받았으면 상품명으로라도 남긴다.
  state.postedTopics.push({
    id: String(pick.productId),
    label: (brief.label || "").trim() || pick.productName,
    name: pick.productName,
    at: new Date().toISOString(),
  });
  saveState(state);
  appendToFeed({
    title,
    summary: body.slice(0, 120),
    channel: "coupang",
    posted: STATUS === "publish",
    permalink: link,
    coupangProductId: pick.productId,
    coupangUrl: pick.productUrl,
    createdAt: new Date().toISOString(),
  });

  // 5) 쇼츠는 대기열에 넣는다. 서지우 워커가 하나씩 끝내고 다음 걸 집어간다(동시 제작 방지).
  if (SHORTS) queueShorts(pick, brief);
  return true;
}

// 쿠팡 상품명에는 "[KC인증]" 처럼 대괄호가 흔하다. 그대로 마크다운 링크/이미지에 넣으면
// [텍스트](url) 문법이 깨져 링크가 날 URL 로 새어 나온다. 표시용으로 대괄호만 걷어낸다.
export function mdText(name) {
  return String(name || "").replace(/[[\]]/g, "").replace(/\s{2,}/g, " ").trim();
}

// 쿠팡 상품 사진은 원본이 918~2000px 로 제각각이고 스톡 사진은 가로형이라, 폭을 하나로 묶는다.
export function sizeImages(html) {
  return html.replace(
    /<img /g,
    `<img loading="lazy" style="max-width:min(100%,560px);height:auto;display:block;` +
      `margin:1.4em auto;border-radius:8px;" `
  );
}

// 상황 사진을 본문 소제목(##) 앞에 하나씩 끼워 넣어 글 전체에 고르게 퍼뜨린다.
// 첫 소제목 앞은 대표 상품 사진 자리라 건너뛴다.
export function spreadPhotos(body, photos) {
  if (!photos.length) return body;
  const lines = body.split("\n");
  const slots = lines
    .map((l, i) => (/^##\s/.test(l) ? i : -1))
    .filter((i) => i >= 0)
    .slice(1);
  if (!slots.length) return body;

  // 뒤에서부터 끼워 넣어야 앞쪽 인덱스가 밀리지 않는다.
  const pairs = slots.slice(0, photos.length).map((at, i) => ({ at, photo: photos[i] }));
  for (const { at, photo } of pairs.reverse()) {
    const credit = photo.photographer ? ` (사진: ${mdText(photo.photographer)}/Pexels)` : " (사진: Pexels)";
    lines.splice(at, 0, `![${mdText(photo.alt)}](${photo.url})`, "", `*이해를 돕는 상황 사진${credit}*`, "");
  }
  return lines.join("\n");
}

// 본문에 곁들일 비슷한 상품 2~3개. 스카우트가 검색으로 찾은 상품이면 그 키워드를,
// 아니면 상품명 앞부분을 검색어로 쓴다. 실패해도 글은 나가야 하므로 빈 배열로 삼킨다.
async function relatedProducts(pick, brief = {}) {
  const src = String(pick._source || "");
  const words = pick.productName.replace(/[,(].*$/, "").split(/\s+/).filter(Boolean);
  // 좁은 검색어부터 넓은 쪽으로 — 브랜드명이 앞에 붙은 상품명은 검색 결과가 0건이 되기 쉽다.
  const candidates = [
    src.startsWith("검색:") ? src.slice(3) : "",
    ...(brief.keywords || []).map((k) => k.keyword),
    words.slice(1, 3).join(" "),
    words.slice(-2).join(" "),
  ].filter(Boolean);

  try {
    let list = [];
    for (const keyword of candidates) {
      list = (await search(keyword, 12)).filter(
        (p) => String(p.productId) !== String(pick.productId) && p.productImage
      );
      if (list.length >= 3) break;
    }
    // 가격대가 너무 튀면 비교 대상이 못 된다(3만원 글에 8만원 상품). 0.5~2배 안에서 먼저 고른다.
    const base = Number(pick.productPrice) || 0;
    const near = list.filter((p) => {
      const v = Number(p.productPrice) || 0;
      return base > 0 && v >= base * 0.5 && v <= base * 2;
    });
    return (near.length >= 2 ? near : list).slice(0, 3);
  } catch {
    return [];
  }
}

// 상품 사진을 미디어 라이브러리에 올려 대표이미지 ID 를 얻는다. 실패는 호출자가 삼킨다.
async function uploadFeatured(product) {
  if (!product.productImage) return null;
  const r = await fetch(product.productImage);
  if (!r.ok) throw new Error(`상품 사진 내려받기 실패 (${r.status})`);
  const buffer = Buffer.from(await r.arrayBuffer());
  const ext = (product.productImage.match(/\.(jpe?g|png|webp)/i)?.[1] || "jpg").toLowerCase();
  const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
  const { id } = await uploadMedia({ buffer, filename: `coupang-${product.productId}.${ext}`, mimeType: mime });
  return id;
}

// 홈 카드에 쓸 발췌문 — 본문 도입부에서 뽑는다.
// WP 자동 발췌는 본문 맨 앞부터 자르는데, 쿠팡 글은 그 자리가 대가성 고지문이라
// 홈 카드가 전부 "이 포스팅은 쿠팡 파트너스…"로 도배됐다(실측).
export function leadExcerpt(body, max = 110) {
  const text = String(body || "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")   // 이미지
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // 링크는 글자만
    .replace(/\*\*?/g, "")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#")) // 소제목은 발췌문이 아니다
    .map((l) => l.replace(/^[>*\-\s]+/, ""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  // 문장 경계에서 끊어 말이 중간에 잘리지 않게.
  const cut = text.slice(0, max);
  const stop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
  return (stop > 40 ? cut.slice(0, stop + 1) : cut).trim() + "…";
}

// 쇼츠 제작 요청을 큐 디렉토리에 파일 하나로 떨궈둔다.
// 파일 단위라 글 봇(쓰기)과 쇼츠 워커(읽고 삭제)가 같은 JSON 을 다투지 않는다.
function queueShorts(product, brief = {}) {
  mkdirSync(SHORTS_QUEUE_DIR, { recursive: true });
  // 유튜브는 하루 2편만 올리는데 글은 30분마다 나간다. 큐를 그냥 두면 무한정 쌓이고,
  // 순서대로 빼면 며칠 전 상품으로 영상을 만들게 된다. 그래서 큐는 항상 "최근 N건"만 유지한다.
  const pending = readdirSync(SHORTS_QUEUE_DIR).filter((f) => f.endsWith(".json")).sort();
  const evict = pending.slice(0, Math.max(0, pending.length - (SHORTS_QUEUE_MAX - 1)));
  for (const f of evict) {
    rmSync(join(SHORTS_QUEUE_DIR, f), { force: true });
  }
  if (evict.length) {
    console.log(`🎬 대기열이 차서 오래된 ${evict.length}건은 내보냈어 (최근 ${SHORTS_QUEUE_MAX}건만 유지)`);
  }
  const payload = {
    productId: String(product.productId),
    productName: product.productName,
    productPrice: product.productPrice,
    productImage: product.productImage,
    productUrl: product.productUrl,
    isRocket: Boolean(product.isRocket),
    hook: brief.hook || "",
    reason: brief.reason || "",
    task: shortsBrief(product, brief),
    queuedAt: new Date().toISOString(),
  };
  const file = join(SHORTS_QUEUE_DIR, `${Date.now()}-${product.productId}.json`);
  writeFileSync(file, JSON.stringify(payload, null, 2), "utf8");
  const waiting = readdirSync(SHORTS_QUEUE_DIR).filter((f) => f.endsWith(".json")).length;
  console.log(`🎬 쇼츠 대기열에 넣었어 (대기 ${waiting}건) — 서지우가 순서대로 만든다`);
}

// 서지우에게 넘길 쇼츠 제작 브리프.
export function shortsBrief(product, brief = {}) {
  return [
    `살까말까 채널 쇼츠 신규 제작+업로드 과제. 상품은 내가 골라뒀어.`,
    ``,
    `상품명: ${product.productName}`,
    product.isRocket ? `로켓배송 상품` : "",
    `상품 이미지: ${product.productImage}`,
    `제휴 링크: ${product.productUrl}`,
    brief.hook ? `추천 훅(참고, 더 좋은 게 있으면 바꿔도 됨): ${brief.hook}` : "",
    ``,
    `제작 지시:`,
    `1. ⚠️ 가격은 말하지도, 자막에 쓰지도 마라. 금액·할인율·'만원대' 같은 가격대 표현 전부 금지.`,
    `   쿠팡 가격은 수시로 바뀌어서 영상에 박으면 곧 틀린 정보가 된다. 가격은 설명란 링크에서 확인하게 두면 된다.`,
    `   대신 이 상품이 어떤 불편을 푸는지, 어떤 상황에 좋은지로 승부해라. 확인 안 된 수치·효능은 절대 말하지 마라.`,
    `2. ⚠️ 첫 3초 훅은 반드시 '뭘 살지 고민하는 비교 구도'로 열어라. 이게 이 채널(살까말까)의 정체성이다.`,
    `   두 선택지를 나란히 놓고 저울질하는 장면으로 시작해야 스크롤이 멈춘다.`,
    `   예: "목에 거는 거 vs 손에 드는 거, 뭐가 나을까" / "이거 살까 저거 살까 3일 고민했는데" /`,
    `       "A 사려다 B 샀다" / "둘 다 써봤더니 결론 나왔다"`,
    `   비교 대상은 경쟁 제품군·타입 차이처럼 실제로 저울질하는 걸로 잡고, 가격으로 비교하지는 마라(1번 규칙).`,
    `   자막(cap)도 첫 컷부터 그 비교 구도가 글자로 보이게 해라 — 무음으로 봐도 훅이 읽혀야 한다.`,
    `3. 기존 살까말까 쇼츠(ads/salkkamalkka/)의 톤과 파이프라인 규칙을 따라라 — 세로 27~35초, TTS 는 숫자를 한글 발음으로(리뷰 삼천백육십오 개), 자막은 숫자 표기(cap 오버라이드).`,
    `4. 상품 이미지는 위 URL 에서 받아 쓰고, 부족한 실사는 Pexels 로 채워라. 생성 연출 컷을 섞으면 더 좋다.`,
    `5. 완성본은 src/video-qc.js 검수 게이트를 통과해야만 업로드. 실패 시 최대 2회 수정 재렌더, 그래도 실패면 보류하고 사유를 보고해라.`,
    `6. ads/salkkamalkka/ 에 다음 번호로 저장. 설명란에 구매 링크와 "이 영상은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다." 고지문 필수. 태그 살까말까/shorts.`,
    `7. 대기·감시 작업 금지, 동기적으로 끝내고 마지막 줄에 영상 URL 과 QC 요약을 출력해라.`,
    auditRules(),
  ]
    .filter(Boolean)
    .join("\n");
}

async function main() {
  if (!hasCoupangCreds()) {
    console.error("❌ 쿠팡 자격증명 없음 (.env 의 COUPANG_ACCESS_KEY / COUPANG_SECRET_KEY).");
    process.exitCode = 1;
    return;
  }
  if (!DRY && !hasClient()) {
    console.error("❌ WordPress 자격증명 없음 (.env 의 WPCOM_TOKEN + WORDPRESS_SITE).");
    process.exitCode = 1;
    return;
  }

  console.log(
    `🤖 쿠팡 자동 수익 루프 시작 — 선정: ${SCOUT ? "웹 트렌드 조사" : "카테고리 로테이션"}` +
      ` / 쇼츠: ${SHORTS ? "대기열 → 서지우" : "끔"} / 글 상태: ${STATUS}` +
      (ONCE || DRY ? "" : ` / 한 편 끝나면 ${loadBalance().coupangCooldownMin}분 뒤 바로 다음 편`)
  );

  // 한 편 끝나면 쿨다운만 쉬고 바로 다음 편. 상한 없이 계속 돈다.
  let n = 0;
  for (;;) {
    let ok = false;
    try {
      ok = await cycle();
    } catch (err) {
      console.error("사이클 오류:", err.message);
    }
    if (ONCE || DRY) return;
    const wait = ok ? cooldownMs() : FAIL_BACKOFF_MS;
    console.log(`⏭️  ${++n}편째 완료(${ok ? "성공" : "실패/건너뜀"}). ${Math.round(wait / 60000)}분 뒤 다음 편.\n`);
    await sleep(wait);
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 직접 실행할 때만 루프를 돈다. (테스트가 mdText/sizeImages 만 import 해도 발행이 시작되면 안 된다)
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error("치명적 오류:", err.message);
    process.exitCode = 1;
  });
}
