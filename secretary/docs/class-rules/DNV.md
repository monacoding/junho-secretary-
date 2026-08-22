<!-- DNV Rules for Classification(RU-SHIP/RU-OU) 7개 카테고리 Part→Chapter→Section 상세 매핑 문서 -->

# DNV Rules for Classification — 7개 카테고리 상세 매핑

- 문서번호: ARG-ENG-CR-DNV
- 작성: 정만호(jung-man-ho)
- 기준일: 2026-07-20 (engineer-rules 지식 + WebSearch 교차검증. Chapter 단위 구조는 검색 스니펫으로 재확인했으나 Section 세부 번호·정확한 계수표는 원문 재확인 필요 — 항목마다 확인 상태를 표기했다)
- 기준판: DNV Rules for Classification – Ships(RU-SHIP), 최신 정기개정판은 **July 2026 edition**(2027.1.1 발효 예정), 그 직전 유효판은 **July 2025 edition**(2026.1.1 발효). 계약 시점 기준 어느 판이 적용되는지 반드시 확인할 것.
- 상위 문서: [[00-common-baseline]](../../agents/jung-man-ho/classification-rules/00-common-baseline.md) — IACS UR/CSR·IMO 공통 프레임과 §5 카테고리×UR 매핑표를 그대로 전제한다. 본 문서는 그 위에 **DNV 고유 Part/Chapter/Section 구조·기준값·판정식**을 얹는다.
- 이번 개정에서 바로잡은 사항(구판 대비): ① Pt.4 배관계통은 **Ch.2가 아니라 Ch.6**이 맞다(GlobalSpec/dokumen.tips 교차확인) — 구판의 "Pt.4 Ch.2 Piping systems" 서술은 오기였다. ② RU-OU는 RU-SHIP처럼 **Pt.1~ 단일 Part 체계가 아니라, DNV-RU-OU-0101/0102/0375/0512/0571 등 유닛 유형별 개별 문서군**이다 — 구판이 "RU-OU + DNV-OS-* 시리즈"라고 뭉뚱그린 것은 위계 표현이 부정확했다(§7에서 상세 정정).

---

## 문서 체계 개관

- **RU-SHIP**: 상선 전반. Pt.1(General regulations)~Pt.7(Fleet in service)로 구성. Pt.3(Hull)·Pt.4(Systems and components)가 구조·의장의 본체.
- **RU-OU**: 해양구조물 전용. RU-SHIP과 달리 **단일 Part 체계가 아니라 유닛 유형·서비스별 개별 문서(DNV-RU-OU-nnnn)**로 발행된다 — 예: 0101(Offshore drilling and support units), 0102(Floating production, storage and loading units), 0375(Diving systems), 0512(Floating wind turbine installations), 0571(Floating infrastructure installations). 각 문서 안에서 다시 Part/Chapter로 세분.
- **CSR-BC&OT**: 벌크선(Lmax≥90m)·이중선체 유조선(L≥150m)은 Pt.3 대신 IACS 공통구조규칙(Part 1 공통 + Part 2 선종별)이 우선 적용 — §8에서 별도 상세.
- 개정 주기: DNV는 **연 1회(매년 7월) 정기개정**을 발행하고, 통상 그 다음 해 1월 1일 발효 — "어느 판을 적용할지"는 신조 계약일이 기준이다.

### RU-SHIP Pt.1~7 전체 개관

| Part | 명칭 | 본 문서 대응 카테고리 |
|---|---|---|
| Pt.1 | General regulations | §6 검사인증(총괄 규정부) |
| Pt.2 | Materials and Welding | §4 재료용접 |
| Pt.3 | Hull | §1 선체구조 |
| Pt.4 | Systems and Components | §2 기관, §3 전기자동화(Ch.8), §5 방화(Ch.11, 2027년부 이관) |
| Pt.5 | Ship types(선종별 추가요건 — 탱커·가스운반선·컨테이너선 등) | 선종별 부가요건(§2 친환경연료 연계 등), 본 문서에서는 카테고리 횡단이라 별도 절 미배정 — 프로젝트 선종 확정 시 해당 Pt.5 챕터 별도 확인 필요(확인 필요) |
| Pt.6 | Additional class notations | §1(직접해석 노테이션), §3(사이버·데이터 노테이션) |
| Pt.7 | Fleet in service | §6 검사인증(재적선 검사부) |

Pt.5(선종별)는 7개 카테고리 어느 하나에 딱 들어맞지 않고 선종마다(탱커·가스운반선·컨테이너선·여객선 등) 개별 챕터로 존재 — 이번 매핑에서는 프로젝트 선종이 확정된 뒤 해당 Pt.5 챕터를 카테고리별로 추가 대조하는 방식을 권고한다.

---

## 1. 선체구조 — RU-SHIP Pt.3 Hull (+ Pt.6 직접해석 노테이션)

### 1-1. Pt.3 Ch.1~3 — 총괄원칙·일반배치·구조설계원칙

- **[적용범위]** Pt.3 Ch.1(Hull structural design, general)은 Pt.3 전체에 적용되는 총괄 원칙 챕터로, 설계수명(design life) 개념과 직접강도계산·피로관리·좌굴관리의 상호관계를 규정한다. Ch.2(General arrangement design)는 격벽배치 등 일반배치, Ch.3(Structural design principles)은 부재설계 기본원칙(하중전달경로·연속성 등)을 다룬다.
- **[핵심요구사항]** 설계수명은 원칙적으로 **최소 25년**을 적용(Ch.1 확인). 전체 구조평가는 ① 국부/전체 항복(yielding), ② 좌굴(Ch.8), ③ 피로(Ch.9)의 3단 체계로 구성되며, Ch.1에서 이 3단 체계 적용순서와 상호 참조관계를 규정한다.
- **[기준값·판정식·설계식]** Ch.1 자체는 산식보다 원칙 규정 위주 — 실제 산정식은 Ch.4(하중)·Ch.5(종강도)·Ch.6(국부치수)·Ch.8(좌굴)·Ch.9(피로)에 위치.
- **[IACS UR/SOLAS/MARPOL 연계]** 설계수명 25년은 IACS UR S 시리즈의 표준 전제와 일치 — CSR-BC&OT도 동일하게 25년을 기본 설계수명으로 채택(§8).
- **[검사 리스크·체크포인트]** 설계수명을 25년보다 짧게(또는 길게) 설정하는 특수계약 시, 하중조합·피로계수가 전부 재산정돼야 함 — 초기 설계 스펙 확정 단계에서 반드시 명시할 것.

### 1-2. Pt.3 Ch.4 — Loads(하중)

- **[적용범위]** 선체거더하중·외부(파랑)압력·내부(화물·탱크)압력 전체. 종강도(Ch.5)·국부치수(Ch.6)·좌굴(Ch.8)·피로(Ch.9) 산정의 입력값을 여기서 전부 정의한다.
- **[핵심요구사항]** 정수중하중(Still water)과 파랑하중(Wave-induced)을 구분 산정하고, 피로평가용으로는 정적+동적(S+D) 하중조합을, 극한강도평가용으로는 부분안전계수(Partial Safety Factor, PSF)를 적용한 조합하중을 별도로 산정한다.
- **[기준값·판정식·설계식]**
  - **수직파랑굽힘모멘트(IACS UR S11 공통식, 전 선급 동일)**:
    - 호깅(Hogging): `Mwv,hog = +190·Cw·L²·B·Cb ×10⁻³ [kNm]`
    - 새깅(Sagging): `Mwv,sag = −110·Cw·L²·B·(Cb+0.7) ×10⁻³ [kNm]`
    - 여기서 L=규칙선장(m), B=폭(m), Cb=방형계수(≥0.6 하한 적용), Cw=파랑계수(L의 함수, UR S11 표에 규정).
  - 정수중굽힘모멘트(M_sw)는 프로젝트 로딩매뉴얼/적하계산기 기준이며, UR S11이 정하는 표준값을 하한으로 준용.
  - 설계(총) 수직굽힘모멘트: `M = M_sw + Mwv` — 이 값이 Ch.5 단면계수 산정의 입력.
