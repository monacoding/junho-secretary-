import test from "node:test";
import assert from "node:assert/strict";
import { homeBlocks, singleTemplate, flattenCss, liveCategories, sectionCategories, headlineCategoryIds, tailFeed, trioDesks, trioListCount, previewHtml, OLLAMA_CSS, siteHeaderPart, siteFooterPart, archiveTemplate, postMetaPart, TAGLINE } from "../src/home-design.js";

// wp:query 블록 속성을 통째로 뽑는다 — 열 수(className)와 건수(perPage)를 같이 봐야
// "4열 격자인데 카드가 3장" 같은 어긋남이 잡힌다.
const queries = (html) => [...html.matchAll(/<!-- wp:query (\{[\s\S]*?\}) -->/g)].map((m) => JSON.parse(m[1]));

// 3분할 존이 데려간 뉴스 부서를 뺀, 카드 행/2:1 존으로 남는 섹션들.
const restSections = (cats) => {
  const ids = new Set(trioListCount(trioDesks(cats)) ? trioDesks(cats).map((c) => c.id) : []);
  return sectionCategories(cats).filter((c) => !ids.has(c.id));
};

// 실제 사이트 분포 그대로 — 프로덕션 데이터가 곧 테스트 케이스다(편집국 4부서 재편 후, 2026-07-22).
// 쇼핑이 58편으로 압도적이라는 게 핵심 — 글 수로 줄을 세우면 홈이 전부 제휴 글이 된다.
const CATS = [
  { id: 1508, name: "쇼핑", slug: "쇼핑", link: "https://detail.press/category/쇼핑/", count: 58 },
  { id: 286237, name: "조선·해양", slug: "조선·해양", link: "https://detail.press/category/조선·해양/", count: 4 },
  { id: 17271, name: "인사이트", slug: "인사이트", link: "https://detail.press/category/인사이트/", count: 4 },
  { id: 3570, name: "산업·글로벌", slug: "산업·글로벌", link: "https://detail.press/category/산업·글로벌/", count: 3 },
  { id: 318, name: "테크·AI", slug: "테크·ai", link: "https://detail.press/category/테크·ai/", count: 3 },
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
  assert.ok(html.includes("olla-cols-4"), "카드 행은 4열");
  assert.ok(html.includes("olla-cols-1"), "히어로 글은 1열");
});

// 더구루 메인의 카드 행은 예외 없이 4열이다(.column.col04, 스펙 1-3 #6·#8·#12).
// 섹션만 3열로 두면 다른 카드 행과 폭이 어긋나 지면 격자가 두 벌이 된다.
test("카드 행 섹션은 4열이고 카드도 4장씩이다", () => {
  const html = homeBlocks(CATS);
  const rows = queries(html).filter((q) => q.className.includes("olla-cols-4"));
  // 카드 행으로 남은 섹션만 4열이다. 뉴스 부서는 3분할 존으로, 5편 이상은 2:1 존으로 빠진다.
  const cardSections = restSections(CATS).filter((c) => c.count < 5).length;
  assert.equal(rows.length, cardSections, "카드 행 섹션 수");
  assert.ok(rows.every((q) => q.className.includes("olla-cards")), "4열 격자를 쓰는 건 카드 행뿐이다");
  // 열이 4칸이면 카드도 4장이어야 행이 찬다.
  assert.ok(rows.every((q) => q.query.perPage === 4), "4열에 4장이 아니면 격자에 빈 칸이 생긴다");
});

// 1024px 구간은 열을 지킨다 — 열을 2열로 풀면 카드가 484px 반쪽 전면 카드가 되어
// 3:2 사진 하나가 482x321 을 먹고, 카드 행 섹션이 390 → 1000px 이 된다(1024px 라이브 실측).
// 3분할 존·2:1 존에서 이미 고친 것과 똑같은 병이라 같은 원칙으로 푼다.
test("4열 카드 행은 769~1024px 에서도 4열을 지키고 제목만 접는다", () => {
  const css = flattenCss();
  const mid = css.slice(css.indexOf("@media(max-width:1024px)"), css.indexOf("@media(max-width:768px)"));
  assert.ok(
    !mid.includes(".olla-home .olla-cols-4 ul.wp-block-post-template,.olla-home .olla-cols-4 .olla-grid{grid-template-columns:repeat(2,1fr)}"),
    "1024px 에선 4열을 풀지 않는다",
  );
  // 대신 230px 열에서 못 버티는 제목만 16px 로 낮춘다. (0,3,0) 이라 데스크톱 카드 규칙(0,2,0)을 이긴다.
  assert.ok(
    /@media\(min-width:769px\) and \(max-width:1024px\)\{[\s\S]*?\.olla-home \.olla-cols-4 \.wp-block-post-title\{font-size:16px;line-height:22px;height:44px\}/.test(css),
    "769~1024 에서 4열 카드 제목을 16px 두 줄로 접는다",
  );
  // 세로로 푸는 건 열 폭이 166px 까지 떨어지는 768px 부터다(거기선 모바일 한 줄 규칙이 맡는다).
  const narrow = css.slice(css.indexOf("@media(max-width:768px)"));
  assert.ok(narrow.includes(".olla-home .olla-cols-4 ul.wp-block-post-template"));
});

// 768px 아래에서 지면을 한 열로 접는데, 641~768px 에서는 그 한 열이 너무 넓다 —
// 줄 폭 736px 의 32.17% 가 237x158 사진이 되어 목록 줄이 183px 로 부풀고(사진 없는 줄은 91px),
// 문서가 6320px 까지 늘어 390px 폰(4644)보다 오히려 길어진다(라이브 실측).
// 원본 모바일도 641~960px 은 한 열로 안 쓴다(#container.col02, 스펙 6-2·6-3).
test("목록은 641~768px 에서 두 열로 서고 랭킹·부서 머리 기사는 예외다", () => {
  const css = flattenCss();
  const band = css.slice(css.indexOf("@media(min-width:641px) and (max-width:768px)"));
  assert.ok(band.length, "641~768 구간 블록이 있어야 한다");
  for (const family of [".olla-cards", ".olla-list"]) {
    assert.ok(band.includes(`.olla-home ${family} ul.wp-block-post-template`), `${family} 가 두 열로 서야 한다`);
  }
  assert.ok(band.includes("grid-template-columns:repeat(2,1fr);gap:0 24px"), "열 사이는 카드 그리드와 같은 24px");
  // 순위는 세로로 이어져야 읽힌다 — 원본 모바일 랭킹(m_arl_004)도 한 열이다.
  assert.ok(!band.includes(".olla-side"), "사이드 랭킹은 두 열로 가르지 않는다");
  // 부서 머리 기사는 글이 한 건뿐이라 두 열로 두면 오른쪽 절반이 통째로 빈다. (0,4,1) 로 되돌린다.
  assert.ok(
    band.includes(".olla-home .olla-tcol .olla-cards ul.wp-block-post-template{grid-template-columns:1fr}"),
    "부서 머리 기사는 한 열로 되돌린다",
  );
  // 이 블록은 768px 블록보다 뒤에 와야 같은 무게에서 이긴다.
  assert.ok(
    css.indexOf("@media(min-width:641px) and (max-width:768px)") > css.indexOf("@media(max-width:768px)"),
    "768px 블록 뒤에 와야 한 열 규칙을 덮는다",
  );
});

// 목록만 두 열로 갈라 놓으면 부서 머리 기사가 줄 폭을 통째로 써 2.15:1 사진이 736x342 전면 판으로
// 남는다(실측 768px). 그래서 이 구간에선 부서 열 자체를 [머리 기사 | 제목 리스트] 두 열로 가른다 —
// 원본 모바일이 641~960px 에서 지면을 con_primary/con_secondary 로 가르는 것과 같은 수법이다(스펙 6-2).
test("부서 열은 641~768px 에서 머리 기사와 리스트를 옆으로 세운다", () => {
  const css = flattenCss();
  const band = css.slice(css.indexOf("@media(min-width:641px) and (max-width:768px)"));
  assert.ok(
    band.includes(".olla-home .olla-tcol{display:grid;grid-template-columns:repeat(2,1fr);gap:0 24px;align-items:start}"),
    "부서 열이 두 열로 갈라져야 한다",
  );
  // 부서 이름 헤더는 두 열 위를 가로지른다.
  assert.ok(band.includes(".olla-home .olla-tcol .olla-secthead{grid-column:1 / -1}"), "헤더는 두 열을 가로지른다");
  // 리스트는 오른쪽 절반 안에서 한 열이다 — 절반 폭(356px)이 두 열 규칙의 줄 폭과 같다.
  assert.ok(!band.includes(".olla-hlist ul.wp-block-post-template"), "리스트 줄을 다시 두 열로 가르지 않는다");
  // 카드와 리스트 사이 5px 은 위아래로 쌓일 때 값이다 — 옆으로 서면 두 열 밑단이 5px 어긋난다.
  assert.ok(band.includes(".olla-home .olla-tcol .olla-hlist{margin-top:0}"), "옆으로 서면 위 여백은 0");
});

test("CSS 에 코어 li width 를 되돌리는 방어막이 있다", () => {
  const css = flattenCss();
  assert.ok(css.includes('[class*="columns-"]>li'), "코어가 columns-N 을 되살려도 이겨야 한다");
  assert.ok(css.includes("width:auto"));
});

// ── 원인 2: 빈 카테고리가 홈 섹션이 되던 문제 ────────────────────────────────
test("글 0개인 유령 텀과 미분류는 홈에 노출되지 않는다", () => {
  const live = liveCategories([...CATS, { id: 999, name: "에세이", slug: "에세이", link: "https://detail.press/category/에세이/", count: 0 }]);
  const names = live.map((c) => c.name);
  assert.ok(!names.includes("에세이"), "글 0개인 텀은 빈 섹션이 된다");
  assert.ok(!names.includes("Uncategorized"));
  assert.ok(live.every((c) => c.count > 0));
});

// ── 편집 정책: 글 수가 아니라 부서 순서 ─────────────────────────────────────
// 제휴 글이 58편이라 count 순으로 두면 홈 전체가 상품 리뷰가 된다.
test("섹션은 글 수가 아니라 편집국 부서 순서로 줄 선다", () => {
  const picked = sectionCategories(CATS);
  assert.deepEqual(picked.map((c) => c.name), ["조선·해양", "산업·글로벌", "테크·AI", "인사이트", "쇼핑"]);
  assert.equal(picked.at(-1).name, "쇼핑", "제휴 글은 58편이어도 맨 끝이다");
  assert.ok(picked.every((c) => c.count >= 2), "카드 한 장짜리 섹션은 초라하다");
});

test("헤드라인은 뉴스 부서로만 채운다 (제휴 글이 첫 화면을 못 먹게)", () => {
  const ids = headlineCategoryIds(CATS);
  assert.deepEqual(ids, [286237, 3570, 318], "조선·산업·테크만");
  assert.ok(!ids.includes(1508), "쇼핑은 헤드라인에 못 온다");
  assert.ok(!ids.includes(17271), "인사이트는 뉴스가 아니다");
});

test("뉴스 부서가 하나도 없으면 헤드라인은 전체 최신글로 폴백한다", () => {
  assert.equal(headlineCategoryIds([CATS[0]]), null, "쇼핑만 있으면 null → 카테고리 조건 없이 렌더");
  assert.equal(headlineCategoryIds([]), null);
});

test("동점 카테고리 순서는 결정적이다 (실행마다 홈이 흔들리면 안 된다)", () => {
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
  assert.ok(
    css.includes(".olla-home .wp-block-post:not(.has-post-thumbnail) .wp-block-post-excerpt,.olla-card.is-text .excerpt{\n  height:auto;min-height:76px;flex:1 1 0;\n}"),
    "텍스트 카드는 발췌문이 최소 4줄(19px×4)이고 남는 높이를 마저 채운다",
  );
  // flex-basis 가 auto 면 기준 높이가 글 길이가 되어, 발췌문이 긴 텍스트 카드가 되레 행 높이를 끌어올린다.
  // 남는 자리를 채우라고 준 규칙이 자리를 만들어 내면 3분할 존의 공유 행이 텍스트 열에 끌려간다.
  assert.ok(!css.includes("min-height:76px;flex:1 1 auto"), "flex-basis 는 0 이어야 카드가 행 높이를 못 끌어올린다");
  // 발췌문이 짧으면 사진 없는 카드 아래가 빈 판으로 남는다 — 자르는 건 CSS 높이가 맡는다.
  assert.ok(homeBlocks(CATS).includes('"excerptLength":55'), "카드 발췌문은 넉넉히 뽑는다");
  // 더구루 카드는 사진·제목·발췌 세 층이 다 있어야 비례가 나온다 — 사진형에서 발췌를 감추면 안 된다.
  assert.ok(!/has-post-thumbnail .wp-block-post-excerpt\{display:none\}/.test(css), "사진 카드도 발췌문을 보여준다");
});

// 사진 없는 카드에 연회색 판 + 네이비 괘선을 깔면, 상단 스트립 4칸 중 두 칸과 3분할 존 두 열이
// 한꺼번에 회색이 되어 첫 화면이 "사진 못 구한 신문"으로 읽힌다(실측). 원본 .arl_021_01 의
// no_img 규칙은 padding-left:0 하나뿐이고 팔레트에도 카드용 회색 배경이 없다(스펙 3-2·4-3).
test("사진 없는 카드도 흰 바탕 + 1px 테두리 한 벌로 통일한다", () => {
  const css = flattenCss();
  const plate = css.match(/^\.olla-home \.wp-block-post:not\(\.has-post-thumbnail\),[^\n]*\n\s*background:[^\n]*$/m);
  assert.ok(!plate, "카드에 회색 판·좌측 괘선을 다시 깔면 안 된다");
  assert.ok(!css.includes("#eef1f5"), "회색 판 hover 색이 남으면 안 된다");
  // 카드 테두리는 사진 유무와 무관하게 한 벌뿐이다.
  const base = css.match(/\.olla-home \.wp-block-post,\.olla-card\{[^}]*\}/);
  assert.ok(base && base[0].includes("border:1px solid #e2e5ea"), "카드 테두리는 1px hairline 하나");
  // 회색 판을 취소하려고 곳곳에 깔아 뒀던 background:none / border-left:0 도 같이 사라져야 한다.
  assert.ok(!/:not\(\.has-post-thumbnail\):hover\{background:none/.test(css), "취소용 hover 규칙이 남아 있다");
  assert.ok(!/border-left:0/.test(css), "취소용 border-left:0 이 남아 있다");
});

// ── 리브랜딩: theguru 이탈, 컬러 절제 + 톤 변주 (design/theguru-spec.md 이탈 검토) ────
test("팔레트는 리브랜딩 토큰값이다 (theguru 실측값이 아니다)", () => {
  const css = flattenCss();
  for (const hex of ["#1d4e89", "#0f2f57", "#6b85a8", "#14213d", "#2b313d", "#6b7280", "#e2e5ea"]) {
    assert.ok(css.includes(hex), `리브랜딩 팔레트 ${hex} 가 빠졌다`);
  }
  assert.ok(!css.includes("#1a6fd4"), "예전 파랑 액센트가 남아 있으면 색이 섞인다");
  assert.ok(!css.includes("#12243d") && !css.includes("#0f1b2d,"), "예전 네이비는 헤더/푸터에서 빠져야 한다");
  // theguru 시절의 시안 강조·색상 로테이션·순회색이 실제 선언값으로는 하나도 안 남아야 한다.
  // 주석은 "옛 시안(#2abfe5)은..." 처럼 비교 설명에 옛 값을 인용하므로, 주석을 걷어내고 검사한다.
  const declOnly = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const hex of ["#2abfe5", "#a6170c", "#bd7acc", "#03968b", "#333740", "#363636", "#808080", "#dedede"]) {
    assert.ok(!declOnly.includes(hex), `theguru 시절 팔레트 ${hex} 가 선언값에 남아 있다`);
  }
});

