// LLM CLI(기본 grok, LLM_PROVIDER=claude 로 되돌림)를 spawn 해 추론/요약/분류에 쓰는 범용 헬퍼.
// 텔레그램 릴레이·지휘자·에이전트가 여기를 탄다. 프롬프트는 그록이 stdin 을 안 읽으므로 파일로 넘긴다.
import { spawn } from "node:child_process";
import { writeFileSync, existsSync, rmSync, mkdtempSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { ROOT } from "./config.js";
import { detectUsageLimit, noteUsageLimit } from "./usage-guard.js";

export const LLM_PROVIDER = String(process.env.LLM_PROVIDER || "grok").toLowerCase();
const IS_GROK = LLM_PROVIDER !== "claude";

function defaultGrokBin() {
  if (process.env.GROK_BIN) return process.env.GROK_BIN;
  if (process.env.LLM_BIN) return process.env.LLM_BIN;
  const home = join(homedir(), ".grok/bin/grok");
  if (existsSync(home)) return home;
  return "grok";
}

export function llmBin() {
  if (IS_GROK) return defaultGrokBin();
  return process.env.CLAUDE_BIN || process.env.LLM_BIN || "claude";
}

const DEFAULT_TIMEOUT = Number(process.env.AUTOBOT_TIMEOUT_MS || 300000);
// 모델 티어링: 오케스트레이터(한준호=릴레이 + 지휘자의 분해·합성)는 상위,
// 부하 에이전트·익명 워커는 더 가벼운 모델. 그록 로그인 기본은 grok-4.6.
export const CLAUDE_MODEL = process.env.CLAUDE_MODEL || (IS_GROK ? "grok-4.6" : "claude-opus-4-8[1m]");
export const WORKER_MODEL = process.env.WORKER_MODEL || (IS_GROK ? "grok-4.6" : "claude-sonnet-5");

// 기자 명부·옛 env 에 남은 claude-* 모델명을 그록에서 워커 모델로 치환한다.
export function resolveModel(model) {
  if (model == null || model === "") return CLAUDE_MODEL;
  if (IS_GROK && /^claude/i.test(String(model))) return WORKER_MODEL;
  return model;
}

const RETRY_BACKOFFS = (process.env.RETRY_BACKOFFS_MS || "3000,8000")
  .split(",").map(Number).filter((n) => Number.isFinite(n) && n >= 0);

export function isTransientFailure(r) {
  if (!r) return false;
  if (!r.ok && /시간 초과/.test(r.error || "")) return true;
  if (!r.ok && /ETIMEDOUT|ECONNRESET|EPIPE|ENOTFOUND/i.test(r.error || "")) return true;
  const s = `${r.out || ""} ${r.err || ""} ${r.error || ""}`;
  return /API Error:\s*(5\d\d|429)|Overloaded|overloaded_error|rate.?limit|Too Many Requests|resource_exhausted|503 Service|502 Bad/i.test(s);
}

export async function callWithRetry(fn, { backoffsMs = RETRY_BACKOFFS, isRetryable = isTransientFailure } = {}) {
  let r = await fn();
  for (let i = 0; i < backoffsMs.length && isRetryable(r); i++) {
    await new Promise((res) => setTimeout(res, backoffsMs[i]));
    r = await fn();
  }
  return r;
}

// 프로바이더별 CLI 인자. 그록은 --prompt-file, 클로드는 -p + stdin.
export function buildLlmArgs({
  promptFile = null,
  model = null,
  sessionId = null,
  resume = null,
  appendSystemPrompt = null,
  provider = LLM_PROVIDER,
} = {}) {
  const grok = String(provider).toLowerCase() !== "claude";
  const args = grok
    ? ["--prompt-file", promptFile, "--permission-mode", "bypassPermissions"]
    : ["-p", "--dangerously-skip-permissions"];
  if (model) args.push("--model", model);
  if (resume) args.push("--resume", String(resume));
  else if (sessionId) args.push("--session-id", String(sessionId));
  if (appendSystemPrompt) args.push("--append-system-prompt", appendSystemPrompt);
  return args;
}

function parseHeadlessError(out) {
  const t = String(out || "").trim();
  if (!t.startsWith("{")) return null;
  try {
    const j = JSON.parse(t);
    if (j && j.type === "error" && j.message) return String(j.message);
  } catch { /* 본문이 JSON 답일 수 있음 */ }
  return null;
}

function cleanupPromptDir(dir) {
  if (!dir) return;
  try { rmSync(dir, { recursive: true, force: true }); } catch { /* 임시파일 청소 실패는 무시 */ }
}

// 프롬프트를 주고 stdout 텍스트를 받는다. 반환: {ok, out, err, error}
export function runClaudeText(prompt, { timeoutMs = DEFAULT_TIMEOUT, cwd = ROOT, stream = false, model = CLAUDE_MODEL, sessionId = null, resume = null, appendSystemPrompt = null } = {}) {
  return new Promise((resolve) => {
    let child;
    let promptDir = null;
    const bin = llmBin();
    model = resolveModel(model);
    try {
      let promptFile = null;
      if (IS_GROK) {
        promptDir = mkdtempSync(join(tmpdir(), "junho-llm-"));
        promptFile = join(promptDir, "prompt.txt");
        writeFileSync(promptFile, String(prompt ?? ""), "utf8");
      }
      const args = buildLlmArgs({ promptFile, model, sessionId, resume, appendSystemPrompt });
      child = spawn(bin, args, {
        cwd, stdio: [IS_GROK ? "ignore" : "pipe", "pipe", "pipe"],
      });
      if (!IS_GROK) {
        child.stdin.on("error", () => {});
        child.stdin.end(prompt);
      }
    } catch (e) {
      cleanupPromptDir(promptDir);
      return resolve({ ok: false, error: e.message });
    }
    let out = "", err = "";
    const finish = (result) => {
      cleanupPromptDir(promptDir);
      resolve(result);
    };
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      finish({ ok: false, error: "시간 초과", out, err });
    }, timeoutMs);
    child.stdout.on("data", (d) => { out += d; if (stream) process.stdout.write(d); });
    child.stderr.on("data", (d) => { err += d; if (stream) process.stderr.write(d); });
    child.on("error", (e) => { clearTimeout(timer); finish({ ok: false, error: e.message, out, err }); });
    child.on("close", (code) => {
      clearTimeout(timer);
      const d = detectUsageLimit(out, err);
      if (d.limited) noteUsageLimit(d.resetAt);
      const headlessErr = parseHeadlessError(out);
      if (code !== 0 && (headlessErr || !out.trim())) {
        return finish({ ok: false, error: (headlessErr || err.trim() || `${bin} 종료코드 ${code}`), out: out.trim(), err });
      }
      finish({ ok: true, out: out.trim(), err });
    });
  });
}

// 글을 파일에 쓰게 하는 호출용. 파일이 있으면 종료코드가 비어도 성공으로 본다.
export async function runClaudeWrite(prompt, file, opts = {}) {
  const r = await runClaudeText(prompt, opts);
  const fileExists = existsSync(file);
  if (fileExists) return { ...r, ok: true, fileExists };
  return { ...r, fileExists };
}

export async function runClaudeJson(prompt, opts = {}) {
  const r = await runClaudeText(prompt, opts);
  if (!r.ok) return { ok: false, error: r.error, raw: r.out };
  const data = extractJson(r.out);
  if (data === undefined) return { ok: false, error: "JSON 파싱 실패", raw: r.out };
  return { ok: true, data, raw: r.out };
}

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
