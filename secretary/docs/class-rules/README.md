<!-- 6개 선급 규칙 문서의 인덱스이자 IACS UR/CSR·IMO 협약 연계 개요, 6개 파일 간 교차검증 결과를 담은 문서 -->

# 선급규칙(Class Rules) 문서 세트 — 인덱스 및 교차검증

- 문서번호: ARG-ENG-CR-README
- 작성: 이준서(lee-jun-seo)
- 기준일: 2026-07-20
- 범위: `secretary/agents/jung-man-ho/classification-rules/00-common-baseline.md`(이하 baseline, t1) + 개별 선급 6개 파일(ABS·DNV·LR·KR·BV·ClassNK, t2~t7, 모두 정만호 작성)을 검수하고, 선급별 카테고리·문서 구조를 한 곳에서 찾을 수 있도록 인덱스를 제공한다.
- 전제: 선급 규칙은 단일 위계 구조다 — IMO 협약(정부간 조약) → IACS UR/CSR(정회원 공통 최저기준, 완화 불가) → 6개 선급 자체 Rules(그 위에 고유 노테이션을 얹은 것). 이 문서의 인덱스와 교차검증은 이 위계가 6개 파일에서 일관되게 지켜졌는지를 기준으로 판단했다.

---

## 1. 선급별·카테고리별 인덱스

7개 카테고리는 baseline §5의 순서를 고정 기준으로 삼는다. 각 셀은 해당 선급의 대표 Part/Rule Note — 상세는 개별 파일 참조.

| # | 카테고리 | [ABS](ABS.md) | [DNV](DNV.md) | [LR](LR.md) | [KR](KR.md) | [BV](BV.md) | [ClassNK](ClassNK.md) |
|---|---|---|---|---|---|---|---|
| 1 | 선체구조 | MVR Part 3 + Part 5 | RU-SHIP Pt.3(+Pt.6 노테이션) | Part 3(General) + Part 4(선종별) | Part 3 + Part 4(+10·13·14·15) | NR467 Part B(+NR606) | Part C(+CSR-B&T) |
| 2 | 기관 | MVR Part 4 | RU-SHIP Pt.4(기계 챕터) | Part 5 | Part 5(+9) | NR467 Part C(기관부) | Part D(+Part GF) |
| 3 | 전기자동화 | MVR Part 4 Ch.8·9 | RU-SHIP Pt.4 Ch.8(+Pt.6 노테이션) | Part 6 Ch.1·2(+Part 7 DP/IBS) | Part 6(+GC-44-K·GC-28-K) | NR467 Part C(전기부)+NR659 | Part H+Part X |
| 4 | 재료용접 | MVR Part 2 | RU-SHIP Pt.2 | Part 2 | Part 2 | NR216(+NR467 Part A 인용) | Part K(재료)+Part M(용접) |
| 5 | 방화구명 | MVR Part4 Ch.7+Part5C+Part7 | RU-SHIP Pt.4 Ch.11(2027.1.1부 폐지 예정) | Part 6 Ch.4 | Part 8 | NR467 Part C(방화부) | Part R |
| 6 | 검사인증 | MVR Part 1+Part 7 | RU-SHIP Pt.1+Pt.7 | Part 1 Ch.1~3 | Part 1 | NR467 Part A | Part A+Part B |
| 7 | 오프쇼어 | Offshore Rules(2025.1 통합판) Pt.1/3/7A/7B/7C/8 | RU-OU + DNV-OS-* 시리즈 | LR-RU-003(세부 미확인) | 강선규칙 밖 별도 6종 시리즈(RB-02-E 등) | NR445 Pt.A/B/C+FPSO/FSRU/TLP 개별 Rule Note | Part P(MODU)+Part PS(FPSO/FSRU)+Part T |

카테고리 5·6·7은 6개 선급 모두 공통적으로 "선급 고유 조항보다 상위 규범(IMO 협약 또는 IACS UR D)이 실질 1차 소스"라는 baseline §5·§7 원칙을 따른다 — 이 3개 카테고리는 아래 §3에서 별도로 정리한다.

### 선급별 최상위 문서·문서번호