test("전역 자간은 -0.01em 이다 (더구루의 -0.06em 빽빽함을 걷어냈다)", () => {
  const css = flattenCss();
  assert.ok(css.includes(".olla-home,.olla-home *{letter-spacing:-.01em}"), "모든 요소에 절제된 자간이 걸려야 한다");
  assert.ok(!/\.olla-home,\.olla-home \*\{letter-spacing:-\.06em\}/.test(css), "옛 -0.06em 전역 규칙이 남아 있으면 안 된다");
  assert.ok(!/\.olla-home :where\(h1,h2,h3,h4\)\{[^}]*letter-spacing/.test(css), "제목이 전역 자간을 되돌리면 안 된다");
});

test("섹션 헤더는 26px 컬러 제목 + 1px 컬러 밑줄이다", () => {
  const css = flattenCss();
  const head = css.match(/\.olla-secthead\s*\{[^}]*\}/);
  assert.ok(head, ".olla-secthead 규칙이 있어야 한다");
  assert.ok(head[0].includes("border-bottom:1px solid #1d4e89"), "2px 네이비가 아니라 1px 브랜드색 밑줄");
  assert.ok(css.includes(".olla-secthead h2{font-size:26px"), "섹션 제목 26px");
});

// 더구루는 섹션마다 색상(hue) 자체를 바꿨다(시안→레드→라일락→틸). 리브랜딩 원칙은
// "컬러 절제 + 톤 변주" — 색상은 accent(파랑) 하나뿐이고 섹션마다 밝기만 바뀐다.
// 클래스 이름(olla-tone-red 등)은 마크업 훅으로 남아 있지만 실제로 칠해지는 색은 전부 파랑 계열이다.
test("섹션마다 강조 톤이 바뀐다 (색상 로테이션이 아니라 같은 파랑의 명도 변주)", () => {
  const html = homeBlocks(CATS);
  // 뉴스 부서 셋이 3분할 존 한 섹션으로 묶이므로 지면에 서는 섹션은 뉴스 → 인사이트 → 쇼핑이다.
  // 첫 섹션은 기본 톤이라 클래스가 없고, 그 다음부터 톤을 갈아탄다.
  assert.ok(html.includes('<div class="olla-secthead"><h2>뉴스</h2>'), "첫 섹션은 기본 accent");
  assert.ok(html.includes('<div class="olla-secthead olla-tone-red"><h2>인사이트</h2>'));
  assert.ok(html.includes('<div class="olla-secthead olla-tone-sub"><h2>쇼핑</h2>'));

  const css = flattenCss();
  assert.ok(css.includes(".olla-secthead.olla-tone-red{border-bottom-color:#1a2233}"), "olla-tone-red 는 이제 ink(다크 네이비)다");
  assert.ok(
    css.includes(".olla-secthead.olla-tone-green h2,.olla-secthead.olla-tone-green a{color:#0f2f57}"),
    "olla-tone-green 은 이제 accent-deep 이다",
  );
  const declOnly = css.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(!/#a6170c|#bd7acc|#03968b/.test(declOnly), "옛 레드·라일락·틸 색상은 선언값에서 완전히 빠져야 한다");
});

// ── 카드 (design/theguru-spec.md 4-3, 8-4 — 격자·비례는 유지, 색만 리브랜딩) ────
test("카드는 1px hairline 테두리로 통째로 둘러싸인다 (라운드·그림자 없음)", () => {
  const css = flattenCss();
  const card = css.match(/\.olla-home \.wp-block-post,\.olla-card\{[^}]*\}/);
  assert.ok(card, "카드 기본 규칙이 있어야 한다");
  assert.ok(card[0].includes("border:1px solid #e2e5ea"), "테두리는 이미지가 아니라 카드 전체에 걸린다");
  assert.ok(!card[0].includes("border-radius") && !card[0].includes("box-shadow"), "카드는 라운드도 그림자도 없다");
});

// 카드 상자만 각져서는 소용없다 — 테마 전역 스타일이 그 안의 사진에 24px 라운드를 걸고 있었다
// (실측: 라이브 홈 대표이미지 19장 전부). 카드·리스트·랭킹이 공유하는 img 규칙에서 되돌린다.
test("대표이미지는 전부 각진 모서리다 (테마의 24px 라운드를 되돌린다)", () => {
  const css = flattenCss();
  const img = css.match(/\.olla-home \.wp-block-post-featured-image img,\.olla-card \.thumb\{[^}]*\}/);
  assert.ok(img, "카드 썸네일 규칙이 있어야 한다");
  assert.ok(img[0].includes("border-radius:0"), "테마가 거는 24px 라운드를 되돌려야 한다");
  // 블록별 규칙(리스트 155x103·랭킹 90x60 등)이 라운드를 다시 켜면 이 한 줄이 무의미해진다.
  const round = [...css.matchAll(/([^{}]*)\{[^}]*border-radius:(?!0)([^;}]+)/g)]
    .map((m) => m[1].trim())
    .filter((sel) => /featured-image img|\.thumb\b/.test(sel));
  assert.deepEqual(round, [], `썸네일에 라운드를 다시 켠 규칙이 있다: ${round.join(" | ")}`);
});

test("썸네일은 전부 3:2 다 (CSS 와 블록 속성 양쪽)", () => {
  const css = flattenCss();
  assert.ok(css.includes("aspect-ratio:3/2"), "카드 썸네일 CSS 는 3:2");
  assert.ok(!css.includes("aspect-ratio:16/10"), "16:10 은 더구루에 없는 비율이다");
  // 16:9 는 중형 헤드라인(817x470 ≈ 16:9.2, 스펙 4-1) 한 곳에만 허용한다 —
  // 일반 카드로 새어 나가면 더구루가 메인에서 한 번도 안 쓰는 .bf169 를 되살리는 셈이다.
  const wide = [...css.matchAll(/([^{}]*)\{[^}]*aspect-ratio:16\/9/g)].map((m) => m[1].trim());
  assert.ok(
    wide.every((sel) => sel.includes(".olla-mid")),
    `16:9 가 중형 헤드라인 밖으로 샜다: ${wide.join(" | ")}`,
  );
  // 코어가 aspectRatio 를 img 인라인 style 로 박기 때문에 마크업에서도 3/2 여야 CSS 가 진다.
  const html = homeBlocks(CATS);
  assert.ok(html.includes('"aspectRatio":"3/2"'), "블록 속성이 16/10 이면 인라인 style 이 CSS 를 이긴다");
  assert.ok(!html.includes('"aspectRatio":"16/10"'));
  assert.ok(html.includes('"aspectRatio":"5/3"'), "히어로만 예외로 5:3 (원본이 히어로에만 1000x600 을 서빙한다)");
  assert.ok(!html.includes('"aspectRatio":"21/9"'), "21:9 는 더구루에 없는 비율이다");
});

test("텍스트 박스는 padding 17px, 제목 19px bold 2줄, 발췌 12px body 톤 2줄", () => {
  const css = flattenCss();
  assert.ok(
    css.includes('.olla-home .wp-block-post > :not(.wp-block-post-featured-image),\n.olla-card > :not(.thumb){padding-left:17px;padding-right:17px}'),
    "워드프레스엔 텍스트 래퍼가 없어 자식마다 17px 을 나눠 준다",
  );
  const title = css.match(/\.olla-home \.wp-block-post-title,\.olla-card h3\{[^}]*\}/);
  assert.ok(title, "카드 제목 규칙이 있어야 한다");
  // 2줄 = line-height 27px × 2. em 이 아니라 px 여야 3번째 줄이 안 삐져나온다.
  for (const v of ["font-size:19px", "font-weight:700", "line-height:27px", "height:54px", "overflow:hidden"]) {
    assert.ok(title[0].includes(v), `카드 제목에 ${v} 가 빠졌다`);
  }
  const ex = css.match(/\.olla-home \.wp-block-post-excerpt,\.olla-card \.excerpt\{[^}]*\}/);
  assert.ok(ex, "발췌문 규칙이 있어야 한다");
  assert.ok(ex[0].includes("font-size:12px") && ex[0].includes("color:#6b7280"), "발췌문은 12px body 톤");
  assert.ok(ex[0].includes("line-height:19px") && ex[0].includes("height:38px"), "발췌문 2줄(19px×2)");
});

// 원본 카드에 얹히는 건 사진·제목·발췌 세 층뿐이다 — 카테고리 뱃지는 마크업 자체가 없고(스펙 3-3),
// 날짜·기자명도 독립 필드가 아니라 발췌문 첫머리에 텍스트로 섞여 있을 뿐이다(스펙 2-3).
// 우리 카드는 라벨 36px + 날짜 44px 이 더 붙어 378px 였다 — 원본(325px)보다 카드 하나가 53px 높았다.
test("카드는 사진·제목·발췌 세 층뿐이다 (카테고리 라벨·날짜 없음)", () => {
  const html = homeBlocks(CATS);
  assert.ok(!html.includes("wp:post-terms"), "카테고리 라벨은 원본에 없는 층이다");
  assert.ok(html.includes("wp:post-date"), "날짜는 좁은 화면 목록 행이 기자명 자리로 쓰므로 마크업엔 남긴다");
  const css = flattenCss();
  // 기사 페이지 바이라인의 카테고리 링크에는 규칙이 있다 — 여기서 막는 건 "홈 카드의 라벨" 뿐이다.
  assert.ok(!/olla-[\w-]*\s+\.wp-block-post-terms/.test(css), "라벨을 안 넣으면 라벨을 감추는 규칙도 필요 없다");
  assert.ok(css.includes(".olla-home .olla-cards .wp-block-post-date{display:none}"), "데스크톱 카드에선 날짜를 감춘다");
  // 텍스트 박스 = 17(제목 위) + 54 + 5 + 38 + 17(발췌 아래) = 131px ≒ 원본 98 + padding 34 = 132px.
  // 위아래 17px 은 padding 이면 안 된다 — 테마의 전역 box-sizing:border-box 가 그걸 height 안으로
  // 먹어 제목 2줄이 1.3줄로 잘린다(실측). margin 은 height 계산 밖이라 안전하다.
  const title = css.match(/\.olla-home \.wp-block-post-title,\.olla-card h3\{[^}]*\}/);
  assert.ok(title[0].includes("margin-top:17px"), "텍스트 박스 윗변은 제목이 맡는다");
  assert.ok(!title[0].includes("padding-top"), "padding 으로 주면 border-box 가 height:54px 를 갉아먹는다");
  const ex = css.match(/\.olla-home \.wp-block-post-excerpt,\.olla-card \.excerpt\{[^}]*\}/);
  assert.ok(ex[0].includes("margin:5px 0 17px"), "아랫변은 발췌가 맡는다");
  assert.ok(!ex[0].includes("padding-bottom"), "발췌도 같은 이유로 margin 이어야 한다");
});

// 날짜 형식을 비워 두면 워드프레스가 사이트 기본 형식(F j, Y)을 쓴다 — 한국어 지면에 "July 22, 2026".
// 실측: 라이브 홈에 영문 날짜가 33곳이었고, 좁은 화면에선 모든 목록 줄이 그 자리를 쓴다.
// 원본이 날짜를 노출하는 유일한 자리(모바일 대형 헤드라인)의 형식은 "2026-07-21 11:29" 다(스펙 6-7).
test("날짜는 숫자 형식으로 못 박는다 (히어로만 시간까지)", () => {
  const html = homeBlocks(CATS);
  assert.ok(!/wp:post-date \/-->/.test(html), "형식을 비우면 사이트 기본 영문 형식이 나간다");
  const dates = html.match(/<!-- wp:post-date \{"format":"[^"]+"\} \/-->/g) || [];
  assert.ok(dates.length, "날짜 블록이 있어야 한다");
  const hero = html.slice(0, html.indexOf("olla-trio"));
  assert.ok(hero.includes('wp:post-date {"format":"Y-m-d H:i"}'), "히어로는 원본 모바일 헤드라인처럼 시간까지");
  for (const d of dates.filter((d) => !d.includes("H:i"))) {
    assert.equal(d, '<!-- wp:post-date {"format":"Y-m-d"} /-->', "목록 줄은 날짜까지만");
  }
});

// SafeCSS(csstidy)는 -webkit-line-clamp 와 -webkit-box-orient 를 통째로 지운다.
// 실측: 배포된 CSS(csrev=23)에 0건 — 미리보기에서만 먹혀 "미리보기≠실제"를 만들던 함정이었다.
// @import 와 같은 부류라 같은 방식으로 못 박아 둔다.
test("줄 수 제한을 -webkit-line-clamp 에 기대지 않는다 (SafeCSS 가 지운다)", () => {
  // 주석에서는 이 함정을 설명해야 하므로, 실제 선언부만 남기고 검사한다.
  const css = flattenCss().replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(!css.includes("-webkit-line-clamp"), "SafeCSS 가 지우므로 배포본엔 절대 안 남는다");
  assert.ok(!css.includes("-webkit-box-orient"), "짝인 box-orient 도 함께 지워진다");
  assert.ok(!css.includes("display:-webkit-box"), "둘 없이 -webkit-box 만 남으면 레이아웃만 흔든다");
});

test("카드 hover 는 opacity .75 뿐이다", () => {
  const css = flattenCss();
  assert.ok(css.includes(".olla-home .wp-block-post-title a:hover,.olla-card h3 a:hover{opacity:.75}"));
  assert.ok(css.includes(".olla-home .wp-block-post:hover .wp-block-post-featured-image img{opacity:.75}"));
});

test("히어로·사이드 목록은 카드 테두리·17px 패딩을 물려받지 않는다", () => {
  const css = flattenCss();
  assert.ok(css.includes(".olla-home .olla-hero-post .wp-block-post > *{padding:0}"), "히어로 제목은 절대배치라 패딩이 좌표를 흔든다");
  assert.ok(css.includes(".olla-home .olla-side .wp-block-post > *{padding:0}"), "사이드 목록은 순번 숫자와 제목 시작선이 맞아야 한다");
  const side = css.match(/\.olla-home \.olla-side \.wp-block-post,\.olla-home \.olla-side \.olla-card\{[^}]*\}/);
  assert.ok(side && side[0].includes("border:0;border-top:1px solid #e6e8ec"), "목록 항목은 위 실선만 남는다");
});

