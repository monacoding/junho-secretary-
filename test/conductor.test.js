// 지휘자(conductor) 단위 테스트 — claude 주입(deps)으로 spawn 없이 검증.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  pLimit, normalizeTasks, topoLayers, planTasks, runConductor, reviewSynthesis, ROLES,
} from "../src/conductor.js";

test("pLimit: 동시 실행 수를 제한한다", async () => {
  const limit = pLimit(2);
  let active = 0, peak = 0;
  const job = () => limit(async () => {
    active++; peak = Math.max(peak, active);
    await new Promise((r) => setTimeout(r, 10));
    active--;
  });
  await Promise.all(Array.from({ length: 6 }, job));
  assert.ok(peak <= 2, `peak=${peak}`);
});

test("normalizeTasks: id 보정·역할 검증·잘못된 deps 제거", () => {
  const tasks = normalizeTasks([
    { role: "scout", task: "수집", deps: ["없는거"] },
    { id: "t2", role: "이상한역할", task: "분석", deps: ["t1", "t2"] }, // 자기참조 제거
    { id: "t2", task: "중복id" }, // 중복 → 무시
    { task: "" }, // 빈 task → 탈락
  ]);
  assert.equal(tasks.length, 2);
  assert.equal(tasks[0].id, "t1");
  assert.equal(tasks[0].deps.length, 0); // 존재하지 않는 dep 제거
  assert.equal(tasks[1].role, "researcher"); // 잘못된 역할 → 기본값
  assert.deepEqual(tasks[1].deps, ["t1"]); // 자기참조 t2 제거, t1만 남음
});

test("topoLayers: 의존성 순서대로 층을 나눈다", () => {
  const tasks = normalizeTasks([
    { id: "a", task: "A", deps: [] },
    { id: "b", task: "B", deps: ["a"] },
    { id: "c", task: "C", deps: ["a"] },
    { id: "d", task: "D", deps: ["b", "c"] },
  ]);
  const layers = topoLayers(tasks).map((l) => l.map((t) => t.id).sort());
  assert.deepEqual(layers[0], ["a"]);
  assert.deepEqual(layers[1], ["b", "c"]);
  assert.deepEqual(layers[2], ["d"]);
});

test("topoLayers: 순환이어도 데드락 없이 모두 처리", () => {
  const tasks = normalizeTasks([
    { id: "a", task: "A", deps: ["b"] },
    { id: "b", task: "B", deps: ["a"] },
  ]);
  const flat = topoLayers(tasks).flat().map((t) => t.id);
  assert.equal(new Set(flat).size, 2);
});

test("planTasks: 모델 JSON을 정규화해 반환", async () => {
  const fakeJson = async () => ({
    ok: true,
    data: [{ id: "t1", role: "researcher", task: "조사", deps: [], score: 5, needsApproval: false }],
  });
  const r = await planTasks("뭔가 조사해줘", { deps: { runJson: fakeJson } });
  assert.ok(r.ok);
  assert.equal(r.tasks[0].task, "조사");
});

test("runConductor: 분해→병렬실행→합성 + 의존성 결과 전달", async () => {
  const runJson = async () => ({
    ok: true,
    data: [
      { id: "t1", role: "scout", task: "자료 수집", deps: [], score: 4 },
      { id: "t2", role: "builder", task: "정리", deps: ["t1"], score: 5 },
    ],
  });
  const seen = [];
  const runText = async (prompt) => {
    seen.push(prompt);
    if (prompt.includes("서브에이전트 결과들을 모아")) return { ok: true, out: "합성본" }; // synthesize
    if (prompt.includes("맡은 작업: 자료 수집")) return { ok: true, out: "수집결과X" };
    if (prompt.includes("맡은 작업: 정리")) {
      assert.ok(prompt.includes("수집결과X"), "선행결과가 다운스트림에 주입돼야 함");
      return { ok: true, out: "정리완료" };
    }
    return { ok: true, out: "기타" };
  };
  const r = await runConductor("자료 모아 정리해줘", { deps: { runJson, runText }, concurrency: 2 });
  assert.ok(r.ok);
  assert.equal(r.tasks.length, 2);
  assert.equal(r.synthesis, "합성본");
});

