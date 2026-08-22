// 메시지 초안 엔진 — 받는 사람/채널/톤을 파악해 초안 2개를 만든다.
// claude 로 다듬되, 실패/오프라인이면 템플릿 스켈레톤으로 폴백(항상 최소 1개 반환).
// 외부 의존성 0 — claude 는 주입(deps.runJson) 가능.
import { runClaudeJson } from "./claude-agent.js";
import { HANJUNHO_TONE } from "./secretary-brain.js";
import { USER_CALL } from "./config.js";

// 톤별 스켈레톤(순수 데이터). [빈칸]은 claude 실패 시 그대로 남겨 형이 채우게.
export const TEMPLATES = {
  formal: { label: "정중", skeleton: "안녕하세요 [상대]님, 태형입니다.\n[용건]\n감사합니다." },
  casual: { label: "가볍게", skeleton: "[상대]야, [용건] ㅎㅎ" },
  apology: { label: "사과", skeleton: "[상대]님, [사유]로 [문제]가 생겼습니다. 죄송합니다. [대안]." },
  decline: { label: "정중한 거절", skeleton: "[상대]님, 제안 감사합니다. 다만 [사유]로 이번엔 어렵겠습니다." },
  reschedule: { label: "일정 변경", skeleton: "[상대]님, [기존일정] 건 [사유]로 [새일정]으로 조정 가능할까요?" },
  thanks: { label: "감사", skeleton: "[상대]님, [내용] 정말 감사합니다." },
};
const CHANNELS = {
  kakao: { label: "카톡", subject: false },
  sms: { label: "문자", subject: false },
  email: { label: "메일", subject: true },
  dm: { label: "DM", subject: false },
};

// 결정적 슬롯 추출(no claude). 반환: {recipient, channel, tone, purpose, raw}
export function parseMessageRequest(text) {
  const t = (text || "").trim();
  let channel = "kakao";
  if (/메일|이메일|email/i.test(t)) channel = "email";
  else if (/문자|sms/i.test(t)) channel = "sms";
  else if (/\bdm\b|디엠|디알엠/i.test(t)) channel = "dm";
  else if (/카톡|카카오/i.test(t)) channel = "kakao";

  let tone = null;
  if (/사과|죄송|미안/.test(t)) tone = "apology";
  else if (/거절|사양|어렵다고/.test(t)) tone = "decline";
  else if (/감사|고맙/.test(t)) tone = "thanks";
  else if (/정중|격식|공손/.test(t)) tone = "formal";
  else if (/짧게|가볍게|편하게|캐주얼/.test(t)) tone = "casual";

  let recipient = null;
  const rm = t.match(/(상사|팀장|부장|과장|대표|거래처|고객|교수님?|선배|후배|친구|가족|어머니|아버지|와이프|아내)/);
  if (rm) recipient = rm[1];

  return { recipient, channel, tone, purpose: t, raw: t };
}

// claude 프롬프트 조립(테스트에서 직접 검증 가능하게 export).
export function buildDraftPrompt({ recipient, channel, tone, purpose, context, prefs }) {
  const ch = CHANNELS[channel] || CHANNELS.kakao;
  const lines = [HANJUNHO_TONE, ""];
  if (context) lines.push(`참고 맥락:\n${context}`, "");
  if (prefs) lines.push(`이 사람한테는 보통 이렇게: ${prefs}`, "");
  lines.push(
    `${USER_CALL} 대신 ${ch.label} 메시지 초안을 써줘.`,
    `받는 사람: ${recipient || "(불명 — 일반적 톤)"} / 톤: ${tone ? (TEMPLATES[tone]?.label || tone) : "상황에 맞게"}`,
    `용건: ${purpose}`,
    `서로 다른 톤/길이의 초안 2개를 만들어.${ch.subject ? " 메일이니 각 초안에 subject(제목)도 넣어." : ""}`,
    `JSON만 출력: {"variants":[{"label":"","${ch.subject ? "subject\":\"\"," : ""}"body":""}]}`,
  );
  return lines.join("\n");
}

// 메인. 반환: {ok, variants:[{label,subject?,body}], recipient, channel, purpose, needInfo, via}
export async function draftMessage(text, { now = new Date(), deps = {} } = {}) {
  const runJson = deps.runJson || runClaudeJson;
  const req = parseMessageRequest(text);
  const ch = CHANNELS[req.channel] || CHANNELS.kakao;
  const needInfo = !req.recipient && req.purpose.replace(/[^가-힣a-z0-9]/gi, "").length < 6;

  // 메모리 훅(있으면): 이 상대한테 보통 어떤 톤/표현인지.
  let prefs = null;
  try {
    if (deps.getPreferences && req.recipient) prefs = await deps.getPreferences(req.recipient);
  } catch { /* 무시 */ }

  const prompt = buildDraftPrompt({ ...req, context: deps.context, prefs });
  const r = await runJson(prompt, { timeoutMs: deps.timeoutMs });
  if (r.ok && Array.isArray(r.data?.variants) && r.data.variants.length) {
    const variants = r.data.variants.slice(0, 3).map((v) => ({
      label: v.label || "초안",
      ...(ch.subject && v.subject ? { subject: v.subject } : {}),
      body: v.body || "",
    })).filter((v) => v.body);
    if (variants.length) return { ok: true, variants, recipient: req.recipient, channel: req.channel, purpose: req.purpose, needInfo, via: "claude" };
  }
  // 폴백: 톤 스켈레톤(+대안 1개) 채우기.
  return { ok: true, variants: fallbackVariants(req), recipient: req.recipient, channel: req.channel, purpose: req.purpose, needInfo, via: "template" };
}

function fallbackVariants(req) {
  const primary = req.tone || "formal";
  const alt = primary === "formal" ? "casual" : "formal";
  const fill = (tone) => {
    const tpl = TEMPLATES[tone] || TEMPLATES.formal;
    const body = tpl.skeleton
      .replace(/\[상대\]/g, req.recipient || "[상대]")
      .replace(/\[용건\]/g, req.purpose || "[용건]");
    return { label: tpl.label, body };
  };
  return [fill(primary), fill(alt)];
}

// 일정 충돌 → 양해/조정 메시지(크로스스킬에서 호출).
export async function draftReschedule(conflict, newItem, { now = new Date(), deps = {} } = {}) {
  const purpose = `"${conflict.title}" 일정이 ${newItem.date} ${newItem.time} "${newItem.title}"와 겹쳐서 조정 부탁`;
  return draftMessage(`거래처에 정중하게 일정 변경 메일: ${purpose}`, { now, deps });
}

// 한준호 톤 출력.
export function formatDraftReply(res) {
  if (res.needInfo) return `${USER_CALL}, 누구한테 무슨 내용으로 보낼지 한 줄만 더 알려줘! 바로 써줄게 ✍️`;
  const head = `${USER_CALL}, ${res.variants.length}개 써봤어 👇`;
  const blocks = res.variants.map((v) => {
    const subj = v.subject ? `(제목) ${v.subject}\n` : "";
    return `[${v.label}]\n${subj}${v.body}`;
  });
  const tail = res.via === "template" ? "\n\n(엔진이 잠깐 안 돼서 틀만 잡았어 — [빈칸]만 채우면 돼!)" : "";
  return `${head}\n\n${blocks.join("\n\n")}${tail}`;
}
