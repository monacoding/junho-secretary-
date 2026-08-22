// Tech Academy 덱 v6 — 형 템플릿 스타일: 오렌지 타이틀 + 소프트 그레이 패널 + 얇은 타이포 (16장)
const fs = require('fs');
const D = '/tmp/deckv6';
const OR = '#F37321', ORD = '#D95F10', TXT = '#4A4A48', GREY = '#8F8E8C', GREYL = '#B5B4B2', LINE = '#E3E2E0';

const CSS = `
body { width: 720pt; height: 405pt; margin: 0; padding: 0; display: flex; position: relative; background: #FFFFFF; font-family: 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif; }
p, h1, h2, h3 { margin: 0; }`;

const page = body => `<!DOCTYPE html>
<html><head><style>${CSS}</style></head><body>
${body}
</body></html>`;

// 헤더: 그라데이션 밴드 + 오렌지 타이틀(레귤러) + 그레이 서브타이틀
const header = (title, sub, no) => `
<img src="${D}/band.png" style="position:absolute; left:0; top:0; width:720pt; height:75pt;" alt="">
<div style="position:absolute; left:30pt; top:9pt; width:640pt;"><h1 style="font-size:21pt; font-weight:normal; color:${OR};">${title}</h1></div>
<div style="position:absolute; left:30pt; top:40pt; width:640pt;"><p style="font-size:11pt; color:${GREY};">${sub}</p></div>
<div style="position:absolute; left:560pt; top:388pt; width:136pt;"><p style="font-size:8pt; color:${GREYL}; text-align:right;">Tech Academy 2차수&nbsp;&nbsp;${no}</p></div>`;

const S = {};

// ── 01 표지 ──
S.s01 = page(`
<img src="${D}/band.png" style="position:absolute; left:0; top:0; width:720pt; height:120pt;" alt="">
<div style="position:absolute; left:40pt; top:26pt; width:620pt;"><h1 style="font-size:30pt; font-weight:normal; color:${OR};">도면 너머의 조선업, 세계 무대에 서기까지</h1></div>
<div style="position:absolute; left:40pt; top:74pt; width:620pt;"><p style="font-size:13pt; color:${GREY};">멀티 퓨얼 프로젝트 수행 경과 및 GASTECH 2026 발표 소개</p></div>
<img src="${D}/photo1.png" style="position:absolute; left:40pt; top:140pt; width:208pt; height:139pt;" alt="">
<img src="${D}/photo2.png" style="position:absolute; left:256pt; top:140pt; width:208pt; height:139pt;" alt="">
<img src="${D}/photo3.png" style="position:absolute; left:472pt; top:140pt; width:208pt; height:139pt;" alt="">
<div style="position:absolute; left:40pt; top:300pt; width:400pt;"><p style="font-size:13pt; color:${TXT};"><b>상선제품개발팀 김태형 책임엔지니어</b></p></div>
<div style="position:absolute; left:40pt; top:322pt; width:400pt;"><p style="font-size:10.5pt; color:${GREY};">한화오션 Tech Academy 2차수 · 2026. 7. 27.(월)</p></div>
<img src="${D}/logo.png" style="position:absolute; left:610pt; top:365pt; width:72pt; height:25pt;" alt="">
<div style="position:absolute; left:40pt; top:386pt; width:420pt;"><p style="font-size:6.5pt; color:${GREYL};">사진: Wikimedia Commons — kees torn·IikaJzuchiN·VileGecko, CC BY-SA</p></div>`);

