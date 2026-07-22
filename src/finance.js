// 부동산 매수 자금 계산기 — 대출한도(LTV·DSR)·취득세·중개보수·월상환·필요현금.
// 순수 계산(외부 API 불필요). 금액 단위는 만원. 규제 기본값은 2026 기준 추정 — 파라미터로 조정.
// 형 프로필 기본값: 실거주·현금 3억·경기(비규제 추정)·장기. (real-estate-buyer-profile)
import { USER_CALL } from "./config.js";

// "5.5억","3억","7000","5,500만" → 만원 정수.
export function parseAmount(input) {
  if (typeof input === "number") return Math.round(input);
  const s = String(input || "").replace(/[,\s]/g, "");
  const eok = s.match(/([\d.]+)억/);
  const man = s.match(/([\d.]+)만/);
  let v = 0;
  if (eok) v += parseFloat(eok[1]) * 10000;
  if (man) v += parseFloat(man[1]);
  if (!eok && !man) v = parseFloat(s) || 0; // 단위 없으면 만원 가정
  return Math.round(v);
}

function round4(n) { return Math.round(n * 10000) / 10000; }

// 주택 취득세율(1주택 기준). price 만원. 반환: 소수(예 0.011).
export function acqTaxRate(price, { over85 = false } = {}) {
  const eok = price / 10000;
  let base;
  if (eok <= 6) base = 0.01;
  else if (eok <= 9) base = (eok * 2 / 3 - 3) / 100; // 6억=1% → 9억=3% 선형
  else base = 0.03;
  const edu = base * 0.1;              // 지방교육세 = 취득세의 10%
  const farm = over85 ? 0.002 : 0;      // 농특세(85㎡ 초과만)
  return round4(base + edu + farm);
}

// 중개보수 상한 요율(매매, 2021.10 개정). price 만원.
export function brokerRate(price) {
  const eok = price / 10000;
  if (eok < 0.5) return 0.006;
  if (eok < 2) return 0.005;
  if (eok < 9) return 0.004;
  if (eok < 12) return 0.005;
  if (eok < 15) return 0.006;
  return 0.007;
}

// 원리금균등 월 상환액. principal 만원, 연이율 %, 기간 년.
export function monthlyPayment(principal, annualPct, years) {
  const r = annualPct / 100 / 12, n = years * 12;
  if (principal <= 0) return 0;
  if (r === 0) return principal / n;
  return principal * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
}

// DSR 한도로 역산한 최대 대출원금. 연소득 만원.
export function loanLimitDSR(annualIncome, { annualPct = 4, years = 30, dsrPct = 40, otherMonthly = 0 } = {}) {
  if (!annualIncome) return Infinity;
  const monthlyCap = annualIncome * (dsrPct / 100) / 12 - otherMonthly;
  if (monthlyCap <= 0) return 0;
  const r = annualPct / 100 / 12, n = years * 12;
  if (r === 0) return monthlyCap * n;
  return monthlyCap * (Math.pow(1 + r, n) - 1) / (r * Math.pow(1 + r, n));
}

// 종합 매수 플랜. 입력 만원.
export function plan({ price, cash = 30000, income = 0, ltvPct = 70, dsrPct = 40, rate = 4, years = 30, over85 = false, otherMonthly = 0 } = {}) {
  price = parseAmount(price);
  cash = parseAmount(cash);
  income = income ? parseAmount(income) : 0;

  const ltvLimit = Math.round(price * ltvPct / 100);
  const dsrLimit = income ? Math.round(loanLimitDSR(income, { annualPct: rate, years, dsrPct, otherMonthly })) : Infinity;
  const loan = Math.min(ltvLimit, dsrLimit);
  const loanBind = dsrLimit < ltvLimit ? "DSR" : "LTV";

  const taxRate = acqTaxRate(price, { over85 });
  const tax = Math.round(price * taxRate);
  const broker = Math.round(price * brokerRate(price));
  const etc = 60; // 법무·이사 등 대략 60만
  const acqCost = tax + broker + etc;

  const needCash = price - loan + acqCost;
  const monthly = Math.round(monthlyPayment(loan, rate, years));

  return {
    price, cash, income, ltvPct, dsrPct, rate, years,
    ltvLimit, dsrLimit: dsrLimit === Infinity ? null : dsrLimit, loan, loanBind,
    taxRate, tax, broker, etc, acqCost,
    needCash, gap: cash - needCash, monthly,
  };
}