// ── 대형 헤드라인 (더구루 .hdl_018_01, design/theguru-spec.md 4-4) ──────────
// 원본은 "검정 풀블리드 + 1240 정렬선 오른쪽 끝 5:3 사진(max 1000px) + 왼쪽 검정 여백 위 40px 제목" 이다.
// 사진을 화면에 꽉 채우고 제목을 그 위에 얹는 흔한 히어로와 인상이 전혀 다르다.
test("히어로는 검정 풀블리드로 빠지고 안쪽에서 1240 정렬선을 되찾는다", () => {
  const css = flattenCss();
  const wrap = css.match(/\.olla-home \.olla-hero-post\.olla-hero-post\{[^}]*\}/);
  assert.ok(wrap, "히어로 래퍼 규칙이 있어야 한다");
  // (100% - 100vw)/2 는 .olla-home 의 좌우 padding 이 얼마든 항상 그 음수와 같다.
  assert.ok(wrap[0].includes("calc((100% - 100vw) / 2)"), "홈 좌우 padding 을 음수 마진으로 상쇄해 풀블리드가 된다");
  assert.ok(wrap[0].includes("background:#0b1420"), "히어로 판은 ink-deep(순검정이 아닌 짙은 남색)이다");
  assert.ok(wrap[0].includes("padding:0 calc((100vw - 100%) / 2)"), "정렬선(1240)은 래퍼 padding 이 되찾는다");
  // clip 이어야 한다 — hidden 은 body 를 스크롤 컨테이너로 만들어 sticky 마스트헤드를 죽인다.
  assert.ok(css.includes("body.home{overflow-x:clip}"), "100vw 는 스크롤바를 세므로 가로 넘침을 잘라야 한다");
  // li 는 그리드 아이템이라 auto 마진이 stretch 를 꺼 버린다 → 폭이 사진 고유 폭(940)으로 쪼그라든다.
  const post = css.match(/\.olla-home \.olla-hero-post \.wp-block-post,\.olla-herocard\{[^}]*\}/);
  assert.ok(post && !post[0].includes("margin:0 auto"), "정렬을 li 의 auto 마진에 맡기면 폭이 무너진다");
});

// 좌표는 px 가 아니라 지면 폭에 대한 비율로 적는다. 1240 정렬선이 온전한 넓은 화면에서는
// 비율이 곧 원본 px(1000 / 218 / 450 / 30)이고, 화면이 1272px 아래로 내려가 지면이 줄면
// 사진·마스크·제목이 같은 배율로 함께 줄어 겹침 관계가 안 깨진다.
// px 로 박아 두면 사진만 1000px 로 버텨 왼쪽 검정 여백을 잡아먹고, 40px 흰 제목이
// 마스크 밖 밝은 사진 위에 그대로 얹혔다(실측 1152px: 사진 x136, 제목 x46~496, 마스크는 354 까지).
test("히어로 사진은 오른쪽 끝 지면의 80.65% 5:3, 좌우엔 21.8% 그라디언트 마스크", () => {
  const css = flattenCss();
  const fig = css.match(/\.olla-home \.olla-hero-post \.wp-block-post-featured-image,[^{]*\{[^}]*\}/);
  assert.ok(fig, "히어로 사진 규칙이 있어야 한다");
  // 1000 ÷ 1240 = 80.65% — 1240 지면에서 정확히 원본 1000px 이다.
  assert.ok(fig[0].includes("max-width:80.65%") && fig[0].includes("margin:0 0 0 auto"), "사진은 우측 정렬 지면의 80.65%");
  const img = css.match(/\.olla-home \.olla-hero-post \.wp-block-post-featured-image img,[^{]*\{[^}]*\}/);
  assert.ok(img && img[0].includes("aspect-ratio:5/3"), "원본은 히어로에만 1000x600 을 서빙한다");
  // sl.png/sr.png(218px) 대체 — 스펙 8-2 권고. 218 ÷ 1000 = 21.8% 라 사진과 함께 줄어든다.
  const mask = css.match(/\.olla-home \.olla-hero-post \.wp-block-post-featured-image::before,\n[^{]*\{[^}]*\}/);
  assert.ok(mask && mask[0].includes("width:21.8%"), "마스크 폭은 사진 기준 21.8%(1240 지면에서 218px)");
  const left = css.match(/\.olla-home \.olla-hero-post \.wp-block-post-featured-image::before\{[^}]*\}/);
  assert.ok(left && left[0].includes("linear-gradient(to right,#0b1420"), "왼쪽 마스크가 제목과 겹치는 구간을 ink-deep 에 녹인다");
});

test("히어로 제목은 지면 폭에 비례하는 흰 글씨(1240 에서 40px·450px)다", () => {
  const css = flattenCss();
  const t = css.match(/\.olla-home \.olla-hero-post \.wp-block-post-title,\.olla-herocard h3\{[^}]*\}/);
  assert.ok(t, "히어로 제목 규칙이 있어야 한다");
  // 30 ÷ 1240 = 2.42%, 450 ÷ 1240 = 36.29%.
  for (const v of ["left:2.42%", "max-width:36.29%", "color:#fff", "letter-spacing:-.02em"]) {
    assert.ok(t[0].includes(v), `히어로 제목에 ${v} 가 빠졌다`);
  }
  // font-size 는 % 가 없어 지면 폭을 vw 로 되짚는다 — 지면이 min(1240, 화면폭 - 32) 이므로
  // 40 x 지면폭/1240 = 3.226vw - 1px 이고, 넓은 화면은 min() 이 40px 에서 자른다.
  assert.ok(t[0].includes("font-size:min(40px,calc(3.226vw - 1px))"), "글자도 같은 배율로 줄어야 한 줄 글자 수가 안 변한다");
  // 카드 제목의 height:54px 를 그대로 물려받으면 40px 제목이 한 줄도 못 담는다.
  // 줄 수 제한도 px 면 배율을 못 따라간다 — 1.3 x 3줄 = 3.9em(40px 에서 156px 그대로).
  assert.ok(t[0].includes("line-height:1.3") && t[0].includes("max-height:3.9em"), "3줄까지만 허용한다");
  assert.ok(t[0].includes("text-shadow"), "밝은 사진 위에서도 읽히려면 그림자가 있어야 한다");
});

// ── 랭킹 블록 (더구루 .arl_076) ─────────────────────────────────────────────
// 한 줄 62px, [순위 30px][여백 10px][썸네일 90x60][여백 13px][제목 17px 2줄].
// 워드프레스 DOM 에는 순위도 썸네일 자리표시자도 없어서 의사요소 두 개로 만든다.
test("사이드 랭킹은 [순위][썸네일 90x60][제목] 3열 그리드다", () => {
  const css = flattenCss();
  const row = css.match(/\.olla-home \.olla-side \.wp-block-post,\.olla-home \.olla-side \.olla-card\{[^}]*\}/)[0];
  assert.ok(row.includes("display:grid"), "절대배치 대신 그리드로 세 칸을 잡는다");
  // 40(30+10) + 92(90+테두리 2) + 나머지 = 원본 padding-left:145px 와 같은 좌표.
  assert.ok(row.includes("grid-template-columns:40px 92px minmax(0,1fr)"), "열 폭이 곧 원본 좌표다");
  assert.ok(row.includes("align-items:center"), "제목은 62px 줄 안에서 세로 가운데(원본 table-cell)");
  assert.ok(row.includes("counter-increment:rank"), "순위는 CSS 카운터로 만든다");
});

test("순위 숫자는 ::after, 썸네일 자리표시자는 ::before 다", () => {
  const css = flattenCss();
  const rank = css.match(/\.olla-home \.olla-side \.wp-block-post::after,[^{]*\{[^}]*\}/);
  assert.ok(rank, "순위 숫자 규칙이 있어야 한다");
  assert.ok(rank[0].includes("content:counter(rank)") && rank[0].includes("grid-column:1"));
  // 원본은 Rubik 700 italic 29px — 웹폰트를 못 쓰니 시스템 산세리프 italic 800 으로 근사한다.
  for (const v of ["font-size:29px", "font-style:italic", "color:#8b93a3"]) {
    assert.ok(rank[0].includes(v), `순위 숫자에 ${v} 가 빠졌다`);
  }
  const ph = css.match(/\.olla-home \.olla-side \.wp-block-post::before,[^{]*\{[^}]*\}/);
  assert.ok(ph, "썸네일 자리표시자 규칙이 있어야 한다");
  assert.ok(ph[0].includes("grid-column:2") && ph[0].includes("height:62px"), "사진이 없어도 칸은 남는다");
  // 자리표시자가 ::after 였다면 형제(figure)보다 나중에 그려져 사진을 덮는다.
  assert.ok(css.indexOf(".olla-home .olla-side .wp-block-post::before") > 0);
});

test("사이드 랭킹 썸네일은 90x60 으로 나온다", () => {
  const css = flattenCss();
  const img = css.match(/\.olla-home \.olla-side \.wp-block-post-featured-image img\{[^}]*\}/);
  assert.ok(img, "사이드 썸네일 규칙이 있어야 한다");
  // 코어가 img 에 aspect-ratio:3/2 를 인라인으로 박는다 → 폭·높이를 둘 다 못박아 무력화한다.
  assert.ok(img[0].includes("width:100%") && img[0].includes("height:60px"), "90(열 폭)x60 = 3:2");
  assert.ok(img[0].includes("object-fit:cover"));
  assert.ok(!css.includes(".olla-home .olla-side .wp-block-post-featured-image,"), "썸네일을 더는 숨기지 않는다");
});

test("랭킹 1~3위만 숫자가 ink 이고 제목이 굵다", () => {
  const css = flattenCss();
  assert.ok(
    css.includes(".olla-home .olla-side ul.wp-block-post-template > li:nth-child(-n+3)::after{color:#1a2233}"),
    "1~3위 숫자는 ink",
  );
  assert.ok(
    css.includes(
      ".olla-home .olla-side ul.wp-block-post-template > li:nth-child(-n+3) .wp-block-post-title{font-weight:700}",
    ),
    "1~3위 제목은 bold",
  );
  const title = css.match(/\.olla-home \.olla-side \.wp-block-post-title,\n[^{]*\{[^}]*\}/);
  assert.ok(title, "사이드 제목 규칙이 있어야 한다");
  // 원본 17px normal / line-height 1.6 / 2줄. 4위 이하는 굵지 않아야 대비가 산다.
  assert.ok(title[0].includes("font-size:17px") && title[0].includes("font-weight:400"));
  assert.ok(title[0].includes("line-height:27px") && title[0].includes("max-height:54px"));
});

// 더구루는 기사마다 사진이 있어 자리표시자가 절대 드러나지 않는다. 우리 지면은 반대라
// 라이브 랭킹 4~8위가 전부 회색 판이었다 — 원본을 그대로 옮긴 게 지면을 망가뜨린 자리다.
// 원본도 좁은 화면 랭킹(m_arl_004)에선 썸네일을 버리고 [숫자][제목] 두 열로 간다.
test("사진 없는 랭킹 줄은 썸네일 칸을 제목에 되돌려준다", () => {
  const css = flattenCss();
  assert.ok(
    css.includes(
      ".olla-home .olla-side .wp-block-post:not(.has-post-thumbnail){grid-template-columns:40px minmax(0,1fr)}",
    ),
    "사진 없는 줄은 [숫자][제목] 두 열이다",
  );
  // 숫자 열 40px 은 그대로다 — 줄의 왼쪽 끝이 사진 줄과 어긋나면 랭킹 자체가 흐트러진다.
  const ph = css.match(
    /\.olla-home \.olla-side \.wp-block-post:not\(\.has-post-thumbnail\)::before\{[^}]*\}/,
  );
  assert.ok(ph, "자리표시자를 접는 규칙이 있어야 한다");
  assert.ok(ph[0].includes("width:0") && ph[0].includes("background:none"), "회색 판이 아니라 폭 0 투명 막대");
  // height:62px 은 원래 규칙이 들고 있다 — 여기서 다시 잡으면 줄 높이가 사진 줄과 어긋난다.
  assert.ok(!ph[0].includes("height"), "줄 높이 62px 을 세우는 게 남겨 두는 이유다");
  // 같은 선택자가 앞쪽(3열 좌표)에도 한 번 나온다 — 나중에 오는 쪽이 실제로 이기는 규칙이다.
  const text = [
    ...css.matchAll(/\.olla-home \.olla-side \.wp-block-post:not\(\.has-post-thumbnail\) \.wp-block-post-title\{[^}]*\}/g),
  ].at(-1);
  assert.ok(text, "사진 없는 줄의 제목 규칙이 있어야 한다");
  assert.ok(text[0].includes("grid-column:2"), "썸네일 칸이 접히면 제목이 둘째 열이다");
  assert.ok(text[0].includes("padding-left:0"), "썸네일 옆 13px 여백도 같이 걷는다");
});

// ── 썸네일 리스트 (더구루 .arl_069_02, design/theguru-spec.md 4-6) ───────────
// 항목 높이 103px(=155x0.667), 텍스트 좌표 175px(썸네일 155 + 여백 20),
// 제목 17px bold 2줄(52px), 발췌 12px 2줄, 썸네일 왼쪽 5px 컬러 바.
test("최신 기사는 카드가 아니라 썸네일 리스트로 나간다", () => {
  const html = homeBlocks(CATS);
  assert.ok(html.includes("olla-list"), "카드만 반복하면 지면이 평평해진다 — 리스트를 섞는다");
  // 리스트가 걸리는 그리드는 최신 기사(offset 5) + 2:1 존마다 하나씩이고,
  // 클래스 문자열은 query 속성과 div class 양쪽에 한 번씩 나온다.
  const duoSections = sectionCategories(CATS).filter((c) => c.count >= 5).length;
  assert.equal((html.match(/olla-list/g) || []).length, 2 * (1 + duoSections));
  // 더구루의 썸네일 리스트는 예외 없이 1열이다 — 2열로 두면 같은 기사 수가 절반 높이에서 끝난다.
  const latest = html.slice(html.indexOf('id="latest"'));
  assert.ok(
    latest.includes('"className":"olla-cols-1 olla-list"'),
    "최신 기사 리스트는 1열이어야 한다",
  );
});

// ── 하단 「최신 기사」 목록의 재고 (지면 재탕 방지) ─────────────────────────
// 뉴스는 열 편뿐이고 그중 아홉 편을 히어로와 3분할 존이 써 버린다 — 하단 목록까지 뉴스에서 뽑으니
// 여섯 줄이 전부 위에 있던 기사였다. 재고가 남은 카테고리에서 쓴 만큼 건너뛰고 이어 싣는다.
test("하단 최신 기사는 위 블록이 안 쓴 재고에서 뽑는다", () => {
  const tail = tailFeed(CATS);
  assert.ok(tail, "58편짜리 쇼핑이 있는 지면에서 재고가 없다고 나오면 계산이 틀린 것이다");
  assert.equal(tail.id, 1508, "남은 게 가장 많은 카테고리가 하단 목록을 맡는다");
  // 2:1 존이 중형 헤드라인 1 + 리스트 4 를 이미 썼다 → 여섯 번째 글부터 잇는다.
  assert.equal(tail.offset, 5);

  const html = homeBlocks(CATS);
  const latest = queries(html).find((q) => q.className.includes("olla-list") && q.query.offset === 5);
  assert.ok(latest, "최신 기사 목록 쿼리가 있어야 한다");
  assert.deepEqual(latest.query.taxQuery, { category: [1508] }, "뉴스 부서로 묶어 두면 재탕이 된다");
  assert.equal(latest.query.perPage, 6);
});

