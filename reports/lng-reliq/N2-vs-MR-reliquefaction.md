# LNG 재액화 공정에서 N2 냉매가 MR 냉매보다 비효율적인 이유

## 1. 결론 먼저

같은 조건에서 비교하면 N2 팽창식이 혼합냉매(MR)보다 비동력이 약 30% 높다.

Energies(2020)가 액화율 92%, 최소접근온도(MITA) 3.0℃로 조건을 통일해 두 공정을 최적화한
결과, 비동력은 N2 이중팽창 0.5599 kWh/kg-NG, SMR 0.3815 kWh/kg-NG였다. SMR이 31.9% 낮다.
최적화 전 기저 조건(base case)에서도 0.6337 대 0.4452로 SMR이 29.7% 낮았다.

원인은 냉매의 상태 변화 방식 하나로 수렴한다. N2는 기체 상태로만 순환해 현열만 쓰고,
MR은 증발하면서 잠열을 쓴다. 여기서 순환유량 차이와 냉각곡선 정합도 차이가 동시에 발생한다.

---

## 2. 정량 근거

### 2-1. 동일 조건 직접 비교 (Energies 2020, Table 11)

| 항목 | N2 이중팽창 (기저) | N2 이중팽창 (최적화) | SMR (기저) | SMR (최적화) |
|---|---|---|---|---|
| 비동력 (kWh/kg-NG) | 0.6337 | 0.5599 | 0.4452 | 0.3815 |
| 액화율 (%) | 92.0 | 92.0 | 92.0 | 92.0 |
| MITA (℃) | 4.93 | 3.0 | 5.4 | 3.0 |
| 냉매 고압 (bar) | 90.0 | 105.0 | 48.0 | 60.44 |
| 냉매 저압 (bar) | 12.0 | 9.9 | 1.3 | 3.31 |
| 상대 에너지 절감 (%) | 기준 | 11.64 | 기준 | 14.30 |

같은 논문 안의 값이므로 직접 비교가 성립한다. 액화율과 MITA를 맞춰 놓았다는 점이 중요하다.

### 2-2. 순환유량 — 상변화를 못 쓰는 대가

최적화 조건에서 각 공정의 냉매 순환유량은 다음과 같다.

| 공정 | 냉매 구성 | 유량 (kg/h) |
|---|---|---|
| N2 이중팽창 | N2 단일 | 13.28 |
| SMR | N2 0.3496 + 메탄 0.6707 + 에탄 0.8722 + 프로판 2.633 | 합계 4.525 |

같은 냉동량을 뽑는 데 N2는 MR보다 약 2.9배 많은 유량을 돌려야 한다.
압축기 일은 유량에 비례하므로 이 차이가 그대로 동력 차이로 이어진다.

### 2-3. 실선박 재액화 플랜트 실적 (Polish Maritime Research 2014, Table 2)

| 플랜트 | 공급사 | 연도 | 사이클 | 냉매 | 액화용량 | 설치동력 | 비동력 (kWh/kg-BOG) |
|---|---|---|---|---|---|---|---|
| LNG Jamal | Osaka Gas | 2000 | 역브레이턴 | N2 | 3 t/h | 3,000 kW | 1.00 |
| TGE | Tractebel | 2004 | 역브레이턴 | N2 | 6.25 t/h | 5,030 kW | 0.75 |
| Mark I | HGS | 2006 | 역브레이턴 | N2 | 6 t/h | 5,800 kW | 0.96 |
| EcoRel | Cryostar | 2008 | 역브레이턴 | N2 | 7 t/h | 6,000 kW | 0.86 |
| Mark III | HGS | 2008 | 역브레이턴 | N2 | 7 t/h | 5,500 kW | 0.78 |
| Mark III Laby-GI | HGS | 2009 | 역브레이턴 | N2 | — | — | — |
| TGE Laby-GI | Tractebel | 2009 | 캐스케이드 | C2H4/C3H6 | — | — | — |

같은 논문이 육상 액화 플랜트(캐스케이드·MR 계열)의 소비를 약 0.3 kWh/kg로 제시한다.
선상 N2 브레이턴은 0.75~1.00 kWh/kg 구간이므로 2.5~3.3배에 해당한다.

주의. 이 비교는 육상과 선상이라 조건이 다르다. 규모·BOG 조성·회수 목표가 모두 달라
"N2 대 MR"의 순수한 차이로 읽으면 안 된다. 순수 비교는 2-1을 쓴다.

---

## 3. 왜 그런가 — 물리적 원인

### 3-1. 현열만 쓴다

역브레이턴 사이클에서 N2는 전 구간을 기체로 순환한다. 냉동량이 비열과 온도차의 곱으로만
결정되므로, 필요한 냉동량을 맞추려면 유량을 키우는 수밖에 없다.
MR은 증발 잠열을 쓰기 때문에 훨씬 적은 유량으로 같은 냉동량을 만든다(2-2의 2.9배 차이).

### 3-2. 냉각곡선이 안 맞는다

BOG를 -160℃ 부근까지 내리는 냉각곡선은 비선형이다. N2는 온도-엔탈피 관계가 거의 직선이라
열교환기 안에서 고온·저온 복합곡선 사이의 간격이 벌어지고, 그 면적이 곧 엑서지 파괴다.

