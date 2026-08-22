// engineer-techdoc 단위 테스트 — 출처 판별 + 구조화 요약(주입) + 캐시 + todo 이관.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.JUNHO_DATA_DIR = mkdtempSync(join(tmpdir(), "techdoc-"));
const T = await import("../src/engineer-techdoc.js");

test("classifySource / sourceKey", () => {
  assert.equal(T.classifySource("2501.00001 요약해줘").kind, "arxiv");
  assert.equal(T.classifySource("https://example.com/p.pdf 요약").kind, "url");
  assert.equal(T.classifySource("그냥 붙여넣은 본문").kind, "text");
  assert.match(T.sourceKey({ kind: "text", value: "abc" }), /^text:[0-9a-f]{16}$/);
});

test("summarizeDoc: 구조화 + 캐시 히트(claude 미호출)", async () => {
  let calls = 0;
  const runJson = async () => { calls++; return { ok: true, data: {
    핵심: "신경망 surrogate로 선형 최적화 가속", 수식: ["R_t=R_f+R_w"],
    결론: "CFD 대비 40% 단축", 한계: "선형 3종 한정", 액션아이템: ["사내 선형 PoC 검토", "데이터셋 정리"],
  } }; };
  const text = "본문: 선형 최적화에 관한 긴 기술 내용 ...";
  const r1 = await T.summarizeDoc(text, { deps: { runJson } });
  assert.equal(r1.cached, false);
  assert.equal(r1.액션아이템.length, 2);
  const r2 = await T.summarizeDoc(text, { deps: { runJson } });
  assert.equal(r2.cached, true);
  assert.equal(calls, 1);
});

test("pushActionItemsToTodo: 스파이 addTodo 호출 수", () => {
  const added = [];
  const res = { 액션아이템: ["a", "b", "c"] };
  const n = T.pushActionItemsToTodo(res, { addTodo: (x) => added.push(x.text) });
  assert.equal(n, 3);
  assert.deepEqual(added, ["a", "b", "c"]);
});

test.after(() => rmSync(process.env.JUNHO_DATA_DIR, { recursive: true, force: true }));
