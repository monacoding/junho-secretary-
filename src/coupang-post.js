// 쿠팡 제휴 링크 1개 → claude 소개글 작성 → 제휴링크+수수료 고지 부착 → WordPress 발행.
// 수동 CLI(coupang-manual.js)와 텔레그램 봇(coupang-telegram.js)이 공유하는 핵심 로직.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { ROOT, config } from "./config.js";
import { createPost, ensureCategory, uploadMedia } from "./wpapi.js";
import { mdToHtml, splitTitle, assertPublishableArticle } from "./markdown.js";
import { appendToFeed } from "./store.js";
import { personaBlock } from "./prompts.js";
import { hasImageAgent, generateImage } from "./image-agent.js";
import { auditRules } from "./audit-rules.js";
import { guardPublish } from "./usage-guard.js";

const TIMEOUT_MS = Number(process.env.AUTOBOT_TIMEOUT_MS || 300000);
const STATUS = process.env.COUPANG_STATUS || process.env.WORDPRESS_STATUS || "publish";
export const WP_CATEGORY = process.env.COUPANG_WP_CATEGORY || "쇼핑추천";

export const DISCLOSURE =
  "이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.";
// 쿠팡 파트너스 가이드: 대가성 문구는 제목 또는 본문 최상단에, 본문보다 크거나 눈에 띄는 색으로,
// 조건부 표현 없이 기재해야 승인된다(2026-07 반려 사유). 링크·이미지·태그보다 먼저 와야 한다.
export const DISCLOSURE_TOP_HTML =
  `<p style="font-size:1.15em;font-weight:700;color:#d32f2f;">${DISCLOSURE}</p>`;

// claude 출력 정리: 끝의 DONE, 전체를 감싼 코드펜스 제거.
function cleanArticle(s) {
  let t = String(s || "").trim();
  t = t.replace(/\n?DONE\s*$/i, "").trim();
  const fence = t.match(/^```[a-z]*\n([\s\S]*?)\n```$/i);
  if (fence) t = fence[1].trim();
  return t;
}

// 메시지에서 쿠팡 링크 추출 (link.coupang.com / coupang.com).
export function extractCoupangUrl(text = "") {
  const m = String(text).match(
    /https?:\/\/(?:link\.coupang\.com|(?:www\.)?coupang\.com)\/[^\s]+/i
  );
  return m ? m[0] : null;
}

// 메시지에서 일반 URL 전부 추출 (쿠팡 링크는 제외 — 그건 광고 플로우로).
export function extractUrls(text = "") {
  const all = String(text).match(/https?:\/\/[^\s]+/gi) || [];
  return all.filter((u) => !/(?:link\.coupang\.com|coupang\.com)/i.test(u));
}

// claude(구독)로 상품 소개 본문을 파일에 쓰게 한다. (게시는 우리가 직접 함)
function runClaude(url, hint, file, { stream = false } = {}) {
  const prompt = [
    personaBlock(),
    "너는 쿠팡 상품을 소개하는 한국어 블로그 작성자야.",
    "아래 쿠팡 상품 링크의 상품을 소개하는 글을 써줘.",
    "",
    `상품 링크: ${url}`,
    `상품명 힌트: ${hint || "(없음 — 링크를 열어 직접 파악)"}`,
    "",
    "먼저 WebFetch 로 위 링크(리다이렉트된 상품 페이지)를 열어 어떤 상품인지 파악해.",
    "",
    "‼️ 만약 상품 페이지가 차단(403 등)되어 어떤 상품인지 전혀 알 수 없고,",
    "   상품명 힌트도 '(없음)' 이라면 — 절대 지어내지 말고, 글도 쓰지 말고,",
    "   파일도 만들지 말고 정확히 'NEEDINFO' 한 단어만 출력하고 종료해.",
    "",
    "상품을 파악할 수 있으면(또는 힌트가 있으면) 아래 요건으로 글을 작성해:",
    "- 첫 줄은 '# 제목' (클릭하고 싶되 과장·허위 금지)",
    "- ⚠️ 제목과 첫 문단은 반드시 '뭘 살지 고민하는 비교 구도'로 시작해라. 이게 이 글의 진입 훅이다.",
    "  두 선택지를 나란히 놓고 고민하는 장면으로 열어야 읽는 사람이 자기 고민과 겹쳐 클릭한다.",
    "  예: '목에 거는 거 vs 손에 드는 거, 3일 고민하다 결론 냈다' / '저가형이랑 뭐가 다른데?' /",
    "      'A 사려다 B 샀다 — 이유는 하나였다' / '둘 중 뭘 사야 하나 싶었는데'",
    "  비교 대상은 경쟁 제품군·구형/신형·타입 차이처럼 실제로 사람들이 저울질하는 걸로 잡아라.",
    "  단, 가격으로 비교하지 마라(금액·할인율 표현 금지 규칙과 충돌). 지어낸 비교도 금지.",
    "- 800~1200자, 자연스러운 한국어 마크다운, 소제목(##) 활용",
    "- 어떤 사람에게 좋은지, 장점·특징, 고를 때 팁을 구체적으로",
    "- 솔직하고 담백하게. 없는 기능을 지어내지 말 것",
    "- 본문에 상품 이미지가 도움되면 1장만 ![설명](이미지URL) 형태로 넣어도 됨",
    "- ⚠️ 구매 링크와 수수료 문구는 넣지 마. (시스템이 자동으로 붙임)",
    auditRules(),
    "",
    `완성한 글(마크다운)만 파일 "${file}" 에 저장하고, 게시는 하지 마.`,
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
    child.stdout.on("data", (d) => {
      out += d;
      if (stream) process.stdout.write(d);
    });
    let err = "";
    child.stderr.on("data", (d) => {
      err += d;
      if (stream) process.stderr.write(d);
    });
    child.on("error", (e) => {
      clearTimeout(timer);
      resolve({ ok: false, error: e.message });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      // 파일이 있으면 파일을, 없으면 stdout(=claude 가 그냥 출력한 경우)을 사용.
      resolve({ ok: true, out, err, code, fileExists: existsSync(file) });
    });
  });
}