- **[IACS UR/SOLAS/MARPOL 연계]** 위 파랑굽힘모멘트 산식은 **UR S11**(Rev.10, 2020 기준 확인)에서 온 것으로, DNV·ABS·LR·KR·BV·ClassNK 6개 선급이 동일 산식을 쓴다 — "선급 고유 차이"가 없는 대표적 공통부. Load Line 1966/88 협약의 건현 산정과도 연동(하중점 결정).
- **[검사 리스크·체크포인트]** Cw·L·Cb 값 자체는 UR S11 원문 표로 재확인해야 함(선형별 변형 있음) — 여기 제시한 것은 계수의 "형태"이지 특정 프로젝트 대입값이 아니다. 신조 계약 시 정확한 선장 정의(Rule Length L vs LOA)를 혼동하지 말 것.

### 1-3. Pt.3 Ch.5 — Hull girder strength(종강도)

- **[적용범위]** 선체거더의 전체 굽힘·전단강도 평가 — 항복(Yielding) 검토와 극한강도(Ultimate strength) 검토 2단계.
- **[핵심요구사항]** 미드십 단면에서 요구 단면계수(Zmin) 이상을 확보해야 하며, 최근판은 극한강도 검토에 **부분안전계수(PSF) 방법**을 적용해 정하중·동하중 불확실성을 개별 계수로 반영한다(검색 확인 — 과거의 단순 허용응력법에서 PSF 기반 극한강도 판정으로 이행).
- **[기준값·판정식·설계식]**
  - 항복 검토(일반식 형태): `Z_R,min = M / σ_perm` — M은 Ch.4 산출 설계굽힘모멘트, σ_perm은 허용굽힘응력. 고장력강 적용 시 재료계수 k(AH32≈0.78, AH36≈0.72, AH40≈0.68 등 통상값)로 σ_perm이 보정된다 — **정확한 σ_perm 수치·최신판 표는 원문 재확인 필요**(확인 필요).
  - 극한강도(PSF 방법): 붕괴모멘트(Mu, 좌굴·소성붕괴 고려)와 계수화된 설계하중을 비교하는 형태 — 정확한 안전계수 세트는 원문 재확인 필요(확인 필요).
- **[IACS UR/SOLAS/MARPOL 연계]** **UR S11**(종강도 산정)·**UR S7**(단면계수·관성모멘트 계산방법) 전체가 Pt.3 Ch.5의 최저기준선. CSR 적용 대상(BC≥90m/OT≥150m)은 Ch.5 대신 CSR Part 1의 자체 종강도 요건이 우선(§8).
- **[검사 리스크·체크포인트]** 극한강도 검토가 최근 개정에서 계속 강화되는 추세 — 노후선 강도평가(중간검사·특별검사 시 두께계측 결과 반영) 시 최신판 극한강도 기준으로 재평가하면 과거 신조 시점보다 여유율이 줄어들 수 있음. 판(edition) 차이를 명확히 표기할 것.

### 1-4. Pt.3 Ch.6 — Hull local scantling(국부 부재치수)

- **[적용범위]** 판(plating)·보강재(stiffener)·1차지지부재(Primary Supporting Member, PSM)의 국부 치수 — 선체 전장에 걸쳐 적용.
- **[핵심요구사항]** 순치수(Net scantling) 개념 적용 — 설계압력에 대해 필요한 **순두께(t_net)**를 먼저 산정하고, 여기에 **부식여유(corrosion addition, t_corr)**를 더해 총두께(gross thickness)를 정한다.
- **[기준값·판정식·설계식]**
  - 기본식: `t_gross = t_net,req + t_corr`
  - 부식여유는 Ch.6 Sec.3 Table 1에 부재 위치·화물종류별로 규정되며(검색 확인), **적용 부식여유의 절반씩을 부재 양면에서 차감**하는 것이 원칙(한쪽만 부식환경에 노출되는 부재는 예외).
  - 절대 최소두께(하한) 규정이 별도로 존재 — 정확한 계수식(예 구판 클래식 Pt.3 Ch.1 계열의 `t_min ≈ (5.5+0.02L)·√k` mm류 공식)은 세대교체된 최신 RU-SHIP판에서 그대로 쓰이는지 확인되지 않음(확인 필요 — 원문 Sec 대조 필수).
- **[IACS UR/SOLAS/MARPOL 연계]** **UR S6**(강재등급·부식여유 관련), **UR S31**(피팅·거싯 등 국부보강) 계열이 최저기준선.
- **[검사 리스크·체크포인트]** 두께계측(Ch.6 Table 1 부식여유 기준)은 검사인증 카테고리(§6)의 정기/중간검사와 직결 — 실측 두께가 `t_net,req`를 밑돌면 즉시 보수·교체 대상. 신조 설계 시 부식여유를 과소 산정하면 운항 중 두께계측에서 조기 재도장/보수 비용이 급증.

### 1-5. Pt.3 Ch.7 — Finite element analysis(직접강도해석)

- **[적용범위]** 화물창 구조·주요 1차지지부재의 유한요소해석(FEM) 절차 — 특정 선종·크기(대형 컨테이너선·벌크선·유조선 등) 이상에서 의무화.
- **[핵심요구사항]** 하중케이스 조합·경계조건·메시 크기 기준을 규정하고, 산출된 응력은 Ch.8(좌굴)·Ch.9(피로) 판정기준으로 별도 검증해야 한다 — Ch.7 자체는 "해석절차"이지 최종 합격기준이 아니다.
- **[기준값·판정식·설계식]** 요소응력 결과에 대한 항복판정은 Ch.5/Ch.6 허용응력, 좌굴판정은 Ch.8 η_all, 피로판정은 Ch.9 누적손상도를 각각 적용 — Ch.7만으로 완결되지 않는 교차참조 구조.
- **[IACS UR/SOLAS/MARPOL 연계]** IACS 차원의 FEM 해석절차 통일요건은 제한적 — 각 선급 고유 가이던스(DNV는 Pt.6 직접해석 노테이션)가 실질적 세부기준.
- **[검사 리스크·체크포인트]** Pt.6 직접해석 노테이션은 최근판에서 계산범위가 축소 조정됐다는 공지가 확인됨 — 과거 프로젝트의 FEM 스코프를 그대로 답습하면 최신판 요구범위와 어긋날 수 있어 스코프 확정 전 최신 Pt.6 목차 대조 필요.

### 1-6. Pt.3 Ch.8 — Buckling(좌굴)

- **[적용범위]** 판·보강재/보강판넬, 지주(strut)·필러(pillar)·크로스타이, 파형격벽(corrugated bulkhead, 코러게이션 각도 45~55° 범위 포함) 전체 좌굴평가.
- **[핵심요구사항]** 세장비(slenderness) 요건을 만족한 후, 이용률(usage factor) η를 산정해 **허용이용률 η_all** 이하인지 판정하는 방식(Ch.8 Sec 구성: General → Slenderness requirements → Buckling criteria).
- **[기준값·판정식·설계식]**
  - 판정식: `η = σ_actual(또는 조합응력) / σ_cr ≤ η_all`
  - **허용이용률 η_all은 Table 3에 하중조합·인수기준(Acceptance Criteria) AC-I/AC-II/AC-III 별로 표로 규정**되며, 하중케이스(S=정하중, S+D=정+동하중, A=사고, T=시험) 조합에 따라 값이 달라진다(검색으로 표 존재·구성방식 확인). **표의 정확한 η_all 수치는 최신판 원문 재확인 필요**(확인 필요 — 과거 CSR·클래식 Pt.3에서 통상 AC-I가 가장 엄격했다는 경향은 있으나 확정값 인용 금지).
  - 2026판(2027.1.1 발효) 변경사항: 플랫바 스티프너 치수 완화, L/T형강 플랜지폭 20% 저감 반영(§ 개관에서 확인) — 좌굴 여유율에 영향을 줄 수 있는 실무상 중요 변경.
