// 팀 AI 소개 덱 — 한화오션 IR 디자인 시스템(인디고/민트/핑크) 재사용, 13장 생성.
// "챗봇을 넘어서 — 우리 팀의 다음 AI". 챗봇 수준의 팀에게 AI 성숙도 지도·업무 적용·로드맵을 제시.
const fs = require('fs');
const D = '/tmp/deck-ai';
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
<div style="position:absolute; left:500pt; top:4pt; width:196pt;"><p style="font-size:9pt; color:#FFFFFF; text-align:right;">팀 AI 세미나&nbsp;&nbsp;<b>${no}</b></p></div>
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

// 하단 인디고 배너(한 줄 강조 마무리)
const banner = (y, html) => `
<div style="position:absolute; left:24pt; top:${y}pt; width:672pt; height:52pt; background:${INDIGO};"></div>
<div style="position:absolute; left:44pt; top:${y + 13}pt; width:632pt;"><p style="font-size:13.5pt; color:#FFFFFF; font-weight:bold; text-align:center;">${html}</p></div>`;

const S = {};

// ── 01 표지 ──
S.s01 = page(`
<div style="position:absolute; left:0; top:0; width:14pt; height:405pt; background:${INDIGO};"></div>
<div style="position:absolute; left:0; top:0; width:720pt; height:8pt; background:${BLACK};"></div>
<div style="position:absolute; left:56pt; top:96pt; width:180pt;"><p style="font-size:12pt; font-weight:bold; color:${PINK}; letter-spacing:2pt;">TEAM AI SEMINAR</p></div>
<div style="position:absolute; left:56pt; top:126pt; width:560pt;"><h1 style="font-size:33pt; font-weight:bold; color:${INDIGO}; line-height:1.28;">챗봇을 넘어서,<br>우리 팀의 다음 AI</h1></div>
<div style="position:absolute; left:58pt; top:242pt; width:120pt; height:4pt; background:${MINT};"></div>
<div style="position:absolute; left:56pt; top:258pt; width:600pt;"><p style="font-size:13pt; color:${GREY}; line-height:1.7;">검색·요약을 넘어, 업무에 스며드는 AI로 — 우리가 지금 어디에 있고, 어디로 가야 하는가</p></div>
<div style="position:absolute; left:56pt; top:352pt; width:400pt;"><p style="font-size:10.5pt; color:${BLACK}; font-weight:bold;">상선제품개발팀 김태형 책임엔지니어</p></div>
<div style="position:absolute; left:520pt; top:352pt; width:164pt;"><p style="font-size:10pt; color:${GREY}; text-align:right;">2026. 7.</p></div>
<img src="${D}/logo.png" style="position:absolute; left:614pt; top:372pt; width:70pt; height:24pt;" alt="">`);

// ── 02 Contents ──
{
  const groups = [
    ['왜 지금인가', [['03', '회사가 AX를 미는 이유'], ['04', '지금 우리 팀의 현실']]],
    ['AI를 제대로 이해하기', [['05', 'AI 활용 4단계 지도'], ['06', '알아야 할 개념 셋']]],
    ['우리 팀에 적용하기', [['07', '적용① 기술문서·규격'], ['08', '적용② 반복업무 자동화'], ['09', '직접 만들어 봤습니다']]],
    ['안전하게, 그리고 시작하기', [['10', '쓰기 전에 아는 위험'], ['11', '3개월 로드맵'], ['12', '팀장님께 드리는 제안']]],
  ];
  let y = 104, rows = '';
  groups.forEach(([g, items]) => {
    const blockH = Math.max(items.length * 17 + 12, 42);
    rows += `<div style="position:absolute; left:24pt; top:${y + 6}pt; width:300pt;"><p style="font-size:14pt; font-weight:bold; color:${BLACK};">${g}</p></div>`;
    items.forEach(([n, t], i) => {
      rows += `<div style="position:absolute; left:400pt; top:${y + 6 + i * 17}pt; width:30pt;"><p style="font-size:9.5pt; color:${GREYL};">${n}</p></div>
<div style="position:absolute; left:436pt; top:${y + 6 + i * 17}pt; width:250pt;"><p style="font-size:10.5pt; font-weight:bold; color:${BLACK};">${t}</p></div>`;
    });
    y += blockH;
    rows += `<div style="position:absolute; left:24pt; top:${y + 4}pt; width:672pt; height:1px; background:${LINE};"></div>`;
    y += 6;
  });
  S.s02 = page(`
<div style="position:absolute; left:0; top:0; width:720pt; height:8pt; background:${BLACK};"></div>
<div style="position:absolute; left:24pt; top:24pt; width:300pt;"><h1 style="font-size:24pt; font-weight:bold; color:${INDIGO};">Contents</h1></div>
<div style="position:absolute; left:24pt; top:62pt; width:78pt; height:5pt; background:${INDIGO};"></div>
<div style="position:absolute; left:440pt; top:40pt; width:256pt;"><p style="font-size:8.5pt; color:${GREY}; text-align:right;">팀 AI 세미나 · 김태형</p></div>
${rows}`);
}

