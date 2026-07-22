// v7 빌드 — html2pptx + placeholder에 네이티브 차트·도형 주입
const pptxgen = require('pptxgenjs');
const html2pptx = require('/Users/gimtaehyeong/junho/.claude/skills/pptx/scripts/html2pptx.cjs');
const OR = 'D95F10', ORL = 'F37321', PEACH = 'FBE3CE', GREY = '8F8E8C', GREYL = 'B5B4B2', SOFT = 'F5F6F8', LINEC = 'D8DBE0', TXT = '4A4A48', GRID = 'E8E8E6';
const F = 'Malgun Gothic';

(async () => {
  const pptx = new pptxgen();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = '김태형'; pptx.title = '도면 너머의 조선업, 세계 무대에 서기까지';
  const results = [];
  for (let i = 1; i <= 16; i++) {
    const f = `/tmp/deckv7/s${String(i).padStart(2, '0')}.html`;
    try { results[i] = await html2pptx(f, pptx); console.log(`s${i} ok`); }
    catch (e) { console.log(`s${i} ERROR: ${e.message.slice(0, 200)}`); }
  }

  // ── s03: 경력 셰브론 플로우 ──
  {
    const { slide, placeholders } = results[3];
    const ph = placeholders[0];
    const steps = [
      ['인하대학교', '조선해양공학과', '조선해양공학 전공'],
      ['현대중공업', '가스선 기본설계', 'LNG·가스운반선 기본설계 수행'],
      ['현대중공업', '선장설계 프로세스과', '설계 프로세스 개선 업무 (파견)'],
      ['한화오션', '상선제품개발팀', '차세대 상선 제품 개발 · 현재 재직'],
    ];
    const w = ph.w / 4.35, gap = (ph.w - w * 4) / 3;
    steps.forEach(([org, role, desc], i) => {
      const x = ph.x + i * (w + gap), hot = i === 3;
      slide.addShape(pptx.shapes.CHEVRON, {
        x, y: ph.y + 0.28, w: w + 0.22, h: 0.95,
        fill: { color: hot ? OR : SOFT }, line: { color: hot ? OR : LINEC, width: 1 },
      });
      slide.addText([
        { text: org, options: { bold: true, fontSize: 11.5, breakLine: true } },
        { text: role, options: { fontSize: 9.5 } },
      ], { x: x + 0.14, y: ph.y + 0.28, w, h: 0.95, fontFace: F, color: hot ? 'FFFFFF' : TXT, align: 'center', valign: 'middle', lineSpacingMultiple: 1.15 });
      slide.addText(desc, { x: x - 0.05, y: ph.y + 1.32, w: w + 0.32, h: 0.5, fontSize: 8.5, fontFace: F, color: GREY, align: 'center', valign: 'top' });
    });
  }

  // ── s08: 규제 타임라인 (라인 + 마일스톤) ──
  {
    const { slide, placeholders } = results[8];
    const ph = placeholders[0];
    const cy = ph.y + ph.h * 0.52;
    slide.addShape(pptx.shapes.LINE, { x: ph.x + 0.15, y: cy, w: ph.w - 0.3, h: 0, line: { color: GREYL, width: 1.5 } });
    const miles = [
      ["'23", 'EEXI·CII 시행', false],
      ["'24", 'EU ETS 해운 적용', false],
      ["'25", 'FuelEU Maritime', false],
      ["'27~", 'IMO GFI (1년 연기)', true],
      ['2050', 'Net-Zero 목표', true],
    ];
    miles.forEach(([yr, label, hot], i) => {
      const cx = ph.x + 0.35 + i * ((ph.w - 0.7) / 4);
      const r = hot ? 0.09 : 0.065;
      slide.addShape(pptx.shapes.OVAL, {
        x: cx - r, y: cy - r, w: r * 2, h: r * 2,
        fill: { color: hot ? OR : 'FFFFFF' }, line: { color: hot ? OR : GREYL, width: 1.5 },
      });
      slide.addText(yr, { x: cx - 0.5, y: cy - 0.42, w: 1.0, h: 0.25, fontSize: 10, bold: true, fontFace: F, color: hot ? OR : TXT, align: 'center' });
      slide.addText(label, { x: cx - 0.75, y: cy + 0.12, w: 1.5, h: 0.35, fontSize: 8.5, fontFace: F, color: GREY, align: 'center', valign: 'top' });
    });
  }

  // ── s09: 암모니아 물동량 전망 차트 ──
  {
    const { slide, placeholders } = results[9];
    slide.addChart(pptx.charts.BAR, [{
      name: '해상 운송 암모니아(백만 톤)',
      labels: ['2025', '2030', '2035'],
      values: [8, 26, 40],
    }], {
      ...placeholders[0], barDir: 'bar',
      chartColors: [OR],
      chartArea: { fill: { color: 'FFFFFF' } },
      catAxisLabelColor: TXT, catAxisLabelFontSize: 10, catAxisLabelFontBold: true,
      valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
      showValue: true, dataLabelColor: TXT, dataLabelFontSize: 10, dataLabelPosition: 'outEnd',
      barGapWidthPct: 45, showLegend: false, catAxisOrientation: 'maxMin',
    });
  }

  await pptx.writeFile({ fileName: '/Users/gimtaehyeong/junho/reports/hanwha-tech-academy-v7.pptx' });
  console.log('done');
})().catch(e => { console.error(e); process.exit(1); });
