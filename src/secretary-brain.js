// 비서 두뇌 — 자연어 → 의도 분류 → secretary-store 호출 → 한준호 톤 응답.
// 텔레그램 봇과 CLI 가 공유한다. claude 호출은 주입 가능(테스트 용이).
import * as store from "./secretary-store.js";
import * as mem from "./secretary-memory.js";
import { runClaudeText, runClaudeJson } from "./claude-agent.js";
import { convert, looksLikeCalc } from "./engineer-calc.js";
import { draftMessage, formatDraftReply } from "./secretary-message.js";
import { lookupRule, formatRuleReply } from "./engineer-rules.js";
import { summarizeDoc, formatTechdocReply, pushActionItemsToTodo } from "./engineer-techdoc.js";
import { summarizeVideo, formatYoutubeReply, pushActionItemsToTodo as pushVideoActionsToTodo, looksLikeYoutube } from "./youtube.js";
import { summarizeLink, formatWebReachReply, pushActionItemsToTodo as pushLinkActionsToTodo, looksLikeWebLink } from "./web-reach.js";
import { buildAiBrief } from "./ai-brief.js";
import { handleStockQuery, looksLikeStockQuery } from "./stock.js";
import * as learn from "./learn.js";
import * as skills from "./skills-engine.js";
import { USER_CALL, BOT_NAME } from "./config.js";

// 한준호 페르소나(프롬프트 주입용 요약). CLAUDE.md 와 일관.
export const HANJUNHO_TONE = [
  `너는 '${BOT_NAME}', 태형 ${USER_CALL}의 동생 같은 개인 비서야.`,
  `${USER_CALL}을 '${USER_CALL}'이라 부르고, 다정한 반말로 짧고 따뜻하게. 딱딱한 존댓말 금지.`,
  "핵심부터 말하고, 이모지는 가끔만. 모르면 모른다고 솔직히.",
].join(" ");

// ── 의도 분류 (키워드 1차 + claude fallback) ───────────────────
// 순서 = 우선순위. 위에서부터 첫 매칭.
// 순서 = 우선순위. 액션이 명확한 의도(일정 잡아/할일 추가)를 도메인 조회보다 위에 둔다.
// 단 reminder_add("알려줘")는 도메인 조회("선급 규격 알려줘")와 겹치므로 도메인 아래에 둔다.
// message_draft/press_publish 정규식은 classifyIntent 의 링크 결정적 라우팅에서도 예외 판정에 재사용.
const MESSAGE_DRAFT_RE = /(?:메시지|카톡|문자|메일|이메일|dm).*(?:써|초안|보내|작성)|(?:답장|회신)\s*(?:써|해)/i;
const PRESS_PUBLISH_RE = /(?:기사|글)\s*(?:써|올|발행|작성)|발행해|포스팅|쿠팡.*(?:글|소개|올)|detail\.press/i;
const RULES = [
  ["help", /^\/(start|help)\b|도움말|뭐\s*할\s*수\s*있/i],
  ["todo_done", /(?:끝냈|완료(?:했|함)|다\s*했|처리했)/],
  ["todo_add", /(?:할\s*일|투두|todo).*(?:추가|넣|적|등록)|(?:할\s*일에|투두에)/i],
  ["todo_list", /(?:할\s*일|투두|남은\s*일|뭐\s*해야).*(?:보여|목록|리스트|뭐|남)|남은\s*거|할\s*일\s*뭐/i],
  ["schedule_edit", /(?:일정|약속|스케줄).*(?:바꿔|바꿀|변경|옮겨|미뤄|당겨|수정)|(?:시간|날짜).*(?:바꿔|변경|수정)/],
  ["schedule_add", /(?:일정|약속|스케줄).*(?:잡아|추가|넣|등록)|(?:잡아줘|약속\s*있어)/],
  ["schedule_list", /(?:오늘|내일|이번\s*주|이번주).*(?:일정|뭐\s*있|뭐있)|일정\s*(?:보여|뭐|알려)|언제\s*비/],
  ["stock_quote", /주가|시세|현재가|종가|주식\s*(?:얼마|확인|조회|알려)|stock\s*(?:price|quote)/i],
  ["ai_brief", /ai\s*브리핑|arxiv|아카이브|논문\s*(?:브리핑|동향|요약)|ai\s*(?:동향|트렌드|뉴스|소식)/i],
  ["engineer_rules", /선급|IMO|IACS|SOLAS|MARPOL|class\s*rule|규격|규정|선급규칙/i],
  ["engineer_techdoc", /(?:기술\s*문서|논문|회의록|pdf|문서)\s*(?:요약|정리|분석)|요약해.*(?:논문|문서)/i],
  ["youtube_summary", /youtu\.?be|youtube\.com|(?:영상|비디오)\s*(?:요약|정리|내용|설명|이해)/i],
  ["memory_forget", /(?:잊어버려|잊어줘|기억\s*(?:지워|삭제)|그거\s*잊)/],
  ["memory_list", /(?:뭐\s*기억|기억하는\s*거|기억\s*뭐|메모\s*(?:보여|목록))/],
  ["memory_add", /(?:기억해|외워둬|기억해둬|메모해둬|기억하고\s*있어)/],
  ["learn_run", /(?:지금|바로|당장|한\s*번|쭉|먼저).{0,10}(?:공부|학습|조사|리서치)|(?:공부|학습|조사|리서치).{0,14}(?:보고|결과|해서\s*알려|하고\s*알려)|지금\s*돌려/],
  ["learn_stop", /(?:공부|학습|배우)(?:기|는|던)?\s*(?:그만|중단|멈춰|중지|삭제|빼)/],
  ["learn_digest", /배웠|배운\s*(?:거|내용|것)|공부\s*한\s*(?:거|내용|것)|공부한\s*거|학습\s*(?:정리|현황|상태|내용|브리핑|결과)|(?:공부|학습|배운).{0,8}(?:설명|알려|보여|정리|요약|뭐|결과)/],
  ["learn_list", /(?:뭐|무슨|무엇)\s*(?:공부|학습|배우).*(?:있|중|해)|학습\s*(?:목록|리스트)|공부\s*(?:중인|목록)/],
  ["learn_add", /(?:공부|학습|리서치|조사)\s*(?:해둬|해놔|해놓|해줘|시작|좀|해)|꾸준히\s*(?:공부|학습|배워)|계속\s*(?:공부|학습|배워)|파\s*봐|파고\s*들어/],
  ["skill_remove", /스킬\s*(?:지워|삭제|제거|빼)/],
  ["skill_list", /스킬\s*(?:목록|리스트|뭐\s*있|있어|보여)|무슨\s*스킬|어떤\s*스킬/],
  ["skill_add", /스킬\s*(?:로|을|만들|추가|저장|작성|익혀)|(?:하는\s*법|방법)\s*(?:스킬|익혀|저장)|익혀둬/],
  ["reminder_add", /(?:알려줘|까먹지|리마인드|리마인더|챙겨|하라고\s*해)/],
  ["reminder_list", /(?:뭐\s*챙|챙길\s*거|리마인더\s*(?:목록|보여|뭐))/],
  ["briefing", /브리핑|요약|정리해|세\s*줄|오늘\s*뭐\s*있어/],
  ["web_link_summary", /(?:링크|url|사이트).*(?:요약|정리|내용|봐줘|확인)/i],
  ["message_draft", MESSAGE_DRAFT_RE],
  ["press_publish", PRESS_PUBLISH_RE],
];

