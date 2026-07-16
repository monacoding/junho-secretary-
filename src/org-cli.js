// AI 조직 엔진 CLI — 회사 폴더를 자율 사이클로 돌린다. npm run org -- <회사경로> [--cycles N]
import { runOrg, orgStatus } from "./organization.js";

const args = process.argv.slice(2);
if (!args.length || args[0] === "--help") {
  console.log("사용법: npm run org -- <회사폴더> [--cycles N] [--concurrency N] [--status]");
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

const cycles = flag("cycles", 1);
const concurrency = flag("concurrency", undefined);
console.log(`🏢 조직 가동: ${company} — ${cycles}사이클`);
const results = await runOrg(company, { cycles, concurrency, onProgress: (m) => console.log(m) });
console.log("──────────────────────────────");
for (const r of results) {
  if (!r.ok) { console.log(`❌ 사이클 실패: ${r.error}`); continue; }
  console.log(r.report);
  console.log("──────────────────────────────");
}
process.exit(results.every((r) => r.ok) ? 0 : 1);
