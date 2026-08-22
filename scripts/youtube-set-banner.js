// 채널 배너(대문) 자동 적용. 사용: node scripts/youtube-set-banner.js <banner.jpg>
import { ROOT } from "../src/config.js";
import { google } from "googleapis";
import { readFileSync, createReadStream } from "node:fs";
import { join } from "node:path";

const bannerPath = process.argv[2];
if (!bannerPath) { console.error("배너 이미지 경로를 줘"); process.exit(1); }

const t = JSON.parse(readFileSync(join(ROOT, "data", "youtube-oauth.json"), "utf8"));
const o = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, "http://localhost:53682");
o.setCredentials(t);
const yt = google.youtube({ version: "v3", auth: o });

// 1) 배너 이미지 업로드 → external url
const ins = await yt.channelBanners.insert({ media: { body: createReadStream(bannerPath) } });
const bannerUrl = ins.data.url;
console.log("배너 업로드됨:", bannerUrl);

// 2) 내 채널 조회
const me = await yt.channels.list({ part: ["brandingSettings", "snippet"], mine: true });
const ch = me.data.items[0];
console.log("채널:", ch.snippet.title, `(${ch.id})`);

// 3) brandingSettings 에 배너 반영
const bs = ch.brandingSettings || {};
bs.image = { ...(bs.image || {}), bannerExternalUrl: bannerUrl };
await yt.channels.update({ part: ["brandingSettings"], requestBody: { id: ch.id, brandingSettings: bs } });
console.log("✅ 배너 적용 완료 — 반영까지 몇 분 걸릴 수 있어");