- **[IACS UR/SOLAS/MARPOL 연계]** IACS 차원의 좌굴 통일요건은 CSR-BC&OT 내 자체 좌굴 Chapter(Part 1)로 조화됐고, 비CSR 선종은 각 선급 고유 buckling chapter(DNV는 Pt.3 Ch.8)가 실질기준 — UR S 시리즈가 최소 골격을 제공.
- **[검사 리스크·체크포인트]** 2026판 치수완화는 "요구치수 축소"이므로, 이미 건조계약된 프로젝트가 신구판을 혼용하면 부재 리스트에 정합성 오류가 생길 수 있음 — 판 전환 시점에 좌굴평가 전체를 재구동할 것.

### 1-7. Pt.3 Ch.9 — Fatigue(피로강도평가)

- **[적용범위]** 용접이음부 등 응력집중부의 피로수명 평가 — 특히 종강도 구조의 필렛/버트 용접부, 브래킷 토(toe) 등.
- **[핵심요구사항]** 선박 설계수명(원칙 25년, §1-1) 동안의 누적손상도가 허용치 이내여야 한다. 누적손상은 선형손상누적법칙(Palmgren-Miner rule)을 S-N 곡선과 결합해 산정.
- **[기준값·판정식·설계식]**
  - S-N 곡선: `log N = log ā − m·log Δσ` — N=파단까지 응력사이클 수, Δσ=응력범위, ā·m=이음부 상세(용접부 형상·표면상태·환경)별 계수(검색 확인, 정확한 이음부 분류별 ā/m 표는 원문 재확인 필요).
  - 누적손상도 판정: `D = Σ(n_i/N_i) ≤ 1.0`(기본 인수기준) — 접근이 어렵거나 중요도가 높은 상세는 설계여유(추가 안전계수)를 얹는 관행이 있으나, RU-SHIP Pt.3 Ch.9 자체의 정확한 여유계수 체계는 확인되지 않음(확인 필요 — DNV-RP-C203의 Design Fatigue Factor 개념은 오프쇼어 강구조물 기준이며 선체 Pt.3 Ch.9에 그대로의 수치로 적용되는지는 별도 확인 필요).
- **[IACS UR/SOLAS/MARPOL 연계]** IACS 차원 피로 통일요건은 CSR-BC&OT 내 자체 피로 Chapter로 정형화돼 있고, 비CSR 선종은 각 선급 고유 피로챕터(DNV Ch.9)가 실질기준.
- **[검사 리스크·체크포인트]** 피로평가는 설계단계 계산과 실제 운항 시 파랑환경(항로) 괴리가 클 수 있음 — 특정 항로(폭풍해역 상시운항 등) 계약이면 표준 산란도(scatter diagram) 대신 항로별 데이터 적용 여부를 발주 초기에 협의할 것.

---

## 2. 기관 — RU-SHIP Pt.4 Systems and Components(기계 관련 챕터)

### 2-1. Pt.4 Ch.3 — Combustion engines(내연기관·왕복동기관/터빈)

- **[적용범위]** 왕복동 내연기관(주기관·발전기관) 및 터빈 형식승인·설계·시험(검색으로 "Reciprocating internal combustion engines" 확인).
- **[핵심요구사항]** 실린더압력·크랭크축 강도계산, 과속방지장치, 시운전(육상+해상시운전) 요건, 배기가스 배출기준(NOx Tier) 연동.
- **[기준값·판정식·설계식]** 크랭크축 최소직경 등은 IACS **UR M53(크랭크축 강도)** 산정식을 준용 — 정확한 계수는 UR M53 원문 재확인 필요(확인 필요).
- **[IACS UR/SOLAS/MARPOL 연계]** **UR M**(M53 크랭크축 등) + **MARPOL Annex Ⅵ**(NOx Tier Ⅱ/Ⅲ, EEDI/EEXI/CII)와 직결.
- **[검사 리스크·체크포인트]** 해상시운전 시 과속시험·비상정지시험 결과가 형식승인 성적서와 어긋나면 재시운전 요구 — 육상시운전 성적서와 탑재 후 조건(축계정렬 등) 차이를 사전 점검할 것.

### 2-2. Pt.4 Ch.5 — Rotating machinery, driven units(프로펠러·워터젯·포드/기어드 스러스터)

- **[적용범위]** 피구동 회전기계 — 프로펠러, 워터젯, 포드추진기(azipod 등)·기어드 스러스터.
- **[핵심요구사항]** 프로펠러 강도(캐비테이션·피로 고려), 축계 정렬·비틀림진동 해석, 스러스터 하중전달 구조 평가.
- **[기준값·판정식·설계식]** 2026판 변경사항으로 **프로펠러 평가법 개정, 스러스터 요건 명확화, 워터젯 규칙 전면개정**이 확인됨 — 신구판 전환 프로젝트는 프로펠러 강도평가를 재구동해야 할 가능성이 있다(확인 필요 — 구체 산식은 최신판 원문 대조).
- **[IACS UR/SOLAS/MARPOL 연계]** **UR M**(축계·프로펠러 관련) 흡수.
- **[검사 리스크·체크포인트]** 프로펠러 평가법 개정 시점과 신조 계약일이 걸쳐있는 프로젝트는 어느 판을 적용받는지 반드시 조선소-선급 간 사전 협의(RCD, Rule Change Date 확인).

### 2-3. Pt.4 Ch.6 — Piping systems(배관계통)

- **[적용범위]** 화물·연료·빌지/밸러스트·증기 등 전 배관계통(**구판에서 Ch.2로 오기했던 부분 — Ch.6이 맞음**).
- **[핵심요구사항]** 배관재료·압력등급 분류, 내압시험, 밸브·피팅 형식승인, 이중배관(친환경연료 계통) 요건.
- **[기준값·판정식·설계식]** 배관 최소두께는 설계압력·재료허용응력·부식여유의 함수(`t = P·D/(2·σ_perm) + 부식여유` 형태의 일반 압력배관 공식) — 정확한 DNV 자체 계수는 원문 재확인 필요(확인 필요).
- **[IACS UR/SOLAS/MARPOL 연계]** **UR P**(배관·압력용기) 시리즈 전체가 최저기준선. 압력용기는 Ch.6 인접 챕터에서 함께 규정.
- **[검사 리스크·체크포인트]** LNG/메탄올/암모니아 등 친환경연료 배관은 Ch.6 본문 외에 **IGF Code**(저인화점연료) 대응 별도 요건이 추가 적용되므로, 일반 배관과 별도 검토 트랙으로 관리할 것.

### 2-4. 조타장치·무인기관실(자동화 경계)

