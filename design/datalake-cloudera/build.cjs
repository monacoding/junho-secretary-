const pptxgen = require('pptxgenjs');
const html2pptx = require('/Users/gimtaehyeong/junho/.claude/skills/pptx/scripts/html2pptx.cjs');
(async () => {
  const pptx = new pptxgen(); pptx.layout = 'LAYOUT_16x9';
  pptx.author = '김태형'; pptx.title = 'Data Lake · Cloudera 소개';
  for (let i = 1; i <= 2; i++) {
    const f = `/tmp/deck-dl/s${String(i).padStart(2,'0')}.html`;
    try { await html2pptx(f, pptx); console.log(`s${i} ok`); } catch (e) { console.log(`s${i} ERR: ${e.message.slice(0,150)}`); }
  }
  await pptx.writeFile({ fileName: '/Users/gimtaehyeong/junho/reports/datalake-cloudera-intro.pptx' });
  console.log('done');
})();
