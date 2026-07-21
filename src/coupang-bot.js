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
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { ROOT, config } from "./config.js";
import { hasCoupangCreds, bestCategory, CATEGORIES } from "./coupang.js";
import { scoutProduct } from "./coupang-scout.js";
import { hasClient, createPost, ensureCategory } from "./wpapi.js";
import { mdToHtml, splitTitle } from "./markdown.js";
import { appendToFeed } from "./store.js";
import { personaBlock } from "./prompts.js";

const ONCE = process.argv.includes("--once");
const DRY = process.argv.includes("--dry-run");
// 웹 조사 기반 자동 선정(기본 on). --no-scout 이면 예전 카테고리 로테이션만 쓴다.
const SCOUT = !process.argv.includes("--no-scout");
// 발행 후 서지우에게 쇼츠 제작을 위임할지 (기본 on). --no-shorts 로 끔.
const SHORTS = !process.argv.includes("--no-shorts") && process.env.COUPANG_SHORTS !== "0";

const TIMEOUT_MS = Number(process.env.AUTOBOT_TIMEOUT_MS || 300000);
const INTERVAL_MS = Number(process.env.COUPANG_INTERVAL_MS || 8 * 3600 * 1000); // 8h
const LIMIT = Number(process.env.COUPANG_LIMIT || 20);
const STATUS = process.env.COUPANG_STATUS || process.env.WORDPRESS_STATUS || "publish";
const WP_CATEGORY = process.env.COUPANG_WP_CATEGORY || "쇼핑추천";

const DISCLOSURE =
  "이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.";

// 로테이션할 쿠팡 카테고리 ID 목록 (.env COUPANG_CATEGORIES 로 덮어쓰기).
const CATS = (process.env.COUPANG_CATEGORIES || "1010,1006,1008,1007,1011,1004,1014,1017")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const STORE = join(ROOT, "data", "coupang.json");

