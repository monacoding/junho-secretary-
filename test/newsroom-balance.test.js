// 운영 매니저(배수현)의 손잡이 — 안전 범위·변경폭 제한·판정 파싱.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// BALANCE.json 을 임시 디렉터리로 격리한다 — 테스트가 저장소의 운영 설정을 덮으면 안 된다.
process.env.PRESS_DIR = mkdtempSync(join(tmpdir(), "balance-"));
const {
  loadBalance, saveBalance, parseDecision, formatStats, runBalanceCycle, LIMITS, DEFAULTS,
} = await import("../src/newsroom-balance.js");

test("설정 파일이 없으면 기본값으로 시작한다", () => {
  const b = loadBalance();
  assert.equal(b.newsDailyTarget, DEFAULTS.newsDailyTarget);
  assert.equal(b.coupangCooldownMin, DEFAULTS.coupangCooldownMin);
});

// 매니저는 모델이다 — 0 이나 999 를 써 낼 수 있다. 그 값이 그대로 먹으면 발행이 멈추거나 폭주한다.
test("안전 범위를 벗어난 값은 잘린다", () => {
  saveBalance({ newsDailyTarget: 999, coupangCooldownMin: 0 });
  const b = loadBalance();
  assert.ok(b.newsDailyTarget <= LIMITS.newsDailyTarget.max);
  assert.ok(b.coupangCooldownMin >= LIMITS.coupangCooldownMin.min);
});

// 한 번에 크게 튀면 그 변화가 좋았는지 나빴는지 알 수 없다 — 다음 점검에서 비교할 기준이 사라진다.
test("한 번에 움직일 수 있는 폭이 제한된다", () => {
  saveBalance({ newsDailyTarget: 2, coupangCooldownMin: 10 });
  const r = saveBalance({ newsDailyTarget: 8, coupangCooldownMin: 240 });
  assert.equal(r.newsDailyTarget, 2 + LIMITS.newsDailyTarget.step, "뉴스 상한은 한 번에 step 까지만");
  assert.equal(r.coupangCooldownMin, 10 + LIMITS.coupangCooldownMin.step, "제휴 간격도 한 번에 step 까지만");
});

test("조정 이력이 사유와 함께 남는다", () => {
  saveBalance({ newsDailyTarget: 2, coupangCooldownMin: 10 });
  saveBalance({ newsDailyTarget: 4 }, { by: "배수현", reason: "부서가 여섯인데 상한이 둘이라 굶는 부서가 생김" });
  const b = loadBalance();
  assert.equal(b.by, "배수현");
  assert.ok(b.reason.includes("굶는 부서"));
  assert.ok(b.history.length >= 2, "이력이 쌓여야 지난 조정 효과를 볼 수 있다");
});

test("한쪽만 넘기면 나머지는 그대로 둔다", () => {
  saveBalance({ newsDailyTarget: 3, coupangCooldownMin: 40 });
  const r = saveBalance({ coupangCooldownMin: 60 });
  assert.equal(r.newsDailyTarget, 3, "안 건드린 손잡이는 유지된다");
  assert.equal(r.coupangCooldownMin, 60);
});

test("parseDecision: 설명이 섞여도 JSON 만 집어낸다", () => {
  const d = parseDecision('살펴보니 쇼핑이 87%입니다.\n{"newsDailyTarget": 4, "coupangCooldownMin": 40, "reason": "제휴가 지면을 덮음"}\n이상입니다.');
  assert.equal(d.newsDailyTarget, 4);
  assert.equal(d.coupangCooldownMin, 40);
  assert.ok(d.reason.includes("제휴"));
  assert.equal(parseDecision("판단 못 하겠습니다"), null, "JSON 이 없으면 null — 억지로 굴리지 않는다");
});

const STATS = {
  ok: true,
  days: [{ date: "2026-07-23", 쇼핑: 41, "조선·해양": 3 }],
  byDesk: { 쇼핑: 41 },
  stock: [{ desk: "쇼핑", total: 116 }, { desk: "조선·해양", total: 7 }],
};

test("formatStats: 매니저가 볼 표에 비율이 들어간다", () => {
  const t = formatStats(STATS, { newsDailyTarget: 2, coupangCooldownMin: 10 });
  assert.ok(t.includes("쇼핑 116편"));
  assert.ok(t.includes("94%") || /\d+%/.test(t), "재고는 비율로 보여야 기울기가 보인다");
  assert.ok(t.includes("뉴스 하루 상한 2건"), "지금 손잡이 값도 같이 봐야 판단이 된다");
});

// review 는 진단만이다 — 형이 매니저 눈을 먼저 확인할 때 쓰므로 파일을 건드리면 안 된다.
test("review 모드는 손잡이를 건드리지 않는다", async () => {
  saveBalance({ newsDailyTarget: 2, coupangCooldownMin: 10 });
  const r = await runBalanceCycle({
    apply: false,
    deps: {
      collectStatsImpl: async () => STATS,
      reviewImpl: async () => ({ ok: true, reporter: "배수현", output: '{"newsDailyTarget": 4, "coupangCooldownMin": 40, "reason": "테스트"}' }),
    },
  });
  assert.ok(r.ok);
  assert.equal(r.applied, false);
  assert.equal(loadBalance().newsDailyTarget, 2, "review 인데 파일이 바뀌면 안 된다");
});

test("매니저가 JSON 을 못 내면 아무것도 바꾸지 않는다", async () => {
  saveBalance({ newsDailyTarget: 2, coupangCooldownMin: 10 });
  const r = await runBalanceCycle({
    apply: true,
    deps: {
      collectStatsImpl: async () => STATS,
      reviewImpl: async () => ({ ok: true, reporter: "배수현", output: "음… 판단이 어렵습니다." }),
    },
  });
  assert.equal(r.ok, false, "판정을 못 읽었으면 실패로 끝내야 한다");
  assert.equal(loadBalance().newsDailyTarget, 2, "실패했는데 값이 바뀌면 안 된다");
});
