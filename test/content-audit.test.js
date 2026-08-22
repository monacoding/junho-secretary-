// 발행물 감사 루프 단위 테스트 — 글 결함 판정과 "반복 결함 → 제작 규칙 승격" 학습 로직.
// 영상 검사는 ffmpeg/ffprobe 실물이 필요해 여기선 다루지 않는다(CLI 실측으로 검증).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// 결함 로그·규칙 파일을 임시 폴더로 격리 (모듈 import 전에 지정)
const TMP = mkdtempSync(join(tmpdir(), "audit-"));
process.env.AUDIT_DIR = TMP;

const A = await import("../src/content-audit.js");
const { auditRules } = await import("../src/audit-rules.js");

const post = (html, id = 1) => ({ id, link: "https://x", content: { rendered: html } });
const DISC = "이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.";
const IMGS = '<img src="a"><img src="b"><img src="c"><img src="d">';
const types = (p) => A.auditPostHtml(p).map((d) => d.type);

test("정상 글은 결함 없음", () => {
  // 고지문 상단 + 사진 4장 + 비교 훅 도입 + 문장 종결 — 모든 규칙을 만족하는 글.
  const html = `<p>${DISC}</p>${IMGS}<p>목에 거는 거 vs 손에 드는 거, 둘 중 뭘 살지 고민했다. 결론부터 말하면 시원하게 쓸 만합니다.</p>`;
  assert.deepEqual(types(post(html)), []);
});

test("고지문이 하단에만 있으면 상단 누락으로 잡는다", () => {
  const html = `<p>${"길게 늘어난 본문 ".repeat(20)}</p>${IMGS}<p>${DISC}</p>`;
  assert.ok(types(post(html)).includes("no_disclosure_top"));
});

test("사진이 4장 미만이면 잡는다", () => {
  assert.ok(types(post(`<p>${DISC}</p><img src="a"><p>끝입니다.</p>`)).includes("few_images"));
});

test("가격 표현이 남아 있으면 잡는다", () => {
  const t = types(post(`<p>${DISC}</p>${IMGS}<p>19,800원에 살 수 있어요.</p>`));
  assert.ok(t.includes("price_leak"));
  assert.ok(types(post(`<p>${DISC}</p>${IMGS}<p>2만 원 정도 합니다.</p>`)).includes("price_leak"));
});

test("도입부가 비교 구도가 아니면 잡는다", () => {
  const flat = `<p>${DISC}</p>${IMGS}<p>이 제품은 여름철에 쓰기 좋은 넥밴드 선풍기입니다.</p>`;
  assert.ok(types(post(flat)).includes("weak_hook"));
});

test("비교 구도로 열면 훅 결함 없음 — 제목이든 첫 문단이든", () => {
  const body = `<p>${DISC}</p>${IMGS}<p>목에 거는 거랑 손에 드는 거 둘 중 뭘 살지 3일 고민했다.</p>`;
  assert.ok(!types(post(body)).includes("weak_hook"));

  const byTitle = { id: 2, title: { rendered: "손선풍기 vs 넥밴드, 뭘 살까" },
    content: { rendered: `<p>${DISC}</p>${IMGS}<p>올여름 잘 썼습니다.</p>` } };
  assert.ok(!types(byTitle).includes("weak_hook"));
});

test("문장 중간에서 끝난 본문을 잡는다", () => {
  assert.ok(types(post(`<p>${DISC}</p>${IMGS}<p>이 제품은 특히 더운 여름에 쓰기</p>`)).includes("truncated_post"));
});

test("같은 결함이 3회 쌓이면 제작 규칙으로 승격되고, 두 번 올라가지 않는다", () => {
  const d = (target) => [{ type: "seg_clipped", sev: "critical", target, detail: "말끝 절단" }];

  assert.deepEqual(A.recordDefects(d("a.mp4")), [], "1회는 승격 안 함");
  assert.deepEqual(A.recordDefects(d("b.mp4")), [], "2회도 승격 안 함");

  const promoted = A.recordDefects(d("c.mp4"));
  assert.equal(promoted.length, 1, "3회째에 승격");
  assert.equal(promoted[0].type, "seg_clipped");

  assert.deepEqual(A.recordDefects(d("d.mp4")), [], "이미 규칙이 된 유형은 다시 승격하지 않음");

  const rules = readFileSync(join(TMP, "RULES.md"), "utf8");
  assert.equal((rules.match(/<!--seg_clipped-->/g) || []).length, 1, "규칙은 한 줄만 남는다");
});

test("승격된 규칙은 제작 프롬프트 블록으로 나온다", () => {
  const block = auditRules();
  assert.match(block, /반드시 지켜라/);
  assert.match(block, /말끝이 잘린 것이다/);
  assert.ok(!block.includes("<!--"), "주석 마커는 프롬프트에 새지 않는다");
  assert.ok(!block.includes("근거:"), "근거 메모는 프롬프트에 넣지 않는다");
});
