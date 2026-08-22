// Tech Academy 덱 v8 — 토스(TDS) 디자인 토큰 적용: 플랫 화이트, 블루 강조, 볼드 타이포 (16장)
const fs = require('fs');
const D = '/tmp/deckv9';
// 토스 실측 토큰 (design/design-refs/toss/DESIGN.md)
const BLUE = '#F37321', BLUED = '#D95F10', WEAK = '#FDEEE0', FG = '#3C3B39', BODY = '#5F5E5B', MUTED = '#A3A29F', SURF = '#F1F1F0', BORD = '#E4E3E1';

const CSS = `
body { width: 720pt; height: 405pt; margin: 0; padding: 0; display: flex; position: relative; background: #FFFFFF; font-family: 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif; }
p, h1, h2, h3 { margin: 0; }`;

const page = body => `<!DOCTYPE html>
<html><head><style>${CSS}</style></head><body>
${body}
</body></html>`;

// 토스식 헤더: 블루 키커 + 큰 볼드 타이틀 + 바디 서브
const header = (kicker, title, sub, no) => `
<div style="position:absolute; left:36pt; top:26pt; width:640pt;"><p style="font-size:10.5pt; font-weight:bold; color:${BLUE};">${kicker}</p></div>
<div style="position:absolute; left:36pt; top:44pt; width:648pt;"><h1 style="font-size:20pt; font-weight:normal; color:${BLUE};">${title}</h1></div>
<div style="position:absolute; left:36pt; top:74pt; width:648pt;"><p style="font-size:10.5pt; color:${BODY};">${sub}</p></div>
<div style="position:absolute; left:560pt; top:387pt; width:124pt;"><p style="font-size:8pt; color:${MUTED}; text-align:right;">Tech Academy 2차수 · ${no}</p></div>`;

const card = (x, y, w, h, weak = false) =>
  `<div style="position:absolute; left:${x}pt; top:${y}pt; width:${w}pt; height:${h}pt; background:${weak ? WEAK : SURF}; border-radius:14pt;"></div>`;

const S = {};

// ── 01 표지 ──
S.s01 = page(`
<div style="position:absolute; left:40pt; top:52pt; width:640pt;"><p style="font-size:11pt; font-weight:bold; color:${BLUE};">한화오션 Tech Academy 2차수 · 2026. 7. 27.</p></div>
<div style="position:absolute; left:40pt; top:76pt; width:640pt;"><h1 style="font-size:31pt; font-weight:normal; color:${BLUE}; line-height:1.35;">도면 너머의 조선업,<br>세계 무대에 서기까지</h1></div>
<div style="position:absolute; left:40pt; top:172pt; width:640pt;"><p style="font-size:12.5pt; color:${BODY};">멀티 퓨얼 프로젝트 수행 경과 및 GASTECH 2026 발표 소개</p></div>
<img src="${D}/photo1.png" style="position:absolute; left:40pt; top:210pt; width:208pt; height:139pt;" alt="">
<img src="${D}/photo2.png" style="position:absolute; left:256pt; top:210pt; width:208pt; height:139pt;" alt="">
<img src="${D}/photo3.png" style="position:absolute; left:472pt; top:210pt; width:208pt; height:139pt;" alt="">
<div style="position:absolute; left:40pt; top:366pt; width:400pt;"><p style="font-size:11pt; color:${FG};"><b>상선제품개발팀 김태형 책임엔지니어</b></p></div>
<img src="${D}/logo.png" style="position:absolute; left:610pt; top:360pt; width:70pt; height:24pt;" alt="">
<div style="position:absolute; left:40pt; top:387pt; width:420pt;"><p style="font-size:6.5pt; color:${MUTED};">사진: Wikimedia Commons — kees torn·IikaJzuchiN·VileGecko, CC BY-SA</p></div>`);

