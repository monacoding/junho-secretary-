// v5 HTML 16장 → pptx
const pptxgen = require('pptxgenjs');
const html2pptx = require('/Users/gimtaehyeong/junho/.claude/skills/pptx/scripts/html2pptx.cjs');
(async () => {
  const pptx = new pptxgen();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = '김태형'; pptx.title = '도면 너머의 조선업, 세계 무대에 서기까지';
  for (let i = 1; i <= 16; i++) {
    const f = `/tmp/deckv6/s${String(i).padStart(2, '0')}.html`;
    try { await html2pptx(f, pptx); console.log(`s${i} ok`); }
    catch (e) { console.log(`s${i} ERROR: ${e.message.slice(0, 200)}`); }
  }
  await pptx.writeFile({ fileName: '/Users/gimtaehyeong/junho/reports/hanwha-tech-academy-v6.pptx' });
  console.log('done');
})();
