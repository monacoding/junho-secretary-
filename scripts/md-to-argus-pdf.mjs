// 범용 ARGUS 브랜딩 리포트 렌더러 — Markdown → HTML → PDF(Chrome headless).
// 사용: node scripts/md-to-argus-pdf.mjs <md경로> <pdf경로> "<제목>" [문서번호]
// 브랜딩: navy/gold, 눈+레이더 심볼, ARG-NNN 문서번호. (메모리: ARGUS 보고서 브랜딩)
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const [, , mdPath, pdfPath, title = "ARGUS 리포트", docNoArg] = process.argv;
if (!mdPath || !pdfPath) { console.error("사용: node md-to-argus-pdf.mjs <md> <pdf> <제목> [문서번호]"); process.exit(1); }

const CHROME = process.env.CHROME_BIN || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const NAVY = "#0b1f3a", GOLD = "#c9a227";

const d = new Date();
const pad = (n) => String(n).padStart(2, "0");
const dateStr = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const docNo = docNoArg || `ARG-${String(d.getFullYear()).slice(2)}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inline = (s) => esc(s)
  .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
  .replace(/`([^`]+)`/g, "<code>$1</code>");

// ---- 간단 Markdown 파서 (헤딩/표/리스트/hr/문단) ----
function mdToHtml(md) {
  const lines = md.split("\n");
  let html = "", i = 0, list = null;
  const closeList = () => { if (list) { html += `</${list}>`; list = null; } };
  while (i < lines.length) {
    const line = lines[i];
    // 표: | 로 시작하는 연속 블록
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
    let m;
    if ((m = line.match(/^(#{1,4})\s+(.*)$/))) { closeList(); html += `<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`; i++; continue; }
    if (/^\s*---+\s*$/.test(line)) { closeList(); html += "<hr>"; i++; continue; }
    if ((m = line.match(/^\s*[-*]\s+(.*)$/))) { if (list !== "ul") { closeList(); html += "<ul>"; list = "ul"; } html += `<li>${inline(m[1])}</li>`; i++; continue; }
    if (/^\s*$/.test(line)) { closeList(); i++; continue; }
    closeList(); html += `<p>${inline(line)}</p>`; i++;
  }
  closeList();
  return html;
}

const body = mdToHtml(readFileSync(mdPath, "utf8"));

// ARGUS 눈+레이더 심볼 (SVG)
const logo = `<svg width="34" height="34" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="none" stroke="${GOLD}" stroke-width="3"/><circle cx="50" cy="50" r="30" fill="none" stroke="${GOLD}" stroke-width="1.5" opacity="0.6"/><ellipse cx="50" cy="50" rx="44" ry="22" fill="none" stroke="${GOLD}" stroke-width="2"/><circle cx="50" cy="50" r="11" fill="${GOLD}"/><line x1="50" y1="50" x2="88" y2="30" stroke="${GOLD}" stroke-width="2"/></svg>`;

const htmlDoc = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>
@page { size: A4; margin: 16mm 14mm 18mm; }
* { -webkit-print-color-adjust: exact; print-color-adjust: exact; box-sizing: border-box; }
body { font-family: "Apple SD Gothic Neo", "Malgun Gothic", -apple-system, sans-serif; color: #1a2333; font-size: 10.5pt; line-height: 1.6; margin: 0; }
.brandbar { display: flex; align-items: center; gap: 12px; border-bottom: 3px solid ${NAVY}; padding-bottom: 10px; margin-bottom: 6px; }
.brandbar .name { font-size: 17pt; font-weight: 800; color: ${NAVY}; letter-spacing: 2px; }
.brandbar .tag { font-size: 8pt; color: ${GOLD}; font-weight: 700; letter-spacing: 3px; margin-top: 2px; }
.meta { display: flex; justify-content: space-between; font-size: 8pt; color: #6b7688; border-bottom: 1px solid #dfe4ec; padding-bottom: 6px; margin-bottom: 14px; }
.meta .doc { color: ${GOLD}; font-weight: 700; }
h1 { font-size: 15pt; color: ${NAVY}; margin: 4px 0 10px; }
h2 { font-size: 12pt; color: ${NAVY}; border-left: 4px solid ${GOLD}; padding-left: 8px; margin: 18px 0 8px; }
h3 { font-size: 10.5pt; color: #33425c; margin: 12px 0 6px; }
p { margin: 6px 0; }
ul { margin: 6px 0; padding-left: 18px; }
li { margin: 3px 0; }
strong { color: ${NAVY}; }
a { color: #2258a8; text-decoration: none; word-break: break-all; }
code { background: #f0f3f8; padding: 1px 4px; border-radius: 3px; font-size: 9pt; }
hr { border: none; border-top: 1px solid #dfe4ec; margin: 16px 0; }
table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 9pt; }
th { background: ${NAVY}; color: #fff; text-align: left; padding: 6px 8px; font-weight: 700; }
td { border: 1px solid #dfe4ec; padding: 5px 8px; vertical-align: top; }
tbody tr:nth-child(even) { background: #f6f8fb; }
.footer { position: fixed; bottom: 6mm; left: 14mm; right: 14mm; font-size: 7.5pt; color: #9aa4b4; display: flex; justify-content: space-between; border-top: 1px solid #dfe4ec; padding-top: 4px; }
</style></head><body>
<div class="brandbar">${logo}<div><div class="name">ARGUS</div><div class="tag">RESEARCH &amp; INTELLIGENCE</div></div></div>
<div class="meta"><span class="doc">${esc(docNo)}</span><span>${esc(title)}</span><span>발행 ${dateStr} · CONFIDENTIAL</span></div>
${body}
<div class="footer"><span>ARGUS · ${esc(docNo)}</span><span>태형 사장님 내부 참고용</span></div>
</body></html>`;

const htmlPath = pdfPath.replace(/\.pdf$/, "") + ".html";
writeFileSync(htmlPath, htmlDoc, "utf8");
execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", `--print-to-pdf=${resolve(pdfPath)}`, `file://${resolve(htmlPath)}`], { stdio: "ignore" });
console.log("PDF 생성:", pdfPath, "· 문서번호:", docNo);
