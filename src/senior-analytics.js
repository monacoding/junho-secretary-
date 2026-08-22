// Thrive After 60 — 유튜브 채널 일일 분석·개선 엔진.
// 매일 밤 9시(launchd) → 채널/영상 지표 수집(Data + Analytics API) → 전일 대비 증감 →
// claude 개선 브리핑 → 텔레그램 보고. 스냅샷은 secretary/senior-channel/analytics.jsonl.
//
// 사전: data/youtube-oauth.json 에 yt-analytics.readonly 스코프 포함(재인증 완료).
// 실행: node src/senior-analytics.js
import "./config.js";
import { google } from "googleapis";
import { readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { config, ROOT } from "./config.js";
import { runClaudeText } from "./claude-agent.js";
import { sendLong } from "./telegram.js";

const OAUTH = join(ROOT, "data", "youtube-oauth.json");
const OUTDIR = join(ROOT, "secretary", "senior-channel");
const SNAP = join(OUTDIR, "analytics.jsonl");

function kstDate(d = new Date()) {
  return new Date(d.getTime() + 9 * 3600e3).toISOString().slice(0, 10);
}
function pad(s, n) { return String(s).padStart(n); }
function num(x) { return Number(x || 0); }

function ytClients() {
  if (!existsSync(OAUTH)) throw new Error("인증 먼저: node scripts/youtube-auth.js");
  const t = JSON.parse(readFileSync(OAUTH, "utf8"));
  const o = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, "http://localhost:53682");
  o.setCredentials(t);
  return { yt: google.youtube({ version: "v3", auth: o }), ya: google.youtubeAnalytics({ version: "v2", auth: o }) };
}

async function collect() {
  const { yt, ya } = ytClients();
  // 1) 채널 스냅샷
  const ch = (await yt.channels.list({ part: "snippet,statistics,contentDetails", mine: true })).data.items[0];
  const stat = ch.statistics;
  const channel = {
    title: ch.snippet.title,
    subs: num(stat.subscriberCount), views: num(stat.viewCount), videos: num(stat.videoCount),
  };
  // 2) 업로드 영상 목록(최근 50)
  const uploads = ch.contentDetails.relatedPlaylists.uploads;
  let items = [], pageToken;
  do {
    const pl = await yt.playlistItems.list({ part: "snippet,contentDetails", playlistId: uploads, maxResults: 50, pageToken });
    items.push(...pl.data.items); pageToken = pl.data.nextPageToken;
  } while (pageToken && items.length < 50);
  const ids = items.map(i => i.contentDetails.videoId);
  // 3) Data API 공개 통계
  const pubStats = {};
  for (let i = 0; i < ids.length; i += 50) {
    const vs = await yt.videos.list({ part: "snippet,statistics", id: ids.slice(i, i + 50).join(",") });
    for (const v of vs.data.items) pubStats[v.id] = {
      title: v.snippet.title, published: v.snippet.publishedAt.slice(0, 10),
      views: num(v.statistics.viewCount), likes: num(v.statistics.likeCount), comments: num(v.statistics.commentCount),
    };
  }
  // 4) Analytics API — 영상별 시청지속률 등(수명 전체)
  const analytics = {};
  try {
    const r = await ya.reports.query({
      ids: "channel==MINE", startDate: "2020-01-01", endDate: kstDate(), dimensions: "video",
      metrics: "views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained",
      filters: `video==${ids.join(",")}`, maxResults: 200,
    });
    for (const row of (r.data.rows || [])) analytics[row[0]] = {
      aViews: row[1], watchMin: row[2], avgDur: row[3], avgPct: row[4], subsGained: row[5],
    };
  } catch (e) { console.error("[analytics] 영상별 조회 실패:", e.message); }
  // 5) 채널 28일 추세
  let trend28 = null;
  try {
    const end = kstDate(), start = kstDate(new Date(Date.now() - 28 * 864e5));
    const r = await ya.reports.query({ ids: "channel==MINE", startDate: start, endDate: end,
      metrics: "views,estimatedMinutesWatched,averageViewPercentage,subscribersGained,likes" });
    const row = (r.data.rows || [[0,0,0,0,0]])[0];
    trend28 = { views: row[0], watchMin: row[1], avgPct: row[2], subsGained: row[3], likes: row[4] };
  } catch (e) { console.error("[analytics] 28일 추세 실패:", e.message); }

  // 영상 병합
  const videos = ids.map(id => ({ id, ...(pubStats[id] || {}), ...(analytics[id] || {}) }))
    .filter(v => v.title);
  return { channel, videos, trend28 };
}

function loadPrevSnap() {
  if (!existsSync(SNAP)) return null;
  const lines = readFileSync(SNAP, "utf8").trim().split("\n").filter(Boolean);
  if (!lines.length) return null;
  try { return JSON.parse(lines[lines.length - 1]); } catch { return null; }
}
function saveSnap(snap) {
  mkdirSync(OUTDIR, { recursive: true });
  appendFileSync(SNAP, JSON.stringify(snap) + "\n");
}

