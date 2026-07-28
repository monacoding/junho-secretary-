const pptxgen = require('pptxgenjs');
const html2pptx = require('/Users/gimtaehyeong/junho/.claude/skills/pptx/scripts/html2pptx.cjs');
(async () => {
  const pptx = new pptxgen(); pptx.layout = 'LAYOUT_16x9';
  pptx.author = '김태형'; pptx.title = '챗봇을 넘어서, 우리 팀의 다음 AI (최종 통합본)';
  for (let i = 1; i <= 16; i++) {
    const f = `/tmp/deck-final/s${String(i).padStart(2,'0')}.html`;
    try { await html2pptx(f, pptx); console.log(`s${i} ok`); }
    catch (e) { console.log(`s${i} ERR: ${e.message.slice(0,150)}`); }
  }
  await pptx.writeFile({ fileName: '/Users/gimtaehyeong/junho/reports/ai-team-intro-FINAL.pptx' });
  console.log('done');
})();