// ── 02 Contents ──
{
  const groups = [
    ['연사 소개', [['03', '가스선과 함께 걸어온 길'], ['04', '조금 다른 이력']]],
    ['조선업과 우리 팀', [['05', '조선업에 대한 일반적 인식'], ['06', '조선업의 기술적 실체'], ['07', '상선제품개발팀']]],
    ['GASTECH와 멀티 퓨얼', [['08', '조선 산업의 당면 과제'], ['09', '멀티 퓨얼 ① 규제와 암모니아'], ['10', '멀티 퓨얼 ② 기술적 제약'], ['11', '멀티 퓨얼 ③ 해결 방안'], ['12', 'GASTECH 소개'], ['13', '나의 역할']]],
    ['여러분에게', [['14', '커리어 계획'], ['15', '예비 입사자 여러분께']]],
  ];
  let y = 96, rows = '';
  groups.forEach(([g, items]) => {
    const blockH = Math.max(items.length * 16 + 12, 42);
    rows += `<div style="position:absolute; left:36pt; top:${y + 6}pt; width:280pt;"><p style="font-size:14pt; font-weight:bold; color:${FG};">${g}</p></div>`;
    items.forEach(([n, t], i) => {
      rows += `<div style="position:absolute; left:400pt; top:${y + 6 + i * 16}pt; width:30pt;"><p style="font-size:9.5pt; font-weight:bold; color:${BLUE};">${n}</p></div>
<div style="position:absolute; left:436pt; top:${y + 6 + i * 16}pt; width:250pt;"><p style="font-size:10pt; color:${BODY};">${t}</p></div>`;
    });
    y += blockH;
    rows += `<div style="position:absolute; left:36pt; top:${y + 4}pt; width:648pt; height:1px; background:${BORD};"></div>`;
    y += 7;
  });
  S.s02 = page(header('CONTENTS', '발표 목차', '', '02') + rows);
}

// ── 03 걸어온 길 (스텝 카드는 build에서 주입) ──
S.s03 = page(header('01 연사 소개', '가스선과 함께 걸어온 길', '가스운반선 설계를 중심으로 기본설계에서 제품개발까지 수행해 왔습니다', '03') + `
<div class="placeholder" id="career" style="position:absolute; left:36pt; top:130pt; width:648pt; height:170pt;"></div>
<div style="position:absolute; left:36pt; top:332pt; width:648pt;"><p style="font-size:10.5pt; color:${MUTED}; text-align:center;">상세 설계 실무에서 제품 기획·개발로 업무 영역을 확장해 온 경력 경로입니다.</p></div>`);

// ── 04 조금 다른 이력 ──
{
  const cols = [
    ['lang-bl', '중국어중국학 복수전공', '세계 조선 시장의 주요 경쟁국인<br>중국을 이해하기 위한 언어 역량과<br>글로벌 협업 기반'],
    ['code-bl', '방통대 컴퓨터학과 재학', '설계 자동화·AI 전환에 대비한<br>조선 도메인 지식과 소프트웨어<br>역량의 병행 학습'],
    ['martini-bl', '바텐더 자격증', '업무 외 영역에서의 자기계발과<br>대인 커뮤니케이션 역량 배양'],
  ];
  let c = '';
  cols.forEach(([ic, t, b], i) => {
    const x = 36 + i * 222;
    c += card(x, 108, 204, 196)
      + `<img src="${D}/icons/${ic}.png" style="position:absolute; left:${x + 22}pt; top:${y0 = 132}pt; width:28pt; height:28pt;" alt="">
<div style="position:absolute; left:${x + 22}pt; top:174pt; width:160pt;"><p style="font-size:12.5pt; font-weight:bold; color:${FG};">${t}</p></div>
<div style="position:absolute; left:${x + 22}pt; top:212pt; width:162pt;"><p style="font-size:9.5pt; color:${BODY}; line-height:1.7;">${b}</p></div>`;
  });
  S.s04 = page(header('01 연사 소개', '조금 다른 이력', '전공 외 역량은 엔지니어링 문제 해결의 폭을 넓힙니다', '04') + c + `
<div style="position:absolute; left:36pt; top:328pt; width:648pt;"><p style="font-size:11pt; color:${MUTED}; text-align:center;">복합적 역량은 정형화되지 않은 문제 해결의 기반이 됩니다.</p></div>`);
}

