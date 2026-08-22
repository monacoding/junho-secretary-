// detail.press 카테고리 재편 — 편집국 4부서 + 인사이트 체제로 정리하는 일회성 스크립트.
// 기존 카테고리를 지우고 새로 만들면 글의 소속이 끊기므로, 있는 카테고리의 이름·슬러그만 바꾸고
// 글을 옮긴 뒤 빈 카테고리를 지운다.
//   node scripts/reorg-categories.js          → 계획만 출력(드라이런)
//   node scripts/reorg-categories.js --apply  → 실제 반영
import "../src/config.js";
import { wp } from "../src/wpapi.js";

const APPLY = process.argv.includes("--apply");

// 살릴 카테고리 — 이름과 슬러그를 편집국 체제에 맞춘다.
const RENAME = [
  { id: 127493,   name: "조선·해양",   slug: "shipbuilding" },
  { id: 17305812, name: "산업·글로벌", slug: "industry" },
  { id: 10935853, name: "테크·AI",     slug: "tech" },
  { id: 625112,   name: "쇼핑",         slug: "shopping" },
  { id: 46612754, name: "인사이트",     slug: "insight" },
];

// 글 재배치 — 주제에 맞는 부서로 옮긴다.
const MOVE = [
  { posts: [62],         to: 127493,   why: "MOF 선박 탄소중립 = 조선" },
  { posts: [61, 60, 89], to: 17305812, why: "코스닥·차트지표 = 경제" },
  { posts: [56],         to: 10935853, why: "IT 뉴스 정리 = 테크" },
  { posts: [57, 58, 59, 19, 276], to: 625112, why: "제품 테스트·리뷰 = 쇼핑" },
  { posts: [20, 11],     to: 46612754, why: "사이트 소개·에세이 = 인사이트" },
];

// 비워진 뒤 지울 카테고리.
const DELETE = [
  { id: 21478482,  name: "라이프" },
  { id: 484304,    name: "리뷰" },
  { id: 392771445, name: "쇼핑추천" },
  { id: 1450562,   name: "에세이" },
];

console.log("── 이름·슬러그 변경 ──");
for (const c of RENAME) {
  console.log(`  #${c.id} → ${c.name} (/${c.slug})`);
  if (APPLY) await wp("POST", `/categories/${c.id}`, { name: c.name, slug: c.slug })
    .then(() => console.log("     ↳ 완료"))
    .catch((e) => console.log(`     ↳ 실패: ${e.message}`));
}

console.log("\n── 글 재배치 ──");
for (const m of MOVE) {
  for (const id of m.posts) {
    console.log(`  #${id} → ${m.to}  (${m.why})`);
    if (APPLY) await wp("POST", `/posts/${id}`, { categories: [m.to] })
      .then(() => console.log("     ↳ 완료"))
      .catch((e) => console.log(`     ↳ 실패: ${e.message}`));
  }
}

console.log("\n── 빈 카테고리 삭제 ──");
for (const c of DELETE) {
  // 지우기 전에 정말 비었는지 확인한다 — 글이 남아 있으면 Uncategorized 로 떨어져 유실된다.
  const left = await wp("GET", `/posts?categories=${c.id}&per_page=1&_fields=id`).catch(() => []);
  if (left.length) {
    console.log(`  #${c.id} ${c.name} — 글 ${left.length}편 남아있어 건너뜀`);
    continue;
  }
  console.log(`  #${c.id} ${c.name} 삭제`);
  if (APPLY) await wp("DELETE", `/categories/${c.id}?force=true`)
    .then(() => console.log("     ↳ 완료"))
    .catch((e) => console.log(`     ↳ 실패: ${e.message}`));
}

console.log(APPLY ? "\n반영 완료" : "\n드라이런(--apply 로 실제 반영)");
