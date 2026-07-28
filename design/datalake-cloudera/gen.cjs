// Data Lake · Cloudera 소개 장표 2장(한화 오렌지) — 발표 통합본의 개념 설명용.
// s01 데이터 3형제(웨어하우스/레이크/레이크하우스, 레이크하우스 강조) · s02 Cloudera 소개(하이브리드·Lakehouse·BI+AI).
const fs = require('fs');
const D = '/tmp/deck-dl';
const ORANGE = '#F37321', ODEEP = '#D95A16', OSOFT = '#FFF3EC',
      CHAR = '#2B2B2B', GREY = '#7A8699', GREYL = '#ADB9CA',
      LINE = '#E4E7EC', SOFT = '#F5F6F8', BLACK = '#111111';
const CSS = `body{width:720pt;height:405pt;margin:0;padding:0;position:relative;background:#FFFFFF;font-family:'Malgun Gothic','Apple SD Gothic Neo',sans-serif;} p,h1{margin:0;}`;
const page = b => `<!DOCTYPE html><html><head><style>${CSS}</style></head><body>${b}</body></html>`;

const header = (cat, icon, title, no) => `
<div style="position:absolute; left:0; top:0; width:720pt; height:20pt; background:${CHAR};"></div>
<div style="position:absolute; left:24pt; top:4pt; width:420pt;"><p style="font-size:9pt; color:#FFFFFF;">${cat}</p></div>
<div style="position:absolute; left:500pt; top:4pt; width:196pt;"><p style="font-size:9pt; color:#FFFFFF; text-align:right;">팀 AI 세미나&nbsp;&nbsp;<b>${no}</b></p></div>
<div style="position:absolute; left:0; top:20pt; width:720pt; height:2.5pt; background:${ORANGE};"></div>
<div style="position:absolute; left:24pt; top:36pt; width:70pt; height:52pt; background:${ORANGE};"></div>
<img src="${D}/icons/${icon}.png" style="position:absolute; left:44pt; top:47pt; width:30pt; height:30pt;" alt="">
<div style="position:absolute; left:110pt; top:36pt; width:560pt;"><p style="font-size:14pt; font-weight:bold; color:${ORANGE};">${cat}</p></div>
<div style="position:absolute; left:110pt; top:56pt; width:40pt; height:2.5pt; background:${ORANGE};"></div>
<div style="position:absolute; left:110pt; top:64pt; width:586pt;"><h1 style="font-size:16.5pt; font-weight:bold; color:${BLACK};">${title}</h1></div>
<div style="position:absolute; left:24pt; top:100pt; width:672pt; height:1px; background:${LINE};"></div>`;
const banner = (y, html) => `
<div style="position:absolute; left:24pt; top:${y}pt; width:672pt; height:46pt; background:${ORANGE};"></div>
<div style="position:absolute; left:44pt; top:${y + 12}pt; width:632pt;"><p style="font-size:12.5pt; color:#FFFFFF; font-weight:bold; text-align:center;">${html}</p></div>`;
const callout = (x, y, w, h, lines) => `
<div style="position:absolute; left:${x}pt; top:${y}pt; width:${w}pt; height:${h}pt; background:${OSOFT}; border:1.5px solid ${ORANGE}; border-radius:8pt;"></div>
<div style="position:absolute; left:${x + 18}pt; top:${y + 13}pt; width:${w - 36}pt;"><p style="font-size:10.5pt; color:${BLACK}; line-height:1.7;">${lines}</p></div>`;

const S = {};

