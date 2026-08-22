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

// 조직 총괄(부하 에이전트가 인식하는 직속 상사)의 이름. 기본은 한준호(개인비서 봇),
// 패턴포지 총괄 한소연 봇은 .env.forge 에서 ORG_LEAD=한소연 으로 덮어쓴다.
export const ORG_LEAD = process.env.ORG_LEAD || "한준호";

// 봇이 사용자(태형)를 부르는 호칭. 한준호 봇은 "형"(기본), 한소연 봇은 .env.forge 에서 USER_CALL=오빠.
// 같은 코드/문구를 봇마다 다른 호칭으로 내보내기 위해 하드코딩 대신 이 값을 쓴다.
export const USER_CALL = process.env.USER_CALL || "형";

// 봇(비서 자신)의 이름. 개인비서 봇은 "한준호"(기본), 패턴포지 총괄 봇은 .env.forge 에서 BOT_NAME=한소연.
// 페르소나·프롬프트의 자기지칭을 봇마다 다르게 하기 위한 값(정체성 톤은 RELAY_PERSONA_FILE 이 담당).
export const BOT_NAME = process.env.BOT_NAME || "한준호";
