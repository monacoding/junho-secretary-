// 비서 데이터 레이어 — secretary/{schedule,todo,reminders}.md 를 읽고 쓰고 정리.
// 순수 파서/포매터(테스트 대상)와 파일 I/O 를 분리한다. 시각은 모두 KST(Asia/Seoul) 기준.
// 외부 의존성 0 — node 내장 + config.ROOT 만 사용.
import { mkdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { ROOT, USER_CALL } from "./config.js";
import { atomicWrite } from "./util.js";

const KST = "Asia/Seoul";
const DAY_MS = 86400000;

// 테스트/배포에서 데이터 폴더를 갈아끼울 수 있게 런타임 결정(SECRETARY_DIR 우선).
function dir() {
  return process.env.SECRETARY_DIR || join(ROOT, "secretary");
}
export const paths = {
  get schedule() { return join(dir(), "schedule.md"); },
  get todo() { return join(dir(), "todo.md"); },
  get reminders() { return join(dir(), "reminders.md"); },
};
const HEADERS = { schedule: `# ${USER_CALL} 일정`, todo: `# ${USER_CALL} 할 일`, reminders: `# ${USER_CALL} 리마인더` };

// ── KST 시각 유틸 ─────────────────────────────────────────────
// "YYYY-MM-DD HH:MM"(KST) → epoch ms
export function kstToEpoch(dt) {
  return Date.parse(dt.trim().replace(" ", "T") + ":00+09:00");
}
// epoch ms → "YYYY-MM-DD HH:MM"(KST)
export function epochToKst(epoch) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: KST, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(new Date(epoch));
  const g = (t) => parts.find((p) => p.type === t).value;
  let hh = g("hour");
  if (hh === "24") hh = "00"; // 일부 환경의 자정 표기 보정
  return `${g("year")}-${g("month")}-${g("day")} ${hh}:${g("minute")}`;
}
// 현재 KST "YYYY-MM-DD"
export function todayKst(now = new Date()) {
  return epochToKst(now.getTime()).slice(0, 10);
}

// ── 파일 I/O (원자적 쓰기) ────────────────────────────────────
export function ensureSecretaryDir() {
  mkdirSync(dir(), { recursive: true });
}
function readItemLines(path) {
  if (!existsSync(path)) return [];
  return readFileSync(path, "utf8")
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l) => /^\s*-\s/.test(l)); // 항목 라인('- ...')만
}
function writeItems(path, kind, lines) {
  ensureSecretaryDir();
  const body = [HEADERS[kind], ...lines].join("\n") + "\n";
  atomicWrite(path, body); // 원자적 교체
}

// ── matcher: 문자열(부분일치) | 숫자(인덱스) | 함수 ──────────────
function makeMatcher(m, textOf) {
  if (typeof m === "function") return m;
  if (typeof m === "number") return (_it, i) => i === m;
  const needle = String(m).trim();
  return (it) => textOf(it).includes(needle);
}

// ── 파서 / 포매터 (순수) ──────────────────────────────────────
// 일정: "- 2026-06-25 14:00  치과 예약  @강남"
export function parseScheduleLine(line) {
  const m = line.match(/^\s*-\s+(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})\s+(.*)$/);
  if (!m) return null;
  let rest = m[3].trim();
  let place = null;
  const pm = rest.match(/\s+@(\S.*)$/);
  if (pm) { place = pm[1].trim(); rest = rest.slice(0, pm.index).trim(); }
  return { date: m[1], time: m[2], title: rest, place, raw: line };
}
export function formatScheduleLine({ date, time, title, place }) {
  return `- ${date} ${time}  ${title}${place ? `  @${place}` : ""}`;
}
// 할일: "- [ ] 내용  ·추가 YYYY-MM-DD  ·마감 YYYY-MM-DD  ·우선 높음"
export function parseTodoLine(line) {
  const m = line.match(/^\s*-\s+\[([ xX])\]\s+(.*)$/);
  if (!m) return null;
  const done = m[1].toLowerCase() === "x";
  const segs = m[2].split(/\s+·/);
  const text = segs.shift().trim();
  const item = { done, text, added: null, due: null, priority: null, raw: line };
  for (const s of segs) {
    const t = s.trim();
    if (t.startsWith("추가")) item.added = t.replace(/^추가\s*/, "").trim();
    else if (t.startsWith("마감")) item.due = t.replace(/^마감\s*/, "").trim();
    else if (t.startsWith("우선")) item.priority = t.replace(/^우선\s*/, "").trim();
  }
  return item;
}
export function formatTodoLine({ done, text, added, due, priority }) {
  return `- [${done ? "x" : " "}] ${text}` +
    (added ? `  ·추가 ${added}` : "") +
    (due ? `  ·마감 ${due}` : "") +
    (priority ? `  ·우선 ${priority}` : "");
}
// 리마인더: "- [ ] 2026-06-25 09:00  약 먹기  ·반복 매일"
export function parseReminderLine(line) {
  const m = line.match(/^\s*-\s+\[([ xX])\]\s+(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})\s+(.*)$/);
  if (!m) return null;
  const done = m[1].toLowerCase() === "x";
  let rest = m[4].trim();
  let repeat = null;
  const rm = rest.match(/\s*·반복\s*(\S.*)$/);
  if (rm) { repeat = rm[1].trim(); rest = rest.slice(0, rm.index).trim(); }
  return { done, datetime: `${m[2]} ${m[3]}`, text: rest, repeat, raw: line };
}
export function formatReminderLine({ done, datetime, text, repeat }) {
  return `- [${done ? "x" : " "}] ${datetime}  ${text}${repeat ? `  ·반복 ${repeat}` : ""}`;
}

