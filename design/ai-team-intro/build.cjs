// 팀 AI 소개 덱 HTML 13장 → pptx (공식 pptx 스킬 html2pptx 사용)
const pptxgen = require('pptxgenjs');
const html2pptx = require('/Users/gimtaehyeong/junho/.claude/skills/pptx/scripts/html2pptx.cjs');
(async () => {
  const pptx = new pptxgen();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = '김태형'; pptx.title = '챗봇을 넘어서, 우리 팀의 다음 AI';
  for (let i = 1; i <= 13; i++) {
    const f = `/tmp/deck-ai/s${String(i).padStart(2, '0')}.html`;
    try { await html2pptx(f, pptx); console.log(`s${i} ok`); }
    catch (e) { console.log(`s${i} ERROR: ${e.message.slice(0, 200)}`); }
  }
  await pptx.writeFile({ fileName: '/Users/gimtaehyeong/junho/reports/ai-team-intro.pptx' });
  console.log('done');
})();
