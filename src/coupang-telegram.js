// 쿠팡 텔레그램 봇 — 쿠팡 제휴 링크를 보내면 자동으로 소개글을 써서 detail.press 에 발행.
// 흐름: 텔레그램 메시지에서 쿠팡 링크 추출 → claude(구독)가 글 작성 → 제휴링크+수수료
//      고지 부착 → WordPress 발행 → 발행 링크를 텔레그램으로 회신.
//
// 전제: 'claude' CLI 설치+구독 로그인, .env 에 TELEGRAM_BOT_TOKEN + WordPress 인증.
// 실행:  npm run coupang:tg
import { config } from "./config.js";
import { getMe, getUpdates, sendMessage, getFile, downloadFile } from "./telegram.js";
import { hasClient } from "./wpapi.js";
import { postFromUrl, extractCoupangUrl } from "./coupang-post.js";

const HELP = [
  "🛒 쿠팡 자동 포스팅 봇입니다.",
  "",
  "쿠팡 제휴 링크와 함께 '상품명'을 보내면, 소개 글을 써서",
  "detail.press 에 자동으로 올리고 링크를 알려드려요.",
  "",
  "📌 쿠팡이 상품 페이지를 봇 차단해서, 링크만으로는 상품을 못 읽어요.",
  "   → 반드시 링크 뒤에 상품명을 함께 적어주세요.",
  "",
  "예) https://link.coupang.com/a/XXXX 한일 미니 가습기 2L",
  "",
  "🖼 상품 사진을 넣고 싶으면: 사진을 보내면서 캡션에 위처럼",
  "   '링크 + 상품명'을 적으면 대표 이미지로 자동 첨부됩니다.",
  "",
  "수수료 고지 문구는 모든 글에 자동으로 들어갑니다.",
].join("\n");

function allowed(chatId) {
  const ids = config.telegramAllowedChatIds;
  if (ids.length === 0) return true;
  return ids.includes(String(chatId));
}

async function handle(chatId, url, hint, image) {
  await sendMessage(
    chatId,
    `🛠 글 작성 중이에요… (1~3분)\n🔗 ${url}${image ? "\n🖼 이미지 포함" : ""}`
  );
  try {
    const r = await postFromUrl({ url, hint, image });
    if (r.ok) {
      const label = r.status === "publish" ? "발행 완료" : `${r.status} 저장`;
      await sendMessage(chatId, `✅ ${label}!\n📌 ${r.title}\n${r.link}`);
    } else {
      await sendMessage(chatId, `⚠️ 실패: ${r.error}`);
    }
  } catch (err) {
    await sendMessage(chatId, `⚠️ 오류: ${err.message}`);
  }
}

// 텔레그램 사진(가장 큰 해상도)을 내려받아 업로드용 객체로.
async function fetchPhoto(photos) {
  const largest = photos[photos.length - 1];
  const f = await getFile(largest.file_id);
  const buffer = await downloadFile(f.file_path);
  const filename = f.file_path.split("/").pop() || "image.jpg";
  const mimeType = /\.png$/i.test(filename) ? "image/png" : "image/jpeg";
  return { buffer, filename, mimeType };
}

async function main() {
  if (!config.telegramBotToken) {
    throw new Error("TELEGRAM_BOT_TOKEN 이 설정되지 않았습니다. .env 를 확인하세요.");
  }
  if (!hasClient()) {
    throw new Error("WordPress 자격증명 없음 (.env 의 WPCOM_TOKEN + WORDPRESS_SITE).");
  }

  const me = await getMe();
  console.log(`🤖 쿠팡 텔레그램 봇 시작: @${me.username}`);
  console.log("⚡ 쿠팡 링크 수신 → claude 글 작성 → detail.press 발행");
  if (config.telegramAllowedChatIds.length === 0) {
    console.log("⚠️  TELEGRAM_ALLOWED_CHAT_IDS 가 비어 있어 누구나 사용할 수 있습니다.");
  }

  let offset;
  let busy = false; // 한 번에 하나씩 (claude 동시 실행 방지)
  for (;;) {
    let updates;
    try {
      updates = await getUpdates(offset, 30);
    } catch (err) {
      console.error("getUpdates 오류:", err.message);
      await new Promise((r) => setTimeout(r, 3000));
      continue;
    }

    for (const u of updates) {
      offset = u.update_id + 1;
      const msg = u.message;
      if (!msg) continue;

      const chatId = msg.chat.id;
      if (!allowed(chatId)) {
        await sendMessage(chatId, `이 봇은 허가된 사용자만 쓸 수 있어요. (chat id: ${chatId})`);
        continue;
      }

      // 사진 메시지: 캡션에 링크+상품명, 사진은 대표 이미지로 첨부
      const photos = msg.photo;
      const text = (msg.text || msg.caption || "").trim();

      if ((!photos || !photos.length) && (text === "/start" || text === "/help")) {
        await sendMessage(chatId, HELP);
        continue;
      }

      const url = extractCoupangUrl(text);
      if (!url) {
        await sendMessage(
          chatId,
          photos?.length
            ? "사진 캡션에 쿠팡 링크와 상품명을 함께 적어주세요.\n예) https://link.coupang.com/a/XXXX 한일 미니 가습기 2L"
            : "쿠팡 링크를 보내주세요! (link.coupang.com …)\n/help 로 사용법 보기"
        );
        continue;
      }
      if (busy) {
        await sendMessage(chatId, "⏳ 지금 다른 글을 쓰는 중이에요. 끝나면 보내주세요!");
        continue;
      }

      // 링크를 뺀 나머지 텍스트를 상품명 힌트로 사용
      const hint = text.replace(url, "").trim();
      busy = true;
      console.log(`⚡ [${chatId}] ${url}${hint ? ` (힌트: ${hint})` : ""}${photos?.length ? " +사진" : ""}`);
      try {
        let image = null;
        if (photos?.length) {
          try {
            image = await fetchPhoto(photos);
          } catch (e) {
            await sendMessage(chatId, `⚠️ 사진을 가져오지 못했어요(${e.message}). 글만 작성할게요.`);
          }
        }
        await handle(chatId, url, hint, image);
      } finally {
        busy = false;
      }
    }
  }
}

main().catch((err) => {
  console.error("치명적 오류:", err);
  process.exitCode = 1;
});
