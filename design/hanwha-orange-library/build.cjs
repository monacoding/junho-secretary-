// 한화 오렌지 템플릿 라이브러리 HTML 19장 → pptx (+ 발표자노트 addNotes)
const pptxgen = require('pptxgenjs');
const html2pptx = require('/Users/gimtaehyeong/junho/.claude/skills/pptx/scripts/html2pptx.cjs');
const NOTES = require('/tmp/deck-orange/notes.json');
(async () => {
  const pptx = new pptxgen();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = '김태형'; pptx.title = '한화 오렌지 발표자료 템플릿 라이브러리';
  for (let i = 1; i <= 19; i++) {
    const f = `/tmp/deck-orange/s${String(i).padStart(2, '0')}.html`;
    try {
      const { slide } = await html2pptx(f, pptx);
      if (NOTES[i - 1] && slide && slide.addNotes) slide.addNotes(NOTES[i - 1]);
      console.log(`s${i} ok`);
    } catch (e) { console.log(`s${i} ERROR: ${e.message.slice(0, 200)}`); }
  }
  await pptx.writeFile({ fileName: '/Users/gimtaehyeong/junho/reports/hanwha-orange-template-library.pptx' });
  console.log('done');
})();
