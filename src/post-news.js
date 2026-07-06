// 뉴스형 게시: 메인 글(+커뮤니티 토픽 태그) + 첫 댓글에 기사 원문 링크.
//   node src/post-news.js "메인글" "댓글글" "기사URL" "토픽태그"
// - 메인 글: 텍스트 + topic_tag (해당 연예인 커뮤니티/토픽 피드로 노출)
// - 첫 댓글: 기사 원문 링크(link_attachment) + 짧은 안내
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
  const [mainText, replyText, articleUrl, topicTag] = process.argv.slice(2);
  if (!mainText || !replyText || !articleUrl) {
    console.error('사용법: node src/post-news.js "메인글" "댓글글" "기사URL" [토픽태그]');
    process.exitCode = 1; return;
  }
  if (!hasThreadsCreds()) { console.error("Threads 자격증명 없음 (.env)"); process.exitCode = 1; return; }

  // 메인 글: 텍스트 + 커뮤니티 토픽 태그(있을 때만).
  const mainParams = { media_type: "TEXT", text: mainText.slice(0, 500) };
  if (topicTag) mainParams.topic_tag = topicTag;
  const postId = await publish(mainParams);
  const link1 = await permalink(postId);
  console.log(`✅ 메인 게시 완료: ${link1 || postId}`);

  await sleep(1500);
  // 첫 댓글: 기사 원문 링크를 link_attachment 로.
  const replyId = await publish({
    media_type: "TEXT",
    text: replyText.slice(0, 500),
    link_attachment: articleUrl,
    reply_to_id: postId,
  });
  console.log(`✅ 첫 댓글(기사 원문) 게시 완료: ${replyId}`);

  appendToFeed({
    title: mainText.slice(0, 40),
    summary: mainText,
    source: "assistant-news",
    appUrl: articleUrl,
    posted: true,
    threadsPostId: postId,
    threadsPermalink: link1,
    createdAt: new Date().toISOString(),
  });
}

main().catch((e) => { console.error("게시 실패:", e.message); process.exitCode = 1; });
