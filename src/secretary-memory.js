// 비서 기억 & 맥락 레이어 — 한준호가 "맥락"을 갖게 해주는 모듈.
//  1) conversation.jsonl : 대화 이력(append-only, 캡 + 원자적 rotate)
//  2) memory.md          : 형에 대한 취향/사실(명시적 "기억해줘/잊어줘")
//  3) refs.json          : 직전에 다룬 항목 포인터("아까 그거" 해소용)
//  4) buildContextBlock  : claude 호출에 끼워넣을 압축 맥락 블록
// 외부 의존성 0 — node 내장 + secretary-store 의 KST/경로 관례 재사용.
// 모든 I/O 는 best-effort(try/catch) — 기억 실패가 봇 루프를 절대 안 죽이게.
import {
  mkdirSync, readFileSync, existsSync, appendFileSync, statSync,
} from "node:fs";
import { join } from "node:path";
import { ROOT, USER_CALL } from "./config.js";
import { epochToKst, todayKst } from "./secretary-store.js";
import * as store from "./secretary-store.js";
import { atomicWrite, atomicWriteJson } from "./util.js";

// 데이터 폴더는 store 와 동일 관례(SECRETARY_DIR 우선)로 결정 → 테스트 격리 공유.
function dir() {
  return process.env.SECRETARY_DIR || join(ROOT, "secretary");
}
export const paths = {
  get conversation() { return join(dir(), "conversation.jsonl"); },
  get memory() { return join(dir(), "memory.md"); },
  get refs() { return join(dir(), "refs.json"); },
};

const CONV_CAP = Number(process.env.SECRETARY_CONV_CAP || 500); // 보관 턴 수
const CONV_TRIGGER = CONV_CAP * 2; // 이만큼 넘으면 rotate

function clip(s, n) {
  s = (s || "").replace(/\s+/g, " ").trim();
  return s.length > n ? s.slice(0, n) + "…" : s;
}

// ── 1) 대화 로그 (JSONL, append-only) ─────────────────────────
// 한 턴 기록. 봇 루프는 busy 플래그로 직렬화되므로 동시 append 우려 없음.
export function logTurn({ chatId, text, intent, via, reply, sideEffects } = {}, now = new Date()) {
  try {
    mkdirSync(dir(), { recursive: true });
    const rec = {
      ts: now.getTime(),
      kst: epochToKst(now.getTime()),
      chatId: chatId != null ? String(chatId) : null,
      text: clip(text, 400),
      intent: intent || null,
      via: via || null,
      reply: clip(reply, 400),
      fx: sideEffects || [],
    };
    appendFileSync(paths.conversation, JSON.stringify(rec) + "\n", "utf8");
    maybeRotate();
  } catch { /* 봇 루프로 예외를 절대 던지지 않음 */ }
}

// 최근 limit 턴(시간순). chatId 지정 시 해당 채팅만(레코드에 chatId 없으면 통과).
export function readTurns(limit = 6, { chatId = null } = {}) {
  try {
    if (!existsSync(paths.conversation)) return [];
    const lines = readFileSync(paths.conversation, "utf8").split("\n").filter(Boolean);
    const out = [];
    for (let i = lines.length - 1; i >= 0 && out.length < limit; i--) {
      try {
        const r = JSON.parse(lines[i]);
        if (chatId == null || r.chatId == null || r.chatId === String(chatId)) out.push(r);
      } catch { /* 깨진 줄은 건너뜀 */ }
    }
    return out.reverse();
  } catch { return []; }
}

// 마지막 keep 줄만 남기고 원자적으로 재작성.
export function rotateConversation(keep = CONV_CAP) {
  try {
    if (!existsSync(paths.conversation)) return 0;
    const lines = readFileSync(paths.conversation, "utf8").split("\n").filter(Boolean);
    if (lines.length <= keep) return 0;
    const body = lines.slice(-keep).join("\n") + "\n";
    atomicWrite(paths.conversation, body);
    return lines.length - keep;
  } catch { return 0; }
}
function maybeRotate() {
  try {
    // 한 줄 최소 바이트(~90)보다 작은 보수적 하한(40)으로 size 선거름:
    // 이보다 작으면 줄 수가 트리거 미만임이 확실 → 파일 읽기 생략.
    if (statSync(paths.conversation).size < CONV_TRIGGER * 40) return;
    const n = readFileSync(paths.conversation, "utf8").split("\n").filter(Boolean).length;
    // 단순 롤링 대신 '중요도 기반' 가지치기. 규모는 CONV_CAP/TRIGGER에 맞춤(안전벨트).
    if (n > CONV_TRIGGER) pruneConversation({ recentKeep: CONV_CAP, hardCap: CONV_TRIGGER });
  } catch { /* noop */ }
}

