// AI 조직 엔진 CLI — 회사 폴더를 자율 사이클로 돌린다. npm run org -- <회사경로> [--cycles N | --forever]
import { existsSync, unlinkSync } from "node:fs";
import { runOrg, orgStatus, stopFilePath } from "./organization.js";
import { sendMessage } from "./telegram.js";
import { config } from "./config.js";

const args = process.argv.slice(2);
if (!args.length || args[0] === "--help") {
  console.log("사용법: npm run org -- <회사폴더> [--cycles N] [--forever] [--concurrency N] [--status] [--stop]");
  process.exit(0);
}
const company = args[0];
const flag = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? Number(args[i + 1]) : def;
};

if (args.includes("--status")) {
  const s = orgStatus(company);
  console.log(`사이클 ${s.cycle}회 (마지막 ${s.lastRunAt || "없음"}) · 백로그 ${s.backlogOpen}건 · 교훈 ${s.learnings}개(승격 ${s.promoted})`);
  process.exit(0);
}
if (args.includes("--stop")) {
  const { writeFileSync } = await import("node:fs");
  writeFileSync(stopFilePath(company), new Date().toISOString());
  console.log("🛑 STOP 파일 생성 — 진행 중 사이클만 마치고 멈춰.");
  process.exit(0);
}

const forever = args.includes("--forever");
const cycles = forever ? Infinity : flag("cycles", 1);
const concurrency = flag("concurrency", undefined);

// 지난 STOP 파일이 남아 있으면 새 가동을 막으니 치우고 시작.
if (existsSync(stopFilePath(company))) unlinkSync(stopFilePath(company));

// 상시 가동 시 사이클마다 텔레그램으로 짧게 보고(bg-worker 는 프로세스가 끝나야 보고하므로).
const notify = async (text) => {
  if (!config.telegramBotToken) return;
  for (const chatId of config.telegramAllowedChatIds || []) {
    try { await sendMessage(chatId, text.slice(0, 4000)); } catch { /* 알림 실패 무시 */ }
  }
};

console.log(`🏢 조직 가동: ${company} — ${forever ? "상시(STOP 파일/멈춰 명령까지)" : `${cycles}사이클`}`);
// 사이클별 중간 보고는 형에게 안 보낸다(2026-07-17 지시) — 로그·org/cycles/<n>/report.md 로만 남기고,
// 텔레그램 알림은 형 판단이 필요한 승인 안건이 새로 생겼거나 루프가 멈췄을 때만.
const results = await runOrg(company, {
  cycles, concurrency,
  onProgress: (m) => console.log(m),
  onCycleEnd: forever ? (r) => {
    if (!r.ok) return notify(`⚠️ 조직 사이클 실패: ${r.error}`);
    if (r.newHeld?.length) return notify(`🔒 패턴포지 승인 필요 안건 ${r.newHeld.length}건 (사이클 ${r.cycle})\n${r.newHeld.map((h) => `- ${h.task.slice(0, 100)}`).join("\n")}`);
  } : null,
});
console.log("──────────────────────────────");
for (const r of results) {
  if (!r.ok) { console.log(`❌ 사이클 실패: ${r.error}`); continue; }
  console.log(r.report);
  console.log("──────────────────────────────");
}
if (forever) await notify("🛑 조직 상시 가동이 멈췄어 (STOP 감지 또는 사이클 오류). `npm run org -- <회사> --status` 로 상태 확인 가능.");
process.exit(results.every((r) => r.ok) ? 0 : 1);
