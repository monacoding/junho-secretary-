// AI 트렌드 브리핑 — arXiv 신규 논문을 모아 claude 로 한국어 요약(한준호 톤).
//   node src/ai-brief.js            # 최근 cs.AI/CL/LG 요약 출력
// arXiv Atom API 는 인증 없이 XML 을 주므로 내장 fetch + 경량 정규식으로 파싱(의존성 0).
import { USER_CALL } from "./config.js";
import { runClaudeText } from "./claude-agent.js";
import { HANJUNHO_TONE } from "./secretary-brain.js";

const ARXIV_API = "http://export.arxiv.org/api/query";
const DEFAULT_CATS = ["cs.AI", "cs.CL", "cs.LG"];

// Atom XML → 엔트리 배열 (순수, 테스트 대상)
export function parseArxivAtom(xml) {
  if (!xml) return [];
  const blocks = xml.split(/<entry>/).slice(1).map((b) => b.split("</entry>")[0]);
  const pick = (s, tag) => {
    const m = s.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
    return m ? unescapeXml(m[1].replace(/\s+/g, " ").trim()) : "";
  };
  return blocks.map((b) => {
    const authors = [...b.matchAll(/<name>([\s\S]*?)<\/name>/g)].map((m) => unescapeXml(m[1].trim()));
    return {
      title: pick(b, "title"),
      summary: pick(b, "summary"),
      published: pick(b, "published"),
      link: pick(b, "id"),
      authors,
    };
  }).filter((e) => e.title);
}
function unescapeXml(s) {
  return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

// arXiv 최신 논문 가져오기 (fetchImpl 주입 가능 → 테스트/오프라인)
export async function fetchArxiv({ categories = DEFAULT_CATS, maxResults = 15, fetchImpl = fetch } = {}) {
  const q = categories.map((c) => `cat:${c}`).join("+OR+");
  const url = `${ARXIV_API}?search_query=${q}&sortBy=submittedDate&sortOrder=descending&max_results=${maxResults}`;
  const res = await fetchImpl(url);
  const xml = await res.text();
  return parseArxivAtom(xml);
}

// 후보를 모아 claude 로 한국어 요약/선별. 반환: 문자열(브리핑).
export async function buildAiBrief({ maxItems = 6, categories = DEFAULT_CATS, deps = {} } = {}) {
  const runText = deps.runText || runClaudeText;
  let entries;
  try {
    entries = await fetchArxiv({ categories, maxResults: Math.max(maxItems * 2, 12), fetchImpl: deps.fetchImpl });
  } catch (e) {
    return `${USER_CALL}, arXiv 가져오다 막혔어 😢 (${e.message})`;
  }
  if (!entries.length) return `${USER_CALL}, 오늘은 새로 올라온 게 안 보이네!`;

  const list = entries.slice(0, maxItems * 2).map((e, i) =>
    `${i + 1}. ${e.title}\n   ${e.summary.slice(0, 300)}\n   ${e.link}`).join("\n");
  const prompt = [
    HANJUNHO_TONE,
    "",
    `아래 arXiv 최신 논문 후보 중 ${USER_CALL}(조선 엔지니어 + AI 관심)에게 유용한 ${maxItems}개를 골라`,
    "각각 한국어로 '제목 한 줄 요약 + 왜 중요한지 한 줄'로 정리해줘. 과장 없이 핵심만.",
    "맨 위에 'AI 브리핑 📡' 한 줄, 각 항목은 번호로. 링크도 붙여.",
    "",
    "후보:",
    list,
  ].join("\n");
  const r = await runText(prompt, { timeoutMs: deps.timeoutMs });
  if (!r.ok || !r.out) {
    // claude 실패 시 제목만이라도 전달(폴백)
    const fallback = entries.slice(0, maxItems).map((e, i) => `${i + 1}. ${e.title}\n   ${e.link}`).join("\n");
    return `AI 브리핑 📡 (요약 엔진 미동작, 제목만)\n${fallback}`;
  }
  return r.out;
}

// 직접 실행
if (import.meta.url === `file://${process.argv[1]}`) {
  buildAiBrief({ maxItems: 6 }).then((t) => console.log(t)).catch((e) => { console.error(e.message); process.exitCode = 1; });
}
