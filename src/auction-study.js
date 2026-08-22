// 하석민 아침 경매 공부 리포트 — 평일 아침, 오늘의 경매 개념 하나를 잡고
// madangs.com 의 실제 물건을 예시로 들어 해설하는 '데일리 학습지'를 사장님(형)
// 텔레그램으로 보낸다. 로컬 cron 에서 평일 7시에 호출하는 1회성 배치.
//   npm run study:auction
// 전제: 'claude' CLI 로그인 + .env 의 TELEGRAM_BOT_TOKEN / TELEGRAM_ALLOWED_CHAT_IDS.
import { config } from "./config.js";
import { sendLong } from "./telegram.js";
import { runAgent } from "./agents.js";

const SLUG = "ha-seok-min";
// 부동산 '내용'(커리큘럼·주제·물건 판단)은 전부 하석민 소관이다. 이 배치는 순수
// 오케스트레이션 — 평일 몇 번째 학습일인지만 세어 하석민을 깨우고, 뭘 가르칠지는
// 하석민이 자기 커리큘럼으로 정한다. (한준호=총괄, 하석민=전문성 원칙)

function todayInfo() {
  // cron 은 로컬시간(KST)에 돈다. 요일/날짜 문자열 구성.
  const now = new Date();
  // STUDY_DOW(1~5) 지정 시 요일 강제 — 수동 미리보기·테스트용. 미지정이면 실제 요일.
  const override = Number(process.env.STUDY_DOW);
  const dow = override >= 1 && override <= 5 ? override : now.getDay(); // 0=일 … 6=토
  const dateStr = now.toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "long" });
  const weekdayIdx = dow >= 1 && dow <= 5 ? dow : null; // 평일 몇 번째(월=1…금=5), 주말=null
  return { dow, dateStr, weekdayIdx };
}

async function main() {
  if (!config.telegramBotToken) throw new Error("TELEGRAM_BOT_TOKEN 미설정.");
  const targets = config.telegramAllowedChatIds;
  if (!targets.length) throw new Error("TELEGRAM_ALLOWED_CHAT_IDS 비어 있음.");

  const { dateStr, weekdayIdx } = todayInfo();
  if (!weekdayIdx) { // 주말이면 조용히 스킵 (cron 은 평일만 걸지만 이중 안전장치)
    console.log(`[auction-study] 주말(${dateStr}) — 스킵`);
    return;
  }

  // 부동산 '내용'은 하석민에게 전부 위임 — 이 배치는 '평일 몇 번째 학습일인지'만 알려주고,
  // 오늘 무슨 주제를 가르칠지·어떤 물건을 예로 들지는 하석민이 자기 커리큘럼으로 정한다.
  const task = [
    `사장님은 부동산 경매 완전 초보이고, 매일 아침(평일) 네 '경매 공부 리포트'를 받아 실력을 쌓는 중이다. 오늘은 ${dateStr}, 이번 주 ${weekdayIdx}번째 학습일이다.`,
    `네 입문 커리큘럼을 기준으로, 이번 주 ${weekdayIdx}번째 학습일에 해당하는 오늘의 주제를 네가 정해서(초보가 순서대로 쌓이도록 진도를 관리), 초보 눈높이의 데일리 학습지를 작성해라.`,
    ``,
    `반드시 '실제 진행 중인 경매 물건 1건'을 예시로 들어라. 물건은 네 실시간 검색 도구(secretary/agents/ha-seok-min/search.mjs)로 오늘 주제에 맞는 걸 직접 골라라(매각기일이 미래인 것만 나온다). 필요하면 그 물건 링크(caview)를 WebFetch 로 열어 권리 개요를 확인해라. 억지 숫자를 지어내지 마라.`,
    ``,
    `리포트 구성:`,
    `① 📚 오늘의 개념 — 오늘 주제 핵심을 3~4줄로 (초보도 이해되게, 용어엔 괄호 설명)`,
    `② 🏠 오늘의 실제 물건 — 물건 요약 + 링크`,
    `③ 🔍 적용 해설 — 이 물건에서 오늘 개념을 어떻게 보는지 단계별로 (여기가 핵심, 가장 길게)`,
    `④ ⚠️ 초보 주의 포인트 — 이런 물건에서 조심할 것 1~2개`,
    `⑤ ✅ 오늘의 미니 퀴즈 1개 (+ 바로 아래 정답·해설)`,
    ``,
    `규칙: 텔레그램용이라 마크다운 헤더(#)·표 금지, 이모지+짧은 불릿 위주. 전체 2000자 이내. 사장님 호칭. 리스크부터 강조하는 하석민 톤.`,
    `맨 위 한 줄: "🏠 하석민 경매 공부방 · ${dateStr}".`,
  ].join("\n");

  console.log(`[auction-study] ${new Date().toLocaleString("ko-KR")} 하석민 학습지 생성 중… (평일 ${weekdayIdx}번째, 주제는 하석민이 선정)`);
  const r = await runAgent(SLUG, task, { deps: { timeoutMs: Number(process.env.STUDY_TIMEOUT_MS || 8 * 60 * 1000) } });
  const text = r.ok && r.output ? r.output : `⚠️ 사장님, 하석민입니다. 오늘 경매 학습지 생성에 실패했습니다: ${r.error || "빈 응답"}`;

  for (const chatId of targets) await sendLong(chatId, text);
  console.log(`[auction-study] 전송 완료 → ${targets.length}명`);
}

main().catch((e) => { console.error("[auction-study] 실패:", e.message); process.exit(1); });
