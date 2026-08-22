// skills-engine(자가 스킬) 단위 테스트 — 저장/매칭/주입/자가작성. claude 주입.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const TMP = mkdtempSync(join(tmpdir(), "skills-"));
process.env.SECRETARY_DIR = TMP;
const SK = await import("../src/skills-engine.js");

test("saveSkill → list/get", () => {
  const m = SK.saveSkill({ name: "맛집 추천", triggers: ["맛집", "식당", "뭐 먹"], body: "## 단계\n1. 위치 확인\n2. 후보 3곳" });
  assert.equal(m.name, "맛집 추천");
  assert.ok(SK.listSkills().some((s) => s.slug === m.slug));
  assert.match(SK.getSkill(m.slug).body, /후보 3곳/);
});

test("matchSkills + injectForPrompt: 트리거 매칭", () => {
  const hits = SK.matchSkills("근처 맛집 좀 알려줘");
  assert.ok(hits.some((s) => s.name === "맛집 추천"));
  const inj = SK.injectForPrompt("맛집 추천해줘");
  assert.match(inj, /익혀둔 방법: 맛집 추천/);
  assert.match(inj, /후보 3곳/);
  assert.equal(SK.injectForPrompt("양자역학 설명해줘"), ""); // 무관하면 빈 문자열
});

test("authorSkill: claude 주입으로 자가작성", async () => {
  const runJson = async () => ({ ok: true, data: { name: "이메일 정중 거절", triggers: ["거절", "정중"], body: "## 방법\n1. 감사\n2. 사유\n3. 대안" } });
  const r = await SK.authorSkill("거래처 정중하게 거절하는 법", { deps: { runJson } });
  assert.equal(r.ok, true);
  assert.equal(r.skill.name, "이메일 정중 거절");
  assert.ok(SK.getSkill(r.skill.slug).body.includes("대안"));
});

test("removeSkill", () => {
  assert.equal(SK.removeSkill("맛집 추천"), 1);
  assert.ok(!SK.listSkills().some((s) => s.name === "맛집 추천"));
});

test.after(() => rmSync(TMP, { recursive: true, force: true }));
