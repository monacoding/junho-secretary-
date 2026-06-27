// detail.press 한 방에 정리하기 (가능한 건 전부 API 로).
//   npm run wp:fix                     공개 전환 + 중복 정리 + 홈페이지 재구성
//   npm run wp:fix -- --home-only      홈페이지만 재작성 (글 삭제 없음, 가장 안전)
//   npm run wp:fix -- --theme twentytwentyfour   테마까지 변경
//   npm run wp:fix -- --dry-run        무엇을 할지 미리보기(변경 없음)
//
// 각 단계는 best-effort (플랜/권한으로 막히면 건너뛰고 안내). WordPress.com(토큰) 기준.
import "./config.js";
import { hasClient, client, wp, wpcom, updateSettings } from "./wpapi.js";
import { homeBlocks } from "./home-design.js";

const DRY = process.argv.includes("--dry-run");
const HOME_ONLY = process.argv.includes("--home-only");
const themeArg = (() => {
  const i = process.argv.indexOf("--theme");
  return i !== -1 ? process.argv[i + 1] : null;
})();

const title = (x) => (x?.title?.rendered ?? x?.title ?? "").trim();
const listType = (type) =>
  wp("GET", `/${type}?per_page=100&status=publish,draft,pending,private,future`).catch(() => []);

// 홈페이지 블록(Ollama 스타일)은 src/home-design.js 의 homeBlocks() 가 생성한다.

// 워드프레스/테마 기본 샘플 콘텐츠(우리가 안 만든 것) — 삭제 대상.
const SAMPLE_TITLES = [
  "Hello World!",
  "Hello world!",
  "Sample Page",
  "샘플 페이지",
  "About",
  "이것은 예제 페이지입니다",
];

async function makePublic() {
  console.log("\n① 사이트 공개 전환…");
  if (DRY) return console.log("   (dry-run) launch + blog_public=1 + coming_soon off");
  let ok = false;
  // 1) 설정으로 공개 + coming soon 끄기
  try {
    await wpcom("POST", "/settings", {
      blog_public: 1,
      wpcom_coming_soon: 0,
      wpcom_public_coming_soon: 0,
    });
    console.log("   ✅ 공개 설정 적용 (blog_public=1, coming soon off)");
    ok = true;
  } catch (e) {
    console.warn(`   ⚠️ 설정 변경 실패: ${e.message}`);
  }
  // 2) 사이트 런치 (Coming Soon 해제 확정)
  try {
    await wpcom("POST", "/launch");
    console.log("   ✅ 사이트 런치 완료");
    ok = true;
  } catch (e) {
    console.warn(`   ⚠️ 런치 API 실패: ${e.message}`);
  }
  if (!ok) {
    console.warn(
      "   → API 로 공개 전환이 막혔어요. 관리자 상단 'Launch site' 버튼을 한 번 눌러주세요."
    );
  }
}

async function dedupe() {
  console.log("\n② 중복 페이지/글 정리…");
  for (const type of ["pages", "posts"]) {
    const items = await listType(type);
    const byTitle = new Map();
    for (const it of items) {
      const k = title(it);
      if (!byTitle.has(k)) byTitle.set(k, []);
      byTitle.get(k).push(it);
    }
    for (const [k, group] of byTitle) {
      if (group.length <= 1) continue;
      group.sort((a, b) => a.id - b.id);
      const dup = group.slice(1);
      console.log(`   • "${k}" ${group.length}개 → #${group[0].id} 유지, 삭제 ${dup.map((d) => "#" + d.id).join(",")}`);
      if (DRY) continue;
      for (const d of dup) {
        try {
          await wp("DELETE", `/${type}/${d.id}?force=true`);
        } catch (e) {
          console.warn(`     ⚠️ 삭제 실패 #${d.id}: ${e.message}`);
        }
      }
    }
  }
}

