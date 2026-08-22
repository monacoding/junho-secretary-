// detail.press 편집국 운영 — 초고 준비 → 감수 → 슬랙 출고대기 → 승인 발행.
//
// 슬랙에 "글 올리기 전 준비 과정"을 그대로 흘려보내는 게 목적이다:
//   ① 기자(press-agents)가 초고를 쓴다 → #데스크 에 "착수" 스레드
//   ② 감수자(전문가 에이전트)가 팩트체크한다 → 같은 스레드에 "감수" 답글
//   ③ 초고를 #출고대기 에 [발행][반려][수정지시] 카드로 올린다
//   ④ 형이 발행을 누르면 그 초고 그대로 WordPress 에 나가고 #발행완료 에 링크
//
// 승인 전까지는 아무것도 공개되지 않는다(조선부 자동 발행은 shipnews 가 따로 담당).
// 데모/토큰없음/테스트에서도 흐름을 눈으로 보게 renderCardText 로 폴백한다.
import "./config.js";
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./config.js";
import { DESKS, runReporter, bylineHtml, authorBoxHtml, getReporter, identityOf } from "./press-agents.js";
import { runAgent } from "./agents.js";
import { splitTitle, mdToHtml } from "./markdown.js";
import { createPost, ensureCategory, hasClient } from "./wpapi.js";
import { epochToKst } from "./secretary-store.js";
import {
  hasSlack, postMessage, draftCardBlocks, renderCardText, deskChannel, PUBLISHED_FEED, say,
} from "./slack.js";
import { requestImage } from "./designer.js";
import { guardPublish } from "./usage-guard.js";

// 큐는 press/ 아래 둔다(편집 데이터). 테스트·격리를 위해 PRESS_DIR 로 갈아끼울 수 있어
// 함수로 매번 읽는다(모듈 로드 시점에 굳으면 테스트가 env 를 못 바꾼다).
const queueDir = () => join(process.env.PRESS_DIR || join(ROOT, "press"), "queue");
const STATUS = process.env.REPORTER_STATUS || process.env.WORDPRESS_STATUS || "publish";

// 부서별 감수자 — 기사를 쓰는 사람과 사실을 아는 사람은 다르다(계획서 §2).
// 조선은 정만호가 기술을, 산업·경제는 이하늘이 숫자를 본다. 없는 부서는 감수 생략.
export const SUPERVISORS = {
  "조선·해양": "jung-man-ho",
  "산업·글로벌": "lee-haneul",
  "테크·AI": "lee-jun-seo",
  "부동산": "ha-seok-min",
  "금융": "lee-haneul",
};

// 편집장 반려 후 기자가 다시 써 올 수 있는 최대 횟수. 넘으면 최종 반려로 접는다.
const MAX_REVISIONS = Number(process.env.NEWSROOM_MAX_REVISIONS || 3);

const nowId = (now = new Date()) =>
  `${now.toISOString().slice(0, 10).replace(/-/g, "")}-${now.getTime().toString(36).slice(-5)}`;

function queuePath(id) { return join(queueDir(), `${id}.json`); }

export function saveDraft(draft) {
  mkdirSync(queueDir(), { recursive: true });
  writeFileSync(queuePath(draft.id), JSON.stringify(draft, null, 2) + "\n");
  return draft;
}
export function loadDraft(id) {
  try { return JSON.parse(readFileSync(queuePath(id), "utf8")); } catch { return null; }
}
export function listDrafts() {
  if (!existsSync(queueDir())) return [];
  return readdirSync(queueDir())
    .filter((f) => f.endsWith(".json"))
    .map((f) => { try { return JSON.parse(readFileSync(join(queueDir(), f), "utf8")); } catch { return null; } })
    .filter(Boolean);
}

