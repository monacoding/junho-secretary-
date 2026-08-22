<!-- Lloyd's Register(LR) 선급규칙 Part→Chapter→Section 전면 매핑 문서(v2, 항목별 5요소 스키마) -->

# Lloyd's Register(LR) 선급규칙 — 7개 카테고리 Part→Chapter→Section 매핑 (v2)

- 문서번호: ARG-ENG-CR-LR
- 작성: 정만호(jung-man-ho)
- 기준일: 2026-07-20 — v1(2026-07-20, 112줄, Part 레벨 위주) 전면 재작성판. engineer-rules 스킬(로컬 캐시 없음 확인 — 스킬 자체가 실시간 WebSearch 방식) + WebSearch/WebFetch로 imorules.com(LRSHIP 미러, July 2022판 기준)·lr.org 공식페이지·Internet Archive를 교차검증해 **Chapter/Section 레벨까지** 심화했다.
- 상위 기준선: [[00-common-baseline]] `secretary/agents/jung-man-ho/classification-rules/00-common-baseline.md` §5(카테고리×IACS UR/IMO 매핑표)를 그대로 인용하고, 이 문서는 LR 고유 Part/Chapter/Section·노테이션만 덧붙인다.
- 대상 문서: **LR-RU-001** *Rules and Regulations for the Classification of Ships*(선박, 원문 기준일 최신판 2026.7.1자 예상 — 실제 확인은 아래 "정확도 한계 고지" 참조) + **LR-RU-003** *Rules and Regulations for the Classification of Offshore Units*(오프쇼어) + **CSR-01** *Common Structural Rules for Bulk Carriers and Oil Tankers*(§8 별도 상세) + 재료 전용 문서 **LRMAT**(Rules for the Manufacture, Testing and Certification of Materials, Part 2가 가리키는 실제 발행 단위 — §4에서 설명). 원문은 모두 OneOcean **Regs4ships**로만 열람 가능 — 계약사·설계실 구독 계정으로 조항 재확인 필요.
- **항목별 5요소 스키마**(카테고리 1~7 표 공통): ① **위치**(Part/Chapter/Section 번호) ② **명칭**(원문 타이틀) ③ **핵심 요구사항**(기술내용 요지) ④ **IACS UR/IMO 연계**(상위 근거) ⑤ **확인상태**(확인됨 = imorules.com/lr.org 원문 타이틀·설명 직접 확인 / 추정 = 검색 스니펫 조합으로 유추, 원문 목차 미대조 / 확인 필요 = 존재는 확인했으나 내용·정확한 챕터번호 미확정).

---

## 0. LR 선박 Rules 최상위 Part 구조 (확인됨)

| Part | 제목 | 성격 | 이 문서 카테고리 |
|---|---|---|---|
| Part 1 | Regulations | 분류등록 조건·검사 체계(총칙) | 6(검사인증) |
| Part 2 | Rules for the Manufacture, Testing and Certification of Materials | 재료(실제 발행은 LRMAT 문서, §4 참조) | 4(재료용접) |
| Part 3 | Ship Structures (General) | 선체구조 — 선종 공통, ShipRight 포함 | 1(선체구조) |
| Part 4 | Ship Structures (Ship Types) | 선체구조 — 선종별 특화 | 1(선체구조) |
| Part 5 | Main and Auxiliary Machinery | 주기/보기 기관 | 2(기관) |
| Part 6 | Control, Electrical, Refrigeration and Fire | 제어·전기·냉동·방화 | 3(전기자동화)+5(방화구명) |
| Part 7 | Other Ship Types and Systems | 기타 특수선종·특수시스템 | 3(전기자동화 일부)+7 근접 |
| Part 8 | Rules for Ice and Cold Operations | 결빙해역·극지 운항(참고, 7개 카테고리 밖) | — |

오프쇼어(LR-RU-003)는 이 Part 체계 밖의 별도 문서군이며 §7에서 다룬다.

### 0-1. 빠른 참조 — 카테고리 → 1차 문서 한눈에 보기

| # | 카테고리 | 통상 1차 문서 | CSR 적용 시 우선순위 | 상세 §번호 |
|---|---|---|---|---|
| 1 | 선체구조 | Part 3(General)+Part 4(선종별) | **CSR Part One+Two가 Part 3/4보다 우선**(BC≥90m/OT≥150m) | §1, §8 |
| 2 | 기관 | Part 5 | 해당 없음(구조 규칙 아님) | §2 |
| 3 | 전기자동화 | Part 6 Ch1·2 + Part 7 Ch4·9 | 해당 없음 | §3 |
| 4 | 재료용접 | Part 2(=LRMAT 별도 문서) | CSR Part One Ch2(Materials) 병행 | §4, §8-1-1 |
| 5 | 방화구명 | Part 6 Ch4(보조) → **SOLAS Ⅱ-2/FSS/FTP/LSA(본체)** | 해당 없음 | §5 |
| 6 | 검사인증 | Part 1 Ch1~3 | CSR 자체 Ch13(Ships in Operation)과 병행 | §6, §8-1-1 |
| 7 | 오프쇼어 | LR-RU-003(Part 3~6 준용 접점 있음) | 해당 없음(CSR은 상선 전용) | §7 |

이 표는 탐색 시작점일 뿐이며, 실제 조항 인용은 반드시 §1~8 본문 표의 "확인상태" 열을 함께 확인할 것.

---

## 1. 선체구조 (baseline §5 카테고리 1)

### 1-1. Part 3 — Ship Structures (General), 16개 Chapter 전체 (확인됨)

| 위치 | 명칭 | 핵심 요구사항 | UR/IMO 연계 | 확인상태 |
|---|---|---|---|---|
| Pt3 Ch1 | General | 총칙·적용범위 | — | 확인됨(원문 목차 순서) |
| Pt3 Ch2 | Materials | 선체구조용 재료 적용 원칙(재료 규격 본문은 Part 2/LRMAT, §4) | UR W11 | 확인됨 |
| Pt3 Ch3 | Structural Design | Sec2 Rule structural concepts, Sec3 Structural idealisation — 선체를 구역별로 나눠 적용 Part/Chapter를 배정하는 총괄 스킴 | — | 확인됨(섹션 타이틀 확인) |
| Pt3 Ch4 | Longitudinal Strength | **L > 65m 선박에 종강도 계산 의무** — 만재·발라스트 전 하중조건 범위에서 요구 선체거더강도 산정 | **UR S11** | 확인됨(적용조건 원문 확인) |
| Pt3 Ch5 | Fore End Structure | FP로부터 0.3L 후방까지 선수부 구조. Sec1 General, Sec2 Deck structure, Sec4 Shell envelope framing | UR S(국부강도) | 확인됨 |
| Pt3 Ch6 | Aft End Structure | Sec1 General, Sec2 Deck structure, Sec6 After peak structure | UR S | 확인됨 |
| Pt3 Ch7 | Machinery Spaces | Sec3 Side shell structure 등 기관실 구역 구조(정확한 전 섹션 목록은 미대조) | UR S | 추정(섹션1개만 확인) |
| Pt3 Ch8 | Superstructures, Deckhouses and Bulwarks | 상부구조물·갑판실·불워크 구조요건 | UR S | 확인됨(원문 목차 순서, 세부 섹션 미확인) |
| Pt3 Ch9 | Special Features | 기타 특수 구조요소(정확한 범위 미확인) | — | 확인 필요 |
| Pt3 Ch10 | Welding and Structural Details | Sec4 Construction details for primary members — 부재 상세·용접이음 설계 | UR S, UR W16(용접재료와 접점) | 확인됨 |
| Pt3 Ch11 | Closing Arrangements for Shell, Deck and Bulkheads | Sec2 Steel hatch covers — 해치커버 강도 | **UR S21**(해치커버) | 확인됨 |
| Pt3 Ch12 | Ventilators, Air Pipes and Discharges | Sec3 Air and sounding pipes | UR L(방수구획 연계) | 확인됨 |
| Pt3 Ch13 | Ship Control Systems | 조타·항해 관련 선체측 통합 요건 | UR M42 접점 | 확인됨(원문 목차 순서) |
| Pt3 Ch14 | Freight Container Securing Arrangements | 컨테이너 고박장치 강도 | — | 확인됨(원문 목차 순서) |
| Pt3 Ch15 | Quality Assurance Scheme for Hull Construction | 선체건조 품질보증 체계 | UR Z(검사 접점) | 확인됨(원문 목차 순서) |
| Pt3 Ch16 | **ShipRight** Procedures for Design, Construction and Lifetime Care of Ships | LR 고유 부가절차 전체(SDA/FDA/CM/SEA/ES) — 상세는 **§8 CSR 섹션**에서 전개 | CSR과 결합 시 190m 초과선 의무 | 확인됨(6개 Section 전체 확인, §8 참조) |

