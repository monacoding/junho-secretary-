# 배관 압력강하 계산 이론 — Liquid / Vapor / Multiphase

엔지니어링 이론 사이트 첫 번째 아이템. 배관(pipe) 내 유체가 흐를 때 압력이 얼마나 떨어지는지를,
상(phase)별로 어떤 이론과 상관식으로 계산하는지 정리한다.

---

## 1. 압력강하의 3요소 — 모든 계산의 출발점

배관 내 총 압력구배는 어떤 유체든 다음 세 항의 합이다.

| 성분 | 물리적 의미 | 지배 상황 |
|------|------------|----------|
| 마찰(friction) | 벽면 전단응력으로 인한 손실 | 수평 장배관, 고유속 |
| 정수두(gravity/elevation) | 고도 변화에 따른 정압 변화 | 수직 배관, 라이저(riser) |
| 가속(acceleration) | 밀도·속도 변화(팽창)에 따른 운동량 변화 | 압축성 유동, 플래싱, 고압강하 |

dP/dL = (dP/dL)_마찰 + (dP/dL)_정수두 + (dP/dL)_가속

- 액체 수평배관은 마찰항이 거의 전부다.
- 기체는 압력이 떨어지며 팽창해 속도가 빨라지므로 가속항이 추가로 붙는다.
- 다상유동 수직배관은 정수두항이 지배하는 경우가 많고, 이때 액체 홀드업(hold-up) 예측이 핵심이 된다.

---

## 2. 단상 액체 (Liquid) — 가장 확립된 영역

### 2.1 Darcy–Weisbach 식 (기본식)

ΔP = f · (L/D) · (ρv²/2)

- f: Darcy 마찰계수(무차원), L: 배관 길이, D: 내경, ρ: 밀도, v: 평균유속.
- 이론적으로 유도되는 유일한 일반식이며, 유체 종류와 무관하게 적용된다.
- 주의: 문헌에 따라 Fanning 마찰계수(f_F = f_D/4)를 쓰기도 한다. 상관식 출처가 어느 정의인지 반드시 확인해야 한다 (층류에서 f_D=64/Re, f_F=16/Re 로 구분 가능).

### 2.2 유동영역 판정 — Reynolds 수

Re = ρvD/μ

| 영역 | Re 범위 | 마찰계수 |
|------|---------|----------|
| 층류(laminar) | Re < 2,100~2,300 | f = 64/Re (해석해, Hagen–Poiseuille) |
| 천이(transition) | 2,300 < Re < 4,000 | 불확실 — 보수적으로 난류식 적용 |
| 난류(turbulent) | Re > 4,000 | Colebrook 등 경험 상관식 |

### 2.3 난류 마찰계수 — Colebrook–White 와 명시적 근사식

난류의 기준식은 Colebrook–White (암시식, 반복계산 필요)다.

1/√f = −2·log₁₀( ε/(3.7D) + 2.51/(Re·√f) )

- ε: 절대조도. 상용강관(commercial steel) 0.045 mm, 스테인리스 0.015 mm 수준.
- Moody 선도는 이 식을 도표화한 것이다.

반복계산을 피하려면 명시적 근사식을 쓴다.

| 근사식 | 특징 |
|--------|------|
| Churchill (1977) | 층류·천이·난류 전 영역을 식 하나로 커버. 조건분기 없는 코드 구현에 최적 |
| Swamee–Jain (1976) | Colebrook 대비 오차 ~1%, 실무에서 가장 널리 사용 |
| Haaland (1983) | 오차 ~2%, 형태가 단순해 유럽·화공 교재에서 선호 |

### 2.4 부차손실 (Minor Loss) — 피팅·밸브

ΔP_minor = ΣK · (ρv²/2)

- K(저항계수)는 Crane TP-410 이 사실상 표준 출처다.
- 등가길이(L_eq/D) 방식도 쓰이지만, K 방식이 유속 의존성을 더 잘 반영한다.
- 정밀 계산에는 레이놀즈수·구경 의존성까지 반영한 Darby 3-K 법, Hooper 2-K 법이 있다.