// ── 02 Contents ──
{
  const groups = [
    ['연사 소개', [['03', '가스선과 함께 걸어온 길'], ['04', '조금 다른 이력']]],
    ['조선업과 우리 팀', [['05', '조선업에 대한 일반적 인식'], ['06', '조선업의 기술적 실체'], ['07', '상선제품개발팀']]],
    ['GASTECH와 멀티 퓨얼', [['08', '조선 산업의 당면 과제'], ['09', '멀티 퓨얼 ① 규제와 암모니아'], ['10', '멀티 퓨얼 ② 기술적 제약'], ['11', '멀티 퓨얼 ③ 해결 방안'], ['12', 'GASTECH 소개'], ['13', '나의 역할']]],
    ['여러분에게', [['14', '커리어 계획'], ['15', '예비 입사자 여러분께']]],
  ];
  let y = 92, rows = '';
  groups.forEach(([g, items]) => {
    const blockH = Math.max(items.length * 16 + 10, 40);
    rows += `<div style="position:absolute; left:30pt; top:${y + 6}pt; width:280pt;"><p style="font-size:14pt; color:${OR};">${g}</p></div>`;
    items.forEach(([n, t], i) => {
      rows += `<div style="position:absolute; left:400pt; top:${y + 6 + i * 16}pt; width:30pt;"><p style="font-size:9.5pt; color:${GREYL};">${n}</p></div>
<div style="position:absolute; left:436pt; top:${y + 6 + i * 16}pt; width:250pt;"><p style="font-size:10pt; color:${TXT};">${t}</p></div>`;
    });
    y += blockH;
    rows += `<div style="position:absolute; left:30pt; top:${y + 4}pt; width:660pt; height:1px; background:${LINE};"></div>`;
    y += 6;
  });
  S.s02 = page(header('Contents', '발표 목차', '02') + rows);
}

// ── 03 걸어온 길 ──
{
  const steps = [
    ['인하대학교', '조선해양공학과', '조선해양공학 전공', false],
    ['현대중공업', '가스선 기본설계', 'LNG·가스운반선 기본설계 수행', false],
    ['현대중공업', '선장설계 프로세스과', '설계 프로세스 개선 업무 (파견)', false],
    ['한화오션', '상선제품개발팀', '차세대 상선 제품 개발 · 현재 재직', true],
  ];
  let t = `<div style="position:absolute; left:60pt; top:238pt; width:600pt; height:1.5pt; background:${GREYL};"></div>`;
  steps.forEach(([org, role, desc, hot], i) => {
    const cx = 105 + i * 170;
    t += hot
      ? `<div style="position:absolute; left:${cx - 8}pt; top:${238 - 7.2}pt; width:16pt; height:16pt; background:${OR}; border-radius:50%;"></div>`
      : `<div style="position:absolute; left:${cx - 6}pt; top:${238 - 5.2}pt; width:12pt; height:12pt; background:#FFFFFF; border:2px solid ${OR}; border-radius:50%;"></div>`;
    t += `<div style="position:absolute; left:${cx - 75}pt; top:170pt; width:150pt;"><p style="font-size:12.5pt; color:${TXT}; text-align:center;"><b>${org}</b></p></div>
<div style="position:absolute; left:${cx - 75}pt; top:192pt; width:150pt;"><p style="font-size:11.5pt; color:${hot ? ORD : OR}; text-align:center;">${role}</p></div>
<div style="position:absolute; left:${cx - 75}pt; top:264pt; width:150pt;"><p style="font-size:9pt; color:${GREY}; text-align:center; line-height:1.55;">${desc}</p></div>`;
  });
  S.s03 = page(header('연사 소개 — 주요 경력', '가스운반선 설계를 중심으로 기본설계에서 제품개발까지 수행해 왔습니다', '03') + t + `
<div style="position:absolute; left:30pt; top:330pt; width:660pt;"><p style="font-size:10.5pt; color:${GREY}; text-align:center; font-style:italic;">상세 설계 실무에서 제품 기획·개발로 업무 영역을 확장해 온 경력 경로입니다.</p></div>`);
}

