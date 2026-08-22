// 쿠팡 쇼츠 대기열 워커 — 한 편을 끝까지 올리고 나서 다음 편을 집는다(동시 제작 금지).
// 큐는 data/shorts-queue/*.json (글 봇이 떨군다). 처리한 건 data/shorts-queue/done/ 으로 옮긴다.
// 제작 주체는 서지우(seo-ji-woo) — 한준호는 브리프만 넘긴다.
import { mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./config.js";
import { runAgent } from "./agents.js";
import { notifyProgress } from "./progress.js";

const QUEUE_DIR = join(ROOT, "data", "shorts-queue");
const DONE_DIR = join(QUEUE_DIR, "done");
// 서지우의 쇼츠 1편(대본→영상→자막→QC→업로드)은 20~40분 걸린다. 넉넉히 60분.
const AGENT_TIMEOUT_MS = Number(process.env.SHORTS_AGENT_TIMEOUT_MS || 60 * 60 * 1000);
// 큐가 비었을 때 다시 들여다보는 주기.
const IDLE_POLL_MS = Number(process.env.SHORTS_IDLE_POLL_MS || 5 * 60 * 1000);
// 한 편 끝나고 다음 편까지의 쿨다운 (유튜브 연속 업로드 간격 확보).
const COOLDOWN_MS = Number(process.env.SHORTS_COOLDOWN_MS || 10 * 60 * 1000);
// 업로드 페이스 상한. 2026-07-21 에 40분 간격으로 몰아 올렸다가 4편째부터 쇼츠 피드 노출이
// 끊겼다(1000~1500회 → 0회). 신생 채널에 하루 여러 편은 스팸 신호로 잡힌다.
const DAILY_LIMIT = Number(process.env.SHORTS_DAILY_LIMIT || 2);
const MIN_GAP_MS = Number(process.env.SHORTS_MIN_GAP_MS || 6 * 3600 * 1000);
const PACE_FILE = join(ROOT, "data", "shorts-pace.json");

const ONCE = process.argv.includes("--once");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── 업로드 페이스 ────────────────────────────────────────────────
function kstDay(iso) {
  return new Date(new Date(iso).getTime() + 9 * 3600e3).toISOString().slice(0, 10);
}
function loadPace() {
  try {
    const p = JSON.parse(readFileSync(PACE_FILE, "utf8"));
    return Array.isArray(p.done) ? p.done : [];
  } catch {
    return [];
  }
}
function recordUpload() {
  const done = [...loadPace(), new Date().toISOString()].slice(-50);
  mkdirSync(join(ROOT, "data"), { recursive: true });
  writeFileSync(PACE_FILE, JSON.stringify({ done }, null, 2), "utf8");
}
// 지금 올려도 되나? 안 되면 얼마나 기다려야 하는지(ms)를 함께 돌려준다.
function paceCheck() {
  const done = loadPace();
  if (!done.length) return { ok: true };
  const today = kstDay(new Date().toISOString());
  const todayCount = done.filter((d) => kstDay(d) === today).length;
  if (todayCount >= DAILY_LIMIT) {
    const tomorrow = new Date(Date.now() + 9 * 3600e3);
    tomorrow.setUTCHours(24, 0, 0, 0);
    return { ok: false, waitMs: tomorrow.getTime() - 9 * 3600e3 - Date.now(), why: `오늘 ${todayCount}편 (상한 ${DAILY_LIMIT})` };
  }
  const since = Date.now() - new Date(done[done.length - 1]).getTime();
  if (since < MIN_GAP_MS) {
    return { ok: false, waitMs: MIN_GAP_MS - since, why: `직전 업로드 후 ${Math.round(since / 60000)}분` };
  }
  return { ok: true };
}

// 큐에서 가장 오래된 요청 1건. 없으면 null.
function nextJob() {
  mkdirSync(QUEUE_DIR, { recursive: true });
  const files = readdirSync(QUEUE_DIR).filter((f) => f.endsWith(".json")).sort();
  if (!files.length) return null;
  const file = join(QUEUE_DIR, files[0]);
  try {
    return { file, name: files[0], job: JSON.parse(readFileSync(file, "utf8")) };
  } catch (e) {
    // 깨진 파일은 치워두고 다음으로 넘어간다(같은 파일에 영원히 걸리지 않게).
    mkdirSync(DONE_DIR, { recursive: true });
    renameSync(file, join(DONE_DIR, `broken-${files[0]}`));
    console.error(`⚠️ 큐 파일 손상 — 치웠어: ${files[0]} (${e.message})`);
    return null;
  }
}

function archive(file, name, result) {
  mkdirSync(DONE_DIR, { recursive: true });
  writeFileSync(join(DONE_DIR, name), JSON.stringify(result, null, 2), "utf8");
  try {
    renameSync(file, join(DONE_DIR, `_src-${name}`));
  } catch {
    /* 원본 이동 실패해도 결과는 남았으니 진행 */
  }
}

async function processOne() {
  const picked = nextJob();
  if (!picked) return false;
  const { file, name, job } = picked;

  console.log(`\n🎬 쇼츠 제작 시작 — ${job.productName}`);
  notifyProgress(`🎬 쇼츠 제작 시작 — ${job.productName}`);

  const r = await runAgent("seo-ji-woo", job.task, {
    deps: { timeoutMs: AGENT_TIMEOUT_MS, stream: false },
    notify: null, // 착수/완료 알림은 여기서 직접 보낸다(중복 방지)
  });

  const output = r.ok ? r.output : "";
  const tail = output.trim().split("\n").slice(-3).join("\n");
  archive(file, name, { ...job, ok: r.ok, error: r.error || null, output, finishedAt: new Date().toISOString() });

  if (r.ok) {
    recordUpload();
    console.log(`✅ 완료 — ${job.productName}`);
    notifyProgress(`✅ 쇼츠 완료 — ${job.productName}\n${tail}`);
  } else {
    console.error(`❌ 실패 — ${job.productName}: ${r.error}`);
    notifyProgress(`❌ 쇼츠 실패 — ${job.productName}\n${r.error}`);
  }
  return true;
}

async function main() {
  const waiting = (() => {
    mkdirSync(QUEUE_DIR, { recursive: true });
    return readdirSync(QUEUE_DIR).filter((f) => f.endsWith(".json")).length;
  })();
  console.log(`🎬 쇼츠 워커 시작 — 대기 ${waiting}건 / 한 편씩 순서대로 제작`);

  for (;;) {
    const pace = paceCheck();
    if (!pace.ok) {
      const mins = Math.ceil(pace.waitMs / 60000);
      console.log(`⏸️  업로드 페이스 대기 — ${pace.why}, ${mins}분 후 재개`);
      if (ONCE) return;
      await sleep(Math.min(pace.waitMs, IDLE_POLL_MS));
      continue;
    }
    let did = false;
    try {
      did = await processOne();
    } catch (err) {
      console.error("워커 오류:", err.message);
    }
    if (ONCE) return;
    await sleep(did ? COOLDOWN_MS : IDLE_POLL_MS);
  }
}

main().catch((err) => {
  console.error("치명적 오류:", err.message);
  process.exitCode = 1;
});
