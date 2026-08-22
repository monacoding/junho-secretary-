// 카테고리 슬러그를 영문으로 바꾼다 — 한글 슬러그는 URL 이 퍼센트 인코딩으로 길게 깨져 보인다.
//
// 주의: WordPress.com 은 슬러그 변경 요청을 받으면 기존 term 을 고치는 게 아니라 새 term 을 만들고
// 글을 그쪽으로 옮긴다(실측 2026-07-22). 그래서 옛 ID 로 글을 옮기려 하면 카테고리가 통째로 비어버린다.
// 여기서는 바꾸기 전에 소속 글을 기록해두고, 바꾼 뒤 새 ID 로 다시 붙여 유실을 막는다.
//   node scripts/fix-category-slugs.js --apply
import "../src/config.js";
import { wp } from "../src/wpapi.js";

const APPLY = process.argv.includes("--apply");

const TARGET = [
  { name: "조선·해양",   slug: "shipbuilding" },
  { name: "산업·글로벌", slug: "industry" },
  { name: "테크·AI",     slug: "tech" },
  { name: "쇼핑",         slug: "shopping" },
  { name: "인사이트",     slug: "insight" },
];

const cats = await wp("GET", "/categories?per_page=50&_fields=id,name,slug");
for (const t of TARGET) {
  const cur = cats.find((c) => c.name === t.name);
  if (!cur) { console.log(`⚠️ "${t.name}" 없음 — 건너뜀`); continue; }
  if (decodeURIComponent(cur.slug) === t.slug) { console.log(`✓ ${t.name} 이미 /${t.slug}`); continue; }

  // 바꾸기 전에 소속 글을 전부 기록한다.
  const posts = [];
  for (let page = 1; page <= 10; page++) {
    const b = await wp("GET", `/posts?categories=${cur.id}&per_page=50&page=${page}&_fields=id`).catch(() => []);
    posts.push(...b.map((p) => p.id));
    if (b.length < 50) break;
  }
  console.log(`${t.name}: ${posts.length}편 보유 → /${t.slug} 로 변경`);
  if (!APPLY) continue;

  await wp("POST", `/categories/${cur.id}`, { slug: t.slug }).catch((e) => console.log(`   변경 실패: ${e.message}`));

  // 변경 뒤 실제 ID 를 다시 찾는다(새 term 이 생겼을 수 있다).
  const after = await wp("GET", "/categories?per_page=50&_fields=id,name,slug");
  const now = after.find((c) => c.name === t.name);
  if (!now) { console.log("   ⚠️ 변경 후 카테고리를 못 찾음 — 수동 확인 필요"); continue; }
  console.log(`   ↳ id ${cur.id} → ${now.id} (/${decodeURIComponent(now.slug)})`);

  // 떨어진 글이 있으면 새 ID 로 다시 붙인다.
  let rebound = 0;
  for (const id of posts) {
    const p = await wp("GET", `/posts/${id}?_fields=id,categories`).catch(() => null);
    if (!p || p.categories?.includes(now.id)) continue;
    await wp("POST", `/posts/${id}`, { categories: [now.id] }).then(() => rebound++).catch(() => {});
  }
  console.log(`   ↳ 재배치 ${rebound}편`);
}

const final = await wp("GET", "/categories?per_page=50&_fields=id,name,slug,count");
console.log("\n── 최종 ──");
final.forEach((c) => console.log(`  ${String(c.count).padStart(3)}편  /${decodeURIComponent(c.slug)}  ${c.name}`));
