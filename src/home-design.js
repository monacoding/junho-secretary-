// Ollama 스타일 홈 디자인 시스템 — 한 곳에서 관리.
//   · OLLAMA_CSS : 디자인 토큰 + 컴포넌트 CSS (WordPress 본문 주입 + 미리보기 공용)
//   · homeBlocks(cats) : WordPress 블록 마크업으로 된 뉴스룸 홈 (wp-fix.js 가 사용)
//   · previewHtml(...) : 동일 CSS 로 렌더링한 정적 미리보기 (자격증명 없이 결과 확인용)
//
// 철학(DESIGN ollama): 종이처럼 흰 캔버스, 단일 읽기 칼럼(720px), 36px 라운드 헤딩,
// 검은 알약(pill) CTA, 소프트그레이 스니펫 알약, 1px 헤어라인 카드(12px),
// 그라데이션·그림자 없음, 섹션 사이 88px 공기. 시스템이 곧 문서다.

// ── 디자인 토큰 + 컴포넌트 CSS ─────────────────────────────────────────────
// WP 다른 페이지에 영향 없도록 전부 `.olla-home` 아래로 스코프.
// WordPress 블록 클래스(.wp-block-post*)와 미리보기 시맨틱 클래스를 함께 타겟 → 한 벌로 양쪽 커버.
export const OLLAMA_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Nunito:wght@500;600;700&family=Inter:wght@400;500&family=JetBrains+Mono&display=swap');

.olla-home{
  --ink:#000;--ink-deep:#090909;--charcoal:#525252;--body:#737373;--mute:#a3a3a3;
  --canvas:#ffffff;--soft:#fafafa;--dark:#171717;--hairline:#e5e5e5;--hairline-strong:#d4d4d4;
  font-family:-apple-system,system-ui,"Inter",Segoe UI,Roboto,sans-serif;
  color:var(--body);background:var(--canvas);
  max-width:720px;margin:0 auto;padding:0 24px 88px;
  -webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;
}
.olla-home :where(h1,h2,h3,h4){
  font-family:"SF Pro Rounded","Nunito",system-ui,-apple-system,sans-serif;
  color:var(--ink);letter-spacing:0;margin:0;
}
.olla-home a{color:var(--ink)}
.olla-home p{margin:0}

/* ── 히어로 ────────────────────────────────────────── */
.olla-hero{text-align:center;padding-top:72px}
.olla-hero .mascot{display:block;margin:0 auto;color:var(--ink)}
.olla-hero h1{font-size:36px;font-weight:600;line-height:1.11;margin-top:24px}
.olla-hero .sub{font-size:16px;color:var(--body);line-height:1.5;margin-top:12px}
.olla-snippet{
  display:inline-flex;align-items:center;gap:10px;margin-top:28px;
  background:var(--soft);border-radius:9999px;padding:12px 22px;
  font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,monospace;
  font-size:15px;color:var(--ink);
}
.olla-snippet .muted{color:var(--mute)}
.olla-cta-row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:20px}
.olla-home a.olla-cta{
  display:inline-flex;align-items:center;gap:6px;
  background:var(--ink);color:#fff;border-radius:9999px;padding:9px 22px;height:36px;
  font-size:14px;font-weight:600;text-decoration:none;box-sizing:border-box;
}
.olla-home a.olla-cta:hover{background:var(--ink-deep)}
.olla-home a.olla-cta.ghost{background:var(--canvas);color:var(--ink);border:1px solid var(--hairline-strong)}
.olla-pills{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:22px}
.olla-pill{
  background:var(--soft);border-radius:9999px;padding:8px 16px;height:36px;
  display:inline-flex;align-items:center;font-size:14px;color:var(--ink);text-decoration:none;box-sizing:border-box;
}

/* ── 섹션 ──────────────────────────────────────────── */
.olla-section{margin-top:88px}
.olla-secthead{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:20px}
.olla-secthead h2{font-size:24px;font-weight:600}
.olla-secthead a{font-size:14px;color:var(--body);text-decoration:none}
.olla-secthead a:hover{color:var(--ink)}

/* ── 글 그리드 (WP query + 미리보기 공용) ─────────────── */
.olla-home .wp-block-post-template,.olla-grid{
  display:grid;grid-template-columns:repeat(3,1fr);gap:24px;
  list-style:none;margin:0;padding:0;
}
.olla-home .wp-block-post,.olla-card{
  border:1px solid var(--hairline);border-radius:12px;padding:16px;background:var(--canvas);
  display:flex;flex-direction:column;gap:10px;margin:0;
}
.olla-home .wp-block-post-featured-image img,.olla-card .thumb{
  width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:8px;display:block;background:var(--soft);
}
.olla-home .wp-block-post-terms,.olla-card .terms{
  font-size:12px;font-weight:500;text-transform:uppercase;letter-spacing:1px;color:var(--mute);
}
.olla-home .wp-block-post-title,.olla-card h3{font-size:18px;font-weight:600;line-height:1.4}
.olla-home .wp-block-post-title a,.olla-card h3 a{color:var(--ink);text-decoration:none}
.olla-home .wp-block-post-title a:hover,.olla-card h3 a:hover{text-decoration:underline}
.olla-home .wp-block-post-excerpt,.olla-card .excerpt{font-size:14px;color:var(--body);line-height:1.5;margin:0}
.olla-home .wp-block-post-excerpt__more-text{display:none}
.olla-home .wp-block-post-date,.olla-card .date{font-size:12px;color:var(--mute)}

