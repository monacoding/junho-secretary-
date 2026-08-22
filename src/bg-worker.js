// 백그라운드 워커 — 명령 하나를 끝까지 실행하고, 끝나면 결과를 텔레그램으로 자동 보고한다.
// bg.js 가 이 워커를 'detached'(부모와 분리된 새 세션)로 띄우므로,
// 부모(Claude Code/터미널)가 죽어도 이 워커는 살아남아 끝까지 돌고 결과를 형에게 푸시한다.
//   (직접 호출도 가능) node src/bg-worker.js "<라벨>" <명령> [인자...]
import "./config.js";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, readFileSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, config, USER_CALL } from "./config.js";
import { sendMessage } from "./telegram.js";
import { hasSlack, say, PUBLISHED_FEED } from "./slack.js";
import { identityOf } from "./press-agents.js";

const LIMIT = 4000;
// 자식 작업 최대 실행시간 — 초과 시 강제 종료(무한 매달림 방지). 기본 무제한(0). BG_MAX_MS 로 제한 걸 수 있음.
const MAX_MS = Number(process.env.BG_MAX_MS ?? 0);

// ── 작업 상태 추적 — append-only 이벤트 로그(index.jsonl) ───────
// read-modify-write 레이스를 피하려고, 각 이벤트를 한 줄씩 원자적으로 append 한다
// (POSIX O_APPEND: PIPE_BUF 이하 쓰기는 원자적). 읽을 때 id 별로 접어 상태 복원.
export function bgDir() { return join(process.env.SECRETARY_DIR || join(ROOT, "secretary"), "bg"); }
function eventsPath() { return join(bgDir(), "index.jsonl"); }

function appendEvent(ev) {
  mkdirSync(bgDir(), { recursive: true });
  appendFileSync(eventsPath(), JSON.stringify(ev) + "\n");
}

// 이벤트 로그를 id 별로 접어(나중 이벤트가 앞 이벤트를 덮어씀) 작업 목록 복원.
export function listJobs() {
  let raw;
  try { raw = readFileSync(eventsPath(), "utf8"); } catch { return []; }
  const byId = new Map();
  for (const line of raw.split("\n")) {
    if (!line.trim()) continue;
    let ev; try { ev = JSON.parse(line); } catch { continue; }
    if (!ev.id) continue;
    byId.set(ev.id, { ...(byId.get(ev.id) || {}), ...ev }); // 삽입순서 유지(재삽입해도 Map은 첫 순서 유지)
  }
  return [...byId.values()].slice(-50);
}

export function recordStart(rec) { appendEvent({ status: "running", ...rec }); }
export function recordEnd(id, patch) { appendEvent({ id, ...patch }); }

// 긴 텍스트의 끝부분만(결과는 보통 마지막에 나옴) 잘라서 보고.
export function tailOf(text, n = 1400) {
  const t = (text || "").trim();
  return t.length > n ? "…" + t.slice(-n) : t;
}

export function buildReport({ label, ok, output, error }) {
  const head = ok ? "✅ 끝났어" : "⚠️ 실패했어";
  const body = ok ? tailOf(output) : (error || "알 수 없는 오류") + "\n\n" + tailOf(output, 600);
  return `${USER_CALL}! 백그라운드 작업 ${head} — "${label}"\n\n${body}`;
}

// detail.press 편집국 작업(취재·기사·발행·쿠팡·부서명)인지 판별.
// 발행인 지시(2026-07-28): 편집국 작업 완료는 형 텔레그램이 아니라 편집장 슬랙으로만 보고한다.
// 한준호(텔레그램)는 개인 비서·시스템 관리만, 지면 콘텐츠는 편집장 소관.
export function isPressLabel(label = "") {
  return /취재|기사|발행|편집|press|newsroom|detail|쿠팡|coupang|조선·?해양|테크·?AI|산업·?글로벌|인사이트|금융|쇼핑/i.test(label);
}

// 편집장(남기훈) 명의 슬랙 보고문. 형을 부르는 인사("형!")를 붙이지 않는다.
export function buildPressReport({ label, ok, output, error }) {
  const head = ok ? "📰 편집국 작업 완료" : "📰 편집국 작업 실패";
  const body = ok ? tailOf(output) : (error || "알 수 없는 오류") + "\n\n" + tailOf(output, 600);
  return `${head} — ${label}\n\n${body}`;
}

