// 부하 에이전트 엔진 단위 테스트 — claude 주입(deps)으로 spawn 없이 검증.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const TMP = mkdtempSync(join(tmpdir(), "agents-"));
process.env.SECRETARY_DIR = TMP;
const A = await import("../src/agents.js");

const NOW = new Date("2026-06-29T00:00:00+09:00");

test("saveAgent → listAgents/getAgent, 페르소나 저장", () => {
  const m = A.saveAgent({
    slug: "lee-haneul", name: "이하늘", role: "researcher",
    expertise: "주식", persona: "# 이하늘\n너는 천재 트레이더다.",
  }, NOW);
  assert.equal(m.name, "이하늘");
  assert.equal(A.listAgents().length, 1);
  const got = A.getAgent("lee-haneul");
  assert.match(got.persona, /천재 트레이더/);
});

test("saveAgent: 같은 slug 재등록은 중복 없이 갱신", () => {
  A.saveAgent({ slug: "lee-haneul", name: "이하늘", expertise: "주식·선물" }, NOW);
  assert.equal(A.listAgents().length, 1);
  assert.equal(A.getAgent("lee-haneul").expertise, "주식·선물");
});

test("runAgent: 페르소나를 시스템 프롬프트로 주입하고 과제 수행", async () => {
  let capturedSys = null, capturedPrompt = null;
  const runText = async (prompt, opts) => {
    capturedPrompt = prompt; capturedSys = opts?.appendSystemPrompt;
    return { ok: true, out: "삼성전자 분석 결과…" };
  };
  const r = await runAgentFresh(runText);
  assert.ok(r.ok);
  assert.equal(r.agent, "이하늘");
  assert.match(capturedSys, /천재 트레이더/); // 페르소나가 시스템 프롬프트로
  assert.match(capturedPrompt, /삼성전자/);   // 과제가 유저 프롬프트로
  assert.equal(r.output, "삼성전자 분석 결과…");
});

test("runAgent: 없는 에이전트는 실패", async () => {
  const r = await A.runAgent("nobody", "분석", { deps: { runText: async () => ({ ok: true, out: "x" }) } });
  assert.equal(r.ok, false);
});

async function runAgentFresh(runText) {
  return A.runAgent("lee-haneul", "삼성전자 단기 전망 분석", { deps: { runText }, now: NOW });
}
