import test from "node:test";
import assert from "node:assert/strict";
import { homeBlocks, flattenCss, liveCategories, sectionCategories, previewHtml } from "../src/home-design.js";

// 실제 사이트 분포 그대로 — 프로덕션 데이터가 곧 테스트 케이스다.
// 에세이·쇼핑추천은 "없는 카테고리"가 아니라 글이 0개인 유령 텀이라는 게 핵심.
const CATS = [
  { id: 10935853, name: "노트", slug: "노트", link: "https://detail.press/category/노트/", count: 6 },
  { id: 625112, name: "쇼핑", slug: "쇼핑", link: "https://detail.press/category/쇼핑/", count: 6 },
  { id: 127493, name: "뉴스", slug: "뉴스", link: "https://detail.press/category/뉴스/", count: 3 },
  { id: 21478482, name: "라이프", slug: "라이프", link: "https://detail.press/category/라이프/", count: 2 },
  { id: 46612754, name: "인사이트", slug: "인사이트", link: "https://detail.press/category/인사이트/", count: 2 },
  { id: 484304, name: "리뷰", slug: "리뷰", link: "https://detail.press/category/리뷰/", count: 1 },
  { id: 17305812, name: "산업", slug: "산업", link: "https://detail.press/category/산업/", count: 1 },
  { id: 1450562, name: "에세이", slug: "에세이", link: "https://detail.press/category/에세이/", count: 0 },
  { id: 392771445, name: "쇼핑추천", slug: "쇼핑추천", link: "https://detail.press/category/쇼핑추천/", count: 0 },
  { id: 1, name: "Uncategorized", slug: "uncategorized", link: "https://detail.press/category/uncategorized/", count: 0 },
];

// ── 원인 1: 카드 그리드 붕괴 ────────────────────────────────────────────────
// displayLayout:flex 가 <ul> 에 is-flex-container/columns-N 을 붙이고,
// 코어의 columns-3>li{width:33%} 가 그리드 셀 안에서 카드를 60px 로 눌렀다.
test("홈 마크업은 코어의 flex 레이아웃 클래스를 유발하지 않는다", () => {
  const html = homeBlocks(CATS);
  assert.ok(!html.includes("displayLayout"), "displayLayout 이 남아 있으면 코어가 columns-N 을 붙인다");
  assert.ok(!html.includes('"type":"flex"'));
});

test("열 수는 olla-cols-N 클래스로 전달된다", () => {
  const html = homeBlocks(CATS);
  assert.ok(html.includes("olla-cols-3"), "최신 글·카테고리 그리드는 3열");
  assert.ok(html.includes("olla-cols-1"), "히어로 글은 1열");
});

test("CSS 에 코어 li width 를 되돌리는 방어막이 있다", () => {
  const css = flattenCss();
  assert.ok(css.includes('[class*="columns-"]>li'), "코어가 columns-N 을 되살려도 이겨야 한다");
  assert.ok(css.includes("width:auto"));
});

// ── 원인 2: 빈 카테고리가 홈 섹션이 되던 문제 ────────────────────────────────
test("글 0개인 유령 텀과 미분류는 홈에 노출되지 않는다", () => {
  const live = liveCategories(CATS);
  const names = live.map((c) => c.name);
  assert.ok(!names.includes("에세이"), "에세이는 글 0개");
  assert.ok(!names.includes("쇼핑추천"), "쇼핑추천은 글 0개");
  assert.ok(!names.includes("Uncategorized"));
  assert.ok(live.every((c) => c.count > 0));
});

test("섹션은 글 2개 이상인 카테고리만, 글 많은 순으로 고른다", () => {
  const picked = sectionCategories(CATS);
  assert.deepEqual(picked.map((c) => c.name), ["쇼핑", "노트", "뉴스", "라이프"]);
  assert.ok(picked.every((c) => c.count >= 2), "카드 한 장짜리 섹션은 초라하다");
});

test("동점 카테고리 순서는 결정적이다 (실행마다 홈이 흔들리면 안 된다)", () => {
  // 쇼핑(6, id 625112) vs 노트(6, id 10935853) → id 오름차순으로 쇼핑이 먼저
  const a = sectionCategories(CATS).map((c) => c.name);
  const b = sectionCategories([...CATS].reverse()).map((c) => c.name);
  assert.deepEqual(a, b);
});

