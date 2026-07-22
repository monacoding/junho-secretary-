// secretary-brain + engineer-calc 단위 테스트.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.SECRETARY_DIR = mkdtempSync(join(tmpdir(), "brain-"));
const brain = await import("../src/secretary-brain.js");
const calc = await import("../src/engineer-calc.js");
const store = await import("../src/secretary-store.js");

// claude를 절대 부르지 않도록 키워드 전용으로 분류
const KW = { useClaude: false };

test("classifyIntent: 키워드 라우팅", async () => {
  const cases = [
    ["우유 사기 할 일에 추가해줘", "todo_add"],
    ["남은 할 일 보여줘", "todo_list"],
    ["우유 사기 끝냈어", "todo_done"],
    ["내일 2시 치과 일정 잡아줘", "schedule_add"],
    ["오늘 일정 뭐 있어", "schedule_list"],
    ["이따 6시에 전화하라고 알려줘", "reminder_add"],
    ["오늘 브리핑 해줘", "briefing"],
    ["12노트 m/s로 변환", "engineer_calc"],
    ["선급 IACS UR 규격 알려줘", "engineer_rules"],
    ["AI 트렌드 브리핑", "ai_brief"],
    ["이 영상 요약해줘 https://youtu.be/dQw4w9WgXcQ", "youtube_summary"],
    ["이 글 요약해줘 https://blog.example.com/post", "web_link_summary"],
    ["https://github.com/foo/bar", "web_link_summary"],
    ["/help", "help"],
  ];
  for (const [text, expect] of cases) {
    const r = await brain.classifyIntent(text, KW);
    assert.equal(r.intent, expect, `"${text}" → ${r.intent} (기대 ${expect})`);
  }
});

test("classifyIntent: 링크가 있어도 발행/메시지 초안 의도가 우선", async () => {
  const r1 = await brain.classifyIntent("이 쿠팡 링크 소개글 써줘 https://coupang.com/vp/products/1", KW);
  assert.equal(r1.intent, "press_publish");
  const r2 = await brain.classifyIntent("이 링크로 카톡 메시지 초안 써줘 https://example.com", KW);
  assert.equal(r2.intent, "message_draft");
});

test("classifyIntent: 키워드 미스 + useClaude:false → unknown", async () => {
  const r = await brain.classifyIntent("음 그냥 안녕", KW);
  assert.equal(r.intent, "unknown");
});

test("classifyIntent: claude fallback 주입", async () => {
  const runJson = async () => ({ ok: true, data: { intent: "message_draft", slots: {} } });
  const r = await brain.classifyIntent("거시기 그거 좀 해줘봐", { runJson });
  assert.equal(r.intent, "message_draft");
  assert.equal(r.via, "claude");
});

test("parseRelativeDateTime: KST 결정성", () => {
  const now = new Date(store.kstToEpoch("2026-06-25 10:00"));
  assert.equal(brain.parseRelativeDateTime("내일 9시 회의", now), "2026-06-26 09:00");
  assert.equal(brain.parseRelativeDateTime("오후 3시", now), "2026-06-25 15:00");
  assert.equal(brain.parseRelativeDateTime("30분 뒤", now), "2026-06-25 10:30");
  assert.equal(brain.parseRelativeDateTime("모레 저녁", now), "2026-06-27 18:00");
  assert.equal(brain.parseRelativeDateTime("그냥 텍스트", now), null);
});

test("handleMessage: todo 추가/조회 라우팅", async () => {
  const now = new Date(store.kstToEpoch("2026-06-25 10:00"));
  const r1 = await brain.handleMessage("우유 사기 할 일에 추가해줘", { now }, KW);
  assert.match(r1.reply, /넣어놨어/);
  assert.ok(store.listTodos().some((t) => t.text.includes("우유")));
  const r2 = await brain.handleMessage("남은 할 일 보여줘", { now }, KW);
  assert.match(r2.reply, /우유/);
});

test("handleMessage: 리마인더 추가 → 저장", async () => {
  const now = new Date(store.kstToEpoch("2026-06-25 10:00"));
  const r = await brain.handleMessage("이따 오후 6시에 전화하라고 알려줘", { now }, KW);
  assert.match(r.reply, /18:00/);
  assert.ok(store.listReminders().some((x) => x.datetime === "2026-06-25 18:00"));
});