// ── 03 왜 지금인가 (AX 맥락, 3포인트) ──
{
  const cols = [
    ['cloud-indigo', '회사의 방향', '전사가 AX(AI 전환)를<br>최우선 과제로 내걸었다.<br>선언이 아니라 평가·과제가<br>되어 내려오고 있다'],
    ['layers-indigo', '업계의 속도', '조선·중공업 경쟁사도<br>설계 자동화·문서 AI를<br>실무에 붙이는 중.<br>도입이 아니라 격차의 문제'],
    ['target-indigo', '개인의 기회', '지금은 AI를 잘 쓰는 사람이<br>드물다. 먼저 익힌 사람이<br>팀의 기준을 만든다 —<br>그 자리는 지금 비어 있다'],
  ];
  let c = '';
  cols.forEach(([ic, t, b], i) => {
    const x = 24 + i * 232;
    c += `<img src="${D}/icons/${ic}.png" style="position:absolute; left:${x + 8}pt; top:132pt; width:30pt; height:30pt;" alt="">
<div style="position:absolute; left:${x + 8}pt; top:174pt; width:208pt;"><p style="font-size:13pt; font-weight:bold; color:${PINK};">${t}</p></div>
<div style="position:absolute; left:${x + 8}pt; top:195pt; width:150pt; height:1.5pt; background:${PINK}; opacity:0.45;"></div>
<div style="position:absolute; left:${x + 8}pt; top:206pt; width:206pt;"><p style="font-size:10.5pt; color:${GREY}; line-height:1.7;">${b}</p></div>`;
    if (i < 2) c += `<div style="position:absolute; left:${x + 224}pt; top:134pt; width:1px; height:160pt; background:${LINE};"></div>`;
  });
  S.s03 = page(header('01 왜 지금인가', '회사가 AX를 미는 이유', 'cloud-white', 'AX는 유행어가 아니라, 이미 우리에게 내려온 과제입니다', '03') + c + banner(320, '질문은 \'할까 말까\'가 아니라 <span style="color:#91D7BD;">누가 먼저 잘 쓰느냐</span> 입니다.'));
}

// ── 04 현실 진단 (챗봇 단계, 4개 현상) ──
{
  const myths = [
    ['번역기·검색 대체', '모르는 단어, 영문 메일 다듬기 정도로만'],
    ['긴 문서 요약', '읽기 귀찮은 자료를 대신 줄여 읽는 용도'],
    ['답이 틀려도 그러려니', '검증 안 하고 쓰다 한 번 데이고 거리 두기'],
    ['\'우리 일\'과는 별개', '규격·도면·사내 자료엔 못 쓴다고 단정'],
  ];
  let m = '';
  myths.forEach(([t, b], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 24 + col * 340, y = 128 + row * 84;
    m += `<div style="position:absolute; left:${x}pt; top:${y}pt; width:320pt; height:70pt; background:${SOFT}; border-radius:8pt;"></div>
<div style="position:absolute; left:${x + 18}pt; top:${y + 14}pt; width:26pt;"><p style="font-size:20pt; font-weight:bold; color:${GREYL};">${i + 1}</p></div>
<div style="position:absolute; left:${x + 54}pt; top:${y + 13}pt; width:250pt;"><p style="font-size:12.5pt; font-weight:bold; color:${BLACK};">${t}</p></div>
<div style="position:absolute; left:${x + 54}pt; top:${y + 36}pt; width:252pt;"><p style="font-size:9.5pt; color:${GREY}; line-height:1.5;">${b}</p></div>`;
  });
  S.s04 = page(header('01 왜 지금인가', '지금 우리 팀의 현실', 'brain-white', '우리는 AI의 \'입구\'만 쓰고 있습니다 — 그 안쪽은 아직 비어 있습니다', '04') + m + callout(24, 306, 672, 62, '이건 팀 탓이 아니라 <b>당연한 출발점</b>입니다. 대부분이 여기서 멈춰 있고, 바로 그래서 한 걸음만 더 가도 앞섭니다.'));
}

