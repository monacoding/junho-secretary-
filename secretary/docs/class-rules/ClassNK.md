<!-- ClassNK(일본해사협회) 선급규칙 7개 카테고리 매핑 문서 -->

# ClassNK(NK, 일본해사협회) 선급규칙 — 7개 카테고리 매핑

- 문서번호: ARG-ENG-CR-NK
- 작성: 정만호(jung-man-ho)
- 기준일: 2026-07-20 (WebSearch 1차 검증. 상세 조항·수치는 각 Part 원문·ClassNK 공식 사이트 최신판 재확인 필요)
- 상위 문서: [[00-common-baseline]](../../agents/jung-man-ho/classification-rules/00-common-baseline.md) — IACS UR/CSR·IMO 공통 프레임과 §5 카테고리×UR 매핑표를 그대로 전제. 본 문서는 그 위에 **ClassNK 고유 Part 레터·Chapter 구조**만 얹는다.
- 핵심 소스체계: ClassNK는 "Rules and Guidance for the Survey and Construction of Steel Ships"라는 단일 명칭 아래 **레터별 Part(A~X)**로 분책 발행한다. 상선 구조본체는 **Part C**, 기관은 **Part D**, 벌크선/유조선 구조는 **Part CSR-B&T**(CSR), 오프쇼어는 **Part P·Part PS**로 별도 분리 — 아래 표에서 카테고리별로 대응시킨다. (참고: 이전 §7 공통표에 적어둔 "Guidance for Offshore Structures 등"이라는 표현은 실제로는 Part P/PS 체계이므로, 본 문서 확인 결과를 반영해 공통표 쪽도 갱신 필요 — 확인 필요 목록 참조.)

---

## 1. 선체구조

- **본 Rule**: Part C **Hull Construction and Equipment**(Pt.1 General Hull Requirements + Pt.2 Ship Type-Specific Requirements). CSR 적용 대상(BC≥90m / OT≥150m, 신조계약 2015.7.1~)은 Part C가 아니라 **Part CSR-B&T – Common Structural Rules for Bulk Carriers and Oil Tankers**(Pt.1·Pt.2 구성)가 대체 적용(공통 §4 원칙 그대로 — ClassNK도 자구 임의수정 불가). 현재판은 **CSR 1 Jan 2024 통합판 + Corrigenda 1**, 발효일 2024.7.1로 확인됨.
- **핵심 요구사항**: 선체거더 종강도(굽힘·전단), 판/보강재 국부강도, 좌굴 평가, 피로해석(용접이음부), 해치커버 강도, 화물창 구조배치. 구획·복원성·건현은 별도 **Part U(Intact Stability)**·**Part V(Load Lines)**로 분리(§공통 UR L과 직결).
- **IACS/협약 연계**: IACS **UR S** 전체를 Part C가 흡수(레이스투더보텀 방지 원칙 §1 그대로 적용) + **UR L**(Part U/V와 직결, Load Line 1966/88). CSR-B&T는 CSR 원문을 그대로 편입한 것이므로 **선급별 차이 없음 — ClassNK 파일에서도 §4 근거를 동일 인용**.
- **비고**: ClassNK Part C는 2014년 종강도 산정방식 개편("Part C 종합개정") 이력이 있고 이후 CSR 통합판과의 정합성 유지를 위한 개정이 반복돼 왔음 — 정확한 최신 Amendment 번호·발효일은 계약 시점 ClassNK 공식 사이트로 재확인.

## 2. 기관

- **본 Rule**: Part D **Machinery Installations**. 저인화점연료(LNG·메탄올 등) 추진 시스템은 Part D 본문이 아니라 별도 **Part GF – Ships Using Low-Flashpoint Fuels**가 적용(IGF Code 대응).
- **핵심 요구사항**: 주기관/보조기관 형식승인, 축계정렬·진동, 조타장치 이중화, 배관재료·내압시험, 무인기관실(자동화) 요건.
- **IACS/협약 연계**: **UR M**(주기관·조타장치 등) + **UR P**(배관/압력용기) 흡수. SOLAS Ⅱ-1 Part C/D, MARPOL Annex Ⅵ(EEDI/EEXI/CII, NOx Tier)와 연동.
- **비고**: 암모니아 추진 등 신규 연료는 IGF Code 확장·잠정지침(Interim Guidelines) 체계로 대응 중 — Part GF 본문에 아직 완전 편입 안 됐을 가능성 있어 프로젝트별 별도 노테이션 확인 필요.

## 3. 전기자동화

