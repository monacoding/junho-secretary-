// 팀 AI 소개 발표 최종 통합본(한화 오렌지) — AI 소개 + 회사 데이터플랫폼 + 회사 LLM + 팀 에이전트 아키텍처. 16장.
// 스토리: 회사는 AX 엔진(데이터플랫폼+LLM)을 이미 깔았다 → 우리 팀은 SharePoint를 얹고 에이전트로 조립한다.
const fs = require('fs');
const D = '/tmp/deck-final';
const ORANGE = '#F37321', ODEEP = '#D95A16', OSOFT = '#FFF3EC',
      CHAR = '#2B2B2B', GREY = '#7A8699', GREYL = '#ADB9CA',
      LINE = '#E4E7EC', SOFT = '#F5F6F8', BLACK = '#111111';
const CSS = `body{width:720pt;height:405pt;margin:0;padding:0;position:relative;background:#FFFFFF;font-family:'Malgun Gothic','Apple SD Gothic Neo',sans-serif;} p,h1,h2{margin:0;}`;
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
const col3 = cols => cols.map(([ic, t, b], i) => {
  const x = 24 + i * 232;
  return `<img src="${D}/icons/${ic}.png" style="position:absolute; left:${x + 8}pt; top:122pt; width:28pt; height:28pt;" alt="">
<div style="position:absolute; left:${x + 8}pt; top:160pt; width:208pt;"><p style="font-size:12.5pt; font-weight:bold; color:${ORANGE};">${t}</p></div>
<div style="position:absolute; left:${x + 8}pt; top:180pt; width:150pt; height:1.5pt; background:${ORANGE}; opacity:0.4;"></div>
<div style="position:absolute; left:${x + 8}pt; top:191pt; width:206pt;"><p style="font-size:10.5pt; color:${GREY}; line-height:1.7;">${b}</p></div>`
    + (i < 2 ? `<div style="position:absolute; left:${x + 224}pt; top:122pt; width:1px; height:150pt; background:${LINE};"></div>` : '');
}).join('');

const S = {};

// 01 표지
S.s01 = page(`
<div style="position:absolute; left:0; top:0; width:14pt; height:405pt; background:${ORANGE};"></div>
<div style="position:absolute; left:0; top:0; width:720pt; height:8pt; background:${CHAR};"></div>
<div style="position:absolute; left:56pt; top:96pt; width:300pt;"><p style="font-size:12pt; font-weight:bold; color:${ODEEP}; letter-spacing:2pt;">TEAM AI SEMINAR</p></div>
<div style="position:absolute; left:56pt; top:126pt; width:580pt;"><h1 style="font-size:33pt; font-weight:bold; color:${CHAR}; line-height:1.28;">챗봇을 넘어서,<br>우리 팀의 다음 AI</h1></div>
<div style="position:absolute; left:58pt; top:242pt; width:120pt; height:4pt; background:${ORANGE};"></div>
<div style="position:absolute; left:56pt; top:258pt; width:600pt;"><p style="font-size:13pt; color:${GREY}; line-height:1.7;">회사가 깔아 둔 데이터플랫폼 위에, 우리 팀 전용 AI 에이전트를 얹는 법</p></div>
<div style="position:absolute; left:56pt; top:352pt; width:400pt;"><p style="font-size:10.5pt; color:${BLACK}; font-weight:bold;">상선제품개발팀 김태형 책임엔지니어</p></div>
<div style="position:absolute; left:520pt; top:352pt; width:164pt;"><p style="font-size:10pt; color:${GREY}; text-align:right;">2026. 7.</p></div>
<img src="${D}/logo.png" style="position:absolute; left:614pt; top:372pt; width:70pt; height:24pt;" alt="">`);

