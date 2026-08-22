# 미국 제조업 보조금 메커니즘 — 직접보조금(CHIPS 그랜트)과 세액공제(45X·48D)의 차이

배터리·반도체·자동차 기사에서 "미국 보조금 받는다"는 표현이 뭉뚱그려 쓰이는데, 실제로는
성격이 전혀 다른 세 가지 제도가 섞여 있다. 이 셋을 구분 못 하면 "보조금 폐지" 오보가 나온다.
[[battery-overseas-plants]]·[[semiconductor-overseas-fabs]]·[[automotive-overseas-plants]]·
[[critical-minerals-supply-chain]]의 사실관계는 이 파일의 메커니즘 정의를 전제로 한다.

## 세 가지 메커니즘 비교

| 구분 | CHIPS 직접보조금(그랜트) | 45X(첨단제조생산세액공제, AMPC) | 48D(첨단제조투자세액공제) |
|------|------|------|------|
| 법적 근거 | 반도체법(CHIPS and Science Act, 2022) | IRA(2022), OBBBA(2025)로 개정 | CHIPS법이 신설한 세법 조항, OBBBA로 개정 |
| 성격 | 상무부가 개별 계약으로 직접 현금 지급 | 생산량(kWh·매출)에 비례한 세액공제 | 설비투자액에 비례한 세액공제 |
| 대상 산업 | 반도체(팹·패키징)만 | 배터리·태양광·풍력 등 청정에너지 제조 전반 | 반도체·반도체 장비 제조 전용 |
| 요율/금액 | 프로젝트별 개별 협상액(예: 삼성 47.45억달러, SK하이닉스 4.58억달러 — [[semiconductor-overseas-fabs]] 참고) | 배터리 셀 kWh당 35달러, 모듈 kWh당 10달러, 핵심광물 원가의 10% | 적격투자액의 25%(2025년까지 가동분) → **35%(2026년 이후 가동분, OBBBA로 상향)** |
| 확정 시점 | 상무부와의 계약(Award) 체결 시 고정액 | 매년 실제 생산량에 따라 변동 | 설비를 가동(placed in service)한 해에 확정 |
| 시한 | 개별 계약별 상이, 신규 계약 사실상 종료 국면 | 2030년부터 단계적 축소(정확한 축소 로드맵은 개별 확인) | **2027년 1월 1일 전 착공분까지만** — 이 기한 이후 신규 물량은 적용 불가 |
| 현금화 방법 | 해당 없음(이미 현금) | 직접환급(6417) 또는 제3자 양도(6418) 가능 | 최초 5년간 직접환급(6417) 선택 가능, 이후 양도(6418)로 전환 |

## 2025년 OBBBA(감세법) 이후 정리 — 무엇이 남고 무엇이 없어졌나

| 제도 | 대상 | OBBBA 이후 상태 |
|------|------|------|
| 30D(소비자용 전기차 구매세액공제, 최대 7,500달러) | 소비자 | **폐지**. 2025년 9월 30일 이후 인도분부터 종료 |
| 45W(상업용 청정차량세액공제, 리스 포함) | 리스사·법인 | **폐지**. 30D와 함께 2025년 9월 30일 종료 |
| 25E(중고 전기차 세액공제) | 소비자 | **폐지**. 위와 동일 시점 종료 |
| 45X(AMPC, 생산세액공제) | 배터리·태양광 등 제조사 | **존속**. 다만 PFE(적성국 관련 기업) 요건 신설·강화 |
| 48D(반도체 투자세액공제) | 반도체 제조사 | **존속 + 확대**(25%→35%), 착공 시한(2027-01-01)은 유지 |
| CHIPS 직접보조금 | 반도체 제조사 | 법 자체는 안 건드림. 다만 트럼프 행정부가 신규 계약에서 "보조금 대신 지분"으로 기조 전환 — [[semiconductor-overseas-fabs]] 참고 |

