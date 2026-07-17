// Tech Academy 덱 v5 — 한화오션 공식 IR 디자인 시스템 (인디고/민트/핑크) 16장 생성
const fs = require('fs');
const D = '/tmp/deckv5';
const INDIGO = '#3D3B8E', PINK = '#E072A4', MINT = '#65C7A3', MINTL = '#91D7BD',
      GREY = '#7A8699', GREYL = '#ADB9CA', LINE = '#E4E7EC', SOFT = '#F5F6F8', BLACK = '#111111';

const CSS = `
body { width: 720pt; height: 405pt; margin: 0; padding: 0; display: flex; position: relative; background: #FFFFFF; font-family: 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif; }
p, h1, h2, h3 { margin: 0; }`;

const page = body => `<!DOCTYPE html>
<html><head><style>${CSS}</style></head><body>
${body}
</body></html>`;

// 상단 검정 브레드크럼 바 + 회색 서브라인 + 헤더 블록(인디고 아이콘 박스 + 카테고리 + 액션타이틀)
const header = (cat, crumb, icon, title, no) => `
<div style="position:absolute; left:0; top:0; width:720pt; height:20pt; background:${BLACK};"></div>
<div style="position:absolute; left:24pt; top:4pt; width:420pt;"><p style="font-size:9pt; color:#FFFFFF;">${cat}&nbsp;&nbsp;&gt;&nbsp;&nbsp;${crumb}</p></div>
<div style="position:absolute; left:520pt; top:4pt; width:176pt;"><p style="font-size:9pt; color:#FFFFFF; text-align:right;">한화오션 Tech Academy 2차수&nbsp;&nbsp;<b>${no}</b></p></div>
<div style="position:absolute; left:0; top:20pt; width:720pt; height:2.5pt; background:${GREYL};"></div>
<div style="position:absolute; left:24pt; top:40pt; width:78pt; height:58pt; background:${INDIGO};"></div>
<img src="${D}/icons/${icon}.png" style="position:absolute; left:47pt; top:53pt; width:32pt; height:32pt;" alt="">
<div style="position:absolute; left:118pt; top:40pt; width:560pt;"><p style="font-size:15pt; font-weight:bold; color:${INDIGO};">${cat}</p></div>
<div style="position:absolute; left:118pt; top:61pt; width:40pt; height:2.5pt; background:${INDIGO};"></div>
<div style="position:absolute; left:118pt; top:70pt; width:578pt;"><h1 style="font-size:17.5pt; font-weight:bold; color:${BLACK};">${title}</h1></div>
<div style="position:absolute; left:24pt; top:108pt; width:672pt; height:1px; background:${LINE};"></div>`;

// 인디고 라운드 테두리 콜아웃 (IR 문법)
const callout = (x, y, w, h, lines) => `
<div style="position:absolute; left:${x}pt; top:${y}pt; width:${w}pt; height:${h}pt; background:#FFFFFF; border: 1.5px solid ${INDIGO}; border-radius: 8pt;"></div>
<div style="position:absolute; left:${x + 18}pt; top:${y + 14}pt; width:${w - 36}pt;"><p style="font-size:10.5pt; color:${BLACK}; line-height:1.75;">${lines}</p></div>`;

const S = {};

// ── 01 표지 ──
S.s01 = page(`
<img src="${D}/cover-strip.png" style="position:absolute; left:0; top:0; width:720pt; height:297pt;" alt="">
<div style="position:absolute; left:36pt; top:314pt; width:420pt;"><h1 style="font-size:21pt; font-weight:bold; color:${INDIGO}; line-height:1.3;">도면 너머의 조선업,<br>세계 무대에 서기까지</h1></div>
<div style="position:absolute; left:36pt; top:381pt; width:340pt;"><p style="font-size:8.5pt; color:${GREY};">상선제품개발팀 김태형 책임엔지니어</p></div>
<div style="position:absolute; left:430pt; top:330pt; width:254pt;"><p style="font-size:13.5pt; font-weight:bold; color:${BLACK}; text-align:right;">Tech Academy 2차수</p></div>
<div style="position:absolute; left:430pt; top:352pt; width:254pt;"><p style="font-size:10pt; color:${GREY}; text-align:right;">2026. 7. 27.(월)</p></div>
<img src="${D}/logo.png" style="position:absolute; left:614pt; top:374pt; width:70pt; height:24pt;" alt="">
<div style="position:absolute; left:36pt; top:394pt; width:400pt;"><p style="font-size:6.5pt; color:${GREYL};">사진: Wikimedia Commons — VileGecko·IikaJzuchiN·kees torn 외, CC BY-SA</p></div>`);

