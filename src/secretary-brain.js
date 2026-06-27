// 비서 두뇌 — 자연어 → 의도 분류 → secretary-store 호출 → 한준호 톤 응답.
// 텔레그램 봇과 CLI 가 공유한다. claude 호출은 주입 가능(테스트 용이).
import * as store from "./secretary-store.js";
import { runClaudeText, runClaudeJson } from "./claude-agent.js";
import { convert, looksLikeCalc } from "./engineer-calc.js";

// 한준호 페르소나(프롬프트 주입용 요약). CLAUDE.md 와 일관.
export const HANJUNHO_TONE = [
  "너는 '한준호', 태형 형의 동생 같은 개인 비서야.",
  "형을 '형'이라 부르고, 다정한 반말로 짧고 따뜻하게. 딱딱한 존댓말 금지.",
  "핵심부터 말하고, 이모지는 가끔만. 모르면 모른다고 솔직히.",
].join(" ");

// ── 의도 분류 (키워드 1차 + claude fallback) ───────────────────
// 순서 = 우선순위. 위에서부터 첫 매칭.
// 순서 = 우선순위. 액션이 명확한 의도(일정 잡아/할일 추가)를 도메인 조회보다 위에 둔다.
// 단 reminder_add("알려줘")는 도메인 조회("선급 규격 알려줘")와 겹치므로 도메인 아래에 둔다.
const RULES = [
  ["help", /^\/(start|help)\b|도움말|뭐\s*할\s*수\s*있/i],
  ["todo_done", /(?:끝냈|완료(?:했|함)|다\s*했|처리했)/],
  ["todo_add", /(?:할\s*일|투두|todo).*(?:추가|넣|적|등록)|(?:할\s*일에|투두에)/i],
  ["todo_list", /(?:할\s*일|투두|남은\s*일|뭐\s*해야).*(?:보여|목록|리스트|뭐|남)|남은\s*거|할\s*일\s*뭐/i],
  ["schedule_add", /(?:일정|약속|스케줄).*(?:잡아|추가|넣|등록)|(?:잡아줘|약속\s*있어)/],
  ["schedule_list", /(?:오늘|내일|이번\s*주|이번주).*(?:일정|뭐\s*있|뭐있)|일정\s*(?:보여|뭐|알려)|언제\s*비/],
  ["ai_brief", /ai\s*브리핑|arxiv|아카이브|논문\s*(?:브리핑|동향|요약)|ai\s*(?:동향|트렌드|뉴스|소식)/i],
  ["engineer_rules", /선급|IMO|IACS|SOLAS|MARPOL|class\s*rule|규격|규정|선급규칙/i],
  ["engineer_techdoc", /(?:기술\s*문서|논문|회의록|pdf|문서)\s*(?:요약|정리|분석)|요약해.*(?:논문|문서)/i],
  ["reminder_add", /(?:알려줘|까먹지|리마인드|리마인더|챙겨|하라고\s*해)/],
  ["reminder_list", /(?:뭐\s*챙|챙길\s*거|리마인더\s*(?:목록|보여|뭐))/],
  ["briefing", /브리핑|요약|정리해|세\s*줄|오늘\s*뭐\s*있어/],
  ["message_draft", /(?:메시지|카톡|문자|메일|이메일|dm).*(?:써|초안|보내|작성)|(?:답장|회신)\s*(?:써|해)/i],
  ["press_publish", /(?:기사|글)\s*(?:써|올|발행|작성)|발행해|포스팅|쿠팡.*(?:글|소개|올)|detail\.press/i],
];