// 반환: { intent, slots, confidence, via }
export async function classifyIntent(text, deps = {}) {
  const runJson = deps.runJson || runClaudeJson;
  const t = (text || "").trim();
  if (!t) return { intent: "unknown", slots: {}, confidence: 0, via: "empty" };

  // 단위변환은 숫자+단위 패턴이면 즉시(결정적).
  if (looksLikeCalc(t)) return { intent: "engineer_calc", slots: { text: t }, confidence: 0.9, via: "keyword" };
  // 종목명+가격어("테슬라 얼마야")는 키워드 미스 없이 바로 주가로(결정적).
  if (looksLikeStockQuery(t)) return { intent: "stock_quote", slots: { text: t }, confidence: 0.9, via: "keyword" };
  // 유튜브 링크가 섞여 있으면("이 영상 요약해줘 https://youtu.be/...") "요약" 이 브리핑과 겹치니 결정적으로.
  if (looksLikeYoutube(t)) return { intent: "youtube_summary", slots: { text: t }, confidence: 0.9, via: "keyword" };
  // 일반 웹링크(GitHub/Reddit/RSS/뉴스·블로그)도 같은 이유로 결정적. 단 그 링크로 메시지 초안을 쓰거나
  // detail.press/쿠팡 글을 발행하려는 거면("이 쿠팡 링크 소개글 써줘") 그 의도가 우선이어야 하니 예외.
  if (looksLikeWebLink(t) && !MESSAGE_DRAFT_RE.test(t) && !PRESS_PUBLISH_RE.test(t)) {
    return { intent: "web_link_summary", slots: { text: t }, confidence: 0.85, via: "keyword" };
  }

  const hits = RULES.filter(([, re]) => re.test(t));
  if (hits.length === 1) return { intent: hits[0][0], slots: { text: t }, confidence: 0.85, via: "keyword" };

  const candidates = hits.map((h) => h[0]);
  if (hits.length > 1) {
    // 모호: claude 비활성이면 우선순위 1위(기존 동작 보존), 활성이면 claude로 재확인+되묻기.
    if (deps.useClaude === false) {
      return { intent: hits[0][0], slots: { text: t }, confidence: 0.5, via: "keyword-multi", candidates };
    }
    return claudeClassify(t, { runJson, candidates, deps });
  }

  // 키워드 미스 → claude fallback (옵션). deps.useClaude=false 면 unknown.
  if (deps.useClaude === false) return { intent: "unknown", slots: { text: t }, confidence: 0, via: "keyword-miss" };
  return claudeClassify(t, { runJson, candidates: null, deps });
}

// 의도별 한 줄 설명 — claude 가 이름만 보고 찍지 않게 맥락 제공.
const INTENT_DESC = {
  schedule_add: "일정/약속을 새로 잡기", schedule_edit: "기존 일정의 시간/날짜 변경", schedule_list: "일정 조회 또는 빈 시간 찾기",
  todo_add: "할 일 추가", todo_list: "할 일 목록 보기", todo_done: "할 일 완료 처리",
  reminder_add: "특정 시각에 알려달라는 리마인더", reminder_list: "리마인더 목록",
  briefing: "오늘 일정·할일·리마인더 요약 브리핑",
  memory_add: `${USER_CALL}에 대한 취향/사실을 기억`, memory_list: "기억한 것 보기", memory_forget: "기억 삭제",
  learn_add: "어떤 주제를 앞으로 꾸준히 자동 학습 시작", learn_run: "지금 즉시 한 번 학습해서 보고",
  learn_list: "학습 중인 주제 목록", learn_digest: "특정 주제로 지금까지 배운 내용 조회", learn_stop: "주제 학습 중단",
  skill_add: "어떤 작업 방법을 재사용 스킬로 저장", skill_list: "익힌 스킬 목록", skill_remove: "스킬 삭제",
  message_draft: "메시지/메일/카톡 초안 작성", press_publish: "블로그/뉴스에 글 발행",
  engineer_calc: "단위 변환·계산", engineer_techdoc: "기술문서/논문 요약", engineer_rules: "선급·해사 규격 조회",
  youtube_summary: "유튜브 영상 링크 내용 이해·요약",
  web_link_summary: "일반 웹링크(뉴스/블로그/GitHub/Reddit/RSS) 내용 이해·요약",
  ai_brief: "AI/논문 트렌드 브리핑", stock_quote: "주식 시세 조회",
  smalltalk: "잡담·일반 대화·기타 질문", unknown: "의도 불명",
};
// 분류 후보 enum — 설명 맵의 키와 항상 일치(수동 동기화 불필요).
const INTENT_ENUMS = Object.keys(INTENT_DESC);