// ── 05 일반적 인식 ──
{
  const myths = [['myth1-mu', '하루 종일 도면만 그리는 일?'], ['myth2-mu', '엑셀과 문서 작업의 연속?'], ['myth3-mu', '철판 자르고 용접하는 굴뚝산업?'], ['myth4-mu', 'AI·IT와는 거리가 먼 전통 산업?']];
  let c = '';
  myths.forEach(([ic, m], i) => {
    const x = 36 + (i % 2) * 334, y = 106 + Math.floor(i / 2) * 96, w = 314, h = 82;
    c += card(x, y, w, h)
      + `<img src="${D}/icons/${ic}.png" style="position:absolute; left:${x + 22}pt; top:${y + 27}pt; width:26pt; height:26pt;" alt="">
<div style="position:absolute; left:${x + 62}pt; top:${y + 16}pt; width:${w - 84}pt; height:${h - 32}pt; display:flex;"><p style="font-size:12.5pt; color:${BODY}; margin:auto 0;">"${m}"</p></div>`;
  });
  S.s05 = page(header('02 조선업과 우리 팀', '조선업에 대한 일반적 인식', '조선업에 대해 다음과 같은 인식이 존재합니다', '05') + c + `
<div style="position:absolute; left:36pt; top:326pt; width:648pt;"><p style="font-size:12pt; font-weight:bold; color:${BLUE}; text-align:center;">→ 실제 조선업의 기술적 실체를 소개하겠습니다.</p></div>`);
}

// ── 06 기술적 실체 ──
{
  const techs = [
    ['waves-bl', '유체역학', '선형 최적화·CFD 해석 기반 연료 효율 개선'],
    ['snow-bl', '극저온 공학', '-163℃ LNG 화물창 및 단열 시스템 설계'],
    ['layers-bl', '구조·재료', '대형 구조물 구조 해석 및 신소재 적용'],
    ['plug-bl', '제어·전장', '추진·발전·항해 시스템의 통합 설계'],
    ['leaf-bl', '친환경 에너지', '암모니아·수소·풍력 등 대체 연료 적용 기술'],
    ['brain-bl', 'AI·디지털', '설계 자동화 · 스마트십 · 디지털 트윈 구축'],
  ];
  let c = '';
  techs.forEach(([ic, t, b], i) => {
    const x = 36 + (i % 3) * 222, y = 108 + Math.floor(i / 3) * 108, w = 204, h = 96;
    c += card(x, y, w, h)
      + `<img src="${D}/icons/${ic}.png" style="position:absolute; left:${x + 18}pt; top:${y + 16}pt; width:22pt; height:22pt;" alt="">
<div style="position:absolute; left:${x + 50}pt; top:${y + 18}pt; width:${w - 66}pt;"><p style="font-size:12pt; font-weight:bold; color:${FG};">${t}</p></div>
<div style="position:absolute; left:${x + 18}pt; top:${y + 48}pt; width:${w - 36}pt;"><p style="font-size:9pt; color:${BODY}; line-height:1.6;">${b}</p></div>`;
  });
  S.s06 = page(header('02 조선업과 우리 팀', '조선업의 기술적 실체', '조선업은 다수의 첨단 공학 분야가 통합된 종합 엔지니어링 산업입니다', '06') + c + `
<div style="position:absolute; left:36pt; top:334pt; width:648pt;"><p style="font-size:10.5pt; color:${MUTED}; text-align:center;">선박 1척은 수백만 개 부품과 수십 개 공학 분야가 통합된 시스템입니다.</p></div>`);
}

// ── 07 상선제품개발팀 ──
S.s07 = page(header('02 조선업과 우리 팀', '상선제품개발팀', '차세대 상선 제품 개발을 담당하는 조직입니다', '07')
  + card(36, 106, 330, 116)
  + `<div style="position:absolute; left:58pt; top:122pt; width:290pt;"><p style="font-size:12.5pt; font-weight:bold; color:${BLUED};">무엇을 하나</p></div>
<div style="position:absolute; left:58pt; top:146pt; width:290pt;"><p style="font-size:9.5pt; color:${BODY}; line-height:1.7;">신규 시스템·친환경 연료를 적용한 미래 제품 개발 —<br>차세대 선형·화물시스템 컨셉, 친환경 연료 적용 설계,<br>시장·규제 분석 수행</p></div>`
  + card(36, 232, 330, 116)
  + `<div style="position:absolute; left:58pt; top:248pt; width:290pt;"><p style="font-size:12.5pt; font-weight:bold; color:${BLUED};">누가 모여 있나</p></div>
<div style="position:absolute; left:58pt; top:272pt; width:290pt;"><p style="font-size:9.5pt; color:${BODY}; line-height:1.7;">기본·구조·기장·전장·배관 등 전 분야 엔지니어 구성 —<br>전 직종이 한 팀에 모여 있어 컨셉에서 제품까지의<br>개발 사이클이 짧습니다</p></div>`
  + `<img src="${D}/yard-card.png" style="position:absolute; left:388pt; top:106pt; width:296pt; height:216pt;" alt="">
<div style="position:absolute; left:388pt; top:330pt; width:296pt;"><p style="font-size:7.5pt; color:${MUTED}; text-align:right;">한화오션 거제사업장(옥포) — IikaJzuchiN, CC BY-SA 4.0</p></div>`);

