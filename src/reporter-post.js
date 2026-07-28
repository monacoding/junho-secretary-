// 기자 에이전트 — 주제를 주면 claude(구독)가 조사·정리해 기사를 쓰고,
// 이미지 생성 에이전트로 대표 이미지를 붙여 detail.press 에 발행한다.
// 수동 CLI(reporter.js)와 비서 한준호(claude:tg, press-publish 스킬)가 공유.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { ROOT, config } from "./config.js";
import { createPost, ensureCategory, uploadMedia } from "./wpapi.js";
import { mdToHtml, splitTitle } from "./markdown.js";
import { appendToFeed } from "./store.js";
import { personaBlock } from "./prompts.js";
import { hasImageAgent, generateImage } from "./image-agent.js";
import { reporterForCategory, bylineHtml, authorBoxHtml, reporterRecordForCategory } from "./press-agents.js";
import { guardPublish } from "./usage-guard.js";

const TIMEOUT_MS = Number(process.env.AUTOBOT_TIMEOUT_MS || 300000);
const STATUS = process.env.REPORTER_STATUS || process.env.WORDPRESS_STATUS || "publish";

// claude 가 본문 + 메타(CATEGORY/IMAGE)를 파일에 쓰게 한다.
function runClaude(topic, category, file, { stream = false, urls = [], styleGuide = null, retryNote = null } = {}) {
  const sourceBlock = urls.length
    ? [
        "",
        "아래 출처(URL)를 WebFetch 로 직접 열어 읽고, 사실을 확인해 정리해:",
        ...urls.map((u) => `- ${u}`),
        "원문을 그대로 복사하지 말고 네 말로 재구성·요약·분석해.",
        styleGuide ? "" : "핵심 출처는 본문에 자연스럽게 언급(인용)해.",
        "여러 출처가 상충하면 그 점을 밝혀. 광고/낚시 없이 사실 위주로.",
      ].filter(Boolean)
    : ["- 필요하면 WebSearch/WebFetch 로 사실을 조사하고, 최신·정확한 내용으로 정리해."];
  // styleGuide 가 오면 기본 작성 지침을 통째로 대체한다.
  // 기본 지침의 "소제목(##)·목록으로 구조화" 가 신문 기사엔 정확히 반대 방향이라,
  // 두 지침을 함께 주면 규칙을 줘도 불릿이 계속 나온다(실측: 뉴스룸 첫 두 편이 그랬다).
  const guide = styleGuide
    ? ["작성 지침:", "- 첫 줄은 '# 제목' (제목 앞뒤에 따옴표·마크다운 기호를 붙이지 마).", "", styleGuide]
    : [
        "작성 지침:",
        "- 첫 줄은 '# 제목' (낚시·과장 금지, 내용을 정확히 담은 제목).",
        "- 1000~1800자, 자연스러운 한국어 마크다운. 소제목(##)·목록으로 구조화.",
        "- 사실 기반으로. 모르거나 불확실하면 단정하지 말고 그렇게 표기.",
        "- 차분하고 신뢰감 있는 보도/해설 톤. 의견과 사실을 구분.",
        "- 본문 안에 구매 링크/광고 문구는 넣지 마.",
      ];
  const prompt = [
    personaBlock(),
    "너는 detail.press 의 기자야. 아래 주제로 독자에게 도움이 되는 한국어 기사를 작성해.",
    "",
    `주제: ${topic}`,
    category ? `카테고리(지정됨): ${category}` : "카테고리: 네가 적절히 골라 (에세이/리뷰/뉴스/노트/쇼핑 중)",
    ...sourceBlock,
    "",
    ...guide,
    "",
    "본문을 다 쓴 뒤, 맨 마지막에 아래 두 줄을 정확히 이 형식으로 덧붙여(글 본문과 빈 줄로 구분):",
    "CATEGORY: <카테고리 한 단어>",
    "IMAGE: <대표 이미지를 위한 영어 프롬프트 한 문장, 글자 없는 일러스트/사진풍>",
    "",
    retryNote ? "\n" + retryNote : "",
    `완성본(본문 + 마지막 두 메타줄)을 파일 "${file}" 에 저장하고, 게시는 하지 마.`,
    "끝나면 마지막 줄에 정확히 DONE 만 출력하고 종료.",
  ]
    .filter(Boolean)
    .join("\n");

  return new Promise((resolve) => {
    const child = spawn(config.claudeBin, ["-p", prompt, "--dangerously-skip-permissions"], {
      cwd: ROOT,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "";
    let err = "";
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      resolve({ ok: false, error: "시간 초과" });
    }, TIMEOUT_MS);
    child.stdout.on("data", (d) => {
      out += d;
      if (stream) process.stdout.write(d);
    });
    child.stderr.on("data", (d) => {
      err += d;
      if (stream) process.stderr.write(d);
    });
    child.on("error", (e) => {
      clearTimeout(timer);
      resolve({ ok: false, error: e.message });
    });
    child.on("close", () => {
      clearTimeout(timer);
      resolve({ ok: true, out, err, fileExists: existsSync(file) });
    });
  });
}

// 본문에서 마지막 CATEGORY:/IMAGE: 메타줄을 떼어낸다.
function parseMeta(text) {
  let category = null;
  let imagePrompt = null;
  const lines = text.split("\n");
  const kept = [];
  for (const line of lines) {
    const c = line.match(/^\s*CATEGORY\s*:\s*(.+)\s*$/i);
    const i = line.match(/^\s*IMAGE\s*:\s*(.+)\s*$/i);
    if (c) {
      category = c[1].trim();
      continue;
    }
    if (i) {
      imagePrompt = i[1].trim();
      continue;
    }
    kept.push(line);
  }
  return { body: kept.join("\n").replace(/\n?DONE\s*$/i, "").trim(), category, imagePrompt };
}