// ── 02 Contents ──
{
  const groups = [
    ['연사 소개', [['03', '가스선과 함께 걸어온 길'], ['04', '조금 다른 이력']]],
    ['조선업과 우리 팀', [['05', '조선업에 대한 편견'], ['06', '진짜 조선업 — 최첨단 종합예술'], ['07', '상선제품개발팀']]],
    ['GASTECH와 멀티 퓨얼', [['08', '오늘날 조선업의 화두'], ['09', '멀티 퓨얼 ① 규제와 암모니아'], ['10', '멀티 퓨얼 ② 암모니아의 한계'], ['11', '멀티 퓨얼 ③ 우리의 답'], ['12', 'GASTECH 소개'], ['13', '나의 역할']]],
    ['여러분에게', [['14', '나의 커리어 계획'], ['15', '미래의 후배들에게']]],
  ];
  let y = 108, rows = '';
  groups.forEach(([g, items]) => {
    const blockH = Math.max(items.length * 16 + 10, 40);
    rows += `<div style="position:absolute; left:24pt; top:${y + 6}pt; width:260pt;"><p style="font-size:14pt; font-weight:bold; color:${BLACK};">${g.toUpperCase()}</p></div>`;
    items.forEach(([n, t], i) => {
      rows += `<div style="position:absolute; left:400pt; top:${y + 6 + i * 16}pt; width:30pt;"><p style="font-size:9.5pt; color:${GREYL};">${n}</p></div>
<div style="position:absolute; left:436pt; top:${y + 6 + i * 16}pt; width:250pt;"><p style="font-size:10pt; font-weight:bold; color:${BLACK};">${t}</p></div>`;
    });
    y += blockH;
    rows += `<div style="position:absolute; left:24pt; top:${y + 4}pt; width:672pt; height:1px; background:${LINE};"></div>`;
    y += 6;
  });
  S.s02 = page(`
<div style="position:absolute; left:0; top:0; width:720pt; height:8pt; background:${BLACK};"></div>
<div style="position:absolute; left:24pt; top:24pt; width:300pt;"><h1 style="font-size:24pt; font-weight:bold; color:${INDIGO};">Contents</h1></div>
<div style="position:absolute; left:24pt; top:62pt; width:78pt; height:5pt; background:${INDIGO};"></div>
<div style="position:absolute; left:440pt; top:40pt; width:256pt;"><p style="font-size:8.5pt; color:${GREY}; text-align:right;">한화오션 Tech Academy 2차수 · 김태형</p></div>
${rows}`);
}

// ── 03 걸어온 길 (프로필 카드 + 타임라인) ──
{
  // 프로필 카드 (우상단, 인디고 라운드 보더)
  let t = `<div style="position:absolute; left:400pt; top:118pt; width:296pt; height:86pt; background:#FFFFFF; border: 1.5px solid ${INDIGO}; border-radius: 8pt;"></div>
<div style="position:absolute; left:420pt; top:132pt; width:256pt;"><p style="font-size:14pt; font-weight:bold; color:${PINK};">김태형 책임</p></div>
<div style="position:absolute; left:420pt; top:156pt; width:256pt;"><p style="font-size:10pt; color:${BLACK}; line-height:1.7;">한화오션 제품전략기술원<br>상선제품개발팀 배관 공종 책임 엔지니어</p></div>`;
  // 타임라인
  const steps = [
    ['인하대학교', '조선해양공학과', '2010~2017', GREYL, INDIGO],
    ['HD현대중공업', '가스선 기본설계', '2017~2023', GREYL, INDIGO],
    ['HD현대중공업', '선장설계 프로세스설계', '2023~2025', GREYL, INDIGO],
    ['한화오션', '제품전략기술원<br>상선제품개발팀', '2025~', PINK, PINK],
  ];
  t += `<div style="position:absolute; left:60pt; top:302pt; width:600pt; height:1.5pt; background:${GREYL};"></div>`;
  steps.forEach(([org, role, yr, dot, rc], i) => {
    const cx = 105 + i * 170;
    const last = i === steps.length - 1;
    t += `<div style="position:absolute; left:${cx - 6}pt; top:${302 - 5.2}pt; width:12pt; height:12pt; background:${dot}; border-radius:50%;"></div>
<div style="position:absolute; left:${cx - 80}pt; top:238pt; width:160pt;"><p style="font-size:12.5pt; font-weight:bold; color:${BLACK}; text-align:center;">${org}</p></div>
<div style="position:absolute; left:${cx - 80}pt; top:260pt; width:160pt;"><p style="font-size:11pt; font-weight:bold; color:${rc}; text-align:center; line-height:1.35;">${role}</p></div>
<div style="position:absolute; left:${cx - 80}pt; top:320pt; width:160pt;"><p style="font-size:10pt; ${last ? `font-weight:bold; color:${BLACK};` : `color:${GREY};`} text-align:center;">${yr}</p></div>`;
  });
  S.s03 = page(header('01 연사 소개', '조선 엔지니어로 걸어온 길', 'ship-white', '기본설계에서 제품개발로 — 배의 \'미래를 정하는 일\'에 왔습니다', '03') + t);
}