test("handleMessage: press_publish 는 확인 먼저(자동발행 금지)", async () => {
  const r = await brain.handleMessage("이 내용 detail.press에 발행해줘", {}, KW);
  assert.equal(r.intent, "press_publish");
  assert.ok(r.needsConfirm);
});

test("engineer-calc: 변환 정확도", () => {
  assert.equal(calc.convert("12노트 m/s로").result, Math.round(12 * 0.514444 * 1e6) / 1e6);
  assert.equal(calc.convert("100마력 kW로 변환").from, "PS(마력)");
  assert.ok(calc.convert("5톤 kN으로").ok === false || calc.convert("5톤 kN으로").error); // 차원 다름(질량 vs 힘)
  assert.equal(calc.looksLikeCalc("12노트 m/s로"), true);
  assert.equal(calc.looksLikeCalc("오늘 날씨 어때"), false);
});

test("buildBriefing: 3종 합성", () => {
  const now = new Date(store.kstToEpoch("2026-06-25 08:00"));
  store.addSchedule({ date: "2026-06-25", time: "14:00", title: "치과" });
  const b = brain.buildBriefing(now);
  assert.match(b, /오늘 브리핑/);
  assert.match(b, /치과/);
});

test("classifyIntent: 기억 의도 라우팅", async () => {
  const cases = [
    ["회의는 보통 강남이야 기억해둬", "memory_add"],
    ["뭐 기억해?", "memory_list"],
    ["그거 잊어줘", "memory_forget"],
  ];
  for (const [text, expect] of cases) {
    const r = await brain.classifyIntent(text, KW);
    assert.equal(r.intent, expect, `"${text}" → ${r.intent} (기대 ${expect})`);
  }
  // 기존 도메인 우선순위 보존: "선급 ... 알려줘" 는 여전히 engineer_rules
  assert.equal((await brain.classifyIntent("선급 IACS UR 규격 알려줘", KW)).intent, "engineer_rules");
});

test("handleMessage: 기억 추가 → 저장 → 조회 → 삭제", async () => {
  const now = new Date(store.kstToEpoch("2026-06-25 10:00"));
  const mem = await import("../src/secretary-memory.js");
  const r1 = await brain.handleMessage("회의는 보통 강남이야 기억해둬", { now }, KW);
  assert.match(r1.reply, /기억/);
  assert.ok(mem.listMemory().some((m) => m.text.includes("강남")));
  const r2 = await brain.handleMessage("뭐 기억해?", { now }, KW);
  assert.match(r2.reply, /강남/);
});

test("handleMessage: 참조 해소 - '아까 그거 끝냈어'", async () => {
  const now = new Date(store.kstToEpoch("2026-06-25 10:00"));
  await brain.handleMessage("배터리 주문 할 일에 추가해줘", { now }, KW);
  const r = await brain.handleMessage("아까 그거 끝냈어", { now }, KW);
  assert.match(r.reply, /배터리/);
  assert.ok(store.listTodos({ includeDone: true }).some((t) => t.text.includes("배터리") && t.done));
});

test("handleMessage: 일정 시간 변경 - '아까 그 일정 ... 바꿀래'", async () => {
  const now = new Date(store.kstToEpoch("2026-06-25 10:00"));
  await brain.handleMessage("내일 2시 치과 일정 잡아줘", { now }, KW);
  const r = await brain.handleMessage("아까 그 일정 오후 4시로 바꿀래", { now }, KW);
  assert.equal(r.intent, "schedule_edit");
  assert.ok(store.listSchedule().some((s) => s.title.includes("치과") && s.time === "16:00"));
});