// 02 목차
{
  const groups = [
    ['왜 지금인가', [['03', '회사가 AX를 미는 이유'], ['04', '지금 우리 팀의 현실']]],
    ['회사는 이미 준비됐다', [['05', 'AI 활용 4단계 지도'], ['06', '알아야 할 개념 셋'], ['07', '회사 데이터플랫폼'], ['08', '회사가 주는 LLM']]],
    ['우리 팀에 적용하기', [['09', '적용① 기술문서·규격'], ['10', '적용② 반복업무 자동화'], ['11', '직접 만들어 봤습니다'], ['12', '우리 팀 에이전트 설계']]],
    ['안전하게, 시작하기', [['13', '쓰기 전에 아는 위험'], ['14', '3개월 로드맵'], ['15', '팀장님께 드리는 제안']]],
  ];
  let y = 102, rows = '';
  groups.forEach(([g, items]) => {
    const blockH = Math.max(items.length * 16 + 10, 40);
    rows += `<div style="position:absolute; left:24pt; top:${y + 6}pt; width:300pt;"><p style="font-size:13.5pt; font-weight:bold; color:${BLACK};">${g}</p></div>`;
    items.forEach(([n, t], i) => {
      rows += `<div style="position:absolute; left:400pt; top:${y + 6 + i * 16}pt; width:30pt;"><p style="font-size:9.5pt; color:${GREYL};">${n}</p></div>
<div style="position:absolute; left:436pt; top:${y + 6 + i * 16}pt; width:250pt;"><p style="font-size:10.5pt; font-weight:bold; color:${BLACK};">${t}</p></div>`;
    });
    y += blockH;
    rows += `<div style="position:absolute; left:24pt; top:${y + 3}pt; width:672pt; height:1px; background:${LINE};"></div>`;
    y += 5;
  });
  S.s02 = page(`
<div style="position:absolute; left:0; top:0; width:720pt; height:8pt; background:${CHAR};"></div>
<div style="position:absolute; left:24pt; top:24pt; width:300pt;"><h1 style="font-size:24pt; font-weight:bold; color:${ORANGE};">Contents</h1></div>
<div style="position:absolute; left:24pt; top:62pt; width:78pt; height:5pt; background:${ORANGE};"></div>
<div style="position:absolute; left:440pt; top:40pt; width:256pt;"><p style="font-size:8.5pt; color:${GREY}; text-align:right;">팀 AI 세미나 · 김태형</p></div>
${rows}`);
}

// 03 왜 지금인가
S.s03 = page(header('01 왜 지금인가', 'cloud-white', 'AX는 유행어가 아니라, 이미 우리에게 내려온 과제입니다', '03')
  + col3([['cloud-white', '회사의 방향', '전사가 AX를 최우선<br>과제로. 선언이 아니라<br>평가·과제로 내려온다'], ['layers-white', '업계의 속도', '조선·중공업 경쟁사도<br>설계 자동화·문서 AI를<br>실무에 붙이는 중'], ['target-white', '개인의 기회', 'AI를 잘 쓰는 사람이<br>드물다. 먼저 익힌 사람이<br>팀의 기준을 만든다']])
  + banner(300, '질문은 \'할까 말까\'가 아니라 <span style="color:#FFE6D6;">누가 먼저 잘 쓰느냐</span> 입니다.'));