// ── 08 당면 과제 ──
{
  const fuels = [
    ['droplet-bl', 'LNG', '기술 성숙도 높음 · 즉시 감축 가능', false],
    ['flask-mu', '메탄올', '취급 용이 · 그린 공급망 확보가 과제', false],
    ['atom-bl', '암모니아', '무탄소 잠재력 최대 · 본 발표의 핵심', true],
  ];
  let c = '';
  fuels.forEach(([ic, t, b, hot], i) => {
    const x = 36 + i * 222, w = 204, y = 240, h = 108;
    c += card(x, y, w, h, hot)
      + `<img src="${D}/icons/${ic}.png" style="position:absolute; left:${x + 20}pt; top:${y + 18}pt; width:24pt; height:24pt;" alt="">
<div style="position:absolute; left:${x + 54}pt; top:${y + 20}pt; width:${w - 70}pt;"><p style="font-size:13pt; font-weight:bold; color:${hot ? BLUED : FG};">${t}</p></div>
<div style="position:absolute; left:${x + 20}pt; top:${y + 56}pt; width:${w - 40}pt;"><p style="font-size:9.5pt; color:${BODY}; line-height:1.65;">${b}</p></div>`;
  });
  S.s08 = page(header('03 GASTECH와 멀티 퓨얼', '조선 산업의 당면 과제', '친환경 연료 전환이 조선 산업의 핵심 과제로 부상했습니다', '08') + `
<div style="position:absolute; left:36pt; top:98pt; width:648pt;"><p style="font-size:11pt; color:${BODY}; line-height:1.7;">IMO(국제해사기구)는 2050년 해운 넷제로를 목표로 규제를 단계적으로 강화하고 있으며, 연료의 탄소 배출이<br>비용으로 전환됨에 따라 <b style="color:${FG};">적용 연료</b>가 선박 상품성의 핵심 요소가 되었습니다.</p></div>
<div class="placeholder" id="regtimeline" style="position:absolute; left:36pt; top:140pt; width:648pt; height:92pt;"></div>` + c);
}

// ── 09 멀티퓨얼 ① ──
S.s09 = page(header('03 GASTECH와 멀티 퓨얼', '멀티 퓨얼 프로젝트 ① — 규제와 암모니아', '탄소 규제 강화에 따라 암모니아 연료가 부상하고 있습니다', '09')
  + card(36, 100, 318, 130)
  + `<img src="${D}/icons/scale-bl.png" style="position:absolute; left:56pt; top:114pt; width:22pt; height:22pt;" alt="">
<div style="position:absolute; left:88pt; top:116pt; width:250pt;"><p style="font-size:12pt; font-weight:bold; color:${FG};">IMO &amp; EU 탄소 규제</p></div>
<div style="position:absolute; left:56pt; top:146pt; width:280pt;"><p style="font-size:9.5pt; color:${BODY}; line-height:1.75;">· EU는 이미 시행 중 — ETS·FuelEU Maritime<br>· IMO GFI 규제는 MEPC 83차에서 도입 1년 연기<br>· 규제 방향은 불변 — <b>중장기 암모니아 발주 확대 전망</b></p></div>`
  + card(366, 100, 318, 130, true)
  + `<img src="${D}/icons/atom-bl.png" style="position:absolute; left:386pt; top:114pt; width:22pt; height:22pt;" alt="">
<div style="position:absolute; left:418pt; top:116pt; width:250pt;"><p style="font-size:12pt; font-weight:bold; color:${BLUED};">암모니아(NH₃)의 특성 및 장점</p></div>
<div style="position:absolute; left:386pt; top:146pt; width:280pt;"><p style="font-size:9.5pt; color:${BODY}; line-height:1.75;">· 탄소가 없는 분자 — 연소 시 CO₂ 무배출<br>· -33℃ 액화 — LNG(-163℃) 대비 취급 용이<br>· 기존 비료·화학 산업의 운송 인프라 활용 가능</p></div>`
  + `<div style="position:absolute; left:36pt; top:246pt; width:648pt;"><p style="font-size:11pt; color:${FG};"><b>해상 운송 암모니아 물동량 전망</b>&nbsp;&nbsp;<span style="color:${MUTED};">(백만 톤 · 출처: BRS, 한화오션 IR 재인용)</span></p></div>
<div class="placeholder" id="nh3chart" style="position:absolute; left:36pt; top:266pt; width:648pt; height:106pt;"></div>`);

