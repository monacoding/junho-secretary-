// 업로드된 영상의 공개상태 전환. 사용: node scripts/youtube-set-privacy.js <videoId> <public|unlisted|private>
import { ROOT } from "../src/config.js";
import { google } from "googleapis";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const [videoId, privacy = "public"] = process.argv.slice(2);
if (!videoId) { console.error("videoId 를 줘"); process.exit(1); }

const t = JSON.parse(readFileSync(join(ROOT, "data", "youtube-oauth.json"), "utf8"));
const o = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, "http://localhost:53682");
o.setCredentials(t);
const yt = google.youtube({ version: "v3", auth: o });
const r = await yt.videos.update({
  part: ["status"],
  requestBody: { id: videoId, status: { privacyStatus: privacy } },
});
console.log(`${videoId} → ${r.data.status.privacyStatus}`);
