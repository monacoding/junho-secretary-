// 유튜브 업로드 OAuth 1회 인증 헬퍼.
// 형이 딱 한 번 실행 → 브라우저에서 구글 동의 → refresh token 저장.
// 그 뒤론 src/youtube-upload.js 가 이 토큰으로 완전 자동 업로드.
//
// 사전: Google Cloud Console 에서 (1) YouTube Data API v3 활성화
//       (2) OAuth 클라이언트(데스크톱 앱) 만들어 client id/secret 를 .env 에:
//         GOOGLE_CLIENT_ID=...
//         GOOGLE_CLIENT_SECRET=...
// 실행: node scripts/youtube-auth.js
import { ROOT } from "../src/config.js";
import { google } from "googleapis";
import http from "node:http";
import { writeFileSync, mkdirSync } from "node:fs";
import { exec } from "node:child_process";
import { join } from "node:path";

const CID = process.env.GOOGLE_CLIENT_ID;
const CSEC = process.env.GOOGLE_CLIENT_SECRET;
const PORT = 53682;
const REDIRECT = `http://localhost:${PORT}`;
if (!CID || !CSEC) {
  console.error("먼저 .env 에 GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET 를 넣어줘.");
  process.exit(1);
}

const oauth2 = new google.auth.OAuth2(CID, CSEC, REDIRECT);
const url = oauth2.generateAuthUrl({
  access_type: "offline",
  prompt: "consent",
  scope: ["https://www.googleapis.com/auth/youtube.upload",
          "https://www.googleapis.com/auth/youtube"],
});

const server = http.createServer(async (req, res) => {
  const code = new URL(req.url, REDIRECT).searchParams.get("code");
  if (!code) { res.end("코드 없음"); return; }
  try {
    const { tokens } = await oauth2.getToken(code);
    mkdirSync(join(ROOT, "data"), { recursive: true });
    writeFileSync(join(ROOT, "data", "youtube-oauth.json"), JSON.stringify(tokens, null, 2));
    res.end("인증 완료! 이 창 닫고 터미널로 돌아가면 돼.");
    console.log("\n✅ refresh token 저장됨 → data/youtube-oauth.json");
    console.log("이제 자동 업로드 준비 끝. 창 닫아도 돼.");
  } catch (e) {
    res.end("에러: " + e.message);
    console.error(e);
  }
  server.close();
});
server.listen(PORT, () => {
  console.log("브라우저에서 이 주소 열어 구글 동의해줘:\n\n" + url + "\n");
  exec(`open "${url}"`);
});