// ── 05 AI 활용 4단계 지도 (스펙트럼, 가로 스텝) ──
{
  const steps = [
    ['1', '챗봇', '묻고 답받기<br>번역·요약·검색', GREYL, '지금 여기'],
    ['2', '프롬프트 설계', '원하는 결과를<br>정확히 끌어내기', GREYL, ''],
    ['3', '사내 지식 연동', '규격·문서를 근거로<br>답하게 하기(RAG)', INDIGO, '회사가 원하는 곳'],
    ['4', '자동화 에이전트', '여러 단계 업무를<br>스스로 수행', PINK, ''],
  ];
  let t = `<div style="position:absolute; left:44pt; top:206pt; width:632pt; height:3pt; background:${LINE};"></div>`;
  steps.forEach(([n, title, desc, col, tag], i) => {
    const cx = 108 + i * 172;
    t += `<div style="position:absolute; left:${cx - 15}pt; top:194pt; width:30pt; height:30pt; background:${col}; border-radius:50%;"></div>
<div style="position:absolute; left:${cx - 15}pt; top:200pt; width:30pt;"><p style="font-size:13pt; font-weight:bold; color:#FFFFFF; text-align:center;">${n}</p></div>
<div style="position:absolute; left:${cx - 82}pt; top:140pt; width:164pt;"><p style="font-size:13pt; font-weight:bold; color:${col === GREYL ? BLACK : col}; text-align:center;">${title}</p></div>
<div style="position:absolute; left:${cx - 82}pt; top:238pt; width:164pt;"><p style="font-size:10pt; color:${GREY}; text-align:center; line-height:1.5;">${desc}</p></div>`;
    if (tag) t += `<div style="position:absolute; left:${cx - 50}pt; top:${col === GREYL ? 110 : 110}pt; width:100pt;"><p style="font-size:10pt; font-weight:bold; color:${col === GREYL ? GREY : col}; text-align:center;">▼ ${tag}</p></div>`;
  });
  S.s05 = page(header('02 AI를 제대로 이해하기', 'AI 활용 4단계 지도', 'layers-white', 'AI는 \'쓴다/안 쓴다\'가 아니라, 어디까지 쓰느냐의 문제입니다', '05') + t + banner(312, '우리는 <span style="color:#91D7BD;">1단계</span>, 회사가 기대하는 건 <span style="color:#E072A4;">3~4단계</span> — 이 덱은 그 사이를 잇는 지도입니다.'));
}

// ── 06 알아야 할 개념 셋 (3컬럼) ──
{
  const cols = [
    ['sparkles-indigo', '프롬프트', '지시를 설계하는 기술.<br>같은 AI라도 어떻게<br>물어보느냐로 결과가<br>완전히 달라진다'],
    ['brain-indigo', 'RAG (사내 지식 연동)', 'AI가 우리 규격·문서를<br>근거로 답하게 하는 것.<br>\'지어내는 AI\'를<br>\'출처 대는 AI\'로'],
    ['code-indigo', '에이전트', '한 번 시키면 여러 단계를<br>스스로 수행하는 AI.<br>답변이 아니라 \'일 처리\'를<br>맡기는 단계'],
  ];
  let c = '';
  cols.forEach(([ic, t, b], i) => {
    const x = 24 + i * 232;
    c += `<img src="${D}/icons/${ic}.png" style="position:absolute; left:${x + 8}pt; top:132pt; width:30pt; height:30pt;" alt="">
<div style="position:absolute; left:${x + 8}pt; top:174pt; width:208pt;"><p style="font-size:13pt; font-weight:bold; color:${PINK};">${t}</p></div>
<div style="position:absolute; left:${x + 8}pt; top:195pt; width:150pt; height:1.5pt; background:${PINK}; opacity:0.45;"></div>
<div style="position:absolute; left:${x + 8}pt; top:206pt; width:206pt;"><p style="font-size:10.5pt; color:${GREY}; line-height:1.7;">${b}</p></div>`;
    if (i < 2) c += `<div style="position:absolute; left:${x + 224}pt; top:134pt; width:1px; height:160pt; background:${LINE};"></div>`;
  });
  S.s06 = page(header('02 AI를 제대로 이해하기', '알아야 할 개념 셋', 'bulb-white', '용어 세 개만 알면, AI로 무엇을 할 수 있는지 보입니다', '06') + c + callout(24, 320, 672, 46, '외울 필요 없습니다. <b>프롬프트로 잘 묻고 → 사내 지식을 붙이고 → 일을 맡긴다</b>, 이 순서만 기억하세요.'));
}