- **[적용범위]** 조타장치 동력계통(주/보조), 무인기관실 자동화(§3과 경계 접함).
- **[핵심요구사항]** 조타장치 이중화(주+보조), 조타실패시 대응절차, 무인기관실 화재·침수 감지 자동화 연동.
- **[기준값·판정식·설계식]** 조타장치 토크 용량은 최대타각·최대속력 조건에서 규정 시간 내 전타 가능 여부로 판정(UR M42 산식 형태) — 정확한 시간·계수는 원문 재확인 필요(확인 필요).
- **[IACS UR/SOLAS/MARPOL 연계]** **UR M42(조타장치)**, SOLAS Ⅱ-1 Part C(기관)·Part D(전기)와 연동.
- **[검사 리스크·체크포인트]** 무인기관실 자동화는 기계(본 카테고리)와 전기자동화(§3) 두 카테고리에 걸쳐 있어, 통합제어계통 관점의 단일 검토가 필요 — 두 챕터를 따로 검토하면 인터페이스 누락 위험.

### 2-5. 압력용기(Pressure vessels, Ch.6 인접 챕터)

- **[적용범위]** 보일러·열교환기·공기탱크 등 압력용기 전반 — Ch.6 배관계통과 밀접히 연동되나 별도 세부요건을 가진다.
- **[핵심요구사항]** 설계압력·설계온도에 따른 재료선정, 내압시험(수압시험) 압력 배수, 안전밸브 용량 산정.
- **[기준값·판정식·설계식]** 수압시험압력은 통상 설계압력의 1.5배(관행적 배수, 정확한 DNV 자체 배수는 원문 재확인 필요) — 안전밸브 분출용량은 최대증기발생량/최대유입유량 기준으로 산정(확인 필요).
- **[IACS UR/SOLAS/MARPOL 연계]** **UR P**(배관·압력용기) 시리즈가 최저기준선.
- **[검사 리스크·체크포인트]** 압력용기는 정기검사 시 내부검사(internal examination)가 별도로 요구되는 경우가 많음 — 접근이 어려운 위치에 설치하면 향후 정기검사 시 개방·비계 설치 비용이 커짐, 배치설계 단계에서 접근성을 미리 반영할 것.

---

## 3. 전기자동화 — RU-SHIP Pt.4 Ch.8 Electrical Installations (+ Pt.6 데이터/사이버 노테이션)

### 3-1. Pt.4 Ch.8 — Electrical installations

- **[적용범위]** 발전·배전·케이블·제어계통 전반, 위험구역(폭발위험) 전기설비 포함.
- **[핵심요구사항]** 발전기 용량 여유(주 발전기 1대 정지 시에도 필수부하 운전 가능), 케이블 방화등급·경로 이격, 배전반 단락용량, IEC 60092 시리즈 참조인용 설계.
- **[기준값·판정식·설계식]** 케이블 허용전류·전압강하 산정은 IEC 60092-352 등 참조표준의 표를 그대로 인용하는 구조 — DNV 자체 독자 산식보다는 참조표준 적합성 확인이 핵심(확인 필요 — 최신판 참조표준 버전).
- **[IACS UR/SOLAS/MARPOL 연계]** **UR E** 전반(E10 IEC 적합성 등)이 최저기준선. SOLAS Ⅱ-1 Part D(전기)·Part E(추가 요건, 특정 선종)와 직결.
- **[검사 리스크·체크포인트]** 위험구역 전기설비(방폭) 인증서와 선급 도면 승인 간 정합성 불일치가 검사 시 지적사항으로 흔함 — 기자재 형식승인서(Type Approval Certificate) 유효기간을 신조 인도 시점까지 재확인할 것.

| Ch.8 세부 분야(대표) | 핵심 검토 포인트 |
|---|---|
| 발전·배전 | 발전기 병렬운전 시 부하분담, 단락전류 계산 |
| 케이블 | 방화등급별 경로 이격, 다발(bunch) 감쇄계수 적용 허용전류 |
| 위험구역(폭발위험) | Zone 0/1/2 구분, 방폭기자재 등급(Ex d/Ex e/Ex n 등) |
| 비상전원 | 비상발전기 자동기동시간, 비상배전반 독립성 |

(Ch.8 세부 Section 번호 자체는 원문 목차 재확인 필요 — 위 표는 통상적 검토항목 분류이며 DNV 고유 Section 번호를 확정한 것은 아니다, 확인 필요.)

### 3-2. 사이버보안·데이터기반 노테이션 (Pt.6 해당 노테이션)

- **[적용범위]** 컴퓨터기반시스템(CBS) 전주기 사이버리스크 관리, NAUTConnect 등 데이터 기반 항해계통 노테이션(2022판 이후 도입).
- **[핵심요구사항]** 설계~운항 전주기에 걸친 사이버리스크 분석, 온보드 네트워크 세그멘테이션, 원격접속 통제.
- **[기준값·판정식·설계식]** 정성적 리스크평가체계(정량 산식 없음) — 노테이션 취득을 위한 문서화·검증 절차가 핵심 산출물.
- **[IACS UR/SOLAS/MARPOL 연계]** **UR E26(선박 전체 사이버복원력)·UR E27(탑재 시스템/장비 요건)** — 2024.7.1 이후 계약 신조부터 의무 적용(baseline §2에서 6개 선급 교차검증으로 확정된 날짜, 과거 "2028.7.1"은 오기였음). SOLAS Ⅱ-1 Part D/E와 연동.
- **[검사 리스크·체크포인트]** E26/E27은 비교적 신규 요건이라 조선소 설계팀의 문서화 관행이 아직 성숙하지 않은 경우가 많음 — 인도 임박 시점에 몰아서 대응하면 지연 리스크가 큼, 초기설계 단계부터 사이버리스크평가서 초안을 병행 작성할 것.

---

## 4. 재료용접 — RU-SHIP Pt.2 Materials and Welding

### 4-1. Pt.2 Ch.1 — General requirements for materials and fabrication

- **[적용범위]** 재료·제조사 승인 일반요건(화학성분·열처리·제조사 형식승인).
- **[핵심요구사항]** 제조사 승인(Approval of Manufacturer), 재료증명서(Mill certificate) 발급체계, 시험편 채취 기준.
- **[기준값·판정식·설계식]** 정량 산식보다 절차·시험규격(인장시험·충격시험 조건) 위주.
- **[IACS UR/SOLAS/MARPOL 연계]** **UR W** 전체가 최저기준선(제조사 승인 절차 포함).
- **[검사 리스크·체크포인트]** 제조사 승인이 만료된 밀에서 자재를 조달하면 자재입고 검사에서 반려 — 조달 계약 전 승인 유효기간 확인 필수.

### 4-2. Pt.2 Ch.2 — Metallic materials

- **[적용범위]** 압연강재(선체구조용 일반강·고장력강)·관재·단조품·주조품·비철금속(알루미늄 등).
- **[핵심요구사항]** 선체구조용 고장력강 등급(AH32/AH36/AH40, DH/EH/FH 계열) 항복강도·충격인성 기준, 두께에 따른 등급 상향 요구(두꺼운 부재일수록 취성파괴 방지 위해 고인성 등급 요구).
- **[기준값·판정식·설계식]** 재료계수 k(σ_perm 보정에 쓰이는 값, §1-3 참조): 일반강 k=1.0, AH32 k≈0.78, AH36 k≈0.72(통상 인용값) — **정확한 최신판 수치는 Pt.2 Ch.2 원문 표로 재확인 필요**(확인 필요).

| 강재등급(대표) | 항복강도(통상) | 적용 경향 |
|---|---|---|
| A/B/D/E(일반강) | 235 N/mm² | 저응력 국부구조 |
| AH32/DH32/EH32/FH32 | 315 N/mm² | 중간 응력수준 종강도 부재 |
| AH36/DH36/EH36/FH36 | 355 N/mm² | 고응력 종강도 부재(상갑판·선저외판 등) |
| AH40/DH40/EH40/FH40 | 390 N/mm² | 초대형선 등 최고응력 부재 |

