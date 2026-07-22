// learn(지속 학습 엔진) 단위 테스트 — 주제 등록/학습 사이클/증류/조회. claude 주입.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const TMP = mkdtempSync(join(tmpdir(), "learn-"));
process.env.SECRETARY_DIR = TMP;
const L = await import("../src/learn.js");
const S = await import("../src/secretary-store.js");

const NOW = new Date(S.kstToEpoch("2026-06-27 10:00"));

test("addTopic → list/get, 중복 방지", () => {
  const j = L.addTopic("양자컴퓨팅", { now: NOW });
  assert.equal(j.topic, "양자컴퓨팅");
  assert.ok(j.nextRunAt <= NOW.getTime()); // 바로 due
  L.addTopic("양자컴퓨팅", { now: NOW }); // 중복
  assert.equal(L.listTopics().length, 1);
  assert.ok(L.getTopic(j.slug));
});

test("runLearnCycle: 새 사실 누적 + 2회차 중복 제거(wake-gate)", async () => {
  const job = L.getTopic(L.slugify("양자컴퓨팅"));
  const runJson = async () => ({ ok: true, data: ["IBM이 1000큐비트 칩 발표", "오류정정 코드 개선"] });
  const r1 = await L.runLearnCycle(job, { now: NOW, deps: { runJson } });
  assert.equal(r1.newFacts.length, 2);
  assert.equal(r1.status, "new:2");
  // 같은 사실 또 줘도 중복 제거 → no-new
  const job2 = L.getTopic(job.slug);
  const r2 = await L.runLearnCycle(job2, { now: NOW, deps: { runJson } });
  assert.equal(r2.newFacts.length, 0);
  assert.equal(r2.status, "no-new");
  // 잡 상태 갱신: nextRunAt 미래로
  assert.ok(L.getTopic(job.slug).nextRunAt > NOW.getTime());
  assert.equal(L.getTopic(job.slug).totalFacts, 2);
});

test("topicDigest: 최근 학습 조회", () => {
  const d = L.topicDigest("양자컴퓨팅");
  assert.equal(d.total, 2);
  assert.ok(d.recent.some((f) => f.includes("1000큐비트")));
});

test("dailyLearnBrief: 오늘 배운 것 요약", () => {
  const b = L.dailyLearnBrief(NOW);
  assert.match(b, /학습 브리핑/);
  assert.match(b, /양자컴퓨팅/);
  assert.match(b, /1000큐비트/);
});

test("runLearnCycle: 빈 배열이면 조용히 no-new", async () => {
  const job = L.addTopic("조선 IMO 규제", { now: NOW });
  const r = await L.runLearnCycle(job, { now: NOW, deps: { runJson: async () => ({ ok: true, data: [] }) } });
  assert.equal(r.status, "no-new");
  assert.equal(r.newFacts.length, 0);
});

test("신뢰도: 생존하면 ↑, 낡음 플래그→ 가지치기(망각)", async () => {
  const job = L.addTopic("테스트 신뢰도 주제", { now: NOW });
  // 1) 사실 2개 적재(trust 0.5)
  await L.runLearnCycle(L.getTopic(job.slug), { now: NOW, deps: { runJson: async () => ({ ok: true, data: { new: ["사실 A", "사실 B"], outdated: [] } }) } });
  let facts = L.loadFacts(job.slug);
  assert.equal(facts.length, 2);
  assert.ok(facts.every((f) => f.trust === 0.5));
  // 2) 1번(신뢰도순 첫번째)을 낡음 플래그 → 0.5-0.35=0.15 < 0.2 → 망각, 나머지는 생존 +0.05
  const r = await L.runLearnCycle(L.getTopic(job.slug), { now: NOW, deps: { runJson: async () => ({ ok: true, data: { new: [], outdated: [1] } }) } });
  assert.equal(r.pruned.length, 1);
  facts = L.loadFacts(job.slug);
  assert.equal(facts.length, 1);
  assert.ok(facts[0].trust > 0.5); // 생존 보상
});

test("removeTopic", () => {
  assert.equal(L.removeTopic("양자컴퓨팅"), 1);
  assert.ok(!L.getTopic(L.slugify("양자컴퓨팅")));
});

test.after(() => rmSync(TMP, { recursive: true, force: true }));