### 2.5 Hazen–Williams — 쓰지 말아야 할 곳을 알기

물 전용 경험식(소방·상수도)이다. 상온의 물 난류 유동에서만 유효하고, 점도가 다른 유체·층류·고온에는 적용 불가다. 프로세스 배관 계산은 Darcy–Weisbach 로 일원화하는 것이 원칙이다.

---

## 3. 단상 기체·증기 (Vapor/Gas) — 압축성의 문제

기체는 압력이 떨어지면 팽창해 밀도가 줄고 속도가 빨라진다. 그래서 "얼마나 떨어지는가"에 따라 계산법이 갈린다.

### 3.1 실무 판정 기준 — ΔP/P₁ 룰

| 압력강하 비율 | 취급 | 방법 |
|--------------|------|------|
| ΔP < 10% of P₁ | 비압축성 취급 가능 | 입구 또는 출구 밀도로 Darcy–Weisbach 그대로 |
| 10% ≤ ΔP ≤ 40% | 준압축성 | 입구·출구 평균 밀도 사용 시 합리적 정확도 |
| ΔP > 40% | 완전 압축성 | 등온/단열 압축성 유동식 필수 |

### 3.2 등온 유동 (Isothermal) — 장배관의 기본 모델

긴 배관(파이프라인)은 주위와 열교환하며 온도가 거의 일정하다고 본다. 이상기체 등온 유동의 질량유속 G(=ρv)는

G² = [ P₁² − P₂² ] / [ P₁·(RT/M)·( f·L/D + 2·ln(P₁/P₂) ) ]

- 등온 유동은 대부분의 프로세스 배관에서 보수적(압력강하를 크게 예측)이라 설계 기본값으로 쓰인다.
- 등온 초킹: 마하수 Ma = 1/√k 에서 유량 한계에 도달한다 (k: 비열비).

### 3.3 단열 유동 (Adiabatic, Fanno Flow) — 짧고 단열된 배관

보온된 짧은 배관·릴리프 배출 배관은 열교환 없는 Fanno 유동으로 본다.

- 마찰 때문에 아음속 유동은 가속되어 출구에서 Ma = 1 (초킹)까지 갈 수 있다.
- 초킹되면 상류 압력을 올려도 유량이 더 늘지 않는다 — 릴리프/블로다운 배관 사이징의 핵심 개념.
- 등온 결과와 단열 결과는 대부분의 경우 수 % 이내로 유사하며, 등온이 약간 보수적이다.

### 3.4 장거리 가스 파이프라인 경험식

Weymouth, Panhandle A/B 는 특정 조건(대구경·고Re 가스 수송)에 맞춘 경험식이다. 플랜트 내부 배관에는 일반식(등온식)이 원칙이고, 이들 경험식은 육상 파이프라인 개산용이다.

### 3.5 실무 메모 (조선·해양 관점)

- 증기·가스 라인은 압력강하와 함께 속도 제한(음향·진동·침식)이 사이징을 지배하는 경우가 많다.
- BOG(Boil-Off Gas) 라인처럼 저압·저밀도 가스는 작은 ΔP 도 P₁ 대비 비율이 커서 압축성 취급이 필요해지기 쉽다.

---

## 4. 다상 유동 (Multiphase) — 가장 어려운 영역

기체와 액체가 함께 흐르면 상(phase) 분포 자체가 유동 조건에 따라 변해 단일 이론해가 없다. 그래서 "유동양식 판정 → 모델 선택 → 3성분 합산" 순서로 접근한다.

### 4.1 유동양식 (Flow Regime/Pattern)

수평관: 기포류(bubble) → 플러그류(plug) → 성층류(stratified) → 파상류(wavy) → 슬러그류(slug) → 환상류(annular) → 분무류(mist).
수직관: 기포류 → 슬러그류 → 천류(churn) → 환상류 → 분무류.

- 판정 도구: Baker 선도(수평), Mandhane 선도, Taitel–Dukler 기계론적 지도(이론 기반, 가장 일반적).
- 슬러그류는 압력 맥동·기계 하중을 유발하므로 설계상 회피 또는 슬러그캐처로 대응한다.

