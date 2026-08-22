// 편집국 흐름 단위 테스트 — 초고 파싱·출고 카드·승인 발행·버튼 라우팅을 슬랙/발행 없이 검증한다.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// 큐를 임시 디렉터리로 격리한다 — 테스트가 저장소 안 press/queue 를 더럽히면 안 된다.
// newsroom.js 는 PRESS_DIR 을 매 호출 읽으므로, import 전에 세팅하면 큐가 여기로 간다.
process.env.PRESS_DIR = mkdtempSync(join(tmpdir(), "newsroom-"));
process.env.NEWSROOM_NO_IMAGE = "1"; // 테스트는 이미지 네트워크 안 탐
import { draftCardBlocks, renderCardText } from "../src/slack.js";
import { parseDraftBody, extractSources, handleAction, SUPERVISORS } from "../src/newsroom.js";

const SAMPLE = `# 한화오션, 양밍해운 컨테이너선 6척 수주…'1조8000억' 규모

한화오션이 대만 양밍해운으로부터 6척을 수주했다. 규모는 약 1조8000억원이다.

계약은 거제조선소에서 건조한다. 출처: https://splash247.com/a 및 https://theguru.co.kr/b`;

test("parseDraftBody: 제목은 첫 h1, 리드는 첫 실문단", () => {
  const { headline, lead } = parseDraftBody(SAMPLE);
  assert.match(headline, /한화오션/);
  assert.ok(!headline.startsWith("#"), "제목에 # 마크가 남으면 안 된다");
  assert.match(lead, /6척을 수주했다/);
  assert.ok(!lead.startsWith("#"));
});

test("extractSources: 본문의 URL 을 중복 없이 걷는다", () => {
  const src = extractSources(SAMPLE);
  assert.deepEqual(src, ["https://splash247.com/a", "https://theguru.co.kr/b"]);
});

test("draftCardBlocks: 헤더·버튼 세 개·draft id 를 담는다", () => {
  const blocks = draftCardBlocks({ id: "X1", desk: "조선·해양", reporter: "최도현", headline: "제목", lead: "리드", sources: ["https://a/b"] });
  assert.equal(blocks[0].type, "header");
  const actions = blocks.find((b) => b.type === "actions");
  assert.equal(actions.block_id, "draft:X1");
  const ids = actions.elements.map((e) => e.action_id);
  assert.deepEqual(ids, ["publish", "reject", "revise"]);
  // 버튼 value 로 초고 id 를 되찾을 수 있어야 클릭이 어떤 글인지 안다.
  assert.ok(actions.elements.every((e) => e.value === "X1"));
});

test("draftCardBlocks: 긴 제목·리드가 슬랙 한도 안으로 잘린다", () => {
  const long = "가".repeat(5000);
  const blocks = draftCardBlocks({ id: "X", headline: long, lead: long });
  assert.ok(blocks[0].text.text.length <= 150, "header plain_text 는 150자 한도");
  const lead = blocks.find((b) => b.type === "section" && b.text?.text?.startsWith("가"));
  assert.ok(lead.text.text.length <= 3000, "section text 는 3000자 한도");
});

test("renderCardText: 제목·기자·감수·출처·버튼 줄을 그린다", () => {
  const t = renderCardText({ desk: "조선·해양", reporter: "최도현", headline: "제목", lead: "리드", factcheck: "이상 없음", sources: ["https://a/b"] });
  assert.match(t, /출고대기 · 조선·해양/);
  assert.match(t, /제목/);
  assert.match(t, /\[감수\] 이상 없음/);
  assert.match(t, /\[1\] https:\/\/a\/b/);
  assert.match(t, /발행.*반려.*수정지시/);
});

test("handleAction: 발행 버튼은 그 id 로 publishDraft 를 부른다", async () => {
  const calls = [];
  // publishDraft 는 loadDraft 로 큐를 읽는데, 여기선 존재하지 않는 id 라 실패가 정상이다.
  // 라우팅이 올바른 액션·id·actor 로 갈렸는지만 본다.
  const payload = { user: { name: "형" }, actions: [{ action_id: "publish", value: "NOPE-1" }] };
  const r = await handleAction(payload);
  assert.equal(r.ok, false);
  assert.match(r.error, /초고 없음: NOPE-1/);
});