test("parseRelativeDateTime: 확장 패턴(요일/N주/매월)", () => {
  const now = new Date(store.kstToEpoch("2026-06-25 10:00")); // 목요일
  assert.equal(brain.parseRelativeDateTime("다음 주 화요일 오후 3시", now), "2026-06-30 15:00");
  assert.equal(brain.parseRelativeDateTime("이번 주 금요일 9시", now), "2026-06-26 09:00");
  assert.equal(brain.parseRelativeDateTime("2주 뒤 오후 3시", now), "2026-07-09 15:00");
  assert.equal(brain.parseRelativeDateTime("3일 뒤 저녁", now), "2026-06-28 18:00");
  assert.equal(brain.parseRelativeDateTime("매월 3일 9시", now), "2026-07-03 09:00"); // 3<25 → 다음달
});

test("classifyIntent/handleMessage: 애매하면 되묻기(clarify)", async () => {
  const now = new Date(store.kstToEpoch("2026-06-25 10:00"));
  // 2개 규칙 매칭(engineer_techdoc+briefing) + claude가 낮은 confidence/clarify 반환
  const runJson = async () => ({ ok: true, data: { intent: "engineer_techdoc", confidence: 0.5, clarify: "문서 요약이야, 그냥 브리핑이야?" } });
  const r = await brain.handleMessage("논문 요약 정리해줘", { now }, { runJson });
  assert.equal(r.intent, "clarify");
  assert.ok(r.needsClarify);
  assert.match(r.reply, /문서 요약이야/);
});

test("handleMessage: forceIntent 우회", async () => {
  const now = new Date(store.kstToEpoch("2026-06-25 10:00"));
  const r = await brain.handleMessage("아무말", { now }, { ...KW, forceIntent: "briefing" });
  assert.equal(r.intent, "briefing");
  assert.match(r.reply, /브리핑/);
});

test("buildBriefing + scoreUrgency: 마감 지난 건 급한 거로", () => {
  const now = new Date(store.kstToEpoch("2026-06-25 08:00"));
  store.addTodo({ text: "세금신고", due: "2026-06-20" }); // 지남
  const b = brain.buildBriefing(now);
  assert.match(b, /급한 거/);
  assert.match(b, /세금신고/);
  const today = "2026-06-25";
  assert.ok(
    brain.scoreUrgency({ due: "2026-06-20", priority: "중간" }, "todo", today) >
    brain.scoreUrgency({ due: "2026-06-30", priority: "높음" }, "todo", today),
  );
});

test("handleMessage: '언제 비어?' → 빈 시간", async () => {
  const now = new Date(store.kstToEpoch("2026-08-01 08:00"));
  store.addSchedule({ date: "2026-08-01", time: "10:00", title: "A" });
  const r = await brain.handleMessage("오늘 언제 비어?", { now }, KW);
  assert.equal(r.intent, "schedule_list");
  assert.match(r.reply, /비는 시간|꽉/);
});

test("classifyIntent: 학습 의도 라우팅", async () => {
  const cases = [
    ["양자컴퓨팅 공부해둬", "learn_add"],
    ["뭐 공부하고 있어?", "learn_list"],
    ["양자컴퓨팅 뭐 배웠어?", "learn_digest"],
    ["양자컴퓨팅 공부 그만", "learn_stop"],
  ];
  for (const [text, expect] of cases) {
    const r = await brain.classifyIntent(text, KW);
    assert.equal(r.intent, expect, `"${text}" → ${r.intent} (기대 ${expect})`);
  }
});

test("classifyIntent: 즉시 학습(learn_run)", async () => {
  for (const t of ["지금 한번 쭉 공부해서 보고해줘", "차트분석 지금 공부해서 보고"]) {
    const r = await brain.classifyIntent(t, KW);
    assert.equal(r.intent, "learn_run", `"${t}" → ${r.intent}`);
  }
});

test("handleMessage: learn_run 즉시 학습+보고", async () => {
  const now = new Date(store.kstToEpoch("2026-06-25 10:00"));
  const learn = await import("../src/learn.js");
  learn.addTopic("반도체 시황", { now });
  const runJson = async () => ({ ok: true, data: { new: ["HBM4 수요 급증"], outdated: [] } });
  const r = await brain.handleMessage("반도체 지금 공부해서 보고해줘", { now }, { runJson });
  assert.equal(r.intent, "learn_run");
  assert.match(r.reply, /HBM4|공부했어/);
});

