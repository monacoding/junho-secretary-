// detail.press 법률 검토 루프 — 고문 변호사 윤도경이 발행 기사를 국내 언론법 기준으로 검토하고,
// 리스크가 있는 기사만 편집장(남기훈)에게 슬랙으로 의견서를 올린다. 삭제·발행 판단은 편집장 몫이며,
// 이 스크립트는 어떤 기사도 자동으로 지우지 않는다(변호사는 삭제 권한 없음 — 위험을 짚어 줄 뿐).
//
// CLI: node src/legal-review.js [--dry-run] [--limit N] [--all]
//   --dry-run  슬랙 발송·검토이력 저장 없이 콘솔로만 (형에게 샘플 보여줄 때)
//   --limit N  최근 N건 검토 (기본 8)
//   --all      이미 검토한 글도 다시 검토
import "./config.js";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { PRESS_DIR, runReporter, identityOf } from "./press-agents.js";
import { wp } from "./wpapi.js";
import { hasSlack, say, PUBLISHED_FEED } from "./slack.js";
import { epochToKst } from "./secretary-store.js";

const SLUG = "legal";
// 변호사 의견서가 갈 방. 전용 방(SLACK_CH_LEGAL)이 없으면 공용 피드(#디테일프레스, 편집장·발행인이 함께 봄)로.
const LEGAL_CHANNEL = process.env.SLACK_CH_LEGAL || PUBLISHED_FEED;
const STORE = join(PRESS_DIR, "agents", SLUG, "reviewed.json");
const GRADE_RE = /판정:\s*(없음|낮음|중간|높음)/;
const SLACK_LIMIT = 3500;

const argv = process.argv.slice(2);
const DRY = argv.includes("--dry-run");
const ALL = argv.includes("--all");
const LIMIT = (() => {
  const i = argv.indexOf("--limit");
  return i >= 0 && argv[i + 1] ? Math.max(1, Number(argv[i + 1]) || 8) : 8;
})();

// 검토 이력 — 같은 글을 매번 다시 보지 않게 post id 별로 판정을 남긴다.
function loadReviewed() {
  if (!existsSync(STORE)) return {};
  try { return JSON.parse(readFileSync(STORE, "utf8")); } catch { return {}; }
}
function saveReviewed(m) {
  mkdirSync(join(PRESS_DIR, "agents", SLUG), { recursive: true });
  writeFileSync(STORE, JSON.stringify(m, null, 2), "utf8");
}

// 본문 HTML → 검토용 평문. 태그·엔티티를 걷어내고 공백을 정리한다.
function stripHtml(html = "") {
  return String(html)
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// 최근 발행 기사(제목·링크·본문 앞부분)를 가져온다.
export async function recentPosts(limit = 8) {
  const posts = await wp(
    "GET",
    `/posts?per_page=${limit}&status=publish&_fields=id,title,link,content,date&orderby=date&order=desc`,
  ).catch(() => []);
  return (posts || []).map((p) => ({
    id: p.id,
    title: stripHtml(p.title?.rendered || ""),
    link: p.link,
    date: p.date,
    body: stripHtml(p.content?.rendered || "").slice(0, 4000),
  }));
}

// 기사 한 건을 변호사에게 검토시키고 판정 등급을 뽑는다.
export async function reviewPost(post, { deps = {} } = {}) {
  const task = [
    "아래는 이미 발행된 우리 기사다. 국내 언론 관련 법 기준으로 검토해라.",
    "네 출력 형식(판정/쟁점/권고/편집장께)을 정확히 지켜라. 근거는 법조항으로 댄다.",
    "",
    `제목: ${post.title}`,
    `링크: ${post.link}`,
    "본문:",
    post.body,
  ].join("\n");
  const r = await runReporter(SLUG, task, { log: false, deps });
  if (!r.ok) return { post, ok: false, error: r.error };
  const grade = r.output.match(GRADE_RE)?.[1] || "미상";
  return { post, ok: true, grade, opinion: r.output.trim() };
}

// 편집장에게 보낼 의견서 한 건 텍스트.
function opinionCard(r) {
  return [
    `⚖️ 법률 검토 — [${r.grade}] 편집장님 검토 요망`,
    `「${r.post.title}」`,
    r.post.link,
    "",
    r.opinion,
  ].join("\n");
}

async function main() {
  const reviewed = ALL ? {} : loadReviewed();
  const posts = (await recentPosts(LIMIT)).filter((p) => ALL || !reviewed[String(p.id)]);
  if (!posts.length) {
    console.log("검토할 새 기사가 없어요.");
    return;
  }
  console.log(`⚖️  윤도경 변호사 — ${posts.length}건 법률 검토 시작${DRY ? " (dry-run)" : ""}`);

  const store = loadReviewed();
  const results = [];
  for (const post of posts) {
    const res = await reviewPost(post);
    results.push(res);
    if (res.ok) {
      console.log(`  · [${res.grade}] ${post.title.slice(0, 44)}`);
      if (!DRY) store[String(post.id)] = { grade: res.grade, title: post.title, kst: epochToKst(Date.now()) };
    } else {
      console.log(`  · [실패] ${post.title.slice(0, 44)} — ${res.error}`);
    }
  }

  const flagged = results.filter((r) => r.ok && (r.grade === "중간" || r.grade === "높음"));
  console.log(`\n검토 완료 — 편집장 검토 요망 ${flagged.length}건 (중간·높음)`);

  if (DRY) {
    for (const r of flagged) console.log("\n" + opinionCard(r));
    console.log("\n(dry-run — 슬랙 발송·이력 저장 안 함)");
    return;
  }

  if (flagged.length && hasSlack()) {
    const identity = identityOf(SLUG) || {};
    for (const r of flagged) {
      const card = opinionCard(r);
      for (let i = 0; i < card.length; i += SLACK_LIMIT) {
        await say(LEGAL_CHANNEL, card.slice(i, i + SLACK_LIMIT), { ...identity });
      }
    }
    console.log(`📣 편집장 슬랙(#${LEGAL_CHANNEL})에 의견서 ${flagged.length}건 전달`);
  } else if (flagged.length) {
    console.log("⚠️ 슬랙 미연동 — 의견서를 전달하지 못했어요(콘솔 로그만).");
  }

  saveReviewed(store);
}

// 직접 실행일 때만 돈다(테스트에서 import 가능하도록).
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error("법률 검토 실패:", e.message);
    process.exit(1);
  });
}