test("runConductor: 승인 필요 작업은 approve 없으면 보류된다", async () => {
  const runJson = async () => ({
    ok: true,
    data: [{ id: "t1", role: "builder", task: "글 발행", deps: [], score: 5, needsApproval: true }],
  });
  const runText = async () => ({ ok: true, out: "x" });
  const r = await runConductor("글 발행해줘", { deps: { runJson, runText } }); // approve 미제공
  assert.equal(r.held.length, 1);
  assert.equal(r.results[0].executed, false);
});

test("runConductor: approve=true면 승인작업 실행", async () => {
  const runJson = async () => ({
    ok: true,
    data: [{ id: "t1", role: "builder", task: "글 발행", deps: [], score: 5, needsApproval: true }],
  });
  const runText = async () => ({ ok: true, out: "발행됨" });
  const r = await runConductor("글 발행해줘", { deps: { runJson, runText }, approve: async () => true });
  assert.equal(r.held.length, 0);
  assert.equal(r.results[0].executed, true);
});

test("runConductor: agent 배정된 작업은 그 부하 에이전트로 위임", async () => {
  const runJson = async () => ({
    ok: true,
    data: [{ id: "t1", role: "researcher", agent: "lee-haneul", task: "엔비디아 분석", deps: [], score: 5 }],
  });
  const calls = [];
  const fakeRunAgent = async (slug, task) => { calls.push({ slug, task }); return { ok: true, output: "이하늘 분석본" }; };
  const runText = async () => ({ ok: true, out: "합성본" }); // synthesize
  const r = await runConductor("엔비디아 봐줘", {
    deps: { runJson, runText, runAgent: fakeRunAgent },
    roster: [{ slug: "lee-haneul", name: "이하늘", expertise: "주식" }],
  });
  assert.ok(r.ok);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].slug, "lee-haneul");
  assert.equal(r.results[0].output, "이하늘 분석본");
});

test("normalizeTasks: 등록 안 된 agent slug 는 무시(null)", () => {
  const tasks = normalizeTasks([{ id: "t1", task: "x", agent: "유령" }], new Set(["lee-haneul"]));
  assert.equal(tasks[0].agent, null);
});

test("ROLES: 4개 역할 정의", () => {
  assert.deepEqual(Object.keys(ROLES).sort(), ["builder", "researcher", "scout", "specialist"]);
});

// ── 검수 게이트(review) ─────────────────────────────────────────

// 검수 프롬프트("검수해라" 포함)와 분해 프롬프트를 구분해 응답하는 가짜 runJson.
function fakeJsonWith(reviewVerdict) {
  return async (prompt) => {
    if (/검수해라/.test(prompt)) return { ok: true, data: reviewVerdict };
    return { ok: true, data: [{ id: "t1", role: "builder", task: "정리", deps: [], score: 5 }] };
  };
}

test("runConductor: 검수 합격이면 합성 그대로, review.pass=true", async () => {
  const runText = async () => ({ ok: true, out: "합성본" });
  const r = await runConductor("정리해줘", { deps: { runJson: fakeJsonWith({ pass: true, issues: [] }), runText } });
  assert.ok(r.ok);
  assert.equal(r.synthesis, "합성본");
  assert.equal(r.review.pass, true);
  assert.equal(r.review.revised, undefined);
});

test("runConductor: 검수 불합격이면 지적 반영해 1회 재합성", async () => {
  const synthPrompts = [];
  const runText = async (prompt) => {
    if (/합성해라/.test(prompt)) { synthPrompts.push(prompt); return { ok: true, out: `합성v${synthPrompts.length}` }; }
    return { ok: true, out: "작업결과" };
  };
  const r = await runConductor("정리해줘", {
    deps: { runJson: fakeJsonWith({ pass: false, issues: ["출처 누락"] }), runText },
  });
  assert.equal(r.synthesis, "합성v2"); // 재합성본이 최종
  assert.equal(r.review.revised, true);
  assert.match(synthPrompts[1], /출처 누락/); // 지적사항이 재합성 프롬프트에 주입
});