// ── 10 멀티퓨얼 ② ──
{
  const limits = [
    ['skull-bl', '독성', '누출 시 인체 유해성이 높아 기존 대비 강화된 안전 설계 요구'],
    ['flame-bl', '연소 성능', '낮은 착화성·화염전파 속도로 파일럿 연료 병용 필요'],
    ['cloud-bl', 'N₂O 배출', '불완전 연소 시 CO₂ 대비 265배 온실효과의 아산화질소 발생'],
    ['coins-bl', '경제성·공급', '그린 암모니아 가격 경쟁력 및 벙커링 인프라 미성숙'],
  ];
  let c = '';
  limits.forEach(([ic, t, b], i) => {
    const x = 36 + (i % 2) * 334, y = 106 + Math.floor(i / 2) * 100, w = 314, h = 86;
    c += card(x, y, w, h)
      + `<img src="${D}/icons/${ic}.png" style="position:absolute; left:${x + 20}pt; top:${y + 18}pt; width:22pt; height:22pt;" alt="">
<div style="position:absolute; left:${x + 54}pt; top:${y + 17}pt; width:${w - 74}pt;"><p style="font-size:12pt; font-weight:bold; color:${FG};">${t}</p></div>
<div style="position:absolute; left:${x + 20}pt; top:${y + 46}pt; width:${w - 40}pt;"><p style="font-size:9pt; color:${BODY}; line-height:1.6;">${b}</p></div>`;
  });
  S.s10 = page(header('03 GASTECH와 멀티 퓨얼', '멀티 퓨얼 프로젝트 ② — 기술적 제약', '다만 암모니아 단독 적용에는 다음의 기술적 제약이 존재합니다', '10') + c + `
<div style="position:absolute; left:36pt; top:322pt; width:648pt;"><p style="font-size:12pt; font-weight:bold; color:${BLUE}; text-align:center;">→ 기술 성숙을 기다리는 대신, 현 시점에서 실현 가능한 대안이 필요합니다.</p></div>`);
}

// ── 11 멀티퓨얼 ③ ──
S.s11 = page(header('03 GASTECH와 멀티 퓨얼', '멀티 퓨얼 프로젝트 ③ — 해결 방안', 'LNG·암모니아 멀티 퓨얼 — 전환기의 최적 솔루션입니다', '11')
  + card(36, 104, 312, 168)
  + `<div style="position:absolute; left:60pt; top:122pt; width:264pt;"><p style="font-size:15pt; font-weight:bold; color:${FG};">LNG</p></div>
<div style="position:absolute; left:60pt; top:146pt; width:264pt;"><p style="font-size:8.5pt; font-weight:bold; color:${MUTED}; letter-spacing:1px;">PROVEN · 검증된 현재</p></div>
<div style="position:absolute; left:60pt; top:168pt; width:264pt;"><p style="font-size:10pt; color:${BODY}; line-height:1.75;">장기간 축적된 극저온 기술 기반<br>즉시 탄소 감축 · 안정적 공급망<br>암모니아 상용화 전까지의 주력 연료</p></div>`
  + card(372, 104, 312, 168, true)
  + `<div style="position:absolute; left:396pt; top:122pt; width:264pt;"><p style="font-size:15pt; font-weight:bold; color:${BLUED};">암모니아 NH₃</p></div>
<div style="position:absolute; left:396pt; top:146pt; width:264pt;"><p style="font-size:8.5pt; font-weight:bold; color:${BLUE}; letter-spacing:1px;">ZERO-CARBON · 무탄소 미래</p></div>
<div style="position:absolute; left:396pt; top:168pt; width:264pt;"><p style="font-size:10pt; color:${BODY}; line-height:1.75;">연소 시 CO₂ 무배출<br>-33℃ 액화로 취급 용이<br>규제 강화에 따라 경쟁력 확대</p></div>`
  + `<div style="position:absolute; left:344pt; top:170pt; width:32pt;"><p style="font-size:24pt; font-weight:bold; color:${BLUE}; text-align:center;">+</p></div>
<div style="position:absolute; left:36pt; top:296pt; width:648pt; height:1px; background:${BORD};"></div>
<div style="position:absolute; left:36pt; top:312pt; width:648pt;"><p style="font-size:11pt; color:${BODY}; text-align:center; line-height:1.7;">운항 조건·규제·연료 가격에 따라 최적 연료를 선택할 수 있는 <b style="color:${BLUED};">규제 선제 대응형 선박</b>입니다.<br>한화오션의 가스운반선·극저온 기술 역량이 그 기반입니다.</p></div>`);

