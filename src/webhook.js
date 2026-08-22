// 웹훅 수신기 — 외부 신호(폼 제출·알림·다른 앱)가 오는 순간 한준호가 반응하는 이벤트 기반 트리거.
// 크론(스케줄)·텔레그램(형 메시지)에 이어 세 번째 깨어나는 길. n8n 없이 node 내장 http 로 직접 구현.
//   POST /hook/<이름>  (본문 JSON 또는 폼) → secretary/webhooks.json 의 매핑대로 처리:
//     - action "notify": 페이로드를 텔레그램으로 형에게 푸시
//     - action "claude": 한준호(claude)가 페이로드를 보고 알아서 처리 → 결과 텔레그램 보고
//   보안: WEBHOOK_SECRET 설정 시 X-Hook-Token 헤더(또는 ?token=)가 일치해야 함. 본문 64KB 제한.
//   이력: secretary/webhooks/log.jsonl. 서버는 launchd(com.junho.webhook)로 상시 구동.
import http from "node:http";
import { mkdirSync, readFileSync, appendFileSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, config, USER_CALL, BOT_NAME } from "./config.js";
import { runClaudeText } from "./claude-agent.js";
import { sendMessage } from "./telegram.js";
import { epochToKst } from "./secretary-store.js";
import { renderOrgDashboard } from "./org-dashboard.js";

const PORT = Number(process.env.WEBHOOK_PORT || 8787);
const SECRET = process.env.WEBHOOK_SECRET || "";
const MAX_BODY = 64 * 1024;

function dir() { return process.env.SECRETARY_DIR || join(ROOT, "secretary"); }
function hooksPath() { return join(dir(), "webhooks.json"); }
function logPath() { return join(dir(), "webhooks", "log.jsonl"); }

// 훅 매핑 로드(없으면 기본 훅 시드). { <이름>: { action, prompt?, desc? } }
export function loadHooks() {
  try { return JSON.parse(readFileSync(hooksPath(), "utf8")); } catch { /* 시드 생성 */ }
  const seed = {
    note: { action: "notify", desc: `빠른 메모/알림 — 페이로드를 ${USER_CALL} 텔레그램으로 전달` },
    junho: { action: "claude", desc: `${BOT_NAME} 자유 처리 — message 필드를 ${BOT_NAME}가 읽고 알아서 처리` },
    stock: { action: "claude", prompt: "주가/시장 알림 신호야. 내용을 확인하고 중요하면 형에게 요점만 보고해.", desc: "시세 알림 등 시장 신호" },
  };
  try { mkdirSync(dir(), { recursive: true }); writeFileSync(hooksPath(), JSON.stringify(seed, null, 2) + "\n"); } catch { /* best-effort */ }
  return seed;
}

function logEvent(ev) {
  try { mkdirSync(join(dir(), "webhooks"), { recursive: true }); appendFileSync(logPath(), JSON.stringify(ev) + "\n"); } catch { /* best-effort */ }
}

async function notifyAll(text, { send = sendMessage, targets = config.telegramAllowedChatIds } = {}) {
  if (!config.telegramBotToken || !targets?.length) return false;
  for (const chatId of targets) { try { await send(chatId, text.slice(0, 4000)); } catch { /* 개별 실패 무시 */ } }
  return true;
}

