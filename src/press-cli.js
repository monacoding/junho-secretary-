// detail.press 편집국 CLI — 기자 명부 조회와 취재 지시.
//   npm run press -- list
//   npm run press -- <slug> "<취재 과제>"
import "./config.js";
import { listReporters, runReporter } from "./press-agents.js";

const [arg1, ...rest] = process.argv.slice(2);

if (!arg1 || arg1 === "list") {
  const list = listReporters();
  if (!list.length) { console.log("등록된 기자가 없습니다."); process.exit(0); }
  console.log("── detail.press 편집국 ──");
  for (const r of list) console.log(`  ${r.slug.padEnd(14)} ${r.name} · ${r.desk} (${r.beat})`);
  process.exit(0);
}

const task = rest.join(" ").trim();
if (!task) { console.error("과제를 적어주세요: npm run press -- <slug> \"<과제>\""); process.exit(1); }

const r = await runReporter(arg1, task, { deps: { timeoutMs: 15 * 60 * 1000 } });
if (!r.ok) { console.error(`❌ ${r.error}`); process.exit(1); }
console.log(`\n📰 ${r.reporter}\n`);
console.log(r.output);