// 같은 카테고리를 두 번 이상 긁는 블록끼리 구간이 겹치면 같은 기사가 지면에 두 번 실린다.
// (여러 부서를 한꺼번에 묶는 쿼리는 뺀다 — 랭킹은 원본에서도 지면 다른 곳의 기사를 다시 싣는 블록이다.)
test("한 카테고리를 긁는 블록들의 구간이 겹치지 않는다", () => {
  const single = queries(homeBlocks(CATS))
    .map((q) => ({ ids: q.query.taxQuery?.category || [], from: q.query.offset || 0, n: q.query.perPage }))
    .filter((q) => q.ids.length === 1);
  const byCat = new Map();
  for (const q of single) byCat.set(q.ids[0], [...(byCat.get(q.ids[0]) || []), q]);
  for (const [id, list] of byCat) {
    const sorted = [...list].sort((a, b) => a.from - b.from);
    sorted.forEach((q, i) => {
      const prev = sorted[i - 1];
      if (prev) {
        assert.ok(
          q.from >= prev.from + prev.n,
          `카테고리 ${id}: [${prev.from},${prev.from + prev.n}) 와 [${q.from},${q.from + q.n}) 가 겹친다`,
        );
      }
    });
  }
});

test("재고가 여섯 줄에 못 미치면 예전대로 뉴스 부서에서 뽑는다", () => {
  const thin = CATS.map((c) => (c.id === 1508 ? { ...c, count: 5 } : c));
  assert.equal(tailFeed(thin), null, "쇼핑을 다 쓰면 남는 재고가 없다");
  const latest = queries(homeBlocks(thin)).find(
    (q) => q.className.includes("olla-list") && q.query.offset === 5,
  );
  assert.deepEqual(latest.query.taxQuery, { category: headlineCategoryIds(thin) });
});

// ── 본문 + 랭킹 2단 (더구루 .column.m15.comlay, design/theguru-spec.md 1-3 #7) ──
// 더구루 메인엔 사이드바가 없다 — 랭킹은 2:1 존의 오른쪽 393px 열에 들어간다.
test("본문+랭킹 2단은 2:1 존과 같은 817/393 열 폭을 쓴다", () => {
  const css = flattenCss();
  const split = css.match(/\.olla-home \.olla-split\{[^}]*\}/);
  assert.ok(split, "2단 규칙이 있어야 한다");
  // 817 + 30 + 393 = 1240 — 위쪽 카드 격자와 같은 정렬선에서 끝난다.
  assert.ok(split[0].includes("grid-template-columns:817fr 393fr"), "300px 사이드바는 원본에 없는 폭이다");
  assert.ok(split[0].includes("gap:30px"), "m15 그리드의 열 간격은 30px");
  assert.ok(split[0].includes("align-items:start"), "짧은 열이 늘어나면 열 안쪽에 빈 여백이 생긴다");
});

// 코어 흐름 레이아웃이 얹는 margin-block-start 19.2px 를 지우지 않으면 오른쪽 열이 통째로 20px
// 아래에서 시작하고(실측 1440px: 왼 y2567 / 오른 y2587), 열 안쪽에선 헤더의 margin-bottom 11px 이
// 그 값과 상쇄되며 밀려나 헤더~목록 사이가 19px 로 벌어진다.
test("본문+랭킹 2단은 존과 두 열 모두 코어 흐름 여백을 상쇄한다", () => {
  const css = flattenCss();
  assert.ok(
    css.includes(".olla-home .olla-split > *,.olla-home .olla-main > *,.olla-home .olla-side > *{margin-top:0}"),
    "2:1 존·3분할 존과 같은 상쇄가 여기에도 있어야 한다",
  );
});

// 두 열은 각자 위젯이다 — 26px 컬러 섹션 헤더는 지면 폭을 가로지를 때만 쓴다(스펙 1-3 #7).
test("하단 2단 존의 왼쪽 열 헤더도 오른쪽과 같은 위젯 헤더다", () => {
  const css = flattenCss();
  const head = css.match(
    /\.olla-home \.olla-side \.olla-secthead,\n\.olla-home \.olla-main \.olla-secthead,\n\.olla-home \.olla-tcol \.olla-secthead\{[^}]*\}/,
  );
  assert.ok(head, "최신 기사 열 헤더가 위젯 헤더 규칙에 함께 걸려 있어야 한다");
  assert.ok(head[0].includes("border-top:1px solid #a7adb8"), "위 굵은 선 + 아래 얇은 선");
  const h2 = css.match(
    /\.olla-home \.olla-side \.olla-secthead h2,\n\.olla-home \.olla-main \.olla-secthead h2,\n\.olla-home \.olla-tcol \.olla-secthead h2\{[^}]*\}/,
  );
  assert.ok(h2 && h2[0].includes("font-size:17px"), "열 헤더 제목은 17px 무채색");
});

test("본문+랭킹 2단은 769~1024px 에서도 두 열을 지키고 랭킹 썸네일만 접는다", () => {
  const css = flattenCss();
  // 1024px 구간은 열을 지킨다 — 열을 풀면 랭킹 한 줄이 화면을 가로질러 제목 열이
  // 261 → 860px 이 되고 존 높이가 776 → 1577px 이 된다(1024px 라이브 실측).
  const mid = css.slice(css.indexOf("@media(max-width:1024px)"), css.indexOf("@media(max-width:768px)"));
  assert.ok(!mid.includes(".olla-home .olla-split{grid-template-columns:1fr"), "1024px 에선 열을 풀지 않는다");
  // 대신 좁은 열에서 못 버티는 랭킹 썸네일만 접는다 — [숫자][제목] 두 열(원본 m_arl_004).
  // (0,4,0) 이라 모바일 랭킹 규칙보다 무거우므로 769px 아래로는 내려가면 안 된다.
  const band = css.slice(css.indexOf("@media(min-width:769px) and (max-width:1024px)"), css.indexOf("@media(max-width:768px)"));
  assert.ok(
    band.includes(".olla-home .olla-side.olla-side .wp-block-post{grid-template-columns:40px minmax(0,1fr)}"),
    "769~1024 에서 랭킹 줄은 [숫자][제목] 두 열이다",
  );
  assert.ok(
    band.includes(".olla-home .olla-side.olla-side .wp-block-post-featured-image{display:none}"),
    "썸네일 92px 칸을 제목에 되돌려준다",
  );
  // 줄 높이 62px 을 세우는 게 자리표시자의 역할이라 통째로 지우면 줄이 얕아진다.
  assert.ok(/\.olla-home \.olla-side\.olla-side \.wp-block-post::before\{[^}]*width:0/.test(band), "자리표시자는 폭만 0 으로 접는다");
  assert.ok(!/\.olla-home \.olla-side\.olla-side \.wp-block-post::before\{[^}]*display:none/.test(band), "자리표시자를 없애면 줄 높이가 무너진다");
  // 세로로 푸는 건 열 폭이 478 / 228 로 떨어지는 768px 부터다.
  const narrow = css.slice(css.indexOf("@media(max-width:768px)"));
  assert.ok(narrow.includes(".olla-home .olla-split{grid-template-columns:1fr"));
});

// ── 2:1 존 (더구루 .column.m15.comlay + .hdl_018_02, design/theguru-spec.md 1-3 #11·4-5) ──
// 카드 행만 다섯 줄 반복하면 지면이 평평해진다. 글이 넉넉한 섹션은 좌 중형 헤드라인 + 우 리스트로 편다.
test("글이 5편 이상인 섹션은 카드 행 대신 2:1 존으로 나간다", () => {
  const html = homeBlocks(CATS);
  const duo = sectionCategories(CATS).filter((c) => c.count >= 5);
  assert.ok(duo.length > 0, "테스트 데이터에 2:1 존이 될 섹션이 있어야 의미가 있다");
  assert.equal((html.match(/class="wp-block-group olla-duo/g) || []).length, duo.length);
  // 존 안은 중형 헤드라인 1건 + 리스트 4건이다.
  assert.ok(html.includes("olla-mid"), "중형 헤드라인 그리드가 있어야 한다");
  assert.ok(/"perPage":1,[^}]*"offset":0[^}]*\}[\s\S]{0,400}olla-mid/.test(html), "중형 헤드라인은 1건");
  assert.ok(/"perPage":4,[^}]*"offset":1/.test(html), "리스트는 그 다음 4건");
  // 카드 행으로 남은 섹션이 2:1 존으로 바뀌면 안 된다 — 4편짜리는 4열 격자가 딱 찬다.
  assert.ok(html.includes("olla-cols-4"), "글이 4편뿐인 섹션은 그대로 카드 행");
});

test("2:1 존은 817 / 393 두 열이고 사이가 30px 이다", () => {
  const css = flattenCss();
  const zone = css.match(/\.olla-home \.olla-duo\{[^}]*\}/);
  assert.ok(zone, "2:1 존 규칙이 있어야 한다");
  // 817 + 30 + 393 = 1240 — 원본 m15 comlay 를 실측해 푼 값이고, 817 은 중형 헤드라인 이미지 폭이다.
  assert.ok(zone[0].includes("grid-template-columns:817fr 393fr"), "2:1 이 아니라 실측 비율이어야 한다");
  assert.ok(zone[0].includes("gap:30px"));
  // 코어 흐름 레이아웃이 두 번째 자식에 얹는 margin-block-start:24px 를 지워야 열이 어긋나지 않는다.
  assert.ok(css.includes(".olla-home .olla-duo > *{margin-top:0}"));
  // 1024px 구간은 열을 지킨다 — 열을 풀면 중형 헤드라인이 992px 전면 판이 되어
  // 16:9 사진 하나가 558px, 존 하나가 1051px 을 먹는다(1024px 라이브 실측).
  const mid = css.slice(css.indexOf("@media(max-width:1024px)"), css.indexOf("@media(max-width:768px)"));
  assert.ok(!mid.includes(".olla-home .olla-duo{grid-template-columns:1fr"), "1024px 에선 열을 풀지 않는다");
  // 대신 좁은 열에서 못 버티는 오른쪽 리스트만 접는다 — 텍스트 좌 + 썸네일 우 32.17%(원본 m_arl_010).
  // (0,4,0) 이라 모바일 한 줄 규칙보다 무거우므로 769px 아래로는 내려가면 안 된다.
  assert.ok(
    /@media\(min-width:769px\) and \(max-width:1024px\)\{[\s\S]*?\.olla-home \.olla-duo \.olla-list \.wp-block-post\{[^}]*grid-template-columns:minmax\(0,1fr\) 32\.17%/.test(css),
    "769~1024 에서 2:1 존 리스트를 좁은 열 행으로 접는다",
  );
  // 세로로 푸는 건 열 폭이 497 / 209 로 떨어지는 768px 부터다.
  const narrow = css.slice(css.indexOf("@media(max-width:768px)"));
  assert.ok(narrow.includes(".olla-home .olla-duo{grid-template-columns:1fr"));
});

test("중형 헤드라인은 검정 판 위 16:9 사진 + 흰 제목 26px 한 줄이다", () => {
  const html = homeBlocks(CATS);
  assert.ok(html.includes('"aspectRatio":"16/9"'), "817x470 은 16:9.2 — 코어가 주는 16/9 로 근사한다");
  const css = flattenCss();
  const box = css.match(/\.olla-home \.olla-mid \.wp-block-post\{[^}]*\}/);
  assert.ok(box, "중형 헤드라인 규칙이 있어야 한다");
  assert.ok(box[0].includes("background:#1a2233"), "어두운 판은 ink 토큰이다(순검정이 아니다)");
  assert.ok(box[0].includes("border:0"), "카드 테두리를 물려받으면 헤드라인이 아니다");
  const title = css.match(/\.olla-home \.olla-mid \.wp-block-post-title\{[^}]*\}/);
  assert.ok(title, "중형 헤드라인 제목 규칙이 있어야 한다");
  for (const v of ["font-size:26px", "color:#fff", "white-space:nowrap", "text-overflow:ellipsis", "position:absolute"]) {
    assert.ok(title[0].includes(v), `중형 헤드라인 제목에 ${v} 가 빠졌다`);
  }
  // 사진 아랫단 115px 그림자가 없으면 밝은 사진 위 흰 글자가 묻힌다.
  const shade = css.match(/\.olla-home \.olla-mid \.wp-block-post::after\{[^}]*\}/);
  assert.ok(shade && shade[0].includes("height:115px"));
  // 사진 없는 글이 걸려도 판이 무너지지 않아야 한다.
  assert.ok(/\.olla-home \.olla-mid \.wp-block-post:not\(\.has-post-thumbnail\)[^{]*\{[^}]*min-height:300px/.test(css));
});

test("2:1 존 리스트의 5px 바는 섹션 색을 따라간다", () => {
  const html = homeBlocks(CATS);
  // 톤 클래스가 헤더에만 있고 존 래퍼에 없으면 바 색을 고를 수 없다.
  const zones = [...html.matchAll(/class="wp-block-group olla-duo([^"]*)"/g)].map((m) => m[1].trim());
  assert.ok(zones.length > 0);
  const css = flattenCss();
  for (const [cls, hex] of [["olla-tone-red", "#1a2233"], ["olla-tone-sub", "#6b85a8"], ["olla-tone-green", "#0f2f57"]]) {
    assert.ok(
      css.includes(`.olla-home .olla-duo.${cls} .olla-list .wp-block-post::after{background:${hex}}`),
      `${cls} 톤의 컬러 바 규칙이 없다`,
    );
  }
});

test("리스트 항목은 [155px 썸네일][제목·발췌] 2열 그리드다", () => {
  const css = flattenCss();
  const row = css.match(/\.olla-home \.olla-list \.wp-block-post\{[^}]*\}/);
  assert.ok(row, "리스트 항목 규칙이 있어야 한다");
  assert.ok(row[0].includes("grid-template-columns:155px minmax(0,1fr)"), "썸네일 열 폭이 곧 원본 좌표다");
  assert.ok(row[0].includes("border:0") && row[0].includes("background:none"), "카드 테두리를 물려받으면 리스트가 아니다");
  // 103px 을 세우는 건 줄 자신이다(원본 <a>{height:103px}). 제목 상자에 대신 맡기면 한 줄짜리
  // 제목에서 남는 26px 이 제목과 발췌문 사이 틈으로 남는다.
  assert.ok(row[0].includes("min-height:103px"), "줄 높이 바닥은 줄이 들고 있어야 한다");
  assert.ok(row[0].includes("grid-template-rows:auto 1fr"), "남는 높이는 마지막 줄 아래로 흘러야 한다");
  assert.ok(
    css.includes('.olla-home .olla-list .wp-block-post > :not(.wp-block-post-featured-image){padding:0 0 0 20px}'),
    "155 + 20 = 원본 padding-left:175px",
  );
});

