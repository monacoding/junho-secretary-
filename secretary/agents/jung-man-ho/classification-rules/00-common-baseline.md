# IACS UR/CSR·IMO 협약 공통 프레임 — 6개 선급 공통 기준선

- 문서번호: ARG-ENG-CR-00
- 작성: 정만호(jung-man-ho)
- 기준일: 2026-07-20 (engineer-rules 지식, WebSearch로 1차 검증. 상세 조항은 각 UR 원문·선급 공식 Rules로 재확인 필요)
- 용도: ABS·DNV·LR·KR·BV·ClassNK 6개 선급 개별 파일이 공통으로 참조하는 베이스라인. 각 선급 파일은 이 문서의 카테고리·시리즈 구조를 그대로 쓰고, 선급 고유 조항번호·노테이션·차이점만 덧붙인다.

---

## 1. 규범 체계 개관 (Top-down)

```
IMO 국제협약 (SOLAS·MARPOL·Load Line 등, 정부간 조약 → 기국이 국내법화)
   ↓ 기국(Flag State)이 대행권 위임
선급(Classification Society) — 기국을 대신해 검사·증서 발급 (RO, Recognized Organization)
   ↓ 소속
IACS (International Association of Classification Societies, 12개 정회원)
   → UR (Unified Requirement): 정회원 공통 최저기준. 채택 후 1년 내 각 선급 Rules에 의무 편입, 완화 금지(강화만 가능)
   → UI (Unified Interpretation): UR·IMO 협약 조항의 통일 해석
   → Recommendation(Rec): 권고, 의무 아님(선급 재량)
   → CSR (Common Structural Rules, BC&OT): UR보다 강한 수준 — 각 선급이 "그대로" 자국 Rules에 편입, 자구 수정도 원칙적으로 불가(진정한 단일 텍스트)
   ↓
6개 선급 자체 Rules (ABS/DNV/LR/KR/BV/ClassNK) — UR/CSR을 최소기준으로 흡수 + 선급 고유 요건·노테이션 추가
```

**핵심 원칙**: UR/CSR은 "선급 간 눈치보기식 완화 경쟁(레이스 투 더 보텀)" 방지가 목적. 따라서 builder가 6개 선급 파일을 쓸 때 "UR/CSR 공통부"와 "선급 고유 차별화부"를 반드시 구분해서 적어야 한다 — 안 그러면 어느 게 공통 최저기준이고 어느 게 선급 세일즈 포인트(고유 강점)인지 뒤섞인다.

---

## 2. IACS UR 레터 시리즈 체계 (확인됨)

| 레터 | 명칭(영문) | 다루는 범위 | 비고 |
|---|---|---|---|
| **S** | Strength of Ships | 선체구조 강도(종강도·국부강도·부재치수·강재등급·좌굴·해치커버 등) | S11 종강도 기준, S6 강재등급, S21 해치커버 강도 등 확인됨. CSR 적용선종(BC≥90m, OT≥150m)은 S시리즈 대신 CSR이 우선 |
| **M** | Machinery Installations | 주기관·보일러·축계·조타장치·배관·무인기관실 등 | M1~M73대 존재 확인(예: M42 조타장치). 압력용기·배관 세부는 별도 **UR P**(Pipes) 시리즈로도 존재 |
| **E** | Electricity(전기) | 발전·배전·케이블·제어, 최근 컴퓨터기반시스템/사이버복원력 포함 | E10 IEC 적합성 등 다수. **E26/E27(사이버복원력)**은 신조 2024.7.1 계약분부터 의무(E26 Rev.1 2023.11·E27 Rev.1 2023.9 공표 → 2024.7.1 발효) — "전기자동화" 카테고리의 최신 이슈 |
| **W** | Materials and Welding | 선체구조용 강재·용접재료·비철금속(알루미늄 등)·주단조품 | W11(강재), W16(용접재료) 등 |
| **F** | Fire Protection | 방화(구조·재료 방화성능 등 선급 관점) | IACS 차원의 방화 UR은 존재하나 분량이 적고, **방화·소화·구명설비의 본체 규범은 IMO SOLAS Ⅱ-2/FSS Code/LSA Code**임(§4) — 이 카테고리는 IACS UR F + IMO 협약을 함께 봐야 완전해짐 |
| **L** | Subdivision, Stability and Load Line | 구획·복원성·건현 | 만재흘수선협약과 직결. 선체구조(S)·검사인증(Z) 양쪽에 걸침 |
| **Z** | Surveys(검사) | 정기/중간/특별검사 범위, 두께계측, 정밀검사(Close-up) 등 | Z10 계열(강화검사프로그램), Z23(신조 선체검사) 등. **"검사인증" 카테고리의 핵심** |
| **D** | Mobile Offshore Drilling Units(MODU) | 이동식 해상굴착 유닛 구조·강도·복원성 최저기준(D3~D7 등) | IACS 차원에서 "오프쇼어"에 해당하는 유일한 정식 UR 레터. **부유식 생산설비(FPSO/FSRU)·고정식 플랫폼은 통일 UR이 아니라 각 선급 자체 오프쇼어 규칙(§7)이 주력** |
| P | Pipes/압력용기 | 배관·압력용기(M과 밀접, 별도 시리즈로 존재 확인) | 기관 카테고리에 포함해서 다룸 |
| I | 액화가스 운반선 관련(정확한 전체범위는 원문 대조 필요) | 가스운반선 특화 | 참고용, 이 7개 카테고리 밖 |

