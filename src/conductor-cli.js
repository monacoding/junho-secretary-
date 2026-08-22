// 지휘자 CLI — 복잡한 목표 하나를 주면 분해→병렬 실행→합성까지 한 번에.
//   npm run conductor -- "이번 주 조선주 동향 조사해서 3줄로 정리해줘"
//   npm run conductor -- "<목표>" --yes   # 승인 필요한 작업도 자동 승인(주의)
import "./config.js";
import { runConductor } from "./conductor.js";
import { makeCrossCheck } from "./cross-check.js";
import { notifyProgress } from "./progress.js";

const args = process.argv.slice(2);
const autoYes = args.includes("--yes") || args.includes("-y");
const goal = args.filter((a) => !a.startsWith("-")).join(" ").trim();

async function main() {
  if (!goal) {
    console.error('사용법: npm run conductor -- "<목표>" [--yes]');
    process.exitCode = 1;
    return;
  }
  console.log(`🎼 지휘자 가동: "${goal}"\n`);
  notifyProgress(`🎼 지휘자 가동 — ${goal.slice(0, 100)}`);

  // 교차검증(CONDUCTOR_CROSSCHECK=claude|codex|gemini)이 켜져 있으면 독립 검증자를 deps 로 주입.
  const crossCheck = makeCrossCheck();
  if (crossCheck) console.log(`🔀 교차검증 켜짐: ${process.env.CONDUCTOR_CROSSCHECK}\n`);

  const r = await runConductor(goal, {
    deps: crossCheck ? { crossCheck } : {},
    approve: autoYes ? async () => true : async (t) => {
      console.log(`⚠️  승인 필요(되돌리기 어려움): [${t.id}] ${t.task} — --yes 없이는 보류함`);
      notifyProgress(`🔒 승인 필요 — [${t.id}] ${t.task.slice(0, 80)} (되돌리기 어려워 보류)`);
      return false;
    },
    onProgress: (e) => {
      if (e.type === "plan") {
        console.log(`📋 ${e.tasks.length}개 작업으로 분해:`);
        for (const t of e.tasks) {
          const who = t.agent ? `👤${t.agent}` : t.role;
          console.log(`   - [${t.id}] (${who}/점수${t.score}${t.needsApproval ? "/🔒승인" : ""}) ${t.task}`);
        }
        console.log("");
        const lines = e.tasks.map((t) => `  · [${t.id}] ${t.agent ? "👤" + t.agent : t.role} — ${t.task.slice(0, 60)}`);
        notifyProgress(`📋 ${e.tasks.length}개 작업으로 분해:\n${lines.join("\n")}`);
      } else if (e.type === "start") {
        const who = e.task.agent ? "👤" + e.task.agent : e.task.role;
        console.log(`▶️  [${e.task.id}/${who}] 시작…`);
        notifyProgress(`▶️ [${e.task.id}/${who}] 시작 — ${e.task.task.slice(0, 60)}`);
      } else if (e.type === "done") {
        console.log(`✅ [${e.task.id}] 완료`);
        notifyProgress(`✅ [${e.task.id}] 완료`);
      } else if (e.type === "synthesis") {
        console.log(`\n🧩 결과 합성 중…\n`);
        notifyProgress(`🧩 결과 합성 중…`);
      } else if (e.type === "review") {
        console.log(`🔍 검수 중…`);
        notifyProgress(`🔍 검수 중…`);
      } else if (e.type === "revise") {
        console.log(`✏️  검수 지적 ${e.issues.length}건 → 재합성:`);
        for (const i of e.issues) console.log(`   - ${i}`);
        notifyProgress(`✏️ 검수 지적 ${e.issues.length}건 → 재합성`);
      }
    },
  });

  if (!r.ok) {
    console.error(`❌ 실패: ${r.error}`);
    process.exitCode = 1;
    return;
  }
  console.log("─".repeat(50));
  console.log(r.synthesis);
  console.log("─".repeat(50));
  if (r.held.length) console.log(`\n🔒 보류된 승인 작업 ${r.held.length}개 — 실행하려면 --yes`);
}

main().catch((e) => { console.error("치명적 오류:", e.message); process.exitCode = 1; });