/* ── 히어로 글(최신 1개, 카드 없이 평면 + 큰 이미지) ───── */
.olla-home .olla-hero-post .wp-block-post-template{grid-template-columns:1fr}
.olla-home .olla-hero-post .wp-block-post,.olla-herocard{border:none;padding:0;gap:14px}
.olla-home .olla-hero-post .wp-block-post-featured-image img,.olla-herocard .thumb{aspect-ratio:16/9;border-radius:12px}
.olla-home .olla-hero-post .wp-block-post-title,.olla-herocard h3{font-size:30px;line-height:1.2}

/* ── 반응형 ────────────────────────────────────────── */
@media(max-width:768px){
  .olla-home .wp-block-post-template,.olla-grid{grid-template-columns:1fr}
  .olla-hero{padding-top:48px}
  .olla-hero h1{font-size:28px}
  .olla-section{margin-top:56px}
  .olla-snippet{font-size:13px;padding:10px 16px}
}
`.trim();

// 손그림 라마 대신, detail.press 의 단 하나뿐인 장식: 스트로크-온리 "디테일(돋보기+점)" 마크.
const MASCOT_SVG = `
<svg class="mascot" width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <circle cx="27" cy="27" r="17" stroke="currentColor" stroke-width="2.5"/>
  <line x1="39" y1="39" x2="52" y2="52" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
  <circle cx="27" cy="27" r="4.5" fill="currentColor"/>