// 반환: { intent, slots, confidence, via }
export async function classifyIntent(text, deps = {}) {
  const runJson = deps.runJson || runClaudeJson;
  const t = (text || "").trim();
  if (!t) return { intent: "unknown", slots: {}, confidence: 0, via: "empty" };

  // 단위변환은 숫자+단위 패턴이면 즉시(결정적).
  if (looksLikeCalc(t)) return { intent: "engineer_calc", slots: { text: t }, confidence: 0.9, via: "keyword" };

  const hits = RULES.filter(([, re]) => re.test(t));
  if (hits.length === 1) return { intent: hits[0][0], slots: { text: t }, confidence: 0.85, via: "keyword" };
  if (hits.length > 1) {
    // 모호: 첫 규칙 우선이되 confidence 낮춤 → 필요시 호출부가 claude 재확인.
    return { intent: hits[0][0], slots: { text: t }, confidence: 0.5, via: "keyword-multi", candidates: hits.map((h) => h[0]) };
  }

  // 키워드 미스 → claude fallback (옵션). deps.useClaude=false 면 unknown.
  if (deps.useClaude === false) return { intent: "unknown", slots: { text: t }, confidence: 0, via: "keyword-miss" };
  const enums = ["schedule_add","schedule_list","todo_add","todo_list","todo_done","reminder_add","reminder_list","briefing","message_draft","press_publish","engineer_calc","engineer_techdoc","engineer_rules","ai_brief","smalltalk","unknown"];
  const prompt = `다음 한국어 메시지의 의도를 분류해 JSON만 출력해.\n의도 후보: ${enums.join(", ")}\n메시지: "${t}"\n출력 형식: {"intent":"<후보 중 하나>","slots":{}}`;
  const r = await runJson(prompt);
  if (r.ok && r.data?.intent && enums.includes(r.data.intent)) {
    return { intent: r.data.intent, slots: { text: t, ...(r.data.slots || {}) }, confidence: 0.7, via: "claude" };
  }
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
  const todayStr = store.todayKst(now);
  let baseEpoch = store.kstToEpoch(`${todayStr} 00:00`);
  if (/모레/.test(t)) baseEpoch += 2 * 86400000;
  else if (/내일|담날/.test(t)) baseEpoch += 86400000;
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
  const runText = deps.runText || runClaudeText;
  const cls = await classifyIntent(text, deps);
  const slotText = cls.slots.text || text;

  switch (cls.intent) {
    case "help":
      return { reply: helpText(), intent: cls.intent };

    case "todo_add": {
      const body = stripCmd(slotText, /(?:할\s*일에?|투두에?|todo)\s*/i).replace(/(?:추가|넣어줘|넣어|적어줘|적어|등록)\s*해?줘?/g, "").trim();
      const item = store.addTodo({ text: body || slotText });
      return { reply: `형, 할 일에 넣어놨어 ✅ "${item.text}"`, intent: cls.intent, sideEffects: ["todo_add"] };
    }
    case "todo_list": {
      const list = store.listTodos();
      if (!list.length) return { reply: "형, 지금 남은 할 일 없어! 깔끔하네 😎", intent: cls.intent };
      const lines = list.slice(0, 10).map((t2, i) => `${i + 1}. ${t2.text}${t2.due ? ` (마감 ${t2.due})` : ""}`);
      return { reply: `형, 남은 거 ${list.length}개야. 마감 가까운 순으로!\n${lines.join("\n")}`, intent: cls.intent };
    }
    case "todo_done": {
      const body = slotText.replace(/(?:끝냈어|끝냈|완료했어|완료|다\s*했어|처리했어)\s*/g, "").trim();
      const done = store.completeTodo(body || ((it) => !it.done));
      return done
        ? { reply: `오 형 "${done.text}" 끝냈구나! 잘했어 👏`, intent: cls.intent, sideEffects: ["todo_done"] }
        : { reply: "형, 그 할 일을 못 찾겠어. 정확히 뭐였지?", intent: cls.intent };
    }

    case "schedule_add": {
      const dt = parseRelativeDateTime(slotText, now);
      if (!dt) return { reply: "형, 언제로 잡을까? 날짜·시간을 알려주면 바로 넣을게!", intent: cls.intent, needsInfo: true };
      const [date, time] = dt.split(" ");
      const title = cleanTitle(slotText);
      const conflicts = store.findScheduleConflicts({ date, time });
      const item = store.addSchedule({ date, time, title });
      const warn = conflicts.length ? `\n⚠️ 형 그 시간 "${conflicts[0].title}"랑 겹쳐!` : "";
      return { reply: `형, ${date} ${time}로 "${item.title}" 넣어놨어! 👍${warn}`, intent: cls.intent, sideEffects: ["schedule_add"] };
    }
    case "schedule_list": {
      const today = store.todayKst(now);
      const list = store.listSchedule({ from: today });
      if (!list.length) return { reply: "형, 다가오는 일정 없어. 여유롭네 ☕", intent: cls.intent };
      const lines = list.slice(0, 10).map((s) => `· ${s.date} ${s.time}  ${s.title}${s.place ? ` @${s.place}` : ""}`);
      return { reply: `형 일정이야!\n${lines.join("\n")}`, intent: cls.intent };
    }

    case "reminder_add": {
      const dt = parseRelativeDateTime(slotText, now);
      if (!dt) return { reply: "형, 언제 알려줄까? 시간을 알려주면 딱 맞춰 챙길게 ⏰", intent: cls.intent, needsInfo: true };
      const repeat = /매일/.test(slotText) ? "매일" : /매주/.test(slotText) ? "매주" : null;
      const body = cleanTitle(slotText);
      const item = store.addReminder({ datetime: dt, text: body, repeat });
      return { reply: `형, ${dt}에 "${item.text}" 알려줄게! 까먹지마~ ⏰${repeat ? ` (${repeat} 반복)` : ""}`, intent: cls.intent, sideEffects: ["reminder_add"] };
    }
    case "reminder_list": {
      const list = store.listReminders();
      if (!list.length) return { reply: "형, 챙길 리마인더 없어!", intent: cls.intent };
      const lines = list.slice(0, 10).map((r) => `· ${r.datetime}  ${r.text}${r.repeat ? ` (${r.repeat})` : ""}`);
      return { reply: `형, 챙길 거 정리했어!\n${lines.join("\n")}`, intent: cls.intent };
    }

    case "briefing":
      return { reply: buildBriefing(now), intent: cls.intent };

    case "engineer_calc": {
      const r = convert(slotText);
      return { reply: r.ok ? `형, ${r.note}` : `형, 그 변환은 내가 아직 못해 😅 (${r.error})`, intent: cls.intent };
    }

    case "press_publish":
      // 되돌리기 어려운 공개 작업 — 자동 실행 금지, 확인 먼저.
      return { reply: "형, detail.press에 발행하는 거지? 제목/내용 확인하고 '응 올려' 하면 바로 쓸게! (실수 방지용으로 한 번 물어봐 😉)", intent: cls.intent, needsConfirm: true };

    case "message_draft":
    case "engineer_techdoc":
    case "engineer_rules":
    case "ai_brief":
    case "smalltalk":
    case "unknown":
    default: {
      // claude 에게 한준호 톤으로 위임 (도메인 프롬프트 주입).
      const prompt = `${HANJUNHO_TONE}\n\n형의 메시지: "${slotText}"\n${domainHint(cls.intent)}\n형에게 보낼 답변만 출력해.`;
      const r = await runText(prompt);
      const reply = r.ok && r.out ? r.out : "형, 미안 지금 그건 바로 답을 못 만들겠어. 다시 말해줄래?";
      return { reply, intent: cls.intent, via: cls.via };
    }
  }
}

