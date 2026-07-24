// detail.press 운영 매니저 배수현 — 지면 전체의 발행 균형을 재고 손잡이를 돌린다.
//
// 왜 사람(에이전트)에게 맡기나: 발행량은 한 번 정하고 끝나는 값이 아니다. 부서가 늘면 뉴스 상한이
// 모자라고, 제휴 글이 밀려들면 지면이 상품 리뷰로 덮인다(실측 2026-07-24: 전체 124편 중 112편이 쇼핑,
// 뉴스 부서는 6개인데 하루 상한이 2편이라 한 부서가 사흘에 한 편꼴이었다).
// 사람이 그때그때 눈치채고 고치는 건 안 된다 — 지면은 매일 조금씩 기울고, 기울었다는 건 한참 뒤에 보인다.
//
// 손잡이는 두 개뿐이다. 늘리지 마라 — 돌릴 게 많아질수록 판단이 흐려진다.
//   newsDailyTarget    뉴스 부서 하루 상한(건)      — 올리면 뉴스가 늘고 클로드 호출이 는다
//   coupangCooldownMin 제휴 글 사이 쉬는 시간(분)   — 올리면 제휴 글이 준다
//
// 매니저는 이 파일(press/BALANCE.json)만 쓴다. 실행 주체(newsroom-loop·coupang-bot)가 매번 읽어 간다.
// 안전 범위는 코드가 강제한다 — 매니저가 0 이나 999 를 써 내도 clamp 되고, 한 번에 크게 못 바꾼다.
import "./config.js";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./config.js";
import { runReporter, identityOf } from "./press-agents.js";
import { say, OPS_CHANNEL } from "./slack.js";
import { notifyProgress } from "./progress.js";
import { epochToKst } from "./secretary-store.js";

export const MANAGER = "ops"; // press/agents/ops = 배수현

const pressDir = () => process.env.PRESS_DIR || join(ROOT, "press");
const balancePath = () => join(pressDir(), "BALANCE.json");

// 손잡이의 안전 범위. 매니저가 뭘 써 내든 여기서 잘린다.
// 상한을 두는 이유: newsDailyTarget 은 그대로 클로드 호출 수라 8을 넘으면 하루 사용량을 태우고,
// coupangCooldownMin 을 10 밑으로 내리면 쿠팡 API 를 두들긴다.
export const LIMITS = {
  newsDailyTarget: { min: 1, max: 8, step: 2 },
  coupangCooldownMin: { min: 10, max: 240, step: 30 },
};
export const DEFAULTS = { newsDailyTarget: 2, coupangCooldownMin: 10 };

const clamp = (v, { min, max }) => Math.max(min, Math.min(max, v));
// 한 번에 크게 못 바꾸게 한다 — 파라미터가 한 번에 튀면 그 변화가 좋았는지 나빴는지 알 수 없다.
const stepLimit = (next, cur, { step }) => Math.max(cur - step, Math.min(cur + step, next));

export function loadBalance() {
  try {
    const j = JSON.parse(readFileSync(balancePath(), "utf8"));
    return {
      newsDailyTarget: clamp(Number(j.newsDailyTarget) || DEFAULTS.newsDailyTarget, LIMITS.newsDailyTarget),
      coupangCooldownMin: clamp(Number(j.coupangCooldownMin) || DEFAULTS.coupangCooldownMin, LIMITS.coupangCooldownMin),
      updatedAt: j.updatedAt || null, by: j.by || null, reason: j.reason || null,
      history: Array.isArray(j.history) ? j.history : [],
    };
  } catch {
    return { ...DEFAULTS, updatedAt: null, by: null, reason: null, history: [] };
  }
}