// ── 04 조금 다른 이력 ──
{
  const cols = [
    ['lang-indigo', '중국어중국학 복수전공', '세계 조선 시장의 절반은 중국.<br>경쟁자를 이해하는 언어이자<br>글로벌 소통의 무기'],
    ['code-indigo', '방통대 컴퓨터학과 재학', '설계 자동화·AI 시대,<br>조선 도메인과 코드를<br>둘 다 쓰는 엔지니어로'],
    ['martini-indigo', '바텐더 자격증', '사람과 이야기를 섞는 기술.<br>커뮤니케이션도 칵테일처럼<br>배합이 중요합니다'],
  ];
  let c = '';
  cols.forEach(([ic, t, b], i) => {
    const x = 24 + i * 232;
    c += `<img src="${D}/icons/${ic}.png" style="position:absolute; left:${x + 8}pt; top:138pt; width:30pt; height:30pt;" alt="">
<div style="position:absolute; left:${x + 8}pt; top:180pt; width:208pt;"><p style="font-size:13pt; font-weight:bold; color:${PINK};">${t}</p></div>
<div style="position:absolute; left:${x + 8}pt; top:201pt; width:150pt; height:1.5pt; background:${PINK}; opacity:0.45;"></div>
<div style="position:absolute; left:${x + 8}pt; top:212pt; width:200pt;"><p style="font-size:10.5pt; color:${GREY}; line-height:1.7;">${b}</p></div>`;
    if (i < 2) c += `<div style="position:absolute; left:${x + 224}pt; top:140pt; width:1px; height:150pt; background:${LINE};"></div>`;
  });
  S.s04 = page(header('01 연사 소개', '조금 다른 이력', 'sparkles-white', '스펙트럼이 넓을수록 엔지니어는 강해집니다', '04') + c + callout(24, 330, 672, 46, '전공 하나로 정의되지 않는 사람이, 정의되지 않은 문제를 풉니다.'));
}

// ── 05 편견 ──
{
  const myths = [['myth1-indigo', '하루 종일 도면만 그리는 일?'], ['myth2-indigo', '엑셀과 문서 작업의 연속?'], ['myth3-indigo', '철판 자르고 용접하는 굴뚝산업?'], ['myth4-indigo', 'AI·IT와는 거리가 먼 전통 산업?']];
  let c = '';
  myths.forEach(([ic, m], i) => {
    const x = 24 + (i % 2) * 342, y = 130 + Math.floor(i / 2) * 92, w = 330, h = 78;
    c += `<div style="position:absolute; left:${x}pt; top:${y}pt; width:${w}pt; height:${h}pt; background:${SOFT}; border-radius:6pt;"></div>
<img src="${D}/icons/${ic}.png" style="position:absolute; left:${x + 20}pt; top:${y + 25}pt; width:26pt; height:26pt; opacity:0.55;" alt="">
<div style="position:absolute; left:${x + 62}pt; top:${y + 16}pt; width:${w - 82}pt; height:${h - 32}pt; display:flex;"><p style="font-size:12.5pt; color:${GREY}; font-style:italic; margin:auto 0;">"${m}"</p></div>`;
  });
  S.s05 = page(header('02 조선업과 우리 팀', '조선업에 대한 편견', 'myth1-white', '혹시 조선업을 이렇게 생각하고 있진 않나요?', '05') + c + `
<div style="position:absolute; left:24pt; top:330pt; width:672pt;"><p style="font-size:12pt; font-weight:bold; color:${PINK}; text-align:center;">→ 제가 매일 보는 진짜 조선업을 보여드리겠습니다.</p></div>`);
}