</svg>`.trim();

// ── WordPress 블록 빌더 ───────────────────────────────────────────────────

// 글 카드 그리드(Query Loop). big=true → 히어로(1개 크게, 카드 없이).
function grid({ perPage = 6, columns = 3, categoryId = null, offset = 0, big = false, className = "" } = {}) {
  const query = {
    perPage, pages: 0, offset, postType: "post",
    order: "desc", orderBy: "date", inherit: false,
    ...(categoryId ? { taxQuery: { category: [categoryId] } } : {}),
  };
  const layout = { type: "grid", columnCount: columns };
  const attrs = { query, displayLayout: { type: "flex", columns }, ...(className ? { className } : {}) };
  const inner = [
    `<!-- wp:post-featured-image {"isLink":true,"aspectRatio":"${big ? "16/9" : "4/3"}"} /-->`,
    '<!-- wp:post-terms {"term":"category"} /-->',
    `<!-- wp:post-title {"isLink":true,"level":${big ? 2 : 3}} /-->`,
    ...(big ? ['<!-- wp:post-excerpt {"excerptLength":40} /-->'] : []),
    "<!-- wp:post-date /-->",
  ];
  return [
    `<!-- wp:query ${JSON.stringify(attrs)} -->`,
    `<div class="wp-block-query${className ? " " + className : ""}">`,
    "<!-- wp:post-template -->",
    ...inner,
    "<!-- /wp:post-template -->",
    "</div>",
    "<!-- /wp:query -->",
  ].join("\n");
}

// 섹션: 제목(+더보기) 헤더 + 그리드, 위에 88px 공기.
function section(headingText, gridHtml, moreLink) {
  const head = [
    '<!-- wp:html -->',
    `<div class="olla-secthead"><h2>${headingText}</h2>${moreLink ? `<a href="${moreLink}">더보기 →</a>` : ""}</div>`,
    '<!-- /wp:html -->',
  ].join("\n");
  return [
    '<!-- wp:group {"className":"olla-section","layout":{"type":"constrained"}} -->',
    '<div class="wp-block-group olla-section">',
    head,
    gridHtml,
    "</div>",
    "<!-- /wp:group -->",
  ].join("\n");
}

// 히어로 인트로(정적): 마스코트 + 36px 헤딩 + 서브카피 + 스니펫 알약 + CTA + 카테고리 알약.
function heroIntro(cats = []) {
  const pills = ["에세이", "리뷰", "노트", "쇼핑추천"]
    .map((name) => {
      const c = cats.find((x) => x.name === name);
      const label = name === "쇼핑추천" ? "쇼핑" : name;
      return c ? `<a class="olla-pill" href="${c.link}">${label}</a>` : `<span class="olla-pill">${label}</span>`;
    })
    .join("");
  return [
    "<!-- wp:html -->",
    '<div class="olla-hero">',
    MASCOT_SVG,
    "<h1>작은 디테일에서<br>발견하는 이야기들</h1>",
    '<p class="sub">에세이 · 리뷰 · 쇼핑 — 오래 들여다볼 가치가 있는 것들</p>',
    '<div class="olla-snippet"><span class="muted">$</span> open detail.press</div>',
    '<div class="olla-cta-row"><a class="olla-cta" href="#latest">최신 글 보기 ↓</a></div>',
    `<div class="olla-pills">${pills}</div>`,
    "</div>",
    "<!-- /wp:html -->",
  ].join("\n");
}

// 뉴스룸 홈: 스타일 주입 → 히어로 인트로 → 히어로 글 → 최신 → 카테고리 섹션.
// 전체를 .olla-home 그룹으로 감싸 CSS 스코프 적용.
export function homeBlocks(cats = []) {
  const body = [];
  body.push(`<!-- wp:html -->\n<style>\n${OLLAMA_CSS}\n</style>\n<!-- /wp:html -->`);
  body.push(heroIntro(cats));
  body.push(grid({ perPage: 1, columns: 1, big: true, className: "olla-hero-post olla-section" }));
  body.push(section('<span id="latest">최신 글</span>', grid({ perPage: 6, columns: 3, offset: 1 })));
  for (const name of ["에세이", "리뷰", "쇼핑추천"]) {
    const c = cats.find((x) => x.name === name);
    if (!c) continue;
    const label = name === "쇼핑추천" ? "쇼핑" : name;
    body.push(section(label, grid({ perPage: 3, columns: 3, categoryId: c.id }), c.link));
  }
  return [
    '<!-- wp:group {"className":"olla-home","layout":{"type":"constrained"}} -->',
    '<div class="wp-block-group olla-home">',
    body.join("\n\n"),
    "</div>",
    "<!-- /wp:group -->",
  ].join("\n");
}

// ── 정적 미리보기 (자격증명 없이 결과 확인) ────────────────────────────────
function card({ title, category, date, excerpt = "", hero = false }) {
  const cls = hero ? "olla-herocard" : "olla-card";
  return [
    `<article class="${cls}">`,
    `<div class="thumb"></div>`,
    `<div class="terms">${category}</div>`,
    `<h3><a href="#">${title}</a></h3>`,
    hero && excerpt ? `<p class="excerpt">${excerpt}</p>` : "",
    `<div class="date">${date}</div>`,
    "</article>",
  ].filter(Boolean).join("\n");
}

export function previewHtml({ posts = [], cats = [] } = {}) {
  const hero = posts[0];
  const latest = posts.slice(1, 7);
  const pills = ["에세이", "리뷰", "노트", "쇼핑"]
    .map((l) => `<span class="olla-pill">${l}</span>`).join("");
  const grid3 = (items) => `<div class="olla-grid">${items.map((p) => card(p)).join("")}</div>`;
  const sec = (title, items, more = true) =>
    `<div class="olla-section"><div class="olla-secthead"><h2>${title}</h2>${more ? '<a href="#">더보기 →</a>' : ""}</div>${grid3(items)}</div>`;
  const byCat = (name) => posts.filter((p) => p.category === name).slice(0, 3);
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>detail.press — 미리보기 (Ollama 스타일)</title>
<style>
${OLLAMA_CSS}
body{margin:0;background:#fff}
/* 미리보기 전용: 실제로는 대표이미지가 들어갈 자리를 옅게 표시 */
.olla-home .thumb{background:#eef0f2;position:relative}
.olla-home .thumb::after{content:"IMAGE";position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#c2c7cc;font:500 12px/1 "JetBrains Mono",monospace;letter-spacing:2px}
</style></head>
<body>
<div class="wp-block-group olla-home">
  <div class="olla-hero">
    ${MASCOT_SVG}
    <h1>작은 디테일에서<br>발견하는 이야기들</h1>
    <p class="sub">에세이 · 리뷰 · 쇼핑 — 오래 들여다볼 가치가 있는 것들</p>
    <div class="olla-snippet"><span class="muted">$</span> open detail.press</div>
    <div class="olla-cta-row"><a class="olla-cta" href="#latest">최신 글 보기 ↓</a></div>
    <div class="olla-pills">${pills}</div>
  </div>
  ${hero ? `<div class="olla-hero-post olla-section">${card({ ...hero, hero: true })}</div>` : ""}
  <div id="latest"></div>
  ${sec("최신 글", latest, false)}
  ${["에세이", "리뷰", "쇼핑"].map((n) => byCat(n).length ? sec(n, byCat(n)) : "").join("")}
</div>
</body></html>`;
}
