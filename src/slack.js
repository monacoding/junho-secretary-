// detail.press 편집국 슬랙 브리지 — 송신(메시지·블록킷·버튼) + 수신(Socket Mode).
//
// 왜 Socket Mode 인가: 공개 URL·터널·방화벽 설정 없이 버튼 클릭 같은 상호작용을 받을 수 있다.
// 기존 webhook.js(Events API)는 공개 URL 이 필요해 뒤로 미뤘다. Node 22 의 전역 WebSocket 을
// 쓰므로 ws 패키지 의존이 없다(공급망 리스크 회피 — web-reach 이식과 같은 원칙).
//
// 토큰 두 개가 필요하다(형이 Slack 앱에서 발급):
//   SLACK_BOT_TOKEN=xoxb-...   메시지 송신·채널 접근 (chat:write 등)
//   SLACK_APP_TOKEN=xapp-...   Socket Mode 연결 (connections:write)
// 채널 이름은 .env 로 바꿀 수 있게 열어 둔다(기본값은 계획서의 채널명).
import "./config.js";
import { sleep } from "./util.js";

const env = process.env;

// 부서별 채널 — 한 부서(카테고리)의 취재·감수·출고카드·발행이 제 방 안에서 한 스레드로 흐른다.
// 형이 "카테고리별로 방을 나눠 정리" 를 원해서, 기능별(편집회의/출고대기…)이 아니라 부서별로 나눈다.
// Slack 채널명은 소문자·공백/마침표 불가라 가운뎃점을 뺀 이름을 쓴다(한글은 허용).
// 이름 뒤에 담당 기자를 붙여 형 슬랙 사이드바에서 "어느 방이 누구 담당"인지 한눈에 보이게 한다
// (형 요청 2026-07-23). Slack 채널명은 괄호·공백 불가라 하이픈으로 잇는다.
export const DESK_CHANNELS = {
  "조선·해양": env.SLACK_CH_SHIP || "조선해양-최도현",
  "산업·글로벌": env.SLACK_CH_INDUSTRY || "산업글로벌-오세진",
  "테크·AI": env.SLACK_CH_TECH || "테크ai-오윤성",
  "부동산": env.SLACK_CH_REALESTATE || "부동산-문지호",
  "금융": env.SLACK_CH_FINANCE || "금융-백승호",
  "쇼핑": env.SLACK_CH_SHOP || "쇼핑-최수진",
};
// 발행된 글이 부서 상관없이 한눈에 모이는 공용 피드. 부서 방을 안 만든 초기엔 여기(#디테일프레스)로 폴백.
export const PUBLISHED_FEED = env.SLACK_CH_PUBLISHED || "디테일프레스";

// 운영 매니저 배수현의 방 — 지면 균형 조정과 매일 아침 홈 현황 보고가 여기로 온다.
// DESK_CHANNELS 에 넣지 않는 이유: 저 표는 "이 부서 기사가 어느 방으로 가나"의 표라서,
// 기사를 안 쓰는 사람을 끼워 넣으면 배정·감수·발행 경로가 전부 없는 부서를 찾게 된다.
export const OPS_CHANNEL = env.SLACK_CH_OPS || "운영-배수현";

// 광고·제휴 총괄 강도윤의 방 — 수익화 조사, 광고 업체 컨택 초안, 계약 검토가 여기로 온다.
// 운영 방과 나누는 이유: 배수현은 지면을 보고 강도윤은 돈을 본다. 한 방에 섞으면
// "트래픽이 낮으니 제휴 글을 늘리자" 같은 상충 논의가 근거 없이 오간다.
export const ADSALES_CHANNEL = env.SLACK_CH_ADSALES || "광고제휴-강도윤";

// 부서 → 채널. 모르는 부서거나 방을 아직 안 만들었으면 공용 피드로 떨어진다.
export function deskChannel(desk) {
  return DESK_CHANNELS[desk] || PUBLISHED_FEED;
}