// ── 06 진짜 조선업 ──
{
  const techs = [
    ['waves-indigo', '유체역학', '선형 최적화·CFD로 연료 소모를 깎는 과학'],
    ['snow-indigo', '극저온 공학', '-163℃ LNG를 다루는 화물창·단열 기술'],
    ['layers-indigo', '구조·재료', '30만 톤 하중을 견디는 구조 해석과 신소재'],
    ['plug-indigo', '제어·전장', '엔진·발전·항해가 얽힌 거대 시스템 통합'],
    ['leaf-indigo', '친환경 에너지', '암모니아·수소·풍력 — 에너지 전환의 최전선'],
    ['brain-indigo', 'AI·디지털', '설계 자동화 · 스마트십 · 디지털 트윈'],
  ];
  let c = '';
  techs.forEach(([ic, t, b], i) => {
    const x = 24 + (i % 3) * 232, y = 132 + Math.floor(i / 3) * 96;
    c += `<img src="${D}/icons/${ic}.png" style="position:absolute; left:${x + 4}pt; top:${y}pt; width:24pt; height:24pt;" alt="">
<div style="position:absolute; left:${x + 38}pt; top:${y + 2}pt; width:170pt;"><p style="font-size:12.5pt; font-weight:bold; color:${BLACK};">${t}</p></div>
<div style="position:absolute; left:${x + 4}pt; top:${y + 32}pt; width:200pt; height:1px; background:${GREYL};"></div>
<div style="position:absolute; left:${x + 4}pt; top:${y + 40}pt; width:200pt;"><p style="font-size:9.5pt; color:${GREY}; line-height:1.6;">${b}</p></div>`;
  });
  S.s06 = page(header('02 조선업과 우리 팀', '진짜 조선업', 'waves-white', '조선업은 최첨단 기술이 총집결한 \'종합 예술\'입니다', '06') + c + `
<div style="position:absolute; left:24pt; top:338pt; width:672pt;"><p style="font-size:10.5pt; color:${GREY}; text-align:center; font-style:italic;">움직이는 해상 플랜트 한 척 = 수백만 개 부품 × 수십 개 공학 분야의 오케스트라</p></div>`);
}

// ── 07 상선제품개발팀 ──
S.s07 = page(header('02 조선업과 우리 팀', '상선제품개발팀', 'compass-white', '우리 팀은 \'회사의 다음 10년\'을 그리는 부서입니다', '07')
  + callout(24, 128, 350, 104, '<b style="color:#3D3B8E;">무엇을 하나</b><br>· 새 시스템·친환경 연료를 배에 도입해 미래 제품 설계<br>· 차세대 선형·화물시스템 컨셉 개발<br>· 시장·규제 분석 → 신제품 기획')
  + callout(24, 244, 350, 104, '<b style="color:#3D3B8E;">누가 모여 있나</b><br>· 기본·구조·기장·전장·배관 전 분야 엔지니어가 한 팀에<br>· 배 한 척을 통째로 만들 수 있는 구성<br>· 작은 조선소가 팀 안에 — 아이디어가 곧바로 배가 된다')
  + `<img src="${D}/yard-card.png" style="position:absolute; left:394pt; top:128pt; width:302pt; height:220pt;" alt="">
<div style="position:absolute; left:394pt; top:352pt; width:302pt;"><p style="font-size:7.5pt; color:${GREYL}; text-align:right;">한화오션 거제사업장(옥포) — IikaJzuchiN, CC BY-SA 4.0, Wikimedia Commons</p></div>`);