test("handleAction: 모르는 액션은 조용히 거른다", async () => {
  const r = await handleAction({ actions: [{ action_id: "dance", value: "1" }] });
  assert.equal(r.ok, false);
  assert.match(r.error, /모르는 액션/);
});

test("prepareDraft→submit→publish 전 과정을 주입으로 태운다", async () => {
  // 실제 claude·슬랙·워드프레스를 타지 않고, deps 주입으로 각 경계를 가짜로 막아
  // 흐름(준비→감수→상신→발행)이 이어지는지만 검증한다.
  const { prepareDraft, submitForApproval, publishDraft } = await import("../src/newsroom.js");
  const deps = {
    prepareDraftImpl: async () => ({ ok: true, reporter: "최도현", output: SAMPLE }),
    factcheckImpl: async () => ({ ok: true, agent: "정만호", output: "이상 없음." }),
    editorReviewImpl: async () => ({ approved: true, reasons: "이상 없음", agent: "남기훈" }),
    createPostImpl: async ({ title }) => ({ id: 999, link: "https://detail.press/p/999", title }),
  };
  const p = await prepareDraft("조선·해양", "양밍 6척", { deps });
  assert.ok(p.ok);
  assert.match(p.draft.headline, /한화오션/);
  assert.equal(p.draft.factcheck, "이상 없음.");
  assert.equal(p.draft.supervisor, "정만호");

  const s = await submitForApproval(p.draft, { deps });
  assert.ok(s.ok);
  assert.equal(s.draft.status, "awaiting");

  const pub = await publishDraft(s.draft.id, { deps, actor: "형" });
  assert.ok(pub.ok, pub.error);
  assert.equal(pub.link, "https://detail.press/p/999");
  // 승인한 초고 = 나가는 글. 저장된 body 의 제목이 그대로 발행돼야 한다.
  assert.match(pub.title, /한화오션/);
});

test("SUPERVISORS: 조선은 정만호, 산업은 이하늘이 감수한다", () => {
  assert.equal(SUPERVISORS["조선·해양"], "jung-man-ho");
  assert.equal(SUPERVISORS["산업·글로벌"], "lee-haneul");
});

// ── 부서별 채널 라우팅 ──────────────────────────────────────────────────────
// 형이 "카테고리별로 방을 나눠 정리" 를 원해서, 한 부서의 흐름은 제 방 한 스레드에 모인다.
import { deskChannel, DESK_CHANNELS } from "../src/slack.js";

test("deskChannel: 부서마다 제 방으로, 모르는 부서는 공용 피드로", () => {
  assert.equal(deskChannel("조선·해양"), "조선해양-최도현");
  assert.equal(deskChannel("테크·AI"), "테크ai-오윤성");
  assert.equal(deskChannel("쇼핑"), "쇼핑-최수진");
  // 채널명에 가운뎃점·공백·대문자가 있으면 Slack 이 거부한다.
  for (const ch of Object.values(DESK_CHANNELS)) {
    assert.ok(!/[·\s.]/.test(ch) && ch === ch.toLowerCase(), `채널명 규칙 위반: ${ch}`);
  }
  // 등록 안 된 부서는 공용 피드로 떨어져야(방 안 만든 초기) 메시지가 유실되지 않는다.
  assert.ok(deskChannel("없는부서"));
});

test("prepareDraft 는 부서 방에 스레드를 열고 draft 에 채널·threadTs 를 싣는다", async () => {
  const { prepareDraft } = await import("../src/newsroom.js");
  const posted = [];
  const deps = {
    prepareDraftImpl: async () => ({ ok: true, reporter: "최도현", output: SAMPLE }),
    factcheckImpl: async () => ({ ok: true, agent: "정만호", output: "이상 없음." }),
    editorReviewImpl: async () => ({ approved: true, reasons: "이상 없음", agent: "남기훈" }),
  };
  // 슬랙 없이도 흐름이 도므로(콘솔 폴백), 여기선 draft 에 채널이 박혔는지만 본다.
  const p = await prepareDraft("조선·해양", "양밍 6척", { deps });
  assert.ok(p.ok);
  assert.equal(p.draft.channel, "조선해양-최도현");
});

// ── 기자 혼잣말이 제목으로 새는 사고 방지 (2026-07-23 실제 사고) ──────────────
import { cleanDraftBody } from "../src/newsroom.js";

