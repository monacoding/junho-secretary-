// WordPress.com OAuth 코드 플로우 1회 인증 헬퍼 — 만료 안 되는 토큰으로 교체.
// 지금까지 쓰던 토큰은 브라우저 주소창에서 복사한 implicit 방식이라 18시간(expires_in=64800)마다 죽는다.
// 코드 플로우로 받은 토큰은 장기 유효 → 발행이 더는 안 끊긴다.
//
// 사전(딱 한 번): https://developer.wordpress.com/apps/ 에서 앱 생성
//   - Redirect URL: http://localhost:53683
//   - Type: Web
//   → .env 에 WPCOM_CLIENT_ID=... / WPCOM_CLIENT_SECRET=... 추가
// 실행: node scripts/wpcom-auth.js  → 브라우저 열림 → 로그인/승인 → 토큰 자동 저장(.env WPCOM_TOKEN 갱신)
import "../src/config.js";
import http from "node:http";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { exec } from "node:child_process";
import { ROOT } from "../src/config.js";

const CID = process.env.WPCOM_CLIENT_ID;
const CSEC = process.env.WPCOM_CLIENT_SECRET;
const PORT = 53683;
const REDIRECT = `http://localhost:${PORT}`;
if (!CID || !CSEC) {
  console.error("먼저 https://developer.wordpress.com/apps/ 에서 앱을 만들고 .env 에 WPCOM_CLIENT_ID / WPCOM_CLIENT_SECRET 를 넣어줘.");
  console.error(`앱의 Redirect URL 은 정확히 ${REDIRECT} 로.`);
  process.exit(1);
}

const authUrl = `https://public-api.wordpress.com/oauth2/authorize?client_id=${CID}&redirect_uri=${encodeURIComponent(REDIRECT)}&response_type=code&scope=global`;

const server = http.createServer(async (req, res) => {
  const code = new URL(req.url, REDIRECT).searchParams.get("code");
  if (!code) { res.end("코드 없음"); return; }
  try {
    const r = await fetch("https://public-api.wordpress.com/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: CID, client_secret: CSEC,
        code, grant_type: "authorization_code", redirect_uri: REDIRECT,
      }),
    });
    const data = await r.json();
    if (!data.access_token) throw new Error(JSON.stringify(data));
    // .env 의 WPCOM_TOKEN 줄 교체(없으면 추가)
    const envPath = join(ROOT, ".env");
    let env = readFileSync(envPath, "utf8");
    env = /^WPCOM_TOKEN=/m.test(env)
      ? env.replace(/^WPCOM_TOKEN=.*$/m, `WPCOM_TOKEN=${data.access_token}`)
      : env.trimEnd() + `\nWPCOM_TOKEN=${data.access_token}\n`;
    writeFileSync(envPath, env);
    res.end("인증 완료! 이 창 닫고 터미널로 돌아가면 돼.");
    console.log(`\n✅ 장기 토큰 저장됨 → .env WPCOM_TOKEN 갱신 (blog_id: ${data.blog_id || "?"})`);
  } catch (e) {
    res.end("에러: " + e.message);
    console.error(e);
  }
  server.close();
});
server.listen(PORT, () => {
  console.log("브라우저에서 WordPress.com 승인해줘:\n" + authUrl);
  exec(`open "${authUrl}"`);
});