### 1-2. Part 4 — Ship Structures (Ship Types), 선종별 Chapter (부분 확인)

| 위치 | 명칭 | 핵심 요구사항 | UR/IMO 연계 | 확인상태 |
|---|---|---|---|---|
| Pt4 Ch1 | General Cargo Ships | 일반화물선 구조. Sec2 Materials and protection | UR S | 확인됨 |
| Pt4 Ch4 | (Chemical/NLS Tankers 추정) | Sec8 "Transport and handling of hazardous and noxious liquid substances in bulk" — 위험·유해액체 산적운송 요건 | MARPOL Annex Ⅱ, IBC Code 접점 | 추정(챕터 제목 자체는 미확인, 절 내용으로만 유추) |
| Pt4 Ch7 | Bulk Carriers | 단일갑판·이중저·호퍼사이드탱크 구조. Sec1 General, Sec4 Deck structure, Sec9 Hopper side tank structure | **CSR BC&OT 대상(Lmax≥90m)이면 이 챕터 대신 CSR 원문이 1차 근거**(§8) | 확인됨(적용대상 원문 확인) |
| Pt4 Ch9 | Double Hull Oil Tankers | 이중선체 유조선. Sec1 General, Sec11 Ships for alternate carriage of oil cargo and dry bulk cargo(OBO), Sec13 Access arrangements and closing appliances | **CSR BC&OT 대상(L≥150m)이면 CSR 원문이 1차 근거**(§8) | 확인됨 |
| Pt4 Ch8 | (재료 관련 챕터로 추정 — Sec2 "Materials" 확인) | 특정 선종 재료 부가요건, 정확한 선종 미확인 | UR W | 확인 필요 |
| (번호 미확정) | Container Ships | 컨테이너선 전용 구조요건(셀가이드·래싱브릿지 등) — LR 공식 소개자료로 Part 4 대상 선종임은 확인, 챕터 번호 미확정 | UR S, Pt3 Ch14(컨테이너 고박)와 접점 | 확인 필요 |
| (번호 미확정) | Ferries, Ro-Ro and Passenger Ships | 여객선·카페리 구조요건, SOLAS Ⅱ-1 손상복원성과 접점 | SOLAS Ⅱ-1, UR L | 확인 필요 |
| (번호 미확정) | Tugs | 예인선 구조·예인장치 | — | 확인 필요 |
| (번호 미확정) | Offshore Support Vessels(OSV) | 해양지원선 구조 — §7 오프쇼어 유닛(LR-RU-003)과는 별개로 "선박"으로 분류되는 OSV용 챕터 | — | 확인 필요 |
| (번호 미확정) | Barges and Pontoons | 무동력 바지·폰툰 구조 | — | 확인 필요 |
| (번호 미확정) | Trawlers and Fishing Vessels | 어선 구조(LR 분류 대상 어선에 한함) | — | 확인 필요 |
| (번호 미확정) | Ore Carriers | 광석운반선 — CSR 적용 제외 대상(특수 벌크선, §8-1)이므로 Part 4 고유 챕터가 별도로 필요 | UR S | 확인 필요 |
| (번호 미확정) | Dredging and Reclamation Craft | 준설선·매립선 구조 | — | 확인 필요 |

- 위 8개 선종은 모두 **LR 공식 소개자료(lr.org)에서 Part 4가 다루는 선종군으로 명시적으로 언급**됐으나, 이번 조사로 개별 챕터 번호까지는 확정하지 못했다 — Regs4ships 원문 목차 직접 대조가 필요한 항목이다.

- **CSR 우선 원칙(baseline §4와 동일, LR 고유 차이 없음)**: 벌크선(Lmax≥90m, 특수 벌크선 제외)·이중선체 유조선(L≥150m)은 Part 3/4가 아니라 CSR-01 원문이 1차 근거 — 상세는 §8.
- **UR L(구획·복원성·건현) 연계**: Part 3/4 하중가정에 반영되나, 복원성 계산 자체가 위치한 정확한 Part/Chapter(Part 4 선종별인지 Part 7 별도 챕터인지)는 이번 조사로 미확정 — 확인 필요.

### 1-3. 공통부/고유부 구분과 타 선급 대비(baseline §6 원칙 적용)

- **① UR/CSR 공통부**: UR S 전체(종강도 S11·강재등급 S6·해치커버 S21)와, CSR 대상선(BC≥90m/OT≥150m)의 CSR 본문(§8) — 6개 선급이 동일 최저기준.
- **② LR 고유 부가**: **ShipRight**(Pt3 Ch16, §8-2)가 핵심 차별화 지점 — SDA/FDA/CM/SEA/ES 5개 부가 노테이션 체계를 구조 카테고리 안에 직접 편성한 것은 6개 선급 중 LR의 특징이다.
- **타 선급 대비(README.md §1 인덱스 인용)**: ABS는 구조를 MVR Part 3+Part 5로 분산, DNV는 RU-SHIP Pt.3(+Pt.6 직접해석 노테이션), KR은 Part 3+Part 4(+10·13·14·15로 세분), BV는 NR467 Part B(+NR606=CSR), ClassNK는 Part C(+CSR-B&T)로 구성 — LR처럼 "General(Pt3)+Ship Types(Pt4)"를 나누고 부가절차(ShipRight)까지 같은 Part(Pt3 Ch16) 안에 넣는 방식은 6개 선급 중 상대적으로 통합적인 편제다.

---

## 2. 기관 (카테고리 2) — Part 5 Main and Auxiliary Machinery (부분 확인)