> 위 표의 레터·정의는 IACS 공식 페이지(iacs.org.uk/resolutions/unified-requirements) 및 선급 공지문 교차확인 완료. **개별 UR 번호의 최신 Rev./발효일**은 건조계약일 기준으로 바뀌므로, builder는 실제 적용 시 반드시 해당 UR 원문의 최신 Rev.를 재확인할 것.

---

## 3. IMO 핵심 협약·코드 (6개 선급이 공통으로 편입하는 국제법 프레임)

| 협약/코드 | 핵심 내용 | 구조/의장 관련 포인트 |
|---|---|---|
| SOLAS 1974 (+1978/1988 의정서, 수시 개정) | 인명안전 총괄 | Ch.Ⅱ-1(구조·구획·기계전기), Ch.Ⅱ-2(방화), Ch.Ⅲ(구명설비), Ch.Ⅴ(항해안전) |
| MARPOL 73/78 (Annex Ⅰ~Ⅵ) | 해양오염방지 | Annex Ⅰ(이중선체 유조선), Annex Ⅵ(NOx/SOx, **EEDI/EEXI/CII** — Ch.4) |
| International Load Line Convention 1966 + 1988 Protocol | 건현·예비부력 | UR L과 직결, 구조강도 하한과 연동 |
| Tonnage Convention 1969 | 총톤수·순톤수 산정 | 설계 기준선(척당 규제 문턱) |
| International Code on Intact Stability(IS Code) 2008, 2020 개정 | 비손상복원성 | 정수역학·복원성 검토 근거 |
| 국제 가스운반선코드(IGC Code), 국제가스연료코드(IGF Code) | LNG/LPG 화물·연료 | 친환경연료 추진선 설계 시 필수 |
| FSS Code, FTP Code(MSC.307(88)), LSA Code | 방화설비/재료 방화성능/구명설비 | "방화구명" 카테고리의 IMO측 본체 |
| 2011 ESP Code(Res. A.1049(27), 개정 포함) | 벌크선·유조선 강화검사프로그램 | "검사인증" 카테고리 핵심, Z10 시리즈와 직결 |
| HSSC 서베이 가이드라인(현행 Res. A.1156(32), 2021 — 이전 A.1140(31) 대체) | 검사·증서 발급 통합체계 | 증서(IOPP/IAPP/여객선안전 등) 발급 절차 근거 |
| MODU Code 2009(Res. A.1023(26)) | 이동식 해상구조물 안전기준 | "오프쇼어" 카테고리, UR D와 짝 |
| Polar Code | 극지운항 선박 | 특수해역 추가요건(해당 시) |
| MLC 2006, STCW, COLREG 1972 | 선원노동/자격/충돌예방 | 구조·의장 직접 관련은 낮으나 인증서 체계상 언급 필요 |

---

## 4. CSR(공통구조규칙) — 벌크선·유조선 구조의 진짜 공통 기준

- **CSR for Bulk Carriers and Oil Tankers(CSR BC&OT)**: 2015.7.1 계약분부터 적용된 통합판(과거 BC용/OT용 별도 CSR을 단일 텍스트로 통합).
- **적용 범위**: 벌크선 Lmax ≥ 90m(단, 광석운반선·오픈해치형·OBO·자체하역선 등 특수 벌크선은 제외), 유조선(이중선체) L ≥ 150m.
- **현재판**: CSR-01 Jan 2024 버전 + Corrigenda(정정판) 반영본이 최신 계열로 확인됨. **개정 검토가 진행 중**이라는 공지가 IACS 홈페이지에 있으므로, builder는 실제 프로젝트 계약일 기준 최신 Rev. 여부를 반드시 재확인.
- **의미**: UR S가 "최저기준"이라면 CSR은 해당 선종에 한해 "그 자체가 곧 구조 Rule 본문"이다 — 6개 선급 모두 자구까지 동일 텍스트를 쓰고 임의로 완화 불가. 따라서 벌크선·유조선 구조설계는 선급별 문서가 아니라 CSR 원문이 1차 근거.

---

## 5. 7개 카테고리 × IACS UR/IMO 매핑표 (핵심 — builder 공통 참조표)

