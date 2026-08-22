// 논문 조사 CLI — Elsevier(ScienceDirect/Scopus) 에서 논문을 찾아 정리.
//   node src/research.js "검색어" [개수]
//   node src/research.js "onboard carbon capture CALF-20" 15
//   npm run research -- "amine degradation marine" --sd        (ScienceDirect, 기관 구독 필요)
//   npm run research -- "MOF CO2 capture" --abstract           (초록까지 수집, 느림)
//
// 기본은 Scopus(개인 API Key 로 동작, 인용수 포함). ScienceDirect Search 는
// 기관 구독 인증(ELSEVIER_INST_TOKEN 또는 기관망)이 있어야 열린다.
//
// 결과는 콘솔 출력 + secretary/research/<날짜>-<검색어>.md 로 저장해서
// 한준호(비서)가 분석할 때 참고 자료로 읽을 수 있게 한다.
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./config.js";
import {
  hasKey,
  searchScienceDirect,
  searchScopus,
  getAbstract,
} from "./elsevier.js";

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const rest = args.filter((a) => !a.startsWith("--"));
const query = rest[0] || "";
const count = Number(rest[1]) || 10;
// 기본 Scopus. --sd / --sciencedirect 면 ScienceDirect(기관 구독 필요).
const useScienceDirect = flags.has("--sd") || flags.has("--sciencedirect");
const useScopus = !useScienceDirect;
const withAbstract = flags.has("--abstract");

function slugify(s) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9가-힣]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

async function main() {
  if (!query) {
    console.error('사용법: node src/research.js "검색어" [개수] [--scopus] [--abstract]');
    process.exitCode = 1;
    return;
  }
  if (!hasKey()) {
    console.error(
      "❌ ELSEVIER_API_KEY 없음.\n   → https://dev.elsevier.com 에서 무료 발급 후 .env 에 ELSEVIER_API_KEY=... 추가해줘."
    );
    process.exitCode = 1;
    return;
  }

  console.log(`🔎 논문 검색: "${query}" (${useScopus ? "Scopus" : "ScienceDirect"}, 최대 ${count}건)`);
  let papers;
  try {
    papers = useScopus
      ? await searchScopus(query, { count, sortBy: "-citedby-count" })
      : await searchScienceDirect(query, { count });
  } catch (e) {
    console.error(`❌ 검색 실패: ${e.message}`);
    process.exitCode = 1;
    return;
  }

  if (!papers.length) {
    console.log("결과 없음. 검색어를 바꿔봐.");
    return;
  }

  // 초록 보강 (옵션)
  if (withAbstract) {
    console.log("📄 초록 수집 중…");
    for (const p of papers) {
      if (p.doi) p.abstract = await getAbstract(p.doi).catch(() => null);
    }
  }

  // 마크다운 작성
  const now = new Date().toISOString().slice(0, 10);
  const lines = [
    `# 논문 조사: ${query}`,
    ``,
    `- 출처: Elsevier ${useScopus ? "Scopus" : "ScienceDirect"} API`,
    `- 검색일: ${now} · ${papers.length}건`,
    ``,
    `---`,
    ``,
  ];
  papers.forEach((p, i) => {
    const authors = Array.isArray(p.authors) ? p.authors.join(", ") : p.authors;
    lines.push(`## ${i + 1}. ${p.title}`);
    if (authors) lines.push(`- 저자: ${authors}`);
    lines.push(`- 저널: ${p.journal || "?"} (${p.date || "?"})`);
    if (p.citedBy != null) lines.push(`- 인용수: ${p.citedBy}`);
    if (p.doi) lines.push(`- DOI: [${p.doi}](${p.url})`);
    if (p.abstract) lines.push(``, `> ${p.abstract.replace(/\n+/g, " ")}`);
    lines.push(``);
  });

  const dir = join(ROOT, "secretary", "research");
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `${now}-${slugify(query)}.md`);
  writeFileSync(file, lines.join("\n"), "utf8");

  // 콘솔 요약
  console.log(`\n✅ ${papers.length}건 찾음:\n`);
  papers.forEach((p, i) => {
    const cite = p.citedBy != null ? ` · 인용 ${p.citedBy}` : "";
    console.log(`  ${i + 1}. ${p.title}`);
    console.log(`     ${p.journal || "?"} (${p.date || "?"})${cite}`);
    if (p.doi) console.log(`     https://doi.org/${p.doi}`);
  });
  console.log(`\n💾 저장: ${file.replace(ROOT + "/", "")}`);
}

main().catch((e) => {
  console.error("치명적 오류:", e.message);
  process.exitCode = 1;
});