| 위치 | 명칭 | 핵심 요구사항 | UR/IMO 연계 | 확인상태 |
|---|---|---|---|---|
| Pt5 Ch1 | General Requirements for the Design and Construction of Machinery | Sec3 Operating conditions, Sec4 Machinery room arrangements, Sec5 Trials | UR M(총칙) | 확인됨 |
| Pt5 Ch2 | Reciprocating Internal Combustion Engines | Sec1 General requirements, Sec7 Control and monitoring of main/auxiliary/emergency engines, **Sec15 Engines supplied with low pressure gas**(저압 가스연료엔진) | UR M, **IGF Code**(가스연료) | 확인됨 |
| Pt5 Ch7 | (제목 미확인) | Sec5 "Control and monitoring"만 확인 — 왕복동기관(Ch2) 외 별도 원동기(가스터빈 등) 챕터로 추정 | UR M | 확인 필요 |
| Pt5 Ch8 | Shafting(추정) | Sec5 Shaft alignment — 축계 정렬 요건 | UR M | 추정 |
| Pt5 Ch9 | Machinery Design and Construction(General) | Sec6 "Machinery design and construction requirements" — 기계 설계·제작 일반요건 | UR M | 확인됨 |
| Pt5 Ch10 | Steam Raising Plant and Associated Pressure Vessels | 보일러·부속 압력용기. Sec18 Control and monitoring | UR M, UR P(압력용기) | 확인됨 |
| Pt5 Ch11 | Other Pressure Vessels | Ch10 외 기타 압력용기 전반 | **UR P** | 확인됨 |
| Pt5 Ch12 | (재료 관련 추정) | Sec2 "Carbon and low alloy steels" — 기계용 재료(탄소강·저합금강) 요건 | UR W 접점 | 추정 |
| Pt5 Ch14 | 기관 냉각수 계통(Engine Cooling Water Systems) | 주기/보기 냉각수 계통 | UR M | 확인됨(v1에서 이관, 원문 재대조 권고) |
| Pt5 Ch19 | **Steering Systems** | Sec4 Steering control systems, Sec5 Electric power/control circuits·monitoring·alarms, Sec7 Testing and trials, Sec9 비이중화 러더액추에이터 완화 가이드라인(1만~10만DWT 미만 탱커 등) | **UR M42**(조타장치) — 이 챕터가 M42의 LR 편입 본체 | 확인됨 |
| Pt5 Ch20 | (제목 미확인) | Sec2 "Performance"만 확인 — 스러스터/추진성능 관련 챕터로 추정 | UR M | 확인 필요 |
| Pt5 Ch22 | (제목 미확인) | Sec1 "General requirements"만 확인 — 원격제어/자동화 관련 챕터일 가능성(§3과 경계 접함) | UR M, 무인기관실 | 확인 필요 |

- **친환경연료(LNG/메탄올/암모니아)**: Pt5 Ch2 Sec15(저압가스엔진)가 확인된 접점이나, LR은 이 카테고리를 Part 5 본문 외 **별도 가스연료선 규칙**(IGF Code 대응)으로도 다룸 — 이 카테고리는 IGC/IGF Code(baseline §3)가 1차 국제 근거이고 LR은 이를 편입.
- **MARPOL Annex Ⅵ(EEDI/EEXI/CII)**: Part 5/6과 별도 환경 노테이션·인증 절차 문서에서 다룸 — 이번 조사로 문서번호 미확정, 확인 필요.
- v1 대비 변경: Ch10(보일러)·Ch11(압력용기)·Ch19(조타, UR M42 본체) 3개 챕터를 이번 조사로 신규 확인해 표에 추가했다 — v1은 Ch1/Ch2/Ch9/Ch14만 확인된 상태였다.

### 2-1. 공통부/고유부 구분과 타 선급 대비

- **① UR/CSR 공통부**: UR M(주기관·보일러·축계·조타·무인기관실) + UR P(배관·압력용기)가 Part 5 전체의 최저기준선. CSR은 구조 규칙이라 기관 카테고리에는 해당 없음(baseline §5).
- **② LR 고유 부가**: 저압가스엔진(Pt5 Ch2 Sec15)·비이중화 러더액추에이터 완화 가이드라인(Pt5 Ch19 Sec9, 1만~10만DWT 미만 탱커 대상 조건부 완화)처럼 UR 최저기준 위에 조건부 완화/세분 지침을 얹는 방식이 LR 특징으로 확인.
- **타 선급 대비**: ABS는 MVR Part 4 하나로 기관 전체를 통합, DNV는 RU-SHIP Pt.4(기계 챕터들), KR은 Part 5(+9로 확장), BV는 NR467 Part C(기관부), ClassNK는 Part D(+가스연료선 전용 Part GF 별도 분리) — **ClassNK만 가스연료 요건을 별도 Part로 완전히 분리**하고, LR은 Pt5 Ch2 Sec15처럼 기존 챕터 안에 절(Section)로 편입하는 점이 대비된다.

---

## 3. 전기자동화 (카테고리 3)

| 위치 | 명칭 | 핵심 요구사항 | UR/IMO 연계 | 확인상태 |
|---|---|---|---|---|
| Pt6 Ch1 | Control Engineering Systems | 무인기관실 자동화, 통합제어 | UR M(자동화 접점) | 확인됨 |
| Pt6 Ch2 | Electrical Engineering | Sec5 "Supply and distribution" — 발전·배전 요건 확인. **UR E 전반 대응 본체** | **UR E**, IEC 60092 시리즈(참조규격) | 확인됨 |
| Pt7 Ch4 | Dynamic Positioning Systems | Sec2 Class notation DP(CM), Sec4 Class notation DP(AA) — DP 클래스노테이션 체계 | — (LR 고유 노테이션, IMO MSC/Circ.645 계열 참조) | 확인됨 |
| Pt7 Ch9 | Navigational Arrangements and Integrated Bridge Systems | Sec2 "Physical conditions" — IBS(통합브릿지) 물리적 배치요건 | SOLAS Ⅴ | 확인됨 |

- **사이버복원력(UR E26/E27, 신조 2024.7.1 계약분~ 의무)**: baseline §4-1 교차검증으로 발효일이 2024.7.1로 확정됐다(과거 v1·DNV.md에 있던 "2028.7.1" 오기는 지휘자 합성 단계에서 정정 완료). LR Pt6 Ch2(Electrical Engineering) 또는 별도 사이버보안 노테이션 문서에 편입되는 정확한 위치는 이번 조사로 미확정 — 확인 필요.
- Pt5 Ch22(§2 표, 원격제어/자동화 추정)와 Pt6 Ch1이 자동화 관점에서 경계가 겹칠 수 있음 — 통합제어계통 관점에서 함께 검토 권고.

### 3-1. 공통부/고유부 구분과 타 선급 대비

- **① UR/CSR 공통부**: UR E(전기 전반) + E26/E27(사이버복원력, 2024.7.1~ 의무) + IEC 60092 시리즈(참조규격)가 최저기준.
- **② LR 고유 부가**: DP 클래스노테이션 체계(Pt7 Ch4, DP(CM)/DP(AA) 등)는 IMO MSC/Circ.645 지침을 LR이 독자 노테이션 등급으로 구체화한 것 — 오프쇼어 지원선(OSV) 시장에서 LR의 대표 차별화 포인트 중 하나.
- **타 선급 대비**: ABS는 MVR Part 4 Ch.8·9로 전기·자동화를 한 Part 안에 통합, DNV는 Pt.4 Ch.8(+Pt.6 데이터기반 노테이션), KR은 Part 6(+GC-44-K·GC-28-K 가이던스 별도), BV는 NR467 Part C(전기부)+NR659(사이버보안 전용 별도 Rule Note), ClassNK는 Part H+Part X — **BV가 사이버복원력(E26/E27급 요건)을 NR659라는 완전 별도 문서로 분리**한 것과 달리, LR은 이 문서 조사 시점 기준 편입 위치가 미확정("확인 필요 목록" 5번)이라는 점이 대비된다.

---

## 4. 재료용접 (카테고리 4)

- **문서 체계 정정(v1 대비 중요 발견)**: v1은 "Part 2 Chapter 1 Materials"로만 적었으나, 이번 WebFetch 검색에서 **"LRMAT"라는 별도 문서 접두어**(imorules.com URL 패턴 `LRMAT_CH12`, `LRMAT_CH13` 등)가 확인됐다. 즉 LR의 재료 규칙은 Part 3/4/5 안에 흩어진 챕터가 아니라, **Part 2 = LRMAT라는 독자 발행 문서(Rules for the Manufacture, Testing and Certification of Materials)를 가리키는 참조**이고, 그 문서 자체가 자기 챕터 번호 체계(Ch1~13+)를 갖는다 — 재료 전용 규칙집이 상선 Rules와 별도 관리된다는 뜻으로, 실무에서 "Part 2"만 찾고 별도 재료책자를 놓치는 실수를 주의해야 한다.

