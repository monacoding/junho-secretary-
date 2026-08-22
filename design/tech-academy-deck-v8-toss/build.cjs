// v8 빌드 — 토스 토큰으로 네이티브 도형·차트 주입
const pptxgen = require('pptxgenjs');
const html2pptx = require('/Users/gimtaehyeong/junho/.claude/skills/pptx/scripts/html2pptx.cjs');
const BLUE = '3182F6', BLUED = '1B64DA', WEAK = 'E8F3FF', FG = '191F28', BODY = '4E5968', MUTED = '8B95A1', SURF = 'F2F4F6', BORD = 'E5E8EB';
const F = 'Malgun Gothic';

(async () => {
  const pptx = new pptxgen();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = '김태형'; pptx.title = '도면 너머의 조선업, 세계 무대에 서기까지';
  const results = [];
  for (let i = 1; i <= 16; i++) {
    const f = `/tmp/deckv8/s${String(i).padStart(2, '0')}.html`;
    try { results[i] = await html2pptx(f, pptx); console.log(`s${i} ok`); }
    catch (e) { console.log(`s${i} ERROR: ${e.message.slice(0, 250)}`); }
  }

  // s03: 경력 스텝 — 토스식 라운드 카드 + 화살표
  {
    const { slide, placeholders } = results[3];
    const ph = placeholders[0];
    const steps = [
      ['인하대학교', '조선해양공학과', '조선해양공학 전공'],
      ['현대중공업', '가스선 기본설계', 'LNG·가스운반선 기본설계 수행'],
      ['현대중공업', '선장설계 프로세스과', '설계 프로세스 개선 업무 (파견)'],
      ['한화오션', '상선제품개발팀', '차세대 상선 제품 개발 · 현재 재직'],
    ];
    const w = ph.w / 4.45, gap = (ph.w - w * 4) / 3;
    steps.forEach(([org, role, desc], i) => {
      const x = ph.x + i * (w + gap), hot = i === 3;
      slide.addShape(pptx.shapes.ROUNDED_RECTANGLE, {
        x, y: ph.y + 0.25, w, h: 1.0, rectRadius: 0.12,
        fill: { color: hot ? BLUE : SURF }, line: { type: 'none' },
      });
      slide.addText([
        { text: org, options: { bold: true, fontSize: 11.5, breakLine: true } },
        { text: role, options: { fontSize: 9.5 } },
      ], { x: x + 0.05, y: ph.y + 0.25, w: w - 0.1, h: 1.0, fontFace: F, color: hot ? 'FFFFFF' : FG, align: 'center', valign: 'middle', lineSpacingMultiple: 1.2 });
      slide.addText(desc, { x: x - 0.08, y: ph.y + 1.35, w: w + 0.16, h: 0.5, fontSize: 8.5, fontFace: F, color: MUTED, align: 'center', valign: 'top' });
      if (i < 3) slide.addText('→', { x: x + w - 0.02, y: ph.y + 0.55, w: gap + 0.04, h: 0.4, fontSize: 13, bold: true, fontFace: F, color: BLUE, align: 'center' });
    });
  }

  // s08: 규제 타임라인
  {
    const { slide, placeholders } = results[8];
    const ph = placeholders[0];
    const cy = ph.y + ph.h * 0.5;
    slide.addShape(pptx.shapes.LINE, { x: ph.x + 0.15, y: cy, w: ph.w - 0.3, h: 0, line: { color: BORD, width: 2 } });
    const miles = [
      ["'23", 'EEXI·CII 시행', false],
      ["'24", 'EU ETS 해운 적용', false],
      ["'25", 'FuelEU Maritime', false],
      ["'27~", 'IMO GFI (1년 연기)', true],
      ['2050', 'Net-Zero 목표', true],
    ];
    miles.forEach(([yr, label, hot], i) => {
      const cx = ph.x + 0.35 + i * ((ph.w - 0.7) / 4);
      const r = hot ? 0.085 : 0.06;
      slide.addShape(pptx.shapes.OVAL, {
        x: cx - r, y: cy - r, w: r * 2, h: r * 2,
        fill: { color: hot ? BLUE : 'FFFFFF' }, line: { color: hot ? BLUE : MUTED, width: 1.5 },
      });
      slide.addText(yr, { x: cx - 0.5, y: cy - 0.42, w: 1.0, h: 0.25, fontSize: 10, bold: true, fontFace: F, color: hot ? BLUED : FG, align: 'center' });
      slide.addText(label, { x: cx - 0.75, y: cy + 0.12, w: 1.5, h: 0.35, fontSize: 8.5, fontFace: F, color: BODY, align: 'center', valign: 'top' });
    });
  }

  // s09: 암모니아 물동량 차트 (토스 블루)
  {
    const { slide, placeholders } = results[9];
    slide.addChart(pptx.charts.BAR, [{
      name: '해상 운송 암모니아(백만 톤)',
      labels: ['2025', '2030', '2035'],
      values: [8, 26, 40],
    }], {
      ...placeholders[0], barDir: 'bar',
      chartColors: [BLUE],
      chartArea: { fill: { color: 'FFFFFF' } },
      catAxisLabelColor: FG, catAxisLabelFontSize: 10, catAxisLabelFontBold: true,
      valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
      showValue: true, dataLabelColor: FG, dataLabelFontSize: 10, dataLabelPosition: 'outEnd',
      barGapWidthPct: 45, showLegend: false, catAxisOrientation: 'maxMin',
    });
  }

  await pptx.writeFile({ fileName: '/Users/gimtaehyeong/junho/reports/hanwha-tech-academy-v8-toss.pptx' });
  console.log('done');
})().catch(e => { console.error(e); process.exit(1); });