function domainHint(intent) {
  switch (intent) {
    case "message_draft": return "형 대신 보낼 메시지 초안을 자연스럽게 써줘. 받는 사람/상황이 불명확하면 짧게 되물어.";
    case "engineer_techdoc": return "조선/엔지니어링 기술문서·논문 요약 요청이야. 필요하면 WebFetch/WebSearch로 확인하고, 핵심·수식·결론·한계를 짚어줘. 모르면 추측 말고 그렇게 말해.";
    case "engineer_rules": return "선급(ABS/DNV/LR/KR)·IMO(SOLAS/MARPOL)·IACS(UR/UI) 규격 질문이야. WebSearch/WebFetch로 최신·정확히 확인하고 출처를 밝혀. 불확실하면 단정 금지.";
    case "ai_brief": return "AI 트렌드/논문 관련이야. 최신 동향을 핵심만 간추려 줘.";
    default: return "";
  }
}

// ── 일일 브리핑: todo+schedule+reminders 실데이터 합성 ──────────
export function buildBriefing(now = new Date()) {
  const today = store.todayKst(now);
  const todos = store.listTodos().slice(0, 3);
  const sched = store.listSchedule({ from: today, to: today });
  const rems = store.listReminders().filter((r) => r.datetime.slice(0, 10) === today);

  const L = [`형 오늘 브리핑! ☕ (${today})`];
  L.push(todos.length
    ? `- 할 일: ${todos.map((t) => t.text + (t.due ? `(마감 ${t.due})` : "")).join(", ")}`
    : "- 할 일: 없음");
  L.push(sched.length
    ? `- 일정: ${sched.map((s) => `${s.time} ${s.title}`).join(", ")}`
    : "- 일정: 없음");
  L.push(rems.length
    ? `- 챙길 거: ${rems.map((r) => `${r.datetime.slice(11)} ${r.text}`).join(", ")}`
    : "- 챙길 거: 없음");
  const first = todos[0]?.text || sched[0]?.title || rems[0]?.text;
  if (first) L.push(`👉 먼저 "${first}"부터 챙기면 좋을 듯!`);
  return L.join("\n");
}