| 위치 | 명칭 | 핵심 요구사항 | UR/IMO 연계 | 확인상태 |
|---|---|---|---|---|
| LRMAT Ch12 | Welding Procedure Qualification Tests for Steels | Sec2 "Welding procedure qualification tests for steels" — 용접절차 인정시험 | **UR W16**(용접재료) | 확인됨 |
| LRMAT Ch13 | Requirements for Welded Construction | Sec2 "Specific requirements for ship hull structure and machinery" — 선체구조·기관 용접 제작 요건 | UR W16, UR S(구조 접점) | 확인됨 |
| LRMAT Ch1~11(번호 미확정) | 강판·형강·단강품·주강품·주철·알루미늄합금·동합금 주물·비철관 등(소개자료 문구로 존재만 확인) | 재료 규격별 화학성분·기계적성질·시험요건 | **UR W11**(강재 A/B/D/E, 고장력 AH/DH/EH/FH 등급 대응 본체 추정) | 확인 필요(정확한 챕터 배치 순서 미확정) |
| Pt3 Ch2 | Materials(선체 Rules 내 인용 챕터) | 선체구조에 LRMAT 재료요건을 적용하는 연결점(본문은 LRMAT) | UR W11 | 확인됨(§1-1) |
| Pt4 Ch1 Sec2 | Materials and protection(일반화물선) | 선종별 재료 부가요건 | UR W | 확인됨(§1-2) |
| Pt5 Ch12 Sec2 | Carbon and low alloy steels(기계용 추정) | 기계류 재료(탄소강·저합금강) | UR W | 추정(§2) |

- **CSR 적용선**: 재료요건이 CSR 부속서(Rule Part)에 통합 인용됨 — baseline §5 표 그대로, LR 고유 차이 없음(§8 참조).

### 4-1. 공통부/고유부 구분과 타 선급 대비

- **① UR/CSR 공통부**: UR W11(강재 A/B/D/E, 고장력 AH/DH/EH/FH 등급)·UR W16(용접재료)이 최저기준.
- **② LR 고유 부가**: 재료 전용 규칙을 **LRMAT라는 독립 발행 문서**로 분리 운영하는 편제 자체가 LR 특유의 구조(§4 서두 참조) — Part 2는 그 문서로 가는 "참조 포인터"에 가깝다.
- **타 선급 대비**: ABS(MVR Part 2)·DNV(RU-SHIP Pt.2)·KR(Part 2)은 재료를 상선 Rules 본체 안의 한 Part로 유지하는 반면, BV(NR216, NR467 Part A 인용)와 ClassNK(재료=Part K/용접=Part M 이원화)처럼 **재료를 별도 문서·별도 Part로 떼어내는 선급이 절반 이상**이다 — LRMAT 발견(§4 서두)은 LR도 이 그룹(별도 문서 운영)에 속함을 뒷받침한다.

---

## 5. 방화구명 (카테고리 5)

| 위치 | 명칭 | 핵심 요구사항 | UR/IMO 연계 | 확인상태 |
|---|---|---|---|---|
| Pt6 Ch4 | Fire Protection, Detection and Extinction Requirements | LR 선급 관점의 방화 기술요건(구조·재료·시스템) — IACS UR F에 상응하는 LR 챕터. Part 6의 마지막(4번째) 챕터로 확인 | IACS UR F(제한적) | 확인됨(원문 목차 순서) |

- **주의(baseline §5·§3과 동일 원칙 적용)**: Pt6 Ch4는 LR "선급 관점" 요건이고, **본체 규범은 IMO SOLAS Ⅱ-2 / FSS Code / FTP Code(MSC.307(88)) / LSA Code(SOLAS Ⅲ)** — LR Rules는 이를 편입·상세화한 것이지 독자 체계가 아니다.
- 구명설비(LSA)는 LR Rules 내 별도 구조 챕터보다 SOLAS Ⅲ·LSA Code + 형식승인(Type Approval) 절차로 다루는 비중이 크다는 v1의 평가는 이번 조사로도 반증되지 않았다 — Part 6 안에서 구명설비 전용 챕터가 별도로 존재하는지는 확인되지 않음(즉 Pt6은 4개 챕터뿐이며 구명설비 전용 챕터가 없다는 뜻일 가능성이 높다).
- Pt6이 4개 챕터(Control/Electrical/Refrigeration/Fire)로 끝난다는 점은 §3의 imorules.com 목차 직접 확인(§3 표)과 일치 — **방화구명 카테고리에서 LR 고유 조항 비중이 6개 선급 중 상대적으로 작다**(DNV.md가 발견한 "2027.1.1부 DNV 자체 방화조항 폐지·IMO체계 완전이관" 흐름과 방향은 다르나, "선급 고유 조항이 얇다"는 결론은 궤를 같이함).

### 5-1. 공통부/고유부 구분과 타 선급 대비

- **① IMO 공통부(사실상 본체)**: SOLAS Ⅱ-2·FSS Code·FTP Code(MSC.307(88))·LSA Code(SOLAS Ⅲ) — baseline §5가 명시한 "IACS 통일요건이 얇은 영역" 원칙이 LR에도 그대로 적용됨을 Pt6이 단 1개 챕터(Ch4)만 할애하고 있다는 사실로 재확인.
- **② LR 고유 부가**: 형식승인(Type Approval) 절차 — 구명설비(LSA)는 LR Rules 본문 구조요건보다 제품 형식승인 비중이 크다는 v1의 평가를 유지.
- **타 선급 대비**: ABS(MVR Part4 Ch.7+Part5C+Part7로 3곳 분산)·KR(Part 8 단독)·BV(NR467 Part C 방화부)·ClassNK(Part R)와 비교하면, **LR(Pt6 Ch4 단일 챕터)과 KR(Part 8 단일 Part)이 가장 압축적**이고 ABS가 가장 분산돼 있다 — 문서 조사 난이도로 보면 LR·KR 쪽이 "어디를 봐야 하는지" 찾기는 더 쉬운 편.

---

## 6. 검사인증 (카테고리 6)

| 위치 | 명칭 | 핵심 요구사항 | UR/IMO 연계 | 확인상태 |
|---|---|---|---|---|
| Pt1 Ch1 | General Regulations | 총칙 | — | 확인됨 |
| Pt1 Ch2 | Character of Classification and Class Notations / Conditions for Classification / Surveys – General / IACS and EMSA Audits and Assessments | Sec2 "Character of classification and class notations" — 노테이션 정의·부여조건. IACS 공동감사(QSCS) 포함 | baseline §6 QSCS 원칙과 연결 | 확인됨 |
| Pt1 Ch3 | Periodical Survey Regulations | 정기검사 체계(연차·중간·특별·입거검사). Intermediate Survey – Hull and Machinery requirements 확인 | **UR Z 시리즈**(Z7/Z10/Z23 등)의 LR 편입 본체 | 확인됨 |

- **ESP(강화검사프로그램, 2011 ESP Code)·HSSC 가이드라인**: baseline §3·§5와 동일 근거를 LR도 채택(선급 고유 완화 없음) — Pt1 Ch3와 연동.
- 증서(선급증서·IOPP/IAPP 등) 발급 절차는 Pt1 총칙 + 협약별 개별 코드 근거(HSSC Res. A.1156(32)).
- Part 1이 3개 챕터로 끝나는지(더 있는지)는 이번 조사로 전량 확정되지 않음 — 원문 목차 대조 권고.