| # | 카테고리 | IACS UR 시리즈(주) | 대표 IMO 협약/코드 | CSR 관련 | 비고 |
|---|---|---|---|---|---|
| 1 | 선체구조 | **UR S**(전체), 관련 **UR L**(구획·건현이 구조하중과 연동) | Load Line 1966/88, SOLAS Ⅱ-1(구획) | BC≥90m/OT≥150m는 **CSR BC&OT가 S를 대체·상회**하는 본 규칙 | 종강도(S11)·좌굴·강재등급(S6)·해치커버(S21) 등 |
| 2 | 기관 | **UR M**(주기관·보일러·축계·조타·무인기관실), **UR P**(배관·압력용기) | SOLAS Ⅱ-1 Part C/D, MARPOL Annex Ⅵ(EEDI/EEXI/CII, NOx Tier) | 해당 없음(구조 규칙 아님) | 친환경연료(LNG/메탄올/암모니아) 시스템은 IGC/IGF Code 추가 적용 |
| 3 | 전기자동화 | **UR E**(전기 전반 + E22 컴퓨터기반시스템 + **E26/E27 사이버복원력**, 2024 발효) | SOLAS Ⅱ-1 Part D/E, IEC 60092 시리즈(선급이 참조규격으로 인용) | 해당 없음 | 자율운항·통합제어계통 대응은 E26/E27이 최신 규제 동인 |
| 4 | 재료용접 | **UR W**(강재 W11 등, 용접재료 W16 등, 비철금속) | — (주로 선급 자체영역, IMO 직접규정 적음) | CSR 부속서(Rule Part)에 재료요건 통합 인용 | 클래드강·고장력강(AH/DH/EH/FH) 등급 선정과 직결 |
| 5 | 방화구명 | IACS **UR F**(제한적) — 본체는 IMO 규범 | **SOLAS Ⅱ-2, FSS Code, FTP Code(MSC.307(88)), LSA Code(SOLAS Ⅲ)** | 해당 없음 | IACS 차원 통일요건이 얇은 영역 — 6개 선급 파일 작성 시 **SOLAS/FSS/FTP/LSA를 1차 소스**로 삼고 UR F는 보조로 |
| 6 | 검사인증 | **UR Z**(정기/중간/특별검사, 두께계측, 정밀검사 — Z7·Z10 계열·Z23 등) | **2011 ESP Code(A.1049(27))**, **HSSC 가이드라인(현행 A.1156(32))** | CSR 자체 내 검사요건(Rule 내 별도 Part)도 존재 | 증서(선급증서·IOPP·IAPP 등) 발급 절차의 근거 체계 |
| 7 | 오프쇼어 | **UR D**(MODU, D3~D7) | **MODU Code 2009(A.1023(26))** | 없음(CSR은 상선 BC/OT 전용, 오프쇼어 미포함) | FPSO/FSRU/고정식 플랫폼은 IACS 통일요건 공백지대 → 선급별 자체 오프쇼어 Rules(§7 표)가 실질 기준. UR D는 MODU(이동식 굴착)에 한정됨을 명확히 구분 |

---

## 6. 6개 선급 편입 원칙

- IACS 정회원(ABS·DNV·LR·KR·BV·ClassNK 포함 12개사)은 **QSCS(Quality System Certification Scheme)**에 따라 UR을 자국 Rules에 **완화 없이** 반영해야 함 — 채택 후 통상 1년 이내 편입, 시행일은 통상 "그 날짜 이후 계약(placed on order)"된 선박에 적용.
- CSR(BC&OT)은 UR보다 강한 수준의 "그대로 편입" 원칙 — 선급 간 자구 차이가 원칙적으로 없어야 함(신조 계약 시점 판 확인이 핵심).
- 선급별 차별화는 **UR/CSR 위에 얹는 고유 노테이션·독자 지침(guidance note)·소프트웨어 툴**에서 발생 — builder는 "① UR/CSR 공통부 → ② 선급 고유 부가요건" 순서로 각 선급 파일을 구성할 것(§1 원칙과 동일).

---

## 7. 6개 선급 최상위 Rules 문서 체계 (builder 파일명·구조 힌트)

| 선급 | 최상위 Rules 명칭(통상) | 오프쇼어 별도 규칙(예) |
|---|---|---|
| ABS | Rules for Building and Classing Marine Vessels | Rules for Building and Classing Mobile Offshore Units(MOU) 등 |
| DNV | DNV Rules for Classification – Ships (Pt.3 Hull, Pt.4 System & Components 등) | DNV Offshore Standards(DNV-OS-*)·Service Specifications |
| LR | Rules and Regulations for the Classification of Ships | Rules for the Classification of Offshore Units |
| KR | 강선 규칙(Rules for the Classification of Steel Ships) | 해양구조물지침/Rules for Classification of Offshore Structures |
| BV | Rules for the Classification of Steel Ships (NR467) | Rules for Offshore Units(NR445 등) |
| ClassNK | Rules and Guidance for the Survey and Construction of Steel Ships (Part A~N) | Guidance for Offshore Structures 등 |

