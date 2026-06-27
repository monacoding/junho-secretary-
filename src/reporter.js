// 기자 에이전트 CLI — 주제를 주면 조사·정리해 기사를 쓰고 detail.press 에 발행.
//   node src/reporter.js "주제" [카테고리]
//   npm run reporter -- "전기차 보조금 2026 정리" 뉴스
//   npm run reporter -- "가을 캠핑 입문 가이드"
//
// 전제: 'claude' CLI 로그인 + .env 의 WordPress 인증. 이미지까지 원하면 OPENAI_API_KEY.
import "./config.js";
import { hasClient } from "./wpapi.js";
import { writeArticle } from "./reporter-post.js";

// http(s) 로 시작하는 인자는 크롤링 출처 URL, 나머지는 주제/카테고리.
const args = process.argv.slice(2);
const urls = args.filter((a) => /^https?:\/\//i.test(a));
const rest = args.filter((a) => !/^https?:\/\//i.test(a));
const topic = rest[0] || "";
const category = rest[1] || null;

async function main() {
  if (!topic && !urls.length) {
    console.error('사용법: node src/reporter.js "주제" [카테고리]  |  node src/reporter.js "주제" <URL> [URL...]');
    process.exitCode = 1;
    return;
  }
  if (!hasClient()) {
    console.error("❌ WordPress 자격증명 없음 (.env 의 WPCOM_TOKEN + WORDPRESS_SITE).");
    process.exitCode = 1;
    return;
  }
  console.log(`📝 기자 에이전트: "${topic}"${category ? ` [${category}]` : ""}${urls.length ? ` · 출처 ${urls.length}개` : ""}`);
  console.log("🔎 조사·작성 중… (1~3분)");
  const r = await writeArticle({ topic, category, urls, stream: true });
  if (!r.ok) {
    console.error(`❌ 실패: ${r.error}`);
    process.exitCode = 1;
    return;
  }
  console.log(
    `✅ ${r.status === "publish" ? "발행" : r.status} 완료! [${r.category}]${r.image ? " 🖼" : ""}\n${r.link}`
  );
}

main().catch((e) => {
  console.error("치명적 오류:", e.message);
  process.exitCode = 1;
});
