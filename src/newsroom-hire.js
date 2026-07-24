// 신입 기자 온보딩 — 채용된 기자가 "실제로 일할 수 있는 상태"인지 점검하고, 자동화 가능한 건 해준다.
//
// 왜 필요한가: 기자 한 명을 채용하면 명부·페르소나·증명사진·부서표·슬랙 방·감수자·홈 편성·
// WP 카테고리까지 여덟 군데가 맞아야 그 기자의 기사가 지면에 제대로 나간다. 한 군데만 빠져도
// 조용히 어긋난다 — 부서표에 없으면 배정이 안 되고, 홈 편성에 없으면 기사를 써도 홈에 안 뜨고,
// WP 카테고리가 없으면 미분류로 발행된다. 실측(2026-07-24): 문지호·백승호는 명부·사진·슬랙까지
// 돼 있었지만 홈 편성과 WP 카테고리가 비어 있었다.
// 사람이 체크리스트를 눈으로 따라가면 반드시 하나를 빠뜨리므로, 기계가 세게 한다.
import "./config.js";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PRESS_DIR, DESKS, getReporter } from "./press-agents.js";
import { SUPERVISORS } from "./newsroom.js";
import { DESK_CHANNELS, ensureDeskChannels, hasSlack } from "./slack.js";
import { DESK_ORDER } from "./home-design.js";
import { ensureCategory, hasClient } from "./wpapi.js";

// 점검 한 줄. ok=false 면 fix 에 "무엇을 어디서 고쳐야 하는지"가 들어간다.
const check = (label, ok, fix = "") => ({ label, ok, fix });

// 코드를 실행하지 않고 파일 내용만 본다 — 부서표는 모듈 상수라 런타임 값으로도 되지만,
// 고칠 위치를 사람에게 알려주려면 파일 경로가 필요하다.
export async function inspectHire(slug, { deps = {} } = {}) {
  const rep = getReporter(slug);
  if (!rep) return { ok: false, error: `명부에 없는 기자다: ${slug} (press/agents/index.json)` };

  const desk = rep.desk;
  // 기사를 쓰지 않는 직원(운영 매니저 등)은 부서 배관이 필요 없다 — 부서표·감수자·홈 편성·
  // 부서 방·WP 카테고리는 "기사가 어느 지면에 실리나"를 위한 것이고, 그 사람은 지면에 안 실린다.
  // 그런 자리에까지 ❌ 를 띄우면 점검이 늘 빨간색이라 아무도 안 보게 된다.
  const writesArticles = rep.role !== "ops";

  const rows = [
    check("명부 등록(index.json)", true),
    check("직함·소개(title/bio)", !!(rep.title && rep.bio), "index.json 에 title·bio 추가"),
    check("페르소나(AGENT.md)", existsSync(join(PRESS_DIR, "agents", slug, "AGENT.md")),
      `press/agents/${slug}/AGENT.md 작성`),
    check("모델 지정(model)", !!rep.model, "index.json 에 model: claude-sonnet-5"),
    check("증명사진(avatarUrl)", !!rep.avatarUrl,
      "higgsfield 로 photoPrompt 생성 → WP 업로드 → index.json 에 avatarUrl/avatarMediaId"),
  ];
  if (!writesArticles) {
    rows.push(check(`기사 미작성 직군(role=${rep.role}) — 부서 배관 점검 생략`, true));
    return { ok: rows.every((r) => r.ok), reporter: rep, desk, rows, category: null, channel: null };
  }

  rows.push(
    check("부서표(DESKS)", DESKS[desk] === slug, `src/press-agents.js 의 DESKS 에 "${desk}": "${slug}" 추가`),
    check("감수자(SUPERVISORS)", !!SUPERVISORS[desk], `src/newsroom.js 의 SUPERVISORS 에 "${desk}" 감수자 지정`),
    check("홈 편성(DESK_ORDER)", DESK_ORDER.includes(desk),
      `src/home-design.js 의 DESK_ORDER·HEADLINE_DESKS 에 "${desk}" 추가`),
    check("슬랙 방(DESK_CHANNELS)", !!DESK_CHANNELS[desk], `src/slack.js 의 DESK_CHANNELS 에 "${desk}" 방 이름 추가`),
  );

  // 여기부터는 점검이 아니라 실행 — 있으면 재사용, 없으면 만든다.
  let category = null;
  if (hasClient()) {
    try {
      category = await (deps.ensureCategory || ensureCategory)(desk);
      rows.push(check(`WP 카테고리 "${desk}" (#${category})`, true));
    } catch (e) {
      rows.push(check(`WP 카테고리 "${desk}"`, false, `수동 생성 필요 — ${e.message}`));
    }
  } else {
    rows.push(check("WP 카테고리", false, "WordPress 자격증명 없음 — .env 확인"));
  }

  let channel = null;
  if (hasSlack() && DESK_CHANNELS[desk]) {
    try {
      const r = await (deps.ensureDeskChannels || ensureDeskChannels)({ autoInvite: true });
      channel = (r || []).find((c) => c.desk === desk) || null;
      rows.push(check(`슬랙 #${DESK_CHANNELS[desk]}`, !channel?.error, channel?.error || ""));
    } catch (e) {
      rows.push(check("슬랙 방 개설", false, e.message));
    }
  }

  return { ok: rows.every((r) => r.ok), reporter: rep, desk, rows, category, channel };
}

// 채용 프로시저 문서 — 편집장이 채용할 때 그대로 따라야 하는 원본.
export function hiringDoc() {
  const p = join(PRESS_DIR, "HIRING.md");
  return existsSync(p) ? readFileSync(p, "utf8") : "";
}