| 선급 | 최상위 상선 Rules | 오프쇼어 별도 Rules | 개별 파일 문서번호 |
|---|---|---|---|
| ABS | Rules for Building and Classing Marine Vessels(MVR, 2026년판) | Rules for Building and Classing Offshore Units(2025.1 통합판) | ARG-ENG-CR-01 |
| DNV | DNV Rules for Classification – Ships(RU-SHIP) | RU-OU(+ DNV-OS-* 참조표준) | ARG-ENG-CR-DNV |
| LR | Rules and Regulations for the Classification of Ships(LR-RU-001) | Rules and Regulations for the Classification of Offshore Units(LR-RU-003) | ARG-ENG-CR-LR |
| KR | 선급 및 강선규칙(Rules and Guidance for the Classification of Steel Ships) | Part 밖 별도 6종 시리즈 | ARG-ENG-CR-KR |
| BV | NR467(Rules for the classification of steel ships) | NR445(Rules for the Classification of Offshore Units) | ARG-ENG-CR-BV |
| ClassNK | Rules and Guidance for the Survey and Construction of Steel Ships(Part A~X) | Part P/PS/T | ARG-ENG-CR-NK |

---

## 2. IACS 공통규격(UR·CSR) 개요

baseline §2·§4 요약 — 상세 조항·최신 Rev.는 baseline과 IACS 원문 확인.

- **UR(Unified Requirement)**: IACS 정회원 12개사 공통 최저기준. 채택 후 통상 1년 내 각 선급 Rules에 의무 편입, **완화 금지(강화만 가능)** — "선급 간 눈치보기식 완화 경쟁(레이스 투 더 보텀)" 방지가 목적.
- **레터 시리즈**: S(선체강도)·M(기관)·E(전기, E26/E27 사이버복원력 포함)·W(재료용접)·F(방화, 제한적)·L(구획·복원성·건현)·Z(검사)·D(MODU, 오프쇼어 유일 정식 UR)·P(배관·압력용기).
- **CSR(Common Structural Rules, BC&OT)**: UR보다 강한 수준 — 벌크선(Lmax≥90m, 특수 벌크선 제외)·이중선체 유조선(L≥150m)에 대해 **선급 자구 수정 없이 그대로 편입**하는 단일 텍스트. 2015.7.1 계약분부터 적용, 현재 유효본은 CSR-01 Jan 2024 + Corrigenda 1(발효 2024.7.1). 즉 "적용 문턱(90m/150m, 2015.7.1)"과 "최신 개정판 발효일(2024.7.1)"은 서로 다른 축이므로 혼동하지 말 것.
- **적용 판단 원칙**: UR/CSR은 최저기준이고, 6개 선급 Rules는 그 위에 고유 노테이션·가이던스·소프트웨어 툴을 얹는다. 조항을 인용할 때는 항상 "① UR/CSR 공통부 → ② 선급 고유 부가요건" 순서로 구분해야 한다(baseline §1·§6).

---

## 3. IMO 협약(SOLAS/MARPOL 등) 연계 요약

baseline §3 요약 — 6개 선급이 공통으로 편입하는 국제법 프레임.

| 협약/코드 | 관련 카테고리 | 핵심 포인트 |
|---|---|---|
| SOLAS 1974(+의정서) | 선체구조·기관·방화구명 | Ch.Ⅱ-1(구조·구획·기계전기)·Ch.Ⅱ-2(방화)·Ch.Ⅲ(구명설비)·Ch.Ⅴ(항해안전) |
| MARPOL 73/78 Annex Ⅰ~Ⅵ | 기관 | Annex Ⅰ(이중선체 유조선)·Annex Ⅵ(NOx/SOx, EEDI/EEXI/CII) |
| Load Line Convention 1966+1988 의정서 | 선체구조 | 건현·예비부력 — UR L과 직결 |
| IGC Code / IGF Code | 기관 | LNG/LPG 화물·저인화점연료 추진 |
| FSS Code, FTP Code(MSC.307(88)), LSA Code | 방화구명 | 방화설비/재료 방화성능/구명설비 — **이 카테고리는 IACS UR F가 아니라 이 4개가 1차 소스** |
| 2011 ESP Code(A.1049(27)) | 검사인증 | 벌크선·유조선 강화검사프로그램, UR Z10 계열과 직결 |
| HSSC 가이드라인(A.1156(32)) | 검사인증 | 증서(선급증서·IOPP/IAPP 등) 통합 발급 체계 |
| MODU Code 2009(A.1023(26)) | 오프쇼어 | UR D와 짝을 이루는 국제법 근거, MODU 한정 |

