// 통근(ODsay) 단위 테스트 — 지점 좌표 해석 + 경로 파싱(주입) + 최속 선택 + 표기.
import { test } from "node:test";
import assert from "node:assert/strict";
const T = await import("../src/transit.js");

test("resolvePlace: 등록 지점/부분매칭/미등록", () => {
  assert.equal(T.resolvePlace("운정중앙역").name, "운정중앙역");
  assert.equal(T.resolvePlace("서울 파이낸스 센터").name, "서울파이낸스센터");
  assert.equal(T.resolvePlace("식사동위시티").name, "식사동위시티");
  assert.equal(T.resolvePlace("없는곳"), null);
});

const fakePaths = (times) => async () => ({
  text: async () => JSON.stringify({
    result: { path: times.map((t) => ({ pathType: 1, info: { totalTime: t, payment: 2050, subwayTransitCount: 2, busTransitCount: 0, totalWalk: 500 } })) },
  }),
});

test("transitPaths: 경로 파싱(주입)", async () => {
  const paths = await T.transitPaths({ sx: 1, sy: 2, ex: 3, ey: 4, key: "k", fetchImpl: fakePaths([70, 65]) });
  assert.equal(paths.length, 2);
  assert.equal(paths[0].totalTime, 70);
});

test("transitPaths: 키 없으면 에러", async () => {
  await assert.rejects(T.transitPaths({ sx: 1, sy: 2, ex: 3, ey: 4, key: "" }), /ODSAY_KEY/);
});

test("transitPaths: ODsay 오류 전달", async () => {
  const fake = async () => ({ text: async () => JSON.stringify({ error: [{ message: "ApiKeyAuthFailed" }] }) });
  await assert.rejects(T.transitPaths({ sx: 1, sy: 2, ex: 3, ey: 4, key: "k", fetchImpl: fake }), /ApiKeyAuthFailed/);
});

test("commute: 최속 경로 선택", async () => {
  const r = await T.commute("운정중앙역", "서울파이낸스센터", { deps: { key: "k", fetchImpl: fakePaths([69, 74, 71]) } });
  assert.equal(r.ok, true);
  assert.equal(r.best.totalTime, 69);
  assert.equal(r.count, 3);
});

test("commute: 미등록 지점 실패", async () => {
  const r = await T.commute("없는곳", "서울파이낸스센터", { deps: { key: "k" } });
  assert.equal(r.ok, false);
  assert.match(r.error, /출발지 좌표/);
});

test("compareCommute: 빠른 순 정렬", async () => {
  let call = 0;
  const fetchImpl = async (...a) => { call++; return fakePaths(call === 1 ? [69] : [67])(...a); };
  const res = await T.compareCommute(["운정중앙역", "식사동위시티"], "서울파이낸스센터", { deps: { key: "k", fetchImpl } });
  assert.equal(res.results[0].best.totalTime, 67); // 더 빠른 게 앞
  assert.match(T.formatCompare(res), /빠른 순/);
});
