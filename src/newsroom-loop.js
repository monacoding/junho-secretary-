// 편집국 지속 루프 (Hermes 패턴) — 기자가 쉬지 않고 제 분야를 취재하고, 그 과정을 슬랙에 올린다.
//
// 한 사이클 = 기자 한 명이
//   ① 담당 분야 최신을 훑어 "취재 노트"(오늘 뭘 봤나 · 기사감이 있나)를 제 채널에 올리고
//   ② 기사감이 무르익었고 하루 상한(기본 2건)에 안 걸렸으면 → 초고 준비 → 출고 카드로 상신한다.
// 부서 넷을 돌아가며(cursor) 하루 종일 취재 노트가 채널에 쌓이고, 그중 2건이 기사로 여문다.
//
//   node src/newsroom-loop.js --once            한 사이클(launchd 가 하루 여러 번 부른다)
//   node src/newsroom-loop.js --until 22:00      그 시각까지 간격을 두고 반복
//   node src/newsroom-loop.js --desk "조선·해양"  특정 부서만
import "./config.js";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./config.js";
import { DESKS, runReporter, knowledgeForPrompt, identityOf } from "./press-agents.js";
import { prepareDraft, publishDraft } from "./newsroom.js";
import { deskChannel, say } from "./slack.js";
import { epochToKst } from "./secretary-store.js";
import { loadBalance } from "./newsroom-balance.js";

const argv = process.argv.slice(2);
const flag = (n, d = null) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : d; };
const has = (n) => argv.includes(`--${n}`);

const DESK_LIST = Object.keys(DESKS);
// 하루 상한은 운영 매니저(배수현)가 press/BALANCE.json 으로 돌린다 — 여기 상수로 굳히면 아무도 못 바꾼다.
// 매 사이클 새로 읽는 이유: 매니저가 낮에 조정하면 그날 오후 사이클부터 바로 먹어야 한다.
// (day-*.json 의 target 은 그날 시작 시점의 기록일 뿐, 판단은 항상 지금 값으로 한다.)
const dailyTarget = () => loadBalance().newsDailyTarget;
const CYCLE_INTERVAL_MS = Number(process.env.NEWSROOM_CYCLE_MS || 90 * 60 * 1000); // 반복 모드 사이 간격
const loopDir = () => join(process.env.PRESS_DIR || join(ROOT, "press"), "loop");
const dayPath = (date) => join(loopDir(), `day-${date}.json`);

// 하루 상태 — 그날 몇 건 상신했는지, 다음 차례 부서는 어디인지. 날짜가 바뀌면 새로 시작한다.
export function loadDay(now = new Date()) {
  const date = epochToKst(now.getTime()).slice(0, 10);
  try {
    const s = JSON.parse(readFileSync(dayPath(date), "utf8"));
    if (s.date === date) return s;
  } catch { /* 없거나 어제 것 */ }
  return { date, prepared: 0, cursor: 0, notes: 0, target: dailyTarget() };
}
export function saveDay(state) {
  mkdirSync(loopDir(), { recursive: true });
  writeFileSync(dayPath(state.date), JSON.stringify(state, null, 2) + "\n");
  return state;
}

// 다음 차례 부서(순환). 특정 부서를 지정하면 그걸 쓴다.
export function pickDesk(state, only = null) {
  if (only && DESKS[only]) return only;
  return DESK_LIST[state.cursor % DESK_LIST.length];
}

