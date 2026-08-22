// 매일 아침 '오늘의 한 종목' 집중 리포트 — 정량 스크리닝으로 주목종목 1개 선정 →
// 이하늘(트레이더)이 거버넌스·재무·최신이슈 분석(JSON) → ARGUS PDF(차트 3종) → 텔레그램 전송.
//   npm run report:daily            (cron: 매일 08:30 KST)
//   npm run report:daily -- 272210  (특정 종목 강제)
// 전제: governance DB(/Users/gimtaehyeong/governance/web/public/data) + Chrome + claude 로그인 + 텔레그램 .env.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { config, ROOT } from "./config.js";
import { sendDocument, sendMessage } from "./telegram.js";
import { runAgent } from "./agents.js";
import { buildReportHtml, htmlToPdf } from "./report-render.js";

const SLUG = "lee-haneul";
const GOV = process.env.GOVERNANCE_DIR || join(ROOT, "..", "governance");
const DATA = join(GOV, "web/public/data");
const OUTDIR = join(ROOT, "reports", "daily");
const STATE = join(ROOT, "secretary", "agents", SLUG, "daily-report-state.json");
const AVG = 74.7; // 상위300 거버넌스 평균

const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
const kstDate = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" }); // YYYY-MM-DD
const loadState = () => { try { return readJson(STATE); } catch { return { recent: [] }; } };
const saveState = (s) => writeFileSync(STATE, JSON.stringify(s, null, 2));

// price 파일 → [dates[], closes[], vols[]]
function loadPrice(code) {
  const pts = readJson(join(DATA, "price", `${code}.json`)).points; // [date,o,h,l,c,vol]
  return { dates: pts.map((r) => r[0]), closes: pts.map((r) => r[4]), vols: pts.map((r) => r[5]) };
}
const ret = (cl, k) => (cl.length > k ? cl[cl.length - 1] / cl[cl.length - 1 - k] - 1 : 0);

// ---------- 종목 선정 ----------
function pickStock(force) {
  const map = readJson(join(DATA, "market-map.json"));
  const all = [];
  for (const s of map.sectors) for (const c of s.children) all.push({ ...c, sector: s.name });
  if (force) { const f = all.find((c) => c.code === force); if (f) return { c: f, reason: `수동 지정(${force})` }; }
  const recent = new Set(loadState().recent);
  const cands = [];
  for (const c of all) {
    if (recent.has(c.code)) continue;
    let pr; try { pr = loadPrice(c.code); } catch { continue; }
    if (pr.closes.length < 25) continue;
    const r5 = ret(pr.closes, 5), r20 = ret(pr.closes, 20);
    const v5 = pr.vols.slice(-5).reduce((a, b) => a + b, 0) / 5;
    const v20 = pr.vols.slice(-25, -5).reduce((a, b) => a + b, 0) / 20 || v5;
    const volSurge = v5 / (v20 || 1);
    const govExtreme = Math.abs((c.score ?? AVG) - AVG);
    // heat: 최근 모멘텀(절대값) + 거래량 급증 + 거버넌스 극단 + 대형주 가중
    const heat = Math.abs(r5) * 55 + Math.abs(r20) * 20 + Math.min(volSurge, 4) * 6
      + govExtreme * 0.25 + Math.min(Math.log10(Math.max(c.mcap, 1)) , 7) * 1.2;
    cands.push({ c, r5, r20, volSurge, heat });
  }
  cands.sort((a, b) => b.heat - a.heat);
  const top = cands[0];
  if (!top) throw new Error("선정 가능한 후보가 없음(가격데이터 부족).");
  const dir = top.r5 >= 0 ? "▲" : "▼";
  const reason = `정량 스크리닝 1위 — 최근 5거래일 ${dir}${(top.r5 * 100).toFixed(1)}%, 20일 ${(top.r20 * 100 >= 0 ? "+" : "")}${(top.r20 * 100).toFixed(1)}%, 거래량 ${top.volSurge.toFixed(1)}배, 거버넌스 ${top.c.grade}(${top.c.score}). 최근 브리핑 종목 제외 후 열기(heat) 최상위.`;
  return { c: top.c, reason, stats: top };
}

