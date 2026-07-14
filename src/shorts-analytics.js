// 살까말까 — 광고 숏츠 자가학습 루프.
// 발행 큐에 등록된 영상을 "발행 24시간 후" 1회 분석: YouTube 성과 수집 →
// claude 가 크리에이티브 교훈 추출 → lessons.md 누적(다음 영상 프롬프트 주입용) → 텔레그램 보고.
// crontab 대신 launchd(com.junho.shorts-analytics)로 매일 고정 실행.
//
// 사전: data/youtube-oauth.json (yt-analytics.readonly 스코프 포함).
// CLI:
//   node src/shorts-analytics.js queue <videoId> [훅문구] [컷수]   — 큐에 등록(발행시각은 영상에서 자동)
//   node src/shorts-analytics.js list                              — 큐 상태
//   node src/shorts-analytics.js run [--force]                     — 24h 지난 pending 분석(기본 동작)
import "./config.js";
import { google } from "googleapis";
import { readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { config, ROOT } from "./config.js";
import { runClaudeText } from "./claude-agent.js";
import { sendLong } from "./telegram.js";

const OAUTH = join(ROOT, "data", "youtube-oauth.json");
const OUTDIR = join(ROOT, "secretary", "shorts-ads");
const QUEUE = join(OUTDIR, "queue.json");
const SNAP = join(OUTDIR, "analytics.jsonl");
const LESSONS = join(OUTDIR, "lessons.md");

function kstDate(d = new Date()) {
  return new Date(d.getTime() + 9 * 3600e3).toISOString().slice(0, 10);
}
function num(x) { return Number(x || 0); }

function loadQueue() {
  if (!existsSync(QUEUE)) return [];
  try { return JSON.parse(readFileSync(QUEUE, "utf8")); } catch { return []; }
}
function saveQueue(q) {
  mkdirSync(OUTDIR, { recursive: true });
  writeFileSync(QUEUE, JSON.stringify(q, null, 2));
}

function ytClients() {
  if (!existsSync(OAUTH)) throw new Error("인증 먼저: node scripts/youtube-auth.js");
  const t = JSON.parse(readFileSync(OAUTH, "utf8"));
  const o = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, "http://localhost:53682");
  o.setCredentials(t);
  return { yt: google.youtube({ version: "v3", auth: o }), ya: google.youtubeAnalytics({ version: "v2", auth: o }) };
}

// 큐에 영상 등록. 발행 시각은 유튜브에서 실제 publishedAt 을 읽어 채운다.
async function queueAdd(videoId, hook, cuts) {
  const { yt } = ytClients();
  const v = (await yt.videos.list({ part: "snippet", id: videoId })).data.items[0];
  if (!v) throw new Error(`영상 못 찾음(내 채널 아님?): ${videoId}`);
  const q = loadQueue();
  if (q.find(x => x.videoId === videoId)) { console.log(`이미 큐에 있음: ${videoId}`); return; }
  q.push({
    videoId,
    title: v.snippet.title,
    publishedAt: v.snippet.publishedAt,
    hook: hook || "",
    cuts: cuts ? Number(cuts) : null,
    analyzedAt: null,
  });
  saveQueue(q);
  console.log(`큐 등록: "${v.snippet.title}" (발행 ${v.snippet.publishedAt})`);
}