// ── 04 조금 다른 이력 ──
{
  const cols = [
    ['lang-or', '중국어중국학 복수전공', '세계 조선 시장의 주요 경쟁국인<br>중국을 이해하기 위한 언어 역량 및<br>글로벌 협업 기반'],
    ['code-or', '방통대 컴퓨터학과 재학', '설계 자동화·AI 전환에 대비한<br>조선 도메인 지식과 소프트웨어<br>역량의 병행 학습'],
    ['martini-or', '바텐더 자격증', '업무 외 영역에서의 자기계발과<br>대인 커뮤니케이션 역량 배양'],
  ];
  let c = '';
  cols.forEach(([ic, t, b], i) => {
    const x = 30 + i * 226;
    c += `<img src="${D}/panel.png" style="position:absolute; left:${x}pt; top:100pt; width:208pt; height:190pt;" alt="">
<img src="${D}/icons/${ic}.png" style="position:absolute; left:${x + 20}pt; top:122pt; width:30pt; height:30pt;" alt="">
<div style="position:absolute; left:${x + 20}pt; top:166pt; width:170pt;"><p style="font-size:12.5pt; color:${OR};"><b>${t}</b></p></div>
<div style="position:absolute; left:${x + 20}pt; top:196pt; width:170pt;"><p style="font-size:10pt; color:${TXT}; line-height:1.7;">${b}</p></div>`;
  });
  S.s04 = page(header('연사 소개 — 추가 이력', '전공 외 역량은 엔지니어링 문제 해결의 폭을 넓힙니다', '04') + c + `
<div style="position:absolute; left:30pt; top:320pt; width:660pt;"><p style="font-size:11.5pt; color:${GREY}; text-align:center; font-style:italic;">복합적 역량은 정형화되지 않은 문제 해결의 기반이 됩니다.</p></div>`);
}

// ── 05 편견 ──
{
  const myths = [['myth1-gr', '하루 종일 도면만 그리는 일?'], ['myth2-gr', '엑셀과 문서 작업의 연속?'], ['myth3-gr', '철판 자르고 용접하는 굴뚝산업?'], ['myth4-gr', 'AI·IT와는 거리가 먼 전통 산업?']];
  let c = '';
  myths.forEach(([ic, m], i) => {
    const x = 30 + (i % 2) * 338, y = 100 + Math.floor(i / 2) * 100, w = 322, h = 84;
    c += `<img src="${D}/panel.png" style="position:absolute; left:${x}pt; top:${y}pt; width:${w}pt; height:${h}pt;" alt="">
<img src="${D}/icons/${ic}.png" style="position:absolute; left:${x + 22}pt; top:${y + 28}pt; width:26pt; height:26pt;" alt="">
<div style="position:absolute; left:${x + 64}pt; top:${y + 18}pt; width:${w - 86}pt; height:${h - 36}pt; display:flex;"><p style="font-size:12.5pt; color:${GREY}; font-style:italic; margin:auto 0;">"${m}"</p></div>`;
  });
  S.s05 = page(header('조선업에 대한 일반적 인식', '조선업에 대해 다음과 같은 인식이 존재합니다', '05') + c + `
<div style="position:absolute; left:30pt; top:322pt; width:660pt;"><p style="font-size:12pt; color:${OR}; text-align:center;"><b>→ 실제 조선업의 기술적 실체를 소개하겠습니다.</b></p></div>`);
}

// ── 06 진짜 조선업 ──
{
  const techs = [
    ['waves-or', '유체역학', '선형 최적화·CFD 해석 기반 연료 효율 개선'],
    ['snow-or', '극저온 공학', '-163℃ LNG 화물창 및 단열 시스템 설계'],
    ['layers-or', '구조·재료', '대형 구조물 구조 해석 및 신소재 적용'],
    ['plug-or', '제어·전장', '추진·발전·항해 시스템의 통합 설계'],
    ['leaf-or', '친환경 에너지', '암모니아·수소·풍력 등 대체 연료 적용 기술'],
    ['brain-or', 'AI·디지털', '설계 자동화 · 스마트십 · 디지털 트윈 구축'],
  ];
  let c = '';
  techs.forEach(([ic, t, b], i) => {
    const x = 30 + (i % 3) * 226, y = 104 + Math.floor(i / 3) * 104;
    c += `<img src="${D}/icons/${ic}.png" style="position:absolute; left:${x + 2}pt; top:${y}pt; width:26pt; height:26pt;" alt="">
<div style="position:absolute; left:${x + 38}pt; top:${y + 3}pt; width:168pt;"><p style="font-size:12.5pt; color:${TXT};"><b>${t}</b></p></div>
<div style="position:absolute; left:${x + 2}pt; top:${y + 34}pt; width:198pt; height:1px; background:${LINE};"></div>
<div style="position:absolute; left:${x + 2}pt; top:${y + 42}pt; width:198pt;"><p style="font-size:9.5pt; color:${GREY}; line-height:1.6;">${b}</p></div>`;
  });
  S.s06 = page(header('조선업의 기술적 실체', '조선업은 다수의 첨단 공학 분야가 통합된 종합 엔지니어링 산업입니다', '06') + c + `
<div style="position:absolute; left:30pt; top:328pt; width:660pt;"><p style="font-size:10.5pt; color:${GREY}; text-align:center; font-style:italic;">선박 1척은 수백만 개 부품과 수십 개 공학 분야가 통합된 시스템입니다.</p></div>`);
}

