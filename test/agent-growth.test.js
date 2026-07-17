// agent-growth 단위 테스트 — 교훈 병합(신뢰도 역학)·프롬프트 주입·지휘자 채용 정규화 검증.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const TMP = mkdtempSync(join(tmpdir(), "agent-growth-"));
process.env.SECRETARY_DIR = TMP;

const G = await import("../src/agent-growth.js");
const C = await import("../src/conductor.js");

test("mergeLessons: 새 교훈 추가 + 재확인 상승 + 낡음 하락/망각", () => {
  const existing = [
    { id: 1, text: "숫자는 한글 발음으로", trust: 0.5, uses: 0, promoted: false },
    { id: 2, text: "낡은 교훈", trust: 0.4, uses: 0, promoted: false },
  ];
  const r = G.mergeLessons(existing, {
    newLessons: ["자막은 안전영역 안에"],
    confirmedIds: [1],
    outdatedIds: [2],
  });
  const a = r.lessons.find((l) => l.id === 1);
  assert.equal(a.trust, 0.65);
  assert.equal(a.uses, 1);
  assert.ok(!r.lessons.find((l) => l.id === 2), "0.4-0.35=0.05 → 바닥 망각");
  assert.equal(r.pruned.length, 1);
  assert.equal(r.fresh.length, 1);
  assert.equal(r.fresh[0].trust, 0.5);
});

test("mergeLessons: 중복 텍스트는 다시 추가 안 됨", () => {
  const existing = [{ id: 1, text: "같은 교훈", trust: 0.5, uses: 0, promoted: false }];
  const r = G.mergeLessons(existing, { newLessons: ["같은 교훈"] });
  assert.equal(r.lessons.length, 1);
  assert.equal(r.fresh.length, 0);
});

test("mergeLessons: 재확인 3회 + 신뢰도 0.8 이상이면 승격 후보", () => {
  let lessons = [{ id: 1, text: "검증된 원칙", trust: 0.5, uses: 0, promoted: false }];
  for (let i = 0; i < 3; i++) {
    const r = G.mergeLessons(lessons, { confirmedIds: [1] });
    lessons = r.lessons;
  }
  const r = G.mergeLessons(lessons, { confirmedIds: [] });
  // 0.5 + 0.15*3 = 0.95, uses 3
  assert.equal(r.promotable.length, 1);
});

test("lessonsForPrompt: 신뢰도순 상위 주입, 없으면 빈 문자열", () => {
  assert.equal(G.lessonsForPrompt("없는-슬러그"), "");
  const dir = join(TMP, "agents", "tester");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "lessons.json"), JSON.stringify([
    { id: 1, text: "낮은 교훈", trust: 0.3, uses: 0 },
    { id: 2, text: "높은 교훈", trust: 0.9, uses: 3 },
  ]));
  const block = G.lessonsForPrompt("tester");
  assert.ok(block.includes("축적한 교훈"));
  assert.ok(block.indexOf("높은 교훈") < block.indexOf("낮은 교훈"), "신뢰도 높은 것이 먼저");
});

test("normalizeTasks: newAgent 채용 제안 보존 + 불완전 제안은 버림", () => {
  const tasks = C.normalizeTasks([
    { id: "t1", role: "builder", task: "설계", newAgent: { slug: "kim-pd", name: "김피디", expertise: "영상 연출" } },
    { id: "t2", role: "scout", task: "조사", newAgent: { slug: "no-name" } },
  ]);
  assert.deepEqual(tasks[0].newAgent, { slug: "kim-pd", name: "김피디", expertise: "영상 연출" });
  assert.equal(tasks[1].newAgent, null);
});
