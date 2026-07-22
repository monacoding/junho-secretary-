// 유튜브 자동 업로드 — 영상 + 썸네일 + 메타데이터.
// 사전: scripts/youtube-auth.js 로 1회 인증(data/youtube-oauth.json) 완료돼 있어야 함.
//
// 사용:
//   node src/youtube-upload.js <video.mp4> <thumb.jpg> <meta.json>
// meta.json 예:
//   { "title": "...", "description": "...", "tags": ["senior health","longevity"],
//     "categoryId": "26", "privacy": "unlisted" }
//   privacy: unlisted(기본·안전) | private | public
import { ROOT } from "./config.js";
import { google } from "googleapis";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { qcReportPath } from "./video-qc.js";

const OAUTH_PATH = join(ROOT, "data", "youtube-oauth.json");

// skipQC=true 는 QC 자체를 테스트하는 등 의도적 우회 용도로만 쓴다 — 기본은 항상 게이트 적용.
export async function uploadVideo({ videoPath, thumbPath, meta, skipQC = false }) {
  const CID = process.env.GOOGLE_CLIENT_ID;
  const CSEC = process.env.GOOGLE_CLIENT_SECRET;
  if (!CID || !CSEC) throw new Error(".env 에 GOOGLE_CLIENT_ID/SECRET 없음");
  if (!existsSync(OAUTH_PATH))
    throw new Error("인증 먼저: node scripts/youtube-auth.js");

  if (!skipQC) {
    const reportPath = qcReportPath(videoPath);
    if (!existsSync(reportPath))
      throw new Error(`QC 리포트 없음 — 업로드 거부: ${reportPath} (먼저 node src/video-qc.js "${videoPath}" 실행)`);
    const report = JSON.parse(readFileSync(reportPath, "utf8"));
    if (!report.pass)
      throw new Error(`QC 미통과 — 업로드 거부: ${report.fails.join("; ")}`);
  }

  const tokens = JSON.parse(readFileSync(OAUTH_PATH, "utf8"));
  const oauth2 = new google.auth.OAuth2(CID, CSEC, `http://localhost:53682`);
  oauth2.setCredentials(tokens);
  const yt = google.youtube({ version: "v3", auth: oauth2 });

  const privacy = meta.privacy || "unlisted";
  console.log(`업로드 시작: "${meta.title}" (${privacy})`);
  const res = await yt.videos.insert({
    part: ["snippet", "status"],
    requestBody: {
      snippet: {
        title: meta.title,
        description: meta.description || "",
        tags: meta.tags || [],
        categoryId: meta.categoryId || "26", // 26 = Howto & Style
      },
      status: { privacyStatus: privacy, selfDeclaredMadeForKids: false },
    },
    media: { body: (await import("node:fs")).createReadStream(videoPath) },
  });
  const videoId = res.data.id;
  console.log(`영상 업로드됨: https://youtu.be/${videoId}`);

  if (thumbPath && existsSync(thumbPath)) {
    await yt.thumbnails.set({
      videoId,
      media: { body: (await import("node:fs")).createReadStream(thumbPath) },
    });
    console.log("썸네일 설정 완료");
  }
  return { videoId, url: `https://youtu.be/${videoId}`, privacy };
}

// CLI
if (import.meta.url === `file://${process.argv[1]}`) {
  const [video, thumb, metaFile] = process.argv.slice(2);
  if (!video || !metaFile) {
    console.error("사용: node src/youtube-upload.js <video.mp4> <thumb.jpg> <meta.json>");
    process.exit(1);
  }
  const meta = JSON.parse(readFileSync(metaFile, "utf8"));
  uploadVideo({ videoPath: video, thumbPath: thumb, meta })
    .then((r) => console.log("DONE", JSON.stringify(r)))
    .catch((e) => { console.error("실패:", e.message); process.exit(1); });
}
