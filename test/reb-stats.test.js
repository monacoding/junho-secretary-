// 한국부동산원 통계 단위 테스트 — 시계열 변동률 순위 + 조회(주입) + 표기.
import { test } from "node:test";
import assert from "node:assert/strict";
process.env.REB_STATS_KEY ||= "test-key"; // 주입 fetch라 실제 호출 안 함
const R = await import("../src/reb-stats.js");

function row(cls, t, v, item = "지수") {
  return { CLS_NM: cls, CLS_FULLNM: cls, WRTTIME_IDTFR_ID: t, DTA_VAL: v, ITM_NM: item };
}

test("rankByChange: 지역별 최근-이전 변동률 내림차순", () => {
  const rows = [
    row("서울", "202601", 100), row("서울", "202602", 102), row("서울", "202603", 105), row("서울", "202604", 110),
    row("부산", "202601", 100), row("부산", "202602", 100), row("부산", "202603", 99), row("부산", "202604", 98),
  ];
  const r = R.rankByChange(rows, { months: 3 });
  assert.equal(r.length, 2);
  assert.equal(r[0].region, "서울"); // +10%
  assert.equal(r[0].change, 10);
  assert.equal(r[1].region, "부산"); // -2%
  assert.equal(r[1].change, -2);
});

test("rankByChange: 지수 항목만 사용(전세 등 제외)", () => {
  const rows = [
    row("서울", "202601", 100, "지수"), row("서울", "202604", 110, "지수"),
    row("서울", "202601", 500, "거래량"), row("서울", "202604", 999, "거래량"),
  ];
  const r = R.rankByChange(rows, { months: 1 });
  assert.equal(r.length, 1);
  assert.equal(r[0].change, 10); // 거래량 무시
});

test("rankByChange: 데이터 부족한 지역 제외", () => {
  const rows = [row("제주", "202603", 100), row("제주", "202604", 101)];
  assert.equal(R.rankByChange(rows, { months: 3 }).length, 0);
});

test("fetchStat: 정상 파싱(주입)", async () => {
  const fake = async () => ({ text: async () => JSON.stringify({ SttsApiTblData: [{ head: [] }, { row: [row("서울", "202604", 110)] }] }) });
  const rows = await R.fetchStat({ id: "X", cycle: "MM", key: "k", fetchImpl: fake });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].CLS_NM, "서울");
});

test("fetchStat: 오류 메시지 처리", async () => {
  const fake = async () => ({ text: async () => JSON.stringify({ RESULT: { MESSAGE: "한도 초과" } }) });
  await assert.rejects(R.fetchStat({ id: "X", cycle: "MM", key: "k", fetchImpl: fake }), /한도 초과/);
});

test("fetchStat: 키 없으면 에러", async () => {
  await assert.rejects(R.fetchStat({ id: "X", cycle: "MM", key: "" }), /REB_STATS_KEY/);
});

test("riseRanking + formatRanking: 상승 TOP/약세 표기", async () => {
  const rows = [
    row("서울", "202601", 100), row("서울", "202602", 102), row("서울", "202603", 105), row("서울", "202604", 110),
    row("대구", "202601", 100), row("대구", "202602", 99), row("대구", "202603", 98), row("대구", "202604", 97),
  ];
  const fake = async () => ({ text: async () => JSON.stringify({ SttsApiTblData: [{ head: [] }, { row: rows }] }) });
  const res = await R.riseRanking({ months: 3, top: 5, deps: { fetchImpl: fake } });
  assert.equal(res.ok, true);
  assert.equal(res.asOf, "202604");
  assert.equal(res.up[0].region, "서울");
  const txt = R.formatRanking(res);
  assert.match(txt, /서울 \+10%/);
  assert.match(txt, /대구 -3%/);
  assert.doesNotMatch(txt, /\+-/); // 부호 버그 없음
});