- **본 Rule**: Part H **Electrical Installations** + **Part X – Computer Based Systems**(사이버복원력 전담).
- **핵심 요구사항**: 발전·배전·케이블·제어계통 설계기준, IEC 60092 시리즈 참조인용, 사이버리스크 관리체계(Identify·Protect·Detect·Respond·Recover 5요소, Part X Ch.5), 컴퓨터기반시스템 검증.
- **IACS/협약 연계**: **UR E** 전반(Part H) + **UR E26/E27(사이버복원력, 2024 발효)**을 **Part X**와 부속 "Guidance for the Approval and Type Approval of Materials and Equipment for Marine Use"가 정면 대응 — 2024.7.1 이후 계약 선박부터 적용 확인됨(E26=선박 전체, E27=탑재 시스템/장비). SOLAS Ⅱ-1 Part D/E와 연동.
- **비고**: ClassNK는 해설서로 "Guidelines for Cyber resilience of ships"·"Guidelines for Cyber resilience of on-board systems and equipment"(2025.8판)를 별도 발행 — 규칙 본문(Part X)과 해설서를 구분해서 인용할 것.

## 4. 재료용접

- **본 Rule**: Part K **Materials** + Part M **Welding**(별도 레터로 분리).
- **핵심 요구사항**: 압연강재(선체구조용 AH/DH/EH/FH 등급)·관재·단조품·주조품·앵커/체인케이블(Part L Equipment과 접점)·용접재료의 제조·검사·인증 요건, 비철금속(알루미늄 등) 포함.
- **IACS/협약 연계**: **UR W**(강재 W11, 용접재료 W16 등) 흡수. IMO 직접규정은 적고 선급 자체영역 — CSR(Part CSR-B&T) 적용선은 CSR 부속서 내 재료요건과 Part K/M을 함께 참조.
- **비고**: 다른 선급(예 BV NR216/NR266)이 재료·용접을 한 문서로 묶는 것과 달리 ClassNK는 **Part K(재료)와 Part M(용접)을 처음부터 별도 레터로 분리**해 발행하는 점이 구조적 차이 — builder는 조항 인용 시 어느 Part인지 명확히 구분할 것.

## 5. 방화구명

- **본 Rule**: **Part R – Fire Protection, Detection and Extinction** — ClassNK 차원 통일요건은 **분량이 제한적**이며, 본체 근거는 IMO 규범.
- **핵심 요구사항**: 방화구조 등급(A/B/C class 격벽), 소화설비 배치, 구명설비 형식승인 확인(제조사 인증서 검토가 주 역할).
- **IACS/협약 연계**: **SOLAS Ⅱ-2, FSS Code, FTP Code(MSC.307(88)), LSA Code(SOLAS Ⅲ)**가 1차 소스(§5 공통표 그대로) — Part R은 이를 보조·구체화. IACS UR F는 제한적으로만 관여.
- **비고**: 공통 기준선 §5 원칙대로, 이 카테고리는 "ClassNK 고유 조항"보다 "IMO 협약 조항 + Part R의 검사/인증 절차"를 중심으로 서술하는 게 맞음 — BV 파일(§5)과 동일 원칙 유지.

## 6. 검사인증

- **본 Rule**: Part A **General Rules**(선급 취득·유지 총칙) + Part B **Class Surveys**(정기/중간/특별검사, 도크검사, 두께계측 절차).
- **핵심 요구사항**: 선급 취득·유지 절차, 검사주기(연차/중간/정기), 강화검사프로그램(ESP) 대상선(벌크선·유조선) 정밀검사(Close-up)·두께계측 범위, 증서 발급(선급증서·법정증서 대행).
- **IACS/협약 연계**: **UR Z**(Z7·Z10·Z23 등 검사표준) 흡수 + **2011 ESP Code(A.1049(27))**, **HSSC 가이드라인(현행 A.1156(32))**이 국제법 근거(§5·§3 공통표 그대로). Part CSR-B&T 적용선은 CSR 자체 내 검사요건 Part도 함께 적용.
- **비고**: BV(NR467 Part A가 약관+검사 혼재)와 달리 ClassNK는 **총칙(Part A)과 검사절차(Part B)를 처음부터 레터로 분리** — 조항 인용 시 어느 Part인지 명확히 구분.

## 7. 오프쇼어

- **본 Rule**: **Part P – Mobile Offshore Drilling Units and Special Purpose Barges**(MODU·특수목적 바지) + **Part PS – Floating Offshore Facilities for Crude Oil/Petroleum Gas Production, Storage and Offloading**(FPSO/FSRU 계열) + **Part T – Submersibles**(잠수 기기). 상선 Part C/D를 준용하지 않는 독자 체계.
- **핵심 요구사항**: 유닛 형식별(자항식 드릴링 유닛=Part P, 부유식 생산저장하역시설=Part PS) 구조·복원성 최저기준, 계류·무어링 시스템 평가, 화재·가스누출 안전구역 배치(생산설비 특유).
- **IACS/협약 연계**: MODU(자항식 굴착 유닛)에 한해 **IACS UR D**가 적용되고 **Part P**가 이를 흡수, **MODU Code 2009(A.1023(26))**가 국제법 근거 — 이 범위는 §5 공통표와 동일. **FPSO/FSRU는 IACS 통일요건 공백지대**이므로 **Part PS**가 사실상 유일한 실질기준.
- **비고**: ClassNK는 과거 "Guidelines for Floating Offshore Facilities for LNG/LPG Production, Storage, Offloading and Regasification"(독립 가이드라인, 2015년 2nd Edition까지 확인)이라는 별도 문서로 Gas FPSO/FSRU를 다뤘던 이력이 있음 — 현재 **Part PS로 규칙 본문에 통합됐는지, 아니면 Guidance 문서로 병존하는지는 확인 필요**(아래 목록 참조). 00-common-baseline.md §7 표의 ClassNK 란("Guidance for Offshore Structures 등")은 이번 조사로 Part P/PS 체계임이 드러났으므로 공통 문서 갱신을 다음 단계에 권고.