// ── 1b) 스마트 가지치기 (메모리 절약) ─────────────────────────
// 형 요구: "자주 대화한 게 아닌 것(다시 물어볼 일 없는 일회성)은 주기적으로 지워 용량 절약".
// 오래된 것부터 무조건 자르는 rotate 와 달리, '나중에 다시 참조될 신호'가 있는 턴은
// 오래돼도 보존하고, 신호 없는 잡담만 걷어낸다.
const PRUNE_RECENT_KEEP = Number(process.env.SECRETARY_PRUNE_RECENT || 120); // 최근 N턴은 무조건 유지
const PRUNE_HARD_CAP = Number(process.env.SECRETARY_PRUNE_CAP || 400); // 총 상한(안전벨트)

// 대화 텍스트에서 '주제어' 토큰(한글 2+ / 영숫자 3+). 빈도 판정용.
function convTokens(s) {
  const out = new Set();
  for (const m of String(s || "").matchAll(/[가-힣]{2,}|[A-Za-z0-9]{3,}/g)) out.add(m[0].toLowerCase());
  return out;
}

// 이 턴이 '나중에 다시 참조될 만한가'(=지우면 안 되는가) 판정.
function isSalientTurn(rec, freq, total) {
  if (Array.isArray(rec.fx) && rec.fx.length) return true; // 실제 작업 발생(일정/할일/발행 등)
  const blob = `${rec.text || ""} ${rec.reply || ""}`;
  // 구체 정보(링크·사건번호·금액·종목)는 다시 찾을 확률 높음 → 보존.
  if (/https?:\/\/|타경|\d{1,3}(,\d{3})+원?|\d+\s*억|종목|사건번호/.test(blob)) return true;
  // '자주 대화한 주제'에 속하면 보존. 단 40%+ 등장어(형·해줘 등)는 변별력 없어 제외.
  const commonCut = total * 0.4;
  for (const tok of convTokens(rec.text)) {
    const c = freq.get(tok) || 0;
    if (c >= 3 && c <= commonCut) return true;
  }
  return false;
}

// 최근 recentKeep턴은 무조건 유지, 그 이전은 '중요 신호' 있는 것만 남기고 나머지 삭제.
// 총량은 hardCap로 상한. 반환: { before, after, removed }.
export function pruneConversation({ recentKeep = PRUNE_RECENT_KEEP, hardCap = PRUNE_HARD_CAP } = {}) {
  try {
    if (!existsSync(paths.conversation)) return { before: 0, after: 0, removed: 0 };
    const recs = [];
    for (const ln of readFileSync(paths.conversation, "utf8").split("\n")) {
      if (!ln) continue;
      try { recs.push(JSON.parse(ln)); } catch { /* 깨진 줄 버림 */ }
    }
    const before = recs.length;
    if (before <= recentKeep) return { before, after: before, removed: 0 };

    const freq = new Map();
    for (const r of recs) for (const tok of convTokens(r.text)) freq.set(tok, (freq.get(tok) || 0) + 1);

    const recent = recs.slice(-recentKeep); // 직전 맥락 — 무조건 유지
    const keptOld = recs.slice(0, -recentKeep).filter((r) => isSalientTurn(r, freq, before));
    let kept = [...keptOld, ...recent];
    if (kept.length > hardCap) kept = kept.slice(-hardCap);

    atomicWrite(paths.conversation, kept.map((r) => JSON.stringify(r)).join("\n") + "\n");
    return { before, after: kept.length, removed: before - kept.length };
  } catch { return { before: 0, after: 0, removed: 0 }; }
}

// ── 2) 취향/사실 메모리 (memory.md) ───────────────────────────
const MEM_HEADER = `# ${USER_CALL} 메모리`;