// 손잡이를 돌린다. 안전 범위 + 한 번에 움직일 수 있는 폭을 둘 다 적용하고 이력을 남긴다.
// 이력이 있어야 "지난주에 왜 이렇게 바꿨더라"에 답할 수 있다 — 없으면 매번 처음부터 다시 판단하게 된다.
export function saveBalance(next, { by = "배수현", reason = "", now = new Date() } = {}) {
  const cur = loadBalance();
  const applied = {
    newsDailyTarget: stepLimit(
      clamp(Number(next.newsDailyTarget ?? cur.newsDailyTarget), LIMITS.newsDailyTarget),
      cur.newsDailyTarget, LIMITS.newsDailyTarget,
    ),
    coupangCooldownMin: stepLimit(
      clamp(Number(next.coupangCooldownMin ?? cur.coupangCooldownMin), LIMITS.coupangCooldownMin),
      cur.coupangCooldownMin, LIMITS.coupangCooldownMin,
    ),
  };
  const kst = epochToKst(now.getTime());
  const changed = applied.newsDailyTarget !== cur.newsDailyTarget
    || applied.coupangCooldownMin !== cur.coupangCooldownMin;

  const out = {
    ...applied, updatedAt: kst, by, reason: String(reason).slice(0, 400),
    // 최근 30건만 남긴다 — 이력은 판단 재료지 로그가 아니다.
    history: [...cur.history, { at: kst, by, ...applied, reason: String(reason).slice(0, 200) }].slice(-30),
  };
  mkdirSync(pressDir(), { recursive: true });
  writeFileSync(balancePath(), JSON.stringify(out, null, 2) + "\n", "utf8");
  return { ...out, changed, before: { newsDailyTarget: cur.newsDailyTarget, coupangCooldownMin: cur.coupangCooldownMin } };
}

// ── 실적 집계 ──────────────────────────────────────────────────────────────
// 매니저에게 "느낌"이 아니라 숫자를 준다. 며칠치 부서별 발행량과 지면 전체 재고 비율.
export async function collectStats({ days = 7, deps = {} } = {}) {
  const wpapi = deps.wpapi || (await import("./wpapi.js"));
  if (!wpapi.hasClient()) return { ok: false, error: "WordPress 자격증명 없음" };

  const [posts, cats] = await Promise.all([
    wpapi.wp("GET", "/posts?per_page=100&_fields=id,date,categories&orderby=date&order=desc"),
    wpapi.wp("GET", "/categories?per_page=100&_fields=id,name,count"),
  ]);
  const cname = Object.fromEntries(cats.map((c) => [c.id, c.name]));

  const byDay = {};
  const byDesk = {};
  for (const p of posts) {
    const d = String(p.date).slice(0, 10);
    const desk = (p.categories || []).map((x) => cname[x]).filter(Boolean)[0] || "미분류";
    byDay[d] = byDay[d] || {};
    byDay[d][desk] = (byDay[d][desk] || 0) + 1;
    byDesk[desk] = (byDesk[desk] || 0) + 1;
  }
  const recent = Object.keys(byDay).sort().reverse().slice(0, days);
  // 재고(카테고리 count)는 지면 전체의 기울기다 — 최근 며칠만 보면 어제 하루의 사고를 추세로 오해한다.
  const stock = cats
    .filter((c) => c.count > 0 && c.name !== "Uncategorized")
    .map((c) => ({ desk: c.name, total: c.count }))
    .sort((a, b) => b.total - a.total);

  return { ok: true, days: recent.map((d) => ({ date: d, ...byDay[d] })), byDesk, stock };
}

// 사람이 읽을 표 — 슬랙 보고와 매니저 프롬프트에 같은 걸 쓴다(둘이 다른 숫자를 보면 대화가 안 된다).
export function formatStats(stats, balance) {
  const lines = [`[현재 손잡이] 뉴스 하루 상한 ${balance.newsDailyTarget}건 · 제휴 글 간격 ${balance.coupangCooldownMin}분`];
  lines.push("", "[최근 발행량]");
  for (const d of stats.days) {
    const { date, ...desks } = d;
    const total = Object.values(desks).reduce((a, b) => a + b, 0);
    lines.push(`  ${date}  총 ${total}편 — ${Object.entries(desks).map(([k, v]) => `${k} ${v}`).join(", ")}`);
  }
  const sum = stats.stock.reduce((a, s) => a + s.total, 0);
  lines.push("", `[지면 재고] 총 ${sum}편`);
  for (const s of stats.stock) lines.push(`  ${s.desk} ${s.total}편 (${Math.round((s.total / sum) * 100)}%)`);
  return lines.join("\n");
}

