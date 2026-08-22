// 한화 오렌지 발표자료 템플릿 라이브러리 — 재사용 레이아웃 17종.
// 각 장 = 레이아웃 데모(플레이스홀더) + 하단 USE WHEN 가이드. 발표자노트는 notes.json 으로 내보내 build.cjs 가 slide.addNotes 로 부착.
// 표지 + 인덱스 + 17 레이아웃 = 19장. 한화 시그니처 오렌지(#F37321) 기반.
const fs = require('fs');
const D = '/tmp/deck-orange';
const ORANGE = '#F37321', ODEEP = '#D95A16', OSOFT = '#FFF3EC',
      CHAR = '#2B2B2B', NAVY = '#1F3A5F', GREY = '#7A8699', GREYL = '#ADB9CA',
      LINE = '#E4E7EC', SOFT = '#F5F6F8', BLACK = '#111111';

const CSS = `
body { width: 720pt; height: 405pt; margin: 0; padding: 0; display: flex; position: relative; background: #FFFFFF; font-family: 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif; }
p, h1, h2, h3 { margin: 0; }`;
const page = body => `<!DOCTYPE html><html><head><style>${CSS}</style></head><body>${body}</body></html>`;

// 공통 헤더(오렌지 아이콘 박스 + 카테고리 + 액션타이틀)
const header = (cat, icon, title, no) => `
<div style="position:absolute; left:0; top:0; width:720pt; height:20pt; background:${CHAR};"></div>
<div style="position:absolute; left:24pt; top:4pt; width:420pt;"><p style="font-size:9pt; color:#FFFFFF;">${cat}</p></div>
<div style="position:absolute; left:500pt; top:4pt; width:196pt;"><p style="font-size:9pt; color:#FFFFFF; text-align:right;">한화 오렌지 템플릿 라이브러리&nbsp;&nbsp;<b>${no}</b></p></div>
<div style="position:absolute; left:0; top:20pt; width:720pt; height:2.5pt; background:${ORANGE};"></div>
<div style="position:absolute; left:24pt; top:36pt; width:70pt; height:52pt; background:${ORANGE};"></div>
<img src="${D}/icons/${icon}.png" style="position:absolute; left:44pt; top:47pt; width:30pt; height:30pt;" alt="">
<div style="position:absolute; left:110pt; top:36pt; width:560pt;"><p style="font-size:14pt; font-weight:bold; color:${ORANGE};">${cat}</p></div>
<div style="position:absolute; left:110pt; top:56pt; width:40pt; height:2.5pt; background:${ORANGE};"></div>
<div style="position:absolute; left:110pt; top:64pt; width:586pt;"><h1 style="font-size:16.5pt; font-weight:bold; color:${BLACK};">${title}</h1></div>
<div style="position:absolute; left:24pt; top:100pt; width:672pt; height:1px; background:${LINE};"></div>`;

// 하단 USE WHEN 가이드 라인(라이브러리 안내용 — 실제 발표에선 지운다)
const useWhen = t => `
<div style="position:absolute; left:24pt; top:378pt; width:672pt; height:1px; background:${LINE};"></div>
<div style="position:absolute; left:24pt; top:385pt; width:672pt;"><p style="font-size:9pt; color:${ODEEP};"><b>USE WHEN</b>&nbsp;&nbsp;<span style="color:${GREY};">${t}</span></p></div>`;

// ── 재사용 컴포넌트 ──
const col3 = cols => cols.map(([ic, t, b], i) => {
  const x = 24 + i * 232;
  return `<img src="${D}/icons/${ic}.png" style="position:absolute; left:${x + 8}pt; top:120pt; width:28pt; height:28pt;" alt="">
<div style="position:absolute; left:${x + 8}pt; top:158pt; width:208pt;"><p style="font-size:12.5pt; font-weight:bold; color:${ORANGE};">${t}</p></div>
<div style="position:absolute; left:${x + 8}pt; top:178pt; width:150pt; height:1.5pt; background:${ORANGE}; opacity:0.4;"></div>
<div style="position:absolute; left:${x + 8}pt; top:189pt; width:206pt;"><p style="font-size:10.5pt; color:${GREY}; line-height:1.7;">${b}</p></div>`
    + (i < 2 ? `<div style="position:absolute; left:${x + 224}pt; top:120pt; width:1px; height:150pt; background:${LINE};"></div>` : '');
}).join('');

const banner = (y, html) => `
<div style="position:absolute; left:24pt; top:${y}pt; width:672pt; height:46pt; background:${ORANGE};"></div>
<div style="position:absolute; left:44pt; top:${y + 12}pt; width:632pt;"><p style="font-size:13pt; color:#FFFFFF; font-weight:bold; text-align:center;">${html}</p></div>`;

