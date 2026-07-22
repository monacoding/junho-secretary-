// 홈 미리보기 — 배포 전에 눈으로 확인한다.
//   npm run home:preview
//
// detail.press 공개 REST(인증 불필요)에서 실제 글·카테고리를 가져와 렌더한다.
// 실제 데이터라야 의미가 있다: 이미지 있는 글과 없는 글이 섞여 나오므로
// "이미지 없는 카드가 정말 예쁜가"를 진짜로 확인할 수 있다.
// 네트워크가 막히면 픽스처로 폴백한다(오프라인에서도 레이아웃은 본다).
import fs from "node:fs/promises";
import path from "node:path";
import { previewHtml } from "./home-design.js";
import { resolveCategoryLinks } from "./wpapi.js";

// .env 의 WORDPRESS_SITE 에는 스킴이 붙어 있을 수 있다(https://detail.press).
// 그대로 쓰면 .../sites/https://detail.press/posts 가 되어 404 → 조용히 픽스처로 폴백하고,
// "실제 데이터로 확인했다"고 착각하게 된다. wpapi.js 와 같은 방식으로 도메인만 남긴다.
const SITE = (process.env.WORDPRESS_SITE || "detail.press")
  .trim()
  .replace(/^https?:\/\//, "")
  .replace(/\/.*$/, "");
const API = `https://public-api.wordpress.com/rest/v1.1/sites/${SITE}`;
const OUT = path.resolve("tmp/home-preview.html");

// 실제 사이트 분포를 그대로 옮긴 픽스처(에세이·쇼핑추천은 글 0개인 유령 텀).
const FIXTURE_CATS = [
  { id: 10935853, name: "노트", slug: "노트", link: "#", count: 6 },
  { id: 625112, name: "쇼핑", slug: "쇼핑", link: "#", count: 6 },
  { id: 127493, name: "뉴스", slug: "뉴스", link: "#", count: 3 },
  { id: 21478482, name: "라이프", slug: "라이프", link: "#", count: 2 },
  { id: 46612754, name: "인사이트", slug: "인사이트", link: "#", count: 2 },
  { id: 484304, name: "리뷰", slug: "리뷰", link: "#", count: 1 },
  { id: 17305812, name: "산업", slug: "산업", link: "#", count: 1 },
  { id: 1450562, name: "에세이", slug: "에세이", link: "#", count: 0 },
  { id: 392771445, name: "쇼핑추천", slug: "쇼핑추천", link: "#", count: 0 },
  { id: 1, name: "Uncategorized", slug: "uncategorized", link: "#", count: 0 },
];
const FIXTURE_POSTS = Array.from({ length: 8 }, (_, i) => ({
  title: `샘플 글 제목 ${i + 1} — 한글 제목이 가로로 잘 흐르는지 본다`,
  category: ["노트", "쇼핑", "뉴스", "라이프"][i % 4],
  date: "2026-07-14",
  excerpt: "본문 발췌문이 여기 들어간다. 이미지가 없는 카드는 이 발췌문으로 부피를 채워 앙상해 보이지 않는다.",
  image: i % 3 === 0 ? "https://placehold.co/800x600/eef0f2/c2c7cc?text=IMAGE" : "",
}));

// WP API 는 제목·발췌문을 HTML 엔티티로 인코딩해 준다(&#8216; 등).
// 실제 사이트는 WP 가 직접 렌더하니 문제없지만, 미리보기가 실제와 달라지면 미리보기의 의미가 없다.
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decodeEntities = (s) =>
  String(s ?? "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, n) => ENTITIES[n]);

const stripTags = (s) =>
  decodeEntities(String(s ?? "").replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

async function loadLive() {
  const [catsRes, postsRes] = await Promise.all([
    fetchJson(`${API}/categories?number=100`),
    fetchJson(`${API}/posts?number=12`),
  ]);
  // v1.1 카테고리 응답엔 link 가 없다(wp/v2 엔 있다). 실제 배포는 wp/v2 를 쓰므로 사이트엔 문제없지만,
  // 여기서 link 를 안 채우면 liveCategories() 의 필터에 전부 걸려 미리보기에서만 카테고리가 사라진다.
  // slug 로 주소를 조립하면 안 된다 — 한글 이름 카테고리는 slug 가 404 나는 값으로 온다.
  // 실제 배포와 같은 방식으로 사이트에 정식 주소를 물어본다(wpapi.js resolveCategoryLinks).
  const cats = await resolveCategoryLinks(
    (catsRes.categories ?? []).map((c) => ({
      id: c.ID,
      name: decodeEntities(c.name),
      slug: c.slug,
      link: `https://${SITE}/category/${c.slug}/`,
      count: c.post_count, // wp/v2 의 count 와 이름만 다르고 의미는 같다
    })),
    SITE,
  );
  const posts = (postsRes.posts ?? []).map((p) => ({
    title: stripTags(p.title),
    category: Object.keys(p.categories ?? {})[0] ?? "",
    date: String(p.date).slice(0, 10),
    excerpt: stripTags(p.excerpt).slice(0, 160),
    image: p.featured_image || "",
  }));
  return { cats, posts };
}

const withImages = (posts) => posts.filter((p) => p.image).length;

async function main() {
  let data;
  let source;
  try {
    data = await loadLive();
    source = `실제 사이트(${SITE})`;
    if (!data.posts.length) throw new Error("글이 0건");
  } catch (e) {
    console.warn(`⚠️  실제 데이터를 못 가져왔어 (${e.message}) → 픽스처로 렌더할게.`);
    data = { cats: FIXTURE_CATS, posts: FIXTURE_POSTS };
    source = "픽스처(오프라인)";
  }

  await fs.mkdir(path.dirname(OUT), { recursive: true });
  await fs.writeFile(OUT, previewHtml(data), "utf8");

  const imgCount = withImages(data.posts);
  console.log(`\n🎨 홈 미리보기 생성 — 데이터: ${source}`);
  console.log(`   글 ${data.posts.length}건 (대표이미지 ${imgCount}건 / 텍스트 카드 ${data.posts.length - imgCount}건)`);
  console.log(`   카테고리 ${data.cats.length}개`);
  console.log(`\n   파일: ${OUT}`);
  console.log(`   열기: open ${OUT}\n`);
  console.log("   확인 포인트:");
  console.log("    1) 카드 제목이 가로로 정상 렌더되는가 (세로로 쪼개지면 실패)");
  console.log("    2) 맨 아래 '방어막 테스트' 섹션 카드도 정상 폭인가");
  console.log("    3) 이미지 없는 회색 텍스트 카드가 앙상하지 않은가");
  console.log("    4) 카테고리 섹션이 글 있는 카테고리인가 (에세이·쇼핑추천이 보이면 실패)\n");
}

main().catch((e) => {
  console.error("미리보기 생성 실패:", e);
  process.exit(1);
});
