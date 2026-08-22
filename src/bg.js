// 백그라운드 런처 — 명령을 'detached'(부모와 분리된 독립 세션)로 띄우고 즉시 반환한다.
// 핵심: detached:true + unref() 로 Claude Code/터미널 프로세스 트리에서 떼어내,
// 부모가 teardown(세션 재활용)돼도 작업이 안 끊긴다. 끝나면 bg-worker 가 텔레그램으로 보고.
//   npm run bg -- "<라벨>" <명령> [인자...]
//   예) npm run bg -- "이하늘 브리핑" npm run brief:stock
//   예) npm run bg -- "엔비디아 분석" node src/agent-cli.js lee-haneul "엔비디아 단기 전망"
import "./config.js";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { listJobs } from "./bg-worker.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

// 진행/최근 작업 목록 출력.
function showList() {
  const jobs = listJobs();
  if (!jobs.length) { console.log("백그라운드 작업 기록 없음."); return; }
  const icon = { running: "🔄", done: "✅", failed: "⚠️" };
  for (const j of jobs.slice(-15)) {
    const when = (j.endedAt || j.startedAt || "").slice(5, 16).replace("T", " ");
    console.log(`${icon[j.status] || "•"} [${j.status}] ${when}  ${j.label}${j.error ? `  (${j.error})` : ""}`);
  }
}

function main() {
  const [label, ...cmd] = process.argv.slice(2);
  if (label === "list") { showList(); process.exit(0); }
  if (!label || !cmd.length) {
    console.error('사용법: npm run bg -- "<라벨>" <명령> [인자...]   |   npm run bg -- list');
    process.exit(1);
  }
  const worker = join(__dirname, "bg-worker.js");
  // detached + stdio:ignore → 부모와 완전 분리. 부모가 죽어도 워커 생존.
  const child = spawn(process.execPath, [worker, label, ...cmd], {
    cwd: join(__dirname, ".."),
    env: process.env,
    detached: true,
    stdio: "ignore",
  });
  child.unref(); // 부모 이벤트루프에서 자식 참조 해제 → 부모 바로 종료 가능

  console.log(`🚀 백그라운드로 분리 실행: "${label}" (PID ${child.pid})`);
  console.log("   세션이 끊겨도 안 죽어. 끝나면 텔레그램으로 결과 보고할게.");
  process.exit(0);
}

main();
