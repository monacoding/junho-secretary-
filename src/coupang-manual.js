// 쿠팡 수동 링크 모드 — API 최종 승인 전에도 쓸 수 있다.
// 직접 만든 쿠팡 제휴 링크를 주면, claude(구독)가 그 상품을 파악해 소개글을 쓰고,
// 제휴 링크 + 수수료 고지문을 붙여 detail.press(WordPress)에 발행한다.
//
//   node src/coupang-manual.js "<쿠팡_제휴링크>" "[상품명 힌트(선택)]"
//   npm run coupang:manual -- "https://link.coupang.com/a/XXXX" "무선 가습기"
//
// 전제: 'claude' CLI 설치+구독 로그인, .env 에 WordPress 인증(WPCOM_TOKEN+WORDPRESS_SITE).
import "./config.js"; // .env 로드
import { hasClient } from "./wpapi.js";
import { postFromUrl } from "./coupang-post.js";

const url = process.argv[2];
const hint = process.argv[3] || "";

async function main() {
  if (!url || !/^https?:\/\//.test(url)) {
    console.error('사용법: node src/coupang-manual.js "<쿠팡_제휴링크>" "[상품명 힌트]"');
    process.exitCode = 1;
    return;
  }
  if (!hasClient()) {
    console.error("❌ WordPress 자격증명 없음 (.env 의 WPCOM_TOKEN + WORDPRESS_SITE).");
    process.exitCode = 1;
    return;
  }

  console.log(`🔗 상품 링크: ${url}`);
  console.log("✍️  claude 로 소개글 작성 중… (1~3분)");
  const r = await postFromUrl({ url, hint, stream: true });
  if (!r.ok) {
    console.error(`❌ 실패: ${r.error}`);
    process.exitCode = 1;
    return;
  }
  console.log(`✅ 발행 완료! (${r.status === "publish" ? "발행" : r.status}) ${r.link}`);
}

main().catch((err) => {
  console.error("치명적 오류:", err.message);
  process.exitCode = 1;
});