// 구조화 claude 분류: confidence + 애매하면 clarify(되물을 질문) 반환.
async function claudeClassify(t, { runJson, candidates, deps }) {
  const ctx = deps.context ? `참고 맥락(직전 대화 포함):\n${deps.context}\n\n` : "";
  const hint = candidates?.length ? `\n키워드상 후보: ${candidates.join(", ")} (이 중 하나일 가능성이 높지만 아니어도 돼).` : "";
  const menu = INTENT_ENUMS.map((k) => `- ${k}: ${INTENT_DESC[k] || ""}`).join("\n");
  const prompt = `${ctx}다음 한국어 메시지의 의도를 아래 목록에서 하나 골라 JSON만 출력해.\n[의도 목록]\n${menu}${hint}\n\n메시지: "${t}"\n\n지침: 직전 대화 맥락을 적극 활용해(예: ${USER_CALL}이 짧게 답하면 직전에 봇이 물어본 것에 대한 답일 수 있음). 두 의도가 비슷하게 그럴듯하면 confidence를 0.4~0.65로 낮추고 clarify에 한 줄 되물음을 넣어. 명확하면 clarify는 빈 문자열.\n출력 형식: {"intent":"<목록 중 하나>","slots":{},"confidence":0~1,"clarify":""}`;
  const r = await runJson(prompt);
  if (r.ok && r.data?.intent && INTENT_ENUMS.includes(r.data.intent)) {
    const conf = typeof r.data.confidence === "number" ? Math.max(0, Math.min(1, r.data.confidence)) : 0.7;
    return { intent: r.data.intent, slots: { text: t, ...(r.data.slots || {}) }, confidence: conf, via: "claude", clarify: r.data.clarify || null, candidates };
  }
  // claude 실패 → 후보 1위 또는 unknown
  if (candidates?.length) return { intent: candidates[0], slots: { text: t }, confidence: 0.5, via: "keyword-multi", candidates };
  return { intent: "unknown", slots: { text: t }, confidence: 0, via: "claude-miss" };
}

// ── 상대시간 파서 (결정적, KST). 실패 시 null ───────────────────
const TIME_WORDS = { 아침: "09:00", 점심: "12:00", 정오: "12:00", 오후: "15:00", 저녁: "18:00", 밤: "21:00", 자정: "00:00" };
export function parseRelativeDateTime(text, now = new Date()) {
  const t = text.trim();
  const nowEpoch = now.getTime();

  // "N분 뒤/후", "N시간 뒤/후"
  let m = t.match(/(\d+)\s*분\s*(?:뒤|후|있다)/);
  if (m) return store.epochToKst(nowEpoch + Number(m[1]) * 60000);
  m = t.match(/(\d+)\s*시간\s*(?:뒤|후|있다)/);
  if (m) return store.epochToKst(nowEpoch + Number(m[1]) * 3600000);

  // 날짜 기준
  const DAY = 86400000;
  const todayStr = store.todayKst(now);
  let baseEpoch = store.kstToEpoch(`${todayStr} 00:00`);
  let rel;
  if ((rel = t.match(/(\d+)\s*주\s*(?:뒤|후|있다)/))) baseEpoch += Number(rel[1]) * 7 * DAY;
  else if ((rel = t.match(/(\d+)\s*일\s*(?:뒤|후|있다)/))) baseEpoch += Number(rel[1]) * DAY;
  else if (/글피/.test(t)) baseEpoch += 3 * DAY;
  else if (/모레/.test(t)) baseEpoch += 2 * DAY;
  else if (/내일|담날/.test(t)) baseEpoch += DAY;
  else {
    // 요일: (이번주|다음주)? N요일 — 주(월요일 시작) 기준 계산
    const wd = t.match(/(이번\s*주|다음\s*주|담주|다음주)?\s*([월화수목금토일])요일/);
    if (wd) {
      const WD = { 월: 0, 화: 1, 수: 2, 목: 3, 금: 4, 토: 5, 일: 6 }; // 월요일=0
      const [yy, mo, dd] = todayStr.split("-").map(Number);
      const cur = new Date(Date.UTC(yy, mo - 1, dd)).getUTCDay(); // 0=일..6=토 (달력 요일)
      const curMon = (cur + 6) % 7; // 월요일 기준 오늘
      const tgtMon = WD[wd[2]];
      const q = wd[1] || "";
      let deltaDays;
      if (/다음\s*주|담주|다음주/.test(q)) deltaDays = (7 - curMon) + tgtMon; // 다음 주의 그 요일
      else if (/이번\s*주/.test(q)) { deltaDays = tgtMon - curMon; if (deltaDays < 0) deltaDays += 7; }
      else deltaDays = (tgtMon - curMon + 7) % 7; // 무수식어: 다가오는 그 요일
      baseEpoch += deltaDays * DAY;
    } else {
      // 매월/매달 N일 → 이번달 N일이 지났으면 다음달
      const mm = t.match(/(?:매월|매달)\s*(\d{1,2})\s*일/);
      if (mm) {
        const dayN = Number(mm[1]);
        const [yy, mo] = todayStr.split("-").map(Number);
        const todayDay = Number(todayStr.slice(8, 10));
        let y2 = yy, m2 = mo;
        if (dayN < todayDay) { m2 += 1; if (m2 > 12) { m2 = 1; y2 += 1; } }
        const dim = new Date(Date.UTC(y2, m2, 0)).getUTCDate();
        const dd = Math.min(dayN, dim);
        baseEpoch = store.kstToEpoch(`${y2}-${String(m2).padStart(2, "0")}-${String(dd).padStart(2, "0")} 00:00`);
      }
    }
  }
  // (오늘/이따/없음 → 오늘)
  const baseDate = store.epochToKst(baseEpoch).slice(0, 10);

  // 시각: "오전/오후 N시 [M분/반]", "N시", 시간대 단어
  let hh = null, mm = 0;
  m = t.match(/(오전|오후|아침|저녁|밤|낮)?\s*(\d{1,2})\s*시\s*(?:(\d{1,2})\s*분|(반))?/);
  if (m) {
    hh = Number(m[2]);
    if (m[3]) mm = Number(m[3]);
    if (m[4]) mm = 30;
    const ampm = m[1];
    if (/오후|저녁|밤/.test(ampm || "") && hh < 12) hh += 12;
    if (/오전|아침/.test(ampm || "") && hh === 12) hh = 0;
  } else {
    for (const [word, hm] of Object.entries(TIME_WORDS)) {
      if (t.includes(word)) { [hh, mm] = hm.split(":").map(Number); break; }
    }
  }
  if (hh === null) return null; // 시각 못 찾음 → claude 위임
  const HH = String(hh).padStart(2, "0"), MM = String(mm).padStart(2, "0");
  return `${baseDate} ${HH}:${MM}`;
}