// 기자가 기사 앞에 붙이는 혼잣말·취재 경과("취재 마쳤습니다… 기사 씁니다")를 걷어낸다.
// 실제 사고(2026-07-23): 이 멘트가 제목으로 올라갔다. 기자가 '#' 제목 없이 **볼드**로 제목을 쓰고
// 그 앞에 메타 문단 + '---' 를 붙이는 바람에, 첫 줄(혼잣말)이 제목으로 뽑혔다.
const META_LINE = /(취재|리서치|자료|사실관계|팩트체크|확인).*(마쳤|했|끝냈|씁니다|쓰겠|작성|정리)|기사(를| ).*(씁니다|쓰겠|작성)|아래(는| )?.*(기사|초고|원고)/;
// 기사 끝에 붙는 편집자 대상 노트 — 데스크에게 묻거나 진행상황을 보고하는 말투.
const TRAILING_META = /확인 (못|안) ?한|미확인|지식베이스|knowledge|갱신해|업데이트해 ?뒀|감수(에|로)? ?넘|발행 (전|할지)|더 손볼|검토(가|해| ) ?필요|할까요\??$|드릴까요\??$|넘길까요\??$|겠습니다[.\s]*$|뒀습니다[.\s]*$/;
// 꼬리 메모 "블록" 마커 — 한 줄이라도 걸리면 그 줄부터 끝까지 통째로 데스크 노트다.
// 실사고(2026-07-24, post#923): 재고본에 "편집국장용 메모. ①…④"가 붙었는데, 마지막 줄(④ "감수 필요
// 지점… 부탁드립니다")이 TRAILING_META에 안 걸려 줄 단위 제거가 첫 줄에서 멈췄고 메모 전체가 발행됐다.
const NOTE_BLOCK = /편집(국장|장)?용? ?메모|편집(국장|장)님?께|데스크 (반려|지적|요청)|반려 사유|확인 (못|안) ?한 (것|부분|점)|감수 (필요|부탁|지점)|재확인 부탁|원문 대조|부탁드립니다[.\s]*$|고쳐서 다시|손대지 않았습니다|^[①-⑮].*(확인|출처|감수|메모|반려)/;
// 인용문("…부탁드립니다"라고 말했다)은 기사 문장이다 — 발화 동사가 붙어 있으면 메모로 보지 않는다.
const QUOTED_SPEECH = /라고|말했|밝혔|전했|덧붙였/;
export function cleanDraftBody(md) {
  let lines = String(md ?? "").split("\n");
  // 1) 맨 앞의 '---' 로 프리앰블을 잘라 놓은 경우 — 첫 구분선 앞이 짧은 메타면 통째로 버린다.
  const hr = lines.findIndex((l) => /^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(l));
  if (hr !== -1 && hr <= 6) {
    const head = lines.slice(0, hr).join(" ");
    if (head.length < 200 && META_LINE.test(head)) lines = lines.slice(hr + 1);
  }
  // 2) 남은 앞머리에서 제목·본문이 아닌 메타 문단 줄을 걷어낸다(제목 '#'·볼드 만나면 멈춤).
  while (lines.length) {
    const l = lines[0].trim();
    if (!l) { lines.shift(); continue; }
    if (l.startsWith("#") || l.startsWith("![") || /^\*\*.+\*\*$/.test(l)) break;
    if (META_LINE.test(l)) { lines.shift(); continue; }
    break;
  }
  // 3) 꼬리 편집자 노트 제거 — 기사가 끝나고 기자가 데스크에게 남기는 말이 본문에 붙어 나왔다
  //    (실사고 2026-07-23: "확인 못 한 것 — …", "지식베이스에 갱신해뒀습니다. 발행 전 감수 넘길까요?").
  //    끝에서부터 편집자에게 하는 말로 보이는 문단을 걷어낸다. 진짜 기사 문장을 만나면 멈춘다.
  while (lines.length) {
    const l = lines[lines.length - 1].trim();
    if (!l || /^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(l)) { lines.pop(); continue; }
    if (TRAILING_META.test(l)) { lines.pop(); continue; }
    break;
  }
  // 3.5) 꼬리 메모 블록 절단 — 줄 단위 제거는 마지막 줄이 안 걸리면 그 위 메모가 통째로 살아남는다.
  //      마지막 25줄 안에서 데스크 노트 마커가 보이면 그 줄부터 끝까지 버린다(인용문은 제외).
  for (let i = Math.max(0, lines.length - 25); i < lines.length; i++) {
    const l = lines[i].trim();
    if (l && NOTE_BLOCK.test(l) && !QUOTED_SPEECH.test(l)) {
      lines = lines.slice(0, i);
      while (lines.length && (!lines[lines.length - 1].trim() || /^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(lines[lines.length - 1]))) lines.pop();
      break;
    }
  }
  // 4) '#' 제목이 하나도 없고 첫 줄이 **볼드 제목**이면 진짜 제목으로 승격한다.
  let out = lines.join("\n").trim();
  if (!/^#\s+\S/m.test(out)) {
    const m = out.match(/^\*\*(.+?)\*\*\s*$/m);
    if (m) out = `# ${m[1].trim()}\n\n` + out.replace(m[0], "").trim();
  }
  return out;
}