// ── 07 상선제품개발팀 ──
S.s07 = page(header('상선제품개발팀', '차세대 상선 제품 개발을 담당하는 조직입니다', '07')
  + `<div style="position:absolute; left:30pt; top:100pt; width:330pt;"><p style="font-size:13pt; color:${OR};"><b>무엇을 하나</b></p></div>
<div style="position:absolute; left:30pt; top:124pt; width:330pt;"><p style="font-size:10.5pt; color:${TXT}; line-height:1.8;">신규 시스템 및 친환경 연료를 적용한 미래 제품을<br>개발합니다 — 차세대 선형·화물시스템 컨셉 개발,<br>친환경 연료 적용 설계, 시장·규제 분석 수행.</p></div>
<div style="position:absolute; left:30pt; top:206pt; width:330pt;"><p style="font-size:13pt; color:${OR};"><b>누가 모여 있나</b></p></div>
<div style="position:absolute; left:30pt; top:230pt; width:330pt;"><p style="font-size:10.5pt; color:${TXT}; line-height:1.8;">기본·구조·기장·전장·배관 등 선박 개발에 필요한<br>전 분야 엔지니어로 구성되어 있습니다.<br>전 직종이 한 팀에 모여 있어,<br><b style="color:${ORD};">컨셉에서 제품까지의 개발 사이클이 짧습니다.</b></p></div>
<img src="${D}/panel.png" style="position:absolute; left:382pt; top:96pt; width:312pt; height:252pt;" alt="">
<img src="${D}/yard-card.png" style="position:absolute; left:396pt; top:110pt; width:284pt; height:206pt;" alt="">
<div style="position:absolute; left:396pt; top:322pt; width:284pt;"><p style="font-size:7.5pt; color:${GREYL}; text-align:right;">한화오션 거제사업장(옥포) — IikaJzuchiN, CC BY-SA 4.0</p></div>`);

// ── 08 화두 ──
{
  const fuels = [
    ['droplet-or', 'LNG', '기술 성숙도 높음 · 즉시 감축 가능<br>전환기의 현실적 대안'],
    ['flask-gr', '메탄올', '취급 용이<br>그린 메탄올 공급망 확보가 과제'],
    ['atom-or', '암모니아', '무탄소 잠재력 최대<br><b>본 발표의 핵심 주제</b>'],
  ];
  let c = '';
  fuels.forEach(([ic, t, b], i) => {
    const x = 30 + i * 226;
    c += `<img src="${D}/panel.png" style="position:absolute; left:${x}pt; top:236pt; width:208pt; height:118pt;" alt="">
<img src="${D}/icons/${ic}.png" style="position:absolute; left:${x + 18}pt; top:254pt; width:24pt; height:24pt;" alt="">
<div style="position:absolute; left:${x + 52}pt; top:255pt; width:${208 - 70}pt;"><p style="font-size:13.5pt; color:${i === 1 ? GREY : OR};"><b>${t}</b></p></div>
<div style="position:absolute; left:${x + 18}pt; top:290pt; width:172pt;"><p style="font-size:9.5pt; color:${TXT}; line-height:1.6;">${b}</p></div>`;
  });
  S.s08 = page(header('조선 산업의 당면 과제', '친환경 연료 전환이 조선 산업의 핵심 과제로 부상했습니다', '08') + `
<div style="position:absolute; left:30pt; top:100pt; width:660pt;"><p style="font-size:12pt; color:${TXT}; line-height:1.85;">IMO(국제해사기구)는 2050년 해운 넷제로를 향해 온실가스 규제를 단계적으로 강화하고 있습니다.<br>연료의 탄소 배출이 비용으로 전환됨에 따라, <b>적용 연료</b>가 선박 상품성의 핵심 요소가 되었습니다.</p></div>
<div style="position:absolute; left:30pt; top:176pt; width:660pt;"><p style="font-size:14pt; color:${OR};">이에 따라 선주의 의사결정은 차기 선박의 연료 선택으로 수렴하고 있습니다.</p></div>` + c);
}

