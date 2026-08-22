// 발행 사용량 가드 단위 테스트 — 파일 잠금 없이 시그니처만 검증.
import { test } from "node:test";
import assert from "node:assert/strict";
import { detectUsageLimit } from "../src/usage-guard.js";

test("detectUsageLimit: 클로드 구독 한도", () => {
  assert.equal(detectUsageLimit("Claude AI usage limit reached").limited, true);
  assert.equal(detectUsageLimit("정상 답변").limited, false);
});

test("detectUsageLimit: 그록 크레딧 소진", () => {
  assert.equal(detectUsageLimit("insufficient_quota").limited, true);
  assert.equal(detectUsageLimit("credits exhausted").limited, true);
  assert.equal(detectUsageLimit("out of credits").limited, true);
});

test("detectUsageLimit: 일시 429 는 한도로 안 본다", () => {
  assert.equal(detectUsageLimit("API Error: 429 Too Many Requests").limited, false);
  assert.equal(detectUsageLimit("rate limit exceeded").limited, false);
});