function fmtDelta(cur, prev) {
  if (prev == null) return "";
  const d = cur - prev;
  return d === 0 ? " (±0)" : d > 0 ? ` (+${d})` : ` (${d})`;
}

async function main() {
  if (!config.telegramBotToken) throw new Error("TELEGRAM_BOT_TOKEN 미설정.");
  const targets = config.telegramAllowedChatIds;
  if (!targets.length) throw new Error("TELEGRAM_ALLOWED_CHAT_IDS 비어 있음.");

  const today = kstDate();
  const { channel, videos, trend28 } = await collect();
  const prev = loadPrevSnap();

  // 스냅샷 저장
  saveSnap({ date: today, subs: channel.subs, views: channel.views, videos: channel.videos });

  // 시청지속률·조회 기준 정렬
  const withPct = videos.filter(v => v.avgPct != null);
  const byPct = [...withPct].sort((a, b) => b.avgPct - a.avgPct);
  const byViews = [...videos].sort((a, b) => (b.views || 0) - (a.views || 0));

  // claude 개선 브리핑용 데이터 요약
  const vlines = byViews.slice(0, 12).map(v =>
    `- "${v.title}" | 조회 ${v.views||0} · 좋아요 ${v.likes||0} · 댓글 ${v.comments||0} · 평균시청 ${v.avgPct!=null?v.avgPct.toFixed(1)+"%":"-"} (${v.avgDur!=null?Math.round(v.avgDur)+"s":"-"}) · 발행 ${v.published||"-"}`
  ).join("\n");
  const prompt = `너는 시니어 헬스 유튜브 채널(영어권, 60대 대상 'Thrive After 60')의 성장 전략가야.
아래는 오늘 자동 수집한 채널 지표야. 데이터에 근거해 냉정하고 실행가능한 개선 브리핑을 한국어로 써.

[채널] 구독 ${channel.subs} · 총조회 ${channel.views} · 영상 ${channel.videos}개
[최근 28일] 조회 ${trend28?.views??"-"} · 시청분 ${trend28?.watchMin??"-"} · 평균시청지속률 ${trend28?.avgPct!=null?trend28.avgPct.toFixed(1)+"%":"-"} · 구독증가 ${trend28?.subsGained??"-"}
[영상별] (조회순)
${vlines}

지침:
- 노출수·썸네일 CTR은 유튜브 API가 제공 안 해서 데이터에 없음. CTR 언급하지 말고, '평균 시청지속률(retention)'을 후킹·구성 품질의 핵심 신호로 써.
- 평균 시청지속률이 낮은(30% 미만) 영상은 도입부 훅/구성 문제로 진단. 높은 영상의 주제·제목 패턴은 밀어야 할 승자로.
- 구독 전환이 안 되는 원인과, 다음에 만들 주제/제목 3개 구체 제안.
- 아래 형식으로. 볼드(**) 쓰지 말고 깔끔한 텍스트로. 이모지는 섹션머리에만 최소.

📊 오늘의 진단 (2~3줄)
🏆 잘 되는 것 (승자 패턴)
⚠️ 고칠 것 (구체적으로)
🎯 다음 액션 (제목 3개 + 이유)`;

  let brief = "";
  try {
    brief = runClaudeText(prompt, { timeoutMs: 4 * 60 * 1000 });
  } catch (e) {
    console.error("[analytics] claude 실패:", e.message);
    brief = "(AI 브리핑 생성 실패 — 아래 숫자만 확인해줘)";
  }

  // 헤더(숫자 요약)
  const head = [
    `📺 Thrive After 60 — 채널 분석 (${today})`,
    `구독 ${channel.subs}${fmtDelta(channel.subs, prev?.subs)} · 총조회 ${channel.views}${fmtDelta(channel.views, prev?.views)} · 영상 ${channel.videos}개`,
    trend28 ? `최근28일: 조회 ${trend28.views} · 평균시청지속률 ${trend28.avgPct!=null?trend28.avgPct.toFixed(1)+"%":"-"} · 구독+${trend28.subsGained}` : "",
    prev ? `(전일 대비 증감 표시)` : `(첫 스냅샷 — 내일부터 증감 표시)`,
  ].filter(Boolean).join("\n");

  const topRet = byPct.slice(0, 3).map(v => `  · ${v.avgPct.toFixed(0)}% "${v.title.slice(0,42)}"`).join("\n");
  const retBlock = topRet ? `\n\n시청지속률 상위:\n${topRet}` : "";

  const msg = `${head}${retBlock}\n\n${brief}`;
  for (const id of targets) await sendLong(id, msg);
  console.log(`[analytics] 전송 완료 → ${targets.length}명 · 영상 ${videos.length}개 · 스냅샷 저장`);
}

main().catch(e => { console.error("[senior-analytics] 실패:", e.message); process.exit(1); });