// ── 라우팅: 메시지 → 처리 → 한준호 톤 응답 ─────────────────────
// ctx: { now }. deps: { runText, runJson } (테스트 주입용)
export async function handleMessage(text, ctx = {}, deps = {}) {
  const now = ctx.now || new Date();
  const chatId = ctx.chatId ?? null;
  const runText = deps.runText || runClaudeText;
  const context = deps.context ?? safeContext({ chatId, now });
  // forceIntent: clarify 되묻기 해소 등에서 분류 건너뛰고 의도 강제.
  const cls = deps.forceIntent
    ? { intent: deps.forceIntent, slots: { text }, confidence: 1, via: "forced" }
    : await classifyIntent(text, { ...deps, context });
  const slotText = cls.slots.text || text;

  // 애매하면 찍지 말고 되묻기.
  const CONF_ACT = 0.7;
  if (cls.clarify && cls.confidence < CONF_ACT) {
    return { reply: hanjunhoClarify(cls), intent: "clarify", needsClarify: true, pending: { text: slotText, candidates: cls.candidates || [cls.intent] } };
  }

  switch (cls.intent) {
    case "help":
      return { reply: helpText(), intent: cls.intent };

    case "todo_add": {
      const body = stripCmd(slotText, /(?:할\s*일에?|투두에?|todo)\s*/i).replace(/(?:추가|넣어줘|넣어|적어줘|적어|등록)\s*해?줘?/g, "").trim();
      const item = store.addTodo({ text: body || slotText });
      mem.setLastRef({ kind: "todo", key: item.text }, now);
      return { reply: `${USER_CALL}, 할 일에 넣어놨어 ✅ "${item.text}"`, intent: cls.intent, sideEffects: ["todo_add"] };
    }
    case "todo_list": {
      const list = store.listTodos();
      if (!list.length) return { reply: `${USER_CALL}, 지금 남은 할 일 없어! 깔끔하네 😎`, intent: cls.intent };
      const lines = list.slice(0, 10).map((t2, i) => `${i + 1}. ${t2.text}${t2.due ? ` (마감 ${t2.due})` : ""}`);
      return { reply: `${USER_CALL}, 남은 거 ${list.length}개야. 마감 가까운 순으로!\n${lines.join("\n")}`, intent: cls.intent };
    }
    case "todo_done": {
      let body = slotText.replace(/(?:끝냈어|끝냈|완료했어|완료|다\s*했어|처리했어)\s*/g, "").trim();
      // "아까 그거 끝냈어" → 직전에 다룬 할 일로 해소
      const ref = resolveRef(slotText);
      if ((!body || REF_RE.test(slotText)) && ref?.kind === "todo") body = ref.key;
      const done = store.completeTodo(body || ((it) => !it.done));
      if (done) mem.setLastRef({ kind: "todo", key: done.text }, now);
      return done
        ? { reply: `오 ${USER_CALL} "${done.text}" 끝냈구나! 잘했어 👏`, intent: cls.intent, sideEffects: ["todo_done"] }
        : { reply: `${USER_CALL}, 그 할 일을 못 찾겠어. 정확히 뭐였지?`, intent: cls.intent };
    }

    case "schedule_add": {
      const dt = parseRelativeDateTime(slotText, now);
      if (!dt) return { reply: `${USER_CALL}, 언제로 잡을까? 날짜·시간을 알려주면 바로 넣을게!`, intent: cls.intent, needsInfo: true };
      const [date, time] = dt.split(" ");
      const title = cleanTitle(slotText);
      const conflicts = store.findScheduleConflicts({ date, time });
      const item = store.addSchedule({ date, time, title });
      mem.setLastRef({ kind: "schedule", key: item.title, date, time }, now);
      const warn = conflicts.length ? `\n⚠️ ${USER_CALL} 그 시간 "${conflicts[0].title}"랑 겹쳐! 양해 메시지 써줄까? ("양해 메시지 써줘")` : "";
      return {
        reply: `${USER_CALL}, ${date} ${time}로 "${item.title}" 넣어놨어! 👍${warn}`,
        intent: cls.intent,
        sideEffects: ["schedule_add"],
        ...(conflicts.length ? { pending: { type: "reschedule", conflict: conflicts[0], newItem: item } } : {}),
      };
    }
    case "schedule_edit": {
      const dt = parseRelativeDateTime(slotText, now);
      if (!dt) return { reply: `${USER_CALL}, 몇 시로 바꿀까? 새 날짜·시간을 알려줘!`, intent: cls.intent, needsInfo: true };
      const [date, time] = dt.split(" ");
      // 매칭 대상: "아까 그 일정" 참조 우선, 없으면 제목 키워드.
      const ref = resolveRef(slotText);
      const matcher = (ref?.kind === "schedule" && ref.key) ? ref.key : cleanTitle(slotText);
      const updated = store.updateSchedule(matcher, { date, time });
      if (!updated) return { reply: `${USER_CALL}, 바꿀 일정을 못 찾겠어. 어떤 일정이야?`, intent: cls.intent };
      mem.setLastRef({ kind: "schedule", key: updated.title, date, time }, now);
      return { reply: `${USER_CALL}, "${updated.title}" ${date} ${time}로 옮겼어! 👍`, intent: cls.intent, sideEffects: ["schedule_edit"] };
    }
    case "schedule_list": {
      const today = store.todayKst(now);
      // "언제 비어?" → 빈 시간대
      if (/언제\s*비|빈\s*시간|비는\s*시간|시간\s*돼|언제\s*돼/.test(slotText)) {
        const tmr = store.epochToKst(store.kstToEpoch(`${today} 00:00`) + 86400000).slice(0, 10);
        const isTmr = /내일/.test(slotText);
        const targetDate = isTmr ? tmr : today;
        const slots = store.findFreeSlots({ date: targetDate });
        const when = isTmr ? "내일" : "오늘";
        if (!slots.length) return { reply: `${USER_CALL}, ${when}은 꽉 찼어 😵`, intent: cls.intent };
        const lines = slots.map((s) => `· ${s.start}~${s.end} (${fmtDur(s.minutes)})`);
        return { reply: `${USER_CALL}, ${when} 비는 시간! ⏳\n${lines.join("\n")}`, intent: cls.intent };
      }
      const list = store.listSchedule({ from: today });
      if (!list.length) return { reply: `${USER_CALL}, 다가오는 일정 없어. 여유롭네 ☕`, intent: cls.intent };
      const lines = list.slice(0, 10).map((s) => `· ${s.date} ${s.time}  ${s.title}${s.place ? ` @${s.place}` : ""}`);
      return { reply: `${USER_CALL} 일정이야!\n${lines.join("\n")}`, intent: cls.intent };
    }

    case "reminder_add": {
      const dt = parseRelativeDateTime(slotText, now);
      if (!dt) return { reply: `${USER_CALL}, 언제 알려줄까? 시간을 알려주면 딱 맞춰 챙길게 ⏰`, intent: cls.intent, needsInfo: true };
      const repeat = /매일/.test(slotText) ? "매일" : /매주/.test(slotText) ? "매주" : /매월|매달/.test(slotText) ? "매월" : null;
      const body = cleanTitle(slotText);
      const item = store.addReminder({ datetime: dt, text: body, repeat });
      mem.setLastRef({ kind: "reminder", key: item.text, datetime: dt }, now);
      return { reply: `${USER_CALL}, ${dt}에 "${item.text}" 알려줄게! 까먹지마~ ⏰${repeat ? ` (${repeat} 반복)` : ""}`, intent: cls.intent, sideEffects: ["reminder_add"] };
    }
    case "reminder_list": {
      const list = store.listReminders();
      if (!list.length) return { reply: `${USER_CALL}, 챙길 리마인더 없어!`, intent: cls.intent };
      const lines = list.slice(0, 10).map((r) => `· ${r.datetime}  ${r.text}${r.repeat ? ` (${r.repeat})` : ""}`);
      return { reply: `${USER_CALL}, 챙길 거 정리했어!\n${lines.join("\n")}`, intent: cls.intent };
    }

    case "memory_add": {
      const body = cleanMemoryText(slotText);
      if (!body) return { reply: `${USER_CALL}, 뭘 기억할까? 한 번 더 말해줘!`, intent: cls.intent };
      const item = mem.addMemory({ text: body }, now);
      return { reply: `${USER_CALL}, 기억해둘게! 📌 "${item.text}"`, intent: cls.intent, sideEffects: ["memory_add"] };
    }
    case "memory_list": {
      const list = mem.listMemory();
      if (!list.length) return { reply: `${USER_CALL}, 아직 기억해둔 거 없어!`, intent: cls.intent };
      const lines = list.map((m, i) => `${i + 1}. ${m.text}`);
      return { reply: `${USER_CALL}, 내가 기억하는 거야 🧠\n${lines.join("\n")}`, intent: cls.intent };
    }
    case "memory_forget": {
      const n = mem.removeMemory(cleanMemoryText(slotText));
      return { reply: n ? `${USER_CALL}, 그거 잊었어 🫡` : `${USER_CALL}, 그건 기억에 없는데?`, intent: cls.intent, sideEffects: n ? ["memory_forget"] : [] };
    }

    case "learn_add": {
      const topic = cleanLearnTopic(slotText);
      if (!topic) return { reply: `${USER_CALL}, 무슨 주제를 공부할까? '양자컴퓨팅 공부해둬' 처럼 말해줘!`, intent: cls.intent, needsInfo: true };
      const job = learn.addTopic(topic, { now });
      return { reply: `${USER_CALL}, "${job.topic}" 이제부터 ${Math.round(job.intervalMin / 60)}시간마다 알아서 공부할게! 📚 새로 알게 된 건 하루 한 번 브리핑해줄게.`, intent: cls.intent, sideEffects: ["learn_add"] };
    }
    case "learn_run": {
      const m = cleanLearnTopic(slotText);
      const job = (m && learn.findTopic(m)) || learn.latestTopic();
      if (!job) return { reply: `${USER_CALL}, 먼저 '○○ 공부해둬'로 주제부터 정해줘! 그럼 지금 바로 한 번 쭉 봐줄게.`, intent: cls.intent, needsInfo: true };
      const res = await learn.runLearnCycle(job, { now, deps });
      if (!res.ok) return { reply: `${USER_CALL}, "${job.topic}" 공부하다 막혔어 😢 잠깐 뒤에 다시 시켜줘.`, intent: cls.intent };
      if (!res.newFacts.length) return { reply: `${USER_CALL}, "${job.topic}" 방금 쭉 봤는데 새로 건질 건 없었어! 이미 잘 알고 있나봐 😎`, intent: cls.intent };
      const lines = res.newFacts.slice(0, 8).map((f) => `· ${f}`);
      const forgot = res.pruned.length ? `\n(낡은 정보 ${res.pruned.length}개는 정리했어)` : "";
      return { reply: `${USER_CALL}, "${job.topic}" 지금 쭉 공부했어! 📚 새로 알게 된 거:\n${lines.join("\n")}${forgot}`, intent: cls.intent, sideEffects: ["learn_run"] };
    }
    case "learn_list": {
      const jobs = learn.listTopics();
      if (!jobs.length) return { reply: `${USER_CALL}, 아직 공부 중인 주제 없어. '○○ 공부해둬' 하면 시작할게!`, intent: cls.intent };
      const lines = jobs.map((j) => `· ${j.topic} (총 ${j.totalFacts}개${j.lastStatus ? `, 최근 ${j.lastStatus}` : ""})`);
      return { reply: `${USER_CALL}, 지금 공부 중인 주제야 📚\n${lines.join("\n")}`, intent: cls.intent };
    }
    case "learn_digest": {
      const d = learn.topicDigest(cleanLearnTopic(slotText) || slotText);
      if (!d) return { reply: `${USER_CALL}, 그 주제는 아직 안 배우고 있어. '○○ 공부해둬'부터 하자!`, intent: cls.intent };
      if (!d.recent.length) return { reply: `${USER_CALL}, "${d.topic}" 시작은 했는데 아직 모은 게 없어. 곧 채워질 거야!`, intent: cls.intent };
      return { reply: `${USER_CALL}, "${d.topic}" 지금까지 배운 거야 (총 ${d.total}개) 📚\n${d.recent.map((f) => `· ${f}`).join("\n")}`, intent: cls.intent };
    }
    case "learn_stop": {
      const n = learn.removeTopic(cleanLearnTopic(slotText) || slotText);
      return { reply: n ? `${USER_CALL}, 그 주제 학습 멈췄어. 모아둔 노트는 남겨놨어!` : `${USER_CALL}, 그 주제는 공부 중이 아니었는데?`, intent: cls.intent, sideEffects: n ? ["learn_stop"] : [] };
    }

    case "skill_add": {
      const desc = cleanSkillDesc(slotText);
      const res = await skills.authorSkill(desc, { context, deps, now });
      if (!res.ok) return { reply: `${USER_CALL}, 스킬 만들다 막혔어 😢 조금 더 구체적으로 말해줄래?`, intent: cls.intent };
      return { reply: `${USER_CALL}, "${res.skill.name}" 스킬로 익혀뒀어! 🛠️ 이제 관련된 거 물으면 이 방법대로 해줄게. (트리거: ${(res.skill.triggers || []).join(", ")})`, intent: cls.intent, sideEffects: ["skill_add"] };
    }
    case "skill_list": {
      const list = skills.listSkills();
      if (!list.length) return { reply: `${USER_CALL}, 아직 익혀둔 스킬 없어. '○○ 하는 법 스킬로 만들어줘' 하면 배울게!`, intent: cls.intent };
      const lines = list.map((s) => `· ${s.name}${s.source === "auto" ? " (자동)" : ""} — ${(s.triggers || []).join(", ")}`);
      return { reply: `${USER_CALL}, 내가 익힌 스킬이야 🛠️\n${lines.join("\n")}`, intent: cls.intent };
    }
    case "skill_remove": {
      const n = skills.removeSkill(cleanSkillDesc(slotText) || slotText);
      return { reply: n ? `${USER_CALL}, 그 스킬 지웠어.` : `${USER_CALL}, 그런 스킬은 없는데?`, intent: cls.intent, sideEffects: n ? ["skill_remove"] : [] };
    }

    case "briefing":
      return { reply: buildBriefing(now), intent: cls.intent };

    case "engineer_calc": {
      const r = convert(slotText);
      return { reply: r.ok ? `${USER_CALL}, ${r.note}` : `${USER_CALL}, 그 변환은 내가 아직 못해 😅 (${r.error})`, intent: cls.intent };
    }

    case "press_publish":
      // 되돌리기 어려운 공개 작업 — 자동 실행 금지, 확인 먼저.
      return { reply: `${USER_CALL}, detail.press에 발행하는 거지? 제목/내용 확인하고 '응 올려' 하면 바로 쓸게! (실수 방지용으로 한 번 물어봐 😉)`, intent: cls.intent, needsConfirm: true };

    case "message_draft": {
      const res = await draftMessage(slotText, { now, deps: { ...deps, context } });
      return { reply: formatDraftReply(res), intent: cls.intent, needsInfo: res.needInfo, sideEffects: res.via === "claude" ? ["message_draft"] : [] };
    }
    case "engineer_rules": {
      const force = /최신|갱신|다시\s*(?:찾|확인)/.test(slotText);
      const res = await lookupRule(slotText, { now, force, deps });
      return { reply: formatRuleReply(res), intent: cls.intent, sideEffects: res.cached ? [] : ["rules_cache"] };
    }
    case "engineer_techdoc": {
      const force = /다시|새로/.test(slotText);
      const res = await summarizeDoc(slotText, { now, force, deps });
      let reply = formatTechdocReply(res);
      if (/할\s*일|투두|todo/i.test(slotText) && res.액션아이템?.length) {
        const n = pushActionItemsToTodo(res, { addTodo: store.addTodo });
        reply += `\n\n📋 액션아이템 ${n}개 할 일에 넣었어!`;
      } else if (res.액션아이템?.length) {
        reply += `\n\n📋 "할 일로 넣어줘" 하면 액션아이템 ${res.액션아이템.length}개 옮길게!`;
      }
      return { reply, intent: cls.intent, pending: { type: "techdoc_actions", items: res.액션아이템 } };
    }
    case "youtube_summary": {
      const force = /다시|새로/.test(slotText);
      const res = await summarizeVideo(slotText, { now, force, deps });
      let reply = formatYoutubeReply(res);
      if (/할\s*일|투두|todo/i.test(slotText) && res.액션아이템?.length) {
        const n = pushVideoActionsToTodo(res, { addTodo: store.addTodo });
        reply += `\n\n📋 액션아이템 ${n}개 할 일에 넣었어!`;
      } else if (res.액션아이템?.length) {
        reply += `\n\n📋 "할 일로 넣어줘" 하면 액션아이템 ${res.액션아이템.length}개 옮길게!`;
      }
      return { reply, intent: cls.intent, pending: { type: "youtube_actions", items: res.액션아이템 } };
    }
    case "web_link_summary": {
      const force = /다시|새로/.test(slotText);
      const res = await summarizeLink(slotText, { now, force, deps });
      let reply = formatWebReachReply(res);
      if (/할\s*일|투두|todo/i.test(slotText) && res.액션아이템?.length) {
        const n = pushLinkActionsToTodo(res, { addTodo: store.addTodo });
        reply += `\n\n📋 액션아이템 ${n}개 할 일에 넣었어!`;
      } else if (res.액션아이템?.length) {
        reply += `\n\n📋 "할 일로 넣어줘" 하면 액션아이템 ${res.액션아이템.length}개 옮길게!`;
      }
      return { reply, intent: cls.intent, pending: { type: "weblink_actions", items: res.액션아이템 } };
    }
    case "ai_brief":
      return { reply: await buildAiBrief({ deps }), intent: cls.intent };

    case "stock_quote":
      return { reply: await handleStockQuery(slotText, { deps }), intent: cls.intent };

    case "smalltalk":
    case "unknown":
    default: {
      // claude 에게 한준호 톤으로 위임 (맥락 + 익혀둔 스킬 주입).
      const ctxBlock = context ? `참고 맥락:\n${context}\n\n` : "";
      let skillBlock = "";
      try { const s = skills.injectForPrompt(slotText, { now }); if (s) skillBlock = `${s}\n\n`; } catch { /* 무시 */ }
      const prompt = `${HANJUNHO_TONE}\n\n${ctxBlock}${skillBlock}${USER_CALL}의 메시지: "${slotText}"\n${USER_CALL}에게 보낼 답변만 출력해.`;
      const r = await runText(prompt);
      const reply = r.ok && r.out ? r.out : `${USER_CALL}, 미안 지금 그건 바로 답을 못 만들겠어. 다시 말해줄래?`;
      return { reply, intent: cls.intent, via: cls.via };
    }
  }
}

