// detail.press 홈 UI 개선 루프 — 정해진 시각까지 사이클을 돌며 홈을 더구루 수준에 가깝게 다듬는다.
//
// 한 사이클 = ① 라이브 홈 HTML 수집 → ② 더구루 스펙과 대조해 개선 과제 하나 선정 →
//            ③ claude 가 home-design.js 를 고치고 테스트까지 통과시킴 → ④ 반영 → ⑤ 기록.
// 테스트가 깨지면 그 사이클은 통째로 되돌린다(git checkout). 홈이 망가진 채 아침을 맞는 게 최악이다.
//
//   node src/press-loop.js --until 06:00        지정 시각까지 반복
//   node src/press-loop.js --cycles 2           사이클 수로 제한(시험용)
//   node src/press-loop.js --dry-run            수정 없이 과제만 뽑아본다
import "./config.js";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./config.js";
import { runClaudeText, CLAUDE_MODEL } from "./claude-agent.js";
import { epochToKst } from "./secretary-store.js";
import { notifyProgress } from "./progress.js";

const argv = process.argv.slice(2);
const flag = (name, def = null) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : def;
};
const DRY = argv.includes("--dry-run");
const UNTIL = flag("until", "06:00");
const MAX_CYCLES = Number(flag("cycles", 0)) || 0;
const CYCLE_TIMEOUT_MS = Number(process.env.PRESS_LOOP_CYCLE_MS || 20 * 60 * 1000);

const LOOP_DIR = join(ROOT, "press", "loop");
const CYCLES_LOG = join(LOOP_DIR, "cycles.jsonl");
const SITE = "https://detail.press/";

// --until "06:00" → 다음에 오는 그 시각의 타임스탬프. 이미 지났으면 내일 그 시각.
function untilTs(hhmm, now = new Date()) {
  const [h, m] = String(hhmm).split(":").map(Number);
  const t = new Date(now);
  t.setHours(h, m || 0, 0, 0);
  if (t <= now) t.setDate(t.getDate() + 1);
  return t.getTime();
}