// 주제로 기사 작성·발행. image 가 주어지면 그 사진을 대표 이미지로 사용.
// 반환: { ok, title, link, status, error }
// inlineImage=false 면 사진을 대표 이미지로만 쓰고 본문 맨 위에는 넣지 않는다.
// (테마가 대표 이미지를 글 상단에 이미 표시해서, 뉴스 기사에서 같은 사진이 두 번 나왔다.)
export async function writeArticle({ topic, category = null, makeImage = true, image = null, urls = [], stream = false, inlineImage = true, styleGuide = null, gate = null } = {}) {
  if (!topic && !urls.length) return { ok: false, error: "주제 또는 URL이 없습니다." };

  // 클로드 토큰(사용량) 소진 상태면 기사 작성·발행 자체를 하지 않는다.
  const preBlock = guardPublish();
  if (preBlock) return preBlock;

  mkdirSync(join(ROOT, "tmp"), { recursive: true });
  const file = join(ROOT, "tmp", `reporter-${Date.now()}.md`);

  // gate 가 주어지면 발행 전에 원고를 검사하고, 위반이 있으면 지적해서 한 번 다시 쓰게 한다.
  // (규칙을 프롬프트에 넣어도 가끔 샌다 — 자동 루프에서는 사람이 못 보고 그대로 나간다.)
  let body, cat, imagePrompt;
  for (let attempt = 0; ; attempt++) {
    const retryNote =
      attempt === 0
        ? null
        : ["앞선 원고가 아래 규칙을 어겼다. 그 부분을 고쳐서 처음부터 다시 써라.", ...lastProblems.map((p) => `- ${p}`)].join("\n");
    const r = await runClaude(topic || urls.join(", "), category, file, { stream, urls, styleGuide, retryNote });
    if (!r.ok) return { ok: false, error: r.error };

    // 이번 실행 중에 사용량이 소진됐으면 기록하고 발행하지 않는다.
    const midBlock = guardPublish(r);
    if (midBlock) return midBlock;

    const raw = (r.fileExists ? readFileSync(file, "utf8") : r.out || "").trim();
    ({ body, category: cat, imagePrompt } = parseMeta(raw));
    if (!body || !/^#\s+\S/m.test(body)) {
      const tail = (r.err || r.out || "").trim().slice(-300);
      return { ok: false, error: `기사 생성 실패(형식 불충분). claude 로그인/실행 확인.${tail ? "\n" + tail : ""}` };
    }
    if (!gate) break;
    var lastProblems = gate(body);
    if (!lastProblems.length) break;
    if (attempt >= 1) {
      console.warn(`⚠️ 규칙 위반이 남았지만 발행합니다: ${lastProblems.join(" / ")}`);
      break;
    }
    console.warn(`↻ 규칙 위반 ${lastProblems.length}건 — 다시 씁니다: ${lastProblems.join(" / ")}`);
  }

  const { title, body: article } = splitTitle(body);
  const finalCategory = category || cat || "뉴스";

  // 대표 이미지: 첨부 사진이 있으면 그걸, 없으면 이미지 에이전트로 생성.
  let featuredMedia, imgUrl;
  let img = image?.buffer ? image : null;
  if (!img && makeImage && hasImageAgent()) {
    try {
      img = await generateImage({ title, category: finalCategory, prompt: imagePrompt });
    } catch (e) {
      console.error("이미지 생성 실패(글은 발행):", e.message);
    }
  }
  if (img?.buffer) {
    try {
      const m = await uploadMedia(img);
      featuredMedia = m.id;
      imgUrl = m.url;
    } catch (e) {
      console.error("이미지 업로드 실패(글은 발행):", e.message);
    }
  }

  let categories = [];
  try {
    categories = [await ensureCategory(finalCategory)];
  } catch {
    /* 카테고리 실패해도 발행 */
  }

  // 작성자는 계정(회장)이 아니라 담당 기자다 — 위엔 바이라인, 아래엔 사진+소개 박스를 붙인다.
  const byline = bylineHtml(reporterForCategory(finalCategory));
  const authorBox = authorBoxHtml(reporterRecordForCategory(finalCategory));
  const content = byline + mdToHtml((imgUrl && inlineImage ? `![${title}](${imgUrl})\n\n` : "") + article) + authorBox;
  const post = await createPost({ title, content, status: STATUS, categories, featuredMedia });
  const link = post.link || `(#${post.id})`;

  appendToFeed({
    title,
    summary: article.slice(0, 120),
    channel: "reporter",
    category: finalCategory,
    posted: STATUS === "publish",
    permalink: link,
    hasImage: Boolean(imgUrl),
    createdAt: new Date().toISOString(),
  });

  // 편집장 발행 보고 — 홈에 나간 글은 전부 #디테일프레스에 편집장이 알린다(쿠팡·기타 파이프라인 포함).
  if (STATUS === "publish") {
    try {
      const { say, PUBLISHED_FEED } = await import("./slack.js");
      const reporter = reporterForCategory(finalCategory) || "";
      await say(PUBLISHED_FEED, `📰 편집장 남기훈 보고 — [${finalCategory}] ${reporter} 기자 기사를 홈에 발행했습니다.\n「${title}」\n${link}`);
    } catch { /* 슬랙 미연동/실패는 발행에 영향 없음 */ }
  }

  return { ok: true, title, link, status: STATUS, category: finalCategory, image: Boolean(imgUrl) };
}