// ── 긴급도 점수: 우선순위 + 마감 기울기 ───────────────────────
export function scoreUrgency(item, kind, today) {
  let s = item.priority === "높음" ? 30 : item.priority === "중간" ? 15 : 5;
  if (kind === "todo" && item.due) {
    if (item.due < today) s += 100;          // 마감 지남
    else if (item.due === today) s += 50;     // 오늘 마감
    else {
      const days = Math.round((store.kstToEpoch(`${item.due} 00:00`) - store.kstToEpoch(`${today} 00:00`)) / 86400000);
      if (days === 1) s += 25; else if (days <= 3) s += 10;
    }
  }
  return s;
}

// ── 선제성 입력: 급한 것/오늘 마감/임박/충돌 한 번에 ───────────
export function urgentItems(now = new Date()) {
  const today = store.todayKst(now);
  const todos = store.listTodos();
  const overdue = todos.filter((t) => t.due && t.due < today);
  const dueToday = todos.filter((t) => t.due === today);
  const upcoming = store.listSchedule({ from: today }); // 오늘 이후 일정 한 번만 읽어 재사용
  const sched = upcoming.filter((s) => s.date === today);
  const soon = sched.filter((s) => {
    const diff = store.kstToEpoch(`${today} ${s.time}`) - now.getTime();
    return diff >= 0 && diff <= 2 * 3600000; // 2시간 내
  });
  // 충돌: 다가오는 일정 중 같은 날·시각 2개 이상
  const groups = {};
  for (const s of upcoming) {
    const k = `${s.date} ${s.time}`;
    (groups[k] ||= []).push(s.title);
  }
  const conflicts = Object.entries(groups).filter(([, v]) => v.length > 1)
    .map(([key, titles]) => ({ key, count: titles.length, titles }));
  return { today, todos, overdue, dueToday, sched, soon, conflicts };
}

