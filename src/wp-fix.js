// detail.press 한 방에 정리하기 (가능한 건 전부 API 로).
//   npm run wp:fix                     공개 전환 + 중복 정리 + 홈페이지 재구성
//   npm run wp:fix -- --home-only      홈페이지만 재작성 (글 삭제 없음, 가장 안전)
//   npm run wp:fix -- --theme twentytwentyfour   테마까지 변경
//   npm run wp:fix -- --dry-run        무엇을 할지 미리보기(변경 없음)
//
// 각 단계는 best-effort (플랜/권한으로 막히면 건너뛰고 안내). WordPress.com(토큰) 기준.
import "./config.js";
import fs from "node:fs/promises";
import { hasClient, client, wp, wpcom, updateSettings, setCustomCss, getCustomCss, resolveCategoryLinks } from "./wpapi.js";
import {
  homeBlocks, flattenCss, sectionCategories, trioDesks, trioListCount,
  siteHeaderPart, siteFooterPart, postMetaPart, archiveTemplate, singleTemplate, TAGLINE,
} from "./home-design.js";

// 재측정용 사이트 도메인. client.site 는 wpcom 모드에서만 있어, basic 모드는 BASE_URL 에서 뽑는다.
const SITE = client?.site
  || (process.env.WORDPRESS_BASE_URL || process.env.WORDPRESS_SITE || "")
    .trim()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");

const DRY = process.argv.includes("--dry-run");
const HOME_ONLY = process.argv.includes("--home-only");
const themeArg = (() => {
  const i = process.argv.indexOf("--theme");
  return i !== -1 ? process.argv[i + 1] : null;
})();

const title = (x) => (x?.title?.rendered ?? x?.title ?? "").trim();

// 인증 실패(401/403)를 빈 배열로 삼키면 안 된다.
// 예전엔 .catch(() => []) 라서 토큰이 만료돼도 목록이 []가 되고,
// "'Home' 페이지를 못 찾았어요"(엉뚱한 진단)를 뱉은 뒤 종료코드 0 + "🏁 완료!"까지 찍었다.
// 아무것도 안 바뀌었는데 성공한 것처럼 보이는 게 가장 위험한 실패다.
// WordPress.com 의 wp/v2 프록시는 status 에 콤마로 여러 값을 주면 400 으로 거부한다
// (`status=publish,draft` → Invalid parameter(s): status). 상태별로 나눠 부르고 합친다.
const STATUSES = ["publish", "draft", "pending", "private", "future"];