// 취재 스캔 결과에서 기사감 한 줄을 뽑는다. "[기사감] …" 줄, 없으면 null.
export function parseAngle(scanText) {
  // 줄 맨 앞의 '[기사감] …' 라벨만 잡는다 — 본문 속 '기사감' 단어에 걸리면 안 된다.
  const m = String(scanText).match(/^\s*\[?기사감\]?\s*[:：]?\s*(.+)/m);
  if (!m) return null;
  const a = m[1].trim();
  if (!a || /^없(음|다)|^none|^n\/?a$/i.test(a)) return null;
  return a.replace(/^["'“”]|["'“”]$/g, "").slice(0, 200);
}

// 한 사이클: 스캔(취재 노트 게시) → 여물었으면 초고 상신.
export async function runCycle({ now = new Date(), deps = {}, only = null } = {}) {
  const state = loadDay(now);
  const desk = pickDesk(state, only);
  const slug = DESKS[desk];
  const channel = deskChannel(desk);

  // ① 취재 스캔 — 기자가 담당 분야 최신을 훑고 취재 노트를 낸다. 마지막 줄에 기사감을 명시하게 한다.
  const scanTask =
    `지금 네 담당 분야에서 최근에 일어난 일을 훑어라(해외 매체·공시·업계 동향). 그중 우리 독자에게 기사로 쓸 만한 게 있는지 본다.\n\n` +
    `아래 형식으로만 답해라:\n` +
    `[취재노트]\n오늘 살펴본 것과 눈에 띄는 흐름을 3~5줄로. 담백하게.\n\n` +
    `[기사감] 기사로 쓸 각도 한 줄(회사·사건·왜 지금). 마땅한 게 없으면 "없음".`;
  const scan = deps.scanImpl
    ? await deps.scanImpl({ slug, desk })
    : await runReporter(slug, scanTask, { deps, now, context: knowledgeForPrompt(slug, { maxChars: 4000 }) });

  if (!scan.ok) {
    await say(channel, `📡 ${desk} 취재 스캔 실패 — ${scan.error}`, { deps, ...identityOf(slug) });
    state.cursor += 1; saveDay(state);
    return { ok: false, desk, error: scan.error };
  }

  const note = String(scan.output).trim();
  await say(channel, `📡 [${desk}] 취재 노트\n${note.slice(0, 1500)}`, { deps, ...identityOf(slug) });
  state.notes += 1;

  // ② 기사감이 있고 하루 상한을 안 넘었으면 초고를 준비해 출고 카드로 올린다.
  const angle = parseAngle(note);
  let prepared = null;
  if (angle && state.prepared < dailyTarget()) {
    const p = await prepareDraft(desk, angle, { deps, now });
    // 편집장 승인 = 발행. 승인분만 하루 상한에 센다. 반려면 안 나감(카운트 X).
    if (p.ok && p.approved) {
      const pub = await publishDraft(p.draft, { deps, actor: `편집장 ${p.draft.editor || "남기훈"}` });
      state.prepared += 1;
      prepared = { id: p.draft.id, headline: p.draft.headline, link: pub.link };
    }
  } else if (angle) {
    await say(channel, `🗓️ 오늘 발행 상한(${dailyTarget()}건) 채웠어 — 이 기사감은 내일 1순위로 쓸게: “${angle}”`, { deps, ...identityOf(slug) });
  }

  state.cursor += 1;
  saveDay(state);
  return { ok: true, desk, note, angle, prepared, prepared_today: state.prepared };
}

function untilTs(hhmm, now = new Date()) {
  const [h, m] = String(hhmm).split(":").map(Number);
  const t = new Date(now); t.setHours(h, m || 0, 0, 0);
  if (t <= now) t.setDate(t.getDate() + 1);
  return t.getTime();
}

async function main() {
  const only = flag("desk", null);
  if (has("once")) {
    const r = await runCycle({ only, deps: { timeoutMs: 15 * 60 * 1000 } });
    console.log(r.ok ? `✅ ${r.desk} — 취재 노트 게시${r.prepared ? `, 발행: ${r.prepared.headline}` : ""} (오늘 ${r.prepared_today}건)` : `⚠️ ${r.error}`);
    return;
  }
  const until = untilTs(flag("until", "22:00"));
  console.log(`🗞️ 편집국 루프 시작 — ${flag("until", "22:00")} 까지, 약 ${Math.round(CYCLE_INTERVAL_MS / 60000)}분 간격`);
  while (Date.now() < until) {
    try { const r = await runCycle({ only, deps: { timeoutMs: 15 * 60 * 1000 } }); console.log(`· ${r.desk} 사이클 완료 (오늘 ${r.prepared_today || 0}건)`); }
    catch (e) { console.warn(`· 사이클 오류: ${e.message}`); }
    if (Date.now() + CYCLE_INTERVAL_MS >= until) break;
    await new Promise((s) => setTimeout(s, CYCLE_INTERVAL_MS));
  }
  console.log("🏁 편집국 루프 종료");
}

if (process.argv[1] && process.argv[1].endsWith("newsroom-loop.js")) await main();
