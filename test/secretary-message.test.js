// secretary-message 단위 테스트 — 슬롯 추출 + 초안(주입 claude) + 폴백.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.SECRETARY_DIR = mkdtempSync(join(tmpdir(), "msg-"));
const M = await import("../src/secretary-message.js");

test("parseMessageRequest: 채널/톤/상대 추출", () => {
  const r = M.parseMessageRequest("거래처에 내일 미팅 가능한지 정중하게 메일 써줘");
  assert.equal(r.channel, "email");
  assert.equal(r.tone, "formal");
  assert.equal(r.recipient, "거래처");
});

test("draftMessage: claude 2변형(메일은 subject)", async () => {
  const runJson = async () => ({ ok: true, data: { variants: [
    { label: "정중", subject: "미팅 일정 문의", body: "안녕하세요..." },
    { label: "간결", subject: "미팅 문의", body: "안녕하세요 간단히..." },
  ] } });
  const res = await M.draftMessage("거래처에 정중하게 메일 써줘", { deps: { runJson } });
  assert.equal(res.via, "claude");
  assert.equal(res.variants.length, 2);
  assert.ok(res.variants[0].subject); // 메일이라 제목 포함
});

test("draftMessage: claude 실패 → 템플릿 폴백([빈칸] 유지)", async () => {
  const runJson = async () => ({ ok: false, error: "x" });
  const res = await M.draftMessage("정중하게 메일 써줘", { deps: { runJson } }); // 상대 불명
  assert.equal(res.via, "template");
  assert.ok(res.variants.length >= 1);
  assert.match(res.variants.map((v) => v.body).join(""), /\[상대\]/);
});

test("buildDraftPrompt: 상대 선호(prefs) 주입", () => {
  const p = M.buildDraftPrompt({ recipient: "거래처", channel: "email", tone: "formal", purpose: "x", prefs: "짧고 공손하게" });
  assert.match(p, /짧고 공손하게/);
});

test.after(() => rmSync(process.env.SECRETARY_DIR, { recursive: true, force: true }));