const listType = async (type) => {
  const byId = new Map();
  for (const status of STATUSES) {
    try {
      const items = await wp("GET", `/${type}?per_page=100&status=${status}`);
      for (const it of items) byId.set(it.id, it);
    } catch (e) {
      if (e.status === 401 || e.status === 403) {
        console.error(`\n⛔ 인증 실패 (${e.status}): ${e.message}`);
        console.error("   WPCOM_TOKEN 이 만료됐어요. 새로 발급해 .env 의 WPCOM_TOKEN 에 넣고 다시 실행하세요.");
        console.error("   발급: https://developer.wordpress.com/apps → 앱 선택 → 액세스 토큰");
        console.error("   (주소창 #access_token=... 값을 그대로 복사하면 됩니다)\n");
        process.exit(1);
      }
      // 그 외 오류는 해당 상태만 건너뛴다(권한에 따라 일부 상태는 못 볼 수 있다).
      console.warn(`   ⚠️ ${type}(${status}) 조회 실패: ${e.message}`);
    }
  }
  return [...byId.values()];
};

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

  // cats 조회는 dry-run 보다 먼저. 그래야 "무엇이 렌더될지"를 미리 보여줄 수 있다
  // (예전엔 dry-run 이 cats 를 가져오기도 전에 return 해서 확인 게이트가 무의미했다).
  // REST 의 link 는 404 인 경우가 있어(주석: wpapi.js resolveCategoryLinks) 사이트에 직접 물어본다.
  const cats = await resolveCategoryLinks(await wp("GET", "/categories?per_page=100").catch(() => []), SITE);
  const picked = sectionCategories(cats);
  // 지면에 실제로 서는 섹션 수는 카테고리 수와 다르다 — 뉴스 부서 셋은 3분할 존 한 섹션으로 묶인다.
  const desks = trioDesks(cats);
  const deskIds = new Set(trioListCount(desks) ? desks.map((c) => c.id) : []);
  const zones = (deskIds.size ? 1 : 0) + picked.filter((c) => !deskIds.has(c.id)).length;
  console.log(`   · 카테고리 ${cats.length}개 → 홈 섹션: ${picked.map((c) => `${c.name}(${c.count})`).join(", ") || "없음"}`);
  if (deskIds.size) console.log(`   · 뉴스 부서 ${deskIds.size}개는 3분할 존 한 덩어리로 묶임 → 섹션 ${zones}개`);

  if (DRY) {
    return console.log(
      `   (dry-run) Home #${home.id} 제목→detail.press + 전역 CSS 주입 + 뉴스룸 구성 + 첫 페이지 지정`,
    );
  }

  // 되돌리기용 스냅샷 — 공개 사이트를 덮어쓰기 전에 현재 CSS·홈 본문을 남긴다.
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const prevCss = await getCustomCss()
    .then((r) => r?.css ?? "")
    .catch(() => "");
  const prevHome = await wp("GET", `/pages/${home.id}?context=edit`).catch(() => null);
  await fs.mkdir("tmp", { recursive: true });
  const backup = `tmp/wpfix-backup-${stamp}.json`;
  await fs.writeFile(
    backup,
    JSON.stringify({ css: prevCss, homeId: home.id, homeContent: prevHome?.content?.raw ?? null }, null, 2),
  );
  console.log(`   💾 백업: ${backup}`);

  // 손으로 넣은 CSS 가 섞여 있으면 멈춘다(우리 것이면 .olla-home 스코프가 있다).
  if (prevCss.trim() && !prevCss.includes("olla-home") && !process.argv.includes("--replace-css")) {
    console.warn("   ⛔ 추가 CSS 에 우리 것이 아닌 내용이 있어요. 백업을 확인하고,");
    console.warn("      덮어써도 되면 --replace-css 를 붙여 다시 실행하세요.");
    return;
  }

  // 홈 디자인 CSS 는 본문 <style> 가 sanitize 되므로 사이트 전역 "추가 CSS"로 주입.
  try {
    await setCustomCss(
      "/* olla-home — src/home-design.js 가 생성합니다. 손으로 고치지 마세요(wp:fix 실행 시 덮어씀). */\n" +
        flattenCss(),
    );
    console.log("   ✅ 전역 추가 CSS 주입");
  } catch (e) {
    console.warn(`   ⚠️ 전역 CSS 주입 실패: ${e.message}`);
  }
  try {
    // 제목을 detail.press 로 바꿔 상단 "Home" 중복 제거.
    await wp("POST", `/pages/${home.id}`, { title: "detail.press", content: homeBlocks(cats) });
    console.log(`   ✅ 홈페이지(#${home.id}) 재작성 (제목 detail.press)`);
  } catch (e) {
    console.warn(`   ⚠️ 홈 재작성 실패: ${e.message}`);
  }
  await rebuildTemplates(cats);
  try {
    // 날짜는 사이트 기본 형식도 Y-m-d 로 못 박는다. 우리가 짜는 블록은 전부 format 을 직접 주지만,
    // 코어 블록 중엔 형식을 못 주는 게 있다(기사 끝 "다른 기사"의 latest-posts) — 그런 자리는 이 값을
    // 그대로 쓰기 때문에, 기본값이 "F j, Y" 면 한국어 지면에 "7월 24, 2026" 이 박힌다(실측 2026-07-24).
    const settings = { show_on_front: "page", page_on_front: home.id, date_format: "Y-m-d" };
    if (blog) settings.page_for_posts = blog.id;
    await updateSettings(settings);
    console.log("   ✅ 정적 첫 페이지(Home) + 글 목록(Blog) 지정");
  } catch (e) {
    console.warn(`   ⚠️ 첫 페이지 지정 실패(관리자 설정>읽기에서 수동): ${e.message}`);
  }
  // 링크를 카톡·텔레그램에 붙였을 때 뜨는 한 줄. 비워 두면 젯팩이 홈 본문에서 지어내는데,
  // 우리 홈은 카드 지면이라 "뉴스 조선·해양더보기 + 산업·글로벌더보기 …" 같은 게 그대로 나갔다.
  // 사이트 설명(description)과 같은 문구로 못 박아 어디서 읽든 같은 한 줄이 되게 한다.
  try {
    await wpcom("POST", "/settings", { description: TAGLINE, advanced_seo_front_page_description: TAGLINE });
    console.log(`   ✅ 사이트 소개·링크 미리보기 문구 통일 ("${TAGLINE}")`);
  } catch (e) {
    console.warn(`   ⚠️ 사이트 소개 갱신 실패: ${e.message}`);
  }
  return { sections: zones };
}