// ── 09 멀티퓨얼 ① ──
S.s09 = page(header('멀티 퓨얼 프로젝트 ①', '탄소 규제 강화에 따라 암모니아 연료가 부상하고 있습니다', '09')
  + `<img src="${D}/panel.png" style="position:absolute; left:30pt; top:98pt; width:322pt; height:224pt;" alt="">
<img src="${D}/icons/scale-or.png" style="position:absolute; left:52pt; top:118pt; width:26pt; height:26pt;" alt="">
<div style="position:absolute; left:90pt; top:121pt; width:240pt;"><p style="font-size:13pt; color:${OR};"><b>IMO &amp; EU 탄소 규제</b></p></div>
<div style="position:absolute; left:52pt; top:158pt; width:278pt;"><p style="font-size:10pt; color:${TXT}; line-height:1.8;">· EU는 이미 시행 중 — ETS·FuelEU Maritime<br>· IMO는 GHG 연료집약도(GFI) 규제 추진,<br>&nbsp;&nbsp;MEPC 83차에서 도입 1년 연기<br>· 단기 불확실성은 커졌지만 방향은 불변 —<br>&nbsp;&nbsp;<b>중장기 암모니아 선박 발주 확대 전망</b></p></div>
<img src="${D}/panel-peach.png" style="position:absolute; left:368pt; top:98pt; width:322pt; height:224pt;" alt="">
<img src="${D}/icons/atom-or.png" style="position:absolute; left:390pt; top:118pt; width:26pt; height:26pt;" alt="">
<div style="position:absolute; left:428pt; top:121pt; width:240pt;"><p style="font-size:13pt; color:${OR};"><b>암모니아(NH₃)의 특성 및 장점</b></p></div>
<div style="position:absolute; left:390pt; top:158pt; width:278pt;"><p style="font-size:10pt; color:${TXT}; line-height:1.8;">· 탄소가 없는 분자 — 연소 시 CO₂ 배출 zero<br>· -33℃면 액화 — LNG(-163℃)보다 취급 용이<br>· 비료·화학 산업의 글로벌 운송 인프라 기존재<br>· 2050년 생산량의 약 50%가 해상 운송 전망<br>&nbsp;&nbsp;→ <b>무탄소 해운의 가장 유력한 후보</b></p></div>
<div style="position:absolute; left:30pt; top:338pt; width:660pt;"><p style="font-size:8.5pt; color:${GREYL};">규제 현황·전망은 한화오션 2026년 1분기 실적발표(IR) 기준</p></div>`);

