// 메인 글 + 첫 댓글(일반 텍스트 답글)을 게시하는 일회성 스크립트.
//   node src/post-with-reply.js "메인글" "첫댓글" [메인링크]
import { config, hasThreadsCreds } from "./config.js";
import { appendToFeed } from "./store.js";
import { sleep } from "./util.js";

const BASE = "https://graph.threads.net/v1.0";

async function call(path, params) {
  const body = new URLSearchParams({ ...params, access_token: config.threadsAccessToken });
  const res = await fetch(new URL(`${BASE}/${path}`), { method: "POST", body });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Threads API 오류 (${res.status}): ${json?.error?.message || res.statusText}`);
  return json;
}

async function publish(params) {
  const { id: creationId } = await call(`${config.threadsUserId}/threads`, params);
  if (!creationId) throw new Error("컨테이너 생성 실패");
  let lastErr;
  for (let i = 0; i < 4; i++) {
    try {
      const { id } = await call(`${config.threadsUserId}/threads_publish`, { creation_id: creationId });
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
    url.searchParams.set("access_token", config.threadsAccessToken);
    const json = await (await fetch(url)).json();
    return json?.permalink || null;
  } catch { return null; }
}

async function main() {
  const [mainText, replyText, link] = process.argv.slice(2);
  if (!mainText || !replyText) {
    console.error('사용법: node src/post-with-reply.js "메인글" "첫댓글" [메인링크]');
    process.exitCode = 1; return;
  }
  if (!hasThreadsCreds()) { console.error("Threads 자격증명 없음 (.env)"); process.exitCode = 1; return; }

  const mainParams = { media_type: "TEXT", text: mainText.slice(0, 500) };
  if (link) mainParams.link_attachment = link;
  const postId = await publish(mainParams);
  const link1 = await permalink(postId);
  console.log(`✅ 메인 게시 완료: ${link1 || postId}`);

  await sleep(1500);
  const replyId = await publish({ media_type: "TEXT", text: replyText.slice(0, 500), reply_to_id: postId });
  console.log(`✅ 첫 댓글 게시 완료: ${replyId}`);

  appendToFeed({
    title: mainText.slice(0, 40),
    summary: mainText,
    source: "assistant",
    appUrl: link || null,
    posted: true,
    threadsPostId: postId,
    threadsPermalink: link1,
    createdAt: new Date().toISOString(),
  });
}

main().catch((e) => { console.error("게시 실패:", e.message); process.exitCode = 1; });