// ── 08 화두 (조선업의 10년 변화 2016→2026) ──
{
  const rows = [
    ['주요 관심사', '연비 · 선가 · 생산성 · 납기', '탄소중립 · 연료 전환 · LCA · GHG Intensity'],
    ['대표 연료', '<b>HFO · MGO</b>', '<b>LNG · Methanol · Ammonia · Hydrogen</b>'],
    ['환경 규제', 'NOx · SOx · Ballast Water', 'EEXI · CII · EU ETS · FuelEU · IMO Net Zero'],
    ['선주의 질문', '&ldquo;운항비를 얼마나 줄일 수 있는가?&rdquo;', '&ldquo;어떤 연료가 2035년에도 경쟁력 있는가?&rdquo;'],
    ['설계자의 고민', '&ldquo;어떻게 더 효율적으로 만들 것인가?&rdquo;', '&ldquo;어떤 연료·기술이 살아남을 것인가?&rdquo;'],
  ];
  let c = `<div style="position:absolute; left:24pt; top:120pt; width:296pt; height:196pt; background:${SOFT}; border-radius:8pt;"></div>
<div style="position:absolute; left:400pt; top:120pt; width:296pt; height:196pt; background:#FFFFFF; border:1.5px solid ${INDIGO}; border-radius:8pt;"></div>
<div style="position:absolute; left:40pt; top:132pt; width:264pt;"><p style="font-size:13.5pt; font-weight:bold; color:${GREY};">2016 — 제가 입사하던 해</p></div>
<div style="position:absolute; left:416pt; top:132pt; width:264pt;"><p style="font-size:13.5pt; font-weight:bold; color:${INDIGO};">2026 — 지금</p></div>
<div style="position:absolute; left:330pt; top:170pt; width:60pt;"><p style="font-size:10pt; font-weight:bold; color:${GREY}; text-align:center;">Efficiency</p></div>
<div style="position:absolute; left:330pt; top:196pt; width:60pt;"><p style="font-size:26pt; font-weight:bold; color:${PINK}; text-align:center;">&darr;</p></div>
<div style="position:absolute; left:318pt; top:242pt; width:84pt;"><p style="font-size:10pt; font-weight:bold; color:${INDIGO}; text-align:center; line-height:1.4;">Decarbon-<br>ization</p></div>`;
  rows.forEach(([label, past, now], i) => {
    const y = 158 + i * 31;
    c += `<div style="position:absolute; left:40pt; top:${y}pt; width:70pt;"><p style="font-size:8pt; font-weight:bold; color:${GREYL};">${label}</p></div>
<div style="position:absolute; left:40pt; top:${y + 11}pt; width:264pt;"><p style="font-size:9.5pt; color:${GREY}; line-height:1.3;">${past}</p></div>
<div style="position:absolute; left:416pt; top:${y}pt; width:70pt;"><p style="font-size:8pt; font-weight:bold; color:${GREYL};">${label}</p></div>
<div style="position:absolute; left:416pt; top:${y + 11}pt; width:264pt;"><p style="font-size:9.5pt; color:${BLACK}; line-height:1.3;">${now}</p></div>`;
  });
  // 하단: 연료별 아이콘 스트립 (설명 콜아웃 대신)
  const fuels = [
    ['fuel-lng', 'LNG', '액화천연가스'],
    ['fuel-meoh', 'Methanol', '메탄올'],
    ['fuel-nh3', 'Ammonia', '암모니아'],
    ['fuel-h2', 'Hydrogen', '수소'],
  ];
  fuels.forEach(([ic, en, ko], i) => {
    const x = 42 + i * 168;
    c += `<div style="position:absolute; left:${x}pt; top:330pt; width:34pt; height:34pt; background:${INDIGO}; border-radius:7pt;"></div>
<img src="${D}/icons/${ic}.png" style="position:absolute; left:${x + 6}pt; top:336pt; width:22pt; height:22pt;" alt="">
<div style="position:absolute; left:${x + 44}pt; top:332pt; width:120pt;"><p style="font-size:11.5pt; font-weight:bold; color:${BLACK};">${en}</p></div>
<div style="position:absolute; left:${x + 44}pt; top:349pt; width:120pt;"><p style="font-size:8.5pt; color:${GREY};">${ko}</p></div>`;
  });
  S.s08 = page(header('03 GASTECH와 멀티 퓨얼', '조선업의 10년 변화 (2016 &rarr; 2026)', 'leaf-white', '\'좋은 배\'를 만드는 경쟁에서, \'지속가능한 에너지 시스템\'을 설계하는 경쟁으로', '08') + c);
}

// ── 09 멀티퓨얼 ① ──
S.s09 = page(header('03 GASTECH와 멀티 퓨얼', '멀티 퓨얼 프로젝트 ①', 'scale-white', '탄소에 값이 매겨지자, 암모니아가 무대에 올랐습니다', '09')
  + `<div style="position:absolute; left:24pt; top:124pt; width:330pt;"><p style="font-size:12.5pt; font-weight:bold; color:${BLACK};">IMO &amp; EU 탄소 규제</p></div>`
  + callout(24, 146, 330, 176, '· EU는 이미 시행 중 — ETS·FuelEU Maritime<br>· IMO는 GHG 연료집약도(GFI) 규제 추진,<br>&nbsp;&nbsp;MEPC 83차에서 도입 1년 연기<br>· 단기 불확실성은 커졌지만 방향은 불변 —<br>&nbsp;&nbsp;<b>중장기 암모니아 선박 발주 확대 전망</b>')
  + `<div style="position:absolute; left:366pt; top:124pt; width:330pt;"><p style="font-size:12.5pt; font-weight:bold; color:${BLACK};">암모니아(NH₃)의 매력</p></div>`
  + callout(366, 146, 330, 176, '· 탄소가 없는 분자 — 연소 시 CO₂ 배출 zero<br>· -33℃면 액화 — LNG(-163℃)보다 취급 용이<br>· 비료·화학 산업의 글로벌 운송 인프라 기존재<br>· 2050년 생산량의 약 50%가 해상 운송 전망<br>&nbsp;&nbsp;→ <b>무탄소 해운의 가장 유력한 후보</b>')
  + `<div style="position:absolute; left:24pt; top:344pt; width:672pt;"><p style="font-size:9pt; color:${GREYL};">규제 현황·전망은 한화오션 2026년 1분기 실적발표(IR) 기준</p></div>`);

