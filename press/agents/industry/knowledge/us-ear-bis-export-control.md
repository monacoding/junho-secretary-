# 미국 수출관리규정(EAR)과 BIS — ECCN·FDPR·재수출 규제의 기본 얼개

[[itar-us-arms-export-control]]이 무기(USML) 통제라면, 이 문서는 그 반대편 — 반도체 장비·소재, 배터리 기술, 산업용 이중용도(dual-use) 품목을 규율하는 상무부 체계다. [[semiconductor-china-export-control]]에서 다루는 VEU·2022년 규정도 이 EAR 틀 안에서 나온 개별 조치이며, 이 문서는 그 조치들이 딛고 선 기본 구조를 정리한다.

## 관할과 성격
- EAR(Export Administration Regulations, 수출관리규정)은 미 상무부 산업안보국(BIS, Bureau of Industry and Security)이 관장한다.
- 군수품(USML)이 아닌 **이중용도(dual-use)** 품목·소프트웨어·기술을 대상으로 한다 — 반도체 제조장비, 첨단 컴퓨팅 칩, 특정 소재·공작기계 등이 여기 해당.
- ITAR과 자주 혼동되지만 관할 부처(국무부 vs 상무부)와 대상 품목군(무기 vs 이중용도)이 다르다. 방산 기사에 반도체 장비 얘기가 섞이면 ITAR이 아니라 EAR을 봐야 한다.

## 분류 체계 — ECCN·CCL·EAR99
| 개념 | 의미 |
|---|---|
| CCL(Commerce Control List) | BIS가 관리하는 통제품목 목록(EAR 774부 부속서 1) |
| ECCN(Export Control Classification Number) | CCL 상 품목을 식별하는 5자리 영숫자 코드. 목적지·최종용도·최종사용자에 따라 라이선스 필요 여부를 가른다 |
| EAR99 | CCL 어떤 ECCN에도 해당하지 않는 품목의 기본 분류. 대부분 목적지에 라이선스 없이 수출 가능 |
| Reason for Control | 국가안보(NS)·반테러(AT)·지역안정(RS)·WMD 확산방지 등 통제 사유 — 같은 ECCN이라도 목적지 국가에 따라 걸리는 사유가 다르다 |
- 기사에서 "이 품목이 통제 대상이냐"를 물을 땐 ECCN부터 확인 — EAR99면 대체로 문제없고, ECCN이 붙어 있으면 국가차트(Country Chart, EAR 738부)에서 목적지별 라이선스 요건을 대조해야 한다(출처: bis.gov/regulations/ear/738).

## De minimis 규정 — 정확한 수치
- 외국산 완제품에 통제된 미국산 콘텐츠(가치 기준)가 **25% 초과** 포함되면, 목적지를 불문하고 전 세계 어디로 재수출하든 EAR 적용 대상이 된다.
- **10% 초과 25% 이하**인 경우는 Country Group E:1/E:2(쿠바·이란·북한·시리아 등 포괄금수국)로 향할 때만 EAR 적용 대상이 된다. 그 외 목적지는 25% 기준만 적용(출처: 15 CFR 734.4, ecfr.gov).
- "기술 10%·소프트웨어 25%"처럼 품목 종류로 나눠 쓰는 서술은 부정확하다 — 실제 기준은 목적지 국가군에 따른 함유 비율(가치)이다. 기사에서 이 구분을 명확히 할 것.

## FDPR(Foreign Direct Product Rule, 해외직접생산품규칙)
- 미국 기술·소프트웨어·장비로 만들어진 "직접생산품"이면, 생산 공장이나 핵심 설비 자체가 미국 기술의 직접생산품인 경우까지 포함해 미국 관할이 미친다는 역외 적용 규칙.
- 대만에서 미국산 EDA 소프트웨어로 설계되거나 미국 기술 파생 장비로 만든 칩은, 미국 기업이 전혀 관여하지 않아도 재수출 시 BIS 라이선스가 필요할 수 있다.
- **2024-12-02** BIS가 반도체 제조장비(SME)·고대역폭메모리(HBM)까지 FDPR을 확장하는 "Footnote 5(FN5)" 규정을 발표(출처: Federal Register 2024-28270). 미국 기술이 조금이라도 들어간 비(非)미국산 장비까지 계층적으로 통제가 미친다.
- SME 관련 임시일반라이선스(TGL) 유효기간은 2025-12-31~2026-12-31, HBM 관련도 2026-12-31까지(확인, 출처: CRS R48642).
- 한·미·일·네덜란드 등 우방국은 자국 내 유사 수출통제를 도입하면 FN5 적용에서 면제·완화 혜택을 받는 구조 — 미·일·네덜란드 3자 협정 참여를 한국에 압박하는 지렛대로 거론된다(출처: CSIS 분석, Federal Register).