// 역산: 보유 현금(+소득)으로 살 수 있는 최대 매수가(만원). 이분탐색.
export function affordable({ cash = 30000, income = 0, ltvPct = 70, dsrPct = 40, rate = 4, years = 30, over85 = false } = {}) {
  cash = parseAmount(cash);
  let lo = 0, hi = 3000000; // 상한 300억
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const p = plan({ price: mid, cash, income, ltvPct, dsrPct, rate, years, over85 });
    if (p.needCash <= cash) lo = mid; else hi = mid;
  }
  return Math.round(lo / 100) * 100; // 100만원 단위 반올림
}

// 만원 → "N억 N,NNN만".
export function won(m) {
  if (m == null) return "-";
  const sign = m < 0 ? "-" : ""; m = Math.abs(Math.round(m));
  const eok = Math.floor(m / 10000), rest = m % 10000;
  if (eok && rest) return `${sign}${eok}억 ${rest.toLocaleString()}만`;
  if (eok) return `${sign}${eok}억`;
  return `${sign}${rest.toLocaleString()}만`;
}

export function formatPlan(p) {
  const L = [`${USER_CALL}, 매수 자금 계산이야 (${won(p.price)} 기준)`];
  L.push("");
  L.push(`대출한도 ${won(p.loan)} (${p.loanBind} 기준, LTV ${p.ltvPct}%${p.income ? ` / DSR ${p.dsrPct}%` : ""})`);
  L.push(`  · LTV한도 ${won(p.ltvLimit)}${p.dsrLimit != null ? ` / DSR한도 ${won(p.dsrLimit)}` : " / 소득 입력 시 DSR도 반영"}`);
  L.push(`취득비용 ${won(p.acqCost)} (취득세 ${won(p.tax)}·${(p.taxRate * 100).toFixed(1)}% + 중개 ${won(p.broker)} + 기타 ${won(p.etc)})`);
  L.push(`필요 현금 ${won(p.needCash)} = 매매가 - 대출 + 취득비용`);
  L.push(`보유 현금 ${won(p.cash)} → ${p.gap >= 0 ? `여유 ${won(p.gap)} ✅` : `부족 ${won(-p.gap)} ⚠️`}`);
  L.push(`월 상환액 약 ${won(p.monthly)} (${p.rate}% ${p.years}년 원리금균등)`);
  return L.join("\n");
}

// ── CLI: npm run finance -- --price 5.5억 --cash 3억 [--income 7000] [--ltv 70] [--rate 4] [--over85]
//         npm run finance -- max --cash 3억 [--income 7000]  (살 수 있는 최대가) ──
if (process.argv[1] && process.argv[1].endsWith("finance.js")) {
  const a = process.argv.slice(2);
  const get = (k, d) => { const i = a.indexOf(`--${k}`); return i >= 0 ? a[i + 1] : d; };
  const opts = {
    cash: get("cash", "3억"), income: get("income", 0),
    ltvPct: Number(get("ltv", 70)), dsrPct: Number(get("dsr", 40)),
    rate: Number(get("rate", 4)), years: Number(get("years", 30)), over85: a.includes("--over85"),
  };
  if (a[0] === "max") {
    const maxP = affordable(opts);
    console.log(`${USER_CALL}, 현금 ${won(parseAmount(opts.cash))}${opts.income ? ` + 소득 ${won(parseAmount(opts.income))}` : ""}으로 살 수 있는 최대 매수가: 약 ${won(maxP)}\n(LTV ${opts.ltvPct}%·${opts.rate}% ${opts.years}년 기준, 취득비용 포함)`);
  } else {
    console.log(formatPlan(plan({ price: get("price", "5억"), ...opts })));
  }
}
