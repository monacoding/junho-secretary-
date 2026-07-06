// 의존성 없이 .env 파일을 읽어 process.env 에 채워 넣는 작은 로더.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
export const ROOT = join(__dirname, "..");

function loadDotEnv() {
  try {
    const raw = readFileSync(join(ROOT, ".env"), "utf8");
    for (const line of raw.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      // 따옴표 제거
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env)) process.env[key] = val;
    }
  } catch {
    // .env 가 없으면 무시 (환경변수로 직접 주입하는 경우)
  }
}

loadDotEnv();

// 쉼표구분 환경변수 → 정리된 문자열 배열.
function csv(v) {
  return (v || "").split(",").map((s) => s.trim()).filter(Boolean);
}

export const config = {
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN || "",
  // 쉼표로 여러 명 허용 가능. 비어 있으면 누구나 사용 가능(주의).
  telegramAllowedChatIds: csv(process.env.TELEGRAM_ALLOWED_CHAT_IDS),
  // 선제 푸시 대상(미설정 시 telegramAllowedChatIds 로 폴백은 호출부에서).
  pushChatIds: csv(process.env.SECRETARY_PUSH_CHAT_IDS),
  // claude CLI 실행 파일 경로(여러 모듈이 각자 default 하던 것을 통합).
  claudeBin: process.env.CLAUDE_BIN || "claude",
};