**방화구명·오프쇼어 두 카테고리는 IACS 차원 통일요건이 구조적으로 얇다** — baseline §5가 명시한 원칙이며, 6개 선급 파일 전부가 이 원칙을 일관되게 반영했다(§4 교차검증 참조).

---

## 4. 교차검증 결과 — 오류·누락

6개 파일을 baseline과 대조하고, 서로 간의 진술이 물리량 아닌 "규제 사실"이라는 점에서 상호 모순 여부를 1차 검증 기준으로 삼았다. 아래는 확인된 항목이다.

### 4-1. [해결됨] UR E26/E27 발효일 — 6개 파일 간 날짜 불일치 → 2024.7.1로 확정·정정 완료

- (발견 당시) baseline §2와 이를 그대로 인용한 **DNV**·**LR**은 "신조 2028.7.1 계약분부터 의무"라 기술한 반면, **ABS**·**KR**·**ClassNK**는 독립 조사로 "**2024.7.1 이후 계약분부터**"라고 명시했다 — 같은 사실에 4년 차이 나는 정반대 진술.
- **확정**: IACS UR E26 Rev.1(2023.11 공표)·E27 Rev.1(2023.9 공표)는 **2024년 7월 1일 이후 건조계약 선박부터 강제 적용**이 맞다(ABS·KR·ClassNK가 정확). baseline의 "2028.7.1"은 오기였고 DNV·LR이 재검증 없이 전파한 것.
- **정정 완료**: baseline §2 · DNV.md · LR.md의 "2028.7.1"을 "2024.7.1"로 일괄 수정했다(지휘자 합성 단계). 6개 파일 전체가 이제 2024.7.1로 정합.
- **교훈**: 상위 규범(UR) 값을 "공통 상수"로 보고 재검증 없이 복사하면 상수 자체의 오기가 조용히 전파된다 — baseline을 참조하되 원출처를 별도 재조사한 3개 파일이 이 오류를 걸러냈다.

### 4-2. [경미] 문서번호 표기 규칙 불일치

- 6개 선급 파일의 문서번호는 baseline이 정한 규칙 없이 각자 부여됐는데, DNV(`ARG-ENG-CR-DNV`)·LR(`ARG-ENG-CR-LR`)·KR(`ARG-ENG-CR-KR`)·BV(`ARG-ENG-CR-BV`) 4개는 "선급 코드"를 그대로 쓴 반면, **ABS는 `ARG-ENG-CR-01`**(순번식)로, **ClassNK는 `ARG-ENG-CR-NK`**(파일명 ClassNK와 다른 축약형)로 벗어나 있다.
- 실무 영향은 크지 않지만, 문서 검색·인용 시 혼란을 줄 수 있다 — 다음 개정 때 `ARG-ENG-CR-ABS`, `ARG-ENG-CR-CLASSNK`로 통일 권고.

### 4-3. [경미] baseline §7 표의 ClassNK 행이 ClassNK.md 자체 조사 결과와 불일치

- baseline §7은 ClassNK 최상위 문서를 "Rules and Guidance for the Survey and Construction of Steel Ships **(Part A~N)**"으로, 오프쇼어 문서를 "Guidance for Offshore Structures 등"으로 적었다.
- 그러나 ClassNK.md 자체 조사로는 Part 레터가 N을 넘어 **Part P·R·T·X**까지 실존하며, 오프쇼어는 가이던스가 아니라 **Part P(MODU)·Part PS(FPSO/FSRU)** 규칙 본문 체계다. ClassNK.md도 이 괴리를 스스로 "확인 필요 목록"에 남기며 baseline 갱신을 권고했다.
- **조치 권고**: baseline §7 ClassNK 행을 "Part A~X" 및 "Part P(MODU)/Part PS(FPSO·FSRU)"로 갱신.