**"IRA 보조금이 폐지됐다"는 한 문장으로 뭉뚱그리면 오보다.** 소비자용(30D·45W·25E)은 없어졌고,
생산자용(45X·48D)은 남았다. 어느 세액공제를 말하는지 항상 명시한다.

## FEOC/PFE와의 관계

- FEOC/PFE 요건(적성국 관련 소재·기업 배제)은 45X·48D 둘 다에 적용되지만, CHIPS 직접보조금
  계약에는 별도 트랙(지분화 요구 등)으로 다뤄진다 — 세액공제 자격 문제와 계약 조건 문제를
  섞지 않는다. 세부 기준·연도별 문턱값은 [[critical-minerals-supply-chain]] 참고.
- 2025년 7월 4일(OBBBA 발효일) 이후 개시하는 과세연도부터, 45X 수혜 기업은 PFE가 아니어야
  하고 PFE로부터 "실질적 지원(material assistance)"을 받지 않아야 한다는 요건이 붙는다.

## 취재 시 체크리스트

1. "보조금"이라고 쓰기 전에 CHIPS 그랜트(현금)인지 45X/48D(세액공제)인지 구분한다 — 세액공제는
   실적에 반영되는 시점·방식이 현금보조금과 다르다.
2. 세액공제는 "받는다"가 아니라 "청구(claim)한다"가 정확한 동사다. 매년 실적에 따라 금액이
   바뀌므로 "확정 수령액"처럼 쓰면 안 된다.
3. 48D는 반도체 전용, 45X는 배터리 등 청정에너지 제조 전반 — 산업을 헷갈려 쓰지 않는다.
4. 48D의 2027년 1월 1일 착공 시한은 못 박힌 하드 데드라인이다. 이후 착공하는 신규 팹은
   요율이 아무리 높아도 이 크레딧 자체를 못 받는다 — 투자 발표 기사에서 착공 시점을 반드시
   확인한다.
5. 직접환급(6417)·양도(6418) 같은 현금화 방식이 있다는 걸 몰라서 "세액공제는 흑자 기업만
   쓸 수 있다"는 식으로 쓰면 부정확하다. 다만 세부 요건은 신설·개정이 잦으니 최신 재무부
   가이던스로 재확인한다.

## 확인 필요

- 45X의 2030년 이후 단계적 축소 로드맵 세부 수치(법조문·시행세칙 재확인).
- CHIPS 직접보조금 지분화 기조가 삼성전자·SK하이닉스에 실제 적용됐는지 여부(집필 시점마다
  재확인 — [[semiconductor-overseas-fabs]]와 동일 이슈).

## 1차 소스

- [Treasury/IRS Section 45X 최종 규정](https://www.federalregister.gov/documents/2023/12/15/2023-27498/section-45x-advanced-manufacturing-production-credit)
- [Section 48D·50 최종 규정 (Federal Register)](https://www.federalregister.gov/documents/2024/10/23/2024-23857/advanced-manufacturing-investment-credit-rules-under-sections-48d-and-50)
- [OBBBA 이후 45X 변경 정리 — Miller & Chevalier](https://www.millerchevalier.com/publication/obbba-brings-45x-changes-though-not-wholesale-repeal)
- [48D 25%→35% 상향 — CNBC](https://www.cnbc.com/2025/07/02/chipmakers-get-bigger-tax-credits-in-trumps-latest-big-beautiful-bill.html)
- [CHIPS Act 보조금 집행 현황 — govconfeed](https://govconfeed.com/article/chips-act-30-billion-awarded-tax-credit-december-2026)
- [30D/45W/25E 폐지 — Center for Climate and Energy Solutions](https://www.c2es.org/2025/09/the-30d-45x-tax-credits-explained/)
- [Section 6418 양도·6417 직접환급 개정 정리 — CLA](https://www.claconnect.com/en/resources/articles/25/transferable-energy-credits-remain-a-key-strategy-after-obbba)