// 04 현실 진단
{
  const myths = [['번역기·검색 대체', '영문 메일·모르는 단어 정도로만'], ['긴 문서 요약', '읽기 귀찮은 자료를 줄여 읽기'], ['답 틀려도 그러려니', '검증 안 하고 쓰다 한 번 데임'], ['\'우리 일\'과는 별개', '규격·도면엔 못 쓴다고 단정']];
  let m = '';
  myths.forEach(([t, b], i) => { const col = i % 2, row = Math.floor(i / 2); const x = 24 + col * 340, y = 122 + row * 80;
    m += `<div style="position:absolute; left:${x}pt; top:${y}pt; width:320pt; height:66pt; background:${SOFT}; border-radius:8pt;"></div>
<div style="position:absolute; left:${x + 18}pt; top:${y + 13}pt; width:26pt;"><p style="font-size:19pt; font-weight:bold; color:${GREYL};">${i + 1}</p></div>
<div style="position:absolute; left:${x + 54}pt; top:${y + 12}pt; width:250pt;"><p style="font-size:12pt; font-weight:bold; color:${BLACK};">${t}</p></div>
<div style="position:absolute; left:${x + 54}pt; top:${y + 34}pt; width:252pt;"><p style="font-size:9pt; color:${GREY}; line-height:1.4;">${b}</p></div>`; });
  S.s04 = page(header('01 왜 지금인가', 'brain-white', '우리는 AI의 \'입구\'만 쓰고 있습니다', '04') + m
    + callout(24, 296, 672, 60, '팀 탓이 아니라 <b>당연한 출발점</b>입니다. 대부분 여기서 멈춰 있고, 그래서 한 걸음만 더 가도 앞섭니다.'));
}

// 05 4단계 지도
{
  const steps = [['1', '챗봇', '번역·요약·검색', GREYL, '지금 여기'], ['2', '프롬프트 설계', '결과를 정확히', GREYL, ''], ['3', '사내 지식 연동', '규격·문서 근거(RAG)', ORANGE, '회사가 원하는 곳'], ['4', '자동화 에이전트', '스스로 일 수행', ODEEP, '']];
  let t = `<div style="position:absolute; left:44pt; top:206pt; width:632pt; height:3pt; background:${LINE};"></div>`;
  steps.forEach(([n, title, desc, col, tag], i) => { const cx = 108 + i * 172;
    t += `<div style="position:absolute; left:${cx - 15}pt; top:194pt; width:30pt; height:30pt; background:${col}; border-radius:50%;"></div>
<div style="position:absolute; left:${cx - 15}pt; top:200pt; width:30pt;"><p style="font-size:13pt; font-weight:bold; color:#FFFFFF; text-align:center;">${n}</p></div>
<div style="position:absolute; left:${cx - 82}pt; top:150pt; width:164pt;"><p style="font-size:12.5pt; font-weight:bold; color:${col === GREYL ? BLACK : col}; text-align:center;">${title}</p></div>
<div style="position:absolute; left:${cx - 82}pt; top:238pt; width:164pt;"><p style="font-size:10pt; color:${GREY}; text-align:center;">${desc}</p></div>`
      + (tag ? `<div style="position:absolute; left:${cx - 50}pt; top:126pt; width:100pt;"><p style="font-size:10pt; font-weight:bold; color:${col === GREYL ? GREY : col}; text-align:center;">▼ ${tag}</p></div>` : '');
  });
  S.s05 = page(header('02 회사는 이미 준비됐다', 'layers-white', 'AI는 \'쓴다/안 쓴다\'가 아니라, 어디까지 쓰느냐입니다', '05') + t
    + banner(300, '우리는 <span style="color:#FFE6D6;">1단계</span>, 회사가 기대하는 건 <span style="color:#FFD9BF;">3~4단계</span> 입니다.'));
}

// 06 개념 셋
S.s06 = page(header('02 회사는 이미 준비됐다', 'bulb-white', '용어 세 개만 알면, AI로 무엇을 할 수 있는지 보입니다', '06')
  + col3([['sparkles-white', '프롬프트', '지시를 설계하는 기술.<br>어떻게 묻느냐로<br>결과가 달라진다'], ['brain-white', 'RAG (사내 지식)', 'AI가 우리 규격·문서를<br>근거로 답하게.<br>지어내는 AI를<br>출처 대는 AI로'], ['code-white', '에이전트', '한 번 시키면 여러 단계를<br>스스로 수행.<br>답변이 아니라<br>일 처리를 맡긴다']])
  + callout(24, 292, 672, 42, '<b>프롬프트로 잘 묻고 → 사내 지식을 붙이고 → 일을 맡긴다</b>, 이 순서만 기억하세요.'));

