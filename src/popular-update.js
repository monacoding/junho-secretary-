// 실제 조회수(WordPress.com/Jetpack 통계)로 인기 글을 뽑아 "보여주기만" 한다.
//   npm run wp:popular
//
// 흐름: stats/top-posts(주간→월간→연간 폴백) → 실제 '글'만 필터(페이지/Home 제외)
//      → 조회수순 정렬 → 대표 이미지 URL 수집 → 콘솔 출력.
//
// ⚠️ 예전엔 이 스크립트가 홈 본문을 직접 덮어썼는데, 세 가지가 겹쳐 지뢰였다:
//    ① `import { homeBlocks } from "./wp-fix.js"` — wp-fix 는 homeBlocks 를 export 하지 않아
//       ESM SyntaxError 로 실행 자체가 불가능했다(그래서 "고장난 덕에" 사고가 안 났다).
//    ② homeBlocks 에 객체를 넘겼는데 시그니처는 카테고리 "배열"을 기대한다.
//    ③ 홈 본문만 쓰고 setCustomCss 를 안 불러, 돌면 마크업/CSS 가 어긋나 디자인이 깨진다.
//    그래서 쓰기 경로를 걷어내고 읽기 전용 리포터로 내렸다.
//    홈 렌더링의 단일 진실 원천은 wp-fix.js 의 rebuildHome() 하나다.
import "./config.js";
import { wp, wpcom, hasClient } from "./wpapi.js";
const decode = (s) =>
  String(s || "")
    .replace(/&#8217;|&#8216;/g, "'")
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();

// 통계에서 조회수 많은 순으로 {id, views} 목록을 얻는다(데이터가 적으면 더 긴 기간으로 폴백).
async function topFromStats() {
  const today = new Date().toISOString().slice(0, 10);
  for (const period of ["week", "month", "year"]) {
    try {
      const r = await wpcom("GET", `/stats/top-posts?period=${period}&date=${today}&max=20`);
      const days = r.days || {};
      const key = Object.keys(days)[0];
      const rows = key ? days[key].postviews || [] : r.postviews || [];
      const list = rows
        .filter((p) => p && p.id && Number(p.views) > 0)
        .map((p) => ({ id: Number(p.id), views: Number(p.views) }));
      if (list.length >= 2) {
        console.log(`📊 통계 기간=${period}, 항목 ${list.length}개`);
        return list;
      }
    } catch (e) {
      console.warn(`통계(${period}) 실패: ${e.message}`);
    }
  }
  return [];
}

async function imageUrl(mediaId) {
  if (!mediaId) return null;
  try {
    const m = await wp("GET", `/media/${mediaId}?_fields=source_url`);
    return m.source_url || null;
  } catch {
    return null;
  }
}

async function main() {
  if (!hasClient()) {
    console.error("❌ WordPress 자격증명 없음 (.env).");
    process.exitCode = 1;
    return;
  }

  const stats = await topFromStats();
  if (!stats.length) {
    console.log("ℹ️ 아직 조회수 데이터가 부족합니다. 인기 글 섹션은 비워 둡니다(트래픽이 쌓이면 자동 표시).");
  }

  // 통계 id 중 '실제 발행 글'만 추린다(페이지·Home 제외).
  let popular = [];
  if (stats.length) {
    const ids = stats.map((s) => s.id).join(",");
    const posts = await wp(
      "GET",
      `/posts?include=${ids}&per_page=20&status=publish&_fields=id,title,link,featured_media`
    ).catch(() => []);
    const byId = new Map(posts.map((p) => [p.id, p]));
    for (const s of stats) {
      const p = byId.get(s.id);
      if (!p) continue; // 페이지/비공개 등 제외
      popular.push({
        id: p.id,
        title: decode(p.title.rendered),
        link: p.link,
        views: s.views,
        image: await imageUrl(p.featured_media),
      });
      if (popular.length >= 4) break;
    }
  }

  console.log(`🏆 인기 글 ${popular.length}건:`);
  popular.forEach((p, i) => console.log(`   ${i + 1}. (views ${p.views}) ${p.title}${p.image ? " 🖼" : ""}`));

  console.log("\n(읽기 전용입니다. 홈을 바꾸려면 npm run wp:fix -- --home-only 를 쓰세요.)");
}

main().catch((e) => {
  console.error("오류:", e.message);
  process.exitCode = 1;
});
