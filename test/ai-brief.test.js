// ai-brief 파서/합성 테스트 (네트워크 없이 — XML 샘플 + mock).
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseArxivAtom, fetchArxiv, buildAiBrief } from "../src/ai-brief.js";

const SAMPLE = `<?xml version="1.0"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>ArXiv Query</title>
  <entry>
    <id>http://arxiv.org/abs/2501.00001v1</id>
    <published>2026-06-27T10:00:00Z</published>
    <title>Efficient Hull Form Optimization with
      Neural Surrogates</title>
    <summary>We present a method for ship hull optimization using
      neural network surrogates &amp; gradient methods.</summary>
    <author><name>A. Kim</name></author>
    <author><name>B. Lee</name></author>
  </entry>
  <entry>
    <id>http://arxiv.org/abs/2501.00002v1</id>
    <published>2026-06-27T09:00:00Z</published>
    <title>Large Language Models for Code</title>
    <summary>A survey of LLMs applied to code generation.</summary>
    <author><name>C. Park</name></author>
  </entry>
</feed>`;

test("parseArxivAtom: 엔트리 추출 + 공백/엔티티 정리", () => {
  const e = parseArxivAtom(SAMPLE);
  assert.equal(e.length, 2);
  assert.equal(e[0].title, "Efficient Hull Form Optimization with Neural Surrogates");
  assert.match(e[0].summary, /neural network surrogates & gradient/);
  assert.equal(e[0].link, "http://arxiv.org/abs/2501.00001v1");
  assert.deepEqual(e[0].authors, ["A. Kim", "B. Lee"]);
  // feed 제목은 엔트리로 안 샘
  assert.ok(!e.some((x) => x.title === "ArXiv Query"));
});

test("fetchArxiv: fetchImpl 주입으로 오프라인 파싱", async () => {
  const fetchImpl = async () => ({ text: async () => SAMPLE });
  const e = await fetchArxiv({ fetchImpl, maxResults: 5 });
  assert.equal(e.length, 2);
});

test("buildAiBrief: claude mock 합성", async () => {
  const deps = {
    fetchImpl: async () => ({ text: async () => SAMPLE }),
    runText: async (prompt) => ({ ok: true, out: "AI 브리핑 📡\n1. 선체 최적화 논문 — 조선에 바로 쓸모" }),
  };
  const out = await buildAiBrief({ maxItems: 2, deps });
  assert.match(out, /AI 브리핑/);
  assert.match(out, /선체 최적화/);
});

test("buildAiBrief: claude 실패 시 제목 폴백", async () => {
  const deps = {
    fetchImpl: async () => ({ text: async () => SAMPLE }),
    runText: async () => ({ ok: false, error: "no claude" }),
  };
  const out = await buildAiBrief({ maxItems: 2, deps });
  assert.match(out, /제목만/);
  assert.match(out, /Hull Form/);
});

test("buildAiBrief: 빈 결과 안내", async () => {
  const deps = {
    fetchImpl: async () => ({ text: async () => "<feed></feed>" }),
    runText: async () => ({ ok: true, out: "x" }),
  };
  const out = await buildAiBrief({ deps });
  assert.match(out, /새로 올라온 게 안 보이네/);
});
