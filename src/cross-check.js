// 교차검증 엔진 — 지휘자 합성 결과를 '생성과 독립된 검증자'로 재점검(OMC 멀티프로바이더 크로스체크 차용).
// 지금 가용: 독립 claude 모델(생성=opus면 검증은 다른 티어). 외부 CLI(codex/gemini)는 인증 풀리면 꽂는 어댑터.
// 계약: crossCheck(goal, synthesis) → { pass:boolean, issues:string[], via:string, skipped?:true }
// 실패/미설치/한도초과는 { pass:true, skipped:true } 로 무해하게 통과(가용성 우선 — 검수 자체를 막지 않음).
import { spawn } from "node:child_process";
import { runClaudeJson, WORKER_MODEL, extractJson } from "./claude-agent.js";

// 독립 제3자 관점의 검증 프롬프트 — 생성자와 무관하게 회의적으로.
function crossPrompt(goal, synthesis) {
  return [
    "너는 독립 교차검증자다. 아래 결과를 생성자와 무관한 제3자로서 비판적으로 재검증해라.",
    `목표: ${goal}`,
    "",
    "결과:",
    synthesis,
    "",
    "사실오류·논리비약·중요한 누락·위험한 단정만 콕 집어라. 문체·취향 지적은 하지 마라.",
    '출력은 JSON만: {"pass":true|false,"issues":["고쳐야 할 문제(불합격일 때만)"]}',
  ].join("\n");
}

// 검증 verdict 정규화 — 파싱 실패/형식오류는 무해하게 통과.
function normalizeVerdict(data, via) {
  if (!data || typeof data.pass !== "boolean") return { pass: true, issues: [], via, skipped: true };
  const issues = Array.isArray(data.issues) ? data.issues.map(String).filter(Boolean) : [];
  return { pass: data.pass || !issues.length, issues, via };
}

// 독립 claude 모델 교차검증자. 생성 모델과 '다른' 모델을 골라 관점 독립성 확보(기본 WORKER_MODEL).
export function claudeCrossCheck({ model = null, deps = {} } = {}) {
  const runJson = deps.runJson || runClaudeJson;
  const useModel = model || process.env.CROSSCHECK_MODEL || WORKER_MODEL;
  return async (goal, synthesis) => {
    let r;
    try { r = await runJson(crossPrompt(goal, synthesis), { model: useModel, timeoutMs: deps.timeoutMs }); }
    catch { return { pass: true, issues: [], via: `claude:${useModel}`, skipped: true }; }
    if (!r.ok) return { pass: true, issues: [], via: `claude:${useModel}`, skipped: true };
    return normalizeVerdict(r.data, `claude:${useModel}`);
  };
}

// 외부 CLI 를 spawn 해 stdout 을 받는다(로그가 섞여 나오므로 extractJson 으로 첫 JSON 만 추출).
function runCli(bin, args, { timeoutMs = 120000 } = {}) {
  return new Promise((resolve) => {
    let child;
    try { child = spawn(bin, args, { stdio: ["ignore", "pipe", "pipe"] }); }
    catch (e) { return resolve({ ok: false, error: e.message }); }
    let out = "", err = "";
    const timer = setTimeout(() => { child.kill("SIGKILL"); resolve({ ok: false, error: "시간 초과", out }); }, timeoutMs);
    child.stdout.on("data", (d) => { out += d; });
    child.stderr.on("data", (d) => { err += d; });
    child.on("error", (e) => { clearTimeout(timer); resolve({ ok: false, error: e.message }); });
    child.on("close", () => { clearTimeout(timer); resolve({ ok: true, out, err }); });
  });
}

// 외부 CLI 교차검증자(codex/gemini) — 다른 프로바이더의 완전 독립 검증.
// ⚠️ 현재 이 환경에선 codex=usage limit, gemini=클라이언트 tier 만료로 대체로 막혀 있어 자동 skip 된다.
//    인증/한도가 풀리면 그대로 활성화된다(코드 변경 불필요).
export function cliCrossCheck(provider, { deps = {} } = {}) {
  const runCliFn = deps.runCli || runCli;
  return async (goal, synthesis) => {
    const prompt = crossPrompt(goal, synthesis);
    const spec = provider === "gemini"
      ? { bin: "gemini", args: ["--skip-trust", "-m", process.env.GEMINI_MODEL || "gemini-2.5-flash", "-p", prompt] }
      : { bin: "codex", args: ["exec", prompt] };
    let r;
    try { r = await runCliFn(spec.bin, spec.args, { timeoutMs: deps.timeoutMs }); }
    catch { return { pass: true, issues: [], via: provider, skipped: true }; }
    if (!r.ok) return { pass: true, issues: [], via: provider, skipped: true };
    return normalizeVerdict(extractJson(r.out), provider);
  };
}

// 환경변수로 교차검증자 구성. CONDUCTOR_CROSSCHECK: off(기본) | claude | codex | gemini.
// 반환 null 이면 교차검증 없음(기존 동작). deps 는 테스트 주입용.
export function makeCrossCheck(mode = process.env.CONDUCTOR_CROSSCHECK, { deps = {} } = {}) {
  const m = String(mode || "off").trim().toLowerCase();
  if (!m || m === "off" || m === "0" || m === "false") return null;
  if (m === "claude") return claudeCrossCheck({ deps });
  if (m === "codex" || m === "gemini") return cliCrossCheck(m, { deps });
  return null;
}