const LEAKED = `GTT 로열티 구조 취재 마쳤습니다. 국정감사 자료, 공정위 제재 이력까지 확인해서 기사 씁니다.

---

**GTT, HD현대삼호 LNG선 2척 화물탱크 설계 수주…척당 로열티 '100억대'는 여전**

프랑스 LNG 화물창 기술업체 GTT가 앙골라 국영 에너지기업 소난골이 발주한 2척의 설계를 수주했다.`;

test("cleanDraftBody: 앞머리 취재 멘트 + 구분선을 걷어내고 볼드 제목을 진짜 제목으로 올린다", () => {
  const cleaned = cleanDraftBody(LEAKED);
  const { headline, lead } = parseDraftBody(cleaned);
  assert.ok(!/취재 마쳤습니다|기사 씁니다/.test(headline), `혼잣말이 제목에 남았다: ${headline}`);
  assert.match(headline, /GTT, HD현대삼호 LNG선 2척/);
  assert.match(lead, /프랑스 LNG 화물창/);
});

test("cleanDraftBody: 이미 '# 제목'으로 시작하는 정상 원고는 안 건드린다", () => {
  const clean = `# 정상 제목\n\n본문 첫 문단.`;
  assert.equal(cleanDraftBody(clean), clean);
});

// ── 꼬리 데스크 메모 블록이 통째로 발행된 사고 방지 (2026-07-24 실제 사고, post#923) ──
const TAIL_MEMO = `# LG에너지솔루션, 혼다 JV는 세일앤리스백

혼다 건은 다르다. 회사 측이 밝힌 매각 사유는 유동성 확보뿐이다.

파트너사별 EV 전략 후퇴 폭에 달려 있다는 게 업계 시각이다.

---

지적된 문장 하나만 고쳤습니다 — 다른 문단은 손대지 않았습니다.

편집국장용 메모.
① 확인된 사실과 출처: 공시일 2025-12-24(뉴스핌).
② 확인 못 한 것: 장부가액 기준일 — 원문 대조를 한 번 더 부탁드립니다.
③ 국내 보도 검색 결과: 다수 보도 확인, 단독 요소 없음.
④ 감수 필요 지점: 전자신문 원문 재확인 부탁드립니다.`;

test("cleanDraftBody: 재고본 회신·편집국장용 메모 블록을 통째로 걷어낸다", () => {
  const cleaned = cleanDraftBody(TAIL_MEMO);
  assert.ok(!/편집국장용 메모|확인 못 한|부탁드립니다|손대지 않았습니다/.test(cleaned), `메모가 남았다: ${cleaned.slice(-200)}`);
  assert.match(cleaned, /업계 시각이다\.$/, "진짜 마지막 문장이 잘려나갔다");
});

test("cleanDraftBody: 인용문 속 '부탁드립니다'는 기사 문장이라 안 지운다", () => {
  const quoted = `# 제목\n\n본문이다.\n\n회사 관계자는 "협조를 부탁드립니다"라고 말했다.`;
  assert.equal(cleanDraftBody(quoted), quoted);
});

test("publishDraft: 제목이 취재 멘트면 발행을 막는다", async () => {
  const { publishDraft, saveDraft } = await import("../src/newsroom.js");
  // '#' 제목 없이 혼잣말만 있는 초고 — cleanDraftBody 로도 제목이 못 살아나는 최악의 경우.
  saveDraft({ id: "META-1", desk: "조선·해양", body: "리서치 자료 확인했습니다. 곧 기사 작성하겠습니다." });
  const r = await publishDraft("META-1", { deps: { createPostImpl: async () => ({ id: 1, link: "x" }) } });
  assert.equal(r.ok, false);
  assert.match(r.error, /취재 멘트|멈췄/);
});

// ── 총괄 편집장 검수 게이트 (형 요청 2026-07-23) ─────────────────────────────
import { parseVerdict, runDesk, editorReview } from "../src/newsroom.js";

test("parseVerdict: 판정 줄에서 승인/반려를 읽는다", () => {
  assert.equal(parseVerdict("판정: 승인\n이상 없음").approved, true);
  assert.equal(parseVerdict("판정: 반려\n미확인 수치 단정").approved, false);
  // 판정 줄이 아예 없으면 보수적으로 반려(형에게 안 나가는 게 안전).
  assert.equal(parseVerdict("그냥 잡담").approved, false);
});

