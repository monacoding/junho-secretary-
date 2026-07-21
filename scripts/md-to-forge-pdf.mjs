// 패턴포지(한소연) 브랜딩 리포트 렌더러 — Markdown → HTML → PDF(Chrome headless).
// 사용: node scripts/md-to-forge-pdf.mjs <md경로> <pdf경로> "<제목>" [문서번호]
// 브랜딩: 잉크 그라파이트 + 엠버 오렌지(용광로), 패턴+스파크 심볼, PF-NNN 문서번호. ARGUS(한준호)와 별개.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve, dirname } from "node:path";

const [, , mdPath, pdfPath, title = "PatternForge 리포트", docNoArg] = process.argv;
if (!mdPath || !pdfPath) { console.error("사용: node md-to-forge-pdf.mjs <md> <pdf> <제목> [문서번호]"); process.exit(1); }

const CHROME = process.env.CHROME_BIN || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const INK = "#22252e", EMBER = "#d9481c", STEEL = "#6a7180", PAPER = "#faf8f5";

const d = new Date();
const pad = (n) => String(n).padStart(2, "0");
const dateStr = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const docNo = docNoArg || `PF-${String(d.getFullYear()).slice(2)}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inline = (s) => esc(s)
  .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
  .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>")
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
  .replace(/`([^`]+)`/g, "<code>$1</code>");

// ---- 간단 Markdown 파서 (헤딩/표/리스트/hr/문단) — md-to-argus-pdf.mjs 와 동일 ----
function mdToHtml(md) {
  const lines = md.split("\n");
  let html = "", i = 0, list = null;
  const closeList = () => { if (list) { html += `</${list}>`; list = null; } };
  while (i < lines.length) {
    const line = lines[i];
    if (/^\s*\|/.test(line)) {
      closeList();
      const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) { rows.push(lines[i]); i++; }
      const cells = (r) => r.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const isSep = (r) => /^[\s|:-]+$/.test(r);
      let head = null, bodyRows = [];
      if (rows.length >= 2 && isSep(rows[1])) { head = cells(rows[0]); bodyRows = rows.slice(2); }
      else bodyRows = rows;
      html += '<table>';
      if (head) html += "<thead><tr>" + head.map((c) => `<th>${inline(c)}</th>`).join("") + "</tr></thead>";
      html += "<tbody>" + bodyRows.filter((r) => !isSep(r)).map((r) => "<tr>" + cells(r).map((c) => `<td>${inline(c)}</td>`).join("") + "</tr>").join("") + "</tbody></table>";
      continue;
    }
    // 콜아웃: > 로 시작하는 연속 블록 → 강조 박스
    if (/^\s*>\s?/.test(line)) {
      closeList();
      const quote = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) { quote.push(lines[i].replace(/^\s*>\s?/, "")); i++; }
      html += `<div class="callout">` + quote.filter((q) => q.trim()).map((q) => `<p>${inline(q)}</p>`).join("") + `</div>`;
      continue;
    }
    let m;
    // 도해: ![캡션](경로) — md 파일 기준 상대경로를 file:// 절대경로로
    if ((m = line.match(/^\s*!\[([^\]]*)\]\(([^)]+)\)\s*$/))) {
      closeList();
      const src = /^https?:/.test(m[2]) ? m[2] : `file://${resolve(dirname(mdPath), m[2])}`;
      html += `<figure><img src="${esc(src)}" alt="${esc(m[1])}">` + (m[1] ? `<figcaption>${inline(m[1])}</figcaption>` : "") + `</figure>`;
      i++; continue;
    }
    if ((m = line.match(/^(#{1,4})\s+(.*)$/))) { closeList(); html += `<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`; i++; continue; }
    if (/^\s*---+\s*$/.test(line)) { closeList(); html += "<hr>"; i++; continue; }
    if ((m = line.match(/^\s*[-*]\s+(.*)$/))) { if (list !== "ul") { closeList(); html += "<ul>"; list = "ul"; } html += `<li>${inline(m[1])}</li>`; i++; continue; }
    if ((m = line.match(/^\s*(\d+)\.\s+(.*)$/))) { if (list !== "ol") { closeList(); html += "<ol>"; list = "ol"; } html += `<li>${inline(m[2])}</li>`; i++; continue; }
    if (/^\s*$/.test(line)) { closeList(); i++; continue; }
    closeList(); html += `<p>${inline(line)}</p>`; i++;
  }
  closeList();
  return html;
}

const body = mdToHtml(readFileSync(mdPath, "utf8"));

// 패턴포지 심볼: 2×2 다이아몬드 패턴 + 엠버 스파크 (모루 위 불꽃 모티프)
const logo = `<svg width="34" height="34" viewBox="0 0 100 100">
<g fill="none" stroke="#fff" stroke-width="5">
<path d="M28 18 L40 30 L28 42 L16 30 Z"/>
<path d="M72 18 L84 30 L72 42 L60 30 Z"/>
<path d="M28 58 L40 70 L28 82 L16 70 Z"/>
</g>
<path d="M72 58 L84 70 L72 82 L60 70 Z" fill="${EMBER}"/>
<path d="M72 46 L76 54 L72 62 L68 54 Z" fill="${EMBER}"/>
</svg>`;

const htmlDoc = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>
@page { size: A4; margin: 16mm 14mm 18mm; }
* { -webkit-print-color-adjust: exact; print-color-adjust: exact; box-sizing: border-box; }
body { font-family: "Apple SD Gothic Neo", "Malgun Gothic", -apple-system, sans-serif; color: #262a33; font-size: 10.5pt; line-height: 1.62; margin: 0; background: ${PAPER}; }
.brandband { display: flex; align-items: center; gap: 12px; background: ${INK}; color: #fff; padding: 12px 16px; border-radius: 6px; border-bottom: 3px solid ${EMBER}; margin-bottom: 8px; }
.brandband .name { font-size: 16pt; font-weight: 800; letter-spacing: 2.5px; }
.brandband .name em { font-style: normal; color: ${EMBER}; }
.brandband .tag { font-size: 7.5pt; color: #b8bdc9; font-weight: 600; letter-spacing: 3.5px; margin-top: 2px; }
.meta { display: flex; justify-content: space-between; font-size: 8pt; color: ${STEEL}; border-bottom: 1px solid #e5e1da; padding: 4px 2px 6px; margin-bottom: 14px; }
.meta .doc { color: ${EMBER}; font-weight: 700; letter-spacing: 0.5px; }
h1 { font-size: 15pt; color: ${INK}; margin: 4px 0 10px; }
h2 { font-size: 12pt; color: ${INK}; margin: 20px 0 8px; padding-bottom: 4px; border-bottom: 2px solid ${EMBER}; display: table; padding-right: 14px; }
h3 { font-size: 10.5pt; color: #3d434f; margin: 12px 0 6px; }
h3::before { content: "◆ "; color: ${EMBER}; font-size: 7.5pt; vertical-align: 1px; }
p { margin: 6px 0; orphans: 3; widows: 3; }
h2, h3 { page-break-after: avoid; }
tr { page-break-inside: avoid; }
thead { display: table-header-group; }
ul, ol { margin: 6px 0; padding-left: 18px; }
li { margin: 3px 0; }
strong { color: ${INK}; }
a { color: #b4451f; text-decoration: none; word-break: break-all; }
code { background: #efece6; padding: 1px 4px; border-radius: 3px; font-size: 9pt; color: #8a3413; }
hr { border: none; border-top: 1px dashed #ded9d0; margin: 16px 0; }
table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 9pt; background: #fff; font-variant-numeric: tabular-nums; page-break-inside: avoid; }
.callout { background: #fdf1ea; border-left: 4px solid ${EMBER}; border-radius: 0 4px 4px 0; padding: 8px 12px; margin: 10px 0; page-break-inside: avoid; }
figure { margin: 12px 0; text-align: center; page-break-inside: avoid; }
figure img { max-width: 100%; max-height: 88mm; width: auto; border: 1px solid #eeeae3; border-radius: 6px; background: #fff; }
figcaption { font-size: 8pt; color: ${STEEL}; margin-top: 4px; }
.callout p { margin: 3px 0; color: #4a3428; }
em { font-style: normal; color: ${STEEL}; font-size: 0.92em; }
th { background: ${INK}; color: #fff; text-align: left; padding: 6px 8px; font-weight: 700; border-bottom: 2px solid ${EMBER}; }
td { border: 1px solid #e5e1da; padding: 5px 8px; vertical-align: top; }
tbody tr:nth-child(even) { background: #f7f4ef; }
.footer { margin-top: 20px; font-size: 7.5pt; color: #a8a49c; display: flex; justify-content: space-between; border-top: 1px solid #e5e1da; padding-top: 5px; }
.footer .fbrand { color: ${EMBER}; font-weight: 700; }
</style></head><body>
<div class="brandband">${logo}<div><div class="name">PATTERN<em>FORGE</em></div><div class="tag">ENGINEERING · OPERATIONS</div></div></div>
<div class="meta"><span class="doc">${esc(docNo)}</span><span>${esc(title)}</span><span>발행 ${dateStr} · INTERNAL</span></div>
${body}
<div class="footer"><span><span class="fbrand">PatternForge</span> · ${esc(docNo)}</span><span>태형 대표 보고용 · 총괄 한소연</span></div>
</body></html>`;

const htmlPath = pdfPath.replace(/\.pdf$/, "") + ".html";
writeFileSync(htmlPath, htmlDoc, "utf8");
execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", `--print-to-pdf=${resolve(pdfPath)}`, `file://${resolve(htmlPath)}`], { stdio: "ignore" });
console.log("PDF 생성:", pdfPath, "· 문서번호:", docNo);