// 07 회사 데이터플랫폼 (4레이어 카드)
{
  const cards = [
    ['데이터 소스', '정형(DB)<br>반정형(CSV·JSON)<br>비정형(문서·도면·PDF)', GREYL],
    ['수집 · 저장', 'Airflow · NiFi · Kafka<br>Hadoop · Iceberg<br>Spark', GREYL],
    ['거버넌스', 'Apache Ranger (권한)<br>Apache Atlas (카탈로그)<br>보안 · 계보 관리', GREYL],
    ['AI · 활용', 'Cloudera AI (LLM)<br>Trino · Impala<br>BI · SQL', ORANGE],
  ];
  let c = '';
  cards.forEach(([t, b, col], i) => { const x = 24 + i * 170;
    c += `<div style="position:absolute; left:${x}pt; top:122pt; width:154pt; height:150pt; background:#FFFFFF; border:1.5px solid ${col}; border-radius:8pt;"></div>
<div style="position:absolute; left:${x}pt; top:122pt; width:154pt; height:28pt; background:${col}; border-radius:8pt 8pt 0 0;"></div>
<div style="position:absolute; left:${x}pt; top:128pt; width:154pt;"><p style="font-size:11.5pt; font-weight:bold; color:#FFFFFF; text-align:center;">${t}</p></div>
<div style="position:absolute; left:${x + 14}pt; top:162pt; width:128pt;"><p style="font-size:9.5pt; color:${GREY}; line-height:1.85;">${b}</p></div>`
      + (i < 3 ? `<div style="position:absolute; left:${x + 156}pt; top:186pt; width:12pt;"><p style="font-size:16pt; color:${GREYL}; text-align:center;">›</p></div>` : '');
  });
  S.s07 = page(header('02 회사는 이미 준비됐다', 'cloud-white', '회사는 이미 데이터 엔진을 깔았습니다 (Cloudera 레이크하우스)', '07') + c
    + banner(292, '수집부터 권한·AI까지 전부 구축 완료 — 우리는 맨 오른쪽 <span style="color:#FFE6D6;">AI·활용</span>만 쓰면 됩니다.'));
}

// 08 회사가 주는 LLM (표)
{
  const cols = ['구분', '모델', '용도'];
  const rows = [
    ['생성 LLM', 'GLM-5.2', '코딩·RAG·추론 — 에이전트 두뇌'],
    ['임베딩', 'llama embedqa', '문서를 검색 가능하게 벡터화'],
    ['리랭커', 'llama rerankqa', '검색 결과 중 진짜 관련 문서를 위로'],
    ['비전(VLM)', 'gemma-4 · Qwen3.6', '도면·이미지를 읽어 답변'],
  ];
  const cw = [120, 180, 372], x0 = 24; let tbl = '';
  let cx = x0; cols.forEach((c, i) => { tbl += `<div style="position:absolute; left:${cx}pt; top:120pt; width:${cw[i]}pt; height:30pt; background:${ORANGE};"></div>
<div style="position:absolute; left:${cx + 12}pt; top:127pt; width:${cw[i] - 20}pt;"><p style="font-size:11pt; font-weight:bold; color:#FFFFFF;">${c}</p></div>`; cx += cw[i]; });
  rows.forEach((r, ri) => { let rx = x0; const ry = 150 + ri * 40; r.forEach((cell, ci) => { const bg = ri % 2 ? SOFT : '#FFFFFF';
    tbl += `<div style="position:absolute; left:${rx}pt; top:${ry}pt; width:${cw[ci]}pt; height:40pt; background:${bg}; border-bottom:1px solid ${LINE};"></div>
<div style="position:absolute; left:${rx + 12}pt; top:${ry + 12}pt; width:${cw[ci] - 20}pt;"><p style="font-size:10.5pt; ${ci === 0 ? `font-weight:bold; color:${BLACK};` : `color:${GREY};`}">${cell}</p></div>`; rx += cw[ci]; }); });
  S.s08 = page(header('02 회사는 이미 준비됐다', 'sparkles-white', 'RAG에 필요한 부품이 전부 사내에 있습니다', '08') + tbl
    + callout(24, 316, 672, 44, '전부 <b>사내 서빙(Cloudera)</b> — 도면·규격을 넣어도 회사 밖으로 안 나갑니다. OpenAI 호환이라 기존 코드도 그대로.'));
}