### 4.2 핵심 개념 — 홀드업(Hold-up)과 슬립(Slip)

- 액체 홀드업 H_L: 배관 단면 중 액체가 차지하는 면적 분율.
- 기체가 액체보다 빨리 흐르므로(슬립), H_L 은 유입 유량비로 계산한 무슬립 홀드업 λ_L 보다 크다.
- 정수두항은 혼합밀도 ρ_m = ρ_L·H_L + ρ_G·(1−H_L) 로 계산하므로, 수직·경사 배관에서는 홀드업 예측 정확도가 곧 압력강하 정확도다.

### 4.3 균질 모델 (Homogeneous Equilibrium Model)

두 상이 같은 속도로 섞여 흐르는 "유사 단상"으로 보고, 혼합 물성으로 Darcy–Weisbach 를 그대로 쓴다.

1/ρ_H = x/ρ_G + (1−x)/ρ_L (x: 질량 건도)

- 혼합점도는 McAdams, Cicchitti, Dukler 등 여러 정의가 있다 (표준 없음).
- 적용: 기포류·분무류처럼 잘 섞인 유동, 고압(밀도비 작음), 고유속. 성층·슬러그류에는 부정확.

### 4.4 분리류 모델 — Lockhart–Martinelli (1949)

두 상이 따로 흐른다고 보고, 각 상이 단독으로 흐를 때의 압력강하 비로 정의되는 Martinelli 파라미터를 쓴다.

X² = (dP/dL)_L / (dP/dL)_G

이상 압력강하는 이상 배율(two-phase multiplier)로 구한다.

φ_L² = 1 + C/X + 1/X² , (dP/dL)_TP = φ_L² · (dP/dL)_L

Chisholm 상수 C 는 각 상의 유동영역 조합으로 정한다.

| 액체–기체 | C |
|-----------|---|
| 난류–난류 (tt) | 20 |
| 층류–난류 (vt) | 12 |
| 난류–층류 (tv) | 10 |
| 층류–층류 (vv) | 5 |

- 저압·저유속에서 합리적, 압력·질량유속이 커질수록 오차 증가. 단순해서 여전히 1차 개산의 표준.

### 4.5 Friedel (1979) — 범용 마찰 상관식

전액체(liquid-only) 기준 배율 φ_lo² 를 Froude 수·Weber 수 포함 무차원군으로 상관시킨 식. 25,000 점 데이터 기반.

φ_lo² = E + 3.24·F·H / (Fr^0.045 · We^0.035)

- 적용조건: 점도비 μ_L/μ_G < 1000 에서 권장. 그 이상(고점도유)에서는 부정확.
- 수평·수직 상향유동 범용으로 오래 권장돼 온 표준. 비교연구들에서는 Müller-Steinhagen & Heck (1986) 이 전체 정확도에서 Friedel 과 대등하거나 우수하다는 평가가 반복된다 (특히 환상류).

### 4.6 Beggs & Brill (1973) — 경사배관·석유가스 표준

전 경사각(−90°~+90°)에 적용 가능한 최초의 실용 상관식. 1~1.5인치 아크릴관 584회 실험 기반.

계산 절차.
1. 수평 기준 유동양식 판정 — Froude 수 Fr = v_m²/(gD) 와 무슬립 홀드업 λ_L 의 조합 (segregated / intermittent / distributed).
2. 수평 홀드업 H_L(0) = a·λ_L^b / Fr^c — 유동양식별 계수 (segregated: a=0.98, b=0.4846, c=0.0868 / intermittent: a=0.845, b=0.5351, c=0.0173 / distributed: a=1.065, b=0.5824, c=0.0609).
3. 경사보정 H_L(θ) = H_L(0)·ψ — 경사각·방향(상향/하향)에 따른 보정계수 ψ.
4. 혼합밀도로 정수두항, 이상 마찰계수 보정으로 마찰항, 가속항까지 합산.

- 유정(well)·해저 유송관 등 석유가스 산업의 사실상 표준. 파이프라인 시뮬레이터 대부분이 탑재.
- 소구경 실험 기반이라 대구경·고압 조건 외삽 시 오차가 커질 수 있다.

