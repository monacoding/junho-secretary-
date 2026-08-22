// 슬랙 채널 릴레이 단위 테스트 — 채널→담당 판별, 봇/사람 필터, 릴레이 흐름(클로드·슬랙 주입).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
process.env.PRESS_DIR = mkdtempSync(join(tmpdir(), "relay-"));
const { agentForChannel, shouldHandle, handleSlackMessage } = await import("../src/slack-relay.js");

test("agentForChannel: 부서 방·디자인·발행피드만 담당이 있다", () => {
  assert.equal(agentForChannel("조선해양-최도현"), "shipbuilding");
  assert.equal(agentForChannel("쇼핑-최수진"), "living");
  assert.equal(agentForChannel("디자인-김하린"), "design");
  assert.equal(agentForChannel("디테일프레스"), "chief");
  assert.equal(agentForChannel("랜덤"), null);
});

test("shouldHandle: 사람 메시지에만, 봇·자기·서브타입은 거른다", () => {
  assert.equal(shouldHandle({ type: "message", user: "U2", text: "안녕" }, "U1"), true);
  assert.equal(shouldHandle({ type: "message", bot_id: "B1", text: "x" }, "U1"), false);
  assert.equal(shouldHandle({ type: "message", user: "U1", text: "x" }, "U1"), false);
  assert.equal(shouldHandle({ type: "message", subtype: "channel_join" }, "U1"), false);
  assert.equal(shouldHandle({ type: "message", user: "U2", text: "  " }, "U1"), false);
  assert.equal(shouldHandle({ type: "reaction_added" }, "U1"), false);
});

test("handleSlackMessage: 담당 채널이면 페르소나로 클로드 돌려 답한다", async () => {
  const posted = [];
  let sawSystem = "";
  const deps = {
    channelName: () => "조선해양-최도현",
    personaFor: () => "너는 최도현 기자다.\n\n[슬랙 대화] 사장과 대화 중.",
    getReporter: () => ({ name: "최도현" }),
    runText: async (prompt, opts) => { sawSystem = opts.appendSystemPrompt || ""; return { ok: true, out: "최도현입니다. 그 건 확인해서 답드릴게요." }; },
    postMessage: async (m) => { posted.push(m); return { ok: true, ts: "1" }; },
  };
  const r = await handleSlackMessage({ type: "message", user: "UBOSS", channel: "C1", text: "GTT 로열티 요즘 어때?" }, { botUserId: "UBOT", deps });
  assert.ok(r.ok);
  assert.equal(r.slug, "shipbuilding");
  assert.match(posted[0].text, /최도현/);
  assert.match(sawSystem, /슬랙 대화/, "페르소나 + 릴레이 맥락이 주입돼야 한다");
});

test("handleSlackMessage: 릴레이 대상이 아닌 채널은 건너뛴다", async () => {
  const r = await handleSlackMessage(
    { type: "message", user: "UBOSS", channel: "C9", text: "hi" },
    { botUserId: "UBOT", deps: { channelName: () => "랜덤", runText: async () => ({ ok: true, out: "x" }), postMessage: async () => ({}) } },
  );
  assert.equal(r.skip, true);
});

// ── 마크다운 제거 (발행인 지시 2026-07-23: 슬랙 답변에 **·##·백틱 금지) ─────────
import { stripMarkdown } from "../src/slack-relay.js";

test("stripMarkdown: 볼드·제목·백틱·링크 문법을 평문으로 바꾼다", () => {
  assert.equal(stripMarkdown("**중요** 내용"), "중요 내용");
  assert.equal(stripMarkdown("## 보고\n본문"), "보고\n본문");
  assert.equal(stripMarkdown("`코드` 와 [기사](https://a.b/c)"), "코드 와 기사 https://a.b/c");
  assert.equal(stripMarkdown("곱하기 2*3 은 안 건드린다"), "곱하기 2*3 은 안 건드린다");
});

test("handleSlackMessage: 클로드가 마크다운을 써도 발신 전에 걷어낸다", async () => {
  const posted = [];
  const deps = {
    channelName: () => "조선해양-최도현",
    personaFor: () => "너는 최도현 기자다.",
    getReporter: () => ({ name: "최도현" }),
    runText: async () => ({ ok: true, out: "**핵심**만 보고드립니다." }),
    postMessage: async (m) => { posted.push(m); return { ok: true, ts: String(posted.length) }; },
    deleteMessage: async () => ({ ok: true }),
  };
  await handleSlackMessage({ type: "message", user: "UBOSS", channel: "C1", text: "보고해" }, { botUserId: "UBOT", deps });
  const final = posted[posted.length - 1];
  assert.equal(final.text, "핵심만 보고드립니다.");
});