// 쿠팡 링크로 글을 생성·발행한다. 반환: { ok, title, link, status, error }
export async function postFromUrl({ url, hint = "", stream = false, image = null } = {}) {
  if (!url) return { ok: false, error: "링크가 없습니다." };

  // 클로드 토큰(사용량) 소진 상태면 글 작성·발행 자체를 하지 않는다.
  const preBlock = guardPublish();
  if (preBlock) return preBlock;

  mkdirSync(join(ROOT, "tmp"), { recursive: true });
  const file = join(ROOT, "tmp", `coupang-${Date.now()}.md`);

  const r = await runClaude(url, hint, file, { stream });
  if (!r.ok) return { ok: false, error: r.error };

  // 이번 실행 중에 사용량이 소진됐으면 기록하고 발행하지 않는다.
  const midBlock = guardPublish(r);
  if (midBlock) return midBlock;

  // 파일이 있으면 파일, 없으면 claude 가 화면에 출력한 내용을 글로 사용.
  let article = r.fileExists ? readFileSync(file, "utf8") : r.out || "";
  article = cleanArticle(article);

  // 상품 파악 실패: claude 가 NEEDINFO 를 냈거나, 제대로 된 글(# 제목)이 아니면 발행 금지.
  const needInfo =
    /(^|\b)NEEDINFO(\b|$)/i.test(article) || !/^#\s+\S/m.test(article);
  if (needInfo) {
    return {
      ok: false,
      needInfo: true,
      error:
        "상품을 자동으로 파악하지 못했어요(쿠팡이 상품 페이지 접근을 차단).\n" +
        "링크와 함께 상품명을 보내주세요.\n예) " +
        `${url} 한일 미니 가습기 2L`,
    };
  }
  const gate = assertPublishableArticle(article);
  if (!gate.ok) {
    const tail = (r.err || r.out || "").trim().slice(-300);
    return {
      ok: false,
      error: `발행 차단 — ${gate.reason}. claude 로그인/실행을 확인하세요.${tail ? "\n" + tail : ""}`,
    };
  }

  const { title, body } = splitTitle(article);

  // 이미지: 사진이 제공되면 그걸, 없으면 이미지 에이전트로 자동 생성 → 업로드.
  let featuredMedia, imgUrl;
  let imageToUpload = image?.buffer ? image : null;
  if (!imageToUpload && hasImageAgent()) {
    try {
      imageToUpload = await generateImage({ title, category: "쇼핑", hint });
    } catch (e) {
      console.error("이미지 생성 실패(글은 발행):", e.message);
    }
  }
  if (imageToUpload?.buffer) {
    try {
      const m = await uploadMedia(imageToUpload);
      featuredMedia = m.id;
      imgUrl = m.url;
    } catch (e) {
      console.error("이미지 업로드 실패(글은 그대로 발행):", e.message);
    }
  }

  const finalBody = [
    imgUrl ? `![${title}](${imgUrl})\n` : "",
    body,
    "",
    "---",
    "",
    "### 🛒 상품 보러 가기",
    `**[지금 가격·재고 확인하기](${url})**`,
    "",
    `> ${DISCLOSURE}`,
  ].join("\n");

  let categories = [];
  try {
    categories = [await ensureCategory(WP_CATEGORY)];
  } catch {
    /* 카테고리 실패해도 글은 올린다 */
  }

  const post = await createPost({
    title,
    content: DISCLOSURE_TOP_HTML + "\n" + mdToHtml(finalBody),
    status: STATUS,
    categories,
    featuredMedia,
  });
  const link = post.link || `(#${post.id})`;

  appendToFeed({
    title,
    summary: body.slice(0, 120),
    channel: "coupang",
    posted: STATUS === "publish",
    permalink: link,
    coupangUrl: url,
    createdAt: new Date().toISOString(),
  });

  return { ok: true, title, link, status: STATUS };
}
