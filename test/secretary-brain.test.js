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
    ["/help", "help"],
  ];
  for (const [text, expect] of cases) {
    const r = await brain.classifyIntent(text, KW);
    assert.equal(r.intent, expect, `"${text}" → ${r.intent} (기대 ${expect})`);
  }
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
