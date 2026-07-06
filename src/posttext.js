// 텍스트 한 덩어리를 스레드(Threads)에 단일 게시.
//   node src/posttext.js "올릴 텍스트"
//   node src/posttext.js @경로/파일.txt   (@ 접두사면 파일에서 본문을 읽음)
import { readFileSync } from "node:fs";
import "./config.js"; // .env 를 process.env 로 로드
import { sleep } from "./util.js";

const TOKEN = process.env.THREADS_ACCESS_TOKEN || "";
const USER_ID = process.env.THREADS_USER_ID || "";
const hasThreadsCreds = () => Boolean(TOKEN && USER_ID);

const BASE = "https://graph.threads.net/v1.0";

async function call(path, params) {
  const body = new URLSearchParams({ ...params, access_token: TOKEN });
  const res = await fetch(new URL(`${BASE}/${path}`), { method: "POST", body });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Threads API 오류 (${res.status}): ${json?.error?.message || res.statusText}`);
  return json;
}

async function publish(params) {
  const { id: creationId } = await call(`${USER_ID}/threads`, params);
  if (!creationId) throw new Error("컨테이너 생성 실패");
  let lastErr;
  for (let i = 0; i < 4; i++) {
    try {
      const { id } = await call(`${USER_ID}/threads_publish`, { creation_id: creationId });
      if (id) return id;
    } catch (e) { lastErr = e; }
    await sleep(1500 * (i + 1));
  }
  throw lastErr || new Error("게시 실패");
}

async function permalink(id) {
  try {
    const url = new URL(`${BASE}/${id}`);
    url.searchParams.set("fields", "permalink");
    url.searchParams.set("access_token", TOKEN);
    const json = await (await fetch(url)).json();
    return json?.permalink || null;
  } catch { return null; }
}

async function main() {
  let arg = process.argv.slice(2).join(" ").trim();
  if (!arg) {
    console.error('사용법: node src/posttext.js "텍스트"  또는  node src/posttext.js @파일경로');
    process.exitCode = 1; return;
  }
  const text = (arg.startsWith("@") ? readFileSync(arg.slice(1), "utf8") : arg).trim();
  if (!text) { console.error("본문이 비어 있습니다."); process.exitCode = 1; return; }
  if (!hasThreadsCreds()) { console.error("Threads 자격증명 없음 (.env)"); process.exitCode = 1; return; }

  const postId = await publish({ media_type: "TEXT", text: text.slice(0, 500) });
  const link = await permalink(postId);
  console.log(`✅ 게시 완료: ${link || postId}`);
}

main().catch((e) => { console.error("게시 실패:", e.message); process.exitCode = 1; });