const callout = (x, y, w, h, lines) => `
<div style="position:absolute; left:${x}pt; top:${y}pt; width:${w}pt; height:${h}pt; background:${OSOFT}; border:1.5px solid ${ORANGE}; border-radius:8pt;"></div>
<div style="position:absolute; left:${x + 18}pt; top:${y + 13}pt; width:${w - 36}pt;"><p style="font-size:10.5pt; color:${BLACK}; line-height:1.7;">${lines}</p></div>`;

const S = {}, NOTES = [];
const add = (key, html, note) => { S[key] = page(html); NOTES.push(note); };

// ── 01 라이브러리 표지 ──
add('s01', `
<div style="position:absolute; left:0; top:0; width:14pt; height:405pt; background:${ORANGE};"></div>
<div style="position:absolute; left:0; top:0; width:720pt; height:8pt; background:${CHAR};"></div>
<div style="position:absolute; left:56pt; top:100pt; width:300pt;"><p style="font-size:12pt; font-weight:bold; color:${ODEEP}; letter-spacing:2pt;">TEMPLATE LIBRARY</p></div>
<div style="position:absolute; left:56pt; top:132pt; width:580pt;"><h1 style="font-size:31pt; font-weight:bold; color:${CHAR}; line-height:1.3;">한화 오렌지<br>발표자료 템플릿 라이브러리</h1></div>
<div style="position:absolute; left:58pt; top:246pt; width:120pt; height:4pt; background:${ORANGE};"></div>
<div style="position:absolute; left:56pt; top:262pt; width:600pt;"><p style="font-size:13pt; color:${GREY}; line-height:1.7;">재사용 레이아웃 17종 · 각 장 USE WHEN 가이드 + 발표자노트 포함</p></div>
<div style="position:absolute; left:56pt; top:352pt; width:500pt;"><p style="font-size:10.5pt; color:${BLACK}; font-weight:bold;">한 벌 골라 채우면 바로 발표 — 조립식 슬라이드 키트</p></div>
<img src="${D}/logo.png" style="position:absolute; left:614pt; top:372pt; width:70pt; height:24pt;" alt="">`,
'라이브러리 표지. 이 덱은 발표 자체가 아니라, 다음 발표를 조립하는 부품 상자다. 각 레이아웃 장의 하단 USE WHEN 을 보고 필요한 것만 골라 새 덱으로 복사한 뒤, 플레이스홀더 텍스트를 실제 내용으로 바꾸면 된다. 실제 발표본에서는 하단 USE WHEN 가이드 라인을 반드시 지운다.');

// ── 02 인덱스 (17종 목록) ──
{
  const idx = [
    ['01','Cover','발표 첫 장'], ['02','Section Divider','장(章)이 바뀔 때'], ['03','Agenda','목차·오늘 할 이야기'],
    ['04','Big Statement','핵심 한 문장을 각인'], ['05','Three Columns','3개 축으로 병렬 설명'], ['06','Two-Column','두 개념을 나란히'],
    ['07','Before → After','변화·개선을 대비'], ['08','Process Steps','순서가 있는 절차'], ['09','Timeline','시간축·로드맵'],
    ['10','Bullet List','항목별 설명 나열'], ['11','KPI Highlight','숫자·성과 강조'], ['12','2×2 Matrix','두 축으로 분류'],
    ['13','Icon Grid','기능·요소 6개 이하'], ['14','Table','정형 데이터 비교'], ['15','Quote / Callout','인용·핵심 강조'],
    ['16','Proposal / Ask','결정·요청 사항'], ['17','Closing','마무리·감사'],
  ];
  let rows = '';
  idx.forEach(([n, t, u], i) => {
    const col = Math.floor(i / 9), row = i % 9;
    const x = 24 + col * 348, y = 112 + row * 29;
    rows += `<div style="position:absolute; left:${x}pt; top:${y}pt; width:26pt;"><p style="font-size:10pt; font-weight:bold; color:${ORANGE};">${n}</p></div>
<div style="position:absolute; left:${x + 30}pt; top:${y}pt; width:130pt;"><p style="font-size:10.5pt; font-weight:bold; color:${BLACK};">${t}</p></div>
<div style="position:absolute; left:${x + 158}pt; top:${y}pt; width:168pt;"><p style="font-size:9pt; color:${GREY};">${u}</p></div>`;
  });
  add('s02', `
<div style="position:absolute; left:0; top:0; width:720pt; height:8pt; background:${CHAR};"></div>
<div style="position:absolute; left:24pt; top:22pt; width:400pt;"><h1 style="font-size:22pt; font-weight:bold; color:${ORANGE};">17 Layouts</h1></div>
<div style="position:absolute; left:24pt; top:58pt; width:78pt; height:5pt; background:${ORANGE};"></div>
<div style="position:absolute; left:440pt; top:38pt; width:256pt;"><p style="font-size:8.5pt; color:${GREY}; text-align:right;">한화 오렌지 템플릿 라이브러리 · 인덱스</p></div>
${rows}`,
  '인덱스. 왼쪽 번호는 이 덱에서의 장 번호이자 레이아웃 ID. 새 발표를 짤 때 "03·05·07·09·16" 처럼 레이아웃 번호로 뼈대를 먼저 정한 뒤 살을 붙이면 빠르다. 오른쪽 한 줄이 각 레이아웃의 선택 기준.');
}