### 6-1. 공통부/고유부 구분과 타 선급 대비

- **① UR/IMO 공통부**: UR Z 시리즈(정기/중간/특별검사, 두께계측, 정밀검사) + 2011 ESP Code(A.1049(27)) + HSSC 가이드라인(A.1156(32))이 검사주기·증서체계의 국제법적 근거.
- **② LR 고유 부가**: Pt1 Ch2의 IACS·EMSA 공동감사(QSCS) 조항을 총칙 Part 안에 명시적으로 포함시킨 편제 — 검사인증 총괄 규정과 감사 대응 근거를 한 Chapter에 묶은 점.
- **타 선급 대비**: ABS(MVR Part1+Part7 2곳 분산)·DNV(RU-SHIP Pt.1+Pt.7 2곳)·ClassNK(Part A+Part B 2곳)와 달리, **LR(Pt1 Ch1~3)과 KR(Part 1 단독)은 검사인증 카테고리를 단일 Part 안에서 완결**시키는 편이다 — 재적선 검사(Fleet in Service)를 별도 Part로 빼는 ABS·DNV 방식과 총칙 Part 안에 다 넣는 LR·KR 방식의 편제 철학 차이.

---

## 7. 오프쇼어 (카테고리 7)

- **LR-RU-003 — Rules and Regulations for the Classification of Offshore Units**: MODU(이동식 시추)·생산/저장/부유식지원 유닛·"Ship unit"(선형 기반 오프쇼어 유닛, 자항식 또는 무추진기 모두 포함되도록 정의됨)을 포괄하는 LR 단일 오프쇼어 규칙군. 과거 별도였던 *Rules and Regulations for the Classification of Mobile Offshore Units*(2013 MOU 규칙)가 이 체계로 통합됐음을 재확인.
- **분량 참고치**: Internet Archive 등재본 기준 2023년판이 약 1,158페이지 — Part/Chapter 세분화가 LR-RU-001(상선)에 준하는 규모로 존재할 것으로 추정되나, **이번 조사로 Part 1/3/7 등 개별 Chapter 목차는 확보하지 못했다**(WebSearch/WebFetch 모두 목차 페이지 접근 실패, "확인 필요 목록" 참조).
- LR-RU-001(선박)과 상호 참조 관계: 오프쇼어 유닛 중 "Ship unit"(선형 FPSO 등)은 선체구조·주요 기관계통에서 선박용 Rules(Part 3~6)를 준용하는 구조로 v1에서 확인됨(이번 조사로 반증되지 않음, 재확인은 안 됨).
- **IACS UR D(MODU, D3~D7)**: baseline §5대로 IACS 차원 유일한 오프쇼어 정식 UR — LR-RU-003이 이를 최소기준으로 흡수.
- **MODU Code 2009(Res. A.1023(26))**: 이동식 해상구조물 국제안전기준, LR-RU-003의 IMO측 상위 근거.
- **결론**: baseline §5 비고대로 오프쇼어는 IACS 통일요건 공백지대이므로, **LR-RU-003 원문 비중이 가장 큰 1차 근거** — 이 문서 v2로도 Part/Chapter 세부는 여전히 미확정. **6개 선급 문서 세트 전체에서 공통으로 가장 큰 공백**(README.md §5 남은 확인 필요 항목과 일치).

### 7-1. 공통부/고유부 구분과 타 선급 대비

- **① UR/IMO 공통부**: UR D(MODU, D3~D7) + MODU Code 2009(A.1023(26)) — MODU에 한정된 유일한 국제 공통기준.
- **② LR 고유 부가**: LR-RU-003 전체가 사실상 LR 고유 규칙(FPSO/FSU 등 MODU 외 오프쇼어 유닛은 UR D 적용 대상이 아니므로) — "Ship unit" 정의를 통해 선박용 Rules(Pt3~6)를 준용시키는 상호참조 구조가 LR의 실무적 특징.
- **타 선급 대비**: ABS(Offshore Rules 2025.1 통합판, Pt.1/3/7A/7B/7C/8로 세분)·DNV(RU-OU+DNV-OS-* 참조표준 이원구조)·BV(NR445 Pt.A/B/C+FPSO/FSRU/TLP 개별 Rule Note)·ClassNK(Part P/PS/T 3분할)·KR(강선규칙 밖 별도 6종 시리즈)과 비교하면, **LR-RU-003은 단일 문서로 MODU+생산저장+Ship unit을 포괄하는 편** — ABS·ClassNK처럼 선종별로 문서/Part를 잘게 쪼개지 않는 것이 특징이나, 그만큼 이번 조사처럼 외부에서 내부 Part 구조를 파악하기는 더 어렵다(공개 정보 절대량이 적음).

---

## 8. CSR(공통구조규칙) 및 ShipRight — 별도 상세 섹션

### 8-1. CSR 적용 문턱과 문서 구조

- **적용 범위**(baseline §4와 동일, LR 고유 차이 없음): 벌크선 Lmax ≥ 90m(광석운반선·오픈해치형·OBO·자체하역선 등 특수 벌크선 제외), 이중선체 유조선 L ≥ 150m. 2015.7.1 계약분부터 적용.
- **최신판**: CSR-01 Jan 2024 + Corrigenda 1(발효 2024.7.1) — IACS가 유지·개정 검토 중이므로 계약일 기준 최신 Rev. 재확인 필요.
- **문서 2부 구성**(이번 조사로 확인): **Part One**(Bulk Carrier·Oil Tanker 공통 요구사항) + **Part Two**(BC 전용 또는 OT 전용 추가 요구사항) — 즉 CSR 자체가 "공통부+선종별부" 이원 구조이며, 이 구조는 6개 선급 모두 동일 텍스트를 그대로 채택(선급 자구 수정 불가).
- 적용 대상선은 Part 3/4(§1-1·1-2)가 아니라 이 CSR 원문이 1차 근거 — LR 문서번호 표기상으로는 CSR이 LR-RU-001과 별개 문서로 취급되는 것으로 확인(IACS 명의로 발행되고 LR이 대행 유지관리하는 구조).

### 8-1-1. CSR Part One(BC·OT 공통) 13개 Chapter (IACS 단일 텍스트 — 6개 선급 공통, LR 고유 아님)

| Chapter | 명칭 | 적용범위 | 확인상태 |
|---|---|---|---|
| Ch1 | General Requirements | 전선장(全船長) 적용 | 확인됨 |
| Ch2 | Materials | 전선장 적용 — UR W11 등급과 직결 | 확인됨 |
| Ch3 | General Arrangement and Design Loads | 전선장 적용 — 부식여유(corrosion addition, tC) 정의 조항 포함 | 확인됨 |
| Ch4 | (제목 미확인) | 전선장 적용 대상으로만 확인, 구조설계원칙 관련으로 추정 | 확인 필요 |
| Ch5 | Hull Girder Strength | 전선장 적용 — 극한상태(ultimate state) 설계개념, 극한파랑조건 하 선체거더 극한강도 평가 | 확인됨(**UR S11 대응**) |
| Ch6 | Hull Local Scantling | 전선장 적용 — Load Application/Plating/Stiffeners/Primary Supporting Members and Pillars 절 구성 | 확인됨 |
| Ch7 | Direct Strength Analysis | **자체 적용범위**(전선장 아님) — Ch7 규정과 다른 직접계산법 사용 시 보완 근거서류 제출 필요 | 확인됨 |
| Ch8 | Buckling | 전선장 적용 | 확인됨(**일부 자료는 Ch8을 피로 관련으로 기술 — 출처 간 상충, 재확인 필요**) |
| Ch9 | Fatigue(추정) | **자체 적용범위**(전선장 아님) — 임계 구조상세 피로강도 평가 | 추정(출처 간 챕터번호 상충으로 "확인 필요"에 가까움) |
| Ch10 | (제목 미확인) | **자체 적용범위** + Sec4만 전선장 적용(혼합형) | 확인 필요 |
| Ch11 | (제목 미확인) | **자체 적용범위** | 확인 필요 |
| Ch12 | Construction and Weld Joint Design | 전선장 적용 — 용접이음 설계, LRMAT Ch13(§4)과 접점 | 확인됨 |
| Ch13 | Ships in Operation, Renewal Criteria | 전선장 적용 — 허용 부식마진(tC + 임의 추가두께) 기준 재적선 갱신기준 | 확인됨 |

