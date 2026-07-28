// claude CLI(구독 모드)를 spawn 해 추론/요약/분류에 쓰는 범용 헬퍼.
// reporter-post.js 의 runClaude spawn 패턴을 일반화한 것 (그쪽은 회귀 방지 위해 그대로 둠).
// 외부 의존성 0 — node 내장만.
import { spawn } from "node:child_process";
import { ROOT } from "./config.js";
import { detectUsageLimit, noteUsageLimit } from "./usage-guard.js";

const CLAUDE_BIN = process.env.CLAUDE_BIN || "claude";
// CLI 동기화: 복잡한 도구 작업도 끝까지(기본 5분). .env 로 조정 가능.
const DEFAULT_TIMEOUT = Number(process.env.AUTOBOT_TIMEOUT_MS || 300000);
// 모델 티어링: 오케스트레이터(한준호=릴레이 + 지휘자의 분해·합성)는 최상위 모델,
// 부하 에이전트·익명 워커는 더 가벼운 모델. 상위만 최상위 쓰고 워커는 내려 비용/속도 최적화.
// 한준호(기본) 모델. .env CLAUDE_MODEL 로 override.
export const CLAUDE_MODEL = process.env.CLAUDE_MODEL || "claude-opus-4-8[1m]";
// 부하 에이전트·지휘자 익명 워커용 경량 모델. .env WORKER_MODEL 로 override.
export const WORKER_MODEL = process.env.WORKER_MODEL || "claude-sonnet-5";

// ── 일시 실패 백오프 재시도 ──────────────────────────────────────────
// 실패 유형별로 다르게: 타임아웃/서버 과부하(529·429)/연결 오류만 재시도하고,
// 로그인 만료·잘못된 출력 같은 건 재시도해봐야 똑같으니 그대로 반환한다.
const RETRY_BACKOFFS = (process.env.RETRY_BACKOFFS_MS || "3000,8000")
  .split(",").map(Number).filter((n) => Number.isFinite(n) && n >= 0);

export function isTransientFailure(r) {
  if (!r) return false;
  if (!r.ok && /시간 초과/.test(r.error || "")) return true;
  if (!r.ok && /ETIMEDOUT|ECONNRESET|EPIPE|ENOTFOUND/i.test(r.error || "")) return true;
  const s = `${r.out || ""} ${r.err || ""}`;
  return /API Error:\s*(5\d\d|429)|Overloaded|overloaded_error|rate.?limit|Too Many Requests/i.test(s);
}

// fn()을 실행하고 일시 실패면 백오프 후 재시도. fn 은 {ok,...} 를 resolve 해야 한다.
export async function callWithRetry(fn, { backoffsMs = RETRY_BACKOFFS, isRetryable = isTransientFailure } = {}) {
  let r = await fn();
  for (let i = 0; i < backoffsMs.length && isRetryable(r); i++) {
    await new Promise((res) => setTimeout(res, backoffsMs[i]));
    r = await fn();
  }
  return r;
}

// 프롬프트를 주고 stdout 텍스트를 받는다(파일 없이 경량). 반환: {ok, out, err, error}
export function runClaudeText(prompt, { timeoutMs = DEFAULT_TIMEOUT, cwd = ROOT, stream = false, model = CLAUDE_MODEL, sessionId = null, resume = null, appendSystemPrompt = null } = {}) {
  return new Promise((resolve) => {
    let child;
    try {
      const args = ["-p", prompt, "--dangerously-skip-permissions"];
      if (model) args.push("--model", model);
      if (resume) args.push("--resume", resume);          // 기존 세션 이어가기(맥락 유지)
      else if (sessionId) args.push("--session-id", sessionId); // 새 세션 id 지정
      if (appendSystemPrompt) args.push("--append-system-prompt", appendSystemPrompt);
      child = spawn(CLAUDE_BIN, args, {
        cwd, stdio: ["ignore", "pipe", "pipe"],
      });
    } catch (e) {
      return resolve({ ok: false, error: e.message });
    }
    let out = "", err = "";
    const timer = setTimeout(() => { child.kill("SIGKILL"); resolve({ ok: false, error: "시간 초과", out, err }); }, timeoutMs);
    child.stdout.on("data", (d) => { out += d; if (stream) process.stdout.write(d); });
    child.stderr.on("data", (d) => { err += d; if (stream) process.stderr.write(d); });
    child.on("error", (e) => { clearTimeout(timer); resolve({ ok: false, error: e.message, out, err }); });
    child.on("close", () => {
      clearTimeout(timer);
      // 클로드 사용량 소진이 감지되면 기록해 이후 발행을 잠근다(발행 진입점이 publishBlock 으로 확인).
      const d = detectUsageLimit(out, err);
      if (d.limited) noteUsageLimit(d.resetAt);
      resolve({ ok: true, out: out.trim(), err });
    });
  });
}

// 출력에서 첫 JSON 객체/배열을 추출해 파싱. 반환: {ok, data, error, raw}
export async function runClaudeJson(prompt, opts = {}) {
  const r = await runClaudeText(prompt, opts);
  if (!r.ok) return { ok: false, error: r.error, raw: r.out };
  const data = extractJson(r.out);
  if (data === undefined) return { ok: false, error: "JSON 파싱 실패", raw: r.out };
  return { ok: true, data, raw: r.out };
}

// 텍스트에서 첫 번째 균형 잡힌 JSON({...} 또는 [...]) 블록을 찾아 파싱.
export function extractJson(text) {
  if (!text) return undefined;
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidates = [];
  if (fenced) candidates.push(fenced[1]);
  const start = text.search(/[[{]/);
  if (start !== -1) candidates.push(text.slice(start));
  candidates.push(text);
  for (const c of candidates) {
    try { return JSON.parse(c.trim()); } catch { /* 다음 후보 */ }
    // 균형 스캔으로 첫 블록만 잘라보기
    const sliced = balancedSlice(c);
    if (sliced) { try { return JSON.parse(sliced); } catch { /* skip */ } }
  }
  return undefined;
}
function balancedSlice(s) {
  const i = s.search(/[[{]/);
  if (i === -1) return null;
  const open = s[i], close = open === "{" ? "}" : "]";
  let depth = 0, inStr = false, esc = false;
  for (let j = i; j < s.length; j++) {
    const ch = s[j];
    if (inStr) { if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true;
    else if (ch === open) depth++;
    else if (ch === close) { depth--; if (depth === 0) return s.slice(i, j + 1); }
  }
  return null;
}