// 09 적용① 규격
{
  const ba = (x, tag, tagc, title, body) => `
<div style="position:absolute; left:${x}pt; top:120pt; width:324pt; height:150pt; background:#FFFFFF; border:1.5px solid ${tagc}; border-radius:8pt;"></div>
<div style="position:absolute; left:${x}pt; top:120pt; width:324pt; height:26pt; background:${tagc}; border-radius:8pt 8pt 0 0;"></div>
<div style="position:absolute; left:${x + 16}pt; top:125pt; width:292pt;"><p style="font-size:11pt; font-weight:bold; color:#FFFFFF;">${tag}</p></div>
<div style="position:absolute; left:${x + 16}pt; top:160pt; width:292pt;"><p style="font-size:12pt; font-weight:bold; color:${BLACK};">${title}</p></div>
<div style="position:absolute; left:${x + 16}pt; top:186pt; width:294pt;"><p style="font-size:10.5pt; color:${GREY}; line-height:1.7;">${body}</p></div>`;
  S.s09 = page(header('03 우리 팀에 적용하기', 'brain-white', '우리가 매일 하는 \'문서 뒤지기\'가 AI의 가장 쉬운 먹잇감입니다', '09')
    + ba(24, 'BEFORE — 지금', GREYL, '규격을 사람이 뒤진다', 'IMO·선급 규칙에서 근거 조항 하나 찾으려<br>PDF 수백 장을 검색·대조.<br>반나절이 걸리고, 놓치면 재작업.')
    + ba(372, 'AFTER — AI 적용', ORANGE, '규격이 답을 가져온다', '규격을 사내 LLM에 연동(RAG)하면<br>"암모니아 연료탱크 이격거리 근거"<br>질문에 <b>출처 조항까지</b> 몇 초 만에.')
    + callout(24, 300, 672, 60, '핵심은 챗봇이 아니라 <b>우리 문서를 근거로 답하게</b> 하는 것 — 지어낸 답이 아니라 조항 번호가 나오므로 실무에 바로 씁니다.'));
}

// 10 적용② 자동화
{
  const items = [['회의록·기술노트 정리', '녹취·메모 → 구조화된 회의록·액션아이템'], ['보고서 초안 작성', '데이터·요점만 주면 부서 양식 초안까지'], ['데이터 점검·환산', '단위 변환·표 정리·이상치 점검 보조'], ['메일·커뮤니케이션', '사내외 메일 초안·번역·톤 조정']];
  let r = '';
  items.forEach(([t, b], i) => { const y = 124 + i * 44;
    r += `<div style="position:absolute; left:24pt; top:${y}pt; width:14pt; height:14pt; background:${ORANGE}; border-radius:50%;"></div>
<div style="position:absolute; left:52pt; top:${y - 2}pt; width:250pt;"><p style="font-size:13pt; font-weight:bold; color:${BLACK};">${t}</p></div>
<div style="position:absolute; left:320pt; top:${y - 1}pt; width:376pt;"><p style="font-size:11pt; color:${GREY};">${b}</p></div>
<div style="position:absolute; left:24pt; top:${y + 30}pt; width:672pt; height:1px; background:${LINE};"></div>`; });
  S.s10 = page(header('03 우리 팀에 적용하기', 'sparkles-white', '\'시간은 잡아먹지만 머리는 안 쓰는\' 일부터 넘깁니다', '10') + r
    + banner(310, '아낀 시간을 <span style="color:#FFE6D6;">판단이 필요한 진짜 엔지니어링</span>에 쓰는 것 — 그게 목적입니다.'));
}

