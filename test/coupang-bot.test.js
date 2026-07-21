// 쿠팡 자동 발행 글의 마크다운 조립 회귀 테스트 — 상품명 대괄호와 이미지 크기 고정.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mdText, sizeImages } from "../src/coupang-bot.js";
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

test("sizeImages: 대표 사진 440px, 비교 사진 220px 로 폭을 고정한다", () => {
  const html = mdToHtml(
    "![대표](https://img/a.jpg)\n\n## 같이 비교해 볼 만한 상품\n\n![비교](https://img/b.jpg)"
  );
  const out = sizeImages(html);
  const [head, tail] = out.split("<h2>같이 비교해 볼 만한 상품</h2>");

  assert.ok(head.includes("max-width:min(100%,440px)"));
  assert.ok(tail.includes("max-width:min(100%,220px)"));
  assert.ok(!tail.includes("440px"));
  assert.equal((out.match(/loading="lazy"/g) || []).length, 2);
});

test("sizeImages: 비교 섹션이 없어도 대표 크기를 적용한다", () => {
  const out = sizeImages(mdToHtml("![대표](https://img/a.jpg)"));
  assert.ok(out.includes("max-width:min(100%,440px)"));
});