test("리스트 썸네일은 155x103, 왼쪽에 5px 컬러 바가 붙는다", () => {
  const css = flattenCss();
  const img = css.match(/\.olla-home \.olla-list \.wp-block-post-featured-image img\{[^}]*\}/);
  assert.ok(img, "리스트 썸네일 규칙이 있어야 한다");
  // 코어가 img 에 aspect-ratio:3/2 를 인라인으로 박는다 → 폭·높이를 둘 다 못박아 무력화한다.
  assert.ok(img[0].includes("width:155px") && img[0].includes("height:103px"), "155x103 = 3:2");
  const bar = css.match(/\.olla-home \.olla-list \.wp-block-post::after\{[^}]*\}/);
  assert.ok(bar, "컬러 바 규칙이 있어야 한다");
  assert.ok(bar[0].includes("width:5px") && bar[0].includes("background:#1d4e89"), "원본 시그니처는 5px 컬러 바");
  assert.ok(bar[0].includes("height:103px"), "바 높이가 곧 줄 높이다");
});

// 원본 더구루엔 대표이미지 없는 기사가 없지만 우리 지면엔 흔하다. 예전엔 그 칸에 연회색
// 자리표시자를 깔았는데, 사진 없는 글만 걸리는 자리(최신 기사 열)에서는 빈 회색 판이
// 세로로 여섯 개 늘어서 "사진이 깨진 목록"으로 읽혔다. 칸을 텍스트에 되돌려준다.
test("사진 없는 줄은 썸네일 칸을 텍스트에 되돌려준다", () => {
  const css = flattenCss();
  assert.ok(
    css.includes(".olla-home .olla-list .wp-block-post:not(.has-post-thumbnail){grid-template-columns:minmax(0,1fr)}"),
    "사진 없는 줄은 한 열이다",
  );
  // 회색 자리표시자는 없어야 한다 — 사진 있는 줄은 figure 가 덮고, 없는 줄은 칸 자체가 사라진다.
  assert.ok(!/\.olla-home \.olla-list \.wp-block-post::before\{/.test(css), "자리표시자를 다시 깔면 원점이다");
  const text = css.match(
    /\.olla-home \.olla-list \.wp-block-post:not\(\.has-post-thumbnail\) \.wp-block-post-title,\n[^{]*\{[^}]*\}/,
  );
  assert.ok(text, "사진 없는 줄의 텍스트 규칙이 있어야 한다");
  assert.ok(text[0].includes("grid-column:1"), "썸네일 칸이 없으면 텍스트가 첫 열이다");
  // 5px 컬러 바는 남는다 — 사진 유무와 무관하게 줄 왼쪽 끝을 잡는 게 그 역할이다.
  assert.ok(text[0].includes("padding-left:25px"), "텍스트는 바(5px)를 피해 25px 에서 시작한다");
  // 줄 높이는 사진 줄과 같아야 리듬이 안 흔들린다 — 3 + 52 + 10 + 38 = 103px 은 건드리지 않는다.
  assert.ok(!text[0].includes("height"), "높이를 다시 잡으면 사진 줄과 밑단이 어긋난다");
});

test("리스트 제목은 17px bold 최대 2줄, 발췌는 12px 2줄이고 합이 썸네일 높이와 같다", () => {
  const css = flattenCss();
  const t = css.match(/\.olla-home \.olla-list \.wp-block-post-title,\n[^{]*\{[^}]*\}/);
  assert.ok(t, "리스트 제목 규칙이 있어야 한다");
  for (const v of ["font-size:17px", "font-weight:700", "line-height:26px", "max-height:52px", "margin:3px 0 0"]) {
    assert.ok(t[0].includes(v), `리스트 제목에 ${v} 가 빠졌다`);
  }
  // height 로 못 박으면 한 줄짜리 제목이 52px 상자에 갇혀 발췌문과의 사이가 36px 벌어진다.
  assert.ok(!/[^-]height:52px/.test(t[0]), "제목 높이는 max-height 로만 잡는다");
  // 카드 제목 기본 규칙의 height:54px 을 명시적으로 풀지 않으면 max-height 는 54 를 52 로 깎을 뿐이다.
  assert.ok(t[0].includes("height:auto"), "카드 제목 기본 높이를 풀어야 max-height 가 실제로 먹는다");
  const ex = css.match(/\.olla-home \.olla-list \.wp-block-post-excerpt,\n[^{]*\{[^}]*\}/);
  assert.ok(ex, "리스트 발췌 규칙이 있어야 한다");
  assert.ok(ex[0].includes("height:38px") && ex[0].includes("margin:10px 0 0"));
  // 3 + 52 + 10 + 38 = 103 — 썸네일 높이와 정확히 같아야 줄 밑단이 떨어진다.
  assert.ok(ex[0].includes("min-height:0"), "텍스트 카드용 min-height:76px 를 물려받으면 줄이 늘어난다");
});

test("리스트에는 날짜가 없다 (원본 데스크톱 메인엔 그 필드가 없다)", () => {
  const css = flattenCss();
  assert.ok(css.includes(".olla-home .olla-list .wp-block-post-date{display:none}"));
});

// ── 3분할 존 (더구루 .column.m15.col03 + hdl_002_01 + hdl_003_01, 스펙 1-3 #5·4-6) ──
// 부서마다 글이 서너 편뿐이라 4열 카드 행으로 내면 행마다 네 번째 칸이 비고, 같은 크기 카드 행이
// 네 줄 이어져 지면이 평평했다. 원본처럼 부서를 열 하나씩 맡겨 세 열로 세운다.
test("뉴스 부서 셋은 카드 행 세 줄이 아니라 3분할 존 한 덩어리로 나간다", () => {
  const html = homeBlocks(CATS);
  const desks = trioDesks(CATS);
  assert.deepEqual(desks.map((c) => c.name), ["조선·해양", "산업·글로벌", "테크·AI"]);
  assert.equal((html.match(/class="wp-block-group olla-trio"/g) || []).length, 1, "3분할 존은 한 덩어리다");
  assert.equal((html.match(/class="wp-block-group olla-tcol"/g) || []).length, desks.length, "부서 하나가 열 하나");
  // 부서가 3분할 존으로 갔으면 같은 부서의 4열 카드 행 섹션이 또 나오면 안 된다 — 지면이 두 번 반복된다.
  const fourCol = queries(html).filter((q) => q.className.includes("olla-cols-4"));
  for (const d of desks) {
    assert.ok(
      !fourCol.some((q) => (q.query.taxQuery?.category || []).includes(d.id)),
      `${d.name} 이 3분할 존과 카드 행에 겹쳐 나온다`,
    );
  }
});

// ── 같은 기사 재탕 ────────────────────────────────────────────────────────
// 실측(라이브 홈): 뉴스 10편이 저마다 두세 번씩 나왔다. 히어로 아래 4칸 스트립이 뉴스 2~5번째를
// 싣고, 바로 아래 3분할 존이 부서별로 같은 글을 또 실어 같은 헤드라인 넷이 한 화면에 두 번 보였다.
// 원본 메인은 히어로 다음이 곧장 섹션 타이틀 + 3분할 존이라 그 자리에 카드 행이 없다(스펙 1-3 #3~#5).
test("히어로와 3분할 존이 뉴스를 겹침 없이 나눠 갖는다", () => {
  const html = homeBlocks(CATS);
  assert.ok(!html.includes("olla-strip"), "히어로 아래 4칸 스트립은 스펙 DOM 순서에 없다");
  const hero = queries(html).find((q) => q.className.includes("olla-hero-post"));
  const leadId = trioDesks(CATS)[0].id;
  assert.deepEqual(hero.query.taxQuery.category, [leadId], "톱기사는 편집 1순위 부서에서 뽑는다");
  // 부서마다 [히어로 + 3분할 존]이 집어가는 글 번호가 겹치면 같은 기사가 두 번 실린다.
  const trio = html.slice(html.indexOf("olla-trio"), html.indexOf("olla-tone-red"));
  const used = {};
  for (const q of [hero, ...queries(trio)]) {
    const id = q.query.taxQuery.category[0];
    used[id] = (used[id] || []).concat(Array.from({ length: q.query.perPage }, (_, i) => q.query.offset + i));
  }
  for (const [id, idx] of Object.entries(used)) {
    assert.equal(new Set(idx).size, idx.length, `카테고리 ${id} 의 같은 글이 지면에 두 번 실린다`);
  }
  // 첫 부서 4편은 히어로 1 + 머리 카드 1 + 리스트 2 로 남김없이 쓰인다.
  assert.deepEqual(used[leadId], [0, 1, 2, 3]);
});

test("3분할 존 열은 [부서 위젯 헤더][카드 1건][제목만 리스트]다", () => {
  const html = homeBlocks(CATS);
  const listCount = trioListCount(trioDesks(CATS));
  assert.ok(listCount > 0, "테스트 데이터로 3분할 존이 서야 의미가 있다");
  // 부서 이름과 더보기 링크는 열 헤더가 들고 있다 — 카드 행을 접어도 부서로 들어가는 길이 남아야 한다.
  assert.ok(html.includes('<div class="olla-secthead"><h2>조선·해양</h2><a href='), "열 헤더에 부서명 + 더보기");
  const trio = html.slice(html.indexOf("olla-trio"), html.indexOf("olla-tone-red"));
  const cols = queries(trio);
  assert.equal(cols.length, 2 * trioDesks(CATS).length, "열마다 카드 그리드 + 리스트 그리드");
  // 첫 열만 한 칸씩 밀린다 — 히어로가 그 부서의 톱기사를 먼저 가져갔다.
  const cards = cols.filter((x) => x.className.includes("olla-cards"));
  const lists = cols.filter((x) => x.className.includes("olla-hlist"));
  assert.deepEqual(cards.map((q) => q.query.offset), [1, 0, 0], "첫 열 머리 카드는 히어로 다음 글");
  assert.deepEqual(lists.map((q) => q.query.offset), [2, 1, 1], "리스트는 그 열 머리 카드 다음 글부터");
  assert.ok(cards.every((q) => q.query.perPage === 1), "열 머리는 카드 한 장(hdl_002_01)");
  assert.ok(lists.every((q) => q.query.perPage === listCount), "그 아래가 제목만 리스트(hdl_003_01)");
});

test("열 밑단이 들쭉날쭉하지 않게 리스트 건수를 가장 적은 부서에 맞춘다", () => {
  // 4·3·3 편이면 (가장 적은 3편 - 머리 카드 1) = 2건씩.
  assert.equal(trioListCount(trioDesks(CATS)), 2);
  // 원본도 열당 리스트 3건이 상한이다.
  assert.equal(trioListCount([{ count: 20 }, { count: 20 }, { count: 20 }]), 3);
  // 첫 열은 히어로 몫까지 감당한다 — 3편이면 [히어로][머리 카드][리스트 1건].
  assert.equal(trioListCount([{ count: 3 }, { count: 9 }]), 1);
  // 열이 하나뿐이거나 리스트가 0건이면 3분할 존이 아니다 — 예전처럼 카드 행으로 돌아간다.
  assert.equal(trioListCount([{ count: 20 }]), 0);
  assert.equal(trioListCount([{ count: 1 }, { count: 9 }]), 0);
  // 살아 있는 뉴스 부서가 하나로 줄면 3분할 존을 세우지 않고 예전처럼 카드 행으로 돌아간다.
  const thin = homeBlocks(CATS.map((c) => (["산업·글로벌", "테크·AI"].includes(c.name) ? { ...c, count: 1 } : c)));
  assert.ok(!thin.includes("olla-trio"), "부서가 하나뿐이면 3분할 존이 아니다");
  assert.ok(thin.includes('<div class="olla-secthead"><h2>조선·해양</h2>'), "그 부서는 다시 카드 행 섹션으로 선다");
});

test("3분할 존은 열 사이가 30px 이고 열 수가 부서 수를 따라간다", () => {
  const css = flattenCss();
  const zone = css.match(/\.olla-home \.olla-trio\{[^}]*\}/);
  assert.ok(zone, "3분할 존 규칙이 있어야 한다");
  // 원본 .column.m15 의 실제 열 간격은 30px 이고, (1240 - 60) / 3 = 393px 로 2:1 존 우측 열과 같다.
  // 세로 간격은 층마다 값이 달라(헤더 11px·리스트 30px) gap 이 아니라 각 층의 margin 이 맡는다.
  assert.ok(zone[0].includes("gap:0 30px"));
  // 살아 있는 뉴스 부서가 둘뿐이어도 열이 저절로 둘이 된다 — 빈 열을 남기지 않는다.
  assert.ok(zone[0].includes("grid-auto-flow:column"), "열 수를 못 박으면 부서가 줄었을 때 빈 열이 남는다");
  assert.ok(css.includes(".olla-home .olla-trio > *,.olla-home .olla-tcol > *{margin-top:0}"), "코어 흐름 여백 상쇄");
  assert.ok(css.includes(".olla-home .olla-tcol .olla-hlist{margin-top:30px}"), "카드와 리스트 사이 30px");
  // 393px 열에서 26px 컬러 제목을 세 번 세우면 제목이 지면을 잡아먹는다 — 위젯 헤더(17px)로 낮춘다.
  const head = css.match(/\.olla-home \.olla-tcol \.olla-secthead\{[^}]*\}/);
  assert.ok(head && head[0].includes("border-top:1px solid #a7adb8"), "열 헤더는 .tit_set.ts01 형태다");
  // 1024px 구간은 열을 지킨다 — 열 폭 (992-60)/3 = 310px 이 더구루 4열 카드 실폭 그대로다.
  // 여기서 세로로 풀면 머리 카드가 992px 전면 카드가 되어 3:2 사진 하나가 661px 을 먹는다(실측).
  const mid = css.slice(css.indexOf("@media(max-width:1024px)"), css.indexOf("@media(max-width:768px)"));
  assert.ok(!mid.includes(".olla-home .olla-trio{grid-auto-flow:row"), "1024px 에선 열을 풀지 않는다");
  // 대신 좁은 열에서 못 버티는 제목 리스트만 접는다 — 텍스트 좌 + 썸네일 우 32.17%(원본 m_arl_010).
  assert.ok(mid.includes("grid-template-columns:minmax(0,1fr) 32.17%"), "제목 리스트를 좁은 열 행으로 접는다");
  // 세로로 푸는 건 열 폭이 225px 로 떨어지는 768px 부터다.
  const narrow = css.slice(css.indexOf("@media(max-width:768px)"));
  assert.ok(narrow.includes(".olla-home .olla-trio{grid-auto-flow:row"));
});