(등급 뒤 A/D/E/F는 충격인성 시험온도 구분 — 저온 사용·후육부재일수록 인성등급이 높은 D/E/F 계열 요구. 정확한 두께 구간별 등급 매트릭스는 Pt.2 Ch.2 원문 재확인 필요, 확인 필요.)
- **[IACS UR/SOLAS/MARPOL 연계]** **UR S6**(강재등급 선정, 두께·응력수준에 따른 필요등급), **UR W11**(강재 제조·시험) 전체 흡수.
- **[검사 리스크·체크포인트]** 두께가 두꺼운 종강도 부재(상갑판·선저외판 등)에 등급이 낮은 강재를 잘못 배정하면 저온취성파괴 리스크 — 강재배치도(Steel arrangement plan) 승인 단계에서 등급 오배정 여부를 중점 확인.

### 4-3. Pt.2 Ch.4 — Fabrication and testing

- **[적용범위]** 용접사 자격, 용접재료, 용접절차서(WPS) 승인, 제작공차(정도관리).
- **[핵심요구사항]** 용접절차 인정시험(WPQT), 용접사 자격시험, 비파괴검사(방사선/초음파) 범위·합격기준.
- **[기준값·판정식·설계식]** 용접부 비파괴검사 범위는 부재 중요도(종강도 여부·CSR 적용 여부)에 따라 차등 규정 — 정확한 %(검사 커버리지) 기준은 원문 재확인 필요(확인 필요).
- **[IACS UR/SOLAS/MARPOL 연계]** **UR W16**(용접재료)이 최저기준선.
- **[검사 리스크·체크포인트]** CSR 적용선(§8)은 재료요건이 CSR 부속서에도 통합 인용되므로, Pt.2와 CSR 재료요건 간 중복·우선순위를 명확히 확인할 것(확인 필요).

---

## 5. 방화구명 — RU-SHIP Pt.4 Ch.11 Fire Safety (2027년부 IMO 체계로 전면 이관)

- **[적용범위]** (2026.12.31까지 유효한 July 2025판 기준) 방화구조 등급(A/B/C class 격벽), 소화설비 배치, 구명설비 형식승인 확인.
- **[핵심요구사항]** **중대 변경 확인**: 2026판(2027.1.1 발효)에서 방화(Fire safety) 관련 **DNV 자체 class rule 조항이 폐지**되고, **SOLAS Ⅱ-2/FSS Code/FTP Code(MSC.307(88))/LSA Code 등 IMO 법정증서 체계로 전량 이관**됨이 확인됨 — 이는 baseline §5의 "방화구명은 IACS 차원 통일요건이 구조적으로 얇은 영역" 원칙과 정확히 일치하는 흐름이다.
- **[기준값·판정식·설계식]** (전환 이후) DNV 고유 산식은 소멸 — 방화구조 성능기준은 FTP Code(MSC.307(88))의 시험방법·합격기준을 그대로 적용. 격벽등급별 절연재 두께·시간등급(A-0/A-15/A-30/A-60 등)은 FTP Code 원문 기준.
- **[IACS UR/SOLAS/MARPOL 연계]** **SOLAS Ⅱ-2, FSS Code, FTP Code(MSC.307(88)), LSA Code(SOLAS Ⅲ)**가 1차 소스(baseline §5 원칙) — IACS UR F는 제한적으로만 관여.
- **[검사 리스크·체크포인트]** 실무 함의: **2027.1.1 이후 계약 선박은 방화·구명 요건을 DNV Rules가 아니라 IMO 법정협약을 1차 소스로 검토**해야 한다. 그 이전(2026.1.1~2026.12.31 발효구간, July 2025판 적용분)은 과거 Pt.4 Ch.11 조항이 여전히 유효할 수 있어, 계약일 기준 어느 체계로 검토할지 최우선으로 확정할 것(확인 필요 — 전환 경과조치 존재 여부). 오프쇼어(§7)는 RU-OU 계열에서 **DNV-OS-D301(Fire protection)**로 별도 유지되는 것으로 보임(확인 필요).

---

## 6. 검사인증 — RU-SHIP Pt.1 General Regulations + Pt.7 Fleet in Service

### 6-1. Pt.1 — General regulations

- **[적용범위]** 선급분류 총괄 규정(약관적 성격) — 선급 취득·유지의 법적 틀.
- **[핵심요구사항]** 신조 시스템통합 책임이 조선소(builder)에 있음을 명확화(최근판 개정사항으로 확인) — 다수 하청/기자재 공급사가 관여하는 신조 프로젝트에서 "누가 통합책임을 지는가"를 계약서에 명확히 반영해야 함.
- **[기준값·판정식·설계식]** 해당 없음(절차·책임규정 위주).
- **[IACS UR/SOLAS/MARPOL 연계]** 각 UR의 편입 절차·시행일 원칙(baseline §6)이 Pt.1에 반영.
- **[검사 리스크·체크포인트]** 통합책임 조항을 계약서에 반영하지 않으면, 인도 지연 시 조선소-기자재사 간 책임소재 분쟁 리스크.

### 6-2. Pt.7 Ch.1 — Survey requirements for fleet in service

- **[적용범위]** 정기검사(4~5년 주기)·중간검사·연차검사·특별검사(강화검사프로그램 ESP 대상 벌크선/유조선)·도크검사·두께계측 절차 전체.
- **[핵심요구사항]** 검사주기·검사범위(정밀검사 Close-up survey 대상 부위·범위)를 선종·선령에 따라 규정.
- **[기준값·판정식·설계식]** 두께계측 판정기준은 §1-4(Pt.3 Ch.6) 부식여유 산정치를 실측과 비교 — 실측치가 `t_net,req + 잔존여유기준`을 밑돌면 보수/교체 필요(정확한 잔존허용 기준치는 원문 재확인 필요, 확인 필요).
- **[IACS UR/SOLAS/MARPOL 연계]** **UR Z**(Z7 계열·Z10 계열·Z23 등 검사표준)가 Pt.7의 최저기준선. **2011 ESP Code(A.1049(27))**, **HSSC 가이드라인(현행 A.1156(32))**이 검사주기·증서체계의 국제법적 근거.
- **[검사 리스크·체크포인트]** ESP 대상선(벌크선·유조선)은 선령 증가에 따라 정밀검사 범위가 확대되는 구조 — 노후선 인수 시 향후 특별검사 비용을 사전에 견적해둘 것.

### 6-3. Pt.7 Ch.2 — Retroactive rule changes(소급 규칙변경)

- **[적용범위]** 신조 이후 발효된 신규요건 중 재적선에도 소급 적용되는 항목(예: 특정 안전설비 개조요건).
- **[핵심요구사항]** 소급적용 여부·유예기간을 개별 UR/IMO 결의별로 확인해야 함 — Pt.7 Ch.2가 그 판단창구.
- **[기준값·판정식·설계식]** 해당 없음(개별 규칙별 상이).
- **[IACS UR/SOLAS/MARPOL 연계]** 개별 UR 개정문(각 Rev.의 "적용일" 조항) 및 IMO 결의(예: SOLAS 개정안의 기존선 유예규정)와 연동.
- **[검사 리스크·체크포인트]** 재적선 운항사가 소급요건을 놓치면 다음 정기검사에서 개조 지적 — 운항관리팀이 Pt.7 Ch.2 갱신을 정기 모니터링해야 함.

### 6-4. 증서 발급 체계(선급증서 + 법정증서 대행)