// ── 12 GASTECH ──
{
  const stats = [['100+', '참가국'], ['50,000+', '참관객'], ['800+', '전시 기업'], ['1,000+', '연사']];
  let c = '';
  stats.forEach(([n, l], i) => {
    const x = 36 + i * 166, w = 150;
    c += card(x, 104, w, 88)
      + `<div style="position:absolute; left:${x + 18}pt; top:${118}pt; width:${w - 36}pt;"><p style="font-size:20pt; font-weight:bold; color:${BLUED};">${n}</p></div>
<div style="position:absolute; left:${x + 18}pt; top:${152}pt; width:${w - 36}pt;"><p style="font-size:10pt; color:${BODY};">${l}</p></div>`;
  });
  S.s12 = page(header('03 GASTECH와 멀티 퓨얼', 'GASTECH 소개', '세계 최대 규모의 가스 산업 전시회 겸 컨퍼런스입니다', '12') + c + `
<div style="position:absolute; left:36pt; top:214pt; width:648pt;"><p style="font-size:11.5pt; color:${BODY}; line-height:1.8;">세계 최대의 가스·LNG·수소 산업 전시회 겸 컨퍼런스.<br>글로벌 에너지 기업 · 선주 · 선급 · 조선소가 참여하여 기술 방향을 논의하는 자리입니다.</p></div>
<div style="position:absolute; left:36pt; top:284pt; width:648pt;"><p style="font-size:13pt; font-weight:bold; color:${BLUED};">GASTECH 발표는 해당 분야 기술 전문성에 대한 국제적 인정을 의미합니다.</p></div>
<div style="position:absolute; left:36pt; top:326pt; width:648pt;"><p style="font-size:10pt; color:${MUTED};">한화오션에서는 발표자로 CHS솔루션연구팀 정해원 책임연구원이 함께 참여합니다. (규모 수치는 개략치)</p></div>`);
}

// ── 13 나의 역할 ──
S.s13 = page(header('03 GASTECH와 멀티 퓨얼', '나의 역할', 'GASTECH 2026에서 한화오션의 멀티 퓨얼 기술을 발표합니다', '13')
  + `<div style="position:absolute; left:36pt; top:108pt; width:330pt;"><p style="font-size:11pt; color:${BODY}; line-height:1.85;"><b style="color:${FG};">GASTECH 2026에서 한화오션의 멀티 퓨얼<br>기술을 발표할 예정입니다.</b><br><br>청중은 전 세계 선주·에너지 기업·조선소의<br>기술 책임자들로, 발표 성과는 회사의 기술<br>브랜드 제고와 수주 경쟁력으로 이어집니다.</p></div>
<img src="${D}/ship-card.png" style="position:absolute; left:388pt; top:104pt; width:296pt; height:206pt;" alt="">
<div style="position:absolute; left:388pt; top:314pt; width:296pt;"><p style="font-size:7.5pt; color:${MUTED}; text-align:right;">가스운반선 GAS ZEUS — VileGecko, CC BY-SA 4.0</p></div>`
  + card(36, 288, 330, 84, true)
  + `<div style="position:absolute; left:56pt; top:302pt; width:290pt;"><p style="font-size:10pt; color:${BODY}; line-height:1.65;">발표 기회는 일상 업무의 성과를 <b style="color:${BLUED};">기록하고 정리해 온<br>엔지니어</b>에게 주어집니다. 여러분께도 동일한 기회가<br>열려 있습니다.</p></div>`);

