// 이미 발행된 쿠팡 제휴 글의 대가성 고지문을 본문 최상단으로 이동/추가하는 일괄 수정 스크립트.
// 쿠팡 파트너스 반려(2026-07) 대응: 문구가 하단에 있으면 상단에 눈에 띄는 스타일로 추가한다.
//   node scripts/fix-coupang-disclosure.js          → 대상 목록만 출력(드라이런)
//   node scripts/fix-coupang-disclosure.js --apply  → 실제 수정
import { wp } from "../src/wpapi.js";
import { DISCLOSURE, DISCLOSURE_TOP_HTML } from "../src/coupang-post.js";

const APPLY = process.argv.includes("--apply");
const KEYWORD = "쿠팡 파트너스";

const posts = [];
for (let page = 1; page <= 10; page++) {
  const batch = await wp("GET", `/posts?search=${encodeURIComponent(KEYWORD)}&per_page=50&page=${page}&_fields=id,link,title,content`);
  posts.push(...batch);
  if (batch.length < 50) break;
}
console.log(`검색된 글: ${posts.length}개`);

let fixed = 0, okAlready = 0;
for (const p of posts) {
  const html = p.content?.rendered || "";
  // 본문 앞 400자 안에 고지문이 있으면 이미 준수
  if (html.slice(0, 400).includes(DISCLOSURE.slice(0, 20))) { okAlready++; continue; }
  if (!html.includes(DISCLOSURE.slice(0, 20))) {
    console.log(`- [문구 자체 없음 → 상단 추가] #${p.id} ${p.title.rendered}`);
  } else {
    console.log(`- [하단에만 있음 → 상단 추가] #${p.id} ${p.title.rendered}`);
  }
  if (APPLY) {
    await wp("POST", `/posts/${p.id}`, { content: DISCLOSURE_TOP_HTML + "\n" + html });
    fixed++;
  }
}
console.log(`이미 준수 ${okAlready}개 · ${APPLY ? `수정 완료 ${fixed}개` : "드라이런(--apply 로 실제 수정)"}`);