// ── 03 Cover ──
add('s03', `
<div style="position:absolute; left:0; top:0; width:14pt; height:378pt; background:${ORANGE};"></div>
<div style="position:absolute; left:56pt; top:70pt; width:300pt;"><p style="font-size:11pt; font-weight:bold; color:${ODEEP}; letter-spacing:2pt;">CATEGORY / EVENT</p></div>
<div style="position:absolute; left:56pt; top:100pt; width:580pt;"><h1 style="font-size:30pt; font-weight:bold; color:${CHAR}; line-height:1.28;">발표 제목이 들어가는 자리<br>두 줄까지 권장</h1></div>
<div style="position:absolute; left:58pt; top:206pt; width:120pt; height:4pt; background:${ORANGE};"></div>
<div style="position:absolute; left:56pt; top:222pt; width:600pt;"><p style="font-size:12.5pt; color:${GREY};">한 줄 부제 — 이 발표가 무엇을 남기려 하는가</p></div>
<div style="position:absolute; left:56pt; top:330pt; width:400pt;"><p style="font-size:10pt; color:${BLACK}; font-weight:bold;">소속 · 발표자</p></div>
<div style="position:absolute; left:520pt; top:330pt; width:164pt;"><p style="font-size:9.5pt; color:${GREY}; text-align:right;">YYYY. M.</p></div>
<img src="${D}/logo.png" style="position:absolute; left:614pt; top:348pt; width:70pt; height:24pt;" alt="">`
+ useWhen('발표의 첫 장. 제목·부제·발표자·날짜만. 세부 내용은 절대 넣지 않는다 — 표지는 기대를 여는 자리다.'),
'Cover. 제목은 두 줄 이내, 부제는 "그래서 뭐가 달라지나"를 한 줄로. 발표자노트에 오프닝 멘트(첫 15초 훅)를 적어두면 긴장해도 시작이 매끄럽다.');

// ── 04 Section Divider ──
add('s04', `
<div style="position:absolute; left:0; top:0; width:720pt; height:405pt; background:${CHAR};"></div>
<div style="position:absolute; left:0; top:170pt; width:720pt; height:66pt; background:${ORANGE};"></div>
<div style="position:absolute; left:56pt; top:96pt; width:300pt;"><p style="font-size:15pt; font-weight:bold; color:${ORANGE};">SECTION 0X</p></div>
<div style="position:absolute; left:56pt; top:184pt; width:600pt;"><h1 style="font-size:30pt; font-weight:bold; color:#FFFFFF;">이 장에서 다룰 주제</h1></div>
<div style="position:absolute; left:56pt; top:262pt; width:600pt;"><p style="font-size:12pt; color:${GREYL};">한 줄로 이 장의 목적을 예고 — 청중의 방향 감각을 잡아준다</p></div>`
+ useWhen('발표가 다음 장(章)으로 넘어갈 때. 청중에게 "지금부터 화제가 바뀝니다" 신호를 준다.'),
'Section Divider. 긴 발표에서 리듬을 끊어 주는 장. 여기서 잠깐 멈춰 "여기까지 질문 있으세요?" 하고 호흡을 주면 좋다.');

// ── 05 Agenda ──
{
  const items = [['오늘 할 이야기 ①','한 줄 설명'],['오늘 할 이야기 ②','한 줄 설명'],['오늘 할 이야기 ③','한 줄 설명'],['오늘 할 이야기 ④','한 줄 설명']];
  let r = '';
  items.forEach(([t,b],i)=>{ const y=124+i*54;
    r+=`<div style="position:absolute; left:24pt; top:${y}pt; width:34pt; height:34pt; background:${OSOFT}; border:1.5px solid ${ORANGE}; border-radius:8pt;"></div>
<div style="position:absolute; left:24pt; top:${y+8}pt; width:34pt;"><p style="font-size:15pt; font-weight:bold; color:${ORANGE}; text-align:center;">${i+1}</p></div>
<div style="position:absolute; left:74pt; top:${y+1}pt; width:600pt;"><p style="font-size:14pt; font-weight:bold; color:${BLACK};">${t}</p></div>
<div style="position:absolute; left:74pt; top:${y+24}pt; width:600pt;"><p style="font-size:10pt; color:${GREY};">${b}</p></div>`; });
  add('s05', header('AGENDA','layers-white','오늘 할 이야기','05')+r+useWhen('목차. 항목 3~5개가 적당. 발표 초반, 청중에게 전체 지도를 먼저 준다.'),
  'Agenda. 각 항목이 뒤의 어느 섹션과 연결되는지 미리 말해준다. 항목이 6개를 넘으면 묶어서 3~5개로 줄인다.');
}