- **[적용범위]** RO(Recognized Organization) 자격으로 기국을 대신해 발급하는 법정증서 전체 — 선급증서(Class Certificate) 자체와는 별개 트랙.
- **[핵심요구사항]** 대표 법정증서: IOPP(International Oil Pollution Prevention, MARPOL Annex Ⅰ), IAPP(Air Pollution Prevention, Annex Ⅵ), 여객선안전증서·화물선안전구조증서·안전무선증서(SOLAS 계열), 국제만재흘수선증서(Load Line 협약).
- **[기준값·판정식·설계식]** 해당 없음(증서 발급 절차·유효기간 규정 위주) — 각 증서 유효기간은 통상 5년, 중간 확인검사(annual/intermediate endorsement) 필요.
- **[IACS UR/SOLAS/MARPOL 연계]** **HSSC 가이드라인(A.1156(32))**이 여러 법정증서의 검사시기를 통합·조화하는 근거 — 개별 증서 발급요건은 각 협약(SOLAS/MARPOL/Load Line) 본문.
- **[검사 리스크·체크포인트]** 기국이 DNV에 대행권을 위임하지 않은 특정 증서(일부 기국은 자국 직접 발급 고수)가 있을 수 있음 — 선적국(Flag State) 확정 시 DNV 대행 범위를 별도로 확인할 것.

---

## 7. 오프쇼어 — RU-OU(유닛 유형별 개별 문서군) + DNV-OS-* 참조표준

### 7-1. 문서 체계 정정: RU-OU는 Pt.1~ 단일 구조가 아니다

- **[적용범위]** MODU(이동식 해상굴착유닛)·FPSO/FSRU(부유식 생산/저장/재기화설비)·부유식 해상풍력·다이빙시스템 등 유닛 유형별로 **별개의 RU-OU 문서**가 존재한다. 구판(개정 전 DNV.md)이 "RU-OU + DNV-OS-* 시리즈"를 마치 RU-SHIP처럼 Pt.1~ 단일 위계로 서술했던 것은 부정확했다 — 실제로는 문서 자체가 유닛 유형별로 나뉜다.
- **[핵심요구사항]** 대표 문서(확인됨):
  - **DNV-RU-OU-0101**: Offshore drilling and support units(이동식 굴착·지원유닛, 최신판 2023.7 발행/2024.1.1 발효 개정 확인) — 선형(ship-shaped)·컬럼안정형(column-stabilised)·원통형(cylindrical) 등 구조형식별 분류, 드릴링·정지작업(well intervention)·숙소·중량물설치·해상풍력설치·일반지원 등 서비스별 규정 포함.
  - **DNV-RU-OU-0102**: Floating production, storage and loading units(FPSO 등).
  - **DNV-RU-OU-0375**: Diving systems(다이빙시스템).
  - **DNV-RU-OU-0512**: Floating wind turbine installations(부유식 해상풍력, 2020.10판 확인).
  - **DNV-RU-OU-0571**: Floating infrastructure installations.

| 문서번호 | 대상 유닛 | 최신 확인 발행/발효 |
|---|---|---|
| RU-OU-0101 | 이동식 굴착·지원유닛(MODU 포함, ship-shaped/column-stabilised/cylindrical) | 2023.7 발행, 2024.1.1 발효 |
| RU-OU-0102 | FPSO 등 부유식 생산·저장·하역유닛 | 확인 필요 |
| RU-OU-0375 | 다이빙시스템 | 확인 필요 |
| RU-OU-0512 | 부유식 해상풍력 설치 | 2020.10판 확인 |
| RU-OU-0571 | 부유식 인프라 설치 | 확인 필요 |
- **[기준값·판정식·설계식]** 문서별로 각자 Part/Chapter를 구성 — 예컨대 RU-OU-0101은 Scope of classification(Rule Part·Rule Particulars·Class notation) 챕터로 시작. 유닛유형별 구조강도·복원성 산식은 각 문서 본문 참조(문서별 상세는 확인 필요).
- **[IACS UR/SOLAS/MARPOL 연계]** MODU(이동식 굴착유닛)에 한해 **IACS UR D**가 적용되고 **MODU Code 2009(A.1023(26))**가 국제법 근거(RU-OU-0101이 이를 편입). **FPSO/FSRU/TLP 등은 IACS 통일요건 공백지대**이므로 RU-OU-0102 등이 사실상 유일한 실질기준.
- **[검사 리스크·체크포인트]** 프로젝트 유형(드릴링 vs FPSO vs 부유식 풍력)에 따라 **참조해야 할 RU-OU 문서번호가 완전히 다르다** — RU-SHIP처럼 "Pt.몇 챕터몇"으로 뒤지면 안 되고, 먼저 유닛 유형을 확정해 올바른 RU-OU 문서를 특정하는 게 검토의 출발점이다. 이 구분을 놓치면 엉뚱한 문서를 근거로 설계검토를 진행하는 실무 함정이 생긴다.

### 7-2. DNV-OS-* 참조표준(Offshore Standards)

- **[적용범위]** RU-OU 각 문서가 인용하는 분야별 참조표준 — RU-OU 본문이 아니라 그 안에서 호출되는 하위표준.
- **[핵심요구사항]** 대표 문서: DNV-OS-A101(Safety principles and arrangement), DNV-OS-B101(Metallic materials), DNV-OS-C101(Structural design of offshore units, LRFD+WSD 병용, 구 "Design of offshore steel structures general – LRFD method"에서 명칭 변경), DNV-OS-C102(선형·원통형 유닛 구조설계), DNV-OS-C301(Stability and watertight integrity), DNV-OS-D301(Fire protection), DNV-OS-E101(Drilling facilities).
- **[기준값·판정식·설계식]** C101은 하중저항계수설계법(LRFD)과 허용응력설계법(WSD)을 병용 — 정확한 부분안전계수 세트는 원문 재확인 필요(확인 필요).
- **[IACS UR/SOLAS/MARPOL 연계]** RU-OU를 통해 간접적으로 UR D·MODU Code와 연동.
- **[검사 리스크·체크포인트]** **DNV-OS-C201(구 구조설계표준)은 폐지(retired)되어 C101로 통합**됐음이 확인됨 — 과거 프로젝트 참조문서에 C201이 남아있으면 신규 프로젝트에 그대로 재사용하면 안 된다.

### 7-3. Fleet in service(오프쇼어 재적유닛 검사)

- **[적용범위]** 오프쇼어 유닛의 정기/특별검사 체계 — RU-SHIP Pt.7과 별개로 오프쇼어 전용 검사요건이 존재.
- **[핵심요구사항]** 무어링·계류시스템 정기점검, 프로세스 시스템(생산설비) 검사 범위(RU-OU-0102 등과 연동).
- **[기준값·판정식·설계식]** 해당 없음(검사절차 규정) — 정확한 문서번호는 확인 필요.
- **[IACS UR/SOLAS/MARPOL 연계]** MODU Code 2009가 MODU 한정 국제법 근거.
- **[검사 리스크·체크포인트]** FPSO/FSRU는 계류시스템이 통상 별도 계약(무어링 서플라이어)으로 조달되는데, 검사책임 소재(선체 vs 계류시스템)를 프로젝트 초기에 명확히 구분할 것.

---

## 8. CSR-BC&OT(공통구조규칙: 벌크선·유조선) — 별도 상세 섹션

### 8-1. 적용범위·문서구조