// 반려는 끝이 아니라 "다시 써 와"다 — 끝까지 못 고치면 그때 접는다(형 지시 2026-07-24).
test("runDesk: 끝내 못 고치면 재고 상한까지 돌고 최종 반려한다", async () => {
  let reviews = 0, revisions = 0;
  const deps = {
    prepareDraftImpl: async () => ({ ok: true, reporter: "최도현", output: SAMPLE }),
    factcheckImpl: async () => ({ ok: true, agent: "정만호", output: "이상 없음." }),
    editorReviewImpl: async () => { reviews++; return { approved: false, reasons: "편집자 노트가 본문에 남음", agent: "남기훈" }; },
    reviseDraftImpl: async () => { revisions++; return { ok: true, reporter: "최도현", output: SAMPLE }; },
  };
  const r = await runDesk("조선·해양", "양밍 6척", { deps });
  assert.ok(r.ok);
  assert.equal(r.approved, false, "끝내 기준 미달이면 발행하지 않는다");
  assert.equal(r.draft.status, "editor_rejected");
  assert.equal(r.draft.editorNotes, "편집자 노트가 본문에 남음");
  // 첫 검수 1회 + 재고본 검수 3회. 무한히 돌면 기자가 지어내서 메우고 호출만 태운다.
  assert.equal(revisions, 3, "상한(3회)까지는 다시 쓰게 한다");
  assert.equal(reviews, 4, "재고본은 매번 다시 검수받는다");
  assert.equal(r.draft.revisions, 3);
});

test("runDesk: 반려돼도 고쳐 오면 발행한다", async () => {
  let n = 0;
  const deps = {
    prepareDraftImpl: async () => ({ ok: true, reporter: "최도현", output: SAMPLE }),
    factcheckImpl: async () => ({ ok: true, agent: "정만호", output: "이상 없음." }),
    // 첫 검수만 반려, 재고본은 통과.
    editorReviewImpl: async () => (++n === 1
      ? { approved: false, reasons: "제목이 기사 꼴이 아님", agent: "남기훈" }
      : { approved: true, reasons: "이상 없음", agent: "남기훈" }),
    reviseDraftImpl: async () => ({ ok: true, reporter: "최도현", output: SAMPLE }),
    createPostImpl: async ({ title }) => ({ id: 43, link: "https://detail.press/p/43", title }),
  };
  const r = await runDesk("조선·해양", "양밍 6척", { deps });
  assert.ok(r.ok, r.error);
  assert.equal(r.draft.status, "published", "고쳐 왔으면 나간다");
  assert.equal(r.draft.revisions, 1, "재고 1차 만에 통과");
});

// 재고본이라고 봐주면 "이만하면 됐다"로 흐른다 — 회차를 알려주되 기준은 그대로여야 한다.
test("editorReview: 재고본 검수엔 직전 반려 사유와 '기준 낮추지 마라'가 실린다", async () => {
  let prompt = "";
  const draft = { desk: "조선·해양", reporter: "최도현", headline: "제목", body: "본문", editorNotes: "출처 불명" };
  await editorReview(draft, {
    round: 2,
    deps: { runText: async (p) => { prompt = p; return { ok: true, out: "판정: 반려\n그대로다" }; } },
  });
  assert.ok(prompt.includes("2차 재고본"), "몇 번째 재고인지 알려야 한다");
  assert.ok(prompt.includes("출처 불명"), "직전 반려 사유를 다시 물려줘야 확인이 된다");
  assert.ok(prompt.includes("기준을 낮추지 마라"));
});

test("runDesk: 편집장이 승인하면 곧바로 발행한다(형 버튼 없음)", async () => {
  const deps = {
    prepareDraftImpl: async () => ({ ok: true, reporter: "최도현", output: SAMPLE }),
    factcheckImpl: async () => ({ ok: true, agent: "정만호", output: "이상 없음." }),
    editorReviewImpl: async () => ({ approved: true, reasons: "이상 없음", agent: "남기훈" }),
    createPostImpl: async ({ title }) => ({ id: 42, link: "https://detail.press/p/42", title }),
  };
  const r = await runDesk("조선·해양", "양밍 6척", { deps });
  assert.ok(r.ok, r.error);
  assert.equal(r.draft.status, "published", "편집장 승인=발행");
  assert.equal(r.link, "https://detail.press/p/42");
});