// ── 10 멀티퓨얼 ② ──
{
  const limits = [
    ['skull-pink', '독성', '누출 시 인체에 치명적 — 안전 설계 요구 수준이 완전히 다름'],
    ['flame-pink', '연소 성능', '불이 잘 붙지 않고 화염전파가 느림 — 파일럿 연료 필수'],
    ['cloud-pink', 'N₂O 배출', '불완전 연소 시 CO₂의 265배 온실효과 아산화질소 생성'],
    ['coins-pink', '경제성·공급', '그린 암모니아 가격·벙커링 인프라 아직 초기 단계'],
  ];
  let c = '';
  limits.forEach(([ic, t, b], i) => {
    const x = 24 + (i % 2) * 348, y = 132 + Math.floor(i / 2) * 96;
    c += `<img src="${D}/icons/${ic}.png" style="position:absolute; left:${x + 4}pt; top:${y}pt; width:24pt; height:24pt;" alt="">
<div style="position:absolute; left:${x + 38}pt; top:${y + 2}pt; width:280pt;"><p style="font-size:12.5pt; font-weight:bold; color:${BLACK};">${t}</p></div>
<div style="position:absolute; left:${x + 4}pt; top:${y + 32}pt; width:316pt; height:1px; background:${GREYL};"></div>
<div style="position:absolute; left:${x + 4}pt; top:${y + 40}pt; width:316pt;"><p style="font-size:9.5pt; color:${GREY}; line-height:1.6;">${b}</p></div>`;
  });
  S.s10 = page(header('03 GASTECH와 멀티 퓨얼', '멀티 퓨얼 프로젝트 ②', 'flame-white', '그러나 암모니아만으로는 아직 바다를 건널 수 없습니다', '10') + c + `
<div style="position:absolute; left:24pt; top:336pt; width:672pt;"><p style="font-size:12pt; font-weight:bold; color:${PINK}; text-align:center;">→ 완벽한 연료를 기다릴 것인가, 지금 가능한 답을 만들 것인가?</p></div>`);
}

// ── 11 멀티퓨얼 ③ ──
S.s11 = page(header('03 GASTECH와 멀티 퓨얼', '멀티 퓨얼 프로젝트 ③', 'droplet-white', '우리의 답 — 하나의 배로 두 시대를 항해한다', '11')
  + `<div style="position:absolute; left:24pt; top:128pt; width:320pt; height:170pt; background:${INDIGO};"></div>
<div style="position:absolute; left:46pt; top:146pt; width:276pt;"><p style="font-size:16pt; font-weight:bold; color:#FFFFFF;">LNG</p></div>
<div style="position:absolute; left:46pt; top:170pt; width:276pt;"><p style="font-size:9pt; color:${MINTL}; letter-spacing:1px;">PROVEN · 검증된 현재</p></div>
<div style="position:absolute; left:46pt; top:192pt; width:276pt;"><p style="font-size:10.5pt; color:#E6E8F5; line-height:1.75;">수십 년 축적된 극저온 기술<br>즉시 탄소 감축 · 안정적 공급망<br>암모니아 성숙 전까지의 든든한 주력</p></div>
<div style="position:absolute; left:376pt; top:128pt; width:320pt; height:170pt; background:${MINT};"></div>
<div style="position:absolute; left:398pt; top:146pt; width:276pt;"><p style="font-size:16pt; font-weight:bold; color:#FFFFFF;">암모니아 NH₃</p></div>
<div style="position:absolute; left:398pt; top:170pt; width:276pt;"><p style="font-size:9pt; color:#EAF9F3; letter-spacing:1px;">ZERO-CARBON · 무탄소 미래</p></div>
<div style="position:absolute; left:398pt; top:192pt; width:276pt;"><p style="font-size:10.5pt; color:#F2FBF7; line-height:1.75;">연소 시 CO₂ 배출 제로<br>-33℃ 액화로 취급 용이<br>규제가 조일수록 커지는 경쟁력</p></div>
<div style="position:absolute; left:344pt; top:196pt; width:32pt;"><p style="font-size:26pt; color:${PINK}; font-weight:bold; text-align:center;">+</p></div>`
  + callout(24, 318, 672, 52, '항로·규제·연료 가격에 따라 최적 연료를 선택 — 규제를 <b>따라가는 배</b>가 아니라 <b style="color:#E072A4;">앞서가는 배</b>. 한화오션의 가스선·극저온 노하우가 그 토대입니다.'));