// ---------- 이하늘 분석 프롬프트 ----------
function buildTask(corp, pr, reason) {
  const ax = corp.axes;
  const raw = (a) => a.indicators.map((i) => `${i.label} ${i.raw}(${i.score})`).join(", ");
  const f = corp.financials || {};
  const cur = pr.closes[pr.closes.length - 1];
  const net = (corp.network?.nodes || []).filter((x) => x.type === "invest").slice(0, 6)
    .map((x) => `${x.name} ${x.ratio}%`).join(", ");
  const dataBlock = [
    `종목: ${corp.name}(${corp.code}), ${corp.sector}/${corp.industry}, 시총 ${(corp.mcap / 10000).toFixed(2)}조`,
    `선정사유: ${reason}`,
    `현재가 ${cur.toLocaleString()}원, 최근5일 ${(ret(pr.closes, 5) * 100).toFixed(1)}%, 20일 ${(ret(pr.closes, 20) * 100).toFixed(1)}%, 구간 고점 ${Math.max(...pr.closes).toLocaleString()}/저점 ${Math.min(...pr.closes).toLocaleString()}`,
    `거버넌스 종합 ${corp.score.total}/${corp.score.grade} (상위300 평균 74.7)`,
    `- 이사회 ${ax.board.score}: ${raw(ax.board)}`,
    `- 주주권리 ${ax.shareholder.score}: ${raw(ax.shareholder)}`,
    `- 감사 ${ax.audit.score}: ${raw(ax.audit)}`,
    `- 공시투명성 ${ax.disclosure.score}: ${raw(ax.disclosure)}`,
    `- 소유구조 ${ax.ownership.score}: ${raw(ax.ownership)}`,
    f.revenue ? `재무(억, ${f.years?.join("/")}): 매출 ${f.revenue.join("/")}, 영업이익 ${f.operatingProfit?.join("/")}, OPM ${f.opMargin?.join("/")}%, 순이익 ${f.netIncome?.join("/")}` : "재무 데이터 없음",
    f.per != null ? `밸류: PER ${f.per}, PBR ${f.pbr}, EPS ${f.eps}, BPS ${f.bps}, 배당수익률 ${f.dividendYield}%` : "",
    net ? `주요 출자: ${net}` : "",
  ].filter(Boolean).join("\n");

  return `너의 장착 거버넌스 스킬을 써서 '오늘의 한 종목' 집중 리포트를 작성한다. 아래는 사장님 governance DB 실데이터(1차 근거). 최신 뉴스·수급·목표주가만 WebSearch로 보강하라.

${dataBlock}

[출력 규칙 — 엄수]
- 오직 JSON 객체 하나만 출력. 코드블록(\`\`\`)·설명·인사말 금지. 첫 글자는 { 마지막 글자는 }.
- 모든 문자열은 한국어. 수치는 위 데이터를 인용. 과장·면책문구 없이 트레이더답게 압축.
- 스키마:
{
 "opinion": "매수|비중확대|중립|비중축소|매도 중 하나 + 괄호보조",
 "confidence": 40~75 정수,
 "opinionNote": "한 줄 코멘트",
 "summary": "핵심요약 2~3줄(거버넌스+실적+밸류 통합)",
 "bull": ["강세근거 3~4개(수치 인용)"],
 "bear": ["약세근거 3~4개(수치 인용)"],
 "govImplication": "거버넌스 약점/특징이 매매에 주는 함의 2~3줄(공시투명성·최대주주·출자구조 중심)",
 "marginView": "매출성장 vs 마진·밸류 충돌 해석 3~4줄",
 "plan": {"entry":"진입가(분할)","stop":"손절","target":"1·2차 목표","sizing":"포지션 사이징","triggers":"상방/하방 트리거"},
 "conclusion": ["결론 3줄"],
 "sources": ["참고 URL 또는 근거 1~3개"]
}`;
}

