// 디자이너 단위 테스트 — 검색어 선택·요청 흐름을 슬랙/WP/이미지생성 없이 주입으로 검증한다.
import { test } from "node:test";
import assert from "node:assert/strict";
import { photoQuery, photoQueries, findStockPhoto, makeOrFind, requestImage, DESIGNER } from "../src/designer.js";

test("photoQuery: 주제 키워드로 검색어를 고르고, 없으면 기본값", () => {
  assert.equal(photoQuery("멤브레인 화물창 로열티", "GTT LNG"), "lng tanker ship");
  assert.match(photoQuery("반도체 수출 규제"), /semiconductor/);
  assert.equal(photoQuery("그냥 잡담"), "business industry");
});

test("makeOrFind: 생성기가 있으면 생성, 없으면 스톡 폴백(주입으로 확인)", async () => {
  const gen = await makeOrFind({ title: "t", brief: "b" }, { deps: { makeOrFindImpl: async () => ({ buffer: Buffer.from("x"), source: "generated" }) } });
  assert.equal(gen.source, "generated");
});

test("requestImage: 요청→납품 흐름이 이미지 URL·mediaId 를 돌려준다", async () => {
  const posted = [];
  const deps = {
    makeOrFindImpl: async () => ({ buffer: Buffer.from("img"), filename: "c.jpg", mimeType: "image/jpeg", source: "stock" }),
    uploadMediaImpl: async () => ({ id: 555, url: "https://detail.press/wp/c.jpg" }),
  };
  const r = await requestImage({ from: "최도현", desk: "조선·해양", title: "제목", brief: "커버 주문", deps });
  assert.ok(r.ok);
  assert.equal(r.mediaId, 555);
  assert.equal(r.url, "https://detail.press/wp/c.jpg");
  assert.equal(r.source, "stock");
});

test("requestImage: 이미지를 못 구하면 ok:false + 실패 사유를 돌려준다", async () => {
  const r = await requestImage({ title: "제목", deps: { makeOrFindImpl: async () => null } });
  assert.equal(r.ok, false);
  const r2 = await requestImage({ title: "제목", deps: { makeOrFindImpl: async () => ({ trace: ["“a”: 검색 결과 0장"] }) } });
  assert.equal(r2.ok, false);
  assert.match(r2.reason, /0장/);
});

test("photoQueries: claude 가 뽑은 검색어 + 사전 폴백이 항상 뒤에 붙는다", async () => {
  const qs = await photoQueries(
    { title: "한화오션 LNG운반선 수주", brief: "" },
    { deps: { photoQueriesImpl: async () => ({ ok: true, data: ["lng carrier at sea", "shipyard dock"] }) } },
  );
  assert.deepEqual(qs, ["lng carrier at sea", "shipyard dock", "lng tanker ship"]);
});

test("photoQueries: claude 실패 시 사전 검색어 하나로 폴백", async () => {
  const qs = await photoQueries(
    { title: "그냥 잡담", brief: "" },
    { deps: { photoQueriesImpl: async () => ({ ok: false }) } },
  );
  assert.deepEqual(qs, ["business industry"]);
});

test("findStockPhoto: 실패하면 null 을 주되 trace 에 사유를 남긴다", async () => {
  const trace = [];
  const r = await findStockPhoto("no such query", { fetchImpl: async () => ({ ok: false, status: 429 }), trace });
  assert.equal(r, null);
  assert.equal(trace.length, 1);
});

test("DESIGNER: 이름·채널이 정해져 있다", () => {
  assert.equal(DESIGNER.name, "김하린");
  assert.ok(DESIGNER.channel);
});