- **[적용범위]** 벌크선(Lmax≥90m, 광석운반선·오픈해치형·OBO·자체하역선 등 특수 벌크선 제외), 이중선체 유조선(L≥150m) — 2015.7.1 이후 건조계약분부터 적용. DNV를 포함한 IACS 정회원 전원이 **자구 수정 없이 동일 텍스트**를 편입.
- **[핵심요구사항]** 문서는 **Part 1(BC·OT 공통요건) + Part 2(선종별 특화요건, BC용/OT용으로 재분리)**로 구성. Part 1 안에서 **Ch.1·2·3·4·5·6·8·12·13 및 Ch.10 Sec.4는 선체 전장에 걸쳐 적용**되고, **Ch.7·9·10·11은 각 챕터가 스스로 적용범위(스코프)를 정의**하는 구조(검색 확인).
- **[기준값·판정식·설계식]** Part 1 Ch.3이 **순치수 접근법(Net scantling approach)**의 원칙 챕터 — §1-4(RU-SHIP Pt.3 Ch.6)와 개념은 동일(총두께=순두께+부식여유)이나, CSR은 이를 자체 Part 1 Ch.3에서 독자적으로 완결된 텍스트로 규정한다는 점이 다르다.
- **[IACS UR/SOLAS/MARPOL 연계]** CSR은 **UR S보다 상회하는 수준**으로, 해당 선종에 대해서는 UR S/UR W 등 개별 레터 시리즈가 아니라 **CSR 원문 자체가 1차 근거**가 된다(baseline §4 원칙). Load Line 1966/88과는 여전히 연동(구획·건현).
- **[검사 리스크·체크포인트]** builder가 "DNV RU-SHIP Pt.3 Ch.5/6/8/9" 조항을 CSR 대상선에 그대로 인용하면 오류 — CSR 대상 여부(치수 문턱 90m/150m)를 설계 착수 전 최우선으로 확정할 것.

### 8-2. 현재 유효판·개정 동향

- **[적용범위]** 전 세계 CSR 적용 신조 프로젝트 공통.
- **[핵심요구사항]** 현재 유효 계열은 **CSR-01 Jan 2024 + Corrigenda 1**(발효 2024.7.1)이며, 추가 개정 검토가 진행 중이라는 공지가 IACS 차원에서 확인됨.
- **[기준값·판정식·설계식]** "적용 문턱(90m/150m, 2015.7.1~)"과 "최신 개정판 발효일(2024.7.1)"은 서로 다른 축이므로 혼동하지 말 것(baseline §4가 명시).
- **[IACS UR/SOLAS/MARPOL 연계]** CSR은 IACS 결의로 직접 관리되는 문서 — 6개 선급 개별 발행판(BV NR606, ClassNK CSR-B&T 등)이 전부 동일 원문을 담는다.
- **[검사 리스크·체크포인트]** DNV가 자체 편집·발행하는 CSR 파일(문서번호는 확인 필요)에 Corrigenda 반영 시점 차이가 있을 수 있음 — 계약 시점 DNV 발행판의 Corrigenda 반영 여부를 반드시 재확인할 것(확인 필요).

### 8-3. CSR 내 좌굴·피로 — RU-SHIP Pt.3 Ch.8/Ch.9와의 관계

- **[적용범위]** CSR 대상선(§8-1)은 좌굴·피로 평가도 RU-SHIP Pt.3 Ch.8/Ch.9가 아니라 **CSR Part 1 자체의 좌굴 Chapter·피로 Chapter**를 적용한다 — §1-6·§1-7에서 다룬 RU-SHIP 산식·표는 CSR 대상선에는 그대로 쓰지 않는다.
- **[핵심요구사항]** CSR 좌굴평가도 이용률(usage factor) 체계를 쓰지만, 판정기준(η_all)·하중케이스 조합이 CSR 자체 표로 완결돼 있다. CSR 피로평가는 §8-1에서 언급한 설계수명 원칙(25년)을 그대로 전제하되, 이음부 상세 분류(CSR 고유 Detail Category)가 RU-SHIP Pt.3 Ch.9의 분류와 반드시 일치하지는 않는다.
- **[기준값·판정식·설계식]** CSR 고유 η_all 표, CSR 고유 S-N 곡선 상세분류표 — 두 표 모두 정확한 수치는 원문(CSR-01 Jan 2024 Part 1) 재확인 필요(확인 필요).
- **[IACS UR/SOLAS/MARPOL 연계]** CSR 좌굴·피로 챕터는 IACS 결의로 직접 관리되므로, 6개 선급 발행판 간 조항 번호까지 동일해야 한다(baseline §4 "자구 수정 불가" 원칙).
- **[검사 리스크·체크포인트]** 설계팀이 RU-SHIP Pt.3 Ch.8/9 표를 CSR 대상선에 실수로 대입하면, 실제보다 완화된(또는 반대로 과도하게 보수적인) 판정이 나올 수 있음 — CSR 대상 여부 확정(§8-1) 직후 좌굴·피로 산정 근거 문서를 CSR로 명시 전환할 것.

---

## 실무 체크/리스크 (요약)

- 판(edition) 확인이 최우선: 2026.1.1 발효 July 2025판과 2027.1.1 발효 July 2026판 사이에 방화(§5)처럼 카테고리 성격 자체가 바뀌는 변경이 있다 — 계약일을 반드시 확인.
- Pt.4 배관계통은 Ch.6이 맞다(§2-3) — 구판의 Ch.2 서술을 인용하고 있었다면 즉시 정정할 것.
- 오프쇼어(§7)는 "RU-OU Pt.몇"이 아니라 **유닛 유형별 문서번호(RU-OU-0101/0102/0375/0512/0571 등)**로 먼저 찾아야 한다 — 검토 착수 시 문서 특정을 최우선 단계로 둘 것.
- CSR 적용 대상(§8) 여부는 6개 선급 공통이므로 DNV 파일에서 임의로 다르게 쓰지 않았다(baseline §4 원칙 준수).
- 좌굴(§1-6)·피로(§1-7)의 정확한 계수표(η_all, ā/m)는 이번 조사로 "존재와 구조"만 확인됐고 수치 자체는 확인되지 않았다 — 실제 스캔틀링 산정에 쓰기 전 반드시 원문 대조.

## 확인 필요 목록 (재확인 없이 단정 금지)

- Pt.3 Ch.5 항복검토 σ_perm의 정확한 최신판 수치·재료계수 k 표.
- Pt.3 Ch.5 극한강도(PSF) 판정의 정확한 부분안전계수 세트.
- Pt.3 Ch.6 절대 최소두께 공식이 최신판에서 클래식 룰 형태를 유지하는지 여부.
- Pt.3 Ch.8 Table 3의 정확한 η_all 수치(AC-I/II/III × S/S+D/A/T 조합별).
- Pt.3 Ch.9 S-N 곡선의 이음부 분류별 정확한 ā/m 계수, 그리고 설계여유(추가 안전계수) 적용 체계가 RP-C203의 DFF 개념과 동일한지 여부.
- Pt.4 Ch.3 크랭크축 강도식(UR M53) 및 조타장치(UR M42) 전타시간 기준의 정확한 계수.
- Pt.4 Ch.8 케이블 허용전류/전압강하 산정에 쓰이는 IEC 60092 참조판 버전.
- Pt.2 재료계수 k의 최신판 수치, CSR 재료요건과 Pt.2 간 우선순위.
- 방화(§5) 2027년 전환의 경과조치(2026 계약분 유예 여부).
- RU-OU-0101 등 개별 문서의 내부 Part/Chapter 완전 목록, RU-OU 검사(§7-3) 관련 문서번호.
- DNV 자체 CSR 발행판의 Corrigenda 반영 시점.

## 출처(1차 검증, 2026-07-20 WebSearch)