// ── 07 적용① 기술문서·규격 (before/after) ──
{
  const ba = (x, tag, tagc, title, body) => `
<div style="position:absolute; left:${x}pt; top:132pt; width:324pt; height:150pt; background:#FFFFFF; border:1.5px solid ${tagc}; border-radius:8pt;"></div>
<div style="position:absolute; left:${x}pt; top:132pt; width:324pt; height:26pt; background:${tagc}; border-radius:8pt 8pt 0 0;"></div>
<div style="position:absolute; left:${x + 16}pt; top:137pt; width:292pt;"><p style="font-size:11pt; font-weight:bold; color:#FFFFFF;">${tag}</p></div>
<div style="position:absolute; left:${x + 16}pt; top:170pt; width:292pt;"><p style="font-size:12pt; font-weight:bold; color:${BLACK};">${title}</p></div>
<div style="position:absolute; left:${x + 16}pt; top:196pt; width:294pt;"><p style="font-size:10.5pt; color:${GREY}; line-height:1.7;">${body}</p></div>`;
  const body = ba(24, 'BEFORE — 지금', GREYL, '규격을 사람이 뒤진다', 'IMO·선급 규칙에서 근거 조항 하나 찾으려<br>PDF 수백 장을 검색·대조.<br>반나절이 걸리고, 놓치면 재작업.')
    + ba(372, 'AFTER — AI 적용', INDIGO, '규격이 답을 가져온다', '규격 문서를 AI에 연동(RAG)하면<br>"암모니아 연료탱크 이격거리 근거 조항"<br>질문에 <b>출처 조항까지</b> 몇 초 만에.');
  S.s07 = page(header('03 우리 팀에 적용하기', '적용① 기술문서·규격 검색', 'brain-white', '우리가 매일 하는 \'문서 뒤지기\'가, AI의 가장 쉬운 먹잇감입니다', '07') + body + callout(24, 300, 672, 62, '핵심은 챗봇이 아니라 <b>우리 문서를 근거로 답하게</b> 하는 것 — 지어낸 답이 아니라 조항 번호가 나오므로 실무에 바로 씁니다.'));
}

// ── 08 적용② 반복업무 자동화 (리스트) ──
{
  const items = [
    ['회의록·기술노트 정리', '녹취/메모 → 구조화된 회의록·액션아이템으로 자동 변환'],
    ['보고서 초안 작성', '데이터·요점만 주면 부서 양식에 맞춘 초안까지'],
    ['데이터 점검·환산', '단위 변환·표 정리·이상치 점검 같은 반복 계산 보조'],
    ['메일·커뮤니케이션', '사내외 메일 초안, 번역, 톤 조정을 한 번에'],
  ];
  let r = '';
  items.forEach(([t, b], i) => {
    const y = 128 + i * 46;
    r += `<div style="position:absolute; left:24pt; top:${y}pt; width:14pt; height:14pt; background:${INDIGO}; border-radius:50%;"></div>
<div style="position:absolute; left:24pt; top:${y + 1}pt; width:14pt;"><p style="font-size:9pt; font-weight:bold; color:#FFFFFF; text-align:center;">✓</p></div>
<div style="position:absolute; left:52pt; top:${y - 2}pt; width:250pt;"><p style="font-size:13pt; font-weight:bold; color:${BLACK};">${t}</p></div>
<div style="position:absolute; left:320pt; top:${y - 1}pt; width:376pt;"><p style="font-size:11pt; color:${GREY}; line-height:1.4;">${b}</p></div>
<div style="position:absolute; left:24pt; top:${y + 32}pt; width:672pt; height:1px; background:${LINE};"></div>`;
  });
  S.s08 = page(header('03 우리 팀에 적용하기', '적용② 반복업무 자동화', 'sparkles-white', '\'시간은 잡아먹지만 머리는 안 쓰는\' 일부터 넘기면 됩니다', '08') + r + banner(322, '아낀 시간을 <span style="color:#91D7BD;">판단이 필요한 진짜 엔지니어링</span>에 쓰는 것 — 그게 목적입니다.'));
}