// ── 10 멀티퓨얼 ② ──
{
  const limits = [
    ['skull-or', '독성', '누출 시 인체 유해성이 높아 기존 대비 강화된 안전 설계 요구'],
    ['flame-or', '연소 성능', '낮은 착화성·화염전파 속도로 파일럿 연료 병용 필요'],
    ['cloud-or', 'N₂O 배출', '불완전 연소 시 CO₂ 대비 265배 온실효과의 아산화질소 발생'],
    ['coins-or', '경제성·공급', '그린 암모니아 가격 경쟁력 및 벙커링 인프라 미성숙'],
  ];
  let c = '';
  limits.forEach(([ic, t, b], i) => {
    const x = 30 + (i % 2) * 342, y = 102 + Math.floor(i / 2) * 102;
    c += `<img src="${D}/icons/${ic}.png" style="position:absolute; left:${x + 2}pt; top:${y}pt; width:24pt; height:24pt;" alt="">
<div style="position:absolute; left:${x + 38}pt; top:${y + 2}pt; width:280pt;"><p style="font-size:12.5pt; color:${TXT};"><b>${t}</b></p></div>
<div style="position:absolute; left:${x + 2}pt; top:${y + 32}pt; width:316pt; height:1px; background:${LINE};"></div>
<div style="position:absolute; left:${x + 2}pt; top:${y + 40}pt; width:316pt;"><p style="font-size:9.5pt; color:${GREY}; line-height:1.6;">${b}</p></div>`;
  });
  S.s10 = page(header('멀티 퓨얼 프로젝트 ②', '다만 암모니아 단독 적용에는 다음의 기술적 제약이 존재합니다', '10') + c + `
<div style="position:absolute; left:30pt; top:322pt; width:660pt;"><p style="font-size:12pt; color:${OR}; text-align:center;"><b>→ 기술 성숙을 기다리는 대신, 현 시점에서 실현 가능한 대안이 필요합니다.</b></p></div>`);
}

// ── 11 멀티퓨얼 ③ ──
S.s11 = page(header('멀티 퓨얼 프로젝트 ③', 'LNG·암모니아 멀티 퓨얼 — 전환기의 최적 솔루션입니다', '11')
  + `<img src="${D}/panel-grey.png" style="position:absolute; left:30pt; top:98pt; width:314pt; height:180pt;" alt="">
<div style="position:absolute; left:54pt; top:116pt; width:270pt;"><p style="font-size:16pt; color:${TXT};"><b>LNG</b></p></div>
<div style="position:absolute; left:54pt; top:142pt; width:270pt;"><p style="font-size:9pt; color:${GREY}; letter-spacing:1px;">PROVEN · 검증된 현재</p></div>
<div style="position:absolute; left:54pt; top:164pt; width:270pt;"><p style="font-size:10.5pt; color:${TXT}; line-height:1.75;">장기간 축적된 극저온 기술 기반<br>즉시 탄소 감축 · 안정적 공급망<br>암모니아 상용화 전까지의 주력 연료</p></div>
<img src="${D}/panel-peach.png" style="position:absolute; left:376pt; top:98pt; width:314pt; height:180pt;" alt="">
<div style="position:absolute; left:400pt; top:116pt; width:270pt;"><p style="font-size:16pt; color:${ORD};"><b>암모니아 NH₃</b></p></div>
<div style="position:absolute; left:400pt; top:142pt; width:270pt;"><p style="font-size:9pt; color:${OR}; letter-spacing:1px;">ZERO-CARBON · 무탄소 미래</p></div>
<div style="position:absolute; left:400pt; top:164pt; width:270pt;"><p style="font-size:10.5pt; color:${TXT}; line-height:1.75;">연소 시 CO₂ 무배출<br>-33℃ 액화로 취급 용이<br>규제 강화에 따라 경쟁력 확대</p></div>
<div style="position:absolute; left:344pt; top:172pt; width:32pt;"><p style="font-size:26pt; color:${OR}; text-align:center;"><b>+</b></p></div>
<div style="position:absolute; left:30pt; top:300pt; width:660pt; height:1px; background:${LINE};"></div>
<div style="position:absolute; left:30pt; top:314pt; width:660pt;"><p style="font-size:11.5pt; color:${TXT}; text-align:center; line-height:1.7;">운항 조건·규제·연료 가격에 따라 최적 연료를 선택할 수 있는 <b style="color:${ORD};">규제 선제 대응형 선박</b>입니다.<br>한화오션의 가스운반선·극저온 기술 역량이 그 기반입니다.</p></div>`);

