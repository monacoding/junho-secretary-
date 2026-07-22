// 자금 계산기 단위 테스트 — 금액파싱·취득세·중개보수·월상환·DSR·플랜·역산.
import { test } from "node:test";
import assert from "node:assert/strict";
const F = await import("../src/finance.js");

test("parseAmount: 억/만/콤마/숫자", () => {
  assert.equal(F.parseAmount("5.5억"), 55000);
  assert.equal(F.parseAmount("3억"), 30000);
  assert.equal(F.parseAmount("7,000"), 7000);
  assert.equal(F.parseAmount("5억 5,000만"), 55000);
  assert.equal(F.parseAmount(30000), 30000);
});

test("acqTaxRate: 구간별 + 농특세", () => {
  assert.equal(F.acqTaxRate(55000), 0.011);         // 6억이하 85이하 = 1.1%
  assert.equal(F.acqTaxRate(55000, { over85: true }), 0.013); // +농특세 0.2%
  assert.equal(F.acqTaxRate(100000), 0.033);        // 9억초과 = 3.3%
  const mid = F.acqTaxRate(70000);                   // 7억 = 1.833%*1.1
  assert.ok(mid > 0.018 && mid < 0.019);
});

test("brokerRate: 매매 구간별 상한", () => {
  assert.equal(F.brokerRate(55000), 0.004);  // 2~9억
  assert.equal(F.brokerRate(100000), 0.005); // 9~12억
  assert.equal(F.brokerRate(130000), 0.006); // 12~15억
  assert.equal(F.brokerRate(160000), 0.007); // 15억+
});

test("monthlyPayment: 원리금균등", () => {
  const m = F.monthlyPayment(38500, 4, 30); // 3.85억, 4%, 30년
  assert.ok(m > 180 && m < 190);            // 약 184만
  assert.equal(F.monthlyPayment(0, 4, 30), 0);
  assert.equal(F.monthlyPayment(12000, 0, 10), 100); // 무이자 1.2억/120개월
});

test("loanLimitDSR: 소득 없으면 무한, 있으면 역산", () => {
  assert.equal(F.loanLimitDSR(0), Infinity);
  const lim = F.loanLimitDSR(7000, { annualPct: 4, years: 30, dsrPct: 40 });
  assert.ok(lim > 48000 && lim < 49000); // 약 4.89억
});

test("plan: LTV가 DSR보다 작으면 LTV로 바인딩", () => {
  const p = F.plan({ price: "5.5억", cash: "3억", income: "7000" });
  assert.equal(p.loan, 38500);       // LTV 70% = 3.85억 (DSR 4.89억보다 작음)
  assert.equal(p.loanBind, "LTV");
  assert.equal(p.tax, 605);          // 1.1%
  assert.equal(p.broker, 220);       // 0.4%
  assert.equal(p.needCash, 55000 - 38500 + 885);
  assert.ok(p.gap > 0);              // 현금 3억이면 여유
});

test("plan: 저소득이면 DSR로 바인딩", () => {
  const p = F.plan({ price: "5.5억", cash: "3억", income: "3000" });
  assert.equal(p.loanBind, "DSR");   // 소득 낮아 DSR 한도가 더 작음
  assert.ok(p.loan < 38500);
});

test("affordable: 현금+소득으로 최대 매수가 역산", () => {
  const max = F.affordable({ cash: "3억", income: "7000" });
  assert.ok(max > 70000 && max < 80000); // 약 7.6~7.7억
  // 소득 0이면 LTV만 → 현금 3억으로 더 큰 집도 대출로 커버되나 DSR 무한이라 LTV 70% 기준
  const maxNoIncome = F.affordable({ cash: "3억", income: 0 });
  assert.ok(maxNoIncome > max); // DSR 제약 없으니 더 큼
});

test("won: 만원 → 억 표기(음수 포함)", () => {
  assert.equal(F.won(55000), "5억 5,000만");
  assert.equal(F.won(30000), "3억");
  assert.equal(F.won(605), "605만");
  assert.equal(F.won(-12615), "-1억 2,615만");
});