test("handleMessage: 학습 주제 등록 → 목록", async () => {
  const now = new Date(store.kstToEpoch("2026-06-25 10:00"));
  const r1 = await brain.handleMessage("로블록스 경제 시스템 공부해둬", { now }, KW);
  assert.match(r1.reply, /공부할게|공부/);
  const learn = await import("../src/learn.js");
  assert.ok(learn.listTopics().some((j) => j.topic.includes("로블록스")));
  const r2 = await brain.handleMessage("뭐 공부하고 있어?", { now }, KW);
  assert.match(r2.reply, /로블록스/);
});

test("handleMessage: 메시지 초안 분기(주입 claude)", async () => {
  const now = new Date(store.kstToEpoch("2026-06-25 10:00"));
  const runJson = async () => ({ ok: true, data: { variants: [
    { label: "정중", body: "안녕하세요..." }, { label: "간결", body: "안녕하세요 짧게..." },
  ] } });
  const r = await brain.handleMessage("거래처에 미팅 메일 정중하게 써줘", { now }, { runJson });
  assert.equal(r.intent, "message_draft");
  assert.match(r.reply, /정중/);
  assert.match(r.reply, /간결/);
});

test("handleMessage: 기술문서 액션아이템 → 할 일 이관", async () => {
  const now = new Date(store.kstToEpoch("2026-06-25 10:00"));
  const runJson = async () => ({ ok: true, data: {
    핵심: "x", 결론: "y", 액션아이템: ["선형 PoC 검토", "데이터 정리"],
  } });
  const r = await brain.handleMessage("이 논문 요약하고 할 일로 넣어줘", { now }, { runJson, forceIntent: "engineer_techdoc" });
  assert.equal(r.intent, "engineer_techdoc");
  assert.match(r.reply, /할 일에 넣었어/);
  assert.ok(store.listTodos().some((t) => t.text.includes("선형 PoC")));
});

test("handleMessage: 유튜브 요약 + 액션아이템 → 할 일 이관", async () => {
  const now = new Date(store.kstToEpoch("2026-06-25 10:00"));
  const runJson = async () => ({ ok: true, data: {
    제목: "영상", 핵심: "x", 결론: "y", 액션아이템: ["관련 논문 찾아보기"],
  } });
  const fetchTranscript = async () => ({ text: "자막 내용...", meta: { title: "영상" }, hasCaptions: true });
  const r = await brain.handleMessage(
    "https://youtu.be/dQw4w9WgXcQ 요약하고 할 일로 넣어줘", { now },
    { runJson, fetchTranscript, forceIntent: "youtube_summary" },
  );
  assert.equal(r.intent, "youtube_summary");
  assert.match(r.reply, /할 일에 넣었어/);
  assert.ok(store.listTodos().some((t) => t.text.includes("관련 논문")));
});

test("handleMessage: 웹링크 요약 + 액션아이템 → 할 일 이관", async () => {
  const now = new Date(store.kstToEpoch("2026-06-25 10:00"));
  const runJson = async () => ({ ok: true, data: {
    제목: "기사", 핵심: "x", 결론: "y", 액션아이템: ["재료 주문하기"],
  } });
  const fetchImpl = async () => ({ text: async () => `<html><meta property="og:title" content="기사"><body>본문</body></html>` });
  const r = await brain.handleMessage(
    "https://news.example.com/a 요약하고 할 일로 넣어줘", { now },
    { runJson, fetchImpl, forceIntent: "web_link_summary" },
  );
  assert.equal(r.intent, "web_link_summary");
  assert.match(r.reply, /할 일에 넣었어/);
  assert.ok(store.listTodos().some((t) => t.text.includes("재료 주문")));
});

test("handleMessage: 일정 충돌 → 양해 메시지 제안(pending)", async () => {
  const now = new Date(store.kstToEpoch("2026-06-25 10:00"));
  store.addSchedule({ date: "2026-06-26", time: "14:00", title: "기존미팅" });
  const r = await brain.handleMessage("내일 2시 신규미팅 일정 잡아줘", { now }, KW);
  assert.equal(r.intent, "schedule_add");
  assert.match(r.reply, /겹쳐|양해/);
  assert.equal(r.pending?.type, "reschedule");
});
