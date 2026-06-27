// WordPress 관리 도구 — 목록 확인 / 중복 정리.
//   node src/wp-tool.js list                  페이지·글·카테고리 목록(제목+ID)
//   node src/wp-tool.js dedupe                제목이 중복된 페이지/글 정리 미리보기
//   node src/wp-tool.js dedupe --apply        실제로 삭제(가장 먼저 만든 것만 남김)
//
// 인증은 .env (WPCOM_TOKEN+WORDPRESS_SITE 등) — src/wpapi.js 참고.
import "./config.js";
import { hasClient, client, wp } from "./wpapi.js";

const cmd = process.argv[2] || "list";
const APPLY = process.argv.includes("--apply");

const title = (x) => (x?.title?.rendered ?? x?.title ?? "").trim();

async function listType(type) {
  // status 를 넓게 잡아 초안/비공개도 포함.
  return wp("GET", `/${type}?per_page=100&status=publish,draft,pending,private,future`).catch(
    () => []
  );
}

async function list() {
  for (const type of ["pages", "posts"]) {
    const items = await listType(type);
    console.log(`\n=== ${type} (${items.length}) ===`);
    for (const it of items) console.log(`#${it.id}  [${it.status}]  ${title(it)}`);
  }
  const cats = await wp("GET", "/categories?per_page=100").catch(() => []);
  console.log(`\n=== categories (${cats.length}) ===`);
  for (const c of cats) console.log(`#${c.id}  ${c.name}  (글 ${c.count})`);
}

async function dedupe() {
  for (const type of ["pages", "posts"]) {
    const items = await listType(type);
    // 제목별로 묶어서, 가장 작은 ID(먼저 생성)만 남기고 나머지는 삭제 후보.
    const byTitle = new Map();
    for (const it of items) {
      const key = title(it);
      if (!byTitle.has(key)) byTitle.set(key, []);
      byTitle.get(key).push(it);
    }
    const toDelete = [];
    for (const [key, group] of byTitle) {
      if (group.length <= 1) continue;
      group.sort((a, b) => a.id - b.id);
      const keep = group[0];
      const dup = group.slice(1);
      console.log(`• "${key}" — ${group.length}개 → #${keep.id} 유지, 삭제: ${dup.map((d) => "#" + d.id).join(", ")}`);
      toDelete.push(...dup.map((d) => ({ type, id: d.id })));
    }
    if (!toDelete.length) {
      console.log(`(${type}: 중복 없음)`);
      continue;
    }
    if (!APPLY) {
      console.log(`  → 삭제하려면: node src/wp-tool.js dedupe --apply`);
      continue;
    }
    for (const d of toDelete) {
      try {
        await wp("DELETE", `/${d.type}/${d.id}?force=true`);
        console.log(`  🗑 삭제됨: ${d.type} #${d.id}`);
      } catch (e) {
        console.warn(`  ⚠️ 삭제 실패 ${d.type} #${d.id}: ${e.message}`);
      }
    }
  }
}

async function main() {
  if (!hasClient()) {
    console.error("❌ WordPress 자격증명 없음 (.env 의 WPCOM_TOKEN + WORDPRESS_SITE).");
    process.exitCode = 1;
    return;
  }
  console.log(`🔗 ${client.label}`);
  if (cmd === "list") await list();
  else if (cmd === "dedupe") await dedupe();
  else console.error(`알 수 없는 명령: ${cmd} (list | dedupe)`);
}

main().catch((e) => {
  console.error("오류:", e.message);
  process.exitCode = 1;
});
