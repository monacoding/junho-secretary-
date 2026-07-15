// FLOSIS 공정 시뮬레이터를 헤드리스 브라우저로 열어 flowsheet를 캔버스에 모델링·계산하고, 결과 화면을 스크린샷 찍어 텔레그램으로 보낸다.
// 사용: node scripts/flosis-capture.mjs <spec.json> [--title "설명"] [--no-send] [--out out.png] [--keep-open]
//   spec.json: FLOSIS FlowsheetSpec (name/property_package/components/feeds/units). "-" 면 stdin.
import { readFileSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { chromium } from "playwright";
import { config } from "../src/config.js";
import { sendPhoto } from "../src/telegram.js";

const AISIM = process.env.AISIM_DIR || `${process.env.HOME}/aisimulator`;
const BACKEND = "http://localhost:8000";
const FRONTEND = "http://localhost:5173";

// ── 인자 파싱 ──────────────────────────────────────────────
const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
const specArg = argv.find((a) => !a.startsWith("--") && argv[argv.indexOf(a) - 1] !== "--title" && argv[argv.indexOf(a) - 1] !== "--out");
const noSend = flag("--no-send");
const keepOpen = flag("--keep-open");
const outPath = opt("--out", `${AISIM}/flosis-shot.png`);
let title = opt("--title", "");

if (!specArg) { console.error("spec.json 경로(또는 -)를 주세요"); process.exit(1); }
const specRaw = specArg === "-" ? readFileSync(0, "utf8") : readFileSync(specArg, "utf8");
let spec;
try { spec = JSON.parse(specRaw); } catch (e) { console.error("spec JSON 파싱 실패:", e.message); process.exit(1); }
if (!title) title = spec.name || "공정 시뮬레이션";

const log = (...a) => console.log("[flosis-capture]", ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── 서버 헬스체크/기동 ─────────────────────────────────────
async function isUp(url, opts = {}) {
  try {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), 2500);
    const res = await fetch(url, { signal: c.signal, ...opts });
    clearTimeout(t);
    return res.ok || res.status === 200;
  } catch { return false; }
}
async function waitUp(url, label, timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await isUp(url)) { log(`${label} 준비됨`); return true; }
    await sleep(1000);
  }
  throw new Error(`${label} 기동 타임아웃(${timeoutMs}ms)`);
}

const spawned = [];
function launch(cmd, args, cwd) {
  const child = spawn(cmd, args, { cwd, detached: true, stdio: "ignore" });
  child.unref();
  spawned.push(child);
  return child;
}
async function ensureServers() {
  const backendUp = await isUp(`${BACKEND}/health`);
  const frontendUp = await isUp(FRONTEND);
  if (backendUp && frontendUp) { log("백엔드·프론트 이미 떠있음 — 재활용"); return; }
  if (!backendUp) {
    log("백엔드 기동…");
    launch(`${AISIM}/.venv/bin/uvicorn`, ["flonex.api.main:app", "--port", "8000"], `${AISIM}/backend`);
  }
  if (!frontendUp) {
    log("프론트 기동…");
    launch("npm", ["run", "dev", "--", "--port", "5173", "--strictPort"], `${AISIM}/frontend`);
  }
  await Promise.all([
    waitUp(`${BACKEND}/health`, "백엔드"),
    waitUp(FRONTEND, "프론트"),
  ]);
  await sleep(1500); // vite 첫 번들 여유
}

// ── 메인 ───────────────────────────────────────────────────
let browser;
try {
  await ensureServers();

  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 2200, height: 1100 }, deviceScaleFactor: 2 });
  page.on("pageerror", (e) => log("page error:", e.message));

  log("앱 접속…");
  await page.goto(`${FRONTEND}/?app`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.flonex && window.flonex.getState().loadSpec, null, { timeout: 20000 });

  // 사이드 패널(AI 어시스턴트·팔레트)을 접어 캔버스를 최대로 넓힌다(공정도 크게). 실패해도 무시.
  log("사이드 패널 접기…");
  const clickByTitle = async (titles) => {
    for (const tt of titles) {
      const b = page.locator(`button[title="${tt}"]`);
      if (await b.count()) { await b.first().click().catch(() => {}); return true; }
    }
    return false;
  };
  await clickByTitle(["패널 접기", "Collapse panel"]);       // AI 어시스턴트 닫기
  // 팔레트: 활동바의 active 항목을 다시 눌러 사이드바 자체를 접는다.
  const palette = page.locator('[data-tut="palette"]');
  for (const name of ["팔레트", "Palette"]) {
    const rib = page.getByRole("button", { name, exact: true });
    if (await rib.count()) { await rib.first().click().catch(() => {}); break; }
  }
  await page.waitForTimeout(400);
  if (await palette.count()) { log("팔레트 아직 열림 — 무시하고 진행"); }

  log("캔버스에 flowsheet 주입…");
  await page.evaluate((s) => window.flonex.getState().loadSpec(s), spec);
  await page.waitForSelector(".react-flow__node", { timeout: 10000 });

  log("계산(solve)…");
  const result = await page.evaluate(async () => {
    try { await window.flonex.getState().solve(); } catch (e) { return { error: String(e) }; }
    const st = window.flonex.getState();
    return { status: st.status, report: st.report || null, error: null };
  });
  if (result.error) log("solve 경고:", result.error);
  log("상태:", result.status);

  await page.waitForTimeout(1800); // fitView·결과 테이블 렌더 안정화

  // 공정도(캔버스)만 크게 잘라 찍는다. 캔버스 요소가 없으면 전체 화면으로 폴백.
  const canvas = page.locator(".react-flow").first();
  const buffer = (await canvas.count())
    ? await canvas.screenshot()
    : await page.screenshot({ fullPage: false });
  writeFileSync(outPath, buffer);
  log("스크린샷 저장:", outPath);

  // 캡션: 제목 + 수렴상태 + 핵심 결과 몇 줄
  const lines = [`🧪 ${title}`];
  if (result.status) lines.push(result.status);
  const units = result.report?.units || [];
  for (const u of units.slice(0, 4)) {
    const r = u.results || {};
    const pick = ["power_kW", "duty_kW", "T_out_C", "vapor_frac"].find((k) => r[k] != null);
    if (pick) lines.push(`• ${u.name}: ${pick}=${typeof r[pick] === "number" ? r[pick].toFixed(2) : r[pick]}`);
  }
  const caption = lines.join("\n");

  if (noSend) {
    log("--no-send: 전송 생략");
  } else {
    const chatIds = (config.pushChatIds?.length ? config.pushChatIds : config.telegramAllowedChatIds) || [];
    if (!chatIds.length) { log("보낼 chat id 없음 — 저장만 함"); }
    for (const chatId of chatIds) {
      await sendPhoto(chatId, { buffer, filename: "flosis.png", caption });
      log("텔레그램 전송 →", chatId);
    }
  }

  if (keepOpen) { log("--keep-open: 브라우저 유지(Ctrl+C로 종료)"); await sleep(600000); }
} catch (e) {
  console.error("[flosis-capture] 실패:", e.message);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close().catch(() => {});
  // 이 스크립트가 띄운 서버만 정리
  for (const c of spawned) { try { process.kill(-c.pid, "SIGTERM"); } catch { try { c.kill("SIGTERM"); } catch {} } }
}