- [DNV – Now available: The July 2026 edition of the DNV class rules and standards for ship and offshore](https://www.dnv.com/news/2026/standards-now-available-the-july-2026-edition-of-the-dnv-class-rules-and-standards-for-ship-and-offshore/)
- [DNV – Now available: July 2025 edition of DNV class rules and documents for ship and offshore](https://www.dnv.com/news/2025/now-available-july-2025-edition-of-dnv-class-rules-and-documents-for-ship-and-offshore/)
- [DNV – Rules for classification of ships, July 2021 edition](https://www.dnv.com/news/2021/rules-for-classification-of-ships-july-2021-edition-203529/)
- [DNV – Rules for Ships, July 2022 edition](https://www.dnv.com/news/2022/dnv-rules-for-ships-july-2022-edition-227477/)
- [GlobalSpec – DNV-RU-SHIPS PART 3 CHAPTER 4 Loads](https://standards.globalspec.com/std/14612610/dnv-ru-ships-part-3-chapter-4)
- [GlobalSpec – DNV-RU-SHIPS PART 3 CHAPTER 6 Hull local scantling](https://standards.globalspec.com/std/14637233/dnv-ru-ships-part-3-chapter-6)
- [businessdocbox – RULES FOR CLASSIFICATION Ships Part 3 Hull Chapter 8 Buckling](https://businessdocbox.com/Construction/99427707-Rules-for-classification-ships-part-3-hull-chapter-8-buckling-edition-january-2017-dnv-gl-as.html)
- [Scribd – DNV-RU-SHIP Pt.3 Ch.8 Buckling](https://www.scribd.com/document/783311495/DNV-RU-SHIP-Pt-3-Ch-8)
- [Scribd – Dnv-ru-nav Pt.3 Ch.9 Hull fatigue](https://www.scribd.com/document/907235100/Dnv-ru-nav-Pt-3-Ch-9-Hull-fatigue)
- [DNV – RP-C203 Fatigue design of offshore steel structures](https://www.dnv.com/energy/standards-guidelines/dnv-rp-c203-fatigue-design-of-offshore-steel-structures/)
- [GlobalSpec – DNVGL-RU-SHIPS P4 CH3 Rotating machinery – drivers(Combustion engines)](https://standards.globalspec.com/std/9985311/dnvgl-ru-ships-p-4-ch-3)
- [Yumpu – Ship/Hslc rules Pt.4 Ch.5 Rotating Machinery, Driven Units](https://www.yumpu.com/en/document/view/3920642/ship-hslc-rules-pt4-ch5-rotating-machinery-dnv-exchange)
- [dokumen.tips – DNV-RU-SHIP Pt.4 Ch.6 Piping systems](https://dokumen.tips/documents/dnv-ru-ship-pt4-ch6-piping-systems.html)
- [GlobalSpec – DNV-RU-SHIPS PART 4 CHAPTER 8 Electrical installations](https://standards.globalspec.com/std/14612656/dnv-ru-ships-part-4-chapter-8)
- [GlobalSpec – DNV-RU-SHIPS PART 4 CHAPTER 11 Fire safety](https://standards.globalspec.com/std/14394627/dnv-ru-ships-part-4-chapter-11)
- [GlobalSpec – DNV-RU-SHIPS PART 7 CHAPTER 1 Survey requirements for fleet in service](https://standards.globalspec.com/std/14394494/dnv-ru-ships-part-7-chapter-1)
- [DNV – DNV rules and standards for offshore units, July 2023 edition](https://www.dnv.com/news/2023/dnv-rules-and-standards-for-offshore-units-july-2023-edition-245184/)
- [GlobalSpec – DNV-RU-OU-0101 Offshore drilling and support units](https://standards.globalspec.com/std/14535488/dnv-ru-ou-0101)
- [studylib – Offshore Unit Classification Rules, DNV July 2025 Edition(RU-OU-0101-2025)](https://studylib.net/doc/28002321/dnv-ru-ou-0101-2025)
- [GlobalSpec – DNV-RU-OU-0102 Floating production, storage and loading units](https://standards.globalspec.com/std/14612695/DNV-RU-OU-0102)
- [marineregulations.news – DNV revises rules for offshore drilling and support units](https://www.marineregulations.news/dnv-revises-its-rules-for-offshore-drilling-and-support-units-effective-1-january-2024/)
- [diving-rov-specialists.com – DNVGL-RU-OU-0375 Diving systems](https://diving-rov-specialists.com/index_htm_files/ds_12-dnv-classification-div%20systs.pdf)
- [DNV – RULES FOR CLASSIFICATION Offshore units DNVGL-RU-OU-0512 Floating wind turbine installations](https://www.dnv.us/siteassets/images/pdf-documents/floating-offshore-wind-turbines-installations---download.pdf)
- [GlobalSpec – DNVGL-OS-C101 Design of offshore steel structures, general – LRFD method](https://standards.globalspec.com/std/13364913/dnvgl-os-c101)
- [DNV – Offshore classification 개요 PDF(DNV-OS-A101/B101/C101/C301/D301/E101 문서번호 근거)](https://www.dnv.us/siteassets/images/pdf-documents/dnv_gl_oc_rules_and_standards_update_04-2016.pdf)
- [safety4sea – Common Structural Rules for Bulk Carriers and Oil Tankers, 01 JAN 2019](https://safety4sea.com/wp-content/uploads/2019/03/IACS-Common-Structural-Rules-for-Bulk-Carriers-and-Oil-Tankers-2019_03.pdf)
- [ClassNK – CSR-BC&OT outline(Ch 구조 확인)](https://www.classnk.com/hp/pdf/rules/amendments/e-Amendments/Outline/230310/23-1-09e_outline.pdf)
- [ABS – Common Structural Rules for Bulk Carriers Status and Guidance](https://ww2.eagle.org/content/dam/eagle/publications/reference-report/CSR_BulkCarriers.pdf)
- [IACS – Common Structural Rules(CSR) for Bulk Carriers & Oil Tankers](https://iacs.org.uk/resolutions/common-structural-rules)
- [ClassNK – Corrections to CSR, Corrigenda 1 to CSR-01-Jan 2024](https://www.tasneefmaritime.ae/wp-content/uploads/2026/01/Corrections-to-CSR-Corrigenda-1-to-CSR-01-Jan-2024-version-1.pdf)
- [grokipedia – Hogging and sagging(IACS UR S11 파랑굽힘모멘트 산식)](https://grokipedia.com/page/Hogging_and_sagging)
- [IACS – Unified Requirements: Minimum Safety Standards for Ships](https://iacs.org.uk/resolutions/unified-requirements)

---

## 정확도 한계 고지

본 문서는 정만호(jung-man-ho)가 engineer-rules 지식과 2026-07-20 WebSearch 결과를 교차검증해 작성한 **1차 정리 자료**이며, DNV rules.dnv.com 원문·RulesExplorer·해당 프로젝트 계약 시점 최신판을 대체하지 않는다. 특히 다음은 실제 설계·검사 적용 전 반드시 원문 확인이 필요하다.

- 이 문서에 제시된 산식(Zmin, η_all, S-N 곡선 등)은 **공식의 "형태"와 존재를 확인한 것**이며, 계수·수치 대입값은 위 "확인 필요 목록"에 정리한 대로 원문 재확인 없이 실제 스캔틀링·판정에 사용해서는 안 된다.
- 선급 규칙은 매년 개정되는 살아있는 문서다 — 본 문서의 July 2025/July 2026판 서술은 2026-07-20 시점 기준이며, 계약·설계 착수 시점에 rules.dnv.com에서 최신판을 재확인할 것.
- WebSearch 결과는 검색엔진 스니펫·2차 자료(GlobalSpec 목차, 학술 블로그 등) 기반이라 DNV 공식 원문 전문을 대조한 것이 아니다 — 조항 인용 시 원문 PDF 확인을 권고한다.