// ── 09 직접 만들어 봤습니다 (데모, 형 Copilot 경험) ──
{
  const demos = [
    ['사내 지식 에이전트', 'Copilot Studio로 사내 문서를 기억하는<br>업무 에이전트를 직접 구축 — 세션이 끊겨도<br>맥락을 복원하는 구조까지'],
    ['SharePoint 자동 저장', '에이전트가 만든 산출물을 SharePoint에<br>폴더 자동 생성해 저장하는 흐름을<br>실사내 환경에서 구현·검증'],
  ];
  let d = '';
  demos.forEach(([t, b], i) => {
    const x = 24 + i * 348;
    d += `<div style="position:absolute; left:${x}pt; top:132pt; width:324pt; height:120pt; background:${SOFT}; border-radius:8pt;"></div>
<div style="position:absolute; left:${x + 20}pt; top:150pt; width:284pt;"><p style="font-size:13.5pt; font-weight:bold; color:${INDIGO};">${t}</p></div>
<div style="position:absolute; left:${x + 20}pt; top:176pt; width:150pt; height:1.5pt; background:${MINT};"></div>
<div style="position:absolute; left:${x + 20}pt; top:186pt; width:290pt;"><p style="font-size:10.5pt; color:${BLACK}; line-height:1.7;">${b}</p></div>`;
  });
  S.s09 = page(header('03 우리 팀에 적용하기', '직접 만들어 봤습니다', 'code-white', '이건 이론이 아닙니다 — 우리 사내 환경에서 만들어 돌려본 것들입니다', '09') + d + callout(24, 272, 672, 92, '<b>여기서 실제 화면을 시연하세요.</b> (Copilot Studio 에이전트 대화 → 산출물 → SharePoint 저장까지)<br><br>보여줄 수 있는 사람과 말로만 아는 사람의 차이 — 이 슬라이드가 그 경계입니다.'));
}

// ── 10 쓰기 전에 아는 위험 (거버넌스) ──
{
  const risks = [
    ['sparkles-indigo', '기밀·보안', '사외 AI에 사내 도면·<br>미공개 자료를 넣지 않는다.<br>승인된 사내 도구 우선'],
    ['brain-indigo', '환각(지어냄)', 'AI는 그럴듯한 거짓을<br>말한다. 규격·수치는<br>반드시 원문 대조 후 사용'],
    ['target-indigo', '책임은 사람', '최종 판단·서명은 사람 몫.<br>AI는 초안·보조이지<br>결재자가 아니다'],
  ];
  let c = '';
  risks.forEach(([ic, t, b], i) => {
    const x = 24 + i * 232;
    c += `<img src="${D}/icons/${ic}.png" style="position:absolute; left:${x + 8}pt; top:132pt; width:28pt; height:28pt;" alt="">
<div style="position:absolute; left:${x + 8}pt; top:172pt; width:208pt;"><p style="font-size:13pt; font-weight:bold; color:${PINK};">${t}</p></div>
<div style="position:absolute; left:${x + 8}pt; top:193pt; width:150pt; height:1.5pt; background:${PINK}; opacity:0.45;"></div>
<div style="position:absolute; left:${x + 8}pt; top:204pt; width:206pt;"><p style="font-size:10.5pt; color:${GREY}; line-height:1.7;">${b}</p></div>`;
    if (i < 2) c += `<div style="position:absolute; left:${x + 224}pt; top:134pt; width:1px; height:150pt; background:${LINE};"></div>`;
  });
  S.s10 = page(header('04 안전하게, 그리고 시작하기', '쓰기 전에 아는 위험', 'target-white', '장점만 말하면 초보, 위험까지 아는 게 전문가입니다', '10') + c + callout(24, 316, 672, 50, '이 세 줄을 지키면 AI는 <b>위험한 장난감이 아니라 믿을 만한 조수</b>가 됩니다.'));
}