test("runConductor: review=false 면 검수 건너뜀", async () => {
  let reviewCalled = false;
  const runJson = async (prompt) => {
    if (/검수해라/.test(prompt)) { reviewCalled = true; return { ok: true, data: { pass: true } }; }
    return { ok: true, data: [{ id: "t1", role: "builder", task: "정리", deps: [] }] };
  };
  const runText = async () => ({ ok: true, out: "합성본" });
  const r = await runConductor("정리해줘", { deps: { runJson, runText }, review: false });
  assert.equal(r.review, null);
  assert.equal(reviewCalled, false);
});

test("reviewSynthesis: 검수 호출 실패는 막지 않고 통과(skipped)", async () => {
  const runJson = async () => ({ ok: false, error: "boom" });
  const r = await reviewSynthesis("목표", "결과", { deps: { runJson, retryBackoffsMs: [] } });
  assert.equal(r.pass, true);
  assert.equal(r.skipped, true);
});

test("reviewSynthesis: pass=false 인데 issues 비면 통과 처리(공허한 불합격 방지)", async () => {
  const runJson = async () => ({ ok: true, data: { pass: false, issues: [] } });
  const r = await reviewSynthesis("목표", "결과", { deps: { runJson } });
  assert.equal(r.pass, true);
});

// ── verify→fix 루프 N회 + 교차검증 병합 ──────────────────────────

test("runConductor: CONDUCTOR_REVIEW_ROUNDS=2 면 불합격 지속 시 검수-재합성 2회 반복", async () => {
  const prev = process.env.CONDUCTOR_REVIEW_ROUNDS;
  process.env.CONDUCTOR_REVIEW_ROUNDS = "2";
  const synthPrompts = [];
  const runText = async (prompt) => {
    if (/합성해라/.test(prompt)) { synthPrompts.push(prompt); return { ok: true, out: `합성v${synthPrompts.length}` }; }
    return { ok: true, out: "작업결과" };
  };
  const r = await runConductor("정리해줘", {
    deps: { runJson: fakeJsonWith({ pass: false, issues: ["출처 누락"] }), runText },
  });
  if (prev === undefined) delete process.env.CONDUCTOR_REVIEW_ROUNDS;
  else process.env.CONDUCTOR_REVIEW_ROUNDS = prev;
  assert.equal(synthPrompts.length, 3); // 초기합성 + 2회 재합성
  assert.equal(r.synthesis, "합성v3");
  assert.equal(r.review.revised, true);
});

test("runConductor: 교차검증(crossCheck) 지적이 검수에 합쳐져 재합성된다", async () => {
  const synthPrompts = [];
  const runText = async (prompt) => {
    if (/합성해라/.test(prompt)) { synthPrompts.push(prompt); return { ok: true, out: `합성v${synthPrompts.length}` }; }
    return { ok: true, out: "작업결과" };
  };
  // claude 검수는 합격인데 독립 교차검증이 허점을 잡는 경우 → 재합성돼야 함.
  const crossCheck = async () => ({ pass: false, issues: ["수치 근거 없음"] });
  const r = await runConductor("정리해줘", {
    deps: { runJson: fakeJsonWith({ pass: true, issues: [] }), runText, crossCheck },
  });
  assert.equal(r.synthesis, "합성v2");
  assert.match(synthPrompts[1], /교차검증/);      // [교차검증] 접두로 주입
  assert.match(synthPrompts[1], /수치 근거 없음/);
});

test("runConductor: 교차검증 실패(throw)는 검수를 막지 않는다", async () => {
  const runText = async () => ({ ok: true, out: "합성본" });
  const crossCheck = async () => { throw new Error("한도초과"); };
  const r = await runConductor("정리해줘", {
    deps: { runJson: fakeJsonWith({ pass: true, issues: [] }), runText, crossCheck },
  });
  assert.ok(r.ok);
  assert.equal(r.synthesis, "합성본"); // 교차검증 죽어도 정상 통과
});