// 11 직접 만들어 봤습니다
{
  const demos = [['사내 지식 에이전트', 'Copilot Studio로 사내 문서를 기억하는<br>업무 에이전트를 직접 구축 — 세션이 끊겨도<br>맥락을 복원하는 구조까지'], ['SharePoint 자동 저장', '에이전트가 만든 산출물을 SharePoint에<br>폴더 자동 생성해 저장하는 흐름을<br>실사내 환경에서 구현·검증']];
  let d = '';
  demos.forEach(([t, b], i) => { const x = 24 + i * 348;
    d += `<div style="position:absolute; left:${x}pt; top:122pt; width:324pt; height:118pt; background:${SOFT}; border-radius:8pt;"></div>
<div style="position:absolute; left:${x + 20}pt; top:140pt; width:284pt;"><p style="font-size:13.5pt; font-weight:bold; color:${ODEEP};">${t}</p></div>
<div style="position:absolute; left:${x + 20}pt; top:166pt; width:150pt; height:1.5pt; background:${ORANGE};"></div>
<div style="position:absolute; left:${x + 20}pt; top:176pt; width:290pt;"><p style="font-size:10.5pt; color:${BLACK}; line-height:1.7;">${b}</p></div>`; });
  S.s11 = page(header('03 우리 팀에 적용하기', 'code-white', '이건 이론이 아닙니다 — 사내 환경에서 만들어 돌려본 것들입니다', '11') + d
    + callout(24, 262, 672, 96, '<b>여기서 실제 화면을 시연하세요.</b> (Copilot Studio 에이전트 대화 → 산출물 → SharePoint 저장까지)<br><br>보여줄 수 있는 사람과 말로만 아는 사람의 차이 — 이 슬라이드가 그 경계입니다.'));
}