test("카테고리 조회가 실패해도(빈 배열) 홈은 렌더된다", () => {
  const html = homeBlocks([]);
  assert.ok(html.includes("olla-hero"), "히어로는 남아야 한다");
  assert.ok(html.includes("wp:query"), "최신 글 그리드는 남아야 한다");
});

// ── 원인 3: 이미지 없는 카드 ────────────────────────────────────────────────
test("모든 카드에 발췌문이 들어가고, 텍스트 카드용 CSS 가 있다", () => {
  assert.ok(homeBlocks(CATS).includes("wp:post-excerpt"), "발췌문이 있어야 텍스트 카드가 안 앙상하다");
  const css = flattenCss();
  assert.ok(css.includes(":not(.has-post-thumbnail)"), "이미지 없는 카드 분기");
  assert.ok(css.includes(".has-post-thumbnail .wp-block-post-excerpt{display:none}"), "이미지 카드는 발췌문 숨김");
});

// ── SafeCSS 제약: WordPress.com 이 지우는 것을 애초에 만들지 않는다 ──────────
test("flatten 된 CSS 에 var()·변수정의·@import 가 남지 않는다", () => {
  const css = flattenCss();
  assert.ok(!css.includes("var("), "SafeCSS 가 변수 정의를 지워 색이 전부 깨진다");
  assert.ok(!/^\s*--[\w-]+\s*:/m.test(css));
  assert.ok(!css.includes("@import"), "SafeCSS 가 @import 를 제거한다 — 미리보기만 예뻐지는 함정");
});

// ── 미리보기가 실제로 버그 경로를 지나가는지 ────────────────────────────────
test("미리보기는 WP 실제 DOM(ul.wp-block-post-template>li)으로 렌더한다", () => {
  const html = previewHtml({
    posts: [
      { title: "이미지 있는 글", category: "노트", date: "2026-07-14", excerpt: "x", image: "https://x/a.png" },
      { title: "이미지 없는 글", category: "쇼핑", date: "2026-07-13", excerpt: "y", image: "" },
    ],
    cats: CATS,
  });
  assert.ok(html.includes('<ul class="wp-block-post-template'), "olla-card 가 아니라 WP DOM 이어야 버그를 잡는다");
  assert.ok(html.includes("has-post-thumbnail"), "이미지 있는 글");
  assert.ok(html.includes("is-flex-container columns-3"), "방어막 검증 섹션이 있어야 한다");
  assert.ok(html.includes(".wp-block-post-template.is-flex-container"), "코어 CSS 시뮬이 깔려야 한다");
});

// ── CSS 주석이 일찍 닫히는 함정 ──────────────────────────────────────────────
// 여러 줄 주석 중간에 `*/` 가 들어가면, 남은 주석 문장이 다음 셀렉터 앞에 그대로 붙어
// 규칙이 통째로 무효가 된다. 눈으로는 안 보이고 배포된 사이트에서만 티가 난다
// (실제로 두 번 났다: hero 가 668px 로 눌린 사고, 홈 폭 padding 이 0 이 된 사고).
test("CSS 주석이 중간에 닫혀 규칙을 죽이지 않는다", () => {
  const css = flattenCss();
  // 주석을 전부 걷어낸 뒤, 선언 블록 밖에 ' * ' 로 시작하는 주석 잔해가 남으면 안 된다.
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const orphan = stripped.split("\n").find((l) => /^\s*\*/.test(l));
  assert.equal(orphan, undefined, `주석 잔해가 셀렉터 앞에 붙었다: ${orphan}`);
});

test("홈 폭 규칙이 살아 있다 (주석에 먹히면 사이트가 화면에 안 맞는다)", () => {
  const css = flattenCss();
  const rule = css.match(/\.olla-home\.olla-home\s*\{[^}]*\}/);
  assert.ok(rule, ".olla-home.olla-home 폭 규칙이 있어야 한다");
  assert.ok(rule[0].includes("padding-left"), "좌우 padding 으로 1240px 가운데 정렬을 만든다");
});