// 워크스페이스의 사람 멤버(봇·삭제계정 제외). users:read 스코프가 있어야 한다.
export async function listHumanUsers({ deps = {} } = {}) {
  const out = [];
  let cursor;
  for (let i = 0; i < 10; i++) {
    const r = await slackApi("users.list", { limit: 200, cursor }, deps);
    for (const u of r.members || []) {
      if (u.is_bot || u.deleted || u.id === "USLACKBOT") continue;
      out.push({ id: u.id, name: u.name, real: u.real_name });
    }
    cursor = r.response_metadata?.next_cursor;
    if (!cursor) break;
  }
  return out;
}

// 사람 멤버를 채널에 초대한다. 이미 멤버면 Slack 이 already_in_channel 을 던지므로 삼킨다.
export async function inviteUsersToChannel(channelId, userIds, { deps = {} } = {}) {
  if (!channelId || !userIds?.length) return { ok: false };
  try {
    await slackApi("conversations.invite", { channel: channelId, users: userIds.join(",") }, deps);
    return { ok: true };
  } catch (e) {
    if (/already_in_channel|cant_invite_self/.test(e.message)) return { ok: true, already: true };
    return { ok: false, error: e.message };
  }
}

// 부서 방을 만든다(이미 있으면 재사용). 봇이 conversations.create 로 만들면 자동으로 그 방 멤버가 되므로
// 봇 초대는 필요 없다. autoInvite=true 면 사람 멤버(형)도 그 방에 자동 초대한다(users:read 필요).
// channels:manage 스코프가 있어야 한다 — 없으면 그 사실을 담아 돌려준다.
export async function ensureDeskChannels({ deps = {}, autoInvite = false, extraChannels = [] } = {}) {
  const humans = autoInvite ? await listHumanUsers({ deps }).catch(() => []) : [];
  const humanIds = humans.map((h) => h.id);
  const wanted = [...Object.entries(DESK_CHANNELS), ...extraChannels.map((c) => [c, c])];
  const results = [];
  for (const [desk, name] of wanted) {
    let id = null, created = false, error = null;
    try {
      const r = await slackApi("conversations.create", { name }, deps);
      id = r.channel.id; created = true; _channelCache.set(name, id);
    } catch (e) {
      // 이미 있으면 목록에서 id 를 찾아 봇을 초대(멤버가 아닐 수 있다).
      if (/name_taken/.test(e.message)) {
        id = await resolveChannel(name, { deps });
        try { await slackApi("conversations.join", { channel: id }, deps); } catch { /* 이미 멤버거나 join 불가 */ }
      } else { error = e.message; }
    }
    // 사람 멤버(형) 자동 초대 — users:read + channels:manage 가 있어야 한다.
    let invited = false;
    if (id && humanIds.length) {
      const iv = await inviteUsersToChannel(id, humanIds, { deps });
      invited = iv.ok;
    }
    results.push({ desk, name, id, created, invited, ...(error ? { error } : {}) });
  }
  return results;
}

// 테스트 러너(node --test) 안에서는 슬랙을 "미연동"으로 취급한다.
// .env 의 실토큰이 테스트에도 로드되는 바람에, 픽스처 발행 보고("양밍해운 6척"·"GTT 로열티 7조원")가
// npm test 돌 때마다 실제 #디테일프레스에 나갔던 사고(2026-07-23)의 재발 방지.
const IN_TEST = Boolean(process.env.NODE_TEST_CONTEXT);

export function hasSlack() {
  return !IN_TEST && Boolean(env.SLACK_BOT_TOKEN);
}
export function hasSocketMode() {
  return !IN_TEST && Boolean(env.SLACK_BOT_TOKEN && env.SLACK_APP_TOKEN);
}

