// 사이트 전체를 한 번에 구성하는 빌더.
// site.config.json(없으면 site.config.example.json)을 읽어:
//   1) 사이트 제목/태그라인 설정
//   2) 카테고리 생성
//   3) 페이지 생성(소개 등) + 정적 홈페이지 + 글 목록(블로그) 페이지
//   4) 홈을 정적 페이지로 지정(show_on_front)
//   5) 시작 글(posts) 발행
//
// 이미 만든 항목은 data/site.json(원장)에 기록되어 다시 만들지 않는다.
// → 여러 번 돌려도 중복이 안 생긴다. (--force 로 무시하고 강제 생성)
//
// 실행:  npm run setup:site
//        npm run setup:site -- --dry-run   (호출 없이 무엇을 만들지 미리보기)
//        npm run setup:site -- --force     (원장 무시하고 다시 생성)
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./config.js";
import { mdToHtml } from "./markdown.js";
import {
  client,
  hasClient,
  ensureCategory,
  createPage,
  createPost,
  updateSettings,
} from "./wpapi.js";

const DRY = process.argv.includes("--dry-run");
const FORCE = process.argv.includes("--force");
const LEDGER = join(ROOT, "data", "site.json");

function loadConfig() {
  for (const p of [join(ROOT, "site.config.json"), join(ROOT, "site.config.example.json")]) {
    if (existsSync(p)) {
      return { cfg: JSON.parse(readFileSync(p, "utf8")), path: p };
    }
  }
  throw new Error("site.config.json 도 site.config.example.json 도 없습니다.");
}

function loadLedger() {
  if (!existsSync(LEDGER)) return {};
  try {
    return JSON.parse(readFileSync(LEDGER, "utf8"));
  } catch {
    return {};
  }
}
function saveLedger(l) {
  mkdirSync(join(ROOT, "data"), { recursive: true });
  writeFileSync(LEDGER, JSON.stringify(l, null, 2), "utf8");
}

// 홈페이지 본문(마크다운) + 최신 글 블록을 합쳐 HTML 로.
function buildHomeContent(home) {
  const md = home?.markdown || "";
  let html = mdToHtml(md);
  if (home?.showLatestPosts !== false) {
    html +=
      '\n<!-- wp:latest-posts {"postsToShow":6,"displayPostDate":true,"displayFeaturedImage":true} /-->';
  }
  return html;
}