async function cleanupSamples() {
  console.log("\n②-2 기본 샘플 콘텐츠 삭제…");
  for (const type of ["pages", "posts"]) {
    const items = await listType(type);
    const samples = items.filter((it) => SAMPLE_TITLES.includes(title(it)));
    for (const s of samples) {
      console.log(`   • 삭제 대상 ${type} #${s.id} "${title(s)}"`);
      if (DRY) continue;
      try {
        await wp("DELETE", `/${type}/${s.id}?force=true`);
      } catch (e) {
        console.warn(`     ⚠️ 삭제 실패 #${s.id}: ${e.message}`);
      }
    }
    if (!samples.length) console.log(`   (${type}: 샘플 없음)`);
  }
}

async function rebuildHome() {
  console.log("\n③ 홈페이지 인기 구성으로 재작성…");
  const pages = await listType("pages");
  // 재실행 시 제목이 detail.press 로 바뀌어 있을 수 있으니 둘 다 인식.
  const home = pages
    .filter((p) => title(p) === "Home" || title(p) === "detail.press")
    .sort((a, b) => a.id - b.id)[0];
  const blog = pages.filter((p) => title(p) === "Blog").sort((a, b) => a.id - b.id)[0];
  if (!home) {
    console.warn("   ⚠️ 'Home' 페이지를 못 찾았어요. setup:site 를 먼저 실행하세요.");
    return;
  }
  if (DRY) return console.log(`   (dry-run) Home #${home.id} 제목→detail.press + 뉴스룸 구성 + 첫 페이지 지정`);
  const cats = await wp("GET", "/categories?per_page=100").catch(() => []);
  try {
    // 제목을 detail.press 로 바꿔 상단 "Home" 중복 제거.
    await wp("POST", `/pages/${home.id}`, { title: "detail.press", content: homeBlocks(cats) });
    console.log(`   ✅ 홈페이지(#${home.id}) 재작성 (제목 detail.press)`);
  } catch (e) {
    console.warn(`   ⚠️ 홈 재작성 실패: ${e.message}`);
  }
  try {
    const settings = { show_on_front: "page", page_on_front: home.id };
    if (blog) settings.page_for_posts = blog.id;
    await updateSettings(settings);
    console.log("   ✅ 정적 첫 페이지(Home) + 글 목록(Blog) 지정");
  } catch (e) {
    console.warn(`   ⚠️ 첫 페이지 지정 실패(관리자 설정>읽기에서 수동): ${e.message}`);
  }
}

async function switchTheme() {
  if (!themeArg) return;
  console.log(`\n④ 테마 변경 → ${themeArg}…`);
  if (DRY) return console.log("   (dry-run)");
  try {
    await wpcom("POST", "/themes/mine", { theme: themeArg });
    console.log(`   ✅ 테마 적용: ${themeArg}`);
  } catch (e) {
    console.warn(`   ⚠️ 테마 변경 실패: ${e.message} (관리자 > 외모 > 테마에서 변경)`);
  }
}

async function main() {
  if (!hasClient()) {
    console.error("❌ WordPress 자격증명 없음 (.env 의 WPCOM_TOKEN + WORDPRESS_SITE).");
    process.exitCode = 1;
    return;
  }
  console.log(`🔗 ${client.label}${DRY ? " · DRY RUN" : ""}${HOME_ONLY ? " · HOME ONLY" : ""}`);
  if (HOME_ONLY) {
    // 홈만 안전하게 재작성 — 공개전환/중복정리/샘플삭제 건너뜀 (글 삭제 없음).
    await rebuildHome();
    console.log("\n🏁 홈만 반영 완료! detail.press 에서 확인해보세요.");
    return;
  }
  await makePublic();
  await dedupe();
  await cleanupSamples();
  await rebuildHome();
  await switchTheme();
  console.log("\n🏁 완료! detail.press 에서 확인해보세요.");
}

main().catch((e) => {
  console.error("오류:", e.message);
  process.exitCode = 1;
});
