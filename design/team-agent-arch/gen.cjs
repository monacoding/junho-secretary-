// 팀 AI 에이전트 아키텍처 다이어그램 — 회사 데이터플랫폼(회색=이미 구축) 위에 팀 에이전트(오렌지=우리가 조립).
// 발표용 1장. SharePoint → [수집·저장·임베딩·리랭크·생성 + Ranger 권한] → 팀 에이전트.
const fs = require('fs');
const D = '/tmp/deck-arch';
const ORANGE = '#F37321', ODEEP = '#D95A16', OSOFT = '#FFF3EC',
      CHAR = '#2B2B2B', GREY = '#7A8699', GREYL = '#ADB9CA',
      LINE = '#E4E7EC', SOFT = '#F5F6F8', BLACK = '#111111';
const CSS = `body{width:720pt;height:405pt;margin:0;padding:0;position:relative;background:#FFFFFF;font-family:'Malgun Gothic','Apple SD Gothic Neo',sans-serif;} p,h1{margin:0;}`;
const page = b => `<!DOCTYPE html><html><head><style>${CSS}</style></head><body>${b}</body></html>`;

const header = (cat, icon, title) => `
<div style="position:absolute; left:0; top:0; width:720pt; height:20pt; background:${CHAR};"></div>
<div style="position:absolute; left:24pt; top:4pt; width:420pt;"><p style="font-size:9pt; color:#FFFFFF;">${cat}</p></div>
<div style="position:absolute; left:500pt; top:4pt; width:196pt;"><p style="font-size:9pt; color:#FFFFFF; text-align:right;">팀 AI 세미나</p></div>
<div style="position:absolute; left:0; top:20pt; width:720pt; height:2.5pt; background:${ORANGE};"></div>
<div style="position:absolute; left:24pt; top:36pt; width:70pt; height:52pt; background:${ORANGE};"></div>
<img src="${D}/icons/${icon}.png" style="position:absolute; left:44pt; top:47pt; width:30pt; height:30pt;" alt="">
<div style="position:absolute; left:110pt; top:36pt; width:560pt;"><p style="font-size:14pt; font-weight:bold; color:${ORANGE};">${cat}</p></div>
<div style="position:absolute; left:110pt; top:56pt; width:40pt; height:2.5pt; background:${ORANGE};"></div>
<div style="position:absolute; left:110pt; top:64pt; width:586pt;"><h1 style="font-size:16.5pt; font-weight:bold; color:${BLACK};">${title}</h1></div>
<div style="position:absolute; left:24pt; top:100pt; width:672pt; height:1px; background:${LINE};"></div>`;

// 좌: SharePoint 소스 (중립)
const zone1 = `
<div style="position:absolute; left:24pt; top:150pt; width:130pt; height:118pt; background:${SOFT}; border:1.5px solid ${GREYL}; border-radius:8pt;"></div>
<div style="position:absolute; left:24pt; top:166pt; width:130pt;"><p style="font-size:11.5pt; font-weight:bold; color:${CHAR}; text-align:center;">우리 팀<br>SharePoint</p></div>
<div style="position:absolute; left:34pt; top:210pt; width:110pt;"><p style="font-size:9pt; color:${GREY}; text-align:center; line-height:1.5;">규격 · 도면<br>문서 · 양식</p></div>
<div style="position:absolute; left:24pt; top:275pt; width:130pt;"><p style="font-size:8.5pt; color:${GREYL}; text-align:center;">비정형 데이터</p></div>`;

const arrow = (x) => `<div style="position:absolute; left:${x}pt; top:196pt; width:26pt;"><p style="font-size:22pt; font-weight:bold; color:${ORANGE}; text-align:center;">›</p></div>`;