// 12 우리 팀 에이전트 설계 (아키텍처 다이어그램)
{
  const step = (x, t, s) => `
<div style="position:absolute; left:${x}pt; top:172pt; width:96pt; height:56pt; background:#FFFFFF; border:1px solid ${GREYL}; border-radius:6pt;"></div>
<div style="position:absolute; left:${x}pt; top:181pt; width:96pt;"><p style="font-size:9.5pt; font-weight:bold; color:${CHAR}; text-align:center;">${t}</p></div>
<div style="position:absolute; left:${x + 4}pt; top:199pt; width:88pt;"><p style="font-size:7.5pt; color:${GREY}; text-align:center; line-height:1.35;">${s}</p></div>`;
  const zone1 = `<div style="position:absolute; left:24pt; top:150pt; width:120pt; height:110pt; background:${SOFT}; border:1.5px solid ${GREYL}; border-radius:8pt;"></div>
<div style="position:absolute; left:24pt; top:164pt; width:120pt;"><p style="font-size:11pt; font-weight:bold; color:${CHAR}; text-align:center;">우리 팀<br>SharePoint</p></div>
<div style="position:absolute; left:32pt; top:206pt; width:104pt;"><p style="font-size:8.5pt; color:${GREY}; text-align:center; line-height:1.5;">규격·도면<br>문서·양식</p></div>`;
  const zone2 = `<div style="position:absolute; left:180pt; top:126pt; width:356pt; height:144pt; background:${SOFT}; border:1.5px solid ${GREYL}; border-radius:8pt;"></div>
<div style="position:absolute; left:192pt; top:133pt; width:334pt;"><p style="font-size:10pt; font-weight:bold; color:${GREY};">회사 데이터플랫폼 · Cloudera <span style="color:${GREYL};">(이미 구축)</span></p></div>
<div style="position:absolute; left:192pt; top:151pt; width:334pt;"><p style="font-size:7.5pt; color:${GREY};">수집: NiFi · Airflow · Kafka</p></div>
${step(192, '저장', 'Hadoop<br>Iceberg')}
<div style="position:absolute; left:290pt; top:192pt; width:14pt;"><p style="font-size:12pt; color:${GREYL}; text-align:center;">›</p></div>
${step(304, '검색·리랭크', 'embedqa<br>rerankqa')}
<div style="position:absolute; left:402pt; top:192pt; width:14pt;"><p style="font-size:12pt; color:${GREYL}; text-align:center;">›</p></div>
${step(416, '생성 LLM', 'GLM-5.2')}
<div style="position:absolute; left:192pt; top:240pt; width:332pt; height:22pt; background:${OSOFT}; border:1px solid ${ORANGE}; border-radius:5pt;"></div>
<div style="position:absolute; left:192pt; top:244pt; width:332pt;"><p style="font-size:8pt; font-weight:bold; color:${ODEEP}; text-align:center;">Apache Ranger · 질문자가 볼 수 있는 문서만 근거로 답변</p></div>`;
  const zone3 = `<div style="position:absolute; left:572pt; top:150pt; width:124pt; height:110pt; background:${ORANGE}; border-radius:8pt;"></div>
<div style="position:absolute; left:572pt; top:164pt; width:124pt;"><p style="font-size:11pt; font-weight:bold; color:#FFFFFF; text-align:center;">팀 AI<br>에이전트</p></div>
<div style="position:absolute; left:580pt; top:206pt; width:108pt;"><p style="font-size:8.5pt; color:#FFE6D6; text-align:center; line-height:1.5;">지속학습·맥락저장<br>출처 인용</p></div>`;
  const ar = x => `<div style="position:absolute; left:${x}pt; top:190pt; width:24pt;"><p style="font-size:20pt; font-weight:bold; color:${ORANGE}; text-align:center;">›</p></div>`;
  S.s12 = page(header('03 우리 팀에 적용하기', 'code-white', '우리 팀 에이전트 — 회사 플랫폼 위에 이렇게 얹습니다', '12')
    + zone1 + ar(150) + zone2 + ar(544) + zone3
    + callout(24, 284, 672, 74, '<b>회색은 회사가 이미 깐 부품, 오렌지는 우리가 조립하는 층.</b><br>우리가 만들 건 ① SharePoint 정제·권한 매핑 ② 맥락저장·지속학습 ③ 팀 워크플로우 설계 — 여기가 우리 팀만의 차별점입니다.'));
}

// 13 위험
{
  const risks = [['sparkles-white', '기밀·보안', '사내 서빙 LLM만 사용.<br>승인 안 된 외부 AI에<br>도면·미공개 자료 금지'], ['brain-white', '환각(지어냄)', 'AI는 그럴듯한 거짓을<br>말한다. 규격·수치는<br>원문 대조 후 사용'], ['target-white', '책임은 사람', '최종 판단·서명은 사람.<br>AI는 초안·보조이지<br>결재자가 아니다']];
  S.s13 = page(header('04 안전하게, 시작하기', 'target-white', '장점만 말하면 초보, 위험까지 아는 게 전문가입니다', '13')
    + col3(risks) + callout(24, 292, 672, 42, '이 세 줄을 지키면 AI는 <b>위험한 장난감이 아니라 믿을 만한 조수</b>가 됩니다.'));
}