// ── 12 GASTECH ──
{
  const stats = [['100+', '참가국'], ['50,000+', '참관객'], ['800+', '전시 기업'], ['1,000+', '연사']];
  let c = '';
  stats.forEach(([n, l], i) => {
    const x = 24 + i * 170;
    c += `<div style="position:absolute; left:${x}pt; top:132pt; width:150pt;"><p style="font-size:23pt; font-weight:bold; color:${INDIGO};">${n}</p></div>
<div style="position:absolute; left:${x}pt; top:168pt; width:150pt;"><p style="font-size:10.5pt; color:${GREY};">${l}</p></div>`;
    if (i < 3) c += `<div style="position:absolute; left:${x + 158}pt; top:134pt; width:1px; height:48pt; background:${LINE};"></div>`;
  });
  S.s12 = page(header('03 GASTECH와 멀티 퓨얼', 'GASTECH 소개', 'globe-white', 'GASTECH — 가스 산업의 올림픽', '12') + c + `
<div style="position:absolute; left:24pt; top:200pt; width:672pt; height:1px; background:${LINE};"></div>
<div style="position:absolute; left:24pt; top:216pt; width:672pt;"><p style="font-size:12pt; color:${BLACK}; line-height:1.8;">세계 최대의 가스·LNG·수소 산업 전시회 겸 컨퍼런스.<br>글로벌 에너지 메이저 · 선주 · 선급 · 조선소가 한자리에 모여 기술의 방향을 정하는 무대입니다.</p></div>
<div style="position:absolute; left:24pt; top:286pt; width:672pt;"><p style="font-size:13pt; font-weight:bold; color:${INDIGO};">이곳의 발표자로 선다는 것 = 그 분야를 대표하는 엔지니어로 세계가 인정한다는 뜻.</p></div>
<div style="position:absolute; left:24pt; top:330pt; width:672pt;"><p style="font-size:10pt; color:${GREY}; font-style:italic;">한화오션에서는 저와 함께 CHS솔루션연구팀 정해원 책임연구원이 발표자로 섭니다. (규모 수치는 대략치)</p></div>`);
}

// ── 13 나의 역할 ──
S.s13 = page(header('03 GASTECH와 멀티 퓨얼', '나의 역할', 'mic-white', '수천 명의 글로벌 청중 앞에서, 한화오션의 기술을 말합니다', '13')
  + `<div style="position:absolute; left:24pt; top:130pt; width:340pt;"><p style="font-size:11.5pt; color:${BLACK}; line-height:1.8;"><b>GASTECH 2026 무대에서 한화오션의 멀티 퓨얼<br>기술력을 직접 발표합니다.</b><br><br>청중은 전 세계 선주·에너지 기업·경쟁 조선소의<br>기술 리더들 — 발표 한 번이 회사의 기술 브랜드가<br>되고, 수주의 씨앗이 됩니다.</p></div>
<img src="${D}/ship-card.png" style="position:absolute; left:394pt; top:128pt; width:302pt; height:212pt;" alt="">
<div style="position:absolute; left:394pt; top:344pt; width:302pt;"><p style="font-size:7.5pt; color:${GREYL}; text-align:right;">가스운반선 GAS ZEUS — VileGecko, CC BY-SA 4.0, Wikimedia Commons</p></div>`
  + callout(24, 300, 340, 70, '특별한 사람이 발표하는 게 아닙니다 — <b>기록하고 정리한 엔지니어</b>가 무대에 섭니다. 여러분도 몇 년 뒤, 같은 무대에 설 수 있습니다.'));