### 4.7 기계론적 모델과 상용 도구

경험 상관식의 한계(실험범위 외삽)를 넘기 위해, 유동양식별 물리 모델을 푸는 기계론적(mechanistic) 접근이 현재 표준이다.

- Taitel–Dukler (유동양식 전이 이론), Xiao, Ansari, TUFFP 통합모델.
- 상용: OLGA(과도해석 표준), LedaFlow, PIPESIM, HYSYS 배관 모듈.
- 설계 실무는 "손계산 상관식으로 개산 → 상용 툴로 확정" 흐름이 일반적이다.

### 4.8 상관식 선택 가이드 (요약)

| 상황 | 권장 |
|------|------|
| 1차 개산, 수평관 | Lockhart–Martinelli + Chisholm C |
| 마찰 압력강하 정밀(μ_L/μ_G<1000) | Friedel 또는 Müller-Steinhagen & Heck |
| 경사·수직, 석유가스 배관 | Beggs & Brill (또는 수직 유정용 Hagedorn–Brown) |
| 잘 혼합된 고압 유동, 플래싱 개산 | 균질 모델(HEM) |
| 슬러그 거동·과도 현상·장거리 해저관 | 기계론적 모델/OLGA 급 상용 툴 |

---

## 5. 설계 실무 체크리스트

1. 상 판정이 먼저다 — 운전범위 전체(기동·턴다운 포함)에서 단상인지 다상인지 확인한다.
2. 기체는 ΔP/P₁ 을 먼저 계산해 비압축성 취급 가능 여부를 판정한다 (10%/40% 룰).
3. 다상은 유동양식부터 판정한다 — 상관식은 유동양식 밖에서 쉽게 틀린다.
4. 다상 라인은 침식 속도 한계(API RP 14E, v_e = C/√ρ_m)를 병행 확인한다.
5. 마찰계수 정의(Darcy vs Fanning), 홀드업(슬립 vs 무슬립) 정의 혼동이 다상 계산 오류의 최다 원인이다.
6. 상관식 개산에는 ±20~30% 오차 여유를 두고, 중요 라인은 상용 툴로 확정한다.

---

## 6. 참고문헌·출처

- Crane TP-410, Flow of Fluids Through Valves, Fittings and Pipe.
- Perry's Chemical Engineers' Handbook, Fluid Dynamics 장.
- Lockhart & Martinelli (1949), Chem. Eng. Prog. 45.
- Friedel (1979), European Two-Phase Flow Group Meeting.
- Beggs & Brill (1973), JPT — A Study of Two-Phase Flow in Inclined Pipes.
- Müller-Steinhagen & Heck (1986), Chem. Eng. Process. 20.
- 상관식 비교: [Evaluation of frictional pressure drop correlations for two-phase flow in pipes](https://www.researchgate.net/publication/256817067_Evaluation_of_frictional_pressure_drop_correlations_for_two-phase_flow_in_pipes), [Two-Phase Frictional Pressure Drop Multipliers (OSTI)](https://www.osti.gov/servlets/purl/850141)
- Beggs & Brill 정리: [whitson wiki](https://wiki.whitson.com/pipeflow/correlations/beggs_brill/), [NeqSim](https://equinor.github.io/neqsim/wiki/beggs_and_brill_correlation.html), [CheGuide](https://cheguide.com/beggs_brill.html)
- 압축성 유동 판정: [Compressible Fluid Flow Calculation Methods](https://www.researchgate.net/publication/287049261_Compressible_Fluid_Flow_Calculation_Methods), [pipeflowcalculations.com](https://www.pipeflowcalculations.com/pipe-valve-fitting-flow/compressible-gas-flow.xhtml)
- 마찰계수 근사식 리뷰: [A Review of Explicit Approximations of Colebrook's Equation](https://www.mas.bg.ac.rs/_media/istrazivanje/fme/vol39/2/04_mjaric.pdf), [Neutrium — Pressure Loss in Pipe](https://neutrium.net/articles/fluid-flow/pressure-loss-in-pipe/)