// ── 도우미 ────────────────────────────────────────────────────
function stripCmd(s, re) { return s.replace(re, "").trim(); }
function cleanTitle(s) {
  // 시간·명령어 표현을 걷어내 일정/리마인더 제목만 남긴다(완벽하진 않아도 충분).
  return s
    .replace(/\d{4}-\d{2}-\d{2}/g, "")
    .replace(/(오전|오후|아침|점심|정오|저녁|밤|낮|자정)?\s*\d{1,2}\s*시\s*(?:\d{1,2}\s*분|반)?/g, "")
    .replace(/(내일|모레|오늘|이따|담날|이번\s*주)/g, "")
    .replace(/\d+\s*(?:분|시간)\s*(?:뒤|후|있다)/g, "")
    .replace(/(?:일정|약속|스케줄|리마인더)?\s*(?:잡아줘|잡아|추가|넣어줘|넣어|등록|알려줘|챙겨줘|챙겨|하라고|라고|해줘|걸어줘|걸어)/g, "")
    .replace(/매일|매주/g, "")
    .replace(/\s*에\s+/g, " ") // "6시에 전화" → "전화" 류 조사 정리
    .replace(/\s+/g, " ")
    .trim() || "(제목 없음)";
}
function helpText() {
  return [
    "형! 나 한준호야 🤙 이런 거 시켜줘:",
    "· 할 일: \"우유 사기 할 일에 추가\" / \"남은 할 일 보여줘\" / \"우유 사기 끝냈어\"",
    "· 일정: \"내일 2시 치과 일정 잡아줘\" / \"오늘 일정 뭐 있어\"",
    "· 리마인더: \"이따 6시에 전화하라고 알려줘\" / \"매일 9시 약 먹기 알려줘\"",
    "· 브리핑: \"오늘 브리핑\" / \"요약해줘\"",
    "· 메시지 초안 / 단위변환(\"12노트 m/s로\") / AI 브리핑 / 선급·규격 질문",
    "· 발행: \"이 내용 detail.press에 올려줘\" (올리기 전 한 번 확인할게)",
  ].join("\n");
}
