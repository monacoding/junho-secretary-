// 아침 브리핑 포매터 단위 테스트 — 통계 응답을 표시 문자열로 바꾸는 순수 함수만 검증(네트워크 없음).
import { test } from "node:test";
import assert from "node:assert/strict";
import { trendLine, topPostsLines, referrerLines } from "../src/newsroom-brief.js";

test("trendLine: visits.data 에서 views 열만 뽑아 잇는다", () => {
  const visits = { fields: ["period", "views", "visitors"], data: [["a", 10, 5], ["b", 20, 8]] };
  assert.equal(trendLine(visits), "10 · 20");
  assert.equal(trendLine(null), "");
});

test("topPostsLines: post 타입만, 상위 5개, 뷰수 표기", () => {
  const top = { date: "d", days: { d: { postviews: [
    { type: "page", title: "홈", views: 999 },
    { type: "post", title: "기사A", views: 12 },
    { type: "post", title: "기사B", views: 7 },
  ] } } };
  const lines = topPostsLines(top);
  assert.equal(lines.length, 2, "page 는 제외");
  assert.match(lines[0], /기사A — 12뷰/);
});

test("referrerLines: 유입 그룹을 이름·합계로, 없으면 빈 배열", () => {
  const ref = { date: "d", days: { d: { groups: [{ name: "Search Engines", total: 4 }] } } };
  assert.match(referrerLines(ref)[0], /Search Engines 4/);
  assert.deepEqual(referrerLines({ date: "d", days: { d: { groups: [] } } }), []);
});