// ── 06 Big Statement ──
add('s06', `
<div style="position:absolute; left:0; top:0; width:720pt; height:405pt; background:${OSOFT};"></div>
<div style="position:absolute; left:0; top:0; width:14pt; height:405pt; background:${ORANGE};"></div>
<div style="position:absolute; left:80pt; top:150pt; width:80pt; height:5pt; background:${ORANGE};"></div>
<div style="position:absolute; left:80pt; top:172pt; width:580pt;"><h1 style="font-size:29pt; font-weight:bold; color:${CHAR}; line-height:1.4;">가장 중요한 한 문장을<br>여기에 크게 둔다</h1></div>
<div style="position:absolute; left:80pt; top:282pt; width:560pt;"><p style="font-size:13pt; color:${GREY};">— 부연 한 줄, 또는 출처</p></div>`
+ useWhen('딱 한 메시지만 남기고 싶을 때. 데이터·목록 없이 문장 하나로 각인시킨다.'),
'Big Statement. 이 장에서는 말을 아낀다. 문장을 읽고 3초 침묵 — 그 여백이 메시지를 박는다. 발표 전체에 한두 번만 써야 힘이 있다.');

// ── 07 Three Columns ──
add('s07', header('THREE COLUMNS','sparkles-white','세 축으로 나눠 설명','07')
  + col3([['sparkles-white','축 ①','첫 번째 관점.<br>핵심을 두세 줄로<br>압축해 설명'],['brain-white','축 ②','두 번째 관점.<br>서로 대등한<br>무게로'],['target-white','축 ③','세 번째 관점.<br>병렬 구조가<br>이해를 돕는다']])
  + `<div style="position:absolute; left:24pt; top:284pt; width:672pt; height:1px; background:${LINE};"></div>`
  + useWhen('하나의 주제를 대등한 3개 관점으로 나눌 때. 항목이 대등하고 순서가 없을 때 가장 강하다.'),
'Three Columns. 세 기둥은 무게가 같아야 한다. 하나가 유독 길면 균형이 깨진다 — 분량을 맞춰 다듬는다. 아이콘 박스는 흰 아이콘이 오렌지 위에 오는 구조.');

// ── 08 Two-Column ──
add('s08', header('TWO-COLUMN','layers-white','두 개념을 나란히','08')
  + `<div style="position:absolute; left:24pt; top:120pt; width:324pt; height:150pt; background:${SOFT}; border-radius:8pt;"></div>
<div style="position:absolute; left:44pt; top:138pt; width:284pt;"><p style="font-size:14pt; font-weight:bold; color:${NAVY};">왼쪽 개념</p></div>
<div style="position:absolute; left:44pt; top:164pt; width:150pt; height:1.5pt; background:${NAVY}; opacity:0.4;"></div>
<div style="position:absolute; left:44pt; top:176pt; width:288pt;"><p style="font-size:10.5pt; color:${GREY}; line-height:1.75;">특징·장점·조건을<br>세 줄 안팎으로.</p></div>
<div style="position:absolute; left:372pt; top:120pt; width:324pt; height:150pt; background:${OSOFT}; border-radius:8pt;"></div>
<div style="position:absolute; left:392pt; top:138pt; width:284pt;"><p style="font-size:14pt; font-weight:bold; color:${ORANGE};">오른쪽 개념</p></div>
<div style="position:absolute; left:392pt; top:164pt; width:150pt; height:1.5pt; background:${ORANGE}; opacity:0.4;"></div>
<div style="position:absolute; left:392pt; top:176pt; width:288pt;"><p style="font-size:10.5pt; color:${GREY}; line-height:1.75;">대비되는 특징을<br>같은 틀로.</p></div>`
  + callout(24, 288, 672, 46, '두 블록은 <b>같은 형식</b>으로 채운다 — 형식이 같아야 내용 차이가 선명해진다.')
  + useWhen('두 개념·선택지를 대등하게 비교할 때(승패 아님). 좌우 대칭으로 차이를 드러낸다.'),
'Two-Column. 좌우 항목의 줄 수·순서를 맞춘다. "A는 장점만, B는 단점만" 처럼 비대칭으로 채우면 편파적으로 보인다.');