// ── 일일 브리핑: 긴급도 가중 합성 ─────────────────────────────
export function buildBriefing(now = new Date()) {
  const { today, todos, overdue, dueToday, sched, soon } = urgentItems(now);
  const rems = store.listReminders().filter((r) => r.datetime.slice(0, 10) === today);

  const L = [`${USER_CALL} 오늘 브리핑! ☕ (${today})`];
  const hot = [
    ...overdue.map((t) => `${t.text}(마감 지남 ${t.due})`),
    ...dueToday.map((t) => `${t.text}(오늘 마감)`),
  ];
  if (hot.length) L.push(`🔥 급한 거: ${hot.join(", ")}`);
  L.push(sched.length
    ? `📅 오늘 일정: ${sched.map((s) => `${s.time} ${s.title}${soon.includes(s) ? " ⏰곧" : ""}`).join(", ")}`
    : "📅 오늘 일정: 없음");
  const others = todos.filter((t) => !overdue.includes(t) && !dueToday.includes(t)).slice(0, 3);
  if (others.length) L.push(`📝 할 일: ${others.map((t) => t.text + (t.due ? `(마감 ${t.due})` : "")).join(", ")}`);
  else if (!hot.length) L.push("📝 할 일: 없음");
  if (rems.length) L.push(`⏰ 챙길 거: ${rems.map((r) => `${r.datetime.slice(11)} ${r.text}`).join(", ")}`);
  const first = overdue[0]?.text || dueToday[0]?.text || sched[0]?.title || others[0]?.text || rems[0]?.text;
  if (first) L.push(`👉 먼저 "${first}"부터 챙기면 좋을 듯!`);
  return L.join("\n");
}