function loadState() {
  if (!existsSync(STORE)) return { postedIds: [], catIndex: 0 };
  try {
    return JSON.parse(readFileSync(STORE, "utf8"));
  } catch {
    return { postedIds: [], catIndex: 0 };
  }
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
    `가격: ${product.productPrice}원`,
    `카테고리: ${product.categoryName || CATEGORIES[product._categoryId] || ""}`,
    product.isRocket ? "로켓배송 상품" : "",
    brief.angle ? `\n[이 글의 각도] ${brief.angle}` : "",
    brief.reason ? `[이 상품을 고른 이유] ${brief.reason.replace(/\n/g, " ")}` : "",
    "",
    "요구사항:",
    "- 첫 줄은 '# 제목' (클릭하고 싶되 과장·허위는 금지)",
    "- 800~1200자, 자연스러운 한국어 마크다운, 소제목(##) 활용",
    "- 어떤 사람에게 좋은지, 장점, 고를 때 팁을 구체적으로",
    "- 광고처럼 들리지 않게 솔직하고 담백하게. 없는 기능을 지어내지 말 것",
    "- 가격/사양은 바뀔 수 있으니 단정적 수치 남발 금지",
    "- ⚠️ 상품 이미지/구매 링크/수수료 문구는 절대 넣지 마. (시스템이 자동으로 붙임)",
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

  let pick, brief = {};
  if (SCOUT) {
    const scouted = await scoutProduct({
      excludeIds: posted,
      categoryIds: [categoryId, categoryId2],
    });
    if (scouted.ok) {
      pick = scouted.product;
      brief = scouted;
    } else {
      console.log(`   ⚠️ 스카우트 실패(${scouted.error}) — 카테고리 베스트로 폴백`);
    }
  }
  if (!pick) {
    console.log(`📦 카테고리 ${categoryId}(${CATEGORIES[categoryId] || ""}) 베스트 조회…`);
    const products = await bestCategory(categoryId, LIMIT);
    pick = products.find((p) => !posted.has(String(p.productId)));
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
  if (!article || article.length < 30) {
    console.error("❌ 글 생성 실패(빈 결과). claude 로그인/실행을 확인하세요.");
    return false;
  }
  const { title, body } = splitTitle(article);
  const finalBody = [
    body,
    "",
    "---",
    "",
    `![${pick.productName}](${pick.productImage})`,
    "",
    "### 🛒 가격·재고 확인하기",
    `**[${pick.productName} 보러 가기](${pick.productUrl})**  ·  ${pick.productPrice}원~`,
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
  const post = await createPost({
    title,
    content: mdToHtml(finalBody),
    status: STATUS,
    categories,
  });
  const link = post.link || `(#${post.id})`;
  console.log(`✅ 발행 완료! ${link}`);

  // 4) 기록 (중복 방지 + 피드)
  state.postedIds.push(String(pick.productId));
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

  // 5) 쇼츠는 서지우(유튜브 총괄)에게 위임. 20~40분 걸리므로 detached 로 던지고 즉시 반환한다.
  if (SHORTS) delegateShorts(pick, brief);
  return true;
}

// 서지우에게 쇼츠 제작을 맡긴다. bg 러너로 분리 실행 → 완료 시 텔레그램 자동 보고.
function delegateShorts(product, brief = {}) {
  const price = Number(product.productPrice).toLocaleString();
  const task = [
    `살까말까 채널 쇼츠 신규 제작+업로드 과제. 상품은 내가 골라뒀어.`,
    ``,
    `상품명: ${product.productName}`,
    `가격: ${price}원${product.isRocket ? " · 로켓배송" : ""}`,
    `상품 이미지: ${product.productImage}`,
    `제휴 링크: ${product.productUrl}`,
    brief.hook ? `추천 훅(참고, 더 좋은 게 있으면 바꿔도 됨): ${brief.hook}` : "",
    brief.reason ? `이 상품을 고른 이유: ${brief.reason.replace(/\n/g, " ")}` : "",
    ``,
    `제작 지시:`,
    `1. 상품 페이지를 직접 확인해 가격·할인율·리뷰수·옵션을 사실대로 파악해라. 확인 안 된 수치·효능은 절대 말하지 마라.`,
    `2. 기존 살까말까 쇼츠(ads/salkkamalkka/)의 톤과 파이프라인 규칙을 따라라 — 세로 27~35초, 첫 3초 강한 훅, TTS 는 숫자를 한글 발음으로(만사백칠십 원), 자막은 숫자 표기(cap 오버라이드).`,
    `3. 상품 이미지는 위 URL 에서 받아 쓰고, 부족한 실사는 Pexels 로 채워라. 생성 연출 컷을 섞으면 더 좋다.`,
    `4. 완성본은 src/video-qc.js 검수 게이트를 통과해야만 업로드. 실패 시 최대 2회 수정 재렌더, 그래도 실패면 보류하고 사유를 보고해라.`,
    `5. ads/salkkamalkka/ 에 다음 번호로 저장. 설명란에 구매 링크와 "이 영상은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다." 고지문 필수. 태그 살까말까/shorts.`,
    `6. 대기·감시 작업 금지, 동기적으로 끝내고 마지막 줄에 영상 URL 과 QC 요약을 출력해라.`,
  ]
    .filter(Boolean)
    .join("\n");

  const label = `쇼츠-${product.productName.slice(0, 14)}`;
  try {
    const child = spawn(
      process.execPath,
      [join(ROOT, "src", "bg.js"), label, process.execPath, join(ROOT, "src", "agent-cli.js"), "seo-ji-woo", task],
      { cwd: ROOT, env: process.env, detached: true, stdio: "ignore" }
    );
    child.unref();
    console.log(`🎬 쇼츠 제작을 서지우에게 위임했어 (백그라운드: ${label})`);
  } catch (e) {
    console.error(`⚠️ 쇼츠 위임 실패: ${e.message} (글 발행은 정상)`);
  }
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
      ` / 쇼츠: ${SHORTS ? "서지우 위임" : "끔"} / 글 상태: ${STATUS}` +
      (ONCE || DRY ? "" : ` / 간격 ${Math.round(INTERVAL_MS / 3600000)}시간`)
  );

  // 한 번 실행
  try {
    await cycle();
  } catch (err) {
    console.error("사이클 오류:", err.message);
  }

  if (ONCE || DRY) return;

  // 정기 반복 (중복 실행 방지를 위해 setTimeout 체인)
  const loop = async () => {
    try {
      await cycle();
    } catch (err) {
      console.error("사이클 오류:", err.message);
    }
    setTimeout(loop, INTERVAL_MS);
  };
  setTimeout(loop, INTERVAL_MS);
}

main().catch((err) => {
  console.error("치명적 오류:", err.message);
  process.exitCode = 1;
});