// ── 09 Before → After ──
add('s09', header('BEFORE → AFTER','target-white','변화를 대비해 보여주기','09')
  + `<div style="position:absolute; left:24pt; top:120pt; width:300pt; height:150pt; background:#FFFFFF; border:1.5px solid ${GREYL}; border-radius:8pt;"></div>
<div style="position:absolute; left:24pt; top:120pt; width:300pt; height:26pt; background:${GREYL}; border-radius:8pt 8pt 0 0;"></div>
<div style="position:absolute; left:40pt; top:125pt; width:270pt;"><p style="font-size:11pt; font-weight:bold; color:#FFFFFF;">BEFORE — 지금</p></div>
<div style="position:absolute; left:40pt; top:160pt; width:272pt;"><p style="font-size:11pt; color:${GREY}; line-height:1.7;">현재의 방식과 그 한계.<br>구체적 불편을 한둘.</p></div>
<div style="position:absolute; left:336pt; top:186pt; width:48pt;"><p style="font-size:24pt; font-weight:bold; color:${ORANGE}; text-align:center;">→</p></div>
<div style="position:absolute; left:396pt; top:120pt; width:300pt; height:150pt; background:${OSOFT}; border:1.5px solid ${ORANGE}; border-radius:8pt;"></div>
<div style="position:absolute; left:396pt; top:120pt; width:300pt; height:26pt; background:${ORANGE}; border-radius:8pt 8pt 0 0;"></div>
<div style="position:absolute; left:412pt; top:125pt; width:270pt;"><p style="font-size:11pt; font-weight:bold; color:#FFFFFF;">AFTER — 개선</p></div>
<div style="position:absolute; left:412pt; top:160pt; width:272pt;"><p style="font-size:11pt; color:${BLACK}; line-height:1.7;">바뀐 방식과 효과.<br>가능하면 숫자로.</p></div>`
  + useWhen('개선·도입 효과를 보여줄 때. 왼쪽 불편 → 오른쪽 해결의 대비가 설득의 핵심.'),
'Before → After. AFTER 는 반드시 BEFORE 의 불편을 정확히 해소해야 한다. 효과는 "빨라졌다"보다 "반나절→10분"처럼 숫자로.');

// ── 10 Process Steps ──
{
  const steps=['수집·정의','설계','실행','검증'];
  let t=`<div style="position:absolute; left:60pt; top:200pt; width:600pt; height:3pt; background:${LINE};"></div>`;
  steps.forEach((s,i)=>{ const cx=108+i*172;
    t+=`<div style="position:absolute; left:${cx-16}pt; top:186pt; width:32pt; height:32pt; background:${ORANGE}; border-radius:50%;"></div>
<div style="position:absolute; left:${cx-16}pt; top:193pt; width:32pt;"><p style="font-size:13pt; font-weight:bold; color:#FFFFFF; text-align:center;">${i+1}</p></div>
<div style="position:absolute; left:${cx-80}pt; top:146pt; width:160pt;"><p style="font-size:13pt; font-weight:bold; color:${BLACK}; text-align:center;">${s}</p></div>
<div style="position:absolute; left:${cx-80}pt; top:230pt; width:160pt;"><p style="font-size:10pt; color:${GREY}; text-align:center; line-height:1.5;">단계 설명<br>한두 줄</p></div>`; });
  add('s10', header('PROCESS','code-white','순서가 있는 절차','10')+t+useWhen('순서·인과가 있는 절차를 보여줄 때. 스텝 3~5개. 방향(→)이 핵심.'),
  'Process Steps. 스텝은 "명사"보다 "동사"로(설계 → 설계한다). 화살표 방향으로 이야기가 흐르게 말한다. 5개를 넘으면 묶는다.');
}