// ── 14 커리어 계획 ──
{
  const plan = [
    ['지금', '멀티 퓨얼 제품 개발', '친환경 연료 선박 컨셉을 제품으로 완성', false],
    ['다음', '설계 × AI 융합', '컴퓨터학 공부를 무기로 설계 자동화·지능화 주도', false],
    ['그 너머', '미래 선박의 표준', '한화오션의 차세대 제품이 산업의 표준이 되도록', true],
  ];
  let c = '';
  plan.forEach(([k, t, b, hot], i) => {
    const x = 24 + i * 232, w = 208, y = 136, h = 160;
    c += hot
      ? `<div style="position:absolute; left:${x}pt; top:${y}pt; width:${w}pt; height:${h}pt; background:${INDIGO};"></div>`
      : `<div style="position:absolute; left:${x}pt; top:${y}pt; width:${w}pt; height:${h}pt; background:#FFFFFF; border:1.5px solid ${INDIGO};"></div>`;
    c += `<div style="position:absolute; left:${x + 18}pt; top:${y + 16}pt; width:${w - 36}pt;"><p style="font-size:9pt; font-weight:bold; color:${hot ? MINTL : PINK}; letter-spacing:2px;">${k}</p></div>
<div style="position:absolute; left:${x + 18}pt; top:${y + 36}pt; width:${w - 36}pt;"><p style="font-size:14pt; font-weight:bold; color:${hot ? '#FFFFFF' : INDIGO};">${t}</p></div>
<div style="position:absolute; left:${x + 18}pt; top:${y + 70}pt; width:${w - 36}pt;"><p style="font-size:10pt; color:${hot ? '#E6E8F5' : GREY}; line-height:1.65;">${b}</p></div>`;
    if (i < 2) c += `<div style="position:absolute; left:${x + w + 3}pt; top:${y + 70}pt; width:18pt;"><p style="font-size:13pt; color:${PINK}; font-weight:bold; text-align:center;">→</p></div>`;
  });
  S.s14 = page(header('04 여러분에게', '나의 커리어 계획', 'target-white', '\'조선을 아는 AI 엔지니어\'가 저의 다음 목표입니다', '14') + c + `
<div style="position:absolute; left:24pt; top:330pt; width:672pt;"><p style="font-size:10.5pt; color:${GREY}; text-align:center; font-style:italic;">도메인 지식(조선) × 새로운 도구(AI·코드) — 이 교집합에 서 있는 사람이 가장 희소합니다.</p></div>`);
}

// ── 15 후배들에게 ──
{
  const msgs = [
    ['bulb-mint', '기술은 회사가 가르쳐 줍니다. <b>문제의식은 스스로</b> 길러야 합니다.'],
    ['pencil-mint', '기록하고 정리하는 습관 — 그것이 발표가 되고, 특허가 되고, 커리어가 됩니다.'],
    ['puzzle-mint', '전공 밖의 공부(언어·코드·사람)를 두려워하지 마세요. <b>교집합이 무기</b>가 됩니다.'],
  ];
  let c = '';
  msgs.forEach(([ic, m], i) => {
    const y = 136 + i * 56;
    c += `<img src="${D}/icons/${ic}.png" style="position:absolute; left:32pt; top:${y}pt; width:24pt; height:24pt;" alt="">
<div style="position:absolute; left:72pt; top:${y - 4}pt; width:600pt; height:34pt; display:flex;"><p style="font-size:13pt; color:${BLACK}; line-height:1.5; margin:auto 0;">${m}</p></div>
<div style="position:absolute; left:72pt; top:${y + 32}pt; width:600pt; height:1px; background:${LINE};"></div>`;
  });
  S.s15 = page(header('04 여러분에게', '미래의 후배들에게', 'bulb-white', '여러분이 미리 준비할 것은 스펙이 아니라 \'질문\'입니다', '15') + c + `
<div style="position:absolute; left:24pt; top:318pt; width:672pt; height:52pt; background:${INDIGO};"></div>
<div style="position:absolute; left:24pt; top:331pt; width:672pt;"><p style="font-size:13.5pt; color:#FFFFFF; font-weight:bold; text-align:center;">그리고 한화오션은, 그 질문을 <span style="color:#91D7BD;">세계 무대</span>에 올려주는 회사입니다.</p></div>`);
}

// ── 16 마치며 ──
S.s16 = page(`
<div style="position:absolute; left:0; top:0; width:10pt; height:405pt; background:${MINT};"></div>
<div style="position:absolute; left:710pt; top:0; width:10pt; height:405pt; background:${MINT};"></div>
<div style="position:absolute; left:110pt; top:118pt; width:500pt; height:170pt; background:${INDIGO};"></div>
<div style="position:absolute; left:146pt; top:152pt; width:430pt;"><h1 style="font-size:27pt; font-weight:bold; color:#FFFFFF;">바다의 미래에서 만납시다</h1></div>
<div style="position:absolute; left:146pt; top:200pt; width:200pt; height:2pt; background:#FFFFFF;"></div>
<div style="position:absolute; left:146pt; top:216pt; width:430pt;"><p style="font-size:13pt; color:${MINTL};">감사합니다 · Q&amp;A</p></div>
<div style="position:absolute; left:110pt; top:308pt; width:400pt;"><p style="font-size:10pt; color:${GREY};">상선제품개발팀 김태형 책임엔지니어</p></div>
<img src="${D}/logo.png" style="position:absolute; left:540pt; top:300pt; width:70pt; height:24pt;" alt="">`);

Object.entries(S).forEach(([k, html]) => fs.writeFileSync(`${D}/${k}.html`, html));
console.log('slides:', Object.keys(S).length);
