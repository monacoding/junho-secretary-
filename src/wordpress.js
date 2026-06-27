// WordPress 블로그에 글을 자동 게시한다 (REST API).
// 마크다운 본문(첫 줄 '# 제목')을 받아 HTML 로 변환 후 새 글을 발행한다.
//   node src/wordpress.js "마크다운 본문"   또는   node src/wordpress.js @파일
//
// 인증은 src/wpapi.js 가 .env 로 자동 선택한다(둘 중 하나):
//   A) WordPress.com: WPCOM_TOKEN + WORDPRESS_SITE
//   B) 자체 호스팅/Business: WORDPRESS_BASE_URL + WORDPRESS_USERNAME + WORDPRESS_APP_PASSWORD
// 선택:
//   WORDPRESS_STATUS        publish(기본) | draft | pending | private
//   WORDPRESS_CATEGORY_IDS  카테고리 ID 목록(쉼표) 예: 3,7
import "./config.js"; // .env 로드
import { appendToFeed } from "./store.js";
import { readContentArg } from "./util.js";
import { mdToHtml, splitTitle } from "./markdown.js";
import { hasClient, createPost } from "./wpapi.js";

const status = process.env.WORDPRESS_STATUS || "publish";
const categoryIds = (process.env.WORDPRESS_CATEGORY_IDS || "")
  .split(",")
  .map((s) => Number(s.trim()))
  .filter((n) => Number.isFinite(n) && n > 0);

const content = readContentArg(process.argv[2]);

async function main() {
  if (!content) {
    console.error('사용법: node src/wordpress.js "마크다운 본문" | @파일');
    process.exitCode = 1;
    return;
  }
  if (!hasClient()) {
    console.error(
      "WordPress 자격증명 없음 (.env 에 WPCOM_TOKEN+WORDPRESS_SITE 또는 " +
        "WORDPRESS_BASE_URL+WORDPRESS_USERNAME+WORDPRESS_APP_PASSWORD)."
    );
    process.exitCode = 1;
    return;
  }

  const { title, body } = splitTitle(content);
  const html = mdToHtml(body);

  const json = await createPost({ title, content: html, status, categories: categoryIds });
  const link = json.link || `(#${json.id})`;
  console.log(
    `✅ WordPress 게시 완료! (${status === "publish" ? "발행" : status}) ${link}`
  );
  appendToFeed({
    title,
    summary: body.slice(0, 120),
    channel: "wordpress",
    posted: status === "publish",
    permalink: link,
    wordpressPostId: json.id,
    wordpressStatus: status,
    createdAt: new Date().toISOString(),
  });
}

main().catch((e) => {
  console.error("WordPress 오류:", e.message);
  process.exitCode = 1;
});