const PRIORITY_RANK = { 높음: 0, 중간: 1, 낮음: 2 };

// ── 일정 ──────────────────────────────────────────────────────
export function listSchedule({ from = null, to = null } = {}) {
  const items = readItemLines(paths.schedule).map(parseScheduleLine).filter(Boolean);
  items.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  return items.filter((it) => (!from || it.date >= from) && (!to || it.date <= to));
}
export function addSchedule({ date, time, title, place = null }) {
  const items = listSchedule();
  const item = { date, time, title, place };
  items.push(item);
  items.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  writeItems(paths.schedule, "schedule", items.map(formatScheduleLine));
  return item;
}
// 같은 날짜+시각이 이미 있으면 충돌로 본다(분 단위 일정 가정).
export function findScheduleConflicts({ date, time }) {
  return listSchedule().filter((it) => it.date === date && it.time === time);
}
export function removeSchedule(matcher) {
  const items = listSchedule();
  const pred = makeMatcher(matcher, (it) => it.title);
  const kept = items.filter((it, i) => !pred(it, i));
  const removed = items.length - kept.length;
  if (removed) writeItems(paths.schedule, "schedule", kept.map(formatScheduleLine));
  return removed;
}
// 첫 매칭 일정을 patch({date?,time?,title?,place?})로 갱신. 반환: 갱신된 항목 또는 null.
export function updateSchedule(matcher, patch) {
  const items = listSchedule();
  const pred = makeMatcher(matcher, (it) => it.title);
  let hit = null;
  for (let i = 0; i < items.length; i++) {
    if (pred(items[i], i)) { Object.assign(items[i], patch); hit = items[i]; break; }
  }
  if (hit) {
    items.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
    writeItems(paths.schedule, "schedule", items.map(formatScheduleLine));
  }
  return hit;
}

// ── 할일 ──────────────────────────────────────────────────────
export function listTodos({ includeDone = false } = {}) {
  let items = readItemLines(paths.todo).map(parseTodoLine).filter(Boolean);
  if (!includeDone) items = items.filter((it) => !it.done);
  // 마감 임박 → 우선순위 순. 마감 없는 건 뒤로.
  items.sort((a, b) => {
    const da = a.due || "9999-99-99", db = b.due || "9999-99-99";
    if (da !== db) return da.localeCompare(db);
    return (PRIORITY_RANK[a.priority] ?? 1) - (PRIORITY_RANK[b.priority] ?? 1);
  });
  return items;
}
function allTodos() { return readItemLines(paths.todo).map(parseTodoLine).filter(Boolean); }
export function addTodo({ text, due = null, priority = null, added = null }) {
  const items = allTodos();
  const item = { done: false, text, added: added || todayKst(), due, priority };
  items.push(item);
  writeItems(paths.todo, "todo", items.map(formatTodoLine));
  return item;
}
export function completeTodo(matcher) {
  const items = allTodos();
  const pred = makeMatcher(matcher, (it) => it.text);
  let hit = null;
  for (let i = 0; i < items.length; i++) {
    if (!items[i].done && pred(items[i], i)) { items[i].done = true; hit = items[i]; break; }
  }
  if (hit) writeItems(paths.todo, "todo", items.map(formatTodoLine));
  return hit;
}
// 완료 항목을 파일 아래로 모은다. 반환: 정리된 개수.
export function sweepDoneTodos() {
  const items = allTodos();
  const undone = items.filter((it) => !it.done);
  const done = items.filter((it) => it.done);
  if (!done.length) return 0;
  writeItems(paths.todo, "todo", [...undone, ...done].map(formatTodoLine));
  return done.length;
}