// Slack Web API 호출. 네트워크 순단은 backoff 재시도, 앱 레벨 오류(ok:false)는 그대로 던진다
// — telegram.js 의 call() 과 같은 원칙이다. token 을 인자로 받아 봇/앱 토큰을 갈아끼운다.
export async function slackApi(method, params = {}, { token = env.SLACK_BOT_TOKEN, fetchImpl = fetch } = {}) {
  // 이중 안전장치 — hasSlack() 을 안 거치고 직접 부르는 경로도 테스트에선 실호출 못 나가게.
  if (Boolean(process.env.NODE_TEST_CONTEXT) && fetchImpl === fetch) {
    throw new Error(`Slack ${method}: 테스트에서 실호출 차단(가짜 fetchImpl 을 주입해라)`);
  }
  if (!token) throw new Error(`Slack ${method}: 토큰 없음(.env 의 SLACK_BOT_TOKEN/SLACK_APP_TOKEN)`);
  const backoffs = [500, 1500, 3000];
  let lastErr;
  for (let attempt = 0; attempt <= backoffs.length; attempt++) {
    let res;
    try {
      res = await fetchImpl(`https://slack.com/api/${method}`, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8", Authorization: `Bearer ${token}` },
        body: JSON.stringify(params),
      });
    } catch (e) {
      lastErr = e;
      if (attempt < backoffs.length) { await sleep(backoffs[attempt]); continue; }
      throw new Error(`Slack ${method} 네트워크 오류: ${e.message}`);
    }
    const json = await res.json().catch(() => ({}));
    if (!json.ok) throw new Error(`Slack ${method} 오류: ${json.error || res.status}`);
    return json;
  }
  throw lastErr;
}