// "- 아침 약 09:00  ·태그 건강  ·기억 2026-06-27"
export function parseMemoryLine(line) {
  const m = line.match(/^\s*-\s+(.*)$/);
  if (!m) return null;
  const segs = m[1].split(/\s+·/);
  const text = segs.shift().trim();
  if (!text) return null;
  const item = { text, tag: null, added: null, raw: line };
  for (const s of segs) {
    const t = s.trim();
    if (t.startsWith("태그")) item.tag = t.replace(/^태그\s*/, "").trim();
    else if (t.startsWith("기억")) item.added = t.replace(/^기억\s*/, "").trim();
  }
  return item;
}
export function formatMemoryLine({ text, tag, added }) {
  return `- ${text}` + (tag ? `  ·태그 ${tag}` : "") + (added ? `  ·기억 ${added}` : "");
}

function readMemLines() {
  try {
    if (!existsSync(paths.memory)) return [];
    return readFileSync(paths.memory, "utf8")
      .split("\n").map((l) => l.trimEnd()).filter((l) => /^\s*-\s/.test(l));
  } catch { return []; }
}
function writeMem(lines) {
  mkdirSync(dir(), { recursive: true });
  const body = [MEM_HEADER, ...lines].join("\n") + "\n";
  atomicWrite(paths.memory, body);
}

export function listMemory() {
  return readMemLines().map(parseMemoryLine).filter(Boolean);
}
export function addMemory({ text, tag = null, added = null }, now = new Date()) {
  const clean = (text || "").trim();
  if (!clean) return null;
  const items = listMemory();
  const dup = items.find((it) => it.text === clean);
  if (dup) return dup; // 같은 사실 중복 저장 방지
  const item = { text: clean, tag, added: added || todayKst(now) };
  items.push(item);
  writeMem(items.map(formatMemoryLine));
  return item;
}
// matcher: 문자열(부분일치) | 인덱스 | 함수. 반환: 지운 개수.
export function removeMemory(matcher) {
  const items = listMemory();
  let pred;
  if (typeof matcher === "function") pred = matcher;
  else if (typeof matcher === "number") pred = (_it, i) => i === matcher;
  else {
    const needle = String(matcher).trim();
    if (!needle) return 0;
    pred = (it) => it.text.includes(needle);
  }
  const kept = items.filter((it, i) => !pred(it, i));
  const removed = items.length - kept.length;
  if (removed) writeMem(kept.map(formatMemoryLine));
  return removed;
}

// ── 3) 직전 다룬 항목 포인터 (refs.json) ──────────────────────
// ref: { kind:"schedule"|"todo"|"reminder", key, date?, time?, datetime?, text? }
export function getLastRef() {
  try { return JSON.parse(readFileSync(paths.refs, "utf8")); } catch { return null; }
}
export function setLastRef(ref, now = new Date()) {
  try {
    mkdirSync(dir(), { recursive: true });
    atomicWriteJson(paths.refs, { ...ref, ts: now.getTime() });
  } catch { /* noop */ }
}

// ── 4) 맥락 블록 빌더 (토큰 예산 작게) ────────────────────────
// 최근 대화 + 기억 사실 + 현재 상태 요약 + 직전 항목 → claude 프롬프트에 주입.
export function buildContextBlock({ chatId = null, now = new Date(), turns = 6, clipLen = 100 } = {}) {
  const parts = [];

  const recent = readTurns(turns, { chatId });
  if (recent.length) {
    parts.push("[최근 대화]");
    for (const t of recent) {
      if (t.text) parts.push(`${USER_CALL}: ${clip(t.text, clipLen)}`);
      if (t.reply) parts.push(`나: ${clip(t.reply, clipLen)}`);
    }
  }

  const mem = listMemory().slice(0, 10);
  if (mem.length) {
    parts.push(`[${USER_CALL}에 대해 기억하는 것]`);
    for (const m of mem) parts.push(`- ${m.text}`);
  }

  try {
    const today = store.todayKst(now);
    const allTodos = store.listTodos();
    const todos = allTodos.slice(0, 3);
    const sched = store.listSchedule({ from: today, to: today });
    parts.push("[현재 상태]");
    parts.push(`할 일 ${allTodos.length}개` + (todos.length ? `: ${todos.map((t) => t.text).join(", ")}` : ""));
    parts.push(`오늘 일정 ${sched.length}개` + (sched.length ? `: ${sched.map((s) => `${s.time} ${s.title}`).join(", ")}` : ""));
  } catch { /* 상태 요약 실패는 무시 */ }

  const ref = getLastRef();
  if (ref?.key) parts.push(`[직전에 다룬 항목] ${ref.kind}: ${ref.key}`);

  return parts.join("\n");
}