async function main() {
  const { cfg, path } = loadConfig();
  console.log(`📄 설정: ${path.split("/").pop()}`);

  if (!hasClient()) {
    console.error(
      "❌ WordPress 자격증명이 없습니다. .env 에 (WPCOM_TOKEN + WORDPRESS_SITE) 또는 " +
        "(WORDPRESS_BASE_URL + WORDPRESS_USERNAME + WORDPRESS_APP_PASSWORD) 를 설정하세요."
    );
    process.exitCode = 1;
    return;
  }
  console.log(`🔗 연결: ${client.label}`);
  if (DRY) console.log("🧪 DRY RUN — 실제 호출은 하지 않습니다.\n");

  const plan = [];
  plan.push(`사이트 제목: "${cfg.title}" / 태그라인: "${cfg.tagline || ""}"`);
  for (const c of cfg.categories || []) plan.push(`카테고리: ${c}`);
  for (const p of cfg.pages || []) plan.push(`페이지: ${p.title}`);
  if (cfg.home) plan.push(`정적 홈페이지: ${cfg.home.title || "Home"}`);
  if (cfg.blogPageTitle) plan.push(`블로그(글 목록) 페이지: ${cfg.blogPageTitle}`);
  for (const p of cfg.posts || []) plan.push(`글: ${p.title}`);
  console.log("계획:\n - " + plan.join("\n - ") + "\n");

  if (DRY) return;

  const ledger = loadLedger();
  // 이미 만든 항목이면 건너뛴다(원장 기준). --force 면 무시.
  const skip = (key) => !FORCE && ledger[key] != null;

  // 1) 카테고리
  const catIds = {};
  for (const name of cfg.categories || []) {
    const key = `category:${name}`;
    if (skip(key)) {
      catIds[name] = ledger[key];
      console.log(`↩︎ 카테고리 이미 있음: ${name} (#${ledger[key]})`);
      continue;
    }
    try {
      catIds[name] = await ensureCategory(name);
      ledger[key] = catIds[name];
      saveLedger(ledger);
      console.log(`✅ 카테고리: ${name} (#${catIds[name]})`);
    } catch (e) {
      console.warn(`⚠️ 카테고리 실패(${name}): ${e.message}`);
    }
  }

  // 2) 일반 페이지(소개 등)
  for (const p of cfg.pages || []) {
    const key = `page:${p.title}`;
    if (skip(key)) {
      console.log(`↩︎ 페이지 이미 있음: ${p.title}`);
      continue;
    }
    try {
      const r = await createPage({ title: p.title, content: mdToHtml(p.markdown || "") });
      ledger[key] = r.id;
      saveLedger(ledger);
      console.log(`✅ 페이지: ${p.title} → ${r.link}`);
    } catch (e) {
      console.warn(`⚠️ 페이지 실패(${p.title}): ${e.message}`);
    }
  }

  // 3) 정적 홈페이지 + 블로그(글 목록) 페이지
  let homeId = ledger["home"];
  let blogId = ledger["blog"];
  if (cfg.home && !skip("home")) {
    try {
      const r = await createPage({
        title: cfg.home.title || "Home",
        content: buildHomeContent(cfg.home),
      });
      homeId = r.id;
      ledger["home"] = homeId;
      saveLedger(ledger);
      console.log(`✅ 홈페이지: ${r.link}`);
    } catch (e) {
      console.warn(`⚠️ 홈페이지 실패: ${e.message}`);
    }
  } else if (cfg.home) {
    console.log(`↩︎ 홈페이지 이미 있음 (#${homeId})`);
  }
  if (cfg.blogPageTitle && !skip("blog")) {
    try {
      const r = await createPage({ title: cfg.blogPageTitle, content: "" });
      blogId = r.id;
      ledger["blog"] = blogId;
      saveLedger(ledger);
      console.log(`✅ 블로그 페이지: ${r.link}`);
    } catch (e) {
      console.warn(`⚠️ 블로그 페이지 실패: ${e.message}`);
    }
  } else if (cfg.blogPageTitle) {
    console.log(`↩︎ 블로그 페이지 이미 있음 (#${blogId})`);
  }

  // 4) 사이트 제목/태그라인 + 정적 첫 페이지 지정 (플랜에 따라 막힐 수 있음)
  const settings = {};
  if (cfg.title) settings.title = cfg.title;
  if (cfg.tagline) settings.description = cfg.tagline;
  if (homeId) {
    settings.show_on_front = "page";
    settings.page_on_front = homeId;
  }
  if (blogId) settings.page_for_posts = blogId;
  if (Object.keys(settings).length) {
    try {
      await updateSettings(settings);
      console.log("✅ 사이트 설정(제목/태그라인/첫 페이지) 반영");
    } catch (e) {
      console.warn(
        `⚠️ 사이트 설정 실패: ${e.message}\n   (WordPress.com 일부 플랜은 API 설정 변경이 막혀 있어요. ` +
          "관리자 화면 '설정 > 읽기'에서 첫 페이지를 'Home' 으로 수동 지정하면 됩니다.)"
      );
    }
  }

  // 5) 시작 글 발행
  for (const p of cfg.posts || []) {
    const key = `post:${p.title}`;
    if (skip(key)) {
      console.log(`↩︎ 글 이미 있음: ${p.title}`);
      continue;
    }
    try {
      const categories = (p.categories || []).map((n) => catIds[n]).filter(Boolean);
      const r = await createPost({
        title: p.title,
        content: mdToHtml(p.markdown || ""),
        status: p.status || "publish",
        categories,
      });
      ledger[key] = r.id;
      saveLedger(ledger);
      console.log(`✅ 글: ${p.title} → ${r.link}`);
    } catch (e) {
      console.warn(`⚠️ 글 실패(${p.title}): ${e.message}`);
    }
  }

  console.log("\n🏁 사이트 구성 완료!");
}

main().catch((err) => {
  console.error("치명적 오류:", err.message);
  process.exitCode = 1;
});