// 매니저 판정에서 JSON 을 꺼낸다. 모델이 설명을 곁들여 써도 블록만 집어낸다.
export function parseDecision(text) {
  const t = String(text || "");
  const m = t.match(/\{[\s\S]*?"newsDailyTarget"[\s\S]*?\}/);
  if (!m) return null;
  try {
    const j = JSON.parse(m[0]);
    if (j.newsDailyTarget == null && j.coupangCooldownMin == null) return null;
    return {
      newsDailyTarget: j.newsDailyTarget == null ? null : Number(j.newsDailyTarget),
      coupangCooldownMin: j.coupangCooldownMin == null ? null : Number(j.coupangCooldownMin),
      reason: String(j.reason || "").slice(0, 400),
    };
  } catch { return null; }
}

// ── 한 사이클 ──────────────────────────────────────────────────────────────
// 집계 → 매니저 판단 → (apply 면) 손잡이 반영 → 슬랙 보고.
// apply:false 면 진단만 하고 아무것도 안 바꾼다 — 형이 매니저 눈을 먼저 확인할 때 쓴다.
export async function runBalanceCycle({ apply = true, deps = {}, now = new Date() } = {}) {
  const stats = await (deps.collectStatsImpl ? deps.collectStatsImpl() : collectStats({ deps }));
  if (!stats.ok) return stats;

  const cur = loadBalance();
  const table = formatStats(stats, cur);
  const task = [
    "detail.press 지면의 발행 균형을 점검하고 손잡이를 조정해라.",
    "",
    table,
    "",
    "[돌릴 수 있는 손잡이 — 이 둘뿐이다]",
    `  newsDailyTarget    뉴스 부서 하루 상한(건). 지금 ${cur.newsDailyTarget}. 범위 ${LIMITS.newsDailyTarget.min}~${LIMITS.newsDailyTarget.max}, 한 번에 ±${LIMITS.newsDailyTarget.step} 까지.`,
    `  coupangCooldownMin 제휴 글 사이 간격(분). 지금 ${cur.coupangCooldownMin}. 범위 ${LIMITS.coupangCooldownMin.min}~${LIMITS.coupangCooldownMin.max}, 한 번에 ±${LIMITS.coupangCooldownMin.step} 까지.`,
    "  (간격을 늘리면 제휴 글이 줄고, 뉴스 상한을 올리면 뉴스가 는다.)",
    "",
    cur.updatedAt ? `[직전 조정] ${cur.updatedAt} — ${cur.reason || "(사유 없음)"}` : "[직전 조정] 없음(첫 점검)",
    "",
    "[지시]",
    "지금 균형이 괜찮으면 손대지 마라. 안 바꾸는 것도 판단이다.",
    "바꿀 땐 한 손잡이씩 움직여라 — 둘을 같이 돌리면 뭐가 효과였는지 알 수 없다.",
    "",
    "[출력 — 이 JSON 하나만. 설명은 reason 안에]",
    '{"newsDailyTarget": <숫자>, "coupangCooldownMin": <숫자>, "reason": "<왜 이렇게 정했는지 두 문장 이내>"}',
  ].join("\n");

  const r = deps.reviewImpl
    ? await deps.reviewImpl(task)
    : await runReporter(MANAGER, task, { deps, now });
  if (!r.ok) return { ok: false, error: `매니저 판단 실패: ${r.error}` };

  const decision = parseDecision(r.output);
  if (!decision) return { ok: false, error: "매니저 판정에서 JSON 을 못 찾음", raw: String(r.output).slice(0, 300) };

  if (!apply) return { ok: true, applied: false, stats, current: cur, decision };

  const saved = saveBalance(decision, { by: r.reporter || "배수현", reason: decision.reason, now });
  const head = saved.changed
    ? `⚖️ 운영 조정 — 뉴스 하루 ${saved.before.newsDailyTarget}→${saved.newsDailyTarget}건 · 제휴 간격 ${saved.before.coupangCooldownMin}→${saved.coupangCooldownMin}분`
    : `⚖️ 운영 점검 — 손잡이 그대로 (뉴스 ${saved.newsDailyTarget}건 · 제휴 ${saved.coupangCooldownMin}분)`;
  await say(OPS_CHANNEL, `${head}\n${saved.reason}`, { deps, ...identityOf(MANAGER) });

  return { ok: true, applied: true, changed: saved.changed, stats, balance: saved, decision };
}

