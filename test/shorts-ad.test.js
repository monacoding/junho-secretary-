// shorts-ad 순수 함수(splitByDuration) 단위 테스트 — ffmpeg/외부 API 호출 없이 로직만 검증.
import { test } from "node:test";
import assert from "node:assert/strict";

const { splitByDuration } = await import("../src/shorts-ad.js");

test("splitByDuration: say 청크 길이 비율대로 cap 단어를 배분한다", () => {
  // 발화 시간 비율 1:3:1 → 5어절이면 대략 1:3:1로 나뉘어야 한다(가격 발화 구간에 가격 자막이 붙게).
  const chunks = [
    { start: 0, end: 1 },
    { start: 1, end: 4 },
    { start: 4, end: 5 },
  ];
  const out = splitByDuration("가 나 다 라 마", chunks);
  assert.equal(out.length, 3);
  assert.equal(out.join(" ").split(/\s+/).length, 5); // 단어 유실 없음
  assert.equal(out[1].split(/\s+/).length, 3); // 가장 긴 발화 구간이 가장 많은 단어를 가져감
});

test("splitByDuration: 균등 발화 시간이면 균등 분배", () => {
  const chunks = [{ start: 0, end: 1 }, { start: 1, end: 2 }, { start: 2, end: 3 }];
  const out = splitByDuration("a b c d e f", chunks);
  assert.deepEqual(out, ["a b", "c d", "e f"]);
});

test("splitByDuration: 발화가 짧게 끝나는 구간엔 자막 단어도 적게 배분된다(단순 등분이 아님)", () => {
  // 마지막 청크가 유독 짧게 발화됐다면(예: "한정이야." 한 단어) 등분이 아니라 그 비율만큼만 자막을 가져가야 한다.
  const chunks = [{ start: 0, end: 4 }, { start: 4, end: 8 }, { start: 8, end: 8.5 }];
  const equalSplit = ["a b", "c d", "e f"]; // 옛 로직(어절 3등분)이라면 이렇게 나왔을 것
  const out = splitByDuration("a b c d e f", chunks);
  assert.notDeepEqual(out, equalSplit);
  assert.ok(out[2].split(/\s+/).length <= 1, "가장 짧은 발화 구간은 가장 적은 단어를 가져가야 한다");
});

test("splitByDuration: 청크 수보다 단어가 적어도 죽지 않는다", () => {
  const chunks = [{ start: 0, end: 1 }, { start: 1, end: 2 }, { start: 2, end: 3 }];
  const out = splitByDuration("한단어", chunks);
  assert.equal(out.length, 3);
  assert.equal(out.filter(Boolean).join(""), "한단어");
});