// 훅 하나 처리. deps 주입으로 테스트 가능. 반환: { ok, status, result }
export async function handleHook(name, payload, { hooks = null, deps = {} } = {}) {
  const map = hooks || loadHooks();
  const hook = map[name];
  if (!hook) return { ok: false, status: 404, result: "unknown hook" };
  const runText = deps.runText || runClaudeText;
  const notify = deps.notify || notifyAll;
  const body = typeof payload === "string" ? payload : JSON.stringify(payload, null, 1);

  if (hook.action === "notify") {
    await notify(`🔔 웹훅 신호 [${name}]\n${body.slice(0, 1500)}`);
    return { ok: true, status: 200, result: "notified" };
  }
  if (hook.action === "claude") {
    const prompt = [
      `너는 ${BOT_NAME}, 태형 ${USER_CALL}의 개인 비서다. 외부 웹훅 신호가 방금 도착했다 — ${USER_CALL}이 보낸 메시지가 아니라 자동 신호다.`,
      `훅 이름: ${name}${hook.desc ? ` (${hook.desc})` : ""}`,
      hook.prompt || "",
      "페이로드:", body.slice(0, 4000), "",
      "신호 내용을 파악해서 필요한 처리를 하고, 형에게 전할 핵심만 다정한 반말로 짧게 출력해라(그대로 텔레그램 전송됨). 되돌리기 어려운 작업은 하지 말고 제안만.",
    ].filter(Boolean).join("\n");
    const r = await runText(prompt, { timeoutMs: deps.timeoutMs });
    const reply = r.ok && r.out ? r.out : `(처리 실패: ${r.error || "빈 응답"})`;
    await notify(`🔔 [${name}] ${reply}`.slice(0, 4000));
    return { ok: r.ok, status: 200, result: reply.slice(0, 500) };
  }
  return { ok: false, status: 400, result: `unknown action: ${hook.action}` };
}

// 요청 본문 파싱(JSON → 폼 → 원문 순).
export function parseBody(raw, contentType = "") {
  const s = String(raw || "").trim();
  if (!s) return {};
  if (/json/i.test(contentType) || /^[[{]/.test(s)) { try { return JSON.parse(s); } catch { /* 폴백 */ } }
  if (/urlencoded/i.test(contentType) || /=/.test(s)) {
    try { return Object.fromEntries(new URLSearchParams(s)); } catch { /* 폴백 */ }
  }
  return { raw: s };
}

export function startServer({ port = PORT, deps = {} } = {}) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://localhost:${port}`);
    const m = url.pathname.match(/^\/hook\/([\w가-힣-]{1,40})$/);
    if (req.method === "GET" && url.pathname === "/health") { res.writeHead(200); return res.end("ok"); }
    // 조직 관제판(읽기 전용, LAN) — 폰 브라우저로 패턴포지 상태 확인.
    if (req.method === "GET" && url.pathname === "/org") {
      try {
        const html = renderOrgDashboard(process.env.ORG_DASHBOARD_DIR || "/Users/gimtaehyeong/patternforge");
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        return res.end(html);
      } catch (e) { res.writeHead(500); return res.end("dashboard error: " + e.message); }
    }
    if (!m || req.method !== "POST") { res.writeHead(404); return res.end("not found"); }
    // 비밀 토큰 검사
    if (SECRET && req.headers["x-hook-token"] !== SECRET && url.searchParams.get("token") !== SECRET) {
      res.writeHead(403); return res.end("forbidden");
    }
    let raw = "";
    req.on("data", (d) => { raw += d; if (raw.length > MAX_BODY) { res.writeHead(413); res.end("too large"); req.destroy(); } });
    req.on("end", async () => {
      if (res.writableEnded) return;
      const name = m[1];
      const payload = parseBody(raw, req.headers["content-type"]);
      const ts = Date.now();
      logEvent({ ts, kst: epochToKst(ts), hook: name, payload: raw.slice(0, 2000) });
      // 응답은 즉시(발신측 타임아웃 방지), 처리는 뒤에서.
      res.writeHead(202, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true, hook: name }));
      try {
        const r = await handleHook(name, payload, { deps });
        logEvent({ ts: Date.now(), kst: epochToKst(Date.now()), hook: name, done: true, ok: r.ok, result: String(r.result).slice(0, 300) });
      } catch (e) {
        logEvent({ ts: Date.now(), kst: epochToKst(Date.now()), hook: name, done: true, ok: false, result: e.message });
      }
    });
  });
  server.listen(port, () => console.log(`🪝 웹훅 수신기 대기 중 — http://localhost:${port}/hook/<이름> (등록 훅: ${Object.keys(loadHooks()).join(", ")})`));
  return server;
}

// 직접 실행 시 서버 기동.
if (import.meta.url === `file://${process.argv[1]}`) startServer();