// ── 11 Timeline ──
{
  const tl=[['1주','착수',GREYL],['1개월','확산',GREYL],['2개월','파일럿',GREYL],['3개월','표준화',ORANGE]];
  let t=`<div style="position:absolute; left:60pt; top:236pt; width:600pt; height:1.5pt; background:${GREYL};"></div>`;
  tl.forEach(([yr,lb,dot],i)=>{ const cx=105+i*170; const last=i===tl.length-1;
    t+=`<div style="position:absolute; left:${cx-6}pt; top:230pt; width:12pt; height:12pt; background:${dot}; border-radius:50%;"></div>
<div style="position:absolute; left:${cx-80}pt; top:150pt; width:160pt;"><p style="font-size:13pt; font-weight:bold; color:${last?ORANGE:BLACK}; text-align:center;">${lb}</p></div>
<div style="position:absolute; left:${cx-80}pt; top:174pt; width:160pt;"><p style="font-size:10pt; color:${GREY}; text-align:center; line-height:1.5;">이 시점에<br>할 일</p></div>
<div style="position:absolute; left:${cx-80}pt; top:250pt; width:160pt;"><p style="font-size:11pt; ${last?`font-weight:bold; color:${BLACK};`:`color:${GREY};`} text-align:center;">${yr}</p></div>`; });
  add('s11', header('TIMELINE','layers-white','시간축·로드맵','11')+t+useWhen('시간 순 계획·이력·로드맵. 마지막 시점(목표)을 오렌지로 강조.'),
  'Timeline. Process 와 비슷하지만 축이 "시간"이다. 마지막 점(도착지)을 오렌지로 두어 "우리가 가려는 곳"을 각인시킨다.');
}

// ── 12 Bullet List ──
{
  const items=[['핵심 항목 ①','부연 설명 한 줄'],['핵심 항목 ②','부연 설명 한 줄'],['핵심 항목 ③','부연 설명 한 줄'],['핵심 항목 ④','부연 설명 한 줄']];
  let r='';
  items.forEach(([t,b],i)=>{ const y=120+i*46;
    r+=`<div style="position:absolute; left:24pt; top:${y}pt; width:14pt; height:14pt; background:${ORANGE}; border-radius:50%;"></div>
<div style="position:absolute; left:52pt; top:${y-2}pt; width:270pt;"><p style="font-size:13pt; font-weight:bold; color:${BLACK};">${t}</p></div>
<div style="position:absolute; left:340pt; top:${y-1}pt; width:356pt;"><p style="font-size:11pt; color:${GREY};">${b}</p></div>
<div style="position:absolute; left:24pt; top:${y+30}pt; width:672pt; height:1px; background:${LINE};"></div>`; });
  add('s12', header('BULLET LIST','bulb-white','항목별로 나열','12')+r+useWhen('나열형 정보(기능·조건·체크리스트). 항목 4~6개, 각 한 줄 설명.'),
  'Bullet List. 항목마다 왼쪽은 "무엇", 오른쪽은 "왜/어떻게"로 나눠 읽기 쉽게. 문장을 통째로 넣지 말고 키워드+짧은 설명.');
}

// ── 13 KPI Highlight ──
{
  const kpis=[['00%','지표 이름','한 줄 맥락'],['0.0x','지표 이름','한 줄 맥락'],['00건','지표 이름','한 줄 맥락']];
  let k='';
  kpis.forEach(([n,t,b],i)=>{ const x=24+i*232;
    k+=`<div style="position:absolute; left:${x}pt; top:130pt; width:216pt; height:150pt; background:${OSOFT}; border-radius:8pt;"></div>
<div style="position:absolute; left:${x}pt; top:158pt; width:216pt;"><p style="font-size:38pt; font-weight:bold; color:${ORANGE}; text-align:center;">${n}</p></div>
<div style="position:absolute; left:${x}pt; top:222pt; width:216pt;"><p style="font-size:12pt; font-weight:bold; color:${BLACK}; text-align:center;">${t}</p></div>
<div style="position:absolute; left:${x+18}pt; top:244pt; width:180pt;"><p style="font-size:9.5pt; color:${GREY}; text-align:center; line-height:1.4;">${b}</p></div>`; });
  add('s13', header('KPI HIGHLIGHT','target-white','숫자로 성과를 강조','13')+k+useWhen('성과·규모를 숫자로 각인시킬 때. 큰 수치 2~3개. 지표당 숫자 하나.'),
  'KPI Highlight. 숫자는 크게, 설명은 작게. 지표당 하나의 숫자만 — 여러 숫자를 한 칸에 넣으면 힘이 분산된다. 맥락 한 줄로 "그래서 좋은가"를 답한다.');
}