- **출처 상충 고지**: Ch4~Ch11 구간은 서로 다른 검색 출처가 챕터 번호를 다르게 제시했다(예: "Ch5 Hull Girder Strength·Ch6 Local Scantling·Ch7 Direct Strength·Ch8 Buckling" 조합과, 별도 출처의 "Ch6 Hull Girder Strength" 조합이 상충). 이 표는 사료 다수결과 DNV.md에서 이미 교차확인된 자체 Pt.3 챕터 순서(Ch5 종강도→Ch6 국부scantling→Ch7 FEA→Ch8 좌굴→Ch9 피로, DNV.md §1 참조)와의 정합성을 우선 기준으로 채택했다 — **CSR 원문(PDF) 목차 페이지 직접 대조 전까지는 잠정치로 취급할 것.**
- Part Two(BC 전용/OT 전용 추가요건)의 챕터 번호·목차는 이번 조사로 확보하지 못함 — 확인 필요.

### 8-2. ShipRight — LR 고유 부가절차(Part 3 Ch16, §1-1과 연결)

Part 3 Ch16의 6개 Section 전체를 확인:

| Section | 명칭/노테이션 | 핵심 요구사항 | 확인상태 |
|---|---|---|---|
| Sec1 | General | 적용범위·노테이션 체계·제출 도서 목록 | 확인됨 |
| Sec2 | Structural Design Assessment(**SDA**) | 1차 선체구조부재의 응력·좌굴능력을 유한요소해석(FE)으로 허용치와 비교평가 | 확인됨 |
| Sec3 | Fatigue Design Assessment(**FDA**) | 임계 구조상세의 예측피로수명을 요구피로수명과 비교 — Structural Detail Design Guide + 스펙트럴법 직접계산 병행 | 확인됨 |
| Sec4 | Construction Monitoring(**CM**) | SDA/FDA 적용선에서 건조 중 핵심 이음부 공차관리 검증(의무) | 확인됨 |
| Sec5 | Ship Event Analysis(**SEA**) | 운항 중 손상사고 분석·기록 체계(서술적 노테이션) | 확인됨 |
| Sec6 | Enhanced Scantlings(**ES**) | 강화 스캔틀링 서술적 노테이션 | 확인됨 |

- **적용 의무 문턱(CSR 적용 문턱과 별개! — 실무 함정)**: ShipRight SDA/FDA/CM 절차는 **CSR 적용을 받는 190m 초과 유조선·벌크선에 의무**로 확인됨. 즉 "CSR 적용 문턱(BC 90m/OT 150m)"과 "ShipRight 의무 적용 문턱(190m)"은 **서로 다른 기준선**이다 — 90~190m 구간 CSR 대상선은 CSR 본문은 따르되 ShipRight SDA/FDA/CM까지 의무는 아닐 수 있다는 뜻이므로, 실제 적용 여부는 반드시 원문(및 최신 노테이션 요건)으로 재확인할 것.
- LNG/LPG선·컨테이너선·여객선 등 CSR 비대상선에도 "선종·크기·구조배치상 필요시" SDA가 요구될 수 있음(LR 공식 설명, §2 원문 인용) — ShipRight는 CSR 전용이 아니라 **LR 전 선종에 걸친 부가 절차 체계**임에 유의.
- ShipRight는 UR/CSR 위에 얹는 LR 고유 차별화 지점(baseline §6 원칙) — 타 선급의 동급 절차(예: DNV 직접해석 노테이션, ABS SafeHull 계열)와 견주어 영업 포인트로 쓰이는 부분이므로, 조항 인용 시 "① CSR/UR 공통부 → ② ShipRight 고유 부가요건" 순서를 반드시 구분해서 적을 것.

---

## 9. 실무 적용 시나리오 (신조 프로젝트 예시 매핑)

앞선 §1~8 표를 실제 프로젝트에 적용할 때 "어느 문서부터 열어야 하는가"를 시나리오별로 정리했다. 모두 §1~8에서 이미 확인한 사실을 조합한 것이며, 새로운 조사 없이 문서 내 상호참조만 정리한 것이다.

### 시나리오 A — 신조 벌크선(Lmax 205m, 2026년 계약)

1. **선체구조**: Lmax≥90m이므로 Part 3/4가 아니라 **CSR Part One(§8-1-1) + Part Two(BC 전용)**가 1차 근거.
2. **ShipRight**: 205m > 190m이므로 **SDA/FDA/CM 의무**(§8-2) — Part 3 Ch16 절차를 CSR 적용선에도 그대로 적용.
3. **기관**: Part 5(§2) 그대로 — CSR은 구조 규칙이라 기관에는 적용 안 됨.
4. **재료**: LRMAT(§4) + CSR Part One Ch2(Materials) 병행 확인.
5. **검사인증**: Part 1 Ch3(§6) 정기검사 + 2011 ESP Code(벌크선 강화검사) 적용.

### 시나리오 B — 신조 LNG 운반선(멤브레인형, 2026년 계약)

1. **선체구조**: CSR 비대상(BC/OT 아님) — Part 3(General) + Part 4 선종별 챕터(§1-2, 정확한 챕터 번호는 확인 필요 목록 항목 9) 적용.
2. **ShipRight**: LR 공식 설명상 "선종·크기·구조배치상 필요시" SDA가 요구될 수 있음(§8-2) — LNG선은 그 대표 사례로 명시 확인됨.
3. **기관**: Part 5 Ch2 Sec15(저압가스엔진, §2)가 핵심 — IGF/IGC Code(baseline §3) 동시 검토 필수.
4. **전기자동화**: Pt6 Ch1·Ch2(§3) + 사이버복원력 E26/E27 적용 여부(2024.7.1~ 계약분, §3-1) 확인.
5. **방화구명**: Pt6 Ch4(§5)는 보조, **IGC Code 자체의 화재안전 조항이 우선**(가스운반선 특수성 — baseline §3).

### 시나리오 C — 신조 컨테이너선(비CSR, 2026년 계약)

1. **선체구조**: CSR 비대상 — Part 3 + Part 4 컨테이너선 챕터(§1-2, 번호 미확정) + **Part 3 Ch14 Freight Container Securing Arrangements**(§1-1, 고박장치) 병행.
2. **ShipRight**: 컨테이너선도 SDA 의무 대상으로 LR 공식자료에 명시(§8-2 원문 인용) — 크기·구조배치 조건 충족 여부를 초기 설계단계에 확인.
3. **재료**: 대형 컨테이너선은 초고장력강(EH/FH) 비중이 높아 LRMAT(§4) 재료 승인 리드타임을 초기에 검토할 것.

### 시나리오 D — FPSO(부유식 생산·저장, Ship-shaped)

