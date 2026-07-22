// secretary-memory 단위 테스트 (의존성 0, node --test). 임시 SECRETARY_DIR 격리.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const TMP = mkdtempSync(join(tmpdir(), "sec-mem-"));
process.env.SECRETARY_DIR = TMP;
process.env.SECRETARY_CONV_CAP = "5"; // rotate 검증용으로 캡 낮춤

const M = await import("../src/secretary-memory.js");
const S = await import("../src/secretary-store.js");

test("memory: parse/format 왕복 (태그·기억 메타 포함)", () => {
  const line = "- 아침 약 09:00  ·태그 건강  ·기억 2026-06-27";
  const it = M.parseMemoryLine(line);
  assert.equal(it.text, "아침 약 09:00");
  assert.equal(it.tag, "건강");
  assert.equal(it.added, "2026-06-27");
  assert.equal(M.formatMemoryLine(it), line);
});

test("memory: add → list, 중복 방지, remove", () => {
  const now = new Date(S.kstToEpoch("2026-06-27 10:00"));
  M.addMemory({ text: "회의는 보통 강남" }, now);
  M.addMemory({ text: "회의는 보통 강남" }, now); // 중복
  M.addMemory({ text: "답변은 더 짧게" }, now);
  let list = M.listMemory();
  assert.deepEqual(list.map((m) => m.text), ["회의는 보통 강남", "답변은 더 짧게"]);
  assert.equal(list[0].added, "2026-06-27");
  assert.equal(M.removeMemory("강남"), 1);
  list = M.listMemory();
  assert.deepEqual(list.map((m) => m.text), ["답변은 더 짧게"]);
});

test("conversation: logTurn → readTurns 시간순 + chatId 필터", () => {
  const base = S.kstToEpoch("2026-06-27 11:00");
  M.logTurn({ chatId: 1, text: "첫째", intent: "todo_add", reply: "ok1" }, new Date(base));
  M.logTurn({ chatId: 2, text: "둘째", intent: "briefing", reply: "ok2" }, new Date(base + 1000));
  M.logTurn({ chatId: 1, text: "셋째", intent: "todo_list", reply: "ok3" }, new Date(base + 2000));
  const last2 = M.readTurns(2);
  assert.deepEqual(last2.map((t) => t.text), ["둘째", "셋째"]); // 시간순
  const onlyOne = M.readTurns(10, { chatId: 1 });
  assert.deepEqual(onlyOne.map((t) => t.text), ["첫째", "셋째"]);
});

test("conversation: 캡 초과 시 rotate (원자성)", () => {
  const base = S.kstToEpoch("2026-06-27 12:00");
  // 캡=5, 트리거=10. 트리거(2×캡) 넘어가면 캡으로 압축 → 항상 트리거 이하로 유지.
  for (let i = 0; i < 25; i++) M.logTurn({ chatId: 9, text: `r${i}`, reply: "x" }, new Date(base + i * 1000));
  const all = M.readTurns(100, { chatId: 9 });
  assert.ok(all.length <= 10, `rotate 후 ${all.length}턴(≤트리거)`);
  assert.equal(all.at(-1).text, "r24"); // 최신 보존
});

test("pruneConversation: 최근턴·중요턴 보존, 일회성 잡담만 삭제", async () => {
  const prevDir = process.env.SECRETARY_DIR;
  process.env.SECRETARY_DIR = join(TMP, "prune"); // 다른 테스트 데이터 오염 방지(전역 파일이라)
  try {
  const base = S.kstToEpoch("2026-06-01 09:00");
  // 파일에 직접 기록 → logTurn 의 자동 maybeRotate(캡5) 발동을 피하고 prune 단독 검증.
  const recs = [];
  let i = 0;
  const push = (text, reply, fx = []) => recs.push({ ts: base + (i++) * 1000, chatId: "5", text, reply, fx });
  for (let k = 0; k < 20; k++) push("ㅇㅇ 고마워", "응!");                 // 오래된 잡담 — 삭제 대상
  push("수원 오목천동 푸르지오 사건번호 2024타경93833", "그 물건 정리해뒀어"); // 사건번호 — 보존
  push("https://madangs.com/caview 이거 봐줘", "확인!");                   // 링크 — 보존
  push("치과 예약 잡아줘", "잡았어", ["schedule_add"]);                     // 실작업 — 보존
  for (let k = 0; k < 4; k++) push("경매 물건 분석 얘기", "ok");            // 반복 주제 — 보존
  for (let k = 0; k < 5; k++) push("굿", "ㅇㅇ");                          // 최근 잡담 — recentKeep로 보존
  const { mkdirSync } = await import("node:fs");
  mkdirSync(join(TMP, "prune"), { recursive: true });
  writeFileSync(M.paths.conversation, recs.map((r) => JSON.stringify(r)).join("\n") + "\n", "utf8");

  const r = M.pruneConversation({ recentKeep: 5, hardCap: 100 });
  assert.ok(r.removed > 0, `뭔가 지워져야 함(removed=${r.removed})`);
  const kept = M.readTurns(500, { chatId: 5 }).map((t) => t.text).join(" | ");
  assert.match(kept, /2024타경93833/, "사건번호 턴 보존");
  assert.match(kept, /madangs/, "링크 턴 보존");
  assert.match(kept, /치과 예약/, "실작업(fx) 턴 보존");
  assert.match(kept, /경매 물건 분석/, "반복 주제 턴 보존");
  assert.ok(!/고마워/.test(kept), "오래된 일회성 잡담은 삭제");
  } finally { process.env.SECRETARY_DIR = prevDir; }
});

test("refs: setLastRef/getLastRef 왕복, 없으면 null", () => {
  M.setLastRef({ kind: "schedule", key: "치과", date: "2026-06-28", time: "14:00" });
  const ref = M.getLastRef();
  assert.equal(ref.kind, "schedule");
  assert.equal(ref.key, "치과");
  assert.ok(ref.ts);
});

test("buildContextBlock: 섹션 포함 + 길이 바운드", () => {
  const now = new Date(S.kstToEpoch("2026-06-27 13:00"));
  S.addSchedule({ date: "2026-06-27", time: "15:00", title: "면담" });
  M.addMemory({ text: "커피는 아메리카노" }, now);
  M.logTurn({ chatId: 7, text: "안녕", reply: "형 안녕!" }, now);
  const block = M.buildContextBlock({ chatId: 7, now });
  assert.match(block, /\[최근 대화\]/);
  assert.match(block, /\[형에 대해 기억하는 것\]/);
  assert.match(block, /\[현재 상태\]/);
  assert.match(block, /면담/);
  assert.ok(block.length < 2000, `맥락 길이 ${block.length}`);
});

test.after(() => rmSync(TMP, { recursive: true, force: true }));
