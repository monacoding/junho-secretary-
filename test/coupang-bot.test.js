// 쿠팡 자동 발행 글의 마크다운 조립 회귀 테스트 — 상품명 대괄호와 이미지 크기 고정.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mdText, sizeImages, spreadPhotos } from "../src/coupang-bot.js";
import { mdToHtml } from "../src/markdown.js";

test("mdText: 상품명의 대괄호를 걷어낸다", () => {
  assert.equal(mdText("[KC인증] 더루마 넥밴드 선풍기"), "KC인증 더루마 넥밴드 선풍기");
  assert.equal(mdText("[본사직영][1+1] 쿨매트"), "본사직영1+1 쿨매트");
  assert.equal(mdText("대괄호 없는 상품명"), "대괄호 없는 상품명");
  assert.equal(mdText(undefined), "");
});

test("대괄호 상품명을 넣어도 마크다운 링크가 깨지지 않는다", () => {
  const name = "[KC인증] 넥밴드 선풍기";
  const url = "https://link.coupang.com/re/AFFSDP?lptag=AF1&token=31850C%7CMIXED";

  // 이스케이프 없이 넣으면 링크가 깨져 URL 이 본문에 그대로 샌다(회귀 방지 대상)
  const broken = mdToHtml(`**[${name} 보러 가기](${url})**`);
  assert.ok(!broken.includes(`href="${url}"`), "가공 없이 넣으면 링크가 깨져야 한다(전제 확인)");

  const fixed = mdToHtml(`**[${mdText(name)} 보러 가기](${url})**`);
  assert.ok(fixed.includes(`href="${url}"`));
  assert.ok(fixed.includes("KC인증 넥밴드 선풍기 보러 가기"));
});

test("sizeImages: 모든 사진의 폭을 하나로 묶는다", () => {
  const out = sizeImages(mdToHtml("![대표](https://img/a.jpg)\n\n![상황](https://img/b.jpg)"));
  assert.equal((out.match(/max-width:min\(100%,560px\)/g) || []).length, 2);
  assert.equal((out.match(/loading="lazy"/g) || []).length, 2);
});

test("spreadPhotos: 첫 소제목은 건너뛰고 이후 소제목 앞에 한 장씩 끼운다", () => {
  const body = ["도입 문단", "", "## 첫째", "내용1", "", "## 둘째", "내용2", "", "## 셋째", "내용3"].join("\n");
  const photos = [
    { url: "https://p/1.jpg", alt: "장면1", photographer: "김작가" },
    { url: "https://p/2.jpg", alt: "장면2", photographer: "" },
  ];
  const out = spreadPhotos(body, photos);

  assert.equal((out.match(/!\[/g) || []).length, 2);
  assert.ok(out.indexOf("https://p/1.jpg") < out.indexOf("## 둘째"), "첫 사진은 둘째 소제목 앞");
  assert.ok(out.indexOf("## 첫째") < out.indexOf("https://p/1.jpg"), "첫 소제목 앞에는 안 넣는다");
  assert.ok(out.indexOf("https://p/2.jpg") < out.indexOf("## 셋째"));
  assert.ok(out.includes("(사진: 김작가/Pexels)"));
  assert.ok(out.includes("(사진: Pexels)"), "작가명이 없으면 출처만 적는다");
});

test("spreadPhotos: 사진이 없거나 소제목이 없으면 본문을 그대로 둔다", () => {
  const body = "## 하나뿐인 소제목\n내용";
  assert.equal(spreadPhotos(body, []), body);
  assert.equal(spreadPhotos(body, [{ url: "https://p/1.jpg", alt: "x" }]), body);
});