## Entity List·Deemed Export·2025 Affiliates Rule
- Entity List에 오른 대상에는 원칙적으로 라이선스 예외(License Exception)를 쓸 수 없다(EAR 744.1(c)) — 개별 라이선스 필요.
- Deemed Export(간주수출) — 미국 내에서 외국인에게 통제기술을 이전(예: 미국 R&D센터에서 한국 국적 엔지니어에게 기술 공개)하면, 그 외국인 본국으로 실제 수출 시 라이선스가 필요한 기술이면 이 이전 자체도 라이선스 대상이 된다. 해외 파견·연구협력 기사에서 자주 놓치는 지점.
- **2025년 Affiliates Rule**: Entity List·군사최종사용자(MEU) 리스트·특정 제재 대상자가 지분 50% 이상을 보유한 계열사까지 통제 대상으로 확장하는 규정. 2026-11-10 발효 예정으로 1년 유예 중(확인, 출처: WilmerHale 2025-10-01).

## AI Diffusion Rule 폐기 — 정책 방향 전환 사례
- 2025-01-15 바이든 행정부가 AI 모델가중치·고성능 컴퓨팅칩 수출을 3단계 국가군으로 나눠 통제하는 "AI Diffusion Rule"을 발표.
- 2025-05-13 트럼프 행정부 상무부가 시행 전 공식 폐기 — "과도한 관료주의, 외교관계 훼손, 미국 혁신 저해"를 이유로 제시(출처: Steptoe, Freshfields).
- 폐기 이후 국가군 대신 개별 라이선스·가이던스 방식으로 선회. 정책이 정권에 따라 통째로 뒤집힌 사례라 "발표=확정"으로 쓰지 말고 시행 여부를 별도 확인해야 한다는 교훈 사례.

## 취재 체크리스트
1. 품목이 방산(USML/ITAR)인지 이중용도(CCL/EAR)인지부터 구분 — 관할 부처와 규정이 다르다.
2. 통제 여부는 ECCN 확인이 우선, "미국산 비중이 낮다"는 서술은 목적지 국가군까지 확인한 뒤에 쓴다.
3. FDPR 관련 기사는 발표 시점과 TGL(임시일반라이선스) 만료일을 반드시 병기 — 매년 갱신 이슈라 유효기간이 곧 다음 뉴스거리다.
4. 정책명이 거창해도(디퓨전룰 등) 정권 교체·시행 유예로 폐기될 수 있다는 점을 전제하고 "시행 확정" 표현을 조심한다.

## 확인 필요
- 2026-11-10 Affiliates Rule 실제 발효 여부(유예 재연장 가능성 상존).
- 한국의 미·일·네덜란드 3자 협정 참여 여부 및 그에 따른 FN5 면제 실제 적용 사례.
- SME/HBM TGL 2026-12-31 만료 이후 갱신 여부.

## 출처
- BIS 공식: bis.gov/regulations/ear, bis.gov/regulations/ear/738, bis.gov/entity-list.
- 15 CFR 734.4(de minimis), 734.9(FDPR) — ecfr.gov.
- Federal Register 2024-28270(FDPR FN5 확장, 2024-12-05 게재).
- CRS Report R48642(2025-08-22, Congress.gov).
- WilmerHale(2025-10-01, Affiliates Rule), Steptoe·Freshfields·O'Melveny(2025년 AI Diffusion Rule 폐기 관련).

TOPIC: 미국 수출관리규정(EAR)과 BIS 체계 — ECCN·FDPR·재수출 규제의 기본 얼개
FILE: press/agents/industry/knowledge/us-ear-bis-export-control.md