function parseAnalysis(text) {
  if (!text) return null;
  let t = text.trim().replace(/^```(json)?/i, "").replace(/```$/,"").trim();
  const s = t.indexOf("{"), e = t.lastIndexOf("}");
  if (s < 0 || e < 0) return null;
  try { return JSON.parse(t.slice(s, e + 1)); } catch { return null; }
}

async function main() {
  if (!config.telegramBotToken) throw new Error("TELEGRAM_BOT_TOKEN 미설정.");
  const targets = config.telegramAllowedChatIds;
  if (!targets.length) throw new Error("TELEGRAM_ALLOWED_CHAT_IDS 비어 있음.");
  if (!existsSync(DATA)) throw new Error(`governance DB 없음: ${DATA}`);
  if (!existsSync(OUTDIR)) mkdirSync(OUTDIR, { recursive: true });

  const force = process.argv[2];
  const { c: picked, reason } = pickStock(force);
  const corp = readJson(join(DATA, "corp", `${picked.code}.json`));
  const pr = loadPrice(picked.code);
  console.log(`[daily-report] 선정: ${corp.name}(${corp.code}) — ${reason}`);

  const task = buildTask(corp, pr, reason);
  let a = null;
  for (let attempt = 1; attempt <= 2 && !a; attempt++) {
    const r = await runAgent(SLUG, task, { deps: { timeoutMs: Number(process.env.REPORT_TIMEOUT_MS || 9 * 60 * 1000) } });
    if (!r.ok) { console.error(`[daily-report] 이하늘 실패(${attempt}): ${r.error}`); continue; }
    a = parseAnalysis(r.output);
    if (!a) console.error(`[daily-report] JSON 파싱 실패(${attempt}). 재시도…`);
    if (!a && attempt === 2) { // 폴백: 원문 텍스트라도 전송
      for (const id of targets) await sendMessage(id, `📊 오늘의 종목: ${corp.name}(${corp.code})\n(리포트 JSON 생성 실패 — 원문 첨부)\n\n${(r.output || "").slice(0, 3500)}`);
      throw new Error("분석 JSON 파싱 실패 — 원문만 전송하고 종료.");
    }
  }

  const ymd = kstDate();
  const docId = `ARG-D${ymd.replace(/-/g, "")}`;
  const html = buildReportHtml({
    corp, closes: pr.closes, dates: pr.dates, analysis: a, selection: reason,
    docId, dateStr: ymd, priceDate: pr.dates[pr.dates.length - 1].replace(/(\d{4})(\d{2})(\d{2})/, "$1-$2-$3"),
  });
  const base = join(OUTDIR, `${picked.code}-${ymd}`);
  htmlToPdf(html, `${base}.html`, `${base}.pdf`);
  const buffer = readFileSync(`${base}.pdf`);
  const caption = `📈 오늘의 종목 — ${corp.name}(${corp.code}) [ARGUS ${docId}]\n의견 ${a.opinion} (확신 ${a.confidence}%) · 거버넌스 ${corp.score.grade}\n${(a.summary || "").slice(0, 160)}`;
  for (const id of targets) await sendDocument(id, { buffer, filename: `${corp.name}_${ymd}_ARGUS.pdf`, caption });
  console.log(`[daily-report] 전송 완료 → ${targets.length}명 (${base}.pdf)`);

  const st = loadState();
  st.recent = [picked.code, ...(st.recent || [])].slice(0, 20); // 최근 20종목 중복 제외
  st.lastRun = ymd; st.lastCode = picked.code;
  saveState(st);
}

main().catch((e) => { console.error("[daily-report] 실패:", e.message); process.exit(1); });