// 열마다 따로 쌓게 두면 머리 기사에 사진이 있는 열만 카드가 커져(실측 394px vs 190px) 그 아래 리스트가
// 열마다 다른 높이에서 시작하고 존 밑단도 204px 어긋난다 — 세 열이 한 덩어리로 안 읽힌다.
// 열 상자를 지우고(display:contents) 아홉 조각을 존 격자에 직접 앉히면 같은 층이 같은 행을 쓴다.
test("3분할 존 세 열은 [헤더][카드][리스트] 같은 층끼리 같은 행을 쓴다", () => {
  const css = flattenCss();
  const zone = css.match(/\.olla-home \.olla-trio\{[^}]*\}/)[0];
  assert.ok(zone.includes("grid-template-rows:auto auto auto"), "행 셋을 못 박아야 층이 정렬된다");
  // start 면 짧은 카드가 안 늘어나 카드와 리스트 사이가 흰 구멍으로 남는다.
  assert.ok(zone.includes("align-items:stretch"), "짧은 카드가 행 높이만큼 늘어나야 발췌문이 자리를 채운다");
  assert.ok(css.includes(".olla-home .olla-tcol{display:contents}"), "열 상자를 지워야 조각이 격자에 앉는다");
  // 행 높이는 query 래퍼까지만 저절로 전해진다 — ul·li 는 블록이라 flex 로 한 번 더 내려보내야 한다.
  assert.ok(css.includes(".olla-home .olla-tcol .olla-cards{display:flex;flex-direction:column}"));
  assert.ok(css.includes(".olla-home .olla-tcol .olla-cards ul.wp-block-post-template{flex:1 1 auto}"));
  // 열이 세로로 쌓이는 좁은 화면에선 공유 행이 오히려 부서 순서를 섞는다 — 열 상자를 되살린다.
  const mobile = css.slice(css.indexOf("@media(max-width:768px)"));
  assert.ok(mobile.includes(".olla-home .olla-trio{grid-auto-flow:row;grid-template-rows:none"));
  assert.ok(mobile.includes(".olla-home .olla-tcol{display:block}"));
});

// 사진 없는 머리 카드는 사진 열 높이(394px)까지 늘어나므로, 기본 55단어(6줄·114px)로는 카드 절반이
// 흰 구멍으로 남는다. 100어절이면 10줄(190px)까지 차고, 그 위로는 올려도 원천이 470자쯤에서 끝난다(실측).
test("3분할 존 머리 카드는 발췌문을 카드 한 장 분량으로 뽑는다", () => {
  const html = homeBlocks(CATS);
  const trio = html.slice(html.indexOf("olla-trio"), html.indexOf("olla-tone-red"));
  // 열 하나에 query 가 둘(머리 카드 + 제목만 리스트)이라 머리 카드 쪽만 골라 본다.
  const lens = trio
    .split("<!-- wp:query ")
    .filter((seg) => seg.includes("olla-cards"))
    .map((seg) => Number(seg.match(/"excerptLength":(\d+)/)[1]));
  assert.equal(lens.length, trioDesks(CATS).length, "열마다 머리 카드가 하나씩");
  assert.ok(lens.every((n) => n >= 100), `머리 카드 발췌문이 짧으면 카드 아래가 빈다 (${lens})`);
  // 다른 자리까지 길어지면 안 된다 — 2줄에서 잘리는 카드에 긴 글을 담을 이유가 없다.
  assert.ok(html.includes('"excerptLength":55'), "일반 카드는 그대로 55단어");
});

test("제목만 리스트는 155x103 썸네일 + 17px bold 4줄이고 발췌가 없다", () => {
  const css = flattenCss();
  const row = css.match(/\.olla-home \.olla-hlist \.wp-block-post\{[^}]*\}/);
  assert.ok(row, "제목만 리스트 규칙이 있어야 한다");
  assert.ok(row[0].includes("grid-template-columns:155px minmax(0,1fr)"), "썸네일 열 폭이 곧 원본 좌표다");
  assert.ok(
    css.includes(".olla-home .olla-hlist .wp-block-post > :not(.wp-block-post-featured-image){padding:0 0 0 20px}"),
    "155 + 20 = 원본 padding-left:175px",
  );
  const img = css.match(/\.olla-home \.olla-hlist \.wp-block-post-featured-image img\{[^}]*\}/);
  assert.ok(img && img[0].includes("width:155px") && img[0].includes("height:103px"), "155x103 = 3:2");
  const t = css.match(/\.olla-home \.olla-hlist \.wp-block-post-title,\n[^{]*\{[^}]*\}/);
  assert.ok(t, "제목 규칙이 있어야 한다");
  // 25px x 4 = 100px — 썸네일 높이(103) 안에 네 줄. 2:1 존 리스트(2줄 52px)와 갈리는 지점이다.
  for (const v of ["font-size:17px", "font-weight:700", "line-height:25px", "height:100px"]) {
    assert.ok(t[0].includes(v), `제목만 리스트 제목에 ${v} 가 빠졌다`);
  }
  // 393px 열에서 발췌까지 넣으면 제목도 발췌도 다 잘려 둘 다 안 읽힌다 — 원본 hdl_003_01 도 h2 하나다.
  const hidden = css.match(/\.olla-home \.olla-hlist \.wp-block-post-excerpt,[^{]*\{display:none\}/);
  assert.ok(hidden && hidden[0].includes(".olla-hlist .wp-block-post-date"), "발췌·날짜를 함께 접어야 한다");
  // 항목 사이 15px, 썸네일 왼쪽 5px 컬러 바는 2:1 존 리스트와 같은 시그니처다.
  assert.ok(css.includes(".olla-home .olla-hlist ul.wp-block-post-template{gap:15px}"));
  const bar = css.match(/\.olla-home \.olla-hlist \.wp-block-post::after\{[^}]*\}/);
  assert.ok(bar && bar[0].includes("width:5px") && bar[0].includes("background:#1d4e89"));
});

// 3분할 존은 열 폭이 393px 뿐이라 155px 자리표시자가 열의 40%를 회색으로 덮는다.
// 최신 기사 리스트에서 쓴 원리를 그대로 옮기되, 여기선 ::before 가 줄 높이(103px)를 세우고
// 있어서 통째로 지울 수 없다 — 폭만 0 으로 접어 투명 막대로 남긴다.
test("사진 없는 제목만 리스트 줄도 썸네일 칸을 제목에 되돌려준다", () => {
  // 모바일 블록에도 같은 선택자가 있다(들여쓰기 되돌리기) — 데스크톱 구간만 본다.
  const css = flattenCss().split("@media")[0];
  assert.ok(
    css.includes(".olla-home .olla-hlist .wp-block-post:not(.has-post-thumbnail){grid-template-columns:minmax(0,1fr)}"),
    "사진 없는 줄은 한 열이다",
  );
  const ph = css.match(/\.olla-home \.olla-hlist \.wp-block-post:not\(\.has-post-thumbnail\)::before\{[^}]*\}/);
  assert.ok(ph, "자리표시자를 접는 규칙이 있어야 한다");
  assert.ok(ph[0].includes("width:0") && ph[0].includes("background:none"), "회색 판이 아니라 폭 0 투명 막대");
  assert.ok(!ph[0].includes("height"), "줄 높이 103px 을 세우는 게 남겨 두는 이유다");
  // 같은 선택자가 앞쪽(2열 좌표)에도 한 번 나온다 — 나중에 오는 쪽이 실제로 이기는 규칙이다.
  const text = [
    ...css.matchAll(/\.olla-home \.olla-hlist \.wp-block-post:not\(\.has-post-thumbnail\) \.wp-block-post-title\{[^}]*\}/g),
  ].at(-1);
  assert.ok(text, "사진 없는 줄의 제목 규칙이 있어야 한다");
  assert.ok(text[0].includes("grid-column:1"), "썸네일 칸이 접히면 제목이 첫 열이다");
  // 5px 컬러 바는 남는다 — 사진 유무와 무관하게 줄 왼쪽 끝을 잡는 게 그 역할이다.
  assert.ok(text[0].includes("padding-left:25px"), "텍스트는 바(5px)를 피해 25px 에서 시작한다");
});

// ── 모바일 지면 (더구루 6장, design/theguru-spec.md 6-5·6-6) ────────────────
// 모바일은 텍스트 좌 / 썸네일 우(32.17%) 한 줄, 섹션 헤더는 18px 검정 bold + 글자 폭 2px 밑줄.
// 좁은 화면에서만 걸려야 하므로 규칙이 @media(max-width:768px) 안에 있는지도 함께 본다.
const mobileCss = () => {
  const css = flattenCss();
  const at = css.indexOf("@media(max-width:768px)");
  assert.ok(at > 0, "모바일 브레이크포인트 블록이 있어야 한다");
  return css.slice(at);
};

test("카드 그리드에는 모바일 목록 표식(olla-cards)이 붙는다", () => {
  const html = homeBlocks(CATS);
  // 3분할 존의 열별 카드 + 카드 행으로 남은 섹션(2:1 존이 된 섹션은 빠진다),
  // 각각 query 속성과 div 클래스에 한 번씩.
  const cardSections = restSections(CATS).filter((c) => c.count < 5).length;
  assert.equal((html.match(/olla-cards/g) || []).length, 2 * (trioDesks(CATS).length + cardSections));
  assert.ok(!html.includes("olla-hero-post olla-cards"), "히어로는 목록으로 접히면 안 된다");
});

test("모바일에서 카드·리스트는 [텍스트][썸네일 32.17%] 한 줄로 접힌다", () => {
  const css = mobileCss();
  const row = css.match(/\.olla-home \.olla-cards \.wp-block-post,\n[^{]*\{[^}]*\}/);
  assert.ok(row, "모바일 목록 행 규칙이 있어야 한다");
  assert.ok(row[0].includes("grid-template-columns:minmax(0,1fr) 32.17%"), "원본 lt_mcell 폭이 곧 좌표다");
  assert.ok(row[0].includes("border:0") && row[0].includes("border-bottom:1px solid #dcdfe4"), "카드 테두리 대신 구분선 하나");
  // 사진이 오른쪽이라는 게 데스크톱과의 결정적 차이다 — DOM 은 figure 가 먼저다.
  const fig = css.match(/\.olla-home \.olla-cards \.wp-block-post-featured-image,\n[^{]*\{[^}]*\}/);
  assert.ok(fig && fig[0].includes("grid-column:2"), "썸네일이 오른쪽 열이어야 m_arl_010 이다");
  const txt = css.match(/\.olla-home \.olla-cards \.wp-block-post > :not\(\.wp-block-post-featured-image\),\n[^{]*\{[^}]*\}/);
  assert.ok(txt && txt[0].includes("grid-column:1"), "텍스트는 왼쪽 열");
  // 사진 없는 글이 오른쪽 칸을 빈 채로 남기면 줄마다 제목 폭이 달라진다.
  const solo = css.match(/\.olla-home \.olla-cards \.wp-block-post:not\(\.has-post-thumbnail\),\n[^{]*\{[^}]*\}/);
  assert.ok(solo && solo[0].includes("grid-template-columns:1fr"));
  assert.ok(solo[0].includes(".olla-list .wp-block-post:not(.has-post-thumbnail)"), "리스트도 같이 줄 전체를 쓴다");
  // 데스크톱에서 컬러 바를 피해 25px 들여쓴 텍스트는, 바를 접는 좁은 화면에선 되돌려야
  // 사진 있는 줄과 왼쪽 끝이 맞는다. 리스트와 제목만 리스트가 함께 걸려야 한다.
  const indent = css.match(
    /\.olla-home \.olla-list \.wp-block-post:not\(\.has-post-thumbnail\) \.wp-block-post-title,\n[^{]*\{padding-left:0\}/,
  );
  assert.ok(indent && indent[0].includes(".olla-hlist"), "제목만 리스트도 들여쓰기를 되돌려야 한다");
});

test("모바일 목록 행에는 제목 16px 2줄과 날짜만 남는다", () => {
  const css = mobileCss();
  const t = css.match(/\.olla-home \.olla-cards \.wp-block-post-title,\n[^{]*\{[^}]*\}/);
  assert.ok(t, "모바일 제목 규칙이 있어야 한다");
  for (const v of ["font-size:16px", "line-height:20px", "height:40px", "grid-row:1"]) {
    assert.ok(t[0].includes(v), `모바일 제목에 ${v} 가 빠졌다`);
  }
  const d = css.match(/\.olla-home \.olla-cards \.wp-block-post-date,\n[^{]*\{[^}]*\}/);
  assert.ok(d && d[0].includes("font-size:13px") && d[0].includes("#8b93a3"), "원본 기자명 자리(13px mute)에 날짜를 넣는다");
  // 발췌·리스트 컬러 바는 좁은 화면에서 줄 높이만 잡아먹는다.
  const hidden = css.match(/\.olla-home \.olla-cards \.wp-block-post-excerpt,[^{]*\{display:none\}/);
  assert.ok(hidden, "발췌를 접는 규칙이 있어야 한다");
  for (const sel of [".wp-block-post-excerpt", ".olla-list .wp-block-post::after"]) {
    assert.ok(hidden[0].includes(sel), `${sel} 도 함께 접혀야 한다`);
  }
});

test("모바일 섹션 헤더는 18px ink bold + 글자 폭만큼의 2px ink 밑줄이다", () => {
  const css = mobileCss();
  const box = css.match(/\.olla-home \.olla-secthead\.olla-secthead\{[^}]*\}/);
  assert.ok(box && box[0].includes("border:0"), "지면을 가로지르는 컬러 밑줄은 모바일에서 접는다");
  const h = css.match(/\.olla-home \.olla-secthead\.olla-secthead h2\{[^}]*\}/);
  assert.ok(h, "모바일 섹션 제목 규칙이 있어야 한다");
  assert.ok(h[0].includes("font-size:18px") && h[0].includes("color:#1a2233"));
  assert.ok(h[0].includes("display:inline-block") && h[0].includes("border-bottom:2px solid #1a2233"), "밑줄은 글자 폭만큼만");
  // 더보기는 원본대로 우측 절대배치.
  const more = css.match(/\.olla-home \.olla-secthead\.olla-secthead a\{[^}]*\}/);
  assert.ok(more && more[0].includes("position:absolute") && more[0].includes("right:0"));
});

