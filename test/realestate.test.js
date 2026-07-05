// 부동산 실거래가 단위 테스트 — 지역/종류 해석 + XML 파싱 + 통계 + 조회(주입) + 표기.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.JUNHO_DATA_DIR = mkdtempSync(join(tmpdir(), "realestate-"));
const R = await import("../src/realestate.js");

test("resolveLawd: 시군구명/코드/미매칭", () => {
  assert.equal(R.resolveLawd("강남구 오피스텔"), "11680");
  assert.equal(R.resolveLawd("송파구"), "11710");
  assert.equal(R.resolveLawd("성남시 분당구 아파트"), "41135");
  assert.equal(R.resolveLawd("41135"), "41135");
  assert.equal(R.resolveLawd("없는동네시"), null);
});

test("detectType: 종류 감지(기본 아파트)", () => {
  assert.equal(R.detectType("강남구 오피스텔"), "오피스텔");
  assert.equal(R.detectType("빌라 시세"), "연립다세대");
  assert.equal(R.detectType("다가구 단독"), "단독다가구");
  assert.equal(R.detectType("송파 아파트"), "아파트");
  assert.equal(R.detectType("강남구"), "아파트");
});

test("recentYms: 최근 n개월 당월→과거", () => {
  const yms = R.recentYms(3, new Date(2026, 6, 5)); // 2026-07
  assert.deepEqual(yms, ["202607", "202606", "202605"]);
});

test("parseItems: 실거래 XML → 거래(만원 숫자화)", () => {
  const xml = `<items><item><aptNm>두산위브1단지</aptNm><dealAmount>212,000</dealAmount><excluUseAr>84.993</excluUseAr><floor>8</floor><dealYear>2026</dealYear><dealMonth>6</dealMonth><dealDay>29</dealDay><umdNm>도곡동</umdNm><jibun>252-1</jibun><dealingGbn>중개거래</dealingGbn></item></items>`;
  const items = R.parseItems(xml, "아파트");
  assert.equal(items.length, 1);
  assert.equal(items[0].name, "두산위브1단지");
  assert.equal(items[0].amount, 212000);
  assert.equal(items[0].area, 84.993);
  assert.equal(items[0].dong, "도곡동");
});

test("parseItems: 오피스텔은 offiNm 필드", () => {
  const xml = `<item><offiNm>현대위버포레</offiNm><dealAmount>89,500</dealAmount><excluUseAr>42.05</excluUseAr></item>`;
  assert.equal(R.parseItems(xml, "오피스텔")[0].name, "현대위버포레");
});

test("computeStats: 통계·평당가·최근정렬", () => {
  const items = [
    { amount: 10000, area: 3.3058, year: "2026", month: "6", day: "1" }, // 1평
    { amount: 20000, area: 3.3058, year: "2026", month: "6", day: "15" },
    { amount: 30000, area: 3.3058, year: "2026", month: "7", day: "2" },
    { amount: 0, area: 0 }, // 금액 0은 제외
  ];
  const s = R.computeStats(items);
  assert.equal(s.count, 3);
  assert.equal(s.avg, 20000);
  assert.equal(s.min, 10000);
  assert.equal(s.max, 30000);
  assert.equal(s.median, 20000);
  assert.equal(s.avgPerPyeong, 20000); // 면적 1평(3.3058㎡)당 = 금액 그대로
  assert.equal(s.recent[0].day, "2"); // 가장 최근(7/2)이 먼저
});

test("computeStats: 빈 배열", () => {
  assert.deepEqual(R.computeStats([]), { count: 0 });
});

test("won: 만원 → 억 표기", () => {
  assert.equal(R.won(212000), "21억 2,000만");
  assert.equal(R.won(30000), "3억");
  assert.equal(R.won(8500), "8,500만");
  assert.equal(R.won(0), "-");
});

test("fetchTrades: 성공(주입 fetch)", async () => {
  const fake = async () => ({ text: async () => `<item><aptNm>테스트</aptNm><dealAmount>50,000</dealAmount><excluUseAr>60</excluUseAr></item><totalCount>1</totalCount>` });
  const items = await R.fetchTrades({ type: "아파트", lawdCd: "11680", ymd: "202606", key: "x", fetchImpl: fake });
  assert.equal(items[0].amount, 50000);
});

test("fetchTrades: 403 재시도 후 실패", async () => {
  let calls = 0;
  const fake = async () => { calls++; return { text: async () => "Forbidden" }; };
  await assert.rejects(
    R.fetchTrades({ type: "아파트", lawdCd: "11680", ymd: "202606", key: "x", fetchImpl: fake, retries: 3, sleep: async () => {} }),
    /게이트웨이/
  );
  assert.equal(calls, 3);
});

test("fetchTrades: 키 없으면 에러", async () => {
  await assert.rejects(R.fetchTrades({ type: "아파트", lawdCd: "11680", ymd: "202606", key: "" }), /DATA_GO_KR_KEY/);
});

test("analyzeTrades: 지역 미해석 시 실패", async () => {
  const res = await R.analyzeTrades("없는동네시 아파트", { deps: { fetchImpl: async () => ({ text: async () => "" }) } });
  assert.equal(res.ok, false);
  assert.match(res.error, /지역을 못 찾았어/);
});

test("analyzeTrades: 정상 통계(주입)", async () => {
  const fake = async () => ({ text: async () => `<item><aptNm>가락쌍용</aptNm><dealAmount>219,000</dealAmount><excluUseAr>84.69</excluUseAr><floor>17</floor><dealYear>2026</dealYear><dealMonth>7</dealMonth><dealDay>2</dealDay><umdNm>가락동</umdNm></item><totalCount>1</totalCount>` });
  const res = await R.analyzeTrades("송파구 아파트", { months: 1, deps: { fetchImpl: fake } });
  assert.equal(res.ok, true);
  assert.equal(res.type, "아파트");
  assert.equal(res.region, "송파구"); // 표시명은 종류어 없이 시군구만
  assert.equal(res.lawdCd, "11710");
  assert.ok(res.stats.count >= 1);
});