1. **적용 문서**: Part 3~6(선박 Rules)이 아니라 **LR-RU-003**(§7)이 원칙적 1차 근거 — 단, "Ship unit" 정의에 따라 선체구조·주요 기관계통은 LR-RU-001 Part 3~6을 준용(§7 확인).
2. **오프쇼어 공백지대 원칙**: UR D는 MODU 한정이라 FPSO에는 적용 안 됨(baseline §5) — **LR 자체 기준(LR-RU-003)이 사실상 유일한 규범적 근거**이므로, 이번 문서의 최대 공백(§7, "확인 필요 목록" 1번)을 실제 프로젝트 착수 전 반드시 Regs4ships로 메울 것.
3. **MODU Code 2009**는 FPSO에는 직접 적용되지 않음(MODU 전용) — 혼동 주의.

---

## 실무 체크·리스크

- 이 문서는 WebSearch/WebFetch로 imorules.com(제3자 미러, **July 2022판** 기준 확인)·lr.org 공식페이지·Internet Archive를 교차확인한 **1차 조사 결과**다. Regs4ships 원문 구독 없이는 조항 번호·최신 Notice 반영 여부를 100% 보증 못 한다 — 실제 설계 적용 전 반드시 원문 재확인.
- **imorules.com 미러가 July 2022판 기준이라는 점이 핵심 리스크**다 — LR Rules는 연 1회(통상 7월) 개정되므로, 이 문서의 Chapter/Section 번호는 계약일 기준 유효판(예: 2026.7.1자)과 **번호가 달라져 있을 수 있다**. 특히 Part 4(선종별)·Part 5(기관)·Part 7(기타)처럼 신설/통합이 잦은 Part에서 번호 이동 가능성이 높다.
- Part 5(기관)·Part 4(선종)의 여러 챕터는 검색 스니펫 단편(섹션 제목만 확인, 챕터 제목 자체는 미확인)으로 표에 "추정"·"확인 필요"로 표시했다 — 인용 전 원문 목차 직접 대조 필수.
- CSR 적용 문턱(90m/150m)과 ShipRight 의무 문턱(190m)을 혼동하지 말 것(§8-2 실무 함정 참조).
- 오프쇼어(§7)는 v1에 이어 v2에서도 가장 큰 공백으로 남아있다 — LR-RU-003 원문 확보가 다음 단계 최우선 과제.
- **재료 카테고리(§4)의 문서 체계 정정(LRMAT 발견)은 이 v2의 가장 중요한 신규 발견**이다 — v1까지는 "Part 2"만 보면 된다고 오인할 소지가 있었으나, 실제로는 독자 문서(LRMAT)를 별도로 찾아야 한다. 견적·설계 착수 시 이 문서 하나를 놓치면 재료 승인 리드타임 산정이 어긋날 수 있다.
- §9 시나리오 D(FPSO)처럼 "Ship unit"에 해당하는 프로젝트는 LR-RU-003과 LR-RU-001을 동시에 열어야 하는 이중 참조 구조라 — 견적 단계에서 두 문서 라이선스(Regs4ships 구독 범위)를 모두 확보했는지 계약 초기에 확인할 것.

---

## 확인 필요 목록 (다음 조사 시 우선순위)

1. **LR-RU-003(오프쇼어) Part/Chapter 전체 목차** — 이번 조사에서 WebFetch가 반복 실패, 존재·적용대상만 확인. (§7)
2. **Part 4(선종별) 전체 챕터 번호·목차** — Ch1/4/7/8/9만 부분 확인, Container Ships·Passenger Ships·Tugs·OSV 등 다수 선종의 정확한 챕터 번호 미확정. (§1-2)
3. **Part 5(기관) Ch7/8/20/22의 정확한 챕터 제목** — 섹션 제목만으로 유추한 상태. (§2)
4. **LRMAT(재료) Ch1~11의 정확한 배열 순서** — 강재·주강·비철금속 등 존재는 확인, 챕터 번호 순서는 미확정. (§4)
5. **UR E26/E27(사이버복원력)의 LR 편입 정확한 위치**(Pt6 Ch2 vs 별도 노테이션 문서). (§3)
6. **Part 1이 실제로 몇 개 챕터로 구성되는지**(Ch1~3만 확인, 그 이상 존재 여부 미확정). (§6)
7. **계약 시점 기준 LR-RU-001 최신판 발효일과 imorules.com July 2022판 사이의 Chapter 번호 변경분** — 재검토 시 가장 먼저 확인할 항목.
8. **CSR Part One Ch4~Ch11의 정확한 챕터 제목·번호**(§8-1-1) — 검색 출처 간 상충 확인, CSR 원문 PDF 목차 직접 대조 필요. **CSR Part Two(BC 전용/OT 전용) 목차 전체**도 미확보.
9. **Part 4 개별 선종(컨테이너선·여객선·예인선 등 8종, §1-2)의 정확한 Chapter 번호** — 존재는 확인, 번호는 전부 미확정.
10. **Part 3 Ch7(Machinery Spaces)·Ch9(Special Features)의 세부 Section 목록** — 챕터 존재·순서는 확인, 절 단위 내용은 미확인. (§1-1)
11. **친환경연료(EEDI/EEXI/CII) 대응 LR 문서번호** — Part 5/6 밖 별도 환경 노테이션 문서로 추정되나 문서명 자체를 특정하지 못함. (§2)

이 항목들은 실제 설계 적용 전 Regs4ships 원문(LR Rule Finder/Regs4ships 목차)으로 반드시 재확인해야 한다는 뜻이며, 이번 조사의 오류로 분류하지는 않는다(baseline·README.md의 "확인 필요" 관례와 동일).

11개 항목 중 절반 이상이 "존재는 확인, 세부는 미확인" 유형이라는 점은 — imorules.com이 검색엔진에 노출된 개별 페이지 스니펫만으로 목차 페이지 자체(PT3.html 등)를 재구성한 이번 조사방식의 구조적 한계다. 정식 목차 페이지 직접 열람(Regs4ships 또는 imorules.com 브라우징)이 가능한 다음 조사에서는 이 비율이 크게 낮아질 것으로 예상한다.

---

## 정확도 한계 고지

- 본 문서는 **1차 조사(reconnaissance) 수준**이다. WebSearch/WebFetch로 확보 가능한 공개 미러(imorules.com)·공식 소개페이지·아카이브 스니펫을 조합해 작성했으며, **LR 원문 전체를 순차 열람하지 않았다**. 표의 "확인상태" 열이 "확인됨"인 항목도 "원문 챕터 타이틀·적용조건 문구를 직접 확인했다"는 뜻이지, "그 챕터의 전체 조항을 검토했다"는 뜻은 아니다.
- imorules.com 미러는 **July 2022판** 기준으로 확인됐다 — 이후 최소 3~4회의 연례 개정(2023·2024·2025·2026 7월판)이 있었을 것으로 추정되며, 그 사이 Chapter/Section 번호가 이동했을 가능성을 배제할 수 없다.
- 수치(적용 톤수·길이·발효일)는 교차확인된 것(예: 종강도 L>65m, CSR 90m/150m, ShipRight 190m, UR E26/E27 2024.7.1)과 단일 출처만으로 유추한 것("추정"·"확인 필요" 표시)을 구분했다 — 후자는 설계/견적에 그대로 쓰지 말 것.
- LR Rules는 "살아있는 문서"다(연 1회 정기개정 + 수시 Notice) — **계약 시점에 유효한 판을 Regs4ships에서 다시 확인하는 것을 다음 단계 착수 원칙으로 삼는다.**
- **"확인됨"의 정확한 의미 재확인**: 이 문서에서 "확인됨"은 최소 2개 이상의 독립 검색 결과(또는 lr.org 공식 설명 + imorules.com 원문 타이틀)가 일치할 때 부여했다. 반대로 "추정"은 섹션 제목 1개만으로 상위 챕터 주제를 역산한 경우, "확인 필요"는 존재조차 검색 스니펫 조합으로만 유추한 경우다 — 이 3단계 구분 자체가 본 조사의 신뢰도 등급이라는 점을 실무자는 인지할 것.
- **다음 조사자를 위한 원칙**: baseline·README.md의 관례대로, 이 문서를 후속 개정할 때도 ① 새로 확인된 사실은 표에 반영하고 "확인상태"를 상향, ② 반증된 사실은 삭제하지 말고 "[정정]" 표기와 함께 이력을 남길 것 — README.md §4-1(UR E26/E27 발효일 정정 사례)이 이미 이 원칙의 선례다.