test("cleanDraftBody: 기사 끝의 편집자 노트(확인 못 한 것/감수 넘길까요)를 잘라낸다", () => {
  const md = `# GTT, HD현대삼호 LNG선 2척 수주

프랑스 GTT가 소난골 발주 2척의 화물창 설계를 수주했다.

한국 조선 3사가 GTT에 낸 로열티는 30년간 7조4097억원이다.

확인 못 한 것 — 설계 계약 금액(미공개), 본 선박 선가(별도 공시 미확인). 숫자로 쓰지 않았습니다.
지식베이스에 로열티 수치를 갱신해뒀습니다. 발행 전 감수 넘길까요?`;
  const out = cleanDraftBody(md);
  assert.ok(!/확인 못 한 것|갱신해|감수 넘길까요/.test(out), "편집자 노트가 남았다");
  assert.match(out, /7조4097억원이다\.$/, "진짜 마지막 기사 문장은 보존");
});

// ── 기자 저자 박스 (형 요청 2026-07-23) ─────────────────────────────────────
import { authorBoxHtml, hasAuthorBox, bylineHtml } from "../src/press-agents.js";

test("authorBoxHtml: 사진 + 이름만(소개·직함 없음), 이름 없으면 빈 문자열", () => {
  const box = authorBoxHtml({ name: "최도현", title: "조선·해양부 기자", bio: "야드를 아는 기자.", avatarUrl: "https://x/a.jpg" });
  assert.match(box, /dp-author/);
  assert.match(box, /최도현/);
  assert.match(box, /<img[^>]+a\.jpg/);
  // 형 요청으로 직함·소개는 빼고 이름만.
  assert.ok(!box.includes("조선·해양부 기자"), "부서 직함은 빼야 한다");
  assert.ok(!box.includes("야드를 아는 기자"), "소개는 빼야 한다");
  assert.ok(hasAuthorBox(box));
  assert.equal(authorBoxHtml(null), "");
  assert.equal(authorBoxHtml({}), "");
});

test("authorBoxHtml: 사진이 없어도 이름은 나온다", () => {
  const box = authorBoxHtml({ name: "오윤성", bio: "AI 담당" });
  assert.match(box, /오윤성/);
  assert.ok(!box.includes("<img"), "사진 없으면 img 없음");
  assert.ok(!box.includes("AI 담당"), "소개는 빼야 한다");
});

test("hasAuthorBox: 중복 소급 방지", () => {
  assert.equal(hasAuthorBox('<div class="dp-author">...</div>'), true);
  assert.equal(hasAuthorBox("<p>본문</p>"), false);
});

// STYLEBOOK.md 는 "모든 기자가 공유하는 규범"이라고 써 놓고 정작 어디서도 안 읽혔다
// (실측 2026-07-24: src/ 전체에 참조 0건). 매체 노선이 바뀔 때마다 AGENT.md 여덟 개를
// 고칠 수는 없으므로, 공통 준칙은 한 곳에 두고 모두가 읽어야 한다.
test("편집국 준칙이 기자 프롬프트에 실제로 실린다", async () => {
  const { stylebook, runReporter } = await import("../src/press-agents.js");
  const book = stylebook();
  assert.ok(book.length > 500, "STYLEBOOK.md 를 읽어와야 한다");
  assert.ok(book.includes("매체 노선"), "발행인이 확정한 노선이 준칙에 있어야 한다");

  let system = "";
  await runReporter("shipbuilding", "테스트", {
    log: false,
    deps: { runText: async (_p, opts) => { system = opts.appendSystemPrompt || ""; return { ok: true, out: "# 제목\n\n본문" }; } },
  });
  assert.ok(system.includes("매체 노선"), "기자 시스템 프롬프트에 준칙이 들어가야 한다");
  // 순서가 중요하다 — 먼저 매체를 알고 그다음 자기 역할을 안다.
  assert.ok(system.indexOf("매체 노선") < system.indexOf("최도현"), "준칙이 페르소나보다 앞이다");
});