// ── 도우미 ────────────────────────────────────────────────────
// 맥락 블록 빌드(실패해도 빈 문자열 → 봇/CLI 안 깨짐).
function safeContext(opts) {
  try { return mem.buildContextBlock(opts); } catch { return ""; }
}
// "그거/아까/방금/그 일정" 등 지시어 → 직전에 다룬 항목 포인터.
const REF_RE = /(그거|그\s*일정|그\s*약속|그\s*할\s*일|그\s*리마인더|아까|방금)/;
function resolveRef(slotText) {
  if (!REF_RE.test(slotText)) return null;
  return mem.getLastRef();
}
// 애매할 때 한준호 톤으로 되묻기. claude clarify 우선, 없으면 후보로 조립.
function hanjunhoClarify(cls) {
  if (cls.clarify) return `${USER_CALL}, ${cls.clarify}`;
  const marks = ["①", "②", "③"];
  const cands = (cls.candidates || []).map(labelOf).filter(Boolean).slice(0, 3);
  if (cands.length >= 2) return `${USER_CALL}, 이거 ${cands.map((c, i) => `${marks[i]} ${c}`).join(" ")} 중 뭐야?`;
  return `${USER_CALL}, 무슨 뜻인지 좀만 더 자세히 말해줄래?`;
}
export function labelOf(intent) {
  const M = {
    schedule_add: "일정 추가", schedule_edit: "일정 변경", schedule_list: "일정 조회",
    todo_add: "할 일 추가", todo_list: "할 일 조회", todo_done: "할 일 완료",
    reminder_add: "리마인더", briefing: "브리핑", message_draft: "메시지 초안",
    press_publish: "발행", engineer_rules: "규격 조회", engineer_techdoc: "문서 요약", youtube_summary: "영상 요약",
    web_link_summary: "웹링크 요약",
    ai_brief: "AI 브리핑", stock_quote: "주가 조회", memory_add: "기억해두기", memory_list: "기억 조회",
  };
  return M[intent] || null;
}
// 분 → "X시간 Y분"
function fmtDur(mins) {
  const h = Math.floor(mins / 60), m = mins % 60;
  return (h ? `${h}시간` : "") + (m ? `${m}분` : (h ? "" : "0분"));
}
// 스킬 설명 추출: 스킬 명령어를 걷어내고 '무엇을 익힐지'만 남긴다.
function cleanSkillDesc(s) {
  return s
    .replace(/(?:이거|방금\s*거|방금|그거|이걸)/g, "")
    .replace(/스킬\s*(?:로|을)?\s*(?:만들어줘|만들어|추가해줘|추가|저장해줘|저장|작성해줘|작성|익혀둬|익혀)?/g, "")
    .replace(/(?:하는\s*법|방법)/g, "")
    .replace(/(?:지워줘|지워|삭제해줘|삭제|제거|빼줘|빼)/g, "")
    .replace(/\s+/g, " ").trim();
}
// 학습 주제 추출: 공부/학습 관련 명령어를 걷어내고 주제만 남긴다.
function cleanLearnTopic(s) {
  return s
    .replace(/(?:지금|바로|당장|한\s*번|쭉|먼저|일단|다시|좀|이제|꾸준히|계속)/g, "")
    .replace(/(?:그만|중단|멈춰|중지)/g, "")
    .replace(/(?:공부|학습|리서치|조사)(?:\s*(?:해둬|해놔|해놓|해줘|시작|중인|중|한\s*다음|하고|해서|해|하자))?/g, "")
    .replace(/(?:뭐|무슨|무엇|얼마나)/g, "")
    .replace(/(?:배웠어|배웠|배운\s*거|배운\s*내용|배워둬|배워|배우기|배우는|배우고)/g, "")
    .replace(/(?:정리|현황|상태|내용|브리핑|보여줘|보여|목록|리스트|보고(?:해줘|해)?|결과|알려줘|알려|설명해줘|설명)/g, "")
    .replace(/(?:오늘|지금까지|그동안|한\s*거|한\s*것|그거|것)/g, "")
    .replace(/(?:하는\s*법|하는\s*방법|방법|하자)/g, "")
    .replace(/(?:파\s*봐|파고\s*들어)/g, "")
    .replace(/\s+/g, " ").trim();
}
// 기억 추가/삭제용: 명령 동사를 걷어내고 사실만 남긴다(보수적으로).
function cleanMemoryText(s) {
  return s
    .replace(/(?:기억하고\s*있어|기억해둬|기억해줘|기억해|외워둬|메모해둬|메모해)/g, "")
    .replace(/(?:기억\s*(?:지워|삭제)(?:줘)?|잊어버려|잊어줘|잊어|그거)/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
function stripCmd(s, re) { return s.replace(re, "").trim(); }
function cleanTitle(s) {
  // 시간·명령어 표현을 걷어내 일정/리마인더 제목만 남긴다(완벽하진 않아도 충분).
  return s
    .replace(/\d{4}-\d{2}-\d{2}/g, "")
    .replace(/(오전|오후|아침|점심|정오|저녁|밤|낮|자정)?\s*\d{1,2}\s*시\s*(?:\d{1,2}\s*분|반)?/g, "")
    .replace(/\d+\s*(?:분|시간|일|주)\s*(?:뒤|후|있다)/g, "")
    .replace(/(다음\s*주|담주|이번\s*주|내일|모레|글피|오늘|이따|담날)/g, "")
    .replace(/[월화수목금토일]요일/g, "")
    .replace(/(?:매월|매달)?\s*\d{1,2}\s*일/g, "")
    .replace(/(?:일정|약속|스케줄|리마인더)?\s*(?:잡아줘|잡아|추가|넣어줘|넣어|등록|알려줘|챙겨줘|챙겨|하라고|라고|해줘|걸어줘|걸어)/g, "")
    .replace(/매일|매주|매월|매달/g, "")
    .replace(/\s*에\s+/g, " ") // "6시에 전화" → "전화" 류 조사 정리
    .replace(/\s+/g, " ")
    .trim() || "(제목 없음)";
}
function helpText() {
  return [
    `${USER_CALL}! 나 ${BOT_NAME}야 🤙 이런 거 시켜줘:`,
    "· 할 일: \"우유 사기 할 일에 추가\" / \"남은 할 일 보여줘\" / \"우유 사기 끝냈어\"",
    "· 일정: \"내일 2시 치과 일정 잡아줘\" / \"오늘 일정 뭐 있어\"",
    "· 리마인더: \"이따 6시에 전화하라고 알려줘\" / \"매일 9시 약 먹기 알려줘\"",
    "· 브리핑: \"오늘 브리핑\" / \"요약해줘\"",
    "· 메시지 초안 / 단위변환(\"12노트 m/s로\") / AI 브리핑 / 선급·규격 질문",
    "· 유튜브 링크 던지면 내용 요약: \"https://youtu.be/... 요약해줘\"",
    "· 일반 웹링크(뉴스/블로그/GitHub/Reddit/RSS)도 링크 던지면 내용 요약해줘",
    "· 발행: \"이 내용 detail.press에 올려줘\" (올리기 전 한 번 확인할게)",
  ].join("\n");
}
