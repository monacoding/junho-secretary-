<!-- ABS(American Bureau of Shipping) 선급규칙 7개 카테고리 Part→Chapter→Section 상세 매핑 문서 -->

# ABS(American Bureau of Shipping) 규칙 체계 — 7개 카테고리 상세 매핑

- 문서번호: ARG-ENG-CR-ABS (구 ARG-ENG-CR-01에서 명칭 통일 — README.md §4-2 권고 반영)
- 작성: 정만호(jung-man-ho)
- 기준일: 2026-07-20 (engineer-rules 지식 + WebSearch/WebFetch 4계통 병렬 심층조사로 1차 검증. ABS Rules는 통상 매년 1월/7월 개정판을 내므로, 실사용 시 반드시 [ABS Rule Manager](https://ww2.eagle.org/en/rules-and-resources/rules-and-guides-v2.html)에서 계약일 기준 최신판·Notice를 재확인할 것)
- 전제: 공통 프레임(레터 시리즈·CSR·IMO 협약)은 [[jung-man-ho/classification-rules/00-common-baseline]] 및 `secretary/docs/class-rules/README.md`(6개 선급 인덱스·교차검증) 참조. 이 문서는 그 위에 ABS 고유 Part/Chapter/Section·수치·설계식만 덧붙인다.
- **표기 규칙**: 조항번호는 ABS 관행대로 `Part-Chapter-Section`(예: 3-2-1 = Part 3 Ch.2 Sec.1) 형식을 쓴다. 세부 수치·공식은 대부분 2018~2026년 사이 아카이브·개정 공지의 교차확인으로 확보했고, 최신판 원문 전체(유료 Rule Manager)까지 대조하지 못한 항목은 예외 없이 "확인 필요"로 표시했다 — 이 문서의 어떤 수치도 확인 필요 표시가 없다고 해서 원문 재확인 없이 설계에 바로 쓸 수 있다는 뜻은 아니다(말미 §9 참조).

---

## 0. ABS 최상위 Rules 문서 체계 (2026년 1월판 Notices 기준)

| Part | 제목 | 최신판 |
|---|---|---|
| Part 1A | Rules for Conditions of Classification | 2026.1 |
| Part 1D | Alternative Arrangements, Novel Concepts and New Technologies | 2026.1 |
| Part 2 | Rules for Materials and Welding | 2026.1 |
| **Part 3** | **Hull Construction and Equipment** | **2026.1** |
| Part 4 | Vessel Systems and Machinery | 2026.1 |
| **Part 5A** | Specific Vessel Types — General Hull Requirements **(= IACS CSR Part 1)** | **2025.1** |
| **Part 5B** | Specific Vessel Types — Ship Types **(= IACS CSR Part 2)** | **2025.1** |
| Part 5C | Specific Vessel Types(Ch.1~24, 비CSR 선종 + 가스/저인화점연료 등) | 2026.1 |
| Part 5D | Offshore Support Vessels for Specialized Services(Ch.1~17) | 2026.1 |
| Part 6 | Specialized Items and Systems(Ch.1~6) | 2026.1 |
| Part 7 | Rules for Survey After Construction | 2026.1 |

별도 체계: **Rules for Building and Classing Offshore Units(Offshore Rules, 2025년판)** — MODU·부유식 생산설비(FPSO/FSRU)·고정식 해양구조물 전용, MVR과는 독립 문서(§7 참조).

> **중요 정정(이번 조사로 확인)**: 과거 "CSR은 Part 5C.1"이라는 표기는 2024년 1월판까지의 관행이다. 현재는 **CSR이 Part 5A(IACS CSR Part 1 그대로)·Part 5B(IACS CSR Part 2 그대로)로 명시적으로 재편**됐다 — MVR Part 5A/Part 5B가 곧 IACS CSR 원문이라는 뜻이며, "5C.1을 봐야 하나 5A/5B를 봐야 하나"로 혼동하지 않도록 할 것. Part 5C는 CSR 비적용 선종(컨테이너선 등)과 가스연료선 전담 Part로 남는다.
> MVR과 Offshore Rules는 각각 Part 1(분류조건)·Part 2(재료용접, MVR 한정)·Part 7(검사)의 번호 체계를 공유하는 형제 문서 — builder가 "Part 3"을 인용할 때 MVR인지 Offshore Rules인지 반드시 명시할 것.

---

## 1. 선체구조 (Hull Structure)

### 1-1. Part 3 Ch.1~7 목차 개관

| Chapter | 명칭 | Section 구성 |
|---|---|---|
| Ch.1 | General | Sec.1 Definitions / Sec.2 General Requirements |
| **Ch.2** | **Hull Structures and Arrangements** | Sec.1 Longitudinal Strength / Sec.2 Shell Plating / Sec.3 Decks / Sec.4 Bottom Structures / Sec.5 Frames / Sec.6 Web Frames·Side Stringers / Sec.7 Beams / Sec.8 Pillars·Deck Girders·Transverses / Sec.9 Watertight Bulkheads and Doors / Sec.10 Deep Tanks / Sec.11 Superstructures·Deckhouses·Helicopter Decks / Sec.12 Machinery Space and Tunnel / Sec.13 Stems·Stern Frames·Rudder Horns·Propeller Nozzles / Sec.14 Rudders and Steering Equipment / **Sec.15 Protection of Deck Openings(해치커버)** / Sec.16 Protection of Shell Openings / Sec.17 Bulwarks·Rails·Freeing Ports·Portlights·Ventilators / Sec.18 Ceiling·Sparring·Protection of Steel / Sec.19 Weld Design + **App.4 Buckling Strength of Longitudinal Strength Members** |
| Ch.3 | Subdivision and Stability | Sec.1 General Requirements + App.1(탱커 액체이송 손상복원성)~App.3(선내 복원성계산 컴퓨터) |
| Ch.4 | Fire Safety Measures | Sec.1 Structural Fire Protection + App.1 FRP Gratings |
| Ch.5 | Equipment | **Sec.1 Anchoring, Mooring and Towing Equipment** / Sec.2 Mooring of Vessels at Single Point Moorings |
| Ch.6 | Navigation | Sec.1 Visibility |
| Ch.7 | Testing, Trials and Surveys During Construction – Hull | Sec.1 Tank/Bulkhead/Rudder Tightness Testing / Sec.2 Trials / Sec.3 Surveys |

Part 3에는 독립된 "피로(Fatigue)" 챕터가 없다 — 3-2-1/5.5에서 H40 강 사용 시 완화조건(Q계수 0.68→0.66)으로 별도의 *ABS Guide for Spectral-Based Fatigue Analysis for Vessels* 적용을 요구할 뿐이고, 실질 피로평가는 Part 5C 각 선종 챕터 Appendix와 Part 5A/5B(CSR)에서 수행된다 — §1-6 참조.

### 1-2. 종강도 — 3-2-1 Longitudinal Strength

- **적용범위**: 무제한항해 상선 전체(CSR 적용 대상은 Part 5A/5B로 대체 — §8 참조). L/B<5, B/D>2.5, L>500m, Cb<0.6 등 이형선은 특별검토 대상.
- **핵심요구**: still-water 굽힘모멘트(Ms)와 파랑유기 굽힘모멘트(Mw)의 대수합(Mt = Ms+Mw)에 대해 요구 단면계수(SM) 이상을 확보해야 한다.
- **기준값·설계식** (원문 인용):
  - `SM = Mt / fp` (cm²·m), **fp = 17.5 kN/cm²**(연강 기준 공칭 허용굽힘응력)
  - Sagging: `Mws = -k1·C1·L²·B(Cb+0.7)×10⁻³`, k1=110
  - Hogging: `Mwh = +k2·C1·L²·B·Cb×10⁻³`, k2=190
  - `C1 = 10.75-((300-L)/100)^1.5` (90≤L≤300m); L=300~350m 구간은 C1=10.75; 350m 이상 별도식은 **확인 필요**
  - 간이식(예비검토용): `SM = C1·C2·L²·B(Cb+0.7)`, C2=0.01
  - 단면 관성모멘트: `I = L·SM/33.3`
  - 고장력강 저감계수: `SMhts = Q·SM`, Q=0.78(H32)/0.72(H36)/0.68(H40, 3-2-1/5.5 조건부 0.66)
- **IACS UR·협약 연계**: 개념상 **UR S11**(종강도 최소기준)과 정합하나 ABS 고유식(SafeHull)과 S11 수치의 1:1 대응 여부는 확인 필요. 대형 컨테이너선은 **UR S11A**(2016.7.1 발효, MOL Comfort 사고 후속 — 순단면 사용·전구간 좌굴평가·궁극강도 체크 신설)가 Part 5C 컨테이너선 챕터에 반영.
- **검사 리스크**: 승인된 loading manual/loading instrument와 실측 경하상태(lightship) 불일치, 화물창 교대적재(alternate loading) 시 국부 초과응력이 신조·정기검사 공통 지적 다발 포인트.

### 1-3. 좌굴 — 3-2-1/19 + Appendix 3-2-A4

- **적용범위**: 종강도 부재 중 압축·전단응력을 받는 판넬·지지부재 전체.
- **핵심요구**: Hogging 전 조건에서 `Mt ≥ 0.9·Mws`를 최소치로 상부플랜지 좌굴안정성 평가, App.3-2-A4 절차대로 제출.
- **기준값·설계식**: 3-2-A4/3.1(판 탄성좌굴응력) / 3-2-A4/3.3(종통재 컬럼·비틀림모드 좌굴응력) / 3-2-A4/5(임계좌굴응력) — Table 5 계수 세부수치는 **확인 필요**.
- **IACS UR·협약 연계**: IACS가 2024.7.1자로 **UR S35**(선체구조요소 좌굴강도평가 통합기준)를 신설, UR S21 Rev.6와 발효일 동기화. ABS App.3-2-A4가 S35와 완전정합인지는 **확인 필요**.
- **검사 리스크**: 순두께(net scantling) 기준 재평가 누락, 부식여유(corrosion margin) 차감 후 재계산 누락.

### 1-4. 국부강도 — 3-2-2(외판) 등 부재별 Section

- **적용범위**: 외판·갑판·저부구조·프레임·보 등 국부 부재 전체.
- **핵심요구**: 부재별 두께·단면계수 최소요건. 외판 두께식(예): L≤305m `t=(s/645)√[(L-15.2)(d/Ds)]+2.5mm`, 305<L≤427m `t=(s/828)√[(L+175)(d/Ds)]+2.5mm`. Frame/Beam/Bulkhead 등은 `SM=7.8·c·h·s·l² (cm³)` 계열 공식이 계수만 바뀌어 반복.
- **기준값·설계식**: 위 식들, s=부재간격, l=지지경간, d=흘수, Ds=형심. 2026년 개정으로 3-2-3/5.15, 3-2-4/7.3·12.7.1·13.3.1·13.7·15.5, 3-2-6/3.1.1·5.1, 3-2-9/5.7.1에 **고장력강 Q계수가 신규 반영**(2026.1.1 발효, 신조계약일 기준) — 최근 검사에서 자주 걸리는 개정 포인트.
- **IACS UR·협약 연계**: UR S 시리즈 국부강도 관련 조항(정확한 개별 번호는 확인 필요).
- **검사 리스크**: 개정 전 도면으로 승인받은 프로젝트가 2026.1.1 이후 신조계약으로 전환되며 Q계수 재적용을 누락하는 사례 — 계약일 확인이 1차 체크포인트.

### 1-5. 해치커버 / 앵커링·계류의장

- **해치커버(3-2-15)**: 적용범위 — 전 상선 화물창 해치커버. 기준값·설계식 — 3-2-15/9.5 `Z=(104/Ys)·s·l²·p (cm³)`(스티프너 순단면계수), 하중기준은 3-2-15/3.3. IACS **UR S21 Rev.6**(2024.7.1 발효, 舊 S21+S21A 통합 — 비CSR선박 해치커버 강도평가)과의 완전정합 여부는 확인 필요.
- **앵커링·계류(3-5-1)**: 적용범위 — 전 상선(무제한항해). 핵심요구 — 의장수(Equipment Number, EN)에 따라 앵커 개수·중량·체인 구경/길이·계류삭 강도를 표에서 결정. 설계식 — `EN = k·Δ^(2/3) + m·B·h + n·A`(k=1.0, m=2, n=0.1). 기준 유속 2.5m/s·풍속 25m/s(49kn)·scope 6, L>135m 선박은 대안기준(유속1.54m/s·풍속11m/s·유의파고2m) 적용 가능. IACS **Rec.10**(비강제 권고)이 준거.
- **검사 리스크**: 해치커버는 웨더타이트니스 시험(호스테스트/초음파누수시험) 성적서 누락, 앵커링은 앵커 개별중량 ±7% 공차 확인·체인 배분·DWA(Deep Water Anchoring) 노테이션 적용 누락이 대표 지적사항.

### 1-6. Part 5 — 선종별 배정 (2024년판 → 2026년판 재편)

2026년 1월판 기준 Part 5C는 **Ch.1(신설) General Hull Requirements for SafeHull Vessels**을 새로 삽입하고, Ch.2 Oil Carriers / Ch.3&4 Bulk Carriers / Ch.5&6 Container Carriers / Ch.7 Passenger / Ch.8 Liquefied Gas Carriers / Ch.9 Chemical Carriers / Ch.10 Vehicle Carriers / Ch.11 기타 액체산적화물 / Ch.12 멤브레인탱크 LNG / **Ch.13 가스·저인화점연료 사용선박(IGF Code 대응)** / Ch.14 소방선 / Ch.15 유회수선 / Ch.16 예선호위선 / Ch.17 90m 미만 예인선 / Ch.18 어선 / Ch.19 상하윙탱크 없는 산적화물선 / Ch.20 일반화물선 / Ch.21 중량물운반선 / Ch.22 앵커핸들링선 / **Ch.23(신설) SPS/IP 노테이션**(Part 5D에서 이관) / **Ch.24(신설) LNG 재기화선**(기존 Guide를 Rule 본문으로 편입)으로 구성된다. 舊(2024년판) Ch.1~6 대비 신설 Ch.1로 인한 정확한 1:1 챕터 시프트 매핑은 **확인 필요**(원문 목차 대조 필요).

- 대표 선종 배정: **탱커**(CSR 적용 시 Part 5A+5B, 비CSR구조는 Part 5C Ch.2) / **벌크선**(CSR 적용 시 Part 5A+5B, 비CSR은 Part 5C Ch.3&4) / **컨테이너선**(CSR 비적용 선종이므로 전량 Part 5C Ch.5&6, SafeHull 방식) / **가스운반선**(Part 5C Ch.8 또는 멤브레인 LNG는 Ch.12).
- 피로평가는 각 챕터 Appendix(예: 舊 Ch.1 App.1 Fatigue Strength Assessment of Tankers, 舊 Ch.3 App.1 Fatigue Strength of Bulk Carriers, 舊 Ch.5 App.1 Fatigue Strength of Container Carriers)에서 수행 — §1-1의 "Part 3에는 피로 챕터 없음" 서술과 짝을 이룬다.
- **검사 리스크**: 선종 전환(예: 탱커→벌크선 개조) 프로젝트에서 적용 Chapter 오판정, CSR 적용 문턱(§8)에 걸쳐있는 경계 선형(Lmax 89~91m 등)에서 Part 5A/5B vs Part 5C 적용 판단 착오.

---

## 2. 기관 (Machinery)

### 2-1. Part 4 전체 목차

| Chapter | 명칭 | Section 구성 |
|---|---|---|
| Ch.1 | General | — |
| Ch.2 | Prime Movers | Sec.1 Diesel Engines / Sec.2 Turbochargers / Sec.3 Gas Turbines / Sec.4 Steam Turbines |
| Ch.3 | Propulsion and Maneuvering Machinery | Sec.1 Gears / Sec.2 Propulsion Shafting / Sec.3 Propellers / **Sec.4 Steering Gears** / Sec.5 Thrusters / Sec.6 Waterjets / Sec.7 Propulsion Redundancy / Sec.8 Podded Propulsion Units / Sec.9 Contra-Rotating Propellers |
| Ch.4 | Boilers, Pressure Vessels and Fired Equipment | Sec.1 + Appendix 1(Rules for Design) |
| Ch.5 | Deck and Other Machinery | Sec.1 Anchor Windlass |
| Ch.6 | Piping Systems | Sec.1 General / Sec.2 Metallic Piping / Sec.3 Plastic Piping / Sec.4 Ship Piping Systems and Tanks / Sec.5 IC Engine Piping / Sec.6 Steam Plant Piping / Sec.7 Other Piping Systems |
| Ch.7 | Fire Safety Systems | — (§5 참조) |
| Ch.8 | Electrical Systems | Sec.1 General / Sec.2 System Design / Sec.3 Electrical Equipment / Sec.4 Shipboard Installation and Tests / Sec.5 Special Systems |
| Ch.9 | Automation(Remote Propulsion Control and Automation) | Sec.1 General / Sec.2 Essential Features / Sec.3 Computer-based Systems / Sec.4 Integrated Automation System / **Sec.5 ACC Notation** / **Sec.6 ACCU Notation** / Sec.7 Compact Propulsion Machinery Spaces / Sec.8 Special Systems / Sec.9 Equipment / Sec.10 Installation·Tests·Trials / Sec.11 500GT 미만·20m 이상 선박 |

챕터 구조 자체는 2018년판부터 2026년판 개정공지까지 동일 번호로 확인됐으나(2026.1 Notice의 개정표가 3-2-x, 4-x-x 번호를 그대로 참조), 세부 Section 내 조항 신설·삭제는 매판 발생하므로 **정확한 최신 조항번호는 재확인 필요**.

### 2-2. Ch.2 Sec.1 — 주기관(Diesel Engines)

- **적용범위**: 추진·발전용 내연기관 전체(형식 무관), 신조 기준.
- **핵심요구**: 형식승인시험(Type Test)으로 신뢰성·위험진동 여부 확인, 조속기·과속보호장치(위험 과속 방지 인증장치) 필수, 크랭크샤프트 재료물성 문서화·응력집중계수(SCF) FEA 평가·표면처리(고주파경화/질화/쇼트피닝) 명세·피로강도 시험/계산 검증.
- **기준값·설계식**: 2018.7 신설 Appendix 4-2-1A8/A9/A10 — 피로시험 평가, 표면처리부품, 오일보어 출구 응력계산이 **IACS UR M53**과 정렬. 구체 굽힘·비틀림 응력 한계값은 확인 필요.
- **IACS UR·협약 연계**: **UR M53**(크랭크샤프트 피로강도).
- **검사 리스크**: 형식승인시험 서류-실제 엔진 시리얼 불일치, 크랭크샤프트 재료증명서(UT/재질시험) 누락, 과속시험 기록 미비.

### 2-3. Ch.3 Sec.4 — 조타장치 (IACS UR M42 대응)

- **적용범위**: 총톤수 100GT 이상 전 상선(주조타장치·보조조타장치 동시 탑재 의무).
- **핵심요구**: 주조타장치는 최대속력·만재흘수 상태에서 타각 35°→30°(반대현) **28초 이내** 전타. 보조조타장치는 만재·7노트 이상 상태에서 15°→15° **60초 이내**. 주/보조 중 하나 고장이 다른 하나를 불능화시키지 않는 이중화 배치.
- **기준값·설계식**: 35°/30°/28초, 15°/15°/60초(SOLAS Ch.II-1 Reg.29·30 원출처, ABS 4-3-4에 반영). UR M42 Rev.6(2022.3)에서 유압잠금(hydraulic locking) 관련 요건이 UR E25에서 M42로 이관·수동정지 절차 개정.
- **IACS UR·협약 연계**: **UR M42 Rev.6**(2022), SOLAS II-1/29·30, UR E25 Rev.2 상호참조.
- **검사 리스크**: 해상시운전 조타시험 시간 미달, 유압잠금장치 수동정지 절차서-실배관 계통 불일치.

### 2-4. Ch.4 — 보일러·압력용기

- **적용범위**: 보일러·압력용기·연소장비 전체, 설계기준은 Appendix 1(Rules for Design)에 상세 규정.
- **핵심요구**: 안전밸브 설정압력 이하 유지, 수압시험(Hydrostatic Test) 필수.
- **기준값·설계식**: 업계 통상기준상 시험압력 = 1.5×설계압력(MAWP). ABS Part 4 Ch.4에서 이 배수가 고정인지 재질·온도별 가변식인지는 **확인 필요**(Ch.6 배관에서는 3.5bar 초과 시 PH=1.5P가 명문화돼 있어 동일 원칙 적용 가능성 높음 — 확인 필요).
- **IACS UR·협약 연계**: 확인 필요(UR P 계열과 별도 트랙일 가능성).
- **검사 리스크**: 안전밸브 설정압력-수압시험압력 상충(시험 중 밸브작동 방지 test gag 적용여부), 재료증명서·WPS·NDE 기록 누락.

### 2-5. Ch.6 — 배관계통 (IACS UR P 대응)

- **적용범위**: 선박 전 배관계통(화물·프로세스 배관 제외), Class I/II/III 배관 분류.
- **핵심요구**: UR P1(전 배관 총칙)/P2(설계·건조·시험, P2.11·P2.12 세부개정)/P3(공기관 폐쇄장치)/플라스틱 배관/밸러스트수 계통.
- **기준값·설계식**: Class I·II 배관 및 증기관·급수관·압축공기관·연료유관(설계압력 3.5bar 초과)은 수압시험압력 **PH=1.5P**(P=설계압력). 300℃ 초과 강관은 별도식(최대 2P, 승인 시 1.5P로 감경 가능). **가요호스는 설계압력의 4배 파열시험**(누설·파손 없이) 필수.
- **IACS UR·협약 연계**: **UR P1, P2(P2.11/P2.12), P3**, UR M74(리턴라인 수봉 관련).
- **검사 리스크**: 3.5bar 경계값 근처 배관 시험압력 적용 오류, 가요호스 4배 파열시험 성적서 유효기간, 300℃ 초과 강관 시험압력 감경 승인서류 누락.

### 2-6. Ch.9 Sec.5·6 — ACC/ACCU (무인기관실 자동화)

- **적용범위**: 자항선 전체, 무인기관실 운용을 원하는 신조·개조선.
- **핵심요구**: **ACC** — 기관실 국지 유인배치 대신 상시 유인 집중제어실에서 추진·보기 감시·제어. **ACCU/ABCU** — 다양한 자동화수준+원격감시·제어로 추진기관실을 주기적 무인화하고, 추진제어를 항해선교 주도로 수행(항해선교·중앙제어실 양쪽에서 감시·제어 가능). SOLAS II-2 Part C Reg.7에 따른 고정식 화재탐지·경보장치 설치 필수.
- **기준값·설계식**: 정전 시 자동 전원복구 **30초 이내**(ACCU). 그 외 세부 시험조건(4-9-5/4-9-6)은 확인 필요.
- **IACS UR·협약 연계**: SOLAS II-2/7(화재탐지), IMO Res.A.481 계열(확인 필요), ABS Maltese Cross 부호(자동/원격제어 조립·시험·설치 완료 표시).
- **검사 리스크**: 무인기관실 시운전 시 화재탐지기 응답시간 미검증 구역, 항해선교-기관제어실 간 제어권 이양(control transfer) 로직 오작동, 정전 자동복구 30초 초과.

### 2-7. 친환경연료 — Part 5C Ch.13(IGF 편입) + ABS Guide(Ammonia/Methanol)

- **적용범위(Ch.13)**: 500GT 이상 신조·개조선, 2017.1.1 이후 건조계약(미체결 시 2017.7.1 이후 용골거치 또는 2021.1.1 이후 인도).
- **핵심요구**: Part A-1(천연가스/LNG)는 처방적 요건 준수 시 위험평가 항목 제한(연료함유시스템 6.4.1.1, 벙커스테이션 8.3.1.1, 드립트레이 용량 5.10.5). **LNG 외 저인화점연료(암모니아·메탄올 등)는 HAZID→HAZOP→가스확산연구 3단계 포괄적 위험평가 필수**, 동등성 근거는 SOLAS II-1/55 + MSC.1/Circ.1212·1455.
- **기준값·설계식**: Section 매핑 — 5(설계·배치)/6(연료격납)/7(재료·배관)/8(벙커링)/9(연료공급)/10(동력발생)/15(제어·모니터링). **암모니아**(ABS Guide for Ammonia-Fueled Vessels, 2021.9판 기준 — 2024년 개정판 존재, 최신 수치 확인 필요): 충전율 ≤98%, 벤트마스트-공기흡입구 거리=min(B,25m), 벙커링매니폴드-비위험구역 ≥10m, 연료준비실 배출용량 ≥설계용량 125%, 배기·크랭크케이스 NH3 ≤10ppm, 마스터연료밸브 6개소 수동폐쇄(1차/2차 피난로·기관실 외부·연료준비실 외부·기관제어실·항해선교). **메탄올/에탄올**(ABS Guide for Methanol-Fueled Vessels): 이중벽 배관·탱크로 누출격납, 덕트·이중배관 환기 **시간당 30회 이상**(30ACH).
- **IACS UR·협약 연계**: IGF Code(SOLAS II-1/55 기반), UR E7(위험평가 방법론), MSC.1/Circ.1212·1455(대체설계).
- **검사 리스크**: 대체연료 동등성 입증서류(기국 사전협의·위험평가 ToR) 미비, HAZID 단계 누락 시나리오의 상세설계 단계 재평가 유발, 암모니아 크랭크케이스 배기 NH3 10ppm 초과, 메탄올 이중배관 환기팬 30ACH 실측 미달.
- **ABS 노테이션**: 기본 LFFS(Low Flashpoint Fueled Ship) + 연료별 접미사 — LFFS(DFD-Methanol), LFFS(DFD-Ammonia), DFD-LPG(IGC Code 가스운반선), LNG Bunkering, VRS(증기복귀시스템), RELIQ(재액화계통).

### 2-8. EEDI/EEXI/CII

- **적용범위**: EEDI=400GT 이상 신조선(2013년 이후 계약), EEXI=기존선 전체(2023.1.1부터 EEXI 기술파일 비치 의무), CII=5,000GT 이상 상선 운항 탄소집약도(연간 A~E 등급).
- **핵심요구**: EEXI 기술파일(EEXI TF)에 계산근거·감속장치(Engine/Shaft Power Limitation, EPL/SHaPoLi) 포함해 IEE 증서 발급 전 선급 제출. EEDI 기술파일도 ABS Engineering 심사 후 IEE 증서 발급.
- **기준값·설계식**: EEDI/EEXI = gCO2/(ton·mile), MARPOL Annex Ⅵ 공식(ABS 고유 수정계수 유무 확인 필요). ABS MVR 내 정확한 Part/Chapter 번호는 확인 필요 — ABS는 Regulatory News 형태로 안내하고, 실질 요건은 MARPOL Annex Ⅵ Reg.19~28을 그대로 인용하는 구조로 추정.
- **IACS UR·협약 연계**: MARPOL Annex Ⅵ Ch.4(Reg.19-28), **IACS PR No.38**(EEDI 검증 절차, Rev.5 2024), 2021 Guidelines on Shaft/Engine Power Limitation System.
- **검사 리스크**: EEXI 기술파일 속도 파라미터(모델시험/해상시운전/보정) 근거 부족, EPL/SHaPoLi 실제 설정치-서류 불일치, CII 등급 D/E 3년 연속 시 SEEMP 시정계획 미제출.

---

## 3. 전기자동화 (Electrical & Automation)

### 3-1. Ch.8 Electrical Systems / Ch.9 Automation — 발전용량

- **적용범위**: Ch.8은 전기설비 전반, Ch.9은 자동화 전반(구조는 §2-1 표 참조).
- **핵심요구**: 발전용량 산정은 정상운항·항만·비상 부하 케이스별 부하해석(load analysis) 필요, 발전기 2대 이상 배치 시 1대 고장(N+1) 시나리오 대응.
- **기준값·설계식**: 4-8-2(System Design)의 정확한 발전기 용량 여유율·부하해석 정량기준은 **확인 필요**.
- **IACS UR·협약 연계**: UR E 시리즈(E1~E25 등 다수) 전기설비 대상, Ch.9 자동화는 UR E22(컴퓨터기반시스템)와 연계 가능성(확인 필요).
- **검사 리스크**: 부하해석서-실측 발전부하 불일치, 배전반 단락용량 계산서 미제출.

### 3-2. 사이버복원력 — IACS UR E26/E27 Rev.1 + ABS 노테이션

**IACS UR E26**(선박 전체 사이버복원력): 적용범위는 **2024.7.1 이후 건조계약 체결 신조 상선**(구체 선종·톤수 배제기준은 확인 필요, Rev.1에서 선종·규모별 강제/비강제 구분 도입). 핵심요구는 NIST CSF 기반 5개 기능영역 — **Identify(자산·시스템 가시성) / Protect(사고 규모·빈도 최소화) / Detect(탐지) / Respond(대응) / Recover(복구)** — 를 설계·건조·시운전·운영 4단계에 걸쳐 적용, OT·IT 장비의 선내망 안전한 통합이 목표. IMO Res.MSC.428(98)(ISM Code 편입, 2021 시행)과 별도 트랙.

**IACS UR E27**(개별 CBS·장비 공급업체 대상): 개별 컴퓨터기반시스템의 설계·개발단계 보안요건, 사용자-CBS 인터페이스 요건, 신규장치 개발 시 보안내재화(security-by-design).

**ABS 고유 노테이션 (병행 운영되는 2개 트랙 — 절대 혼동 금지)**

| 노테이션 | 정의 | 근거 트랙 |
|---|---|---|
| **CR** | IACS UR E26/E27 준수 노테이션. ABS MVR **Section 4-9-13**(추정 조항번호, 확인 필요) 준수 시 부여. 2024.7.1 이후 계약선에 **강제**. | UR E26/E27 직접 매핑 |
| **CR-Ex** | **기존선(개조)** 대상, UR E26 요건 기반 사이버복원력 평가·개선을 구조적으로 지원. 2025년 최초 발급. | UR E26 준용, 신조 CR과 별도 트랙 |
| **CS1/CS2/CS3** | ISM Code 준수 선박 대상 **선택적** 노테이션. UR E26/E27과 무관한 ABS 자체 리스크기반 프레임워크(위험평가→리스크관리계획→통제선정), *ABS CyberSafety Volume 2*(2025.6) 기준. | ABS 독자 Guide, UR과 별개 |
| **CS-Ready** | 사이버가능시스템(cyber-enabled systems) 탑재 신조선이 *ABS Guide for Cybersecurity Implementation*에 따라 건조·문서화되어 인도 후 CS-1 취득을 신속화. | ABS 독자 Guide |

- **핵심 구분(§0 표기규칙과 같은 원칙)**: **CR/CR-Ex=IACS 강제요건 준수 트랙**, **CS1/CS2/CS3/CS-Ready=ABS 자체 선택적 프레임워크**로 서로 대체 불가 — CS 시리즈 취득이 CR 요건 충족을 의미하지 않는다.
- **IACS UR·협약 연계**: UR E26 Rev.1(2023.11 공표)·UR E27 Rev.1(2023.9 공표), 2024.7.1 발효.
- **검사 리스크**: CR 노테이션 요건(4-9-13 추정)과 CS1~3 요건 혼동으로 이중대응 누락, CR-Ex 개조선의 기존 CBS 인벤토리 미비로 평가 지연, 서드파티 장비 공급업체의 UR E27 적합성 증명서 누락.

---

## 4. 재료용접 (Materials & Welding)

### 4-1. Part 2 구조 개관

2026년판 원문 동적 페이지는 접근제한으로 직접 확인은 못 했으나, 2014년판 아카이브 기준 구조는 **Ch.1 Materials for Hull Construction**(강재·알루미늄합금), **Ch.2 Equipment**(앵커·체인), **Ch.3 Materials for Machinery/Boilers/Pressure Vessels**, **Ch.4 Welding and Fabrication**(용접재료·WPS/PQR), 별도 FRP 섹션(알루미늄·FRP 별책 확인)이다. 정확한 2026년판 챕터 번호·세분은 **확인 필요**.

### 4-2. 선체구조용 강재 등급 (IACS UR W11 대응)

- **적용범위**: 강판·와이드플랫 전등급 두께 100mm까지, 형강·바 전등급 50mm까지. 신조계약일 기준 적용 — **UR W11 Rev.10(2025.9)은 2027.1.1 이후 계약선부터 적용**.
- **핵심요구**: 정상강 4등급(A/B/D/E), 고장력강 3강도수준(315/355/390 N/mm²)×4등급(AH/DH/EH/FH×32/36/40) 체계. 탈산방식(A/B는 killed 무관, D/E는 killed+fine grain), 제조방법(AR/N/CR·NR/QT/TM/AcC)별 인수조건표(Table 4·5) 규정.
- **기준값·설계식** (원문 Table 1·2·6·7):
  - 화학성분: 정상강 A등급 C max 0.21%, Mn min 2.5×C, P/S max 0.035%; E등급 C max 0.18%, Mn min 0.70%. 공통 규정 `C+Mn/6 ≤ 0.40%`.
  - 고장력강(A32/D32/E32/F32 등): C max 0.18%, Mn 0.90~1.60%, Al 산가용 min 0.015%, Nb+V+Ti 조합 total max 0.12%.
  - 탄소당량식: `Ceq = C + Mn/6 + (Cr+Mo+V)/5 + (Ni+Cu)/15 (%)`. TM강 A32~F40 두께별 상한 0.36~0.42%.
  - 기계적성질: 정상강 항복 235 N/mm², 인장 400~520 N/mm², E등급 -40℃ 세로방향 흡수에너지 27J(t≤50mm)~41J(70<t≤100mm). 고장력 A32계열 항복 315 N/mm²/인장440~570, A40계열 항복390/인장510~660. 충격시험온도는 등급별 0/-20/-40/-60℃로 세분.
  - 냉간균열감수성식(옵션): `Pcm = C + Si/30 + Mn/20 + Cu/20 + Ni/60 + Cr/20 + Mo/15 + V/10 + 5B (%)`.
- **IACS UR·협약 연계**: **UR W11 Rev.10**(2025.9), 부속서 A(제조승인)·B(고입열용접 임의승인)·C(내식강 승인).
- **검사 리스크**: 두께 50mm 초과 시 화학성분 편차 허용 여부가 선급 재량이라 시험성적서-실제 랏 매칭 이슈가 잦음. Charpy 시편 평균값 미달 시 개별값 70% 이상이면 구제 가능(6.4항)한데 이 기준 오적용이 흔한 부적합 포인트.

### 4-3. 용접구조용 고장력강 (IACS UR W16, 해양구조물용 — W11과 구분)

- **적용범위**: 해양구조물용(상선 선체구조는 W11 별도) 항복강도 420~960 N/mm² 8개 레벨×A/D/E/F(890·960은 F 제외) 등급, 판/와이드플랫/형강/바/이음매없는관.
- **핵심요구**: N/NR, TM, QT 3가지 인도조건별 화학성분표(Table 1) 상이 — 예 C max: N/NR 0.20%, TM 0.16~0.14%, QT 0.18%. **UR W16 Rev.4(2025.9)는 질소결합원소 관리조항 신설, 2027.1.1 이후 신조계약부터 적용.**
- **기준값·설계식**: 탄소당량 Ceq(IIW식) 또는 H460 이상은 `CET = C+(Mn+Mo)/10+(Cr+Cu)/20+Ni/40 (%)` 선택 가능. Pcm식도 병기(TM/QT, C≤0.12%).
- **IACS UR·협약 연계**: **UR W16 Rev.4**(2025).
- **검사 리스크**: W11과 적용대상(상선 선체 vs 해양구조물)이 다른데 현장에서 혼동해 잘못된 UR로 자재증명서를 발급하는 사례가 신조검사에서 확인 포인트.

### 4-4. CSR 적용선 재료요건과의 관계

CSR 적용선(§8)은 재료요건이 Part 5A/5B(IACS CSR 원문) 자체에 통합 규정되며, Part 2·UR W11/W16과 정확히 어떻게 참조·수정되는지 상세 조항 대응은 **확인 필요** — 원칙적으로 CSR 본문이 Part 2보다 우선 적용된다(공통 원칙, README.md §2).

---

## 5. 방화구명 (Fire Protection & Life-Saving)

**ABS 자체 규정은 얇다** — 이 카테고리는 SOLAS Ⅱ-2 / FSS Code / FTP Code(MSC.307(88)) / LSA Code(SOLAS Ⅲ)가 1차 소스이고, ABS MVR은 이를 인용·구체화하는 역할이다(공통 baseline §5 원칙 그대로).

### 5-1. SOLAS Ⅱ-2 구조

- **적용범위**: 2002.7.1 이후 건조 선박 전체.
- **핵심요구**: Part A 총칙(Reg.1-3) / Part B 화재·폭발 예방(Reg.4-6) / Part C 화재진압(Reg.7-11, 탐지경보·연기제어·구획격리·소화·구조건전성) / Part D 탈출(Reg.12-13) / Part E 운항요건(Reg.14-16, 유지보수·훈련) / Part F 대체설계승인(Reg.17) / Part G 특별요건(Reg.18-23, 헬기·위험물·차량구역·여객선).
- **IACS UR·협약 연계**: FSS Code·FTP Code·LSA Code가 각 Part의 세부 기술기준을 제공하는 상위-하위 인용구조.
- **검사 리스크**: Part C(소화설비 정상작동)·Part E(유지보수 기록·훈련일지)에서 결함 다발.

### 5-2. 소화펌프·소화주관·소화전·호스 — SOLAS Ⅱ-2 Reg.4

- **적용범위**: 전 선박, 소화펌프 대수는 GT 1,000톤 기준 구분. 화물선 GT<1,000톤은 동력구동 소화펌프 최소 2대(1대는 독립전원), 자동기동은 그중 1대만 요구.
- **기준값**: 추가 소화펌프 용량 ≥25㎥/h(2개 물줄기 동시방수), 비상소화펌프 용량은 요구총용량의 ≥40%(단 25㎥/h 이상), 소화전 최소압력 **0.25 N/mm²**(비상펌프 2개 방수 시, GT<1,000톤 선박도 동일), 대체 급수원 최소 25㎥/h(여객선)/15㎥/h(화물선), 호스 길이 최소 10m~최대 25m(개방갑판·폭 30m 초과선은 기관구역 ≤15m/기타구역·개방갑판 ≤20m), 위험물 적재선은 호스·노즐 각 3개 추가.
- **IACS UR·협약 연계**: SOLAS Ⅱ-2 Reg.4 자체가 1차 소스, FSS Code Ch.12(고정식 비상소화펌프)와 연계 추정(확인 필요).
- **검사 리스크**: 소화전 압력미달·호스 길이 초과·비상펌프 독립성(격벽 관통 배관경로) 위반이 신조검사 단골 지적사항.

### 5-3. 휴대식 소화기 — SOLAS Ⅱ-2 Reg.6 / FSS Code Ch.4

- **적용범위**: 거주구역·서비스구역·조타실(제어장소) 전체, 위험물 적재구역 별도.
- **핵심요구**: 격벽갑판 하부 각 갑판마다 주구획(main vertical zone) 사이 거주/서비스/제어구역별 최소 2개 즉시사용 가능, 그중 1개는 구역 입구 근처 배치.
- **기준값**: 분말·CO2 최소용량 5kg, 포말 최소용량 9L, 전체중량 상한 23kg, 소화능력은 9L 액체소화기와 동등 이상, 위험물 노출갑판/로로구역은 6kg 이상 분말소화기 2개 추가.
- **IACS UR·협약 연계**: SOLAS Ⅱ-2 Reg.6 + FSS Code Ch.4.
- **검사 리스크**: 소화기 수량 미달, 재검정 만료(연1회 점검·5년 재충전 통상관행, 정확한 주기는 확인 필요)가 PSC·정기검사 최다 지적항목 중 하나.

### 5-4. FSS Code / FTP Code / LSA Code 개관

- **FSS Code**: Ch.1 총칙, Ch.2 국제육상연결(ISC), Ch.3 인명보호장비(방화복·공기호흡기), Ch.4 소화기, Ch.5 고정식 가스소화설비(CO2 등), Ch.6 고정식 포말소화설비, Ch.14 고정식 갑판포말설비(탱커 의무), Ch.15 불활성가스설비(IGS) — 확인됨. Ch.7~13, Ch.16~17은 **확인 필요**. **MSC.555(108)** 2024 통합개정판 존재(세부 확인 필요).
- **FTP Code(MSC.307(88), 2010 FTP Code)**: 구조방화등급(A-0/A-15/A-30/A-60, B-0/B-15) 시험방법을 Part 3에서 규정, SOLAS Ⅱ-2 각 Reg.가 지정하는 방화등급의 시험절차 근거법.
- **LSA Code(SOLAS Ⅲ)**: 구명정·구명뗏목·구명조끼·보온복·구명부환·EPIRB·SART·신호탄 규정. 세부 챕터구조·수량산식은 확인 필요.
- **검사 리스크**: 승인된 방화패널·관통부(penetration) 인증서 미비, LSA 장비 만료일 미갱신.

### 5-5. ABS MVR 내 위치

Part 4 Ch.7(Fire Safety Systems, 소화설비 계통 본체) / Part 5C 각 선종챕터의 방화 섹션(탱커 온보드시스템은 Part 5C Ch.1 계열 특정 Section에 규정된다는 스니펫이 있었으나 정확한 Section 번호는 자료 간 상충 — **확인 필요**, 원문 직접대조 권고) / Part 7(소화·구명설비 정기검사, Part-Chapter-Section 표기 예시 "7-1-1/3.55" 확인). **IACS UR F 시리즈**는 인덱스 존재만 확인됐고 접근제한(403)으로 개별조항 범위는 확인 필요 — 검색된 개별번호(F1=음극방식 1971, F2=알루미늄도료, F3=탱크청소구)는 명칭상 "방화"와 무관해 보여 패널 분류명과 개별조항 주제가 불일치할 가능성이 있다.

---

## 6. 검사인증 (Survey & Certification)

### 6-1. Part 1 — Conditions of Classification & RO 대행권

- **적용범위**: 입급·증서 발급 총칙. 과거 선종별 개별 Part 1 부책자들을 하나의 통합 Part 1으로 병합, 각 부책자는 Chapter로 편입(예: MODU는 별도 Chapter) — 정확한 Chapter 번호 목록은 확인 필요.
- **핵심요구**: 100개 이상 기국이 ABS에 법정증서 발급·검사를 위임(RO Code Part 1·2 강제, Part 3 권고 기준). Flag State가 위임 범위를 ABS 역량 내로 한정.
- **검사 리스크**: 위임범위(RO Code Part 3 권고사항) 밖의 검사를 ABS가 임의 수행하지 않도록, 프로젝트별 기국 위임장 확인 필요.

### 6-2. Part 7 — Survey After Construction & IACS UR Z 시리즈

- **적용범위**: 신조 인도 후 자항선 전체.
- **핵심요구(UR Z7, Hull Classification Surveys 일반)**: **Special Survey 5년 주기**(연장 최대 3개월), Annual/Intermediate survey 별도. **Substantial Corrosion = 허용마진의 75% 초과 부식**(1.2.8), Corrosion Prevention System = 통상 경질 방식도장(에폭시급), Coating Condition GOOD/FAIR/POOR 3단계(1.2.10). 두께계측·정밀검사 동시수행 원칙(1.4.1), Remote Inspection Technique(RIT)로 정밀검사 대체 가능(1.4.2, 두께계측은 별도 접근수단 필요할 수 있음).
- **핵심요구(UR Z10.1, 유조선 ESP)**: Special Survey 5년 간격 갱신, 4차 연차검사 시점부터 조기착수 가능(15개월 내 완료 조건). 도크검사는 Special Survey에 통합 수행. Table Ⅰ~Ⅳ로 정밀검사·두께계측·탱크시험 최소범위 규정, Annex Ⅲ에 종강력 감소한계 산정기준.
- **핵심요구(UR Z23, 신조 선체검사)**: 2008.1.1 이후 계약선 적용, **Rev.7(2020/Corr.1 2022)은 2021.7.1 이후 계약선 적용**. Patrol/Review/Witness 3단계 검사방식, 용접재료·WPS·용접사 자격기록·NDE 기록 등 8종 서류 조선소 비치 의무(5.1.5.2). SOLAS II-1/A-1/Reg.3-10(벌크선·유조선 목표기반 건조기준, GBS) 별도 적용.
- **IACS UR·협약 연계**: **UR Z7 Rev.29 Corr.1**(2024), **UR Z10.1 Rev.25**(2023, Z10.2~Z10.5는 화학운반선/이중선체유조선/이중선측벌크선별 강화요건), **UR Z23 Rev.7 Corr.1**(2022).
- **검사 리스크**: "Substantial Corrosion" 75% 기준 오적용(허용마진을 net scantling 기준으로 잘못 계산), 도장상태 POOR 판정 시 매 연차검사 탱크 내부검사 의무화 누락.

### 6-3. 2011 ESP Code (IMO A.1049(27))

- **적용범위**: 500GT 이상 자항 벌크선(이중선측 제외) 및 유조선. 화물창·코퍼댐·파이프터널·화물구역내 연료유탱크·전체 발라스트탱크의 선체구조·배관계통 검사.
- **핵심요구**: **20,000DWT 이상 벌크선은 선령 10년 초과 후 최초 정기검사부터 2인 검사원 공동수행 의무**. 정밀검사 필요구역에서 두께계측 동시수행.
- **IACS UR·협약 연계**: ABS Part 7이 UR Z10 계열(IACS 통일요건)을 그대로 국내규칙화해 ESP Code를 이행하는 구조 — Part 7 내 정확한 대응 Chapter/Section 번호는 확인 필요.
- **검사 리스크**: 2인 검사원 공동수행 요건이 선령 10년 초과 시점부터임을 놓치고 단독검사로 진행하는 사례.

### 6-4. HSSC 증서 통합발급 — 최신판 확인(중요 업데이트)

- **주의(정정)**: 기존 문서에 인용됐던 **A.1156(32)(HSSC 2021)는 이후 A.1186(33)(HSSC 2023)을 거쳐 A.1207(34)(HSSC 2025)로 대체(revoke)**됐다 — ABS/원 문서 작성 시 최신판 기준으로 인용해야 한다. A.1207(34) 원문 링크는 이번 조사에서 미확보, **확인 필요**.
- **핵심요구**: IOPP/IAPP 등 개별 협약증서의 검사주기·유효기간을 정기검사(초회/갱신, 통상 5년)·연차·중간검사 프레임에 맞춰 통합 스케줄링, 증서 통합발급 근거.
- **검사 리스크**: 구판(A.1156(32)) 기준으로 작성된 사내 절차서를 최신판 대조 없이 계속 사용하는 사례 — 문서 인용 시 최신 Res. 번호 확인이 1차 체크포인트.

---

## 7. 오프쇼어 (Offshore)

### 7-1. ABS Offshore Rules(2025년판) Part 구조

| Part | 명칭 | 비고 |
|---|---|---|
| Part 1B | Conditions of Classification – Offshore Units | |
| Part 1D | Alternative Arrangements, Novel Concepts and New Technologies | |
| Part 2 | Materials and Welding | |
| **Part 3A** | Hull Structure – **Mobile Offshore Units(MODU 전용)** | |
| **Part 3B** | Hull Structure – **Site-Specific Ship-Type Floating Installations(FPSO/FSRU 등 선형)** | |
| Part 3C | Hull Structure – Other Site-Specific Floating Installations(반잠수식/스파 등 비선형) | |
| Part 3D | Hull Structure – Fixed Offshore Installations | |
| Part 4 | Machinery and Systems | |
| Part 5 | Fire and Safety – Measures and Features | |
| Part 6 | Equipment and Machinery Certification | |
| **Part 7A/7B/7C** | Surveys — **Mobile / Site-Specific Floating / Fixed**(舊 MOU Part 7·FPI Part 7·OI Part 5 통합) | |
| Part 8 | Unit Functions(Ch.1 Intro ~ Ch.14) | 아래 §7-2 |

시행일은 검색에서 2025.1.30(2025 Rules)과 2025.7.1(통합갱신판) 두 시점이 각각 확인돼, 어느 쪽이 실사용 기준인지는 **확인 필요**(계약 프로젝트 기준 원문 재확인).

### 7-2. Part 8 Unit Functions — 챕터 목록

Ch.1 Intro / Ch.2 Drilling Units / Ch.3 Accommodation Units / Ch.4 Crane Units / Ch.5 Construction/Maintenance Units / Ch.6 Drilling Tenders / Ch.7 Pipe/Cable Laying Units / Ch.8 Wind Turbine Installation/Maintenance/Repair Units / Ch.9 Well Intervention / Ch.10 Well Stimulation Units / Ch.11 Units Fitted with Well Test Facilities / **Ch.12 Hydrocarbon Production, Storage, and Offloading Units(FPSO/FSRU 해당)** / Ch.13 Offshore Substations and Electrical Service / **Ch.14 Liquefied Gas Terminals(FSRU 추가 해당)**.

### 7-3. MODU vs FPSO/FSRU vs 고정식 — Part 적용 구분

| 유닛 유형 | Hull | Survey | 기능 Part |
|---|---|---|---|
| MODU(이동식 굴착유닛) | Part 3A | Part 7A | Part 8 Ch.2(Drilling Units) |
| FPSO/FSRU(선형 site-specific) | Part 3B | Part 7B | Part 8 Ch.12(+ FSRU는 Ch.14) |
| 비선형 부유식(반잠수식 생산설비 등) | Part 3C | Part 7B(추정, 확인 필요) | — |
| 고정식 구조물 | Part 3D | Part 7C | — |

**실무 포인트**: 舊체계(MODU Rules/FPI Rules/OI Rules 개별문서)에서 신체계로 재편되며 "MODU Rule과 MOU Guide의 선체구조 요건이 단일 Part 3(A~D로 세분)로 통합되고, 시추 특화 운용요건은 신설 Part 8로 이관"된 것이 핵심 변화 — FPSO/FSRU 프로젝트는 "MVR이 아니라 Offshore Rules Part 3B/7B/8을 봐야 하는" 가장 흔한 실수 포인트다.

### 7-4. IACS UR D 시리즈 & IMO MODU Code 2009

- **적용범위**: UR D는 MODU(이동식 굴착유닛)에 한정. IMO MODU Code 2009(A.1023(26))는 2012.1.1 이후 keel-laid MODU 적용.
- **핵심요구(UR D)**: D3(Rev.5)·D4(Rev.3)·D6(Rev.1)·D7(Rev.3)·D11(Rev.3)이 2012.1 IACS 개정(2009 MODU Code 연계) 대상으로 존재 확인. "D3=일반설계변수/D4=자승식/D5=column-stabilized/D6=surface type" 매핑은 1차 출처 불명확 — **확인 필요**.
- **핵심요구(MODU Code 2009)**: 15개 챕터 — 1.총칙 2.구조·강도·재료 3.구획·복원성·건현 4.기계장치 5.전기장치 6.위험구역 기계·전기장치 7.자항식 유닛 기계·전기장치 8.무인기관실 **9.Fire Safety 10.Life-Saving Appliances and Equipment** 11.무선통신·항해 12.양중장치·인원/도선사 이송 13.헬기시설 14.운항 15.안전강화 특별조치. FSS Code·FTP Code(2010 이전은 1998 FTP Code)·LSA Code를 강제코드로 편입.
- **IACS UR·협약 연계**: UR D + MODU Code 2009(A.1023(26))가 짝을 이루는 IACS-IMO 프레임(§5 방화구명과 마찬가지로 IACS 통일요건이 얇은 대표 영역).
- **검사 리스크**: FPSO/FSRU/고정식은 IACS 통일요건 공백지대이므로 Offshore Rules Part 3B/3C/3D가 사실상 유일한 실질기준 — UR D를 잘못 적용(MODU 아닌 유닛에 UR D 인용)하는 오류에 유의.

### 7-5. FPSO/FSRU ABS 고유 요건

- **계류시스템(Position Mooring Systems)**: FPI에는 계류시스템 전용 class notation이 별도로 없고, 선체 notation에 position mooring system 요건이 포함되는 구조. 설계수명 전체에 걸쳐 위치유지가 목적. 안전계수·장력해석 산식은 확인 필요.
- **DLA(Dynamic Loading Approach) for FPSO Systems**: ABS 고유 강도평가법 — 생산율·저장용량·오프로딩 능력에 따른 하중조건과 강도평가절차를 프리스크립션, 데크 탑재 프로세싱설비 하중·계류하중까지 포함. 피로해석 계수·설계식은 확인 필요.
- **검사 리스크**: DLA 적용 시 하중조합 케이스 누락(생산율 변동 시나리오 미반영), 계류시스템 안전계수 근거서류 미비.

---

## 8. CSR (Common Structural Rules) — ABS 상세

### 8-1. ABS 내 정확한 위치

**Part 5A = IACS CSR Part 1**(공통 일반요건), **Part 5B = IACS CSR Part 2**(선종별 고유요건 — Ch.1 Bulk Carriers, Ch.2 Oil Tankers)로 직접 매핑된다. "Part 5C.1"이라는 표기는 2024년 1월판까지의 관행이었을 뿐, 현재 정식 위치는 Part 5A/5B다(§0 정정 참조).

### 8-2. 적용범위·문턱

- 신조계약일 **2015.7.1 이후**, **벌크선 Lmax≥90m**(특수 벌크선 제외), **이중선체 유조선 L≥150m**.
- "적용 문턱(90m/150m, 2015.7.1)"과 "최신 개정판 발효일"은 서로 다른 축 — 혼동 금지(README.md §2 원칙 그대로).

### 8-3. IACS 원문과의 관계 & 최신판

- IACS CSR-01(harmonized) **Part 1**(Ch.1 총칙/Ch.3 구조설계원칙/Ch.4 하중/Ch.6 격벽/Ch.8 보강재/Ch.10 기타구조/Ch.13 갱신기준 등) + **Part 2**(Ch.1 벌크선/Ch.2 유조선)를 ABS가 **자구 수정 없이 그대로 편입** — 이것이 "선급 간 눈치보기식 완화 경쟁 방지"라는 UR/CSR 제정 취지의 실행 사례다.
- 최신 Rev./Corrigenda: **CSR-01 2024년 1월판 + Corrigenda 1**, **2025년 7월 1일 통합판(consolidated edition)**까지 확인됨. ABS MVR Table 1은 Part 5A/5B를 "January 2025"로 표기하며, 2026.1 개정에서는 Part 5A/5B 변경사항 없음(Part 3/4/5C/5D/6/7만 개정) — 즉 2026.1.1 시점 CSR 최신판은 2025.1판 그대로다. Corrigenda 2 존재 여부는 확인 필요.

### 8-4. CSR 특유 설계식·평가법

- 하중조합은 **S+D(Static+Dynamic)** 방식 — HSM(Head Sea Motion)/HSA/FSM(Following Sea)/FSA/BSR(Beam Sea Roll)/BSP 등 다수 동적하중케이스 기반 직접강도평가 + 케이스별 S-N 피로손상 합산 방식으로 알려져 있으나, 이번 조사에서 원문 계수·공식을 직접 확보하지 못했다 — **확인 필요**(정만호 원문 CSR-01 Part 1 Ch.4/Ch.9 직접대조 권고).
- 참고(구판, 하모나이즈 이전 CSR-BC 기준 — 세부 수치가 현행 CSR-01과 다를 수 있음): BC-A/BC-B/BC-C 노테이션(카고밀도 1.0t/㎥ 기준, 균일/교대/블록 적재), GRAB[20/25/30] 노테이션, FE 메쉬 기준 등.

### 8-5. 다른 카테고리와의 관계

- **선체구조(§1)**: Part 3/5C보다 CSR(Part 5A/5B)이 우선 적용 대상 선종에서는 1차 근거.
- **재료용접(§4)**: Part 2보다 Part 5A/5B 자체 재료요건이 우선(§4-4).
- **검사인증(§6)**: CSR 적용선은 CSR 자체 내 검사요건 Part(갱신기준 Ch.13 등)도 Part 7과 함께 적용.

### 8-6. IACS UR 매핑 요약 (선체구조 관련, 확인된 것만)

- **UR S11**: 종강도 표준(미드십 단면계수·관성모멘트 최소요건).
- **UR S11A**: 대형 컨테이너선 전용, 2016.7.1 발효.
- **UR S21 Rev.6**: 비CSR선박 해치커버 강도평가, 2024.7.1 발효(舊 S21+S21A 통합).
- **UR S35**: 선체구조요소 좌굴강도평가 통합기준(신설), 2024.7.1 발효.
- UR S6/S7/S33, Rec.10(비강제, 앵커링·계류·예인의장 참조)은 S6/S7/S33 원문을 이번 조사에서 확인하지 못함 — **확인 필요**.

---

## 9. 확인 필요 목록 (재확인 없이 단정 금지)

이번 4계통 병렬 리서치는 ABS/IACS 아카이브·2차 미러 자료를 폭넓게 대조했으나, **ABS 유료 Rule Manager 원문 전체**(구독 필요)와 완전 대조하지는 못했다. 아래 항목은 실제 설계·검사 적용 전 원문 재확인이 필수다.

- Part 3 Appendix 3-2-A4 좌굴계수표(Table 5) 구체 수치, IACS UR S6/S7/S33 존재 여부·내용.
- Part 5C 舊(2024) Ch.1~6 → 新(2026) Ch.1~24 정확한 1:1 챕터 매핑(신설 Ch.1로 인한 시프트 방향).
- CSR-BC&OT(Part 5A/5B)의 S+D 하중조합·피로평가 구체 공식(HSM/HSA 등 케이스별 계수), Corrigenda 2 존재 여부.
- Part 4 Ch.4(보일러·압력용기) 설계압력↔시험압력 정확한 배수, Ch.8(전기) 발전용량 N+1 여유율 정량기준.
- IACS UR E26/E27 Rev.1 조항별 정확한 번호체계, ABS CR/CR-Ex/CS1~3/CS-Ready 각각의 정확한 Rule Note/Guide 문서번호.
- EEDI/EEXI/CII의 ABS MVR 내 정확한 Part/Chapter 조항번호.
- ABS Guide for Ammonia-Fueled Vessels 2024년 개정판 수치 변경 여부(리서치는 2021년판 기준).
- ABS MVR Part 1/Part 2/Part 7 2026년판의 정확한 Chapter/Section 번호 체계, CSR 재료 부속서-Part 2/UR W11·W16 정확한 조항 매핑.
- HSSC 최신판(A.1207(34)) 원문 링크 및 A.1186(33) 대비 변경사항.
- ABS MVR Part 4 Ch.7(Fire Safety Systems)·Part 5C 방화 Section의 정확한 조항번호(Part 5C 내 방화 Section 번호가 자료 간 상충), IACS UR F 시리즈 정확한 번호·범위(iacs.org.uk 403으로 미확인).
- ABS Offshore Rules 정확한 시행일(2025.1.30 vs 2025.7.1), FPSO 계류시스템·DLA 설계식 상세 수치, IACS UR D3~D11 각 조항의 정확한 적용범위.

---

## 10. 정확도 한계 고지

- 이 문서는 **1차 조사·교차검증 수준**이며, ABS 공식 Rule Manager 구독 계정으로 원문 전체를 대조한 결과가 아니다. §9 "확인 필요" 항목은 특히 설계·계약·검사에 직접 사용하기 전 원문 재확인이 필수다.
- 수치·설계식은 2014~2026년 사이 여러 판(일부 아카이브)의 교차확인으로 확보했다 — **판(edition)마다 계수·조항번호가 달라질 수 있으므로, 반드시 계약일 기준 최신판을 ABS Rule Manager에서 재확인**할 것.
- ABS 1차 문서(PDF)의 상당수가 WebFetch에서 텍스트 추출이 되지 않거나(바이너리 스트림), 동적 페이지가 403으로 차단돼 2차 출처(검색 스니펫·타 기관 인용·미러 사이트)로 재구성한 부분이 있다. IACS 원문(iacs.org.uk)도 이번 세션에서 다수 403으로 직접 접근이 막혔다.
- 이 문서는 정만호(조선해양 엔지니어 페르소나)의 실무 판단을 대체하지 않으며, 최종 안전·규격 판단은 반드시 ABS 공식 문서와 대조해야 한다.

---

## 출처

**ABS 1차 문서**
- [ABS MVR 2026.1 Notices and General Information](https://ww2.eagle.org/content/dam/eagle/rules-and-resources/RuleManager2/notices/january-2026/1-mvr-nandgi-jan26.pdf)
- [ABS Steel Vessel Rules 2018 Part 3 (Hull Construction and Equipment)](https://ww2.eagle.org/content/dam/eagle/rules-and-guides/archives/conventional_ocean_service/2_steel_vessel_rules_2018/svr-part-3-e-aug18.pdf)
- [ABS MVR 2024.1 Part 5C, Specific Vessel Types (Ch.1-6)](https://ww2.eagle.org/content/dam/eagle/rules-and-guides/archives/other/1-rules-for-building-and-classing-marine-vessels-2024/1-mvr-part-5c1-jan24.pdf)
- [ABS Common Structural Rules for Bulk Carriers — Status and Guidance](https://ww2.eagle.org/content/dam/eagle/publications/reference-report/CSR_BulkCarriers.pdf)
- [ABS MVR Part 4 (2018 archive)](https://ww2.eagle.org/content/dam/eagle/rules-and-guides/archives/other/1000_marinevessels_2018/mvr-part-4-aug-18.pdf)
- [ABS Part 2 2014 archive](https://ww2.eagle.org/content/dam/eagle/rules-and-guides/archives/generic/generics2014_1/Part_2_e-July14.pdf)
- [ABS Part 2 알루미늄·FRP 2013](https://ww2.eagle.org/content/dam/eagle/rules-and-guides/archives/conventional_ocean_service/22_matweld_2013/part_2_alandfrp_e.pdf)
- [ABS Part 7 2009 archive](https://ww2.eagle.org/content/dam/eagle/rules-and-guides/archives/generic/2009/part_7_ejuly09.pdf)
- [ABS Guide for Ammonia-Fueled Vessels (Sept 2021, 미러)](https://maritimecyprus.com/wp-content/uploads/2021/11/ABS-ammonia-fueled-vessels-sept21.pdf)
- [ABS Guide for Methanol-Fueled Vessels 소개](https://maritimecyprus.com/2022/02/24/abs-guide-for-methanol-fuelled-vessels/)
- [ABS Advisory on Gas and Other Low Flashpoint Fuels](https://ww2.eagle.org/content/dam/eagle/advisories-and-debriefs/gas-and-low-flashpoint-fuels-advisory.pdf)
- [ABS EEXI Regulatory News](https://ww2.eagle.org/content/dam/eagle/regulatory-news/2022/ABS%20Regulatory%20News%20-%20EEXI.pdf)
- [ABS CyberSafety Program](https://ww2.eagle.org/en/Products-and-Services/cyber/abs-cybersafety.html)
- [ABS Rules for Building and Classing Offshore Units 2025 소개 (IIMS)](https://www.iims.org.uk/abs-new-offshore-rules-2025/)
- [ABS Offshore Rules — Notices and General Information (Jul 2025)](https://ww2.eagle.org/content/dam/eagle/rules-and-resources/RuleManager2/notices/july-2025/3-or-nandgi-jul25.pdf)
- [ABS Nearshore/Offshore Position Mooring Systems Guide (2017)](https://www.safety4sea.com/wp-content/uploads/2017/10/ABS-Nearshore-Position-Mooring-2017_10.pdf)
- [ABS DLA for FPSO Systems Guide](https://ww2.eagle.org/content/dam/eagle/rules-and-guides/current/offshore/101_safehulldlaforfpsosystems/DLA-FPSO_Guide_e-Jan17.pdf)
- [Flag Administrations Delegating Statutory Authority to ABS](https://ww2.eagle.org/en/rules-and-resources/regulatory-updates/flag-administration-statutory-authority-to-abs.html)

**IACS UR 원문**
- [UR W11 Rev.10 2025 (ClassNK)](https://www.classnk.or.jp/hp/pdf/info_service/iacs_ur_and_ui/ur_w11_rev.10_sep_2025_cln.pdf)
- [UR W16 Rev.4 2025 (ClassNK)](https://www.classnk.com/hp/pdf/info_service/iacs_ur_and_ui/ur_w16_rev.4_sep_2025_cln.pdf)
- [UR Z7 Rev.29 Corr.1 2024 (ClassNK)](https://www.classnk.or.jp/hp/pdf/info_service/iacs_ur_and_ui/ur-z7-rev.29-corr.1-may-2024-ul.pdf)
- [UR Z10.1 Rev.25 2023 (ClassNK)](https://www.classnk.or.jp/hp/pdf/info_service/iacs_ur_and_ui/ur_z10.1_rev.25_feb_2023ul.pdf)
- [UR Z23 Rev.7 Corr.1 2022 (ClassNK)](https://www.classnk.or.jp/hp/pdf/info_service/iacs_ur_and_ui/ur_z23_rev.7_corr.1_oct_2022ul.pdf)
- [IACS Common Structural Rules 개요](https://iacs.org.uk/resolutions/common-structural-rules)
- [IACS UR E26/E27 Press Release](https://iacs.org.uk/news/iacs-ur-e26-and-e27-press-release)
- [ClassNK — UR E26/E27 안내](https://www.classnk.or.jp/hp/en/activities/cybersecurity/ur-e26e27.html)
- [ClassNK 2012.1 MODU 관련 개정(UR D3/D4/D6/D7/D11)](https://www.classnk.or.jp/hp/pdf/rules/amendments/e-Amendments/Outline/121115/12-2-08e.pdf)

**IMO 협약·결의**
- [IMO SOLAS Ⅱ-2 요약](https://www.imo.org/en/ourwork/safety/pages/summaryofsolaschapterii-2-default.aspx)
- [MSC.555(108), FSS Code 2024 통합개정](https://wwwcdn.imo.org/localresources/en/KnowledgeCentre/IndexofIMOResolutions/MSCResolutions/MSC.555(108).pdf)
- [MSC.307(88), 2010 FTP Code](https://wwwcdn.imo.org/localresources/en/KnowledgeCentre/IndexofIMOResolutions/MSCResolutions/MSC.307(88).pdf)
- [IMO Res. A.1049(27), 2011 ESP Code](https://wwwcdn.imo.org/localresources/en/KnowledgeCentre/IndexofIMOResolutions/AssemblyDocuments/A.1049(27).pdf)
- [IMO Res. A.1156(32), HSSC 2021 (대체됨)](https://wwwcdn.imo.org/localresources/en/KnowledgeCentre/IndexofIMOResolutions/AssemblyDocuments/A.1156(32).pdf)
- [IMO Res. A.1186(33), HSSC 2023](https://wwwcdn.imo.org/localresources/en/KnowledgeCentre/IndexofIMOResolutions/AssemblyDocuments/A.1186(33).pdf)
- [IMO Res. A.1023(26), MODU Code 2009](https://wwwcdn.imo.org/localresources/en/KnowledgeCentre/IndexofIMOResolutions/AssemblyDocuments/A.1023(26).pdf)
- [imorules.com, MODU Code 2009 정리](https://www.imorules.com/MODU2009.html)

**기타 2차 출처**
- [marinegyaan.com, 소화펌프 용량 규정](https://marinegyaan.com/what-is-regulation-for-capacity-of-fire-pump-on-ships-as-per-solas/)
- [marinegyaan.com, 휴대식 소화기 규정](https://marinegyaan.com/what-are-regulations-for-portable-fire-extinguishers-in-accommodation/)
- [tagsia.com, Maritime cyber class notations compared](https://tagsia.com/class-society-cyber-notations/)
- [Bureau Veritas NR606(CSR 비교 참고)](https://marine-offshore.bureauveritas.com/nr606-common-structural-rules-bulk-carriers-and-oil-tankers)
- [SAFETY4SEA, New IACS CSR for Bulk Carriers and Oil Tankers](https://safety4sea.com/new-iacs-common-structural-rules-for-bulk-carriers-and-oil-tankers/)
- [ResearchGate, Impact Study on UR S11A for Containerships](https://www.researchgate.net/publication/318680034)