// 개별 영상의 24h 성과 + 시청유지 곡선 수집.
async function collectVideo(item, ya, yt) {
  const id = item.videoId;
  const start = kstDate(new Date(Date.parse(item.publishedAt)));
  const end = kstDate();

  // 공개 통계
  const v = (await yt.videos.list({ part: "statistics,contentDetails", id })).data.items[0];
  const stat = v?.statistics || {};
  const out = {
    views: num(stat.viewCount), likes: num(stat.likeCount), comments: num(stat.commentCount),
    duration: v?.contentDetails?.duration || "",
  };

  // Analytics — 영상 수명 요약
  try {
    const r = await ya.reports.query({
      ids: "channel==MINE", startDate: start, endDate: end, dimensions: "video",
      metrics: "views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained",
      filters: `video==${id}`,
    });
    const row = (r.data.rows || [])[0];
    if (row) Object.assign(out, {
      aViews: row[1], watchMin: row[2], avgDur: row[3], avgPct: row[4], subsGained: row[5],
    });
  } catch (e) { console.error(`[shorts] ${id} 요약 실패:`, e.message); }

  // Analytics — 시청유지 곡선(이탈 지점 파악: 훅 성능의 핵심 신호)
  try {
    const r = await ya.reports.query({
      ids: "channel==MINE", startDate: start, endDate: end,
      dimensions: "elapsedVideoTimeRatio", metrics: "audienceWatchRatio,relativeRetentionPerformance",
      filters: `video==${id}`, sort: "elapsedVideoTimeRatio",
    });
    out.retentionCurve = (r.data.rows || []).map(row => ({ t: row[0], watch: row[1] }));
  } catch (e) { out.retentionCurve = []; }

  return out;
}

// ISO8601 PT#S → 초. (숏츠라 분 단위까지만 처리)
function durSec(iso) {
  const m = /PT(?:(\d+)M)?(?:(\d+)S)?/.exec(iso || "");
  return m ? (Number(m[1] || 0) * 60 + Number(m[2] || 0)) : 0;
}

// 시청유지 곡선에서 훅 이탈률 요약(0~10% 구간 잔존).
function hookRetention(curve) {
  if (!curve?.length) return null;
  const early = curve.filter(p => p.t <= 0.1);
  if (!early.length) return null;
  const last = early[early.length - 1];
  return last.watch; // 영상 10% 지점에 남아있는 시청자 비율
}

async function analyzeOne(item, ya, yt) {
  const perf = await collectVideo(item, ya, yt);
  const secs = durSec(perf.duration);
  const hookRet = hookRetention(perf.retentionCurve);

  const prompt = `너는 쿠팡 제휴 광고 숏츠(YouTube Shorts, 한국어, 채널 '살까말까')의 크리에이티브 전략가야.
아래는 발행 약 24시간이 지난 광고 숏츠 한 편의 실제 성과야. 데이터에 근거해 "무엇이 통했고 무엇이 안 통했는지"와, 다음 영상에 바로 적용할 교훈을 한국어로 뽑아.

[영상] "${item.title}"
[길이] ${secs}초 · 컷 ${item.cuts ?? "?"}개
[훅 문구] ${item.hook || "(미기록)"}
[성과 24h] 조회 ${perf.views} · 좋아요 ${perf.likes} · 댓글 ${perf.comments} · 구독전환 ${perf.subsGained ?? "-"}
[시청] 평균지속률 ${perf.avgPct != null ? perf.avgPct.toFixed(1) + "%" : "-"} · 평균시청 ${perf.avgDur != null ? Math.round(perf.avgDur) + "s" : "-"}
[훅 잔존] 영상 10% 지점 시청자 잔존 ${hookRet != null ? (hookRet * 100).toFixed(0) + "%" : "데이터부족"}

지침:
- 숏츠는 첫 1~2초 훅이 전부다. 훅 잔존율이 낮으면(70% 미만) 도입부 문제로 진단.
- 평균 시청지속률이 낮으면 중반 늘어짐/중복 컷 의심. 높으면 그 구성·훅 패턴을 승자로.
- CTR/노출수는 API 미제공이니 언급 금지. 조회·잔존·시청지속률만 근거로.
- 추측은 추측이라고 표시. 데이터 부족하면 부족하다고 솔직히.
- 볼드(**) 쓰지 말고 깔끔한 텍스트. 3~6줄로 짧게.

형식:
진단: (2줄)
통한 것: (있으면)
안 통한 것: (구체적으로)
다음 영상 교훈: (한 문장, 명령형)`;

  const r = await runClaudeText(prompt, { timeoutMs: 4 * 60 * 1000 });
  const brief = r.ok && r.out ? r.out : `(AI 분석 실패: ${r.error || "빈 응답"})`;

  return { perf, secs, hookRet, brief };
}

