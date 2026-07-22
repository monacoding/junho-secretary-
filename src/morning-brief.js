// 아침 브리핑 — 매일 아침, 전날(직전 거래일) 증시 마감 + 주요 경제 이슈를
// 정리해 형의 텔레그램으로 보낸다. 로컬 cron(crontab)에서 호출하는 1회성 배치.
//
// 동작:
//   1) `claude -p`(headless)로 비서 한준호가 WebSearch 해서 브리핑 작성
//   2) telegram.js 의 sendMessage 로 TELEGRAM_ALLOWED_CHAT_IDS 에게 전송
//
// 전제: 'claude' CLI 로그인 + .env 의 TELEGRAM_BOT_TOKEN / TELEGRAM_ALLOWED_CHAT_IDS
// 실행:  npm run brief:morning
import { spawn } from "node:child_process";
import { config, USER_CALL, BOT_NAME } from "./config.js";
import { sendLong } from "./telegram.js";

const MODEL = process.env.CLAUDE_MODEL || "";
const TIMEOUT_MS = Number(process.env.BRIEF_TIMEOUT_MS || 8 * 60 * 1000);

const PROMPT = [
  `너는 태형 ${USER_CALL}의 개인 비서 ${BOT_NAME}야. 지금 ${USER_CALL}한테 보낼 '아침 브리핑'을 만들어.`,
  "WebSearch 도구로 직접 최신 정보를 확인해서, 어제(직전 거래일) 기준으로 아래를 한국어로 정리해줘.",
  "",
  "1) 📈 증시 마감",
  "   - 한국: 코스피·코스닥 (종가 + 등락률)",
  "   - 미국: S&P500·나스닥·다우 (종가 + 등락률)",
  "   - 원/달러 환율, 여유되면 유가·비트코인도 한 줄",
  "",
  "2) 📰 주요 경제 이슈 (3~5개, 한 줄씩 불릿)",
  "   - 어제~오늘 새벽 사이 시장에 영향 준 뉴스",
  "",
  "규칙:",
  "- 텔레그램 메시지로 바로 보낼 거야. 표·마크다운 헤더(#) 쓰지 말고, 이모지 + 짧은 불릿으로.",
  `- 동생 말투로 짧은 인사 한 줄로 시작 (예: '${USER_CALL} 좋은 아침! 어제 시장 정리했어 👇').`,
  "- 수치는 반드시 WebSearch로 확인한 실제 값만 써. 못 찾으면 솔직히 '확인 안 됨'이라고.",
  "- 전체 1500자 이내로 간결하게.",
  "- 맨 끝에 기준 날짜 한 줄.",
].join("\n");

// claude -p 를 한 번 실행해 브리핑 텍스트를 받는다.
function runClaude() {
  return new Promise((resolve) => {
    const args = [
      "-p",
      "--output-format", "json",
      "--allowedTools", "WebSearch,WebFetch",
      "--permission-mode", "acceptEdits",
    ];
    if (MODEL) args.push("--model", MODEL);

    const child = spawn(config.claudeBin, args, {
      env: process.env,
      stdio: ["pipe", "pipe", "pipe"],
    });

    let out = "";
    let err = "";
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      resolve({ ok: false, error: "시간 초과(브리핑 생성이 너무 오래 걸림)" });
    }, TIMEOUT_MS);

    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", (e) => {
      clearTimeout(timer);
      resolve({ ok: false, error: `claude 실행 실패: ${e.message}` });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      try {
        const json = JSON.parse(out);
        resolve({
          ok: !json.is_error,
          result: json.result ?? "",
          error: json.is_error ? json.result || "오류" : null,
        });
      } catch {
        if (out.trim()) resolve({ ok: true, result: out.trim() });
        else resolve({ ok: false, error: err.trim() || `claude 종료코드 ${code}` });
      }
    });

    child.stdin.write(PROMPT);
    child.stdin.end();
  });
}

async function main() {
  if (!config.telegramBotToken) throw new Error("TELEGRAM_BOT_TOKEN 이 설정되지 않았습니다.");
  const targets = config.telegramAllowedChatIds;
  if (targets.length === 0) {
    throw new Error("TELEGRAM_ALLOWED_CHAT_IDS 가 비어 있어 누구에게 보낼지 알 수 없습니다.");
  }

  console.log(`[brief] ${new Date().toLocaleString("ko-KR")} 브리핑 생성 중…`);
  const r = await runClaude();
  const text = r.ok && r.result
    ? r.result
    : `⚠️ ${USER_CALL}, 아침 브리핑 생성에 실패했어: ${r.error || "빈 응답"}`;

  for (const chatId of targets) {
    await sendLong(chatId, text);
  }
  console.log(`[brief] 전송 완료 → ${targets.length}명`);
}

main().catch((e) => {
  console.error("[brief] 실패:", e.message);
  process.exit(1);
});
