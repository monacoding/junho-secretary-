// engineer-calc 단위변환 정확도/차원 테스트.
import { test } from "node:test";
import assert from "node:assert/strict";
import { convert, looksLikeCalc, UNIT_TABLE } from "../src/engineer-calc.js";

const approx = (a, b, eps = 1e-3) => Math.abs(a - b) < eps;

test("속도: 노트 ↔ m/s ↔ km/h", () => {
  assert.ok(approx(convert("1노트 m/s로").result, 0.514444));
  assert.ok(approx(convert("36 km/h m/s로").result, 10));
  assert.ok(approx(convert("10 m/s km/h로").result, 36));
});

test("동력: 마력(PS) → kW", () => {
  const r = convert("100마력 kW로");
  assert.equal(r.from, "PS(마력)");
  assert.ok(approx(r.result, 73.549875, 1e-2));
});

test("길이: 해리(nm) → km", () => {
  assert.ok(approx(convert("1해리 km로").result, 1.852));
});

test("힘: tonf → kN", () => {
  assert.ok(approx(convert("1tonf kN으로").result, 9.80665, 1e-3));
});

test("차원 불일치는 거부", () => {
  const r = convert("5톤 kN으로"); // 질량 vs 힘
  assert.equal(r.ok, false);
});

test("숫자/단위 부족시 친절 오류", () => {
  assert.equal(convert("그냥 노트").ok, false);
  assert.equal(convert("12노트만 있음").ok, false);
});

test("looksLikeCalc 판별", () => {
  assert.equal(looksLikeCalc("12노트 m/s로"), true);
  assert.equal(looksLikeCalc("100마력 kw로 변환"), true);
  assert.equal(looksLikeCalc("오늘 일정 알려줘"), false);
});

test("UNIT_TABLE 차원 일관성", () => {
  assert.equal(UNIT_TABLE.kn.dim, "speed");
  assert.equal(UNIT_TABLE.PS.dim, "power");
});