// 마스트헤드·푸터·카테고리 목록은 홈 본문이 아니라 테마 템플릿에 산다.
// 여기를 안 고치면 홈만 우리 디자인이고 나머지 페이지는 테마 기본값이라, 한 클릭 건너에서
// 다른 사이트가 나온다(실측: 카테고리 목록이 세리프 40px "Category: 조선·해양" + 3:4 라운드 사진).
// 테마 슬러그는 고정하지 않는다 — 테마를 바꾸면 id 접두사가 달라져 조용히 404 가 난다.
async function rebuildTemplates(cats) {
  const [parts, templates] = await Promise.all([
    wp("GET", "/template-parts").catch(() => []),
    wp("GET", "/templates").catch(() => []),
  ]);
  const findId = (list, slug) => list.find((t) => t.slug === slug)?.id;
  const jobs = [
    ["template-parts", findId(parts, "header"), siteHeaderPart(cats), "마스트헤드"],
    ["template-parts", findId(parts, "footer"), siteFooterPart(cats), "푸터"],
    ["template-parts", findId(parts, "post-meta"), postMetaPart(), "기사 바이라인"],
    ["templates", findId(templates, "archive"), archiveTemplate(cats), "카테고리 목록"],
    // 카테고리 전용 템플릿이 따로 있으면 그쪽이 archive 를 이긴다 — 있으면 같이 맞춰 준다.
    ["templates", findId(templates, "category"), archiveTemplate(cats), "카테고리 목록(전용)"],
    ["templates", findId(templates, "single"), singleTemplate(), "기사 페이지"],
  ];
  for (const [type, id, content, label] of jobs) {
    if (!id) continue;
    try {
      await wp("POST", `/${type}/${encodeURIComponent(id)}`, { content });
      console.log(`   ✅ ${label} 갱신 (${id})`);
    } catch (e) {
      console.warn(`   ⚠️ ${label} 갱신 실패: ${e.message}`);
    }
  }
}

// CDN/브라우저 캐시가 옛 화면을 물고 있으면 API 는 성공했는데 "안 바뀌었다"는 오판이 반복된다.
// 그래서 재작성 직후 캐시를 우회해 실제로 뭐가 떠 있는지 두 번 재측정해 비교한다:
//  ① URL 에 캐시버스터 쿼리스트링을 매번 새로 붙이고
//  ② playwright 컨텍스트에서 CDP Network.setCacheDisabled 로 브라우저 캐시 자체를 끄고
//  ③ 2초 간격으로 두 번 읽어 결과가 흔들리는지(캐시가 아직 안 풀렸는지) 비교한다.
async function verifyDeploy(expectedSections) {
  console.log("\n④ 배포 확인 (캐시 무시 재측정)…");
  if (DRY) return console.log("   (dry-run) 재측정 생략");
  if (!SITE) return console.warn("   ⚠️ 사이트 도메인을 못 찾아 재측정을 건너뜀");

  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    console.warn("   ⚠️ playwright 없음 — 자동 확인 생략. 브라우저에서 강력 새로고침(Cmd+Shift+R)으로 직접 확인하세요.");
    return;
  }

  const measure = async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const context = await browser.newContext({
        extraHTTPHeaders: { "Cache-Control": "no-cache", Pragma: "no-cache" },
      });
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
      const bust = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      await page.goto(`https://${SITE}/?olla_cb=${bust}`, { waitUntil: "domcontentloaded", timeout: 20000 });
      return {
        title: await page.title(),
        sectionCount: await page.locator(".olla-section").count(),
        heroBox: await page.locator(".olla-hero").first().boundingBox().catch(() => null),
      };
    } finally {
      await browser.close();
    }
  };

  try {
    const first = await measure();
    await new Promise((r) => setTimeout(r, 2000));
    const second = await measure();

    const problems = [];
    if (!first.title.includes("detail.press")) problems.push(`제목이 여전히 예전 값("${first.title}") — 캐시 의심`);
    if (expectedSections != null && first.sectionCount !== expectedSections) {
      problems.push(`섹션 ${first.sectionCount}개 (기대: ${expectedSections}개) — 옛 화면일 수 있음`);
    }
    if (JSON.stringify(first) !== JSON.stringify(second)) {
      problems.push("2초 간격 재측정 결과가 서로 다름 — 캐시가 아직 안정되지 않음, 잠시 후 다시 확인 필요");
    }

    if (problems.length) {
      console.warn("   ⚠️ 배포 확인 실패 가능성:");
      for (const p of problems) console.warn(`      - ${p}`);
      console.warn("   → 브라우저 강력 새로고침(Cmd+Shift+R) 또는 CDN/캐시 플러그인 캐시 비우기 후 재확인하세요.");
    } else {
      console.log(`   ✅ 캐시 무시 재측정 확인 — 제목 "${first.title}", 섹션 ${first.sectionCount}개, 히어로 정상 렌더`);
    }
  } catch (e) {
    console.warn(`   ⚠️ 배포 확인 중 오류(무시 가능, 수동으로 확인하세요): ${e.message}`);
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
    const result = await rebuildHome();
    await verifyDeploy(result?.sections);
    console.log("\n🏁 홈만 반영 완료! detail.press 에서 확인해보세요.");
    return;
  }
  await makePublic();
  await dedupe();
  await cleanupSamples();
  const result = await rebuildHome();
  await switchTheme();
  await verifyDeploy(result?.sections);
  console.log("\n🏁 완료! detail.press 에서 확인해보세요.");
}

main().catch((e) => {
  console.error("오류:", e.message);
  process.exitCode = 1;
});
