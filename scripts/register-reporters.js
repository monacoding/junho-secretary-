// press/agents/<slug>/AGENT.md 를 훑어 기자 명부(index.json)에 등록한다.
// 페르소나 파일은 서브에이전트가 만들지만 명부는 별도라, 만들어진 기자를 여기서 편입시킨다.
//   node scripts/register-reporters.js
import "../src/config.js";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PRESS_DIR, DESKS, saveReporter, listReporters } from "../src/press-agents.js";

// slug → 부서·담당. DESKS 를 뒤집어 쓴다.
const DESK_BY_SLUG = Object.fromEntries(Object.entries(DESKS).map(([desk, slug]) => [slug, desk]));
const BEAT = {
  shipbuilding: "한국 조선소의 해외 수주·인도·선급·친환경 선박",
  industry: "한국 기업의 해외 진출 — 방산·원전·배터리·반도체·자동차",
  tech: "글로벌 AI·반도체·클라우드 동향",
  living: "생활용품·계절 상품 제휴 리뷰",
};

const dir = join(PRESS_DIR, "agents");
if (!existsSync(dir)) { console.log("press/agents 가 없다."); process.exit(0); }

for (const slug of readdirSync(dir)) {
  const persona = join(dir, slug, "AGENT.md");
  if (!existsSync(persona)) continue;
  const body = readFileSync(persona, "utf8");
  // 첫 헤딩에서 기자 이름을 뽑는다 — "# 김도현 — 조선·해양부 기자" 형태.
  const name = (body.match(/^#\s*([^\n—\-]+)/m) || [])[1]?.trim() || slug;
  const meta = saveReporter({ slug, name, desk: DESK_BY_SLUG[slug] || "", beat: BEAT[slug] || "" });
  console.log(`✅ ${meta.name} · ${meta.desk} (${slug})`);
}

console.log(`\n── 편집국 ${listReporters().length}명 ──`);