// ── 아침 홈 현황 보고 ──────────────────────────────────────────────────────
// 매일 7시, 형이 폰을 열기 전에 지면이 어떤 상태인지 한 장으로 알려준다(형 지시 2026-07-24).
// 조정 사이클(runBalanceCycle)과 나눈 이유: 저건 손잡이를 돌리는 일이고 이건 보는 일이다.
// 섞으면 "보고하려고 뭔가 바꾸는" 일이 생긴다 — 볼 때는 안 바꾸고, 바꿀 때는 사유를 남긴다.

// 어제 나간 기사 제목 — 숫자만 보면 "40편 나갔다"로 끝나고 무엇이 나갔는지는 아무도 모른다.
async function yesterdayPosts({ deps = {}, now = new Date() } = {}) {
  const wpapi = deps.wpapi || (await import("./wpapi.js"));
  const d = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const day = epochToKst(d.getTime()).slice(0, 10);
  const [posts, cats] = await Promise.all([
    wpapi.wp("GET", `/posts?per_page=100&after=${day}T00:00:00&before=${day}T23:59:59&_fields=title,link,categories`),
    wpapi.wp("GET", "/categories?per_page=100&_fields=id,name"),
  ]);
  const cname = Object.fromEntries(cats.map((c) => [c.id, c.name]));
  return {
    day,
    items: posts.map((p) => ({
      title: String(p.title?.rendered || "").replace(/&#\d+;|&nbsp;|&amp;/g, (m) => (m === "&amp;" ? "&" : " ")).trim(),
      desk: (p.categories || []).map((x) => cname[x]).filter(Boolean)[0] || "미분류",
    })),
  };
}

export async function runMorningBrief({ deps = {}, now = new Date(), send = true } = {}) {
  const stats = await (deps.collectStatsImpl ? deps.collectStatsImpl() : collectStats({ deps }));
  if (!stats.ok) return stats;
  const yday = deps.yesterdayPostsImpl
    ? await deps.yesterdayPostsImpl()
    : await yesterdayPosts({ deps, now }).catch(() => ({ day: "", items: [] }));

  const bal = loadBalance();
  // 뉴스 부서 기사는 제목까지 보여준다. 제휴 글은 편수만 — 40편 제목을 나열하면 보고가 목록이 된다.
  const newsItems = yday.items.filter((i) => i.desk !== "쇼핑");
  const shopCount = yday.items.length - newsItems.length;

  const task = [
    "발행인(형)에게 보내는 아침 지면 현황 보고다. 형은 이걸 폰으로 30초 안에 읽는다.",
    "",
    formatStats(stats, bal),
    "",
    `[어제(${yday.day}) 나간 뉴스 기사 ${newsItems.length}편]`,
    ...(newsItems.length ? newsItems.map((i) => `  · [${i.desk}] ${i.title}`) : ["  (없음)"]),
    `[어제 제휴 글] ${shopCount}편`,
    "",
    bal.updatedAt ? `[마지막 손잡이 조정] ${bal.updatedAt} · ${bal.by} — ${bal.reason || ""}` : "[손잡이] 아직 조정 이력 없음",
    "",
    "[지시]",
    "아래 네 줄로만 써라. 각 줄은 한 문장. 표·불릿 기호·별표 강조 쓰지 마라.",
    "1) 어제 지면 한 줄 요약 (숫자 포함)",
    "2) 지금 지면의 기울기 — 매체로 읽히나, 제휴 블로그로 읽히나",
    "3) 오늘 눈여겨볼 것 하나 (굶는 부서·과열된 부서 등)",
    "4) 형이 결정해줘야 할 게 있으면 그것, 없으면 '결정 필요 없음'",
    "받은 표에 없는 숫자는 절대 쓰지 마라.",
  ].join("\n");

  const r = deps.reviewImpl ? await deps.reviewImpl(task) : await runReporter(MANAGER, task, { deps, now });
  if (!r.ok) return { ok: false, error: `보고 작성 실패: ${r.error}` };

  const body = String(r.output).trim();
  const dateLine = epochToKst(now.getTime()).slice(0, 10);
  const text = `📊 detail.press 지면 현황 (${dateLine})\n\n${body}\n\n— 운영 매니저 배수현`;

  if (send) {
    await say(OPS_CHANNEL, text, { deps, ...identityOf(MANAGER) });
    // 형은 슬랙을 상시로 안 본다 — 아침 보고는 폰으로 간다.
    await notifyProgress(text).catch(() => {});
  }
  return { ok: true, text, stats, yesterday: yday };
}
