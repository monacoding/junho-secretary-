// 이하늘 아침 주식 브리핑 — 매일 아침, 관심종목 동향을 이하늘(부하 트레이더)이
// 정리해 사장님 텔레그램으로 보낸다. 로컬 cron 에서 호출하는 1회성 배치.
//   npm run brief:stock
// 관심종목: secretary/agents/lee-haneul/watchlist.json 의 tickers (사장님이 편집).
// 전제: 'claude' CLI 로그인 + .env 의 TELEGRAM_BOT_TOKEN / TELEGRAM_ALLOWED_CHAT_IDS.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { config, ROOT } from "./config.js";
import { sendLong } from "./telegram.js";
import { runAgent } from "./agents.js";

const SLUG = "lee-haneul";

function loadWatchlist() {
  try {
    const p = join(process.env.SECRETARY_DIR || join(ROOT, "secretary"), "agents", SLUG, "watchlist.json");
    const t = JSON.parse(readFileSync(p, "utf8")).tickers;
    return Array.isArray(t) && t.length ? t : null;
  } catch { return null; }
}

async function main() {
  if (!config.telegramBotToken) throw new Error("TELEGRAM_BOT_TOKEN 미설정.");
  const targets = config.telegramAllowedChatIds;
  if (!targets.length) throw new Error("TELEGRAM_ALLOWED_CHAT_IDS 비어 있음.");

  const tickers = loadWatchlist();
  if (!tickers) throw new Error("watchlist.json 의 tickers 가 비어 있음.");

  const task = [
    `관심종목 [${tickers.join(", ")}]의 직전 거래일 동향을 아침 브리핑으로 정리해줘.`,
    "WebSearch 로 최신 종가·등락률을 직접 확인하고, 종목마다 2~3줄(가격 + 핵심 이슈/포인트)로 압축.",
    "맨 위에 그날 시장 분위기 한 줄, 맨 아래에 오늘 주목할 포인트 한 줄.",
    "텔레그램용이라 표·마크다운 헤더(#) 금지. 이모지 + 짧은 불릿으로. 전체 1500자 이내. 기준 날짜 한 줄 포함.",
  ].join(" ");

  console.log(`[stock-brief] ${new Date().toLocaleString("ko-KR")} 이하늘 브리핑 생성 중… (${tickers.length}종목)`);
  const r = await runAgent(SLUG, task, { deps: { timeoutMs: Number(process.env.BRIEF_TIMEOUT_MS || 8 * 60 * 1000) } });
  const text = r.ok && r.output ? r.output : `⚠️ 사장님, 이하늘인데 아침 브리핑 생성에 실패했습니다: ${r.error || "빈 응답"}`;

  for (const chatId of targets) await sendLong(chatId, text);
  console.log(`[stock-brief] 전송 완료 → ${targets.length}명`);
}

main().catch((e) => { console.error("[stock-brief] 실패:", e.message); process.exit(1); });