// ── 14 2×2 Matrix ──
{
  const q=[['1사분면',ORANGE,'#FFFFFF'],['2사분면',OSOFT,BLACK],['3사분면',OSOFT,BLACK],['4사분면',SOFT,BLACK]];
  let m='';
  q.forEach(([lb,bg,fg],i)=>{ const col=i%2,row=Math.floor(i/2); const x=200+col*250,y=118+row*115;
    m+=`<div style="position:absolute; left:${x}pt; top:${y}pt; width:242pt; height:107pt; background:${bg}; border:1px solid ${LINE}; border-radius:6pt;"></div>
<div style="position:absolute; left:${x+16}pt; top:${y+14}pt; width:210pt;"><p style="font-size:12pt; font-weight:bold; color:${fg};">${lb}</p></div>
<div style="position:absolute; left:${x+16}pt; top:${y+38}pt; width:210pt;"><p style="font-size:9.5pt; color:${fg===BLACK?GREY:'#FFE6D6'}; line-height:1.5;">여기에 항목</p></div>`; });
  m+=`<div style="position:absolute; left:150pt; top:118pt; width:44pt; height:230pt;"><p style="font-size:9pt; color:${GREY}; writing-mode:vertical-rl; text-align:center;">세로축 →</p></div>
<div style="position:absolute; left:200pt; top:352pt; width:492pt;"><p style="font-size:9pt; color:${GREY}; text-align:center;">가로축 →</p></div>`;
  add('s14', header('2×2 MATRIX','sparkles-white','두 축으로 분류','14')+m+useWhen('두 기준으로 대상을 4칸에 분류할 때(우선순위·포지셔닝). 강조 칸을 오렌지로.'),
  '2×2 Matrix. 두 축의 이름이 명확해야 한다(예: 중요도 × 긴급도). 결론이 되는 칸 하나만 오렌지로 칠해 시선을 모은다.');
}

// ── 15 Icon Grid ──
{
  const g=[['sparkles-white','요소 A'],['brain-white','요소 B'],['target-white','요소 C'],['bulb-white','요소 D'],['code-white','요소 E'],['cloud-white','요소 F']];
  let c='';
  g.forEach(([ic,t],i)=>{ const col=i%3,row=Math.floor(i/3); const x=24+col*232,y=118+row*98;
    c+=`<div style="position:absolute; left:${x}pt; top:${y}pt; width:216pt; height:84pt; background:${SOFT}; border-radius:8pt;"></div>
<div style="position:absolute; left:${x+16}pt; top:${y+20}pt; width:40pt; height:40pt; background:${ORANGE}; border-radius:8pt;"></div>
<img src="${D}/icons/${ic}.png" style="position:absolute; left:${x+25}pt; top:${y+29}pt; width:22pt; height:22pt;" alt="">
<div style="position:absolute; left:${x+70}pt; top:${y+22}pt; width:140pt;"><p style="font-size:12pt; font-weight:bold; color:${BLACK};">${t}</p></div>
<div style="position:absolute; left:${x+70}pt; top:${y+44}pt; width:140pt;"><p style="font-size:9pt; color:${GREY}; line-height:1.4;">한 줄 설명</p></div>`; });
  add('s15', header('ICON GRID','layers-white','기능·요소를 격자로','15')+c+useWhen('동급 요소 4~6개를 한눈에(기능 목록·구성요소). 아이콘으로 스캔성을 높인다.'),
  'Icon Grid. 요소가 6개를 넘으면 두 장으로 나눈다. 아이콘은 장식이 아니라 구분 신호 — 항목마다 다른 아이콘을 준다.');
}

// ── 16 Table ──
{
  const cols=['구분','항목 A','항목 B','항목 C'];
  const rows=[['기준 ①','값','값','값'],['기준 ②','값','값','값'],['기준 ③','값','값','값']];
  const cw=[132,180,180,180], x0=24; let tbl='';
  let cx=x0; cols.forEach((c,i)=>{ tbl+=`<div style="position:absolute; left:${cx}pt; top:120pt; width:${cw[i]}pt; height:32pt; background:${ORANGE};"></div>
<div style="position:absolute; left:${cx+12}pt; top:128pt; width:${cw[i]-20}pt;"><p style="font-size:11pt; font-weight:bold; color:#FFFFFF;">${c}</p></div>`; cx+=cw[i]; });
  rows.forEach((r,ri)=>{ let rx=x0; const ry=152+ri*44; r.forEach((cell,ci)=>{ const bg=ri%2?SOFT:'#FFFFFF';
    tbl+=`<div style="position:absolute; left:${rx}pt; top:${ry}pt; width:${cw[ci]}pt; height:44pt; background:${bg}; border-bottom:1px solid ${LINE};"></div>
<div style="position:absolute; left:${rx+12}pt; top:${ry+14}pt; width:${cw[ci]-20}pt;"><p style="font-size:10.5pt; ${ci===0?`font-weight:bold; color:${BLACK};`:`color:${GREY};`}">${cell}</p></div>`; rx+=cw[ci]; }); });
  add('s16', header('TABLE','code-white','정형 데이터 비교','16')+tbl+useWhen('여러 대상을 같은 기준으로 비교할 때. 열≤4, 행≤5. 헤더는 오렌지 띠.')
  , 'Table. 표는 정보 밀도가 높아 청중이 읽느라 발표를 안 듣는다 — 결론 칸을 강조색으로 짚고, 표 전체가 아니라 "이 한 칸"을 말한다. 열은 4개 이하로.');
}

