// Thrive After 60 — 무인 자동 연재 엔진.
// 주제 큐에서 하나 꺼내 → 대본(claude) → Brian 목소리 → Pexels 실사 b롤 →
// 자막·조립 → 썸네일 → 유튜브 업로드 → 텔레그램 보고 → 큐 갱신. 크레딧 0(무료 스택).
//
// 사용: node src/senior-channel.js [--privacy unlisted|public]
import "./config.js";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { runClaudeJson } from "./claude-agent.js";
import { tts } from "./tts.js";
import { uploadVideo } from "./youtube-upload.js";
import { sendDocument } from "./telegram.js";
import { config, ROOT } from "./config.js";

const SENIOR_ROOT = join(ROOT, "scripts/senior-health");
const TOPICS = `${SENIOR_ROOT}/topics.json`;
const FONT = "/System/Library/Fonts/Supplemental/Arial Bold.ttf";
const IMPACT = "/System/Library/Fonts/Supplemental/Impact.ttf";
const W = 1280, H = 720;
const PRIVACY = (process.argv.includes("--privacy") ? process.argv[process.argv.indexOf("--privacy") + 1] : process.env.SENIOR_PRIVACY) || "public";

function slug(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40); }
function ffprobeDur(f) { return parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nk=1:nw=1", f]).toString().trim()); }
function subClean(t) { return (t || "").replace(/[',:\\%.]/g, ""); }
// 내레이션을 ~6단어 청크로 나눠 세그 길이에 단어수 비례 타이밍 배분
function subChunks(text, total) {
  const words = subClean(text).split(/\s+/).filter(Boolean);
  const groups = []; for (let i = 0; i < words.length; i += 6) groups.push(words.slice(i, i + 6));
  const totalW = words.length || 1; let acc = 0; const out = [];
  for (const g of groups) { const start = (acc / totalW) * total; acc += g.length; const end = (acc / totalW) * total; out.push({ t: g.join(" "), start: start.toFixed(2), end: end.toFixed(2) }); }
  return out;
}

async function pexelsBroll(query, outPath, minDur = 0, used = new Set()) {
  const r = await fetch(`https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}&per_page=20&orientation=landscape&size=medium`, { headers: { Authorization: process.env.PEXELS_API_KEY } });
  const d = await r.json();
  // 아직 안 쓴 클립 중, 내레이션보다 긴 것 우선(반복 방지) → 그다음 긴 순
  const cands = (d.videos || []).filter((v) => v.duration >= 3 && !used.has(v.id));
  cands.sort((a, b) => {
    const al = a.duration >= minDur, bl = b.duration >= minDur;
    if (al !== bl) return al ? -1 : 1;
    return b.duration - a.duration;
  });
  for (const v of cands) {
    const files = (v.video_files || []).filter((f) => f.file_type === "video/mp4" && f.height && f.height <= 800).sort((a, b) => b.height - a.height);
    if (files[0]) { writeFileSync(outPath, Buffer.from(await (await fetch(files[0].link)).arrayBuffer())); used.add(v.id); return true; }
  }
  return false;
}

const SCRIPT_PROMPT = (topic) => `You are a scriptwriter for a faceless senior-health YouTube channel "Thrive After 60" (evidence-based, calm, trustworthy — attention-grabbing title but NEVER false claims, NOT medical advice).
Write a LONG-FORM script about: "${topic}". Target 9-11 minutes of narration (~1500-1700 words total).

Return ONLY valid JSON, no markdown, with this exact shape:
{
  "title": "YouTube title <=90 chars using a proven high-CTR formula: a number + a dramatic verb + 'After 60/70'. e.g. '7 Foods That Quietly Damage Your Kidneys After 60' or 'Seniors: Avoid These 7 Habits After 60'. Curiosity gap, but never a claim you cannot back up.",
  "description": "3-4 sentence description + newline + a chapter list + newline + clear disclaimer (general education, not medical advice, consult a doctor)",
  "tags": ["8-10 lowercase tags"],
  "thumbBg": "image-gen prompt: a worried or serious senior person WITH the main topic object, bright studio lighting, close-up face, photorealistic",
  "thumbTop": "short top banner, usually OVER 60?",
  "thumbMain": ["2-3 word line", "2-3 word line shown highlighted"],
  "thumbTease": "curiosity line <=14 chars that does NOT reveal the answer, e.g. #5 IS COMMON",
  "segments": [
    { "narration": "2-4 calm sentences", "caption": "short on-screen caption <=28 chars", "broll": "2-4 word Pexels stock-video search query, concrete real footage, seniors/food/nature/objects — AVOID faces doing complex actions" }
  ]
}
STRUCTURE (16-20 segments total, each 2-4 sentences ≈25-40s):
- Segment 1 = HOOK: a striking but HONEST warning + promise of what they'll learn + tease that the most important point comes near the end.
- Then 7 main points. Give EACH point ~2 segments: (a) name the food/habit/sign + why it matters, (b) the mechanism/evidence + what to do instead. Use a DISTINCT broll query per segment.
- Insert ONE mid-video retention-hook segment before point 5 or 6 ("You've heard the common ones — but the next one is what most people over 60 miss").
- Final segment: quick recap of the list + disclaimer (not medical advice, talk to your doctor) + warm call to subscribe.
Rules: Every health claim must be mainstream, safe, and evidence-based — NO miracle cures, NO fear-mongering falsehoods (those get channels banned). Calm, trustworthy tone. Distinct broll per segment. Captions are short labels, not full sentences.`;

async function makeEpisode() {
  const topics = JSON.parse(readFileSync(TOPICS, "utf8"));
  const topic = topics.queue.find((t) => !topics.done.includes(t));
  if (!topic) { console.log("큐 소진 — 발행할 주제 없음"); return null; }
  console.log("주제:", topic);

  // 1) 대본 (claude)
  const res = await runClaudeJson(SCRIPT_PROMPT(topic), { timeoutMs: 240000 });
  if (!res.ok) throw new Error("대본 생성 실패: " + res.error);
  const script = res.data;
  if (!script.segments?.length) throw new Error("대본에 segments 없음");

  const dir = `${SENIOR_ROOT}/episodes/${slug(topic)}`;
  mkdirSync(`${dir}/seg`, { recursive: true });

  // 2) 세그먼트별: 목소리 + b롤 + 클립
  const concat = [];
  const usedIds = new Set(); // 세그 간 같은 b롤 재사용 방지
  for (let i = 0; i < script.segments.length; i++) {
    const s = script.segments[i];
    const mp3 = `${dir}/seg/${i}.mp3`;
    await tts(s.narration, mp3);
    const adur = ffprobeDur(mp3);
    const broll = `${dir}/seg/${i}.mp4`;
    const got = await pexelsBroll(s.broll || topic, broll, adur, usedIds);
    if (!got) { console.warn(`b롤 실패 seg${i}: ${s.broll}`); continue; }
    const cap = subClean(s.caption);
    const clip = `${dir}/seg/${i}-c.mp4`;
    const bd = ffprobeDur(broll);
    // 반복 방지: 긴 b롤은 앞부분만(-shortest), 짧을 때만 슬로우로 늘림(무한 loop 금지)
    let vf = "";
    if (bd + 0.15 < adur) vf += `setpts=${(adur / bd).toFixed(4)}*PTS,`;
    vf += `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1`;
    vf += `,drawbox=x=0:y=30:w=iw:h=80:color=black@0.5:t=fill,drawtext=fontfile='${IMPACT}':text='${cap}':fontcolor=yellow:fontsize=46:x=40:y=48:borderw=3:bordercolor=black`;
    for (const c of subChunks(s.narration, adur)) {
      vf += `,drawtext=fontfile='${FONT}':text='${c.t}':fontcolor=white:fontsize=46:x=(w-text_w)/2:y=h-105:borderw=2:bordercolor=black:box=1:boxcolor=black@0.6:boxborderw=16:enable='between(t,${c.start},${c.end})'`;
    }
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", broll, "-i", mp3, "-vf", vf, "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", "30", "-c:a", "aac", "-b:a", "160k", "-shortest", clip]);
    concat.push(`file 'seg/${i}-c.mp4'`);
  }
  if (!concat.length) throw new Error("클립이 하나도 안 만들어짐");
  writeFileSync(`${dir}/concat.txt`, concat.join("\n") + "\n");
  const video = `${dir}/video.mp4`;
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", `${dir}/concat.txt`, "-c", "copy", video]);

  // 3) 썸네일 — thumbnail-design 스킬 템플릿 (얼굴 배경 + OVER60 배너 + 대형 2줄 + 큐리오시티 갭)
  const thumb = `${dir}/thumb.jpg`;
  const bg = `${dir}/thumb-bg.jpg`;
  const clean = (s) => (s || "").replace(/[':\\]/g, "").toUpperCase();
  const bgPrompt = script.thumbBg || `worried concerned senior person, bright studio light, close up face, ${topic}`;
  writeFileSync(bg, Buffer.from(await (await fetch(`https://image.pollinations.ai/prompt/${encodeURIComponent(bgPrompt)}?width=1280&height=720&nologo=true&seed=77`)).arrayBuffer()));
  const top = clean(script.thumbTop || "OVER 60?");
  const m1 = clean(script.thumbMain?.[0] || "");
  const m2 = clean(script.thumbMain?.[1] || "");
  const tease = clean(script.thumbTease || "");
  const tvf = `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},drawbox=x=0:y=0:w=iw:h=ih:color=black@0.18:t=fill,drawbox=x=0:y=0:w=700:h=ih:color=black@0.42:t=fill,drawbox=x=40:y=45:w=340:h=95:color=red@0.92:t=fill,drawtext=fontfile='${IMPACT}':text='${top}':fontcolor=yellow:fontsize=74:x=62:y=52,drawtext=fontfile='${IMPACT}':text='${m1}':fontcolor=white:fontsize=128:x=50:y=210:borderw=9:bordercolor=black,drawtext=fontfile='${IMPACT}':text='${m2}':fontcolor=yellow:fontsize=128:x=50:y=350:borderw=9:bordercolor=black,drawtext=fontfile='${IMPACT}':text='${tease}':fontcolor=white:fontsize=50:x=52:y=535:borderw=6:bordercolor=black`;
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", bg, "-vf", tvf, thumb]);

  // 4) 업로드
  const meta = { title: script.title, description: script.description, tags: script.tags || [], categoryId: "26", privacy: PRIVACY };
  writeFileSync(`${dir}/meta.json`, JSON.stringify(meta, null, 2));
  const up = await uploadVideo({ videoPath: video, thumbPath: thumb, meta });

  // 5) 큐 갱신
  topics.done.push(topic);
  writeFileSync(TOPICS, JSON.stringify(topics, null, 2));

  // 6) 텔레그램 보고
  const dur = ffprobeDur(video).toFixed(0);
  const msg = `🎬 새 영상 자동 발행 (${PRIVACY})\n제목: ${script.title}\n길이: ${dur}초 · 남은 주제: ${topics.queue.length - topics.done.length}개\n${up.url}`;
  for (const chatId of config.telegramAllowedChatIds) {
    await sendDocument(chatId, { buffer: readFileSync(thumb), filename: "thumb.jpg", caption: msg, mimeType: "image/jpeg" });
  }
  console.log("완료:", up.url);
  return up;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  makeEpisode().catch(async (e) => {
    console.error("에피소드 실패:", e.message);
    try { const { sendMessage } = await import("./telegram.js"); for (const c of config.telegramAllowedChatIds) await sendMessage(c, `⚠️ 자동 발행 실패: ${e.message}`); } catch {}
    process.exit(1);
  });
}
