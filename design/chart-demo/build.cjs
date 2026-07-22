// 차트·도형 데모 빌드 — placeholder에 네이티브 차트/도형 주입
const pptxgen = require('pptxgenjs');
const html2pptx = require('/Users/gimtaehyeong/junho/.claude/skills/pptx/scripts/html2pptx.cjs');
const OR = 'D95F10', BLUE = '2E6FCC', GREY = '8F8E8C', GRID = 'E8E8E6', TXT = '4A4A48';
(async () => {
  const pptx = new pptxgen();
  pptx.layout = 'LAYOUT_16x9';

  // ① 네이티브 바 차트 (영업이익 단일 계열 = 오렌지, 직접 라벨, 은은한 그리드)
  const r1 = await html2pptx('/tmp/chartdemo/s1.html', pptx);
  r1.slide.addChart(pptx.charts.BAR, [{
    name: '영업이익(억원)',
    labels: ['1Q25', '2Q25', '3Q25', '4Q25', '1Q26'],
    values: [2586, 3717, 2898, 2475, 4411],
  }], {
    ...r1.placeholders[0], barDir: 'col',
    chartColors: [OR],
    chartArea: { fill: { color: 'FFFFFF' } },
    catAxisLabelColor: GREY, catAxisLabelFontSize: 10,
    valAxisLabelColor: GREY, valAxisLabelFontSize: 9,
    valGridLine: { color: GRID, size: 0.5 }, catGridLine: { style: 'none' },
    valAxisLineShow: false, serAxisLineShow: false,
    showValue: true, dataLabelColor: TXT, dataLabelFontSize: 10, dataLabelPosition: 'outEnd',
    barGapWidthPct: 60,
    showLegend: false,
  });

  // ② 네이티브 도형 플로우 (셰브론 4단계 + 설명)
  const r2 = await html2pptx('/tmp/chartdemo/s2.html', pptx);
  const ph = r2.placeholders[0];
  const steps = [['시장·규제 분석', 'IMO/EU 동향 · 선주 수요'], ['제품 컨셉 설계', '선형 · 화물/연료 시스템'], ['성능 검증', '해석 · 모형시험 · 선급 승인'], ['시장 발신', 'GASTECH 발표 · 수주 지원']];
  const w = ph.w / 4.35, gap = (ph.w - w * 4) / 3;
  steps.forEach(([t, d], i) => {
    const x = ph.x + i * (w + gap);
    r2.slide.addShape(pptx.shapes.CHEVRON, {
      x, y: ph.y + 0.35, w: w + 0.22, h: 0.85,
      fill: { color: i === 3 ? OR : 'F5F6F8' }, line: { color: i === 3 ? OR : 'D8DBE0', width: 1 },
    });
    r2.slide.addText(t, { x: x + 0.12, y: ph.y + 0.35, w, h: 0.85, fontSize: 12, bold: true, fontFace: 'Malgun Gothic', color: i === 3 ? 'FFFFFF' : '4A4A48', align: 'center', valign: 'middle' });
    r2.slide.addText(d, { x, y: ph.y + 1.35, w: w + 0.22, h: 0.6, fontSize: 9, fontFace: 'Malgun Gothic', color: GREY, align: 'center', valign: 'top' });
  });
  // 강조 배지 (원 + 텍스트)
  r2.slide.addShape(pptx.shapes.OVAL, { x: ph.x + ph.w - 0.9, y: ph.y - 0.15, w: 0.55, h: 0.55, fill: { color: 'FBE3CE' }, line: { color: OR, width: 1.5 } });
  r2.slide.addText('★', { x: ph.x + ph.w - 0.9, y: ph.y - 0.15, w: 0.55, h: 0.55, fontSize: 16, color: OR, align: 'center', valign: 'middle' });

  // ③ SVG 다이어그램 슬라이드 (이미지로 이미 포함)
  await html2pptx('/tmp/chartdemo/s3.html', pptx);

  await pptx.writeFile({ fileName: '/Users/gimtaehyeong/junho/reports/chart-shape-demo.pptx' });
  console.log('done');
})().catch(e => { console.error(e.message); process.exit(1); });