// ── 17 Quote / Callout ──
add('s17', header('QUOTE / CALLOUT','bulb-white','인용·핵심 강조','17')
  + `<div style="position:absolute; left:24pt; top:126pt; width:60pt;"><p style="font-size:56pt; font-weight:bold; color:${ORANGE}; line-height:0.8;">&ldquo;</p></div>
<div style="position:absolute; left:96pt; top:150pt; width:580pt;"><p style="font-size:19pt; font-weight:bold; color:${CHAR}; line-height:1.5;">인용문이나 핵심 문장을<br>큰 글씨로 배치한다</p></div>
<div style="position:absolute; left:96pt; top:250pt; width:560pt;"><p style="font-size:12pt; color:${GREY};">— 출처 · 발화자</p></div>`
  + banner(316, '또는 이 오렌지 띠에 <span style="color:#FFE6D6;">한 줄 결론</span>을 넣어 강조한다.')
  + useWhen('외부 권위(인용)나 핵심 결론을 강조할 때. 한 페이지에 한 메시지만.'),
'Quote / Callout. 인용은 신뢰를 빌려오는 장치 — 출처를 반드시 밝힌다. 결론 강조로 쓸 땐 인용부호를 빼고 오렌지 띠만 써도 된다.');

// ── 18 Proposal / Ask ──
{
  const asks=[['제안·요청 ①','상대가 결정·실행할 것을 구체적으로'],['제안·요청 ②','모호한 부탁이 아니라 명확한 액션'],['제안·요청 ③','가능하면 3개 이내로']];
  let r='';
  asks.forEach(([t,b],i)=>{ const y=124+i*62;
    r+=`<div style="position:absolute; left:24pt; top:${y}pt; width:38pt; height:38pt; background:${ORANGE}; border-radius:8pt;"></div>
<div style="position:absolute; left:24pt; top:${y+8}pt; width:38pt;"><p style="font-size:17pt; font-weight:bold; color:#FFFFFF; text-align:center;">${i+1}</p></div>
<div style="position:absolute; left:78pt; top:${y+2}pt; width:600pt;"><p style="font-size:14pt; font-weight:bold; color:${BLACK};">${t}</p></div>
<div style="position:absolute; left:78pt; top:${y+26}pt; width:604pt;"><p style="font-size:10.5pt; color:${GREY}; line-height:1.5;">${b}</p></div>`; });
  add('s18', header('PROPOSAL / ASK','target-white','결정·요청 사항','18')+r+useWhen('발표 끝에서 "그래서 무엇을 해달라"를 명확히. 결정권자가 바로 판단하게 한다.'),
  'Proposal / Ask. 발표의 착지점. 청중(특히 결정권자)이 "그래서 나는 뭘 하면 되나"에 답하는 장. 요청은 3개 이내, 각각 실행 가능한 동사로.');
}

// ── 19 Closing ──
add('s19', `
<div style="position:absolute; left:0; top:0; width:10pt; height:405pt; background:${ORANGE};"></div>
<div style="position:absolute; left:710pt; top:0; width:10pt; height:405pt; background:${ORANGE};"></div>
<div style="position:absolute; left:110pt; top:118pt; width:500pt; height:170pt; background:${CHAR};"></div>
<div style="position:absolute; left:146pt; top:150pt; width:430pt;"><h1 style="font-size:26pt; font-weight:bold; color:#FFFFFF; line-height:1.3;">마무리 한 문장</h1></div>
<div style="position:absolute; left:146pt; top:220pt; width:200pt; height:2pt; background:${ORANGE};"></div>
<div style="position:absolute; left:146pt; top:236pt; width:430pt;"><p style="font-size:13pt; color:#FFD9BF;">감사합니다 · Q&amp;A</p></div>
<div style="position:absolute; left:110pt; top:308pt; width:400pt;"><p style="font-size:10pt; color:${GREY};">소속 · 발표자</p></div>
<img src="${D}/logo.png" style="position:absolute; left:540pt; top:300pt; width:70pt; height:24pt;" alt="">`
+ useWhen('발표의 마지막 장. 감사 인사와 Q&A. 핵심 메시지를 한 번 더 상기시켜도 좋다.'),
'Closing. 표지와 짝을 이루는 장. 표지에서 던진 약속을 여기서 회수한다("우리는 챗봇을 넘어섰다"처럼). 연락처나 후속 자료 위치를 넣어도 좋다.');

Object.entries(S).forEach(([k, html]) => fs.writeFileSync(`${D}/${k}.html`, html));
fs.writeFileSync(`${D}/notes.json`, JSON.stringify(NOTES));
console.log('slides:', Object.keys(S).length, '· notes:', NOTES.length);