> 정확한 최신 문서번호·개정판은 선급별 파일 작성 시점에 해당 선급 공식 사이트로 재확인(engineer-rules 캐시에 없으면 WebSearch).

---

## 8. Builder 작업 가이드

1. 선급별 파일명 컨벤션(제안): `secretary/agents/jung-man-ho/classification-rules/<society>.md` (예: `abs.md`, `dnv.md`, `lr.md`, `kr.md`, `bv.md`, `classnk.md`)
2. 각 파일은 이 문서(00-common-baseline.md)의 §5 표를 그대로 인용(카테고리 7개 순서 고정)하고, 각 셀 아래에 "해당 선급 고유 조항번호/노테이션/차이점"만 추가.
3. 수치·조항번호를 쓸 때는 이 문서와 동일하게 **문서번호·판(edition)·발효일**을 명시하고, 확인 안 된 값은 "확인 필요"로 표시.
4. CSR 적용 대상(BC≥90m/OT≥150m) 선종은 6개 선급 파일 모두 동일 근거(§4)를 인용 — 선급별로 다르게 쓰면 안 됨(진짜 공통 텍스트이므로).
5. "오프쇼어" 카테고리는 §5 비고대로 IACS 공백지대이므로, 선급별 파일에서 자체 오프쇼어 규칙(§7 표) 비중을 높게 다룰 것.

---

## 출처(1차 검증, 2026-07-20 WebSearch)

- [IACS – Unified Requirements: Minimum Safety Standards for Ships](https://iacs.org.uk/resolutions/unified-requirements)
- [IACS – UR S / UR L / UR E / UR W 아카이브](https://iacs.org.uk/resolutions/unified-requirements/ur-s)
- [IACS – Common Structural Rules for Bulk Carriers and Oil Tankers](https://iacs.org.uk/resolutions/common-structural-rules/csr-for-bulk-carriers-and-oil-tankers)
- [ABS Regulatory News – IACS UR E26 and E27](https://ww2.eagle.org/content/dam/eagle/regulatory-news/2023/ABS%20Regulatory%20News%20-%20IACS%20UR%20E26%20and%20E27.pdf)
- [IACS UR Z23 Rev.7 – Hull Survey for New Construction](https://www.roxtec.com/globalassets/03.-files/tecnical-specification/new-iacs-requirements/iacs-ur_z23_rev_7.pdf)
- [IACS UR Z10.2 Rev.37](https://www.classnk.or.jp/hp/pdf/info_service/iacs_ur_and_ui/ur_z10.2_rev.37_feb_2023ul.pdf)
- [IMO Resolution A.1023(26) – MODU Code 2009](https://wwwcdn.imo.org/localresources/en/KnowledgeCentre/IndexofIMOResolutions/AssemblyDocuments/A.1023(26).pdf)
- [IMO Resolution A.1156(32) – HSSC Survey Guidelines 2021](https://wwwcdn.imo.org/localresources/en/OurWork/IIIS/Documents/A%2032-RES.1156%20-%20SURVEY%20GUIDELINES%20UNDER%20THE%20HARMONIZED%20SYSTEMOF%20SURVEY%20AND%20CERTIFICATION%20(HSSC),%202021%20(Secretariat).pdf)
- [IMO Resolution A.1140(31) – HSSC 2019(구판, A.1156(32)로 대체됨)](https://wwwcdn.imo.org/localresources/en/OurWork/IIIS/Documents/A%2031-RES.1140.pdf)
- [SAFETY4SEA – New IACS Common Structural Rules(적용범위 90m/150m)](https://safety4sea.com/new-iacs-common-structural-rules-for-bulk-carriers-and-oil-tankers/)
- [ClassNK – Corrections to CSR, Corrigenda 1 to CSR-01-Jan 2024](https://www.tasneefmaritime.ae/wp-content/uploads/2026/01/Corrections-to-CSR-Corrigenda-1-to-CSR-01-Jan-2024-version-1.pdf)
- [IACS UR M42 Rev.6 – Steering Gear](https://www.classnk.or.jp/hp/pdf/info_service/iacs_ur_and_ui/ur_m42_rev.6_mar_2022ul.pdf)
- [Requirements Concerning Machinery Installations(M시리즈)](https://maritimeexpert.wordpress.com/wp-content/uploads/2016/08/machinary.pdf)
- [ClassNK – IACS Unified Requirement and Unified Interpretation](https://www.classnk.com/hp/en/info_service/iacs_ur_and_ui/index.aspx)