// 총괄 편집장 — 발행 전 최종 검수. 승인해야만 형에게 출고 카드가 올라간다.
export const CHIEF = process.env.NEWSROOM_CHIEF_SLUG || "chief";
export function parseVerdict(text) {
  const t = String(text || "");
  const m = t.match(/판정\s*[:：]?\s*(승인|반려|approve|reject)/i);
  // 판정 줄이 없으면 본문에서 반려 신호를 찾고, 그래도 없으면 보수적으로 반려(형에게 안 나가는 게 안전).
  const approved = m ? /승인|approve/i.test(m[1]) : /\b승인\b/.test(t) && !/\b반려\b/.test(t);
  const reasons = t.replace(/^.*판정\s*[:：]?\s*(승인|반려|approve|reject).*$/im, "").trim().slice(0, 500);
  return { approved, reasons: reasons || t.trim().slice(0, 500) };
}

// 초고를 편집장에게 넘겨 검수받는다. { approved, reasons, agent } 반환. deps 로 주입 가능(테스트).
// round 는 재고 회차다(0=첫 검수). 회차를 알려주되 기준은 한 톨도 낮추지 않게 못박는다 —
// 안 그러면 "고쳐 왔으니 이만하면 됐다" 로 흐른다(모델은 재제출에 관대해지는 경향이 있다).
export async function editorReview(draft, { deps = {}, now = new Date(), round = 0 } = {}) {
  if (deps.editorReviewImpl) return deps.editorReviewImpl(draft, { round });
  const again = round > 0
    ? `이건 네가 반려한 초고의 ${round}차 재고본이다. 네가 지적한 곳이 실제로 고쳐졌는지 확인해라.\n`
      + `고쳐 왔다는 이유로 기준을 낮추지 마라. 지적이 안 고쳐졌거나 고치면서 새 결함이 생겼으면 다시 반려다.\n`
      + `직전 반려 사유:\n${draft.editorNotes || "(없음)"}\n\n`
    : "";
  const task =
    `아래는 ${draft.desk}부 ${draft.reporter} 기자의 발행 대기 초고다. 최종 검수해라.\n` +
    `너의 반려 기준(편집자 노트 잔존·미확인 수치 단정·제목 부적격·출처 불명·고지 누락·과장)에 하나라도 걸리면 반려다.\n\n` +
    again +
    `제목: ${draft.headline}\n\n본문:\n${draft.body}`;
  const r = await runReporter(CHIEF, task, { deps, now, log: false });
  if (!r.ok) return { approved: false, reasons: `검수 실패: ${r.error}`, agent: "남기훈" };
  const v = parseVerdict(r.output);
  return { ...v, agent: r.reporter || "남기훈" };
}

// 반려된 초고를 기자에게 되돌려 다시 쓰게 한다. 전면 재취재가 아니라 지적된 곳을 고치는 일이다 —
// 통째로 다시 쓰라고 하면 멀쩡하던 문단까지 바뀌어 편집장이 새 결함을 잡는 도돌이표가 된다(실측 아님, 설계 의도).
export async function reviseDraft(draft, review, { deps = {}, now = new Date(), round = 1 } = {}) {
  if (deps.reviseDraftImpl) return deps.reviseDraftImpl(draft, review, { round });
  const task = [
    `네가 쓴 기사가 편집장 ${review.agent || "남기훈"} 에게 반려됐다. ${round}차 재고다.`,
    "",
    `[반려 사유 — 이걸 전부 해소해야 한다]`,
    review.reasons || "(사유 없음)",
    "",
    draft.factcheck ? `[감수 지적 — ${draft.supervisor || "감수자"}]\n${draft.factcheck}\n` : "",
    "[지시]",
    "지적된 곳만 고쳐라. 문제없는 문단까지 새로 쓰지 마라.",
    "근거를 못 대는 수치·주장은 빼거나 '확인되지 않았다'로 낮춰라. 지어내서 메우지 마라.",
    "제목이 지적됐으면 기사 꼴의 제목으로 바꿔라.",
    "",
    "[출력 형식] 반드시 마크다운 '# 제목' 한 줄로 시작하고 그 아래 기사 본문만 써라.",
    "'수정했습니다', '반영했습니다' 같은 데스크에게 하는 말은 절대 넣지 마라 — 그 자체가 재반려 사유다.",
    "",
    "[반려된 원고]",
    draft.body,
  ].filter(Boolean).join("\n");
  return runReporter(draft.slug, task, { deps, now });
}

