// claude CLI(구독 모드)를 spawn 해 추론/요약/분류에 쓰는 범용 헬퍼.
// reporter-post.js 의 runClaude spawn 패턴을 일반화한 것 (그쪽은 회귀 방지 위해 그대로 둠).
// 외부 의존성 0 — node 내장만.
import { spawn } from "node:child_process";
import { ROOT } from "./config.js";

const CLAUDE_BIN = process.env.CLAUDE_BIN || "claude";
const DEFAULT_TIMEOUT = Number(process.env.AUTOBOT_TIMEOUT_MS || 120000);

// 프롬프트를 주고 stdout 텍스트를 받는다(파일 없이 경량). 반환: {ok, out, err, error}
export function runClaudeText(prompt, { timeoutMs = DEFAULT_TIMEOUT, cwd = ROOT, stream = false } = {}) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(CLAUDE_BIN, ["-p", prompt, "--dangerously-skip-permissions"], {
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
    child.on("close", () => { clearTimeout(timer); resolve({ ok: true, out: out.trim(), err }); });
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
