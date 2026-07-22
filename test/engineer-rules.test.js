// engineer-rules 단위 테스트 — 정규화 키 + 캐시(미스/히트/스테일).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const DATA = mkdtempSync(join(tmpdir(), "rules-"));
process.env.JUNHO_DATA_DIR = DATA;
const R = await import("../src/engineer-rules.js");

test("normalizeQuery: 명령/규격어 제거 + 결정성", () => {
  const a = R.normalizeQuery("IACS UR S11 규격 알려줘");
  assert.equal(a, R.normalizeQuery("IACS UR S11 규격 알려줘 "));
  assert.doesNotMatch(a, /알려줘|규격/);
  assert.match(a, /iacs ur s11/);
});

test("lookupRule: 미스 → 캐시 기록, 히트 → claude 미호출", async () => {
  let calls = 0;
  const runJson = async () => { calls++; return { ok: true, data: {
    regId: "IACS UR S11", title: "Longitudinal Strength", body: "선체 종강도 기준...",
    sources: [{ name: "IACS UR S11 Rev.9", url: "https://iacs.org.uk", clause: "S11.2", effective: "2024-07-01" }],
  } }; };
  const r1 = await R.lookupRule("IACS UR S11 규격 알려줘", { deps: { runJson } });
  assert.equal(r1.cached, false);
  assert.equal(r1.regId, "IACS UR S11");
  // 캐시 파일에 기록됐는지
  const cache = JSON.parse(readFileSync(join(DATA, "engineer-rules-cache.json"), "utf8"));
  assert.ok(Object.values(cache)[0].asOf);
  // 같은 질의 재호출 → claude 안 부름
  const r2 = await R.lookupRule("IACS UR S11 알려줘", { deps: { runJson } });
  assert.equal(r2.cached, true);
  assert.equal(calls, 1);
});

test("lookupRule: claude 실패 + 오래된 캐시 → stale 표시", async () => {
  // 오래된 항목 직접 심기
  const cachePath = join(DATA, "engineer-rules-cache.json");
  const cache = JSON.parse(readFileSync(cachePath, "utf8"));
  const oldKey = R.normalizeQuery("SOLAS 구명정");
  cache[oldKey] = { regId: "SOLAS III", title: "구명정", body: "옛 내용", sources: [], asOf: "2020-01-01" };
  rmSync(cachePath); // 원자적 재기록 위해 writeCache 경유하도록
  const { writeCache } = await import("../src/cache.js");
  writeCache("engineer-rules-cache.json", cache);
  const r = await R.lookupRule("SOLAS 구명정 규격", { deps: { runJson: async () => ({ ok: false }) } });
  assert.equal(r.cached, true);
  assert.equal(r.stale, true);
});

test.after(() => rmSync(DATA, { recursive: true, force: true }));