// ── 12 GASTECH ──
{
  const stats = [['100+', '참가국'], ['50,000+', '참관객'], ['800+', '전시 기업'], ['1,000+', '연사']];
  let c = '';
  stats.forEach(([n, l], i) => {
    const x = 30 + i * 168;
    c += `<div style="position:absolute; left:${x}pt; top:104pt; width:150pt;"><p style="font-size:24pt; font-weight:normal; color:${OR};">${n}</p></div>
<div style="position:absolute; left:${x}pt; top:142pt; width:150pt;"><p style="font-size:10.5pt; color:${GREY};">${l}</p></div>`;
    if (i < 3) c += `<div style="position:absolute; left:${x + 156}pt; top:108pt; width:1px; height:46pt; background:${LINE};"></div>`;
  });
  S.s12 = page(header('GASTECH 소개', '세계 최대 규모의 가스 산업 전시회 겸 컨퍼런스입니다', '12') + c + `
<div style="position:absolute; left:30pt; top:172pt; width:660pt; height:1px; background:${LINE};"></div>
<div style="position:absolute; left:30pt; top:190pt; width:660pt;"><p style="font-size:12pt; color:${TXT}; line-height:1.85;">세계 최대의 가스·LNG·수소 산업 전시회 겸 컨퍼런스.<br>글로벌 에너지 기업 · 선주 · 선급 · 조선소가 참여하여 기술 방향을 논의하는 자리입니다.</p></div>
<div style="position:absolute; left:30pt; top:264pt; width:660pt;"><p style="font-size:13.5pt; color:${OR};"><b>GASTECH 발표는 해당 분야 기술 전문성에 대한 국제적 인정을 의미합니다.</b></p></div>
<div style="position:absolute; left:30pt; top:312pt; width:660pt;"><p style="font-size:10pt; color:${GREY}; font-style:italic;">한화오션에서는 발표자로 CHS솔루션연구팀 정해원 책임연구원이 함께 참여합니다. (규모 수치는 개략치)</p></div>`);
}

// ── 13 나의 역할 ──
S.s13 = page(header('나의 역할', 'GASTECH 2026에서 한화오션의 멀티 퓨얼 기술을 발표합니다', '13')
  + `<div style="position:absolute; left:30pt; top:104pt; width:330pt;"><p style="font-size:11.5pt; color:${TXT}; line-height:1.85;"><b>GASTECH 2026에서 한화오션의 멀티 퓨얼<br>기술을 발표할 예정입니다.</b><br><br>청중은 전 세계 선주·에너지 기업·조선소의<br>기술 책임자들로, 발표 성과는 회사의 기술<br>브랜드 제고와 수주 경쟁력으로 이어집니다.</p></div>
<img src="${D}/panel.png" style="position:absolute; left:382pt; top:96pt; width:312pt; height:238pt;" alt="">
<img src="${D}/ship-card.png" style="position:absolute; left:396pt; top:110pt; width:284pt; height:196pt;" alt="">
<div style="position:absolute; left:396pt; top:310pt; width:284pt;"><p style="font-size:7.5pt; color:${GREYL}; text-align:right;">가스운반선 GAS ZEUS — VileGecko, CC BY-SA 4.0</p></div>
<div style="position:absolute; left:30pt; top:290pt; width:330pt; height:1px; background:${LINE};"></div>
<div style="position:absolute; left:30pt; top:302pt; width:330pt;"><p style="font-size:10.5pt; color:${TXT}; line-height:1.7;">발표 기회는 일상 업무의 성과를<br><b style="color:${ORD};">기록하고 정리해 온 엔지니어</b>에게 주어집니다.<br>여러분께도 동일한 기회가 열려 있습니다.</p></div>`);