// 마크다운 초고에서 제목·리드를 뽑는다. 리드는 첫 번째 실문단(제목·이미지·빈 줄 제외).
export function parseDraftBody(md) {
  const { title, body } = splitTitle(md);
  const lead = body
    .split("\n")
    .map((l) => l.trim())
    .find((l) => l && !l.startsWith("#") && !l.startsWith("![") && !l.startsWith(">")) || "";
  return { headline: title, lead };
}

// 본문에서 출처 URL 을 긁는다(마크다운 링크 + 맨몸 URL). 카드 하단 각주로 쓴다.
export function extractSources(md) {
  const urls = new Set();
  for (const m of String(md).matchAll(/https?:\/\/[^\s)\]<>"']+/g)) urls.add(m[0]);
  return [...urls].slice(0, 6);
}

// ① 초고 준비 — 기자 취재 → 감수. 발행하지 않고 draft 객체를 돌려준다.
// 부서 방 하나에 한 스레드로 흐른다: 착수 → 초고 → 감수(→ 나중에 출고 카드까지 같은 스레드).
export async function prepareDraft(desk, topic, { deps = {}, now = new Date() } = {}) {
  const slug = DESKS[desk];
  if (!slug) return { ok: false, error: `모르는 부서: ${desk} (가능: ${Object.keys(DESKS).join(", ")})` };

  const channel = deskChannel(desk);
  const thread = await say(channel, `📋 [${desk}] 취재 착수 — ${topic}`, { deps, ...identityOf(slug) });
  const ts = thread?.ts || null;

  // 기자에게 출력 형식을 못박는다 — 인사말·취재경과 없이 '# 제목' 한 줄로 시작하는 기사 본문만.
  const brief = `${topic}\n\n[출력 형식] 반드시 마크다운 '# 제목' 한 줄로 시작하고, 그 아래 기사 본문만 써라.`
    + ` "취재 마쳤습니다", "기사 씁니다", "아래는 기사" 같은 인사말·취재 경과·메타 멘트는 절대 넣지 마라.`;
  const r = deps.prepareDraftImpl
    ? await deps.prepareDraftImpl({ slug, desk, topic })
    : await runReporter(slug, brief, { deps, now });
  if (!r.ok) { await say(channel, `❌ 취재 실패: ${r.error}`, { thread_ts: ts, deps }); return r; }

  const md = cleanDraftBody(r.output);
  const { headline, lead } = parseDraftBody(md);
  const draft = {
    id: nowId(now), desk, slug, reporter: r.reporter, channel, threadTs: ts,
    headline, lead, body: md, sources: extractSources(md),
    factcheck: null, status: "prepared", createdAt: epochToKst(now.getTime()),
  };

  await say(channel, `✍️ 초고 완료 — “${headline}”`, { thread_ts: ts, deps, ...identityOf(slug) });

  // ② 감수 — 부서에 감수자가 있으면 팩트체크를 받아 카드에 싣는다.
  const supSlug = SUPERVISORS[desk];
  if (supSlug) {
    const task = `아래는 우리 매체 기자의 초고다. 사실관계·수치·용어만 감수해라. 틀린 곳이 있으면 콕 집고,\n`
      + `없으면 "이상 없음"으로 시작해 한두 줄로 끝내라. 문체는 건드리지 마라.\n\n${md}`;
    const fc = deps.factcheckImpl
      ? await deps.factcheckImpl({ supSlug, desk, md })
      : await runAgent(supSlug, task, { deps, log: false, now, grow: false });
    if (fc.ok) {
      draft.factcheck = String(fc.output).trim().slice(0, 600);
      draft.supervisor = fc.agent || supSlug;
      await say(channel, `🔎 감수 — ${draft.factcheck}`, { thread_ts: ts, deps, username: draft.supervisor });
    }
  }

  // ③ 총괄 편집장 최종 검수 — 승인해야만 발행된다.
  // 반려는 끝이 아니다. 실제 편집국에서 데스크 반려는 "다시 써 와"지 "버려"가 아니다(형 지시 2026-07-24).
  // 기자가 지적을 받아 고쳐 오고, 편집장은 기준을 낮추지 않은 채 다시 본다. 승인될 때까지 돈다.
  // 상한을 두는 이유: 같은 지적이 세 번 반복되면 그 원고는 더 돌려도 안 고쳐진다 —
  // 무한히 돌면 기자가 지어내서 메우기 시작하고, 클로드 호출만 계속 태운다.
  let review = await editorReview(draft, { deps, now });
  draft.revisions = 0;
  for (let round = 1; !review.approved && round <= MAX_REVISIONS; round++) {
    await say(channel, `⛔ 반려(${round}차) — 다시 써라\n사유: ${review.reasons}`, { thread_ts: ts, deps, ...identityOf(CHIEF) });
    draft.editorNotes = review.reasons;

    const rw = await reviseDraft(draft, review, { deps, now, round });
    if (!rw.ok) {
      await say(channel, `❌ 재고 실패: ${rw.error}`, { thread_ts: ts, deps, ...identityOf(slug) });
      break;
    }
    // 재고본으로 원고를 통째로 갈아끼운다 — 제목·리드·출처도 같이 바뀌었을 수 있다.
    const rmd = cleanDraftBody(rw.output);
    const rp = parseDraftBody(rmd);
    draft.body = rmd;
    draft.headline = rp.headline;
    draft.lead = rp.lead;
    draft.sources = extractSources(rmd);
    draft.revisions = round;
    await say(channel, `♻️ 재고 ${round}차 제출 — “${draft.headline}”`, { thread_ts: ts, deps, ...identityOf(slug) });

    review = await editorReview(draft, { deps, now, round });
  }

  draft.editorVerdict = review.approved ? "approve" : "reject";
  draft.editorNotes = review.reasons;
  draft.editor = review.agent;
  if (!review.approved) {
    draft.status = "editor_rejected";
    saveDraft(draft);
    await say(
      channel,
      `⛔ 최종 반려 — 재고 ${draft.revisions}차까지 갔지만 기준 미달이라 발행하지 않는다.\n사유: ${review.reasons}`,
      { thread_ts: ts, deps, ...identityOf(CHIEF) },
    );
    return { ok: true, draft, approved: false };
  }
  if (draft.revisions) {
    await say(channel, `✅ 재고 ${draft.revisions}차 만에 통과`, { thread_ts: ts, deps, ...identityOf(CHIEF) });
  }
  // 출고 결정은 편집장이 최종한다(형=회장은 일일이 승인 안 함). 승인 = 발행이다.
  await say(channel, `🟢 승인 → 발행`, { thread_ts: ts, deps, ...identityOf(CHIEF) });

  // ④ 커버 이미지 — 승인된 기사에만 붙인다(반려 기사에 이미지 소모 안 함). NEWSROOM_NO_IMAGE 로 끔.
  if (!process.env.NEWSROOM_NO_IMAGE) {
    try {
      const img = await requestImage({ from: r.reporter, desk, title: headline, brief: lead, deps });
      if (img.ok) { draft.image = { url: img.url, mediaId: img.mediaId, source: img.source }; }
    } catch (e) { await say(channel, `⚠️ 커버 이미지 요청 실패(기사는 진행): ${e.message}`, { thread_ts: ts, deps, ...identityOf(slug) }); }
  }
  return { ok: true, draft, approved: true };
}

// ③ 출고대기 상신 — 카드 게시 + 큐 저장. 승인 대기 상태로 둔다.
// 카드는 그 부서 방의 취재 스레드에 이어 붙인다 — 착수·초고·감수·카드가 한 줄기로 읽힌다.
export async function submitForApproval(draft, { deps = {} } = {}) {
  draft.status = "awaiting";
  saveDraft(draft);
  if (hasSlack()) {
    try {
      const posted = await postMessage(
        {
          channel: draft.channel || deskChannel(draft.desk),
          text: `출고대기: ${draft.headline}`,
          blocks: draftCardBlocks(draft),
          thread_ts: draft.threadTs || null,
          ...identityOf(draft.slug),
        },
        { deps },
      );
      draft.slackTs = posted.ts; draft.slackChannel = posted.channel;
      saveDraft(draft);
      return { ok: true, posted: true, draft };
    } catch (e) {
      console.warn(`⚠️ 출고 카드 게시 실패: ${e.message}`);
    }
  }
  console.log("\n" + renderCardText(draft) + "\n");
  return { ok: true, posted: false, draft };
}

// ④ 발행 — 저장된 초고 그대로 WordPress 에 낸다(승인한 글 = 나가는 글). 재생성하지 않는다.
export async function publishDraft(id, { deps = {}, actor = "형" } = {}) {
  const draft = typeof id === "object" ? id : loadDraft(id);
  if (!draft) return { ok: false, error: `초고 없음: ${id}` };
  if (draft.status === "published") return { ok: false, error: "이미 발행된 초고" };
  if (!hasClient()) return { ok: false, error: "WordPress 자격증명 없음(.env)" };
  // 클로드 토큰(사용량) 소진 상태면 초고가 있어도 발행하지 않는다.
  const usageBlock = guardPublish();
  if (usageBlock) return usageBlock;

  const { title, body } = splitTitle(cleanDraftBody(draft.body));
  // 마지막 방어: 제목이 혼잣말이거나 비었거나(전부 메타라 청소 후 남은 게 없음) 발행을 막는다(사고 재발 방지).
  if (!title.trim() || title.trim().length < 4 || META_LINE.test(title) || !body.trim()) {
    return { ok: false, error: `제목·본문이 기사 꼴이 아니라 발행을 멈췄어("${title.slice(0, 40)}") — 초고를 다시 뽑아줘.` };
  }
  let categories = [];
  try { categories = [await ensureCategory(draft.desk)]; } catch { /* 카테고리 실패해도 발행 */ }
  // 작성자는 계정(회장)이 아니라 담당 기자다 — 위엔 바이라인, 아래엔 사진+소개 박스.
  const content = bylineHtml(draft.reporter) + mdToHtml(body) + authorBoxHtml(getReporter(draft.slug));
  const res = await (deps.createPostImpl || createPost)({
    title, content, status: STATUS, categories,
    ...(draft.image?.mediaId ? { featuredMedia: draft.image.mediaId } : {}),
  });
  const link = res.link || `(#${res.id})`;

  draft.status = "published"; draft.link = link; draft.publishedBy = actor;
  saveDraft(draft);
  // 부서 방의 그 스레드에 결과를 잇고, 공용 피드(#디테일프레스)엔 편집장이 발행 보고를 남긴다.
  await say(draft.channel || deskChannel(draft.desk), `✅ 발행 — ${title}\n${link}`, { thread_ts: draft.threadTs || null, deps, ...identityOf(draft.slug) });
  const feed = PUBLISHED_FEED;
  if (feed && feed !== (draft.channel || deskChannel(draft.desk))) {
    const chief = draft.editor || "남기훈";
    await say(feed, `📰 [${draft.desk}] ${draft.reporter || ""} 기자 기사를 홈에 발행했습니다.\n「${title}」\n${link}`, { deps, ...identityOf(CHIEF) });
  }
  return { ok: true, title, link, draft };
}

export async function rejectDraft(id, { reason = "", actor = "형", deps = {} } = {}) {
  const draft = loadDraft(id);
  if (!draft) return { ok: false, error: `초고 없음: ${id}` };
  draft.status = "rejected"; draft.rejectReason = reason; draft.rejectedBy = actor;
  saveDraft(draft);
  await say(draft.channel || deskChannel(draft.desk), `⛔ 반려 — “${draft.headline}”${reason ? `\n사유: ${reason}` : ""}`, { thread_ts: draft.threadTs || null, deps, ...identityOf(CHIEF) });
  return { ok: true, draft };
}

// 버튼 클릭 라우팅 — Socket Mode 의 interactive payload 를 받아 발행/반려/수정지시로 가른다.
export async function handleAction(payload, { deps = {} } = {}) {
  const action = payload?.actions?.[0];
  if (!action) return { ok: false, error: "액션 없음" };
  const id = action.value;
  const actor = payload?.user?.name || payload?.user?.id || "형";
  if (action.action_id === "publish") return publishDraft(id, { actor, deps });
  if (action.action_id === "reject") return rejectDraft(id, { actor, deps });
  if (action.action_id === "revise") {
    const d = loadDraft(id);
    await say(d?.channel || deskChannel(d?.desk), `📝 수정지시 요청 — 초고 ${id}. 스레드에 지시를 남겨줘.`, { thread_ts: d?.threadTs || null, deps });
    return { ok: true, revise: id };
  }
  return { ok: false, error: `모르는 액션: ${action.action_id}` };
}

// 한 부서에 주제 하나를 통째로 돌린다: 준비 → 편집장 검수 → (승인 시) 발행. CLI/스케줄러 진입점.
// 출고 결정은 편집장이 최종한다 — 승인되면 형 버튼을 기다리지 않고 바로 발행한다.
export async function runDesk(desk, topic, { deps = {}, now = new Date() } = {}) {
  const p = await prepareDraft(desk, topic, { deps, now });
  if (!p.ok) return p;
  if (!p.approved) return { ok: true, approved: false, draft: p.draft }; // 편집장 반려 — 안 나감
  return publishDraft(p.draft, { deps, actor: `편집장 ${p.draft.editor || "남기훈"}` });
}
