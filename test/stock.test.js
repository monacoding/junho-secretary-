// stock(주가 조회) 단위 테스트 — 심볼 추출/감지(순수) + getQuote(주입 fetch).
import { test } from "node:test";
import assert from "node:assert/strict";

const S = await import("../src/stock.js");

test("extractSymbol: 별칭/티커", () => {
  assert.equal(S.extractSymbol("테슬라 주가 알려줘"), "TSLA");
  assert.equal(S.extractSymbol("엔비디아 얼마야"), "NVDA");
  assert.equal(S.extractSymbol("AAPL 시세"), "AAPL");
});

test("looksLikeStockQuery: 종목명+가격어 감지", () => {
  assert.equal(S.looksLikeStockQuery("테슬라 얼마야"), true);
  assert.equal(S.looksLikeStockQuery("엔비디아 어때"), true);
  assert.equal(S.looksLikeStockQuery("애플 올랐어?"), true);
  assert.equal(S.looksLikeStockQuery("테슬라 주가"), true);
  assert.equal(S.looksLikeStockQuery("오늘 날씨 어때"), false); // 종목 없으면 false
  assert.equal(S.looksLikeStockQuery("테슬라로 테스트"), false); // 가격어 없으면 false
});

test("getQuote: 주입 fetch로 시세 파싱", async () => {
  const fetchImpl = async () => ({ ok: true, status: 200, json: async () => ({ c: 379.71, d: 4.59, dp: 1.22, o: 370, h: 387.8, l: 368.6, pc: 375.12 }) });
  const q = await S.getQuote("TSLA", { apiKey: "k", fetchImpl });
  assert.equal(q.ok, true);
  assert.equal(q.price, 379.71);
  assert.match(S.formatQuoteReply(q), /TSLA.*379\.71/);
});

test("getQuote: 키 없으면 no_key", async () => {
  const saved = process.env.FINNHUB_API_KEY;
  delete process.env.FINNHUB_API_KEY;
  const q = await S.getQuote("TSLA", { fetchImpl: async () => ({ ok: true, json: async () => ({}) }) });
  assert.equal(q.ok, false);
  assert.equal(q.error, "no_key");
  if (saved !== undefined) process.env.FINNHUB_API_KEY = saved;
});

test("handleStockQuery: 심볼 못 찾으면 되물음", async () => {
  const r = await S.handleStockQuery("그냥 아무말", { deps: { apiKey: "k", fetchImpl: async () => ({ ok: true, json: async () => ({ c: 0 }) }) } });
  assert.match(r, /어떤 종목/);
});