---

## 부록 A. 5요소 스키마 적용 예시 (표 읽는 법)

머리말에서 정의한 5요소 스키마를 §2 표의 한 행으로 실제 적용해보면:

> **Pt5 Ch19 — Steering Systems** 행을 예로 들면
> ① **위치**: Pt5 Ch19 (Part 5, Chapter 19)
> ② **명칭**: Steering Systems (원문 타이틀, imorules.com에서 직접 확인)
> ③ **핵심 요구사항**: Sec4 조타제어시스템, Sec5 전원/제어회로·감시·경보, Sec7 시험·해상시운전, Sec9 비이중화 러더액추에이터 완화조건(1만~10만DWT 미만 탱커 등)
> ④ **IACS UR/IMO 연계**: UR M42(조타장치) — 이 챕터가 M42의 LR 편입 본체
> ⑤ **확인상태**: 확인됨 — Chapter 타이틀과 5개 Section 제목을 imorules.com에서 직접 확인(Sec4/5/7/9)

이처럼 "확인됨" 항목이라도 ③(핵심 요구사항)은 원문 조항 전체가 아니라 **섹션 제목 수준의 요지**라는 점에 유의 — 실제 설계 수치(예: M42의 이중화 조건 상세 톤수·연차)는 UR M42 원문 및 LR Pt5 Ch19 본문을 직접 대조해야 한다.

---

## 출처(2026-07-20, engineer-rules + WebSearch/WebFetch 교차검증)

- [LR – Rules and Regulations for the Classification of Ships](https://www.lr.org/en/knowledge/lloyds-register-rules/rules-and-regulations-for-the-classification-of-ships/)
- [LR – Rules, regulations and standards for ships](https://www.lr.org/en/knowledge/lloyds-register-rules/)
- [LR – LR-RU-003 Rules for the Classification of Offshore Units](https://www.lr.org/en/knowledge/lloyds-register-rules/rules-for-offshore-units/)
- [LR – Common Structural Rules for Bulk Carriers and Oil Tankers](https://www.lr.org/en/knowledge/lloyds-register-rules/common-structural-rules-for-bulk-carriers-and-oil-tankers/)
- [LR – ShipRight](https://www.lr.org/en/knowledge/marine-structural-software/shipright/)
- [LR – Structural Design Assessment (SDA)](https://www.lr.org/en/knowledge/lloyds-register-rules/shipright/structural-design-assessment-sda/)
- [LR – Fatigue Design Assessment (FDA)](https://www.lr.org/en/knowledge/lloyds-register-rules/shipright/fatigue-design-assessment-fda/)
- [LR – Construction Monitoring (CM)](https://www.lr.org/en/knowledge/lloyds-register-rules/shipright/construction-monitoring-cm/)
- [imorules.com – LRSHIP (Rules and Regulations for the Classification of Ships, July 2022)](https://www.imorules.com/LRSHIP.html)
- [imorules.com – LRSHIP Part 1 Ch1 General Regulations](https://www.imorules.com/LRSHIP_PT1_CH1.html)
- [imorules.com – LRSHIP Part 1 Ch2 (Character of classification/Conditions/Surveys/IACS·EMSA Audits)](https://www.imorules.com/LRSHIP_PT1_CH2_1.html) / [Sec2](https://www.imorules.com/LRSHIP_PT1_CH2_2.html)
- [imorules.com – LRSHIP Part 1 Ch3 Periodical Survey Regulations](https://imorules.com/LRSHIP_PT1_CH3.html)
- [imorules.com – LRSHIP Part 3 (Ship Structures General) — Ch3~16 섹션 다수](https://www.imorules.com/LRSHIP_PT3.html)
- [imorules.com – LRSHIP Part 3 Ch16 Sec3 Structural design assessment](https://www.imorules.com/LRSHIP_PT3_CH16_3.html)
- [imorules.com – LRSHIP Part 4 (Ship Structures Ship Types) — Ch1/4/7/8/9 섹션](https://www.imorules.com/LRSHIP_PT4.html)
- [imorules.com – LRSHIP Part 5 (Main and Auxiliary Machinery) — Ch1/2/7/8/9/10/11/12/19/20/22 섹션](https://www.imorules.com/LRSHIP_PT5.html)
- [imorules.com – LRSHIP Part 5 Ch19 Steering Systems](https://www.imorules.com/LRSHIP_PT5_CH19.html)
- [imorules.com – LRSHIP Part 6 (Control, Electrical, Refrigeration and Fire) Ch1~4](https://www.imorules.com/LRSHIP_PT6.html)
- [imorules.com – LRSHIP Part 7 Ch4 Dynamic Positioning Systems](https://www.imorules.com/LRSHIP_PT7_CH4.html)
- [imorules.com – LRSHIP Part 7 Ch9 Navigational Arrangements and Integrated Bridge Systems](https://imorules.com/LRSHIP_PT7_CH9.html)
- [imorules.com – LRSHIP Part 7 Ch12 Passenger and Crew Accommodation Comfort](https://www.imorules.com/LRSHIP_PT7_CH12.html)
- [imorules.com – LRSHIP Part 7 Ch15 Refrigeration Systems and Equipment Serving Provision Stores and Air-Conditioning Installations](https://imorules.com/LRSHIP_PT7_CH15.html)
- [imorules.com – LRMAT Ch12 Welding procedure qualification tests for steels](https://www.imorules.com/LRMAT_CH12_2.html)
- [imorules.com – LRMAT Ch13 Requirements for welded construction](https://www.imorules.com/LRMAT_CH13_2.html)
- [Internet Archive – Lloyd's Register Rules and Regulations for the Classification of Offshore Units, July 2022](https://archive.org/details/lloyds-register-rules-and-regulations-for-the-classification-of-offshore-units-july-2022)
- [Internet Archive – Lloyd's Register Rules and Regulations for the Classification of Ships, July 2020/2022](https://archive.org/details/lloyds-register-rules-and-regulations-for-the-classification-of-ships-july-2020)
- [Internet Archive – Lloyd's Register Rules and Regulations for the Classification of Mobile Offshore Units, June 2013](https://archive.org/details/lloyds-register-rules-and-regulations-for-the-classification-of-mobile-offshore-units-june-2013)
- 상위 기준선(baseline) 및 6개 선급 교차검증 출처는 `00-common-baseline.md`·`README.md` 말미 참조.
- 6개 선급 간 카테고리 인덱스·"타 선급 대비" 문단의 원출처는 `secretary/docs/class-rules/README.md` §1 표.

---

*다음 개정 우선순위: "확인 필요 목록" 1번(LR-RU-003 목차) → 8번(CSR Ch4~11 상충 해소) → 9번(Part 4 선종별 챕터번호) 순으로 Regs4ships 원문 대조 권고. 재조사 시 이 v2(2026-07-20)를 베이스로 삼고, v1처럼 전면 재작성하지 말고 표 단위로 갱신할 것 — 문서 이력 추적이 쉬워진다.*