// ── s01 데이터 3형제 ──
{
  const cards = [
    ['데이터 웨어하우스', '정형·정제된 데이터만', ['BI·리포트·집계용', '깔끔하고 빠르지만', '비싸고 유연성 낮다', '비정형은 못 담는다'], GREYL, false],
    ['데이터 레이크', '원본 그대로 대량 저장', ['정형+비정형 다 수용', '도면·문서·센서까지', '저장비 싸다', '관리 안 하면 데이터 늪'], GREYL, false],
    ['레이크하우스', '레이크 + 웨어하우스', ['둘의 장점을 결합', '확장성 + 관리·성능', 'Apache Iceberg 기반', '2026 기업 표준'], ORANGE, true],
  ];
  let c = '';
  cards.forEach(([t, sub, lines, col, hi], i) => {
    const x = 24 + i * 226;
    const bg = hi ? OSOFT : '#FFFFFF';
    c += `<div style="position:absolute; left:${x}pt; top:122pt; width:210pt; height:170pt; background:${bg}; border:1.5px solid ${col}; border-radius:8pt;"></div>
<div style="position:absolute; left:${x}pt; top:122pt; width:210pt; height:32pt; background:${col}; border-radius:8pt 8pt 0 0;"></div>
<div style="position:absolute; left:${x}pt; top:130pt; width:210pt;"><p style="font-size:12.5pt; font-weight:bold; color:#FFFFFF; text-align:center;">${t}</p></div>
<div style="position:absolute; left:${x + 16}pt; top:164pt; width:180pt;"><p style="font-size:9.5pt; font-weight:bold; color:${hi ? ODEEP : GREY};">${sub}</p></div>`;
    lines.forEach((ln, j) => {
      c += `<div style="position:absolute; left:${x + 16}pt; top:${188 + j * 22}pt; width:178pt;"><p style="font-size:9.5pt; color:${GREY};">· ${ln}</p></div>`;
    });
    if (hi) c += `<div style="position:absolute; left:${x + 60}pt; top:100pt; width:90pt;"><p style="font-size:9.5pt; font-weight:bold; color:${ODEEP}; text-align:center;">▼ 우리 회사</p></div>`;
  });
  S.s01 = page(header('참고 · 개념', 'layers-white', 'Data Lake — 데이터를 담는 세 가지 방식', 'DL')
    + c + banner(306, '원본을 다 담고(레이크) 관리·AI까지(웨어하우스) — 그게 <span style="color:#FFE6D6;">레이크하우스</span>, 우리 회사가 택한 구조입니다.'));
}

// ── s02 Cloudera 소개 ──
{
  const cols = [
    ['cloud-white', '하이브리드 · 온프렘', '데이터를 회사 밖으로<br>안 내보내고 사내에서.<br>보안 민감 산업<br>(조선·방산·금융)에 강함'],
    ['layers-white', 'Open Lakehouse', 'Iceberg 기반 개방형.<br>벤더 락인 없이<br>BI도 AI도 같은<br>데이터를 함께 쓴다'],
    ['sparkles-white', 'BI + AI 한 판', '분석과 생성형 AI를<br>한 거버넌스에서.<br>Cloudera AI로<br>사내 LLM까지 서빙'],
  ];
  let c = '';
  cols.forEach(([ic, t, b], i) => {
    const x = 24 + i * 232;
    c += `<img src="${D}/icons/${ic}.png" style="position:absolute; left:${x + 8}pt; top:158pt; width:28pt; height:28pt;" alt="">
<div style="position:absolute; left:${x + 8}pt; top:198pt; width:208pt;"><p style="font-size:12.5pt; font-weight:bold; color:${ORANGE};">${t}</p></div>
<div style="position:absolute; left:${x + 8}pt; top:218pt; width:150pt; height:1.5pt; background:${ORANGE}; opacity:0.4;"></div>
<div style="position:absolute; left:${x + 8}pt; top:229pt; width:206pt;"><p style="font-size:10.5pt; color:${GREY}; line-height:1.7;">${b}</p></div>`
      + (i < 2 ? `<div style="position:absolute; left:${x + 224}pt; top:158pt; width:1px; height:140pt; background:${LINE};"></div>` : '');
  });
  S.s02 = page(header('참고 · 개념', 'cloud-white', 'Cloudera — 우리 회사 데이터플랫폼의 기반', '02')
    + callout(24, 118, 672, 34, '<b>Cloudera</b> — 옛 하둡(Hadoop) 빅데이터의 대표주자에서, 지금은 하이브리드 데이터·AI 플랫폼(CDP)으로.')
    + c + banner(306, '도면·규격을 <span style="color:#FFE6D6;">회사 밖에 내보내지 않고</span> 사내에서 안전하게 AI에 태우는 기반입니다.'));
}

Object.entries(S).forEach(([k, html]) => fs.writeFileSync(`${D}/${k}.html`, html));
console.log('slides:', Object.keys(S).length);