// ── 14 커리어 계획 ──
{
  const plan = [
    ['지금', '멀티 퓨얼 제품 개발', '친환경 연료 선박 컨셉의 제품화 완수', false],
    ['다음', '설계 × AI 융합', '컴퓨터공학 학습 기반 설계 자동화·지능화 주도', false],
    ['그 너머', '미래 선박의 표준', '한화오션 차세대 제품의 산업 표준화 기여', true],
  ];
  let c = '';
  plan.forEach(([k, t, b, hot], i) => {
    const x = 36 + i * 222, w = 204, y = 112, h = 176;
    c += card(x, y, w, h, hot)
      + `<div style="position:absolute; left:${x + 22}pt; top:${y + 18}pt; width:${w - 44}pt;"><p style="font-size:9pt; font-weight:bold; color:${BLUE}; letter-spacing:2px;">${k}</p></div>
<div style="position:absolute; left:${x + 22}pt; top:${y + 40}pt; width:${w - 44}pt;"><p style="font-size:13.5pt; font-weight:bold; color:${hot ? BLUED : FG};">${t}</p></div>
<div style="position:absolute; left:${x + 22}pt; top:${y + 76}pt; width:${w - 44}pt;"><p style="font-size:9.5pt; color:${BODY}; line-height:1.7;">${b}</p></div>`;
    if (i < 2) c += `<div style="position:absolute; left:${x + w + 1}pt; top:${y + 76}pt; width:16pt;"><p style="font-size:12pt; font-weight:bold; color:${BLUE}; text-align:center;">→</p></div>`;
  });
  S.s14 = page(header('04 여러분에게', '커리어 계획', '설계 전문성과 AI 역량을 결합한 커리어를 계획하고 있습니다', '14') + c + `
<div style="position:absolute; left:36pt; top:324pt; width:648pt;"><p style="font-size:10.5pt; color:${MUTED}; text-align:center;">도메인 지식(조선)과 신기술 역량(AI·SW)을 겸비한 인력은 희소성이 높습니다.</p></div>`);
}

// ── 15 예비 입사자 여러분께 ──
{
  const msgs = [
    ['bulb-bl', '기술 역량은 입사 후 습득 가능합니다. <b>문제의식은 스스로</b> 길러야 합니다.'],
    ['pencil-bl', '기록하고 정리하는 습관이 발표·특허·커리어의 기반이 됩니다.'],
    ['puzzle-bl', '전공 외 학습(언어·SW·커뮤니케이션)을 권장합니다. <b>복합 역량이 경쟁력</b>이 됩니다.'],
  ];
  let c = '';
  msgs.forEach(([ic, m], i) => {
    const y = 112 + i * 60;
    c += `<img src="${D}/icons/${ic}.png" style="position:absolute; left:44pt; top:${y}pt; width:24pt; height:24pt;" alt="">
<div style="position:absolute; left:84pt; top:${y - 4}pt; width:590pt; height:34pt; display:flex;"><p style="font-size:12.5pt; color:${FG}; line-height:1.5; margin:auto 0;">${m}</p></div>
<div style="position:absolute; left:84pt; top:${y + 34}pt; width:590pt; height:1px; background:${BORD};"></div>`;
  });
  S.s15 = page(header('04 여러분에게', '예비 입사자 여러분께', '입사 전 준비할 것은 스펙이 아니라 문제의식입니다', '15') + c + `
<div style="position:absolute; left:36pt; top:312pt; width:648pt; height:56pt; background:${WEAK}; border-radius:14pt;"></div>
<div style="position:absolute; left:36pt; top:328pt; width:648pt;"><p style="font-size:13pt; font-weight:bold; color:${BLUED}; text-align:center;">한화오션은 여러분의 문제의식을 세계 무대로 연결하는 회사입니다.</p></div>`);
}

// ── 16 마치며 ──
S.s16 = page(`
<div style="position:absolute; left:60pt; top:150pt; width:600pt;"><h1 style="font-size:40pt; font-weight:normal; color:${BLUE}; text-align:center;">감사합니다<span style="color:${FG};">.</span></h1></div>
<div style="position:absolute; left:60pt; top:226pt; width:600pt;"><p style="font-size:13pt; color:${BODY}; text-align:center;">Q&amp;A</p></div>
<div style="position:absolute; left:60pt; top:300pt; width:600pt;"><p style="font-size:10.5pt; color:${MUTED}; text-align:center;">상선제품개발팀 김태형 책임엔지니어</p></div>
<img src="${D}/logo.png" style="position:absolute; left:324pt; top:340pt; width:72pt; height:25pt;" alt="">`);

Object.entries(S).forEach(([k, html]) => fs.writeFileSync(`${D}/${k}.html`, html));
console.log('slides:', Object.keys(S).length);
