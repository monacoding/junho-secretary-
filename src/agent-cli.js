// 부하 에이전트 CLI — 이름 가진 전문 에이전트에게 과제를 시킨다.
//   npm run agent -- lee-haneul "엔비디아 이번 주 전망 분석해줘"
//   npm run agent -- list
import "./config.js";
import { runAgent, listAgents } from "./agents.js";
import { notifyProgress } from "./progress.js";

const args = process.argv.slice(2);

async function main() {
  if (!args.length || args[0] === "list") {
    const agents = listAgents();
    if (!agents.length) { console.log("등록된 부하 에이전트 없음."); return; }
    console.log("🧑‍💼 부하 에이전트:");
    for (const a of agents) console.log(`   - ${a.slug}: ${a.name} (${a.title || a.role}) — ${a.expertise}`);
    return;
  }
  const slug = args[0];
  const task = args.slice(1).join(" ").trim();
  if (!task) { console.error(`사용법: npm run agent -- ${slug} "<과제>"`); process.exitCode = 1; return; }

  console.log(`🧑‍💼 ${slug} 호출: "${task}"`);
  console.log("⏳ 분석 중… (1~3분)\n");
  const r = await runAgent(slug, task, { deps: { stream: false }, notify: notifyProgress });
  if (!r.ok) { console.error(`❌ 실패: ${r.error}`); process.exitCode = 1; return; }
  console.log(`─ ${r.agent} ─────────────────────────────`);
  console.log(r.output);
}

main().catch((e) => { console.error("치명적 오류:", e.message); process.exitCode = 1; });