// lessons.md 에 교훈 한 줄 누적(다음 영상 생성 시 프롬프트에 주입할 재학습 산출물).
function appendLesson(item, result) {
  mkdirSync(OUTDIR, { recursive: true });
  if (!existsSync(LESSONS)) {
    writeFileSync(LESSONS, `# 광고 숏츠 누적 교훈\n\n발행→24h 성과 분석에서 자동 축적. 다음 영상 만들 때 이 파일을 프롬프트에 주입한다.\n\n`);
  }
  const p = result.perf;
  const entry = `## ${kstDate()} — "${item.title}"\n` +
    `- 성과: 조회 ${p.views} · 지속률 ${p.avgPct != null ? p.avgPct.toFixed(1) + "%" : "-"} · 훅잔존 ${result.hookRet != null ? (result.hookRet * 100).toFixed(0) + "%" : "-"}\n` +
    `- 훅: ${item.hook || "(미기록)"}\n` +
    `${result.brief.split("\n").map(l => "  " + l).join("\n")}\n\n`;
  appendFileSync(LESSONS, entry);
}

async function runAnalysis(force) {
  if (!config.telegramBotToken) throw new Error("TELEGRAM_BOT_TOKEN 미설정.");
  const targets = config.telegramAllowedChatIds;
  if (!targets.length) throw new Error("TELEGRAM_ALLOWED_CHAT_IDS 비어 있음.");

  const q = loadQueue();
  const now = Date.now();
  // 발행 24h 지났고 아직 분석 안 한 영상(--force면 24h 무시).
  const due = q.filter(x => !x.analyzedAt && (force || now - Date.parse(x.publishedAt) >= 24 * 3600e3));
  if (!due.length) {
    const pending = q.filter(x => !x.analyzedAt).length;
    console.log(`[shorts] 분석 대상 없음 (미분석 ${pending}개, 아직 24h 미경과).`);
    return;
  }

  const { yt, ya } = ytClients();
  for (const item of due) {
    console.log(`[shorts] 분석: "${item.title}"`);
    const result = await analyzeOne(item, ya, yt);
    appendLesson(item, result);
    appendFileSync(SNAP, JSON.stringify({ date: kstDate(), videoId: item.videoId, title: item.title, ...result.perf }) + "\n");
    item.analyzedAt = new Date().toISOString();

    const p = result.perf;
    const head = `📈 광고 숏츠 24h 분석 — "${item.title}"\n` +
      `조회 ${p.views} · 좋아요 ${p.likes} · 댓글 ${p.comments} · 구독+${p.subsGained ?? 0}\n` +
      `평균 시청지속률 ${p.avgPct != null ? p.avgPct.toFixed(1) + "%" : "-"} · 훅 잔존(10%) ${result.hookRet != null ? (result.hookRet * 100).toFixed(0) + "%" : "데이터부족"}`;
    const msg = `${head}\n\n${result.brief}\n\n(교훈은 lessons.md에 누적 — 다음 영상에 반영할게)`;
    for (const id of targets) await sendLong(id, msg);
  }
  saveQueue(q);
  console.log(`[shorts] 완료 — ${due.length}편 분석·보고·교훈 누적.`);
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  if (cmd === "queue") {
    if (!rest[0]) throw new Error("사용법: queue <videoId> [훅문구] [컷수]");
    await queueAdd(rest[0], rest[1], rest[2]);
  } else if (cmd === "list") {
    const q = loadQueue();
    if (!q.length) return console.log("(큐 비어 있음)");
    for (const x of q) console.log(`${x.analyzedAt ? "✓" : "…"} ${x.videoId} "${x.title}" 발행 ${x.publishedAt.slice(0, 16)}${x.analyzedAt ? " · 분석완료" : ""}`);
  } else {
    await runAnalysis(cmd === "run" && rest.includes("--force"));
  }
}

main().catch(e => { console.error("[shorts-analytics] 실패:", e.message); process.exit(1); });