// ── 14 커리어 계획 ──
{
  const plan = [
    ['지금', '멀티 퓨얼 제품 개발', '친환경 연료 선박 컨셉의 제품화 완수', false],
    ['다음', '설계 × AI 융합', '컴퓨터공학 학습 기반 설계 자동화·지능화 주도', false],
    ['그 너머', '미래 선박의 표준', '한화오션 차세대 제품의 산업 표준화 기여', true],
  ];
  let c = '';
  plan.forEach(([k, t, b, hot], i) => {
    const x = 30 + i * 226, w = 208, y = 108, h = 172;
    c += `<img src="${D}/${hot ? 'panel-peach' : 'panel'}.png" style="position:absolute; left:${x}pt; top:${y}pt; width:${w}pt; height:${h}pt;" alt="">
<div style="position:absolute; left:${x + 20}pt; top:${y + 18}pt; width:${w - 40}pt;"><p style="font-size:9pt; color:${hot ? ORD : GREY}; letter-spacing:2px;"><b>${k}</b></p></div>
<div style="position:absolute; left:${x + 20}pt; top:${y + 40}pt; width:${w - 40}pt;"><p style="font-size:14pt; color:${hot ? ORD : TXT};"><b>${t}</b></p></div>
<div style="position:absolute; left:${x + 20}pt; top:${y + 76}pt; width:${w - 40}pt;"><p style="font-size:10pt; color:${hot ? TXT : GREY}; line-height:1.7;">${b}</p></div>`;
    if (i < 2) c += `<div style="position:absolute; left:${x + w + 2}pt; top:${y + 76}pt; width:16pt;"><p style="font-size:13pt; color:${OR}; text-align:center;"><b>→</b></p></div>`;
  });
  S.s14 = page(header('커리어 계획', '설계 전문성과 AI 역량을 결합한 커리어를 계획하고 있습니다', '14') + c + `
<div style="position:absolute; left:30pt; top:316pt; width:660pt;"><p style="font-size:10.5pt; color:${GREY}; text-align:center; font-style:italic;">도메인 지식(조선)과 신기술 역량(AI·SW)을 겸비한 인력은 희소성이 높습니다.</p></div>`);
}

// ── 15 후배들에게 ──
{
  const msgs = [
    ['bulb-or', '기술 역량은 입사 후 습득 가능합니다. <b>문제의식은 스스로</b> 길러야 합니다.'],
    ['pencil-or', '기록하고 정리하는 습관이 발표·특허·커리어의 기반이 됩니다.'],
    ['puzzle-or', '전공 외 학습(언어·SW·커뮤니케이션)을 권장합니다. <b>복합 역량이 경쟁력</b>이 됩니다.'],
  ];
  let c = '';
  msgs.forEach(([ic, m], i) => {
    const y = 108 + i * 58;
    c += `<img src="${D}/icons/${ic}.png" style="position:absolute; left:38pt; top:${y}pt; width:24pt; height:24pt;" alt="">
<div style="position:absolute; left:78pt; top:${y - 4}pt; width:600pt; height:34pt; display:flex;"><p style="font-size:13pt; color:${TXT}; line-height:1.5; margin:auto 0;">${m}</p></div>
<div style="position:absolute; left:78pt; top:${y + 34}pt; width:600pt; height:1px; background:${LINE};"></div>`;
  });
  S.s15 = page(header('예비 입사자 여러분께', '입사 전 준비할 것은 스펙이 아니라 문제의식입니다', '15') + c + `
<img src="${D}/band.png" style="position:absolute; left:0; top:308pt; width:720pt; height:64pt;" alt="">
<div style="position:absolute; left:30pt; top:326pt; width:660pt;"><p style="font-size:14pt; color:${ORD}; text-align:center;"><b>한화오션은 여러분의 문제의식을 세계 무대로 연결하는 회사입니다.</b></p></div>`);
}

// ── 16 마치며 ──
S.s16 = page(`
<img src="${D}/band.png" style="position:absolute; left:0; top:0; width:720pt; height:405pt;" alt="">
<div style="position:absolute; left:60pt; top:140pt; width:600pt;"><h1 style="font-size:34pt; font-weight:normal; color:${OR}; text-align:center;">감사합니다</h1></div>
<div style="position:absolute; left:60pt; top:206pt; width:600pt;"><p style="font-size:14pt; color:${GREY}; text-align:center;">Q&amp;A</p></div>
<div style="position:absolute; left:60pt; top:288pt; width:600pt;"><p style="font-size:11pt; color:${TXT}; text-align:center;">상선제품개발팀 김태형 책임엔지니어</p></div>
<img src="${D}/logo.png" style="position:absolute; left:324pt; top:330pt; width:72pt; height:25pt;" alt="">`);

Object.entries(S).forEach(([k, html]) => fs.writeFileSync(`${D}/${k}.html`, html));
console.log('slides:', Object.keys(S).length);