// 채널 이름(#없이) → 채널 ID. Slack 은 이름이 아니라 ID 로 게시하므로 한 번 훑어 캐시한다.
// 봇이 초대돼 있어야 목록에 뜬다. 못 찾으면 이름을 그대로 반환해(테스트/데모에서 편함) 상위에서 판단.
const _channelCache = new Map();
const _idNameCache = new Map();
async function fillChannelCache({ deps = {} } = {}) {
  let cursor;
  for (let i = 0; i < 10; i++) {
    const r = await slackApi("conversations.list", { limit: 200, types: "public_channel,private_channel", cursor }, deps);
    for (const c of r.channels || []) { _channelCache.set(c.name, c.id); _idNameCache.set(c.id, c.name); }
    cursor = r.response_metadata?.next_cursor;
    if (!cursor) break;
  }
}
export async function resolveChannel(name, { deps = {} } = {}) {
  const clean = String(name).replace(/^#/, "");
  if (_channelCache.has(clean)) return _channelCache.get(clean);
  try { await fillChannelCache({ deps }); } catch { /* 목록 조회 실패 시 이름 그대로 */ }
  return _channelCache.get(clean) || clean;
}
// 채널 id → 이름. conversations.info 는 JSON 본문에 invalid_arguments 를 내므로(읽기 메서드),
// 목록(conversations.list)에서 역으로 찾는다. 릴레이가 이벤트의 channel id 로 담당을 판별할 때 쓴다.
export async function channelNameById(channelId, { deps = {} } = {}) {
  if (_idNameCache.has(channelId)) return _idNameCache.get(channelId);
  try { await fillChannelCache({ deps }); } catch { /* best-effort */ }
  return _idNameCache.get(channelId) || "";
}

// 슬랙이 살아 있으면 게시, 아니면 콘솔에 그려 흐름을 눈으로 보게 한다(토큰 없을 때·테스트·데모).
// 편집국·디자이너가 공통으로 쓰는 얇은 래퍼라 slack.js 에 둔다(순환 import 회피).
export async function say(channel, text, { thread_ts = null, blocks = null, deps = {}, username = null, icon_url = null } = {}) {
  if (hasSlack()) {
    try { return await postMessage({ channel, text, blocks, thread_ts, username, icon_url }, { deps }); }
    catch (e) { console.warn(`⚠️ 슬랙 게시 실패(${channel}): ${e.message}`); }
  }
  console.log(`\n[#${channel}]${username ? ` (${username})` : ""}${thread_ts ? " ↳" : ""} ${text}`);
  return { ok: false, ts: null };
}

// 메시지 게시. blocks 가 있으면 리치 메시지, text 는 알림/폴백용. thread_ts 로 스레드에 답글.
// username·icon_url 을 주면 그 메시지만 그 이름·얼굴로 표시된다(기자별 신원). chat:write.customize 필요.
export async function postMessage({ channel, text = "", blocks = null, thread_ts = null, username = null, icon_url = null }, { deps = {} } = {}) {
  const id = await resolveChannel(channel, { deps });
  const params = { channel: id, text: text.slice(0, 3000) };
  if (blocks) params.blocks = blocks;
  if (thread_ts) params.thread_ts = thread_ts;
  if (username) params.username = username;
  if (icon_url) params.icon_url = icon_url;
  const r = await slackApi("chat.postMessage", params, deps);
  return { ok: true, ts: r.ts, channel: r.channel };
}

// 올린 메시지를 지운다(chat.delete). "작성 중…" 임시 메시지를 답 게시 직전에 치울 때 쓴다.
// (update 로 덮으면 슬랙이 알림을 안 줘서, 답은 항상 새 메시지로 올리고 임시 메시지는 삭제한다.)
export async function deleteMessage({ channel, ts }, { deps = {} } = {}) {
  const id = await resolveChannel(channel, { deps });
  const r = await slackApi("chat.delete", { channel: id, ts }, deps);
  return { ok: true, ts: r.ts, channel: r.channel };
}

// ── 출고 카드 블록킷 ────────────────────────────────────────────────────────
// 초고 하나를 #출고대기 에 올릴 때 쓰는 리치 카드. 형이 읽고 [발행][반려][수정지시] 를 누른다.
// button 의 value 에 draft.id 를 실어, 클릭 이벤트에서 어떤 초고인지 되찾는다.
const cut = (s, n) => {
  const t = String(s ?? "").trim();
  return t.length > n ? t.slice(0, n - 1) + "…" : t;
};

export function draftCardBlocks(draft) {
  const src = (draft.sources || []).filter(Boolean);
  const fields = [`*부서* ${draft.desk || "-"}`, `*기자* ${draft.reporter || "-"}`];
  const blocks = [
    { type: "header", text: { type: "plain_text", text: cut(draft.headline || "(제목 없음)", 150), emoji: true } },
    { type: "section", fields: fields.map((t) => ({ type: "mrkdwn", text: cut(t, 2000) })) },
  ];
  // 디자이너가 붙인 커버가 있으면 카드에 미리보기로 얹는다 — 형이 사진까지 보고 승인한다.
  if (draft.image?.url) {
    blocks.push({ type: "image", image_url: draft.image.url, alt_text: cut(draft.headline || "cover", 100) });
  }
  if (draft.lead) blocks.push({ type: "section", text: { type: "mrkdwn", text: cut(draft.lead, 2900) } });
  if (draft.factcheck) {
    blocks.push({ type: "section", text: { type: "mrkdwn", text: cut(`*감수* ${draft.factcheck}`, 2900) } });
  }
  if (src.length) {
    blocks.push({
      type: "context",
      elements: [{ type: "mrkdwn", text: cut("출처 " + src.map((s, i) => `<${s}|[${i + 1}]>`).join(" "), 2000) }],
    });
  }
  blocks.push({
    type: "actions",
    block_id: `draft:${draft.id}`,
    elements: [
      { type: "button", style: "primary", text: { type: "plain_text", text: "발행" }, action_id: "publish", value: draft.id },
      { type: "button", style: "danger", text: { type: "plain_text", text: "반려" }, action_id: "reject", value: draft.id },
      { type: "button", text: { type: "plain_text", text: "수정지시" }, action_id: "revise", value: draft.id },
    ],
  });
  return blocks;
}

// 슬랙 없이(토큰 미발급·테스트·데모) 카드를 눈으로 보게 하는 텍스트 렌더.
// "미리보기≠실제"를 막으려고 실제 카드와 같은 필드를 같은 순서로 그린다.
export function renderCardText(draft) {
  const lines = [
    `┌─ 출고대기 · ${draft.desk || "-"} ───────────────`,
    `│ ${draft.headline || "(제목 없음)"}`,
    `│ 기자 ${draft.reporter || "-"}`,
  ];
  if (draft.lead) lines.push("│", ...String(draft.lead).split("\n").map((l) => `│ ${l}`));
  if (draft.factcheck) lines.push("│", `│ [감수] ${draft.factcheck}`);
  const src = (draft.sources || []).filter(Boolean);
  if (src.length) lines.push("│", "│ 출처", ...src.map((s, i) => `│  [${i + 1}] ${s}`));
  lines.push("│", "│ [ 발행 ]  [ 반려 ]  [ 수정지시 ]", "└" + "─".repeat(40));
  return lines.join("\n");
}

// ── Socket Mode 수신 ────────────────────────────────────────────────────────
// apps.connections.open 으로 임시 wss URL 을 받고, 그 소켓으로 이벤트를 받는다.
// 모든 envelope 은 3초 안에 ack(envelope_id 되돌려주기)해야 슬랙이 재전송하지 않는다.
// onAction(버튼 클릭), onMention(멘션/메시지) 콜백으로 상위(newsroom)에 넘긴다.
export async function runSocketMode({ onAction = null, onEvent = null, deps = {}, WS = globalThis.WebSocket } = {}) {
  if (!hasSocketMode()) throw new Error("Socket Mode 토큰 없음(.env 의 SLACK_APP_TOKEN)");

  // 슬랙은 주기적으로 disconnect(refresh)를 보내고 소켓도 가끔 끊긴다. 그때마다 새 URL로 다시 붙어야
  // 데몬이 계속 이벤트를 받는다. 재연결 없이 놔두면 데몬은 살아있는데 조용히 먹통이 된다.
  let ws = null;
  let closed = false;

  async function connect() {
    const open = await slackApi("apps.connections.open", {}, { token: env.SLACK_APP_TOKEN, ...deps });
    ws = new WS(open.url);

    ws.addEventListener("message", async (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.type === "hello") { console.log("🔗 Slack 소켓 연결됨"); return; }
      if (msg.type === "disconnect") { try { ws.close(); } catch { /* noop */ } return; }
      // 먼저 ack — 처리 지연으로 재전송되면 같은 버튼이 두 번 눌린 셈이 된다.
      if (msg.envelope_id) { try { ws.send(JSON.stringify({ envelope_id: msg.envelope_id })); } catch { /* noop */ } }
      try {
        if (msg.type === "interactive" && onAction) await onAction(msg.payload);
        else if (msg.type === "events_api" && onEvent) await onEvent(msg.payload?.event, msg.payload);
      } catch (e) {
        console.warn(`⚠️ Slack 이벤트 처리 실패: ${e.message}`);
      }
    });
    ws.addEventListener("close", () => {
      if (closed) return;
      console.warn("⚠️ Slack 소켓 닫힘 — 3초 후 재연결");
      setTimeout(() => connectWithRetry(), 3000);
    });
    ws.addEventListener("error", (e) => console.warn(`⚠️ Slack 소켓 오류: ${e?.message || e?.type || e}`));
    return ws;
  }

  // 연결 실패를 던지면 프로세스가 죽고 launchd 가 10초마다 되살리는 크래시 루프가 된다.
  // 던지지 말고 백오프로 재시도해서 상주 프로세스를 유지한다.
  async function connectWithRetry(delayMs = 3000) {
    if (closed) return;
    try { await connect(); } catch (e) {
      const next = Math.min(delayMs * 2, 60000);
      console.warn(`⚠️ Slack 연결 실패(${e.message}) — ${Math.round(delayMs / 1000)}초 후 재시도`);
      setTimeout(() => connectWithRetry(next), delayMs);
    }
  }

  await connectWithRetry();
  return { close: () => { closed = true; try { ws?.close(); } catch { /* noop */ } } };
}
