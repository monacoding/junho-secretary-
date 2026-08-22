// 편집국 지속 루프 단위 테스트 — 부서 순환·기사감 파싱·하루 상한을 슬랙/claude 없이 검증한다.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// 큐·루프 상태를 임시 디렉터리로 격리한다(저장소 오염 방지). import 전에 세팅해야 한다.
process.env.PRESS_DIR = mkdtempSync(join(tmpdir(), "nloop-"));
process.env.NEWSROOM_NO_IMAGE = "1";
const { runCycle, parseAngle, pickDesk, loadDay, saveDay } = await import("../src/newsroom-loop.js");

test("parseAngle: [기사감] 줄을 뽑고, 없음/빈값은 null", () => {
  assert.match(parseAngle("[취재노트]\n어쩌고\n\n[기사감] 한화오션 카타르 LNG선 6척 수주"), /한화오션 카타르/);
  assert.equal(parseAngle("[기사감] 없음"), null);
  assert.equal(parseAngle("[기사감] 없다"), null);
  assert.equal(parseAngle("취재노트만 있고 기사감 줄이 없음"), null);
});

test("pickDesk: cursor 를 돌려 부서를 순환한다", () => {
  const seen = new Set();
  for (let i = 0; i < 4; i++) seen.add(pickDesk({ cursor: i }));
  assert.equal(seen.size, 4, "네 부서를 모두 돈다");
  assert.equal(pickDesk({ cursor: 0 }, "테크·AI"), "테크·AI", "지정 부서가 우선");
});

test("runCycle: 취재 노트를 채널에 올리고, 기사감이 있으면 출고 상신한다", async () => {
  const posts = [];
  const deps = {
    scanImpl: async () => ({ ok: true, output: "[취재노트]\nGTT 로열티 이슈 부각.\n\n[기사감] GTT 로열티 30년 7조원 구조 해설" }),
    // prepareDraft 내부의 기자·감수를 가짜로 막는다.
    prepareDraftImpl: async () => ({ ok: true, reporter: "최도현", output: "# GTT 로열티 7조원\n\n프랑스 GTT에 30년간 7조원을 냈다." }),
    factcheckImpl: async () => ({ ok: true, agent: "정만호", output: "이상 없음." }),
    editorReviewImpl: async () => ({ approved: true, reasons: "이상 없음", agent: "남기훈" }),
    createPostImpl: async ({ title }) => ({ id: 7, link: "https://detail.press/p/7", title }),
  };
  const r = await runCycle({ only: "조선·해양", deps });
  assert.ok(r.ok);
  assert.equal(r.desk, "조선·해양");
  assert.match(r.angle, /GTT 로열티/);
  assert.ok(r.prepared, "출고 카드가 상신돼야 한다");
  assert.equal(r.prepared_today, 1);
});

test("runCycle: 기사감이 '없음'이면 취재 노트만 올리고 상신하지 않는다", async () => {
  const deps = {
    scanImpl: async () => ({ ok: true, output: "[취재노트]\n조용한 하루.\n\n[기사감] 없음" }),
  };
  const r = await runCycle({ only: "산업·글로벌", deps });
  assert.ok(r.ok);
  assert.equal(r.angle, null);
  assert.equal(r.prepared, null);
});

test("하루 상한: target 을 채우면 더는 상신하지 않는다", async () => {
  // 오늘 상태를 상한까지 채워 두고 사이클을 돌리면, 기사감이 있어도 상신하지 않아야 한다.
  const st = loadDay();
  st.prepared = st.target; // 이미 상한 도달
  saveDay(st);
  const deps = {
    scanImpl: async () => ({ ok: true, output: "[기사감] 넘치는 기사감" }),
    prepareDraftImpl: async () => ({ ok: true, reporter: "x", output: "# t\n\n본문" }),
    factcheckImpl: async () => ({ ok: true, output: "ok" }),
    editorReviewImpl: async () => ({ approved: true, reasons: "ok", agent: "남기훈" }),
    createPostImpl: async ({ title }) => ({ id: 9, link: "x", title }),
  };
  const r = await runCycle({ only: "테크·AI", deps });
  assert.ok(r.ok);
  assert.match(r.angle, /넘치는/);
  assert.equal(r.prepared, null, "상한을 넘겨 상신하면 안 된다");
});