// ── 리마인더 ──────────────────────────────────────────────────
function allReminders() { return readItemLines(paths.reminders).map(parseReminderLine).filter(Boolean); }
function sortReminders(items) {
  return items.sort((a, b) => a.datetime.localeCompare(b.datetime));
}
export function listReminders({ includeDone = false } = {}) {
  let items = sortReminders(allReminders());
  if (!includeDone) items = items.filter((it) => !it.done);
  return items;
}
export function addReminder({ datetime, text, repeat = null }) {
  const items = allReminders();
  const item = { done: false, datetime, text, repeat };
  items.push(item);
  sortReminders(items);
  writeItems(paths.reminders, "reminders", items.map(formatReminderLine));
  return item;
}
export function completeReminder(matcher) {
  const items = allReminders();
  const pred = makeMatcher(matcher, (it) => it.text);
  let hit = null;
  for (let i = 0; i < items.length; i++) {
    if (!items[i].done && pred(items[i], i)) { items[i].done = true; hit = items[i]; break; }
  }
  if (hit) writeItems(paths.reminders, "reminders", items.map(formatReminderLine));
  return hit;
}
// now(기본 현재) 이전 + 미완료 = 발화 대상.
export function dueReminders(now = new Date()) {
  const nowEpoch = now.getTime();
  return listReminders().filter((it) => kstToEpoch(it.datetime) <= nowEpoch);
}
// 반복 주기를 다음 시각으로 전진. 없으면 null(=1회성).
function nextDatetime(datetime, repeat) {
  if (!repeat) return null;
  const base = kstToEpoch(datetime);
  if (/매일/.test(repeat)) return epochToKst(base + DAY_MS);
  if (/매주/.test(repeat)) return epochToKst(base + 7 * DAY_MS);
  if (/매시간|매시/.test(repeat)) return epochToKst(base + 3600000);
  if (/매월|매달/.test(repeat)) {
    const [d, t] = datetime.split(" ");
    let [y, mo, day] = d.split("-").map(Number);
    mo += 1;
    if (mo > 12) { mo = 1; y += 1; }
    const dim = new Date(Date.UTC(y, mo, 0)).getUTCDate(); // 해당 월 말일
    const dd = Math.min(day, dim); // 31일 → 2월이면 말일로 클램프
    return `${y}-${String(mo).padStart(2, "0")}-${String(dd).padStart(2, "0")} ${t}`;
  }
  return null;
}

// 특정 날짜의 빈 시간대를 찾는다. 각 일정은 assumeDurMin 만큼 점유한다고 가정, 겹치면 병합.
// 반환: [{ start:"HH:MM", end:"HH:MM", minutes }]
export function findFreeSlots({ date, workStart = "09:00", workEnd = "22:00", slotMin = 30, assumeDurMin = 60 } = {}) {
  const toMin = (hm) => { const [h, m] = hm.split(":").map(Number); return h * 60 + m; };
  const fmt = (mins) => `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
  const ws = toMin(workStart), we = toMin(workEnd);
  const busy = listSchedule({ from: date, to: date })
    .map((s) => { const st = toMin(s.time); return [st, st + assumeDurMin]; })
    .sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [st, en] of busy) {
    const top = merged[merged.length - 1];
    if (top && st <= top[1]) top[1] = Math.max(top[1], en);
    else merged.push([st, en]);
  }
  const slots = [];
  let cur = ws;
  for (const [st, en] of merged) {
    if (st > cur) {
      const gap = Math.min(st, we) - cur;
      if (gap >= slotMin) slots.push({ start: fmt(cur), end: fmt(Math.min(st, we)), minutes: gap });
    }
    cur = Math.max(cur, en);
    if (cur >= we) break;
  }
  if (cur < we && we - cur >= slotMin) slots.push({ start: fmt(cur), end: fmt(we), minutes: we - cur });
  return slots;
}
// 발화 처리: 1회성=[x] 완료, 반복=다음 주기로 datetime 전진(미완료 유지). 파일 저장.
export function markReminderFired(target, now = new Date()) {
  const items = allReminders();
  const idx = items.findIndex((it) => it.raw === target.raw || (it.datetime === target.datetime && it.text === target.text && !it.done));
  if (idx === -1) return null;
  const it = items[idx];
  const next = nextDatetime(it.datetime, it.repeat);
  if (next) {
    // 과거에 여러 주기 밀렸으면 now 이후로 따라잡는다(과거 폭주 방지).
    let nd = next;
    while (kstToEpoch(nd) <= now.getTime()) {
      const adv = nextDatetime(nd, it.repeat);
      if (!adv) break;
      nd = adv;
    }
    it.datetime = nd;
  } else {
    it.done = true;
  }
  sortReminders(items);
  writeItems(paths.reminders, "reminders", items.map(formatReminderLine));
  return it;
}