// ── 11 3개월 로드맵 (타임라인) ──
{
  const steps = [
    ['1주차', '개인 익히기', '프롬프트 기본기.<br>내 반복업무 1개를<br>AI로 줄여보기', GREYL, INDIGO],
    ['1개월', '팀 공유', '잘 된 사례를 팀에.<br>공용 프롬프트·<br>사용 가이드 정리', GREYL, INDIGO],
    ['2개월', '파일럿 과제', '규격 검색 등<br>실무 과제 1개를<br>사내 도구로 시범', GREYL, INDIGO],
    ['3개월', '팀 표준화', 'AI 활용을<br>업무 프로세스에<br>정식 편입', PINK, PINK],
  ];
  let t = `<div style="position:absolute; left:60pt; top:294pt; width:600pt; height:1.5pt; background:${GREYL};"></div>`;
  steps.forEach(([yr, org, role, dot, rc], i) => {
    const cx = 105 + i * 170;
    const last = i === steps.length - 1;
    t += `<div style="position:absolute; left:${cx - 6}pt; top:${294 - 5.2}pt; width:12pt; height:12pt; background:${dot}; border-radius:50%;"></div>
<div style="position:absolute; left:${cx - 82}pt; top:140pt; width:164pt;"><p style="font-size:13pt; font-weight:bold; color:${last ? PINK : INDIGO}; text-align:center;">${org}</p></div>
<div style="position:absolute; left:${cx - 82}pt; top:164pt; width:164pt;"><p style="font-size:10pt; color:${GREY}; text-align:center; line-height:1.55;">${role}</p></div>
<div style="position:absolute; left:${cx - 82}pt; top:308pt; width:164pt;"><p style="font-size:11pt; ${last ? `font-weight:bold; color:${BLACK};` : `color:${GREY};`} text-align:center;">${yr}</p></div>`;
  });
  S.s11 = page(header('04 안전하게, 그리고 시작하기', '3개월 로드맵', 'layers-white', '거창하게 말고, \'작게 이겨서\' 붙여 나가면 됩니다', '11') + t);
}

// ── 12 팀장님께 드리는 제안 ──
{
  const asks = [
    ['파일럿 과제 1개 지정', '팀 업무 중 하나(예: 규격 검색)를 골라 한 달 시범 운영 — 성과를 숫자로 확인'],
    ['AI 챔피언 지정', '팀 내 실험·공유를 맡을 담당을 정해, 흩어진 시도를 한 곳에 모읍니다'],
    ['주 1시간 학습 보장', '업무시간 내 짧은 학습·공유 시간 — 개인 의지에 맡기면 아무도 못 합니다'],
  ];
  let r = '';
  asks.forEach(([t, b], i) => {
    const y = 130 + i * 60;
    r += `<div style="position:absolute; left:24pt; top:${y}pt; width:36pt; height:36pt; background:${INDIGO}; border-radius:8pt;"></div>
<div style="position:absolute; left:24pt; top:${y + 7}pt; width:36pt;"><p style="font-size:17pt; font-weight:bold; color:#FFFFFF; text-align:center;">${i + 1}</p></div>
<div style="position:absolute; left:76pt; top:${y + 2}pt; width:600pt;"><p style="font-size:14pt; font-weight:bold; color:${BLACK};">${t}</p></div>
<div style="position:absolute; left:76pt; top:${y + 26}pt; width:604pt;"><p style="font-size:10.5pt; color:${GREY}; line-height:1.5;">${b}</p></div>`;
  });
  S.s12 = page(header('04 안전하게, 그리고 시작하기', '팀장님께 드리는 제안', 'users-white', '결정하실 건 세 가지, 그리고 실행은 제가 앞장서겠습니다', '12') + r + banner(322, '작은 파일럿 하나로 <span style="color:#91D7BD;">팀의 AX 성과</span>를 먼저 만들어 두겠습니다.'));
}

// ── 13 마치며 ──
S.s13 = page(`
<div style="position:absolute; left:0; top:0; width:10pt; height:405pt; background:${MINT};"></div>
<div style="position:absolute; left:710pt; top:0; width:10pt; height:405pt; background:${MINT};"></div>
<div style="position:absolute; left:110pt; top:118pt; width:500pt; height:170pt; background:${INDIGO};"></div>
<div style="position:absolute; left:146pt; top:150pt; width:430pt;"><h1 style="font-size:25pt; font-weight:bold; color:#FFFFFF; line-height:1.3;">챗봇에서 멈추지<br>않겠습니다</h1></div>
<div style="position:absolute; left:146pt; top:224pt; width:200pt; height:2pt; background:#FFFFFF;"></div>
<div style="position:absolute; left:146pt; top:240pt; width:430pt;"><p style="font-size:13pt; color:${MINTL};">감사합니다 · Q&amp;A</p></div>
<div style="position:absolute; left:110pt; top:308pt; width:400pt;"><p style="font-size:10pt; color:${GREY};">상선제품개발팀 김태형 책임엔지니어</p></div>
<img src="${D}/logo.png" style="position:absolute; left:540pt; top:300pt; width:70pt; height:24pt;" alt="">`);

Object.entries(S).forEach(([k, html]) => fs.writeFileSync(`${D}/${k}.html`, html));
console.log('slides:', Object.keys(S).length);