---

## 확인 필요 목록 (재확인 없이 단정 금지)

- Part PS(FPSO/FSRU 계열)와 구(舊) "Guidelines for Floating Offshore Facilities for LNG/LPG..." 독립 가이드라인의 현재 관계(통합/병존/폐지) — 정확한 최신 문서명·발행년 재확인 필요.
- Part GF(저인화점연료) 본문이 암모니아 추진 등 최신 연료를 완전 편입했는지 여부, 잠정지침(Interim Guidelines) 별도 존재 여부.
- Part C 및 CSR-B&T의 2026년 시점 정확한 최신 Amendment 번호·발효일(Corrigenda 반영 상태 포함).
- Part X 및 부속 "Guidance for the Approval and Type Approval of Materials and Equipment for Marine Use"의 정확한 최신판 발행일 — Guidelines(해설서) 2025.8판과 규칙 본문(Part X) 개정 시점이 다를 수 있음.
- **00-common-baseline.md §7 표 갱신 권고**: ClassNK 오프쇼어 란을 "Guidance for Offshore Structures 등"에서 "Part P(MODU)·Part PS(FPSO/FSRU)"로 구체화할 것 — 6개 선급 문서가 모두 완성된 후 일괄 반영이 합리적.

## 출처(1차 검증, 2026-07-20 WebSearch/WebFetch)

- [ClassNK – Technical Rules and Guidance (PDF)](https://www.classnk.com/hp/en/rules/tech_rules.aspx)
- [ClassNK – Rules & Guidance](https://www.classnk.or.jp/account/en/rules_guidance/index.html)
- [ClassNK – Comprehensive Revision of Part C of the NK Rules](https://www.classnk.or.jp/hp/en/activities/partc/)
- [ClassNK – Part CSR-B&T (rule requirements)](https://www.classnk.com/hp/en/activities/csrh/rule_requirements/)
- [ClassNK – Common Structural Rules for Bulk Carriers and Oil Tankers, Outline of Amendments (2024-03-08)](https://www.classnk.or.jp/hp/pdf/rules/amendments/e-Amendments/Outline/240308/24-1-06e_outline.pdf)
- [ClassNK – Rules for the Survey and Construction of Steel Ships, Part CSR-B&T (2024-03-08)](https://www.classnk.or.jp/hp/pdf/rules/amendments/e-Amendments/24.03.08/393_part_csr-bt_e_20240308.pdf)
- [ClassNK – IACS UR E26/27](https://www.classnk.or.jp/hp/en/activities/cybersecurity/ur-e26e27.html)
- [ClassNK – Guidelines for Cyber resilience of ships (2025-08)](https://www.classnk.or.jp/hp/pdf/activities/cybersecurity/gl_CyberResilienceofShips_202508e.pdf)
- [ClassNK – Guidelines for Cyber resilience of on-board systems and equipment (2025-08)](https://www.classnk.or.jp/hp/pdf/activities/cybersecurity/gl_cyber_resilience_of_onboard_systems_and_equipment_e202508.pdf)
- [ClassNK – UR E26 Rev.1 (2023-11)](https://www.classnk.or.jp/hp/pdf/info_service/iacs_ur_and_ui/ur_e26_rev.1_nov_2023_cr.pdf)
- [ClassNK – UR E27 Rev.1 (2023-09)](https://www.classnk.or.jp/hp/pdf/info_service/iacs_ur_and_ui/ur_e27_rev.1_sep_2023_cln.pdf)
- [ClassNK – Guidelines for Floating Offshore Facilities for LNG/LPG Production, Storage, Offloading and Regasification, 2nd Ed. (2015-12)](https://safety4sea.com/wp-content/uploads/2015/12/ClassNK-Guidelines-for-offshore-fasilities-ver.3-2015_12.pdf)
- [ClassNK – Part B, Rules for the Survey and Construction of Steel Ships (2022-06-30)](https://www.classnk.com/hp/pdf/rules/amendments/e-Amendments/22.06.30/380_part_b_e_20220630.pdf)
- [ClassNK – Part A General Rules (2011-11-01)](https://www.classnk.com/hp/pdf/rules/amendments/e-Amendments/11.11.01/380_part_a_e.pdf)