// 중: 회사 데이터플랫폼 (회색 — 이미 구축)
const step = (x, t, s) => `
<div style="position:absolute; left:${x}pt; top:176pt; width:96pt; height:60pt; background:#FFFFFF; border:1px solid ${GREYL}; border-radius:6pt;"></div>
<div style="position:absolute; left:${x}pt; top:186pt; width:96pt;"><p style="font-size:10pt; font-weight:bold; color:${CHAR}; text-align:center;">${t}</p></div>
<div style="position:absolute; left:${x + 4}pt; top:206pt; width:88pt;"><p style="font-size:7.5pt; color:${GREY}; text-align:center; line-height:1.35;">${s}</p></div>`;
const zone2 = `
<div style="position:absolute; left:188pt; top:126pt; width:352pt; height:150pt; background:${SOFT}; border:1.5px solid ${GREYL}; border-radius:8pt;"></div>
<div style="position:absolute; left:200pt; top:134pt; width:330pt;"><p style="font-size:10.5pt; font-weight:bold; color:${GREY};">회사 데이터플랫폼 · Cloudera <span style="color:${GREYL};">(이미 구축됨)</span></p></div>
<div style="position:absolute; left:200pt; top:154pt; width:330pt;"><p style="font-size:8pt; color:${GREY};">수집: NiFi · Airflow · Kafka</p></div>
${step(200, '저장', 'Hadoop<br>Iceberg')}
<div style="position:absolute; left:298pt; top:198pt; width:14pt;"><p style="font-size:13pt; color:${GREYL}; text-align:center;">›</p></div>
${step(312, '검색·리랭크', 'embedqa<br>rerankqa')}
<div style="position:absolute; left:410pt; top:198pt; width:14pt;"><p style="font-size:13pt; color:${GREYL}; text-align:center;">›</p></div>
${step(424, '생성 LLM', 'GLM-5.2<br>Cloudera AI')}
<div style="position:absolute; left:200pt; top:246pt; width:328pt; height:22pt; background:${OSOFT}; border:1px solid ${ORANGE}; border-radius:5pt;"></div>
<div style="position:absolute; left:200pt; top:250pt; width:328pt;"><p style="font-size:8.5pt; font-weight:bold; color:${ODEEP}; text-align:center;">Apache Ranger · 질문자가 볼 수 있는 문서만 근거로 답변</p></div>`;

// 우: 팀 에이전트 (오렌지 — 우리가 조립)
const zone3 = `
<div style="position:absolute; left:574pt; top:150pt; width:122pt; height:118pt; background:${ORANGE}; border-radius:8pt;"></div>
<div style="position:absolute; left:574pt; top:166pt; width:122pt;"><p style="font-size:11.5pt; font-weight:bold; color:#FFFFFF; text-align:center;">팀 AI<br>에이전트</p></div>
<div style="position:absolute; left:582pt; top:210pt; width:106pt;"><p style="font-size:9pt; color:#FFE6D6; text-align:center; line-height:1.5;">지속학습·맥락저장<br>출처 인용</p></div>
<div style="position:absolute; left:574pt; top:275pt; width:122pt;"><p style="font-size:8.5pt; font-weight:bold; color:${ODEEP}; text-align:center;">우리가 조립하는 층</p></div>`;

// 하단 범례 + 한 줄 결론
const legend = `
<div style="position:absolute; left:24pt; top:300pt; width:672pt; height:1px; background:${LINE};"></div>
<div style="position:absolute; left:24pt; top:312pt; width:14pt; height:14pt; background:${SOFT}; border:1px solid ${GREYL};"></div>
<div style="position:absolute; left:44pt; top:313pt; width:300pt;"><p style="font-size:9.5pt; color:${GREY};">회색 — 회사가 이미 깐 부품(저장·검색·LLM·권한)</p></div>
<div style="position:absolute; left:360pt; top:312pt; width:14pt; height:14pt; background:${ORANGE}; border-radius:2pt;"></div>
<div style="position:absolute; left:380pt; top:313pt; width:320pt;"><p style="font-size:9.5pt; color:${GREY};">오렌지 — 우리가 조립하는 층(에이전트·맥락·지속학습)</p></div>
<div style="position:absolute; left:24pt; top:340pt; width:672pt; height:40pt; background:${ORANGE}; border-radius:6pt;"></div>
<div style="position:absolute; left:44pt; top:350pt; width:632pt;"><p style="font-size:12.5pt; font-weight:bold; color:#FFFFFF; text-align:center;">인프라는 회사가 다 깔았습니다. 우리 팀은 SharePoint를 얹고 <span style="color:#FFE6D6;">조립</span>만 하면 됩니다.</p></div>`;

const html = page(header('TEAM AI ARCHITECTURE', 'code-white', '회사 플랫폼 위에서 도는 우리 팀 AI 에이전트')
  + zone1 + arrow(160) + zone2 + arrow(546) + zone3 + legend);
fs.writeFileSync(`${D}/s01.html`, html);
console.log('done');
