// 기자 지식 축적 루프 — 정해진 시각까지 부서를 돌아가며 각자의 전문 지식을 넓힌다.
//
// 기자는 페르소나만으로는 깊이가 안 나온다. 담당 분야의 기업·용어·규제·관행을 미리 알고 있어야
// 해외 기사에서 무엇이 뉴스인지 골라낼 수 있다. 이 루프가 그 바탕을 press/agents/<slug>/knowledge/ 에 쌓는다.
//
// 한 사이클 = 기자 하나가 ① 지금 가진 지식을 훑고 ② 빠진 주제 하나를 정해 ③ 조사해 ④ 파일로 남긴다.
//
//   node src/press-knowledge-loop.js --until 06:00
//   node src/press-knowledge-loop.js --cycles 1 --slug shipbuilding
import "./config.js";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./config.js";
import { runClaudeText, WORKER_MODEL } from "./claude-agent.js";
import { epochToKst } from "./secretary-store.js";
import { listReporters, PRESS_DIR } from "./press-agents.js";

const argv = process.argv.slice(2);
const flag = (name, def = null) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : def;
};
const UNTIL = flag("until", "06:00");
const MAX_CYCLES = Number(flag("cycles", 0)) || 0;
const ONLY = flag("slug", null);
const CYCLE_TIMEOUT_MS = Number(process.env.PRESS_KNOW_CYCLE_MS || 12 * 60 * 1000);

const LOG = join(PRESS_DIR, "loop", "knowledge.jsonl");

function untilTs(hhmm, now = new Date()) {
  const [h, m] = String(hhmm).split(":").map(Number);
  const t = new Date(now);
  t.setHours(h, m || 0, 0, 0);
  if (t <= now) t.setDate(t.getDate() + 1);
  return t.getTime();
}

const gitQuiet = (...args) => { try { return execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim(); } catch { return ""; } };

function existingTopics(slug) {
  const dir = join(PRESS_DIR, "agents", slug, "knowledge");
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith(".md")).map((f) => {
    const head = readFileSync(join(dir, f), "utf8").split("\n")[0].replace(/^#\s*/, "").trim();
    return `${f.replace(/\.md$/, "")} — ${head.slice(0, 60)}`;
  });
}

function buildPrompt(rep) {
  const have = existingTopics(rep.slug);
  return `너는 detail.press ${rep.desk}부 ${rep.name} 기자다. 담당은 ${rep.beat} 이다.

지금 네 지식 서랍(press/agents/${rep.slug}/knowledge/)에는 이런 게 들어 있다.
${have.length ? have.map((t) => `- ${t}`).join("\n") : "(아직 비어 있다)"}

이번 사이클에 **빠져 있는 주제 하나**를 정해 조사하고 지식 파일로 남겨라.

## 무엇을 고를 것인가
담당 분야에서 기사를 쓸 때 **반복해서 필요한 배경 지식**을 골라라.
좋은 예 — 기업 프로필과 생산 능력, 업계 용어의 정확한 정의, 계약·거래 관행,
규제와 시행 일정, 반복 등장하는 기관·인물, 통계 지표를 읽는 법, 경쟁 구도.
나쁜 예 — 한 번 쓰고 끝날 개별 사건, 검색하면 바로 나오는 상식, 이미 가진 주제의 재탕.

## 어떻게 조사할 것인가
- WebSearch·WebFetch 로 **실제 사실을 확인**해라. 오늘은 2026년 7월 23일이다
- 네 기억에만 의존해 수치를 쓰지 마라. 확인한 것과 확인 못 한 것을 구분해라
- 확인 못 했으면 "확인 필요" 라고 명시해라. 추측을 사실처럼 적는 건 최악이다
- 출처가 있는 수치는 출처를 함께 적어라

## 어디에 남기나
\`press/agents/${rep.slug}/knowledge/<주제-슬러그>.md\` 에 Write 해라.
- 첫 줄은 \`# <주제>\` 형태의 한국어 제목
- 30~90줄. 표와 목록을 적극 써서 나중에 빨리 찾아 쓸 수 있게 해라
- 한국어로 쓰고 문장 끝은 마침표로 맺어라. 콜론으로 문장을 끝내지 마라
- 이미 있는 파일과 겹치면 새로 만들지 말고 그 파일을 보강해라

## 마지막 출력
마지막 줄에 정확히 이 형식으로 한 줄만 남겨라.
TOPIC: <이번에 남긴 주제>
FILE: <만든 파일 경로>`;
}

async function runCycle(rep, n) {
  const started = Date.now();
  console.log(`\n━━ 지식 사이클 ${n} · ${rep.name}(${rep.desk}) · ${epochToKst(started)} ━━`);

  const r = await runClaudeText(buildPrompt(rep), {
    timeoutMs: CYCLE_TIMEOUT_MS,
    model: process.env.PRESS_KNOW_MODEL || WORKER_MODEL,
  });
  if (!r.ok) {
    console.log(`  ⚠️ 실패: ${r.error}`);
    return { ok: false, slug: rep.slug, topic: "", note: r.error };
  }
  const topic = (r.out.match(/^TOPIC:\s*(.+)$/mi) || [])[1]?.trim() || "(주제 미기재)";
  const file = (r.out.match(/^FILE:\s*(.+)$/mi) || [])[1]?.trim() || "";

  if (gitQuiet("status", "--porcelain", "press")) {
    gitQuiet("add", "press");
    gitQuiet("commit", "-q", "-m", `docs(press): ${rep.name} 지식 — ${topic}\n\nCo-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>`);
  }
  console.log(`  ✅ ${topic} (${Math.round((Date.now() - started) / 1000)}초)`);
  return { ok: true, slug: rep.slug, topic, file };
}

async function main() {
  mkdirSync(join(PRESS_DIR, "loop"), { recursive: true });
  const reps = listReporters().filter((r) => !ONLY || r.slug === ONLY);
  if (!reps.length) { console.log("등록된 기자가 없다 — 먼저 기자를 만들어야 한다."); return; }

  const deadline = untilTs(UNTIL);
  console.log(`📚 지식 축적 루프 시작 — 기자 ${reps.length}명 · ${epochToKst(Date.now())} → ${epochToKst(deadline)}`);

  for (let n = 1; ; n++) {
    if (MAX_CYCLES && n > MAX_CYCLES) break;
    if (!MAX_CYCLES && Date.now() + CYCLE_TIMEOUT_MS > deadline) { console.log("\n⏰ 남은 시간이 짧아 종료한다"); break; }
    // 부서를 돌아가며 — 한 부서만 두껍고 나머지는 빈 상태가 되지 않게 한다.
    const rep = reps[(n - 1) % reps.length];
    const r = await runCycle(rep, n);
    appendFileSync(LOG, JSON.stringify({ ts: Date.now(), kst: epochToKst(Date.now()), n, ...r }) + "\n");
  }
  console.log("\n📚 지식 축적 루프 종료");
}

await main();