const git = (...args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();
const gitQuiet = (...args) => { try { return git(...args); } catch { return ""; } };

// 라이브 홈을 캐시 무시하고 받아온다 — 우리가 고친 게 실제로 배송되는지는 여기서만 확인된다.
async function fetchHome() {
  try {
    const res = await fetch(`${SITE}?nocache=${Date.now()}`, {
      headers: { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)" },
      signal: AbortSignal.timeout(30000),
    });
    return await res.text();
  } catch (e) {
    return `(홈 수집 실패: ${e.message})`;
  }
}

function pastCycles(limit = 12) {
  if (!existsSync(CYCLES_LOG)) return [];
  return readFileSync(CYCLES_LOG, "utf8").trim().split("\n")
    .map((l) => { try { return JSON.parse(l); } catch { return null; } })
    .filter(Boolean).slice(-limit);
}

function buildPrompt(homeHtml, history) {
  const done = history.length
    ? history.map((c) => `- [${c.ok ? "반영" : "실패"}] ${c.task}${c.note ? ` — ${c.note}` : ""}`).join("\n")
    : "(첫 사이클)";

  return `너는 detail.press 홈 UI 를 더구루(theguru.co.kr) 수준으로 끌어올리는 작업을 한다.
이번 사이클에서 **개선 과제 하나**를 골라 끝까지 완료해라. 여러 개를 건드리지 마라.

## 목표 스펙
\`design/theguru-spec.md\` 를 Read 해라. 더구루 HTML·CSS 를 실측해 만든 807줄짜리 스펙이다.
레이아웃 골격·타이포 실측값·색 팔레트·카드 구조·랭킹 블록·모바일 대응이 다 들어 있고,
8장에 "detail.press 이식 시 가능/불가" 표가 있으니 반드시 확인해라.
원본 CSS 는 \`/tmp/gurucss/\` 에, 원본 HTML 은 \`/tmp/guru-d.html\`·\`/tmp/guru-m.html\` 에 있다.

핵심 수치만 미리 적어둔다 — 상세는 스펙 파일을 봐라.
- 콘텐츠 폭 1240px, 4열 카드 실폭 286px, 갭 24px
- 썸네일 3:2 고정(padding-top 66.7%), 카드 테두리 1px #dedede, 라운드·그림자 없음
- 카드 텍스트 padding 17px + 높이 98px 고정, 제목 2줄·발췌 2줄 클램프
- 섹션 제목 26px / 카드 제목 19px bold lh1.4 / 리스트 17px / 발췌 12px #808080 / 히어로 40px
- 전역 letter-spacing -0.06em, 본문 13px #363636, 제목 #222, 보조 #808080
- 헤더·푸터 #333740, 섹션 강조색 로테이션 #2abfe5 / #a6170c / #bd7acc / #03968b
- 랭킹: 행 62px, [숫자 29px italic #999][썸네일 90x60][제목 17px], 1~3위만 #222 + 제목 bold

## 지금까지 한 일
${done}

같은 걸 반복하지 마라. 위 목록에 없는 다음 과제를 골라라.

## 현재 라이브 홈 HTML (앞부분)
\`\`\`html
${homeHtml.slice(0, 12000)}
\`\`\`

## 작업 규칙
1. 홈 마크업과 CSS 는 전부 \`src/home-design.js\` 한 곳에서 나온다. 거기를 고쳐라.
   - \`OLLAMA_CSS\` = 전역 CSS, \`homeBlocks()\` = WordPress 블록 마크업
2. WordPress.com 제약을 반드시 지켜라.
   - 웹폰트 @import 불가 (SafeCSS 가 제거한다). 시스템 폰트 스택으로 재현해라
   - 본문 <style> 태그 불가 (sanitize 됨). CSS 는 전역 "추가 CSS" 로만 나간다
   - 마크업은 WordPress 블록 문법으로만 만든다
3. 고친 뒤 반드시 \`npm test\` 를 돌려 전부 통과시켜라. 기존 테스트를 지우거나 약화시켜 통과시키지 마라.
   동작을 바꿨으면 테스트도 함께 고쳐라.
4. 테스트가 통과하면 \`npm run wp:fix -- --home-only\` 로 실제 사이트에 반영해라.
5. 반영 뒤 \`curl -s "https://detail.press/?nocache=\$RANDOM"\` 로 결과를 직접 확인해라.
   생각한 대로 안 나왔으면 다시 고쳐라. 확인 없이 완료라고 하지 마라.

## 코드 규칙
- 새 파일 첫 줄은 한국어 한 줄 주석으로 역할을 적는다
- 주석·문서는 한국어. 문장 끝은 마침표로 맺고 콜론으로 끝내지 마라
- 기존 코드 스타일을 따라라. 요청과 무관한 코드를 건드리지 마라

## 마지막 출력
작업을 마치면 마지막 줄에 정확히 이 형식으로 한 줄만 남겨라.
TASK: <이번에 한 일 한 문장>
RESULT: <ok 또는 fail>
NOTE: <확인한 결과나 남은 문제 한 문장>`;
}

function parseOutcome(out) {
  const pick = (k) => (out.match(new RegExp(`^${k}:\\s*(.+)$`, "mi")) || [])[1]?.trim() || "";
  return { task: pick("TASK") || "(과제 미기재)", result: pick("RESULT").toLowerCase(), note: pick("NOTE") };
}

async function runCycle(n) {
  const started = Date.now();
  console.log(`\n━━ 사이클 ${n} · ${epochToKst(started)} ━━`);

  const home = await fetchHome();
  const prompt = buildPrompt(home, pastCycles());

  if (DRY) { console.log(prompt.slice(0, 1500)); return { ok: true, task: "(dry-run)", note: "" }; }

  // 사이클 시작 시점을 기억해둔다 — 테스트가 깨지면 여기로 되돌린다.
  const before = gitQuiet("rev-parse", "HEAD");

  const r = await runClaudeText(prompt, { timeoutMs: CYCLE_TIMEOUT_MS, model: CLAUDE_MODEL, stream: true });
  if (!r.ok) {
    console.log(`  ⚠️ 사이클 실패: ${r.error}`);
    return { ok: false, task: "(claude 실행 실패)", note: r.error };
  }

  const { task, result, note } = parseOutcome(r.out);

  // 테스트로 최종 판정한다 — claude 의 자기 보고를 그대로 믿지 않는다.
  let testsPass = false;
  try { execFileSync("npm", ["test"], { cwd: ROOT, encoding: "utf8", timeout: 5 * 60 * 1000 }); testsPass = true; }
  catch { testsPass = false; }

  if (!testsPass) {
    console.log("  ❌ 테스트 실패 — 이 사이클을 되돌린다");
    gitQuiet("checkout", "--", ".");
    if (before) gitQuiet("reset", "--hard", before);
    return { ok: false, task, note: `테스트 실패로 롤백. ${note}`.trim() };
  }

  // 통과했으면 남은 변경을 커밋해 사이클 단위로 되돌릴 수 있게 한다.
  if (gitQuiet("status", "--porcelain")) {
    gitQuiet("add", "-A", "src", "test", "design", "press");
    gitQuiet("commit", "-q", "-m", `style(home): ${task}\n\n개선 루프 사이클 ${n} 자동 커밋.\n\nCo-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>`);
  }

  const okFinal = result !== "fail";
  console.log(`  ${okFinal ? "✅" : "⚠️"} ${task}${note ? ` — ${note}` : ""} (${Math.round((Date.now() - started) / 1000)}초)`);
  return { ok: okFinal, task, note };
}

async function main() {
  mkdirSync(LOOP_DIR, { recursive: true });
  const deadline = untilTs(UNTIL);
  console.log(`🔁 홈 UI 개선 루프 시작 — ${epochToKst(Date.now())} → ${epochToKst(deadline)} 까지`);

  const done = [];
  for (let n = 1; ; n++) {
    if (MAX_CYCLES && n > MAX_CYCLES) break;
    // 남은 시간이 한 사이클도 못 돌 만큼이면 시작하지 않는다 — 중간에 잘리면 반쯤 고친 상태로 남는다.
    if (!MAX_CYCLES && Date.now() + CYCLE_TIMEOUT_MS > deadline) {
      console.log("\n⏰ 남은 시간이 한 사이클보다 짧아 종료한다");
      break;
    }
    const r = await runCycle(n);
    done.push(r);
    appendFileSync(CYCLES_LOG, JSON.stringify({ ts: Date.now(), kst: epochToKst(Date.now()), n, ...r }) + "\n");
  }

  const okCount = done.filter((d) => d.ok).length;
  const lines = done.map((d, i) => `${d.ok ? "✅" : "❌"} ${i + 1}. ${d.task}${d.note ? `\n     ${d.note}` : ""}`);
  const report = [
    `📰 detail.press 홈 UI 개선 루프 완료`,
    `${epochToKst(Date.now())} · 사이클 ${done.length}회 중 ${okCount}회 반영`,
    "",
    ...lines,
    "",
    `사이트: ${SITE}`,
  ].join("\n");

  writeFileSync(join(LOOP_DIR, "REPORT.md"), report, "utf8");
  console.log(`\n${report}`);
  if (!DRY) { try { await notifyProgress(report); } catch (e) { console.log(`텔레그램 보고 실패: ${e.message}`); } }
}

await main();