### 4-4. [경미] DNV 오프쇼어 최상위 문서 위계가 baseline 표현보다 정밀함

- baseline §7은 DNV 오프쇼어 문서를 "DNV Offshore Standards(DNV-OS-*)·Service Specifications"로 적어, 마치 DNV-OS-*가 최상위 규칙인 것처럼 읽힌다.
- DNV.md 자체 조사로는 **RU-OU(Rules for Classification, Offshore Units)가 실제 최상위 클래스 규칙**이고 DNV-OS-* 시리즈는 그 안에서 인용되는 **참조표준(reference standard)**이다 — 위계가 한 단계 다르다. 오류는 아니지만 baseline 표현이 단순화돼 있어, 실무에서 "DNV-OS 번호만 찾으면 된다"고 오해할 여지가 있다.

### 4-5. [경미] 파일 헤더 한글 주석 누락

- 프로젝트 컨벤션상 새 파일 첫 줄에 한 줄 한글 역할 주석을 붙이도록 돼 있다. DNV·KR·BV·ClassNK 4개 파일은 이를 준수했으나, **ABS.md·LR.md 두 파일은 첫 줄이 바로 `# 제목`으로 시작**해 주석이 없다.
- 실무 영향은 없으나(문서 성격상 제목 자체가 이미 역할을 설명) 6개 파일 세트 안에서 형식 일관성이 깨진다.

### 4-6. [정보성] 카테고리 순서·구조 자체는 6개 파일 모두 완전히 일관됨

- 7개 카테고리(선체구조→기관→전기자동화→재료용접→방화구명→검사인증→오프쇼어)의 순서, CSR 적용 문턱(BC≥90m/OT≥150m, 2015.7.1~), UR D(MODU 한정)·오프쇼어 공백지대 원칙, 방화구명 카테고리의 "IMO 협약 1차 소스" 원칙은 6개 파일 전체가 예외 없이 동일하게 적용했다 — baseline §6 편입 원칙(① UR/CSR 공통부 → ② 선급 고유 부가요건)이 실제로 잘 지켜졌다.
- DNV.md가 단독으로 발견한 "2026판(2027.1.1 발효)에서 DNV 자체 방화 class rule 폐지, SOLAS/FSS/FTP/LSA 체계로 완전 이관" 흐름은 다른 5개 선급 파일에서는 조사되지 않았다 — 같은 흐름이 타 선급에도 있는지는 후속 확인 대상으로 남긴다(현 시점 오류는 아님, 조사 범위 밖).

---

## 5. 남은 확인 필요 항목 (6개 파일에서 이미 자체 표시된 것 취합)

- DNV: Pt.4 기계 챕터 정확한 번호, RU-OU Part 번호 체계 전체 목록.
- ABS: CSR ABS 내부 Part 번호, EEDI/EEXI/CII 대응 문서번호, Offshore Rules Part 4~6 챕터 배정.
- LR: Part 5(기관)·Part 7(기타선종) 세부 챕터, LR-RU-003(오프쇼어) Part 구조 전체.
- KR: Part 1·2·4~10 정확한 RA 문서번호(현재 패턴 추정).
- BV: NR467 Part B/C 최신판(2026.1) Chapter 번호, FPSO/FSRU 전용 Rule Note 번호.
- ClassNK: Part PS와 구 독립 가이드라인의 통합/병존 관계, Part GF의 암모니아 연료 편입 여부.

이 항목들은 실제 설계 적용 전 원문(각 선급 Rule Manager/RulesExplorer/Regs4ships) 재확인이 필요하다는 뜻이며, 이번 인덱스·교차검증의 오류로 분류하지는 않았다.

---

## 출처

- 개별 근거는 각 선급 파일(ABS.md·DNV.md·LR.md·KR.md·BV.md·ClassNK.md) 말미 출처 목록 참조.
- 공통 프레임 출처는 `secretary/agents/jung-man-ho/classification-rules/00-common-baseline.md` 말미 참조.
