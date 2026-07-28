const pptxgen = require('pptxgenjs');
const html2pptx = require('/Users/gimtaehyeong/junho/.claude/skills/pptx/scripts/html2pptx.cjs');
(async () => {
  const pptx = new pptxgen(); pptx.layout = 'LAYOUT_16x9';
  pptx.author = '김태형'; pptx.title = '팀 AI 에이전트 아키텍처';
  try { await html2pptx('/tmp/deck-arch/s01.html', pptx); console.log('ok'); }
  catch (e) { console.log('ERROR:', e.message.slice(0,200)); }
  await pptx.writeFile({ fileName: '/Users/gimtaehyeong/junho/reports/team-agent-architecture.pptx' });
  console.log('done');
})();