// 14 로드맵
{
  const steps = [['1주차', '개인 익히기', '프롬프트 기본기<br>내 반복업무 1개', GREYL], ['1개월', '팀 공유', '사례·공용 프롬프트<br>가이드 정리', GREYL], ['2개월', '파일럿', '규격 검색 등<br>실무 과제 시범', GREYL], ['3개월', '팀 표준화', '업무 프로세스에<br>정식 편입', ORANGE]];
  let t = `<div style="position:absolute; left:60pt; top:280pt; width:600pt; height:1.5pt; background:${GREYL};"></div>`;
  steps.forEach(([yr, org, role, dot], i) => { const cx = 105 + i * 170; const last = i === steps.length - 1;
    t += `<div style="position:absolute; left:${cx - 6}pt; top:274pt; width:12pt; height:12pt; background:${dot}; border-radius:50%;"></div>
<div style="position:absolute; left:${cx - 82}pt; top:146pt; width:164pt;"><p style="font-size:13pt; font-weight:bold; color:${last ? ODEEP : ORANGE}; text-align:center;">${org}</p></div>
<div style="position:absolute; left:${cx - 82}pt; top:170pt; width:164pt;"><p style="font-size:10pt; color:${GREY}; text-align:center; line-height:1.55;">${role}</p></div>
<div style="position:absolute; left:${cx - 82}pt; top:294pt; width:164pt;"><p style="font-size:11pt; ${last ? `font-weight:bold; color:${BLACK};` : `color:${GREY};`} text-align:center;">${yr}</p></div>`; });
  S.s14 = page(header('04 안전하게, 시작하기', 'layers-white', '거창하게 말고, \'작게 이겨서\' 붙여 나갑니다', '14') + t);
}

// 15 팀장님께 제안
{
  const asks = [['파일럿 과제 1개 지정', '규격 검색 등 하나를 골라 한 달 시범 — 성과를 숫자로 확인'], ['AI 챔피언 지정', '팀 내 실험·공유 담당을 정해 흩어진 시도를 한 곳에'], ['주 1시간 학습 보장', '업무시간 내 짧은 학습·공유 — 개인 의지에 맡기면 아무도 못 합니다']];
  let r = '';
  asks.forEach(([t, b], i) => { const y = 126 + i * 58;
    r += `<div style="position:absolute; left:24pt; top:${y}pt; width:38pt; height:38pt; background:${ORANGE}; border-radius:8pt;"></div>
<div style="position:absolute; left:24pt; top:${y + 8}pt; width:38pt;"><p style="font-size:17pt; font-weight:bold; color:#FFFFFF; text-align:center;">${i + 1}</p></div>
<div style="position:absolute; left:78pt; top:${y + 2}pt; width:600pt;"><p style="font-size:14pt; font-weight:bold; color:${BLACK};">${t}</p></div>
<div style="position:absolute; left:78pt; top:${y + 26}pt; width:604pt;"><p style="font-size:10.5pt; color:${GREY}; line-height:1.5;">${b}</p></div>`; });
  S.s15 = page(header('04 안전하게, 시작하기', 'target-white', '결정하실 건 세 가지, 실행은 제가 앞장서겠습니다', '15') + r
    + banner(310, '작은 파일럿 하나로 <span style="color:#FFE6D6;">팀의 AX 성과</span>를 먼저 만들어 두겠습니다.'));
}

// 16 마치며
S.s16 = page(`
<div style="position:absolute; left:0; top:0; width:10pt; height:405pt; background:${ORANGE};"></div>
<div style="position:absolute; left:710pt; top:0; width:10pt; height:405pt; background:${ORANGE};"></div>
<div style="position:absolute; left:110pt; top:118pt; width:500pt; height:170pt; background:${CHAR};"></div>
<div style="position:absolute; left:146pt; top:150pt; width:430pt;"><h1 style="font-size:26pt; font-weight:bold; color:#FFFFFF; line-height:1.3;">챗봇에서 멈추지<br>않겠습니다</h1></div>
<div style="position:absolute; left:146pt; top:224pt; width:200pt; height:2pt; background:${ORANGE};"></div>
<div style="position:absolute; left:146pt; top:240pt; width:430pt;"><p style="font-size:13pt; color:#FFD9BF;">감사합니다 · Q&amp;A</p></div>
<div style="position:absolute; left:110pt; top:308pt; width:400pt;"><p style="font-size:10pt; color:${GREY};">상선제품개발팀 김태형 책임엔지니어</p></div>
<img src="${D}/logo.png" style="position:absolute; left:540pt; top:300pt; width:70pt; height:24pt;" alt="">`);

Object.entries(S).forEach(([k, html]) => fs.writeFileSync(`${D}/${k}.html`, html));
console.log('slides:', Object.keys(S).length);
