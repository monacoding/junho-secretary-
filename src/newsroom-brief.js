// 편집국 아침 운영 브리핑 — 매일 7시 편집장(남기훈)이 #디테일프레스에 신문사 현황을 보고한다.
//   카테고리별 기사 수 · 어제 발행 근황 · 조회수/방문자 · 7일 추이 · 인기 기사 · 유입 경로.
//   node src/newsroom-brief.js            보고 게시(슬랙)
//   node src/newsroom-brief.js --dry-run  게시 없이 콘솔로만
import "./config.js";
import { wp, wpcom } from "./wpapi.js";
import { say, PUBLISHED_FEED } from "./slack.js";
import { identityOf } from "./press-agents.js";
import { epochToKst } from "./secretary-store.js";

const DRY = process.argv.includes("--dry-run");
const CHIEF = "남기훈";
const num = (n) => Number(n || 0).toLocaleString("en-US");

// 카테고리별 발행 기사 수(글 있는 것만, 많은 순). 유령·미분류는 뺀다.
async function categoryCounts() {
  const cats = await wp("GET", "/categories?per_page=100").catch(() => []);
  return cats
    .filter((c) => Number(c.count) > 0 && c.slug !== "uncategorized")
    .map((c) => ({ name: c.name, count: Number(c.count) }))
    .sort((a, b) => b.count - a.count);
}

// 어제(KST) 발행된 글 목록 — "근황". WP 는 UTC 로 저장하니 날짜만 KST 로 맞춰 비교한다.
async function yesterdayPosts(now = new Date()) {
  const y = new Date(now.getTime() - 24 * 3600 * 1000);
  const day = epochToKst(y.getTime()).slice(0, 10);
  const posts = await wp("GET", "/posts?per_page=50&status=publish&_fields=title,date,categories").catch(() => []);
  const cats = await wp("GET", "/categories?per_page=100").catch(() => []);
  const idName = Object.fromEntries(cats.map((c) => [c.id, c.name]));
  return posts
    .filter((p) => epochToKst(new Date(p.date).getTime()).slice(0, 10) === day)
    .map((p) => ({ title: (p.title?.rendered || "").replace(/&#?\w+;/g, "").trim(), cat: idName[(p.categories || [])[0]] || "" }));
}

// WordPress.com 통계 — 조회수/방문자, 7일 추이, 인기 글, 유입 경로.
async function stats() {
  const [summary, visits, top, referrers] = await Promise.all([
    wpcom("GET", "/stats/summary").catch(() => null),
    wpcom("GET", "/stats/visits?unit=day&quantity=7").catch(() => null),
    wpcom("GET", "/stats/top-posts?num=5").catch(() => null),
    wpcom("GET", "/stats/referrers?num=5").catch(() => null),
  ]);
  return { summary, visits, top, referrers };
}

export function trendLine(visits) {
  const rows = visits?.data || [];
  const vi = (visits?.fields || []).indexOf("views");
  return rows.slice(-7).map((r) => num(r[vi])).join(" · ");
}

export function topPostsLines(top) {
  const day = top?.date;
  const list = top?.days?.[day]?.postviews || [];
  return list.filter((p) => p.type === "post").slice(0, 5)
    .map((p, i) => `   ${i + 1}. ${String(p.title).replace(/&#?\w+;/g, "").trim().slice(0, 40)} — ${num(p.views)}뷰`);
}

export function referrerLines(referrers) {
  const day = referrers?.date;
  const groups = referrers?.days?.[day]?.groups || [];
  if (!groups.length) return [];
  return groups.slice(0, 4).map((g) => `   · ${g.name} ${num(g.total)}`);
}

export async function buildBrief(now = new Date()) {
  const [cats, yday, st] = await Promise.all([categoryCounts(), yesterdayPosts(now), stats()]);
  const total = cats.reduce((s, c) => s + c.count, 0);
  const s = st.summary || {};
  const L = [];
  L.push(`🗞️ 편집장 ${CHIEF} 아침 보고 — ${epochToKst(now.getTime()).slice(0, 10)}`);
  L.push("");
  L.push(`■ 지면 현황 (총 ${num(total)}건)`);
  for (const c of cats) L.push(`   · ${c.name} ${num(c.count)}건`);
  L.push("");
  // 어제 발행은 건수 요약 + 주요 제목만. 쿠팡 쇼핑이 많아 전부 나열하면 보고가 길어진다 — 뉴스 부서 먼저.
  if (yday.length) {
    const byCat = {};
    for (const p of yday) byCat[p.cat] = (byCat[p.cat] || 0) + 1;
    const breakdown = Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c} ${n}`).join(" · ");
    L.push(`■ 어제 발행 ${yday.length}건 (${breakdown})`);
    const notable = [...yday].sort((a, b) => (a.cat === "쇼핑" ? 1 : 0) - (b.cat === "쇼핑" ? 1 : 0)).slice(0, 5);
    for (const p of notable) L.push(`   · [${p.cat}] ${p.title.slice(0, 42)}`);
    if (yday.length > 5) L.push(`   · …외 ${yday.length - 5}건`);
  } else {
    L.push("■ 어제 발행 없음");
  }
  L.push("");
  L.push("■ 트래픽 (어제 기준 누적)");
  L.push(`   · 조회수 ${num(s.views)} · 방문자 ${num(s.visitors)} · 구독자 ${num(s.followers)}`);
  const trend = trendLine(st.visits);
  if (trend) L.push(`   · 최근 7일 조회수: ${trend}`);
  const tops = topPostsLines(st.top);
  if (tops.length) { L.push(""); L.push("■ 많이 본 기사"); L.push(...tops); }
  const refs = referrerLines(st.referrers);
  if (refs.length) { L.push(""); L.push("■ 유입 경로"); L.push(...refs); }
  return L.join("\n");
}

async function main() {
  const text = await buildBrief();
  if (DRY) { console.log(text); return; }
  await say(PUBLISHED_FEED, text, { ...identityOf("chief") });
  console.log("✅ 아침 브리핑 게시:", PUBLISHED_FEED);
}

if (process.argv[1] && process.argv[1].endsWith("newsroom-brief.js")) await main();