// ── 모바일 부서 열 머리 기사 (더구루 .m_hdl_003, design/theguru-spec.md 6-4·6-7) ──
// 원본 모바일은 섹션마다 [대형 헤드라인 1건][리스트 4건] 두 층이다. 머리 기사까지 리스트와
// 같은 한 줄로 접으면 부서마다 똑같이 생긴 줄 넷이 늘어서 어느 게 머리 기사인지 안 보인다.
test("모바일 부서 열 머리 기사는 한 줄로 접히지 않고 사진 아래 20px 제목으로 선다", () => {
  const css = mobileCss();
  // 한 줄 규칙(.olla-cards, (0,3,0))을 .olla-tcol 로 눌러 되돌린다.
  const row = css.match(/\.olla-home \.olla-tcol \.olla-cards \.wp-block-post\{[^}]*\}/);
  assert.ok(row, "부서 열 머리 카드를 되돌리는 규칙이 있어야 한다");
  assert.ok(row[0].includes("display:block"), "한 줄 그리드를 풀어야 사진 위·글자 아래로 쌓인다");
  assert.ok(row[0].includes("border:0"), "한 줄 목록의 아래 구분선은 머리 기사엔 없다");
  // 사진은 원본 padding-top 46.471% = 2.15:1. 모바일 히어로와 같은 수법으로 못 박는다.
  assert.ok(
    css.includes(".olla-home .olla-tcol .olla-cards .wp-block-post-featured-image a{display:block;aspect-ratio:2.15/1}"),
    "머리 기사 사진은 2.15:1",
  );
  const t = css.match(/\.olla-home \.olla-tcol \.olla-cards \.wp-block-post-title,\n[^{]*\{[^}]*\}/);
  assert.ok(t, "머리 기사 제목 규칙이 있어야 한다");
  assert.ok(t[0].includes(":not(.has-post-thumbnail) .wp-block-post-title"), "사진 없는 글의 규칙도 같이 눌러야 한다");
  for (const v of ["font-size:20px", "line-height:26px", "max-height:78px", "font-weight:700"]) {
    assert.ok(t[0].includes(v), `머리 기사 제목에 ${v} 가 빠졌다`);
  }
  // 한 줄에서 접어 뒀던 발췌문이 여기선 원본 부제(15px #999 세 줄) 자리를 맡는다.
  const ex = css.match(/\.olla-home \.olla-tcol \.olla-cards \.wp-block-post-excerpt,\n[^{]*\{[^}]*\}/);
  assert.ok(ex, "머리 기사 부제 규칙이 있어야 한다");
  assert.ok(ex[0].includes(":not(.has-post-thumbnail) .wp-block-post-excerpt"), "사진 없는 글의 숨김 규칙도 같이 눌러야 켜진다");
  for (const v of ["display:block", "font-size:15px", "line-height:18px", "max-height:54px", "color:#8b93a3"]) {
    assert.ok(ex[0].includes(v), `머리 기사 부제에 ${v} 가 빠졌다`);
  }
  assert.ok(ex[0].includes("min-height:0") && ex[0].includes("flex:none"), "카드에서 발췌를 늘리던 규칙을 함께 눌러야 세 줄에서 끊긴다");
  // 데스크톱의 30px 은 카드 한 장과 리스트를 띄우는 값이라 한 열로 쌓인 좁은 화면에선 구멍이 된다.
  assert.ok(css.includes(".olla-home .olla-tcol .olla-hlist{margin-top:5px}"), "머리 기사와 리스트 사이는 원본 skin_margin 5px");
  // 4열 카드 섹션(인사이트)은 그대로 한 줄이어야 한다 — 원본 m_arl_008 엔 머리 기사가 없다.
  assert.ok(
    !/\.olla-home \.olla-cards \.wp-block-post\{display:block/.test(css),
    ".olla-tcol 없이 .olla-cards 전체를 되돌리면 카드 행 섹션까지 풀린다",
  );
});

// ── 모바일 사이드 랭킹 (더구루 .m_arl_004, design/theguru-spec.md 5-3) ───────
// 좁은 화면에서 원본은 썸네일을 버리고 [숫자 20px][제목 16px 한 줄]만 남긴다.
test("모바일 랭킹은 썸네일을 버리고 [숫자 44px][제목] 두 열로 접힌다", () => {
  const css = mobileCss();
  const row = css.match(/\.olla-home \.olla-side\.olla-side \.wp-block-post\{[^}]*\}/);
  assert.ok(row, "모바일 랭킹 행 규칙이 있어야 한다");
  assert.ok(row[0].includes("grid-template-columns:44px minmax(0,1fr)"), "원본 padding-left:44px 가 곧 숫자 열이다");
  assert.ok(row[0].includes("border-top:1px solid #dcdfe4"), "줄 사이는 1px line-thin");
  // 90px 썸네일이 390px 화면의 4분의 1을 먹는다 — 사진 칸도 자리표시자도 통째로 접는다.
  const hidden = css.match(
    /\.olla-home \.olla-side\.olla-side \.wp-block-post-featured-image,\n[^{]*\{display:none\}/,
  );
  assert.ok(hidden && hidden[0].includes(".wp-block-post::before"), "썸네일과 자리표시자를 함께 접어야 한다");
});

test("모바일 랭킹 숫자는 20px 가는 회색, 1~3위만 accent-mute 다", () => {
  const css = mobileCss();
  const rank = css.match(/\.olla-home \.olla-side\.olla-side \.wp-block-post::after\{[^}]*\}/);
  assert.ok(rank, "모바일 순위 숫자 규칙이 있어야 한다");
  // 원본은 Rubik 300 20px 이고 italic 이 아니다 — 데스크톱의 italic 800 29px 를 되돌린다.
  for (const v of ["font-size:20px", "font-weight:300", "font-style:normal", "color:#8b93a3"]) {
    assert.ok(rank[0].includes(v), `모바일 순위 숫자에 ${v} 가 빠졌다`);
  }
  assert.ok(
    css.includes(
      ".olla-home .olla-side.olla-side ul.wp-block-post-template > li:nth-child(-n+3)::after{color:#6b85a8}",
    ),
    "모바일 1~3위는 ink 가 아니라 accent-mute",
  );
});

test("모바일 랭킹 제목은 16px 한 줄 말줄임이고 1~3위 굵기도 눌린다", () => {
  const css = mobileCss();
  const t = css.match(
    /\.olla-home \.olla-side\.olla-side ul\.wp-block-post-template > li \.wp-block-post-title\{[^}]*\}/,
  );
  assert.ok(t, "모바일 랭킹 제목 규칙이 있어야 한다");
  // 열이 둘뿐인데 데스크톱의 grid-column:3 을 그대로 두면 암시적 세 번째 칸이 생겨 줄이 어긋난다.
  assert.ok(t[0].includes("grid-column:2"), "제목은 두 번째 열");
  for (const v of ["font-size:16px", "font-weight:400", "white-space:nowrap", "text-overflow:ellipsis"]) {
    assert.ok(t[0].includes(v), `모바일 랭킹 제목에 ${v} 가 빠졌다`);
  }
  // 데스크톱 1~3위 bold 규칙(0,4,1)보다 무거워야 굵기가 실제로 눌린다.
  assert.ok(
    css.indexOf(".olla-home .olla-side.olla-side ul.wp-block-post-template > li .wp-block-post-title") >
      css.indexOf(".olla-home .olla-side.olla-side .wp-block-post::after"),
  );
});

// ── 헤더·푸터 (더구루 #header/#footer, design/theguru-spec.md 3-2·8-1) ───────
// 원본은 화면 전체를 덮는 50px 반투명 네이비 바를 상단에 고정하고, 푸터도 같은 색으로 화면을 덮는다.
// 1240 안쪽에 갇힌 라운드 박스 내비바 + 흰 푸터는 바로 아래 검정 히어로와 폭이 어긋난다.
test("상단 내비바는 화면 전체를 덮는 50px 네이비 바다", () => {
  const css = flattenCss();
  const bar = css.match(/(?<![-\w.])\.olla-hero\.olla-hero\{[^}]*\}/);
  assert.ok(bar, "내비바 규칙이 있어야 한다");
  // fixed 가 아니라 sticky 다 — 흐름에서 빠지면 페이지마다 그 50px 을 따로 비워 줘야 한다.
  for (const v of ["position:sticky", "width:100%", "height:50px", "background:rgba(20,33,61,.94)"]) {
    assert.ok(bar[0].includes(v), `내비바에 ${v} 가 빠졌다`);
  }
  assert.ok(bar[0].includes("border-radius:0"), "더구루 헤더에 라운드는 없다");
  // 스코프가 .olla-home 이면 홈 밖(카테고리 목록·기사)에서 내비바가 민짜가 된다.
  assert.ok(!css.includes(".olla-home .olla-hero.olla-hero"), "마스트헤드는 홈 전용이 아니다");
  const home = css.match(/\.olla-home\.olla-home\s*\{[^}]*\}/);
  assert.ok(home[0].includes("padding-top:0"), "흐름에 있는 바라 자리를 따로 비울 필요가 없다");
  assert.ok(home[0].includes("padding-bottom:0"), "푸터가 화면을 덮으므로 아래 흰 띠가 남으면 안 된다");
});

test("로고는 사선 판이 아니라 바 위에 직접 선 흰 워드마크다", () => {
  const css = flattenCss();
  const logo = css.match(/(?<![-\w.])\.olla-hero h1\{[^}]*\}/);
  assert.ok(logo, "로고 규칙이 있어야 한다");
  // 19도 사선 판(skewX+회색 배경)은 색을 바꿔도 더구루 헤더로 바로 읽힌다 —
  // 리브랜딩은 재도색이 아니라 형태 제거여야 한다(검수 지적으로 확정된 기준).
  assert.ok(!logo[0].includes("skew") && !logo[0].includes("background"), "판·기울임이 남으면 재도색일 뿐이다");
  const label = css.match(/(?<![-\w.])\.olla-hero h1 b\{[^}]*\}/);
  // 20px 800 흰 글자 — 네이비 바 위라 흰색, 웹폰트 없이 웨이트로 무게를 잡는다.
  assert.ok(label && label[0].includes("color:#fff") && label[0].includes("font-weight:800"), "워드마크는 흰 800 이다");
  assert.ok(!label[0].includes("skew"), "글자 되돌리기(역기울임)도 판과 함께 사라져야 한다");
  // b 는 사선 판 시절의 스타일 훅 — 마크업은 흔들지 않고 그대로 쓴다.
  const part = siteHeaderPart(CATS);
  assert.ok(part.includes("<b>DETAIL</b>"), "워드마크 글자는 b 가 들고 있다");
  assert.ok(part.includes('<span class="sub"><b>Daily Pick</b></span>'));
  // 마스트헤드가 모든 페이지에 서니 로고가 유일한 귀가 동선이다.
  assert.ok(part.includes('<h1><a href="/">'), "로고를 누르면 홈으로 가야 한다");
  // 부제는 회색 판이 아니라 세로줄로 구분한 킥커 라벨이다 — 판 배경이 남으면 안 된다.
  const sub = css.match(/(?<![-\w.])\.olla-hero \.sub\{[^}]*\}/);
  assert.ok(sub && sub[0].includes("border-left:1px solid rgba(255,255,255,.2)"), "부제 구분은 1px 세로줄");
  assert.ok(!sub[0].includes("skew") && !sub[0].includes("background"), "부제 판도 형태째 사라져야 한다");
});

test("GNB 는 16px 500 흰 글씨, 항목 사이는 1px 세로줄이다", () => {
  const css = flattenCss();
  const gnb = css.match(/\.olla-hero a\.olla-pill\{[^}]*\}/);
  assert.ok(gnb, "GNB 규칙이 있어야 한다");
  for (const v of ["font-size:16px", "font-weight:500", "color:#fff", "line-height:50px", "letter-spacing:-.02em"]) {
    assert.ok(gnb[0].includes(v), `GNB 에 ${v} 가 빠졌다`);
  }
  const sep = css.match(/\.olla-hero a\.olla-pill \+ a\.olla-pill::before\{[^}]*\}/);
  assert.ok(sep, "구분자 규칙이 있어야 한다");
  // 3px 원형 점은 더구루 #gnb li a:after 시그니처 — 1px×12px 반투명 세로줄로 형태째 교체.
  assert.ok(sep[0].includes("width:1px") && sep[0].includes("height:12px"), "구분자는 가는 세로줄이다");
  assert.ok(!sep[0].includes("border-radius"), "원형 점이 남으면 더구루 헤더 그대로다");
  // 활성 탭: --accent(#1d4e89)는 네이비 바(#14213d) 위에서 명도차가 없어 글자색만으로는 안 보인다 —
  // 흰 700 + 밑면 2px(inset shadow, border 는 overflow:hidden 바에서 잘림) 이중 신호.
  const cur = css.match(/\.olla-hero a\.olla-pill\.is-current\{[^}]*\}/);
  assert.ok(cur && cur[0].includes("color:#fff") && cur[0].includes("inset 0 -2px 0"), "활성 탭은 흰 글자 + 2px 밑줄");
});

test("푸터는 화면 전체를 네이비로 덮고 안쪽을 가운데 정렬한다", () => {
  const css = flattenCss();
  const foot = css.match(/(?<![-\w.])\.olla-foot\.olla-foot\{[^}]*\}/);
  assert.ok(foot, "푸터 규칙이 있어야 한다");
  // 홈 본문 밖(footer 템플릿 파트)이라 제 폭이 이미 화면 전체다 — 정렬선만 padding 으로 잡는다.
  assert.ok(foot[0].includes("padding:40px max(16px,calc((100vw - 1240px) / 2)) 50px"));
  assert.ok(foot[0].includes("background:#14213d") && foot[0].includes("text-align:center"));
  assert.ok(!foot[0].includes("border-top"), "흰 바탕에 선 하나로 끝내던 블로그 푸터를 걷어냈다");
  assert.ok(!css.includes(".olla-home .olla-foot"), "푸터도 홈 전용이 아니다");
});

// 마스트헤드·푸터가 홈 본문에 있으면 카테고리 목록·기사 페이지에는 아예 없다 — 실제로 그 두 지면이
// 테마 기본 헤더(사이트 제목 + 소개/블로그/연락)를 쓰고 있어 같은 사이트가 세 얼굴이었다.
// 템플릿 파트로 옮겨 한 벌이 모든 페이지에 깔리게 한다.
test("마스트헤드·푸터는 홈 본문이 아니라 템플릿 파트로 나간다", () => {
  const html = homeBlocks(CATS);
  assert.ok(!html.includes("olla-hero\"") && !html.includes("olla-foot"), "홈 본문에 남아 있으면 다른 페이지엔 안 뜬다");
  assert.ok(siteHeaderPart(CATS).includes('<div class="olla-hero">'));
  assert.ok(siteFooterPart(CATS).includes('<div class="olla-foot">'));
  // 테마 기본 헤더·푸터를 숨기던 규칙은 이제 필요 없다 — 그 자리를 우리 것이 차지했다.
  const css = flattenCss();
  assert.ok(!css.includes("header.wp-block-template-part{display:none}"));
  assert.ok(!css.includes("footer.wp-block-template-part{display:none}"));
  // 저작권은 푸터가 들고 있어야 한다. 연도는 호출 시점에 넣을 수 있게 열어 둔다.
  assert.ok(siteFooterPart(CATS, { year: 2030 }).includes("© 2030 detail.press"));
  assert.ok(siteFooterPart([], { year: 2030 }).includes("© 2030 detail.press"), "카테고리 조회가 실패해도 저작권은 남는다");
  // 한 줄 소개는 상수 하나에서만 나와야 한다 — 쇼핑 시절 문구가 지면에 남아 있던 게 이 때문이었다.
  assert.ok(siteFooterPart(CATS).includes(`detail.press — ${TAGLINE}`), "푸터 소개도 같은 출처를 쓴다");
  assert.ok(!siteFooterPart(CATS).includes("사기 전에"), "쇼핑 사이트 시절 문구가 남으면 안 된다");
  // 미리보기도 같은 DOM 이어야 "미리보기≠실제" 함정이 안 생긴다 — 둘 다 .olla-home 바깥이다.
  const prev = previewHtml({ posts: [], cats: CATS });
  assert.ok(prev.indexOf('<div class="olla-hero">') < prev.indexOf('class="wp-block-group olla-home"'));
  assert.ok(prev.indexOf('<div class="olla-foot">') > prev.indexOf('class="wp-block-group olla-home"'));
});