// 결과 보고. 편집국 작업이면 편집장 슬랙으로, 그 외에는 형 텔레그램으로. send/targets 주입 가능(테스트).
export async function report({ label, ok, output, error }, { send = sendMessage, targets = config.telegramAllowedChatIds } = {}) {
  // 편집국 작업은 텔레그램에 절대 띄우지 않는다 — 편집장 슬랙으로만 간다.
  if (isPressLabel(label)) {
    const msg = buildPressReport({ label, ok, output, error });
    if (hasSlack()) {
      try {
        await say(PUBLISHED_FEED, msg, { ...(identityOf("chief") || {}) });
        return { pushed: true, channel: "slack", msg };
      } catch { /* 슬랙 실패해도 텔레그램으로 폴백하지 않는다(형 요청) */ }
    }
    return { pushed: false, channel: "slack", msg };
  }
  const msg = buildReport({ label, ok, output, error });
  if (!config.telegramBotToken || !targets.length) return { pushed: false, msg };
  for (const chatId of targets) {
    for (let i = 0; i < msg.length; i += LIMIT) await send(chatId, msg.slice(i, i + LIMIT));
  }
  return { pushed: true, msg };
}

// 명령 실행 → 출력 수집 → 로그 저장 → 상태 갱신 → 텔레그램 보고.
async function main() {
  const [label, cmd, ...args] = process.argv.slice(2);
  if (!label || !cmd) { console.error('사용법: node src/bg-worker.js "<라벨>" <명령> [인자...]'); process.exit(1); }

  const dir = bgDir();
  mkdirSync(dir, { recursive: true });
  const startedAt = new Date();
  const stamp = startedAt.toISOString().replace(/[:.]/g, "-");
  const logFile = join(dir, `${label.replace(/[^\w가-힣-]+/g, "_")}-${stamp}.log`);
  const id = `${process.pid}-${startedAt.getTime()}`;

  let out = "";
  let finished = false;
  // detached: 자식을 자기 프로세스그룹 리더로 — 강제 종료 시 손자(claude 등)까지 그룹째 죽여 고아 작업이 안 남게.
  const child = spawn(cmd, args, { cwd: ROOT, env: process.env, stdio: ["ignore", "pipe", "pipe"], detached: true });
  recordStart({ id, label, pid: child.pid, startedAt: startedAt.toISOString(), log: logFile, cmd: [cmd, ...args].join(" ") });

  // 끝 처리(close/error/timeout 어느 경로든 한 번만).
  const finish = async ({ ok, error }) => {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    try { writeFileSync(logFile, out); } catch { /* 무시 */ }
    try { recordEnd(id, { status: ok ? "done" : "failed", ok, endedAt: new Date().toISOString(), error: error || null }); } catch { /* 무시 */ }
    try { await report({ label, ok, output: out, error }); } catch { /* 무시 */ }
    process.exit(0);
  };

  // 타임아웃 가드 — 멈춘 작업을 강제 종료하고 실패 보고. BG_MAX_MS=0 이면 무제한(형이 멈추랄 때까지).
  const dur = MAX_MS >= 60000 ? `${Math.round(MAX_MS / 60000)}분` : `${Math.round(MAX_MS / 1000)}초`;
  const timer = MAX_MS > 0 ? setTimeout(() => {
    try { process.kill(-child.pid, "SIGKILL"); } catch { try { child.kill("SIGKILL"); } catch { /* 무시 */ } }
    finish({ ok: false, error: `시간 초과(${dur}) — 강제 종료` });
  }, MAX_MS) : null;

  child.stdout.on("data", (d) => { out += d; });
  child.stderr.on("data", (d) => { out += d; });
  child.on("close", (code) => finish({ ok: code === 0, error: code === 0 ? null : `종료코드 ${code}` }));
  child.on("error", (e) => finish({ ok: false, error: e.message }));
}

// 직접 실행될 때만 main (테스트에서 import 시엔 안 돔).
if (import.meta.url === `file://${process.argv[1]}`) main();
