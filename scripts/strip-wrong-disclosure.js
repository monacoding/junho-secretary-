// 쿠팡 제휴 글이 아닌 글(조선 뉴스 등)에 잘못 붙은 대가성 고지문을 걷어내는 일회성 정리 스크립트.
// 원인: content-audit.js 의 --fix 가 카테고리 구분 없이 최근 글 전체에 고지문을 삽입했다(2026-07-22 수정).
//   node scripts/strip-wrong-disclosure.js          → 대상 목록만 출력(드라이런)
//   node scripts/strip-wrong-disclosure.js --apply  → 실제 제거
import "../src/config.js";
import { wp } from "../src/wpapi.js";
import { DISCLOSURE } from "../src/coupang-post.js";
import { isCoupangPost } from "../src/content-audit.js";

const APPLY = process.argv.includes("--apply");

// 고지문이 들어간 글 전체를 훑고, 그중 쿠팡 링크가 없는 글만 대상으로 삼는다.
const posts = [];
for (let page = 1; page <= 10; page++) {
  const batch = await wp(
    "GET",
    `/posts?search=${encodeURIComponent("쿠팡 파트너스")}&per_page=50&page=${page}&_fields=id,link,title,content`
  );
  posts.push(...batch);
  if (batch.length < 50) break;
}

const targets = posts.filter((p) => !isCoupangPost(p.content?.rendered || "") && (p.content?.rendered || "").includes(DISCLOSURE.slice(0, 20)));
console.log(`고지문 포함 글 ${posts.length}개 중 쿠팡 링크 없는 글 ${targets.length}개`);

let fixed = 0;
for (const p of targets) {
  console.log(`- #${p.id} ${p.title.rendered}`);
  if (!APPLY) continue;
  // 고지문이 들어간 <p> 단락만 통째로 제거한다.
  const html = p.content.rendered.replace(new RegExp(`<p[^>]*>\\s*${DISCLOSURE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*</p>\\s*`, "g"), "");
  if (html === p.content.rendered) {
    console.log(`   ↳ ⚠️ 단락 형태가 달라 자동 제거 실패 — 수동 확인 필요`);
    continue;
  }
  await wp("POST", `/posts/${p.id}`, { content: html });
  fixed++;
  console.log(`   ↳ 제거 완료`);
}
console.log(APPLY ? `제거 완료 ${fixed}개` : "드라이런(--apply 로 실제 제거)");