// WordPress.com 은 wp:html 안의 nav 태그를 지우고 자식만 남긴다. 그러면 래퍼 클래스에 걸린
// 규칙이 통째로 죽는다 — 실측: 배포된 홈(csrev=34)에 nav 0건, a 만 덩그러니 남아 있었다.
test("메뉴 래퍼는 nav 가 아니라 div 다 (WordPress 가 nav 를 지운다)", () => {
  const head = siteHeaderPart(CATS);
  const foot = siteFooterPart(CATS);
  assert.ok(!/<nav[\s>]/.test(head + foot), "nav 를 쓰면 래퍼가 사라져 스타일이 통째로 죽는다");
  assert.ok(head.includes('<div class="olla-pills">'), "상단 내비바 메뉴");
  assert.ok(foot.includes('<div class="foot-nav">'), "푸터 메뉴");
  assert.ok(!/<nav[\s>]/.test(previewHtml({ posts: [], cats: CATS })));
});

test("푸터 메뉴는 카테고리로 채우고 항목 사이에 1px 흰 세로줄을 둔다", () => {
  const nav = siteFooterPart(CATS).match(/<div class="foot-nav">.*?<\/div>/);
  assert.ok(nav, "푸터 메뉴가 있어야 한다");
  assert.ok(nav[0].includes("조선·해양") && nav[0].includes("쇼핑"), "상단 내비바와 같은 카테고리를 쓴다");
  assert.ok(!nav[0].includes("Uncategorized"), "유령 텀은 푸터에도 못 온다");
  // 카테고리 조회가 실패해도 푸터 자체는 남아야 한다.
  assert.ok(siteFooterPart([]).includes("olla-foot") && !siteFooterPart([]).includes("foot-nav"));
  const css = flattenCss();
  const bar = css.match(/\.olla-foot \.foot-nav a \+ a::before\{[^}]*\}/);
  assert.ok(bar && bar[0].includes("width:1px") && bar[0].includes("height:13px"), "첫 항목 앞에는 줄이 없다");
});

test("모바일에서는 상단 고정을 푼다", () => {
  const css = mobileCss();
  const bar = css.match(/(?<![-\w.])\.olla-hero\.olla-hero\{[^}]*\}/);
  assert.ok(bar, "모바일 내비바 규칙이 있어야 한다");
  assert.ok(bar[0].includes("position:static"), "390px 화면에서 붙박이 바는 첫 화면 기사 한 건을 먹는다");
  assert.ok(bar[0].includes("flex-wrap:wrap"), "카테고리가 두 줄로 접혀야 한다");
  // 줄바꿈된 줄 첫머리에 점만 남으면 지저분하다.
  assert.ok(css.includes(".olla-hero a.olla-pill + a.olla-pill::before{display:none}"));
});

// ── 모바일 대형 헤드라인 (더구루 .m_hdl_003, design/theguru-spec.md 6-7) ─────
// 원본 모바일 히어로는 사진과 글자를 두 층으로 나눈다 — 2.15:1 사진 아래에 제목 20px 3줄,
// 부제 15px #999 3줄, 날짜 13px. 사진 위에 흰 글자를 얹지 않는다.
test("모바일 히어로는 사진 위 흰 제목이 아니라 사진 아래 검정 제목이다", () => {
  const css = mobileCss();
  const t = css.match(/\.olla-home \.olla-hero-post \.wp-block-post-title\{[^}]*\}/);
  assert.ok(t, "모바일 히어로 제목 규칙이 있어야 한다");
  assert.ok(t[0].includes("position:static"), "절대배치를 풀어야 사진 아래로 내려온다");
  for (const v of ["font-size:20px", "line-height:26px", "max-height:78px", "color:#1a2233"]) {
    assert.ok(t[0].includes(v), `모바일 히어로 제목에 ${v} 가 빠졌다`);
  }
  assert.ok(t[0].includes("text-shadow:none"), "사진 위가 아니면 그림자는 글자만 흐린다");
  // 글자가 사진 위에 없으니 사진을 덮던 그라디언트도 함께 걷는다.
  assert.ok(
    css.includes(".olla-home .olla-hero-post .wp-block-post::after,.olla-herocard::after{display:none}"),
    "사진 아랫단 그림자는 글자가 사진 위에 있을 때만 필요하다",
  );
  // 검정 판 위에 검정 글씨를 얹으면 제목이 통째로 사라진다.
  const wrap = css.match(/\.olla-home \.olla-hero-post\.olla-hero-post\{[^}]*\}/);
  assert.ok(wrap && wrap[0].includes("background:none"), "어두운 판은 사진 뒤(figure)에만 남는다");
});

test("모바일 히어로 사진은 2.15:1 이고 부제·날짜가 그 아래 붙는다", () => {
  const css = mobileCss();
  // 코어가 img 에 aspect-ratio:5/3 을 인라인으로 박아 CSS 로는 못 이긴다 —
  // 부모 a 를 높이가 정해진 블록으로 만들고 img 에 height:100% 를 줘 폭·높이를 둘 다 확정한다.
  assert.ok(
    css.includes(".olla-home .olla-hero-post .wp-block-post-featured-image a{display:block;aspect-ratio:2.15/1}"),
    "원본 padding-top 46.471% = 2.15:1",
  );
  const img = css.match(/\.olla-home \.olla-hero-post \.wp-block-post-featured-image img\{[^}]*\}/);
  assert.ok(img && img[0].includes("height:100%"), "높이를 못 박아야 인라인 aspect-ratio 가 무시된다");
  const fig = css.match(/\.olla-home \.olla-hero-post \.wp-block-post-featured-image\{[^}]*\}/);
  assert.ok(fig && fig[0].includes("background:#0b1420"), "사진 판은 ink-deep(순검정이 아닌 짙은 남색)이다");
  // 데스크톱에서 감춰 둔 발췌문이 여기선 원본 부제(15px mute 3줄) 자리를 맡는다.
  const ex = css.match(/\.olla-home \.olla-hero-post \.wp-block-post-excerpt,\n[^{]*\{[^}]*\}/);
  assert.ok(ex, "모바일 히어로 부제 규칙이 있어야 한다");
  assert.ok(ex[0].includes(":not(.has-post-thumbnail) .wp-block-post-excerpt"), "사진 없는 글의 숨김 규칙도 같이 눌러야 켜진다");
  for (const v of ["display:block", "font-size:15px", "line-height:18px", "max-height:54px", "color:#8b93a3"]) {
    assert.ok(ex[0].includes(v), `모바일 히어로 부제에 ${v} 가 빠졌다`);
  }
  const d = css.match(/\.olla-home \.olla-hero-post \.wp-block-post-date\{[^}]*\}/);
  assert.ok(d && d[0].includes("position:static") && d[0].includes("font-size:13px") && d[0].includes("#8b93a3"));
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

// ── 주석 속 부등호 함정 ────────────────────────────────────────────────────
// WordPress.com 은 추가 CSS 를 저장할 때 HTML 태그를 훑어 지운다. 주석에 여는 부등호가 하나라도
// 있으면 그걸 태그 시작으로 보고 다음 닫는 부등호(대개 자식 결합자 `>` 다)까지 통째로 지운다.
// 실측: 주석에 "210px (부등호) 218px" 을 쓴 것 하나 때문에 히어로 마스크·제목·날짜 규칙 60줄이
// 배포본(csrev=28)에서 사라졌다. 로컬 CSS 는 멀쩡해서 curl 로 배포본을 까 보기 전엔 안 보인다.
test("CSS 주석에 여는 부등호가 없다 (WordPress 가 태그로 보고 뒤를 통째로 지운다)", () => {
  const bad = [];
  OLLAMA_CSS.split("\n").forEach((line, i) => {
    if (/^\s*(\/\*|\*)/.test(line) && line.includes("<")) bad.push(`${i + 1}행: ${line.trim()}`);
  });
  assert.deepEqual(bad, [], `주석 속 여는 부등호는 뒤따르는 규칙을 삼킨다:\n${bad.join("\n")}`);
});

test("홈 폭 규칙이 살아 있다 (주석에 먹히면 사이트가 화면에 안 맞는다)", () => {
  const css = flattenCss();
  const rule = css.match(/\.olla-home\.olla-home\s*\{[^}]*\}/);
  assert.ok(rule, ".olla-home.olla-home 폭 규칙이 있어야 한다");
  assert.ok(rule[0].includes("padding-left"), "좌우 padding 으로 1240px 가운데 정렬을 만든다");
});

// ── 카테고리 목록 (아카이브) ────────────────────────────────────────────────
// 여기까지 이 지면은 테마 기본값이었다 — 세리프 40px "Category: 조선·해양" + 3:4 라운드 사진.
// 홈에서 한 클릭 건너온 지면이 다른 매체처럼 보이던 가장 큰 원인이다.
test("카테고리 목록은 홈과 같은 격자·카드를 쓴다", () => {
  const tpl = archiveTemplate(CATS);
  // .olla-home 을 그대로 붙이는 게 핵심 — 카드·격자·타이포 규칙이 전부 그 클래스에 걸려 있다.
  assert.ok(tpl.includes('"className":"olla-home olla-archive"'), "홈 카드 CSS 를 물려받아야 한다");
  assert.ok(tpl.includes('"showPrefix":false'), "한국어 지면에 'Category:' 영문 접두사가 박히면 안 된다");
  // 어느 카테고리를 볼지는 주소가 이미 정했다 — 여기서 다시 묶으면 목록이 엉뚱해지고 페이지 넘김도 깨진다.
  assert.ok(tpl.includes('"inherit":true') && !tpl.includes("taxQuery"), "질의는 주소에서 물려받는다");
  assert.ok(tpl.includes("wp:query-pagination-numbers"), "목록엔 페이지 넘김이 있어야 한다");
  assert.ok(tpl.includes('"aspectRatio":"3/2"'), "사진 비율도 홈 카드와 같다");
  // 마스트헤드·푸터를 안 부르면 이 지면만 머리와 발이 없다.
  assert.ok(tpl.includes('"slug":"header"') && tpl.includes('"slug":"footer"'));
});

test("기사 바이라인 날짜는 Y-m-d 다", () => {
  // 테마 기본은 "M j, Y" 라 한국어 기사 밑에 "Jul 23, 2026" 이 박힌다. 홈 카드는 이미 Y-m-d 다.
  assert.ok(postMetaPart().includes('"format":"Y-m-d"'));
  assert.ok(!postMetaPart().includes("M j, Y"));
});

// ── 기사 페이지 꼬리 ────────────────────────────────────────────────────────
// 실측(2026-07-24): 기사 끝이 [구분선][댓글][Previous:/Next:] 였고, 이전/다음이 파란 밑줄
// 텍스트뿐이라 기사 끝에 사진이 한 장도 없었다. 영문 라벨이 한국어 지면에 그대로 박혔다.
// 여기 "다른 기사" 카드 4장을 뒀다가 걷어냈다 — 코어 블록에 "지금 글의 카테고리"를 넘길 방법이
// 없어 전체 최신 4건이 나왔고, 우리 글은 아홉 중 여덟이 쇼핑이라 조선 기사 끝에 쿠팡 리뷰가 붙었다.
test("기사 끝에 부서를 못 지키는 추천을 붙이지 않는다", () => {
  const tpl = singleTemplate();
  assert.ok(!tpl.includes("wp:latest-posts"), "부서를 못 가리는 최신 글 목록을 기사 끝에 두면 안 된다");
  assert.ok(!tpl.includes("wp:query"), "single 에서는 질의 블록도 지금 글의 부서를 못 받는다");
});

test("이전·다음 기사 라벨은 한국어다", () => {
  const tpl = singleTemplate();
  assert.ok(tpl.includes('"label":"이전 기사"') && tpl.includes('"label":"다음 기사"'));
  assert.ok(!/"label":"(Previous|Next)/.test(tpl), "영문 라벨이 남으면 안 된다");
  assert.ok(tpl.includes('"className":"olla-postnav"'), "테마 기본 파란 밑줄을 우리 CSS 로 덮는다");
});

test("기사 꼬리 순서는 [이전·다음][댓글] 이다", () => {
  const tpl = singleTemplate();
  const nav = tpl.indexOf("olla-postnav");
  const comments = tpl.indexOf("olla-comments");
  assert.ok(nav > 0 && comments > nav, "댓글은 맨 뒤다 — 다음 기사로 넘기는 길이 먼저다");
  // 머리·본문은 테마 기본 그대로 둔다 — 여기서 빠지면 기사 페이지가 통째로 빈다.
  assert.ok(tpl.includes("wp:post-content"), "본문 블록이 빠지면 기사가 안 나온다");
  assert.ok(tpl.includes('"slug":"post-meta"'), "바이라인 파트를 불러야 날짜·카테고리가 나온다");
  assert.ok(tpl.includes('"slug":"header"') && tpl.includes('"slug":"footer"'));
});

test("이전·다음은 같은 부서 안에서만 잇는다", () => {
  const tpl = singleTemplate();
  // 없으면 전체 글에서 시간순으로 이어져, 조선 기사 다음 기사가 쿠팡 리뷰가 된다(실측 2026-07-24).
  const links = tpl.match(/wp:post-navigation-link \{[^}]*\}/g) || [];
  assert.equal(links.length, 2, "이전·다음 두 개여야 한다");
  for (const l of links) assert.ok(l.includes('"taxonomy":"category"'), `부서 제한이 빠졌다: ${l}`);
});

test("기사 꼬리 CSS 는 지면 규칙을 따른다", () => {
  const css = flattenCss().replace(/\/\*[\s\S]*?\*\//g, "");
  const tail = css.slice(css.indexOf(".olla-postnav"), css.indexOf(".olla-comments"));
  assert.ok(tail.length > 100, "꼬리 CSS 가 있어야 한다");
  assert.ok(!tail.includes("line-clamp"), "SafeCSS 가 지운다 — 줄높이 × 줄 수로 자른다");
  // 화살표는 글자 그대로 — 유니코드 이스케이프는 SafeCSS 가 역슬래시를 한 번 더 escape 한다.
  assert.ok(!/content:"[^"]*\\\\2/.test(tail), "이스케이프 화살표가 남으면 화면에 글자로 찍힌다");
  assert.ok(tail.includes("grid-template-columns:1fr 1fr"), "이전·다음은 좌우 두 칸이다");
});

// 구글이 detail.press 를 찾을 때 홈 대신 소개 페이지를 물어 왔다(실측 2026-07-24).
// 홈은 카드 지면뿐이라 "여기가 뭐 하는 곳인지" 말하는 문장이 한 줄도 없었던 게 원인이다.
test("푸터에 매체 설명과 소개·연락으로 가는 길이 있다", () => {
  const f = siteFooterPart(CATS);
  assert.ok(/취재합니다/.test(f), "매체가 무엇을 하는 곳인지 한 문단은 있어야 한다");
  const meta = f.match(/<div class="foot-meta">.*?<\/div>/);
  assert.ok(meta, "소개·전체 기사·연락 줄이 있어야 한다");
  assert.ok(meta[0].includes("소개") && meta[0].includes("연락"));
  // 이 줄은 부서 메뉴가 아니다 — 카테고리가 없어도 남아야 하고, foot-nav 로 세지면 안 된다.
  assert.ok(siteFooterPart([]).includes("foot-meta"), "카테고리가 없어도 안내 줄은 남는다");
  assert.ok(!meta[0].includes("foot-nav"), "부서 메뉴와 클래스를 섞지 않는다");
});