MR은 성분비를 조절해 온도 활강(temperature glide)을 BOG 냉각곡선에 맞출 수 있다.
Energies(2020)는 이를 복합곡선 분석(composite curve analysis)으로 다루며,
최적화로 곡선 간격을 좁힌 것이 엑서지 파괴 감소로 이어졌다고 보고한다.

다만 MR도 완벽하지 않다. 같은 논문은 고비점 성분(프로판) 때문에 열교환기 고온부에서
접근온도가 20℃를 넘어 벌어진다고 지적한다. 기저 조건에서 MITA 피크가 SMR 63℃,
N2 이중팽창 28℃로 오히려 SMR이 높았다. 국부적으로는 MR이 불리한 구간이 존재한다는 뜻이며,
그럼에도 전체 비동력은 SMR이 30% 낮다.

### 3-3. 압축 일의 누적

N2 브레이턴은 다단 압축(중간냉각 포함) 후 팽창기에서 일부를 회수하는 구조다.
Polish Maritime Research(2014)가 기술한 LNG Jamal 사례에서 N2 압축 설치동력 4,700 kW +
BOG 압축 2×330 kW에 대해 팽창기 회수는 약 1,200 kW로, 회수분이 투입 대비 20% 수준이다.

---

## 4. 그럼에도 선박에 N2를 쓰는 이유

효율만으로 선정하지 않는다. Polish Maritime Research(2014)는 선상 재액화 설비의 선정 기준을
다음과 같이 정리하고, 이 기준들이 공정 효율을 압도한다고 명시한다.

- 선내 공간 제약 — 컴팩트하고 가벼워야 한다
- 해상 동요·피칭에 운전이 흔들리지 않아야 한다
- 높은 안전성과 고유 신뢰성
- 빠른 기동, 높은 가용성과 운용성
- 적은 장비 수, 쉬운 설치, 낮은 비용
- 쉬운 유지보수

N2가 선택되는 직접적 이유는 비등점이 메탄보다 낮고, 불활성이며, 연료가 아니고,
선상에서 조달이 가능하다는 점이다. 가연성 냉매 재고를 배에 싣지 않아도 된다.

같은 논문은 캐스케이드(에틸렌/프로필렌) 방식이 상변화를 쓰기 때문에 더 효율적이라고 인정하면서도,
가연성 냉매를 작동유체로 쓰는 탓에 브레이턴보다 훨씬 많은 안전 계장이 필요하고,
여러 온도 레벨을 다루느라 설치·유지보수가 복잡하고 비싸진다는 점을 단점으로 든다.

결론적으로 이 논문은 캐스케이드가 브레이턴의 진지한 대안이 될 수 있다고 보되,
그 판단이 효율 단독이 아니라 안전 계장·유지보수 비용과의 총합에서 나온다고 정리한다.

---

## 5. 인용 시 주의

논문마다 BOG 조성, 흡입 압력, 팽창기·압축기 단열효율 가정이 다르다.
서로 다른 논문의 비동력 값을 나란히 놓고 "N2 0.63 대 SMR 0.42" 식으로 쓰면 근거가 무너진다.
정량 비교가 필요한 자리에는 조건을 통일한 단일 논문 내부 값(본 보고서 2-1)을 쓴다.

---

## 6. 출처

1. Rehman, A., Qyyum, M.A., Ahmad, A., Nawaz, S., Lee, M., Wang, L.
   〈Performance Enhancement of Nitrogen Dual Expander and Single Mixed Refrigerant LNG Processes
   Using Jaya Optimization Approach〉. Energies 2020, 13(12), 3278.
   https://doi.org/10.3390/en13123278 (오픈액세스)

2. Romero Gómez, J., Romero Gómez, M., Ferreiro Garcia, R., De Miguel Catoira, A.
   〈On board LNG reliquefaction technology: a comparative study〉.
   Polish Maritime Research 2014, Vol 21, No 1(81), pp. 77-88.
   https://doi.org/10.2478/pomr-2014-0011 (오픈액세스)

3. 〈Energy, Exergy, and Economic (3E) Analysis of Boil-Off Gas Re-Liquefaction〉.
   Journal of Marine Science and Engineering 2023, 11(3), 587.
   https://doi.org/10.3390/jmse11030587 (오픈액세스)

4. 〈Exergy-Based and Economic Evaluation of Liquefaction Processes for Cryogenics〉.
   Energies 2019, 12(3), 493. https://doi.org/10.3390/en12030493 (오픈액세스)

### 추가 확인이 필요한 문헌 (구독 필요 — 초록만 확인)

- 〈LNG boil-off gas reliquefaction by Brayton refrigeration system, Part 1: Exergy analysis and
  design of the basic configuration〉. Energy 2019.
  https://www.sciencedirect.com/science/article/abs/pii/S0360544219306553
- 〈Part 2: Improvements over basic configuration〉. Energy 2019.
  https://www.sciencedirect.com/science/article/abs/pii/S0360544219306565

이 두 편이 브레이턴 사이클의 엑서지 손실을 기기별로 분해한다. 압축기·팽창기·열교환기 중
어디서 얼마나 깨지는지가 필요하면 사내 ScienceDirect 접근으로 확보하는 편이 빠르다.
본 보고서 3장은 그 분해 없이 순환유량과 곡선 정합만으로 설명한 것이다.
