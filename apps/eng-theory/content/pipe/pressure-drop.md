# 배관 압력강하 계산 이론 — Liquid / Vapor / Multiphase

엔지니어링 이론 시리즈 1호. 배관 내 유체의 압력강하를 상(phase)별로 어떤 이론과 상관식으로 계산하는지 정리한다.

## 요약 — 이 문서의 결론

> 압력강하는 어떤 유체든 **마찰 + 정수두 + 가속** 세 항의 합이고, 상(phase)이 무엇이냐가 계산법을 가른다.
> 액체는 Darcy-Weisbach 식 하나로 끝난다. 기체는 ΔP/P₁ 비율(10%/40% 룰)로 비압축성 취급 여부부터 판정한다. 다상은 유동양식 판정이 계산보다 먼저고, 수직관에선 홀드업 예측이 곧 정확도다.
> 실무는 상관식 손계산으로 개산하고(오차 여유 ±20~30%), 중요 라인은 기계론적 모델(상용 툴)로 확정한다.

| 상황 | 이렇게 계산한다 |
|------|----------------|
| 액체 (단상) | Darcy-Weisbach + Colebrook 마찰계수 (실무는 Swamee-Jain·Churchill 근사) |
| 기체, ΔP < 10% of P₁ | 비압축성 취급 — 입구 밀도로 Darcy-Weisbach 그대로 |
| 기체, ΔP 10~40% | 입구·출구 평균 밀도로 근사 |
| 기체, ΔP > 40% | 등온(기본)·단열(Fanno) 압축성 유동식, 초킹 확인 |
| 다상, 수평 개산 | Lockhart-Martinelli + Chisholm C |
| 다상, 마찰 정밀 | Friedel 또는 Müller-Steinhagen & Heck |
| 다상, 경사·수직(석유가스) | Beggs & Brill (수직 유정은 Hagedorn-Brown) |
| 다상, 슬러그·과도·장거리 | 기계론적 모델 — OLGA·LedaFlow 급 상용 툴 |

---

## 1. 압력강하는 세 항의 합이다 — 마찰·정수두·가속

$$\frac{dP}{dL} = \left(\frac{dP}{dL}\right)_{\text{마찰}} + \left(\frac{dP}{dL}\right)_{\text{정수두}} + \left(\frac{dP}{dL}\right)_{\text{가속}}$$

![그림 1. 경사 배관의 압력강하 3요소 — 어느 항이 지배하는지가 상별 계산 전략을 정한다](figures/fig-components.svg)

| 성분 | 물리적 의미 | 지배 상황 |
|------|------------|----------|
| 마찰(friction) | 벽면 전단응력으로 인한 손실 | 수평 장배관, 고유속 |
| 정수두(elevation) | 고도 변화에 따른 정압 변화 | 수직 배관, 라이저(riser) |
| 가속(acceleration) | 밀도·속도 변화(팽창)에 따른 운동량 변화 | 압축성 유동, 플래싱, 고압강하 |

*어느 항이 지배하는지가 상별 계산 전략을 결정한다 — 액체 수평관은 마찰이 전부, 다상 수직관은 정수두가 지배.*

---

## 2. 액체는 Darcy-Weisbach 식 하나로 끝난다

### 2.1 기본식 — 이론적으로 유도되는 유일한 일반식

$$\Delta P = f\,\frac{L}{D}\,\frac{\rho v^2}{2}$$

- f: Darcy 마찰계수(무차원), L: 배관 길이, D: 내경, ρ: 밀도, v: 평균유속.
- 유체 종류와 무관하게 적용된다. 남는 문제는 f 를 구하는 것뿐이다.

> 주의 — 문헌에 따라 Fanning 마찰계수(f_F = f_D/4)를 쓴다. 층류 식이 64/Re 면 Darcy, 16/Re 면 Fanning 정의다. 상관식 출처의 정의 확인이 오류 방지 1순위다.

### 2.2 유동영역 판정 — Reynolds 수가 마찰계수 공식을 고른다

$$Re = \frac{\rho v D}{\mu}$$

| 영역 | Re 범위 | 마찰계수 |
|------|---------|----------|
| 층류(laminar) | Re < 2,100~2,300 | f = 64/Re *(해석해, Hagen-Poiseuille)* |
| 천이(transition) | 2,300 < Re < 4,000 | 불확실 — 보수적으로 난류식 적용 |
| 난류(turbulent) | Re > 4,000 | Colebrook 등 경험 상관식 |

### 2.3 난류 마찰계수 — 기준은 Colebrook, 실무는 명시적 근사식

$$\frac{1}{\sqrt{f}} = -2\log_{10}\!\left(\frac{\varepsilon}{3.7\,D} + \frac{2.51}{Re\,\sqrt{f}}\right)$$

- ε: 절대조도 — 상용강관 0.045 mm, 스테인리스 0.015 mm 수준. Moody 선도는 이 식의 도표화다.
- 암시식이라 반복계산이 필요해, 실무·코드는 명시적 근사식을 쓴다.

| 근사식 | 쓰는 이유 |
|--------|----------|
| Churchill (1977) | 층류·천이·난류 전 영역을 식 하나로 — 조건분기 없는 코드에 최적 |
| Swamee-Jain (1976) | 오차 ~1%, 실무 표준 |
| Haaland (1983) | 오차 ~2%, 형태 단순 — 유럽·화공 교재 선호 |

![그림 2. Moody 선도 — Colebrook 식 실계산 (층류 64/Re, 난류는 ε/D 별 곡선)](figures/fig-moody.svg)

![그림 3. 실무 참조용 Moody 선도 원본 — 전체 ε/D 범위와 재질별 조도표 포함 *(출처: Wikimedia Commons, CC BY-SA 4.0)*](figures/web/moody-original.png)

### 2.4 피팅·밸브는 K 계수로 더한다

$$\Delta P_{\text{minor}} = \sum K \cdot \frac{\rho v^2}{2}$$

- K 값의 표준 출처는 Crane TP-410. 등가길이(L_eq/D) 방식보다 K 방식이 유속 의존성을 잘 반영한다.
- 정밀 계산은 Re·구경 의존성까지 반영한 Darby 3-K, Hooper 2-K 법.

> Hazen-Williams 는 상온 물 난류 전용(소방·상수도) 경험식이다. 프로세스 배관은 Darcy-Weisbach 로 일원화한다.

---

## 3. 기체는 ΔP/P₁ 비율이 계산법을 가른다

기체는 압력이 떨어지면 팽창해 밀도가 줄고 속도가 빨라진다 — 가속항이 살아나고, 밀도를 상수로 둘 수 없게 된다.

### 3.1 실무 판정 — 10% / 40% 룰

| ΔP/P₁ | 취급 | 방법 |
|-------|------|------|
| < 10% | 비압축성 | 입구(또는 출구) 밀도로 Darcy-Weisbach 그대로 |
| 10~40% | 준압축성 | 입구·출구 평균 밀도 사용 시 합리적 정확도 |
| > 40% | 완전 압축성 | 등온/단열 압축성 유동식 필수 |

*저압 가스(BOG 라인 등)는 절대 ΔP 가 작아도 P₁ 대비 비율이 커서 압축성 취급이 필요해지기 쉽다.*

![그림 4. 기체 배관 계산법 결정 흐름 — 10%/40% 룰](figures/fig-gas-decision.svg)

### 3.2 등온 유동이 설계 기본값이다 — 보수적이라서

긴 배관은 주위와 열교환하며 온도가 거의 일정하다(등온). 이상기체 등온 유동의 질량유속은

$$G^2 = \frac{P_1^2 - P_2^2}{P_1\,\dfrac{RT}{M}\left( f\,\dfrac{L}{D} + 2\ln\dfrac{P_1}{P_2} \right)}$$

- 등온 가정은 대부분의 프로세스 유동에서 압력강하를 크게(보수적으로) 예측해 설계 기본값으로 쓴다.
- 등온 초킹: $Ma = 1/\sqrt{k}$ 에서 유량 한계 (k: 비열비).

### 3.3 짧고 단열된 배관은 Fanno 유동 — 초킹이 핵심 개념

- 보온된 짧은 배관·릴리프 배출 배관은 열교환 없는 단열(Fanno) 유동으로 본다.
- 마찰로 아음속 유동이 가속돼 출구 Ma = 1 에 도달하면 초킹 — 상류 압력을 올려도 유량이 늘지 않는다. 릴리프·블로다운 배관 사이징의 핵심.
- 등온·단열 결과 차이는 대부분 수 % 이내이며 등온이 약간 보수적이다.

> Weymouth·Panhandle A/B 는 대구경 육상 가스 파이프라인 개산용 경험식이다. 플랜트 내부 배관은 일반 등온식이 원칙.

---

## 4. 다상은 유동양식 판정이 계산보다 먼저다

기체·액체가 함께 흐르면 상 분포 자체가 조건에 따라 변해 단일 이론해가 없다. 접근 순서는 "유동양식 판정 → 모델 선택 → 3성분 합산"이다.

### 4.1 유동양식(Flow Regime) — 상관식의 유효범위를 정한다

- 수평관: 기포류 → 플러그류 → 성층류 → 파상류 → 슬러그류 → 환상류 → 분무류.
- 수직관: 기포류 → 슬러그류 → 천류(churn) → 환상류 → 분무류.
- 판정 도구: Baker 선도(수평), Mandhane 선도, Taitel-Dukler 기계론적 지도(이론 기반, 가장 일반적).

![그림 5. 수평관 유동양식 6종 — 기체 유량 증가에 따른 전이](figures/fig-flow-regimes.svg)

> 슬러그류는 압력 맥동·기계 하중을 유발한다 — 설계상 회피하거나 슬러그캐처로 대응한다.

### 4.2 홀드업이 수직관 정확도를 결정한다

- 액체 홀드업 H_L: 단면 중 액체 면적 분율. 기체가 더 빨리 흐르므로(슬립) 유량비로 계산한 무슬립 홀드업 λ_L 보다 크다.
- 정수두항은 혼합밀도 $\rho_m = \rho_L H_L + \rho_G(1-H_L)$ 로 계산한다 — 수직·경사관에선 홀드업 예측 정확도가 곧 압력강하 정확도.

![사진 1. 해양 플랫폼의 라이저 — 다상 수직 유동의 대표 현장, 정수두항이 지배한다 *(출처: Wikimedia Commons, CC BY-SA 3.0)*](figures/web/riser-photo.jpg)

### 4.3 균질 모델(HEM) — 잘 섞인 유동의 최속 개산

두 상이 같은 속도의 "유사 단상"이라 보고 혼합 물성으로 Darcy-Weisbach 를 그대로 쓴다.

$$\frac{1}{\rho_H} = \frac{x}{\rho_G} + \frac{1-x}{\rho_L} \qquad (x:\ \text{질량 건도})$$

- 혼합점도 정의는 McAdams·Cicchitti·Dukler 등 여럿(표준 없음).
- 유효: 기포·분무류처럼 잘 섞인 유동, 고압(밀도비 작음), 고유속. 성층·슬러그류엔 부정확.

### 4.4 Lockhart-Martinelli — 1차 개산의 표준

각 상이 단독으로 흐를 때의 압력강하 비로 Martinelli 파라미터를 정의하고,

$$X^2 = \frac{(dP/dL)_L}{(dP/dL)_G}$$

이상 배율(two-phase multiplier)로 이상 압력강하를 구한다.

$$\varphi_L^2 = 1 + \frac{C}{X} + \frac{1}{X^2}\,, \qquad \left(\frac{dP}{dL}\right)_{TP} = \varphi_L^2 \left(\frac{dP}{dL}\right)_L$$

| 액체–기체 유동영역 | Chisholm C |
|-------------------|-----------|
| 난류–난류 (tt) | 20 |
| 층류–난류 (vt) | 12 |
| 난류–층류 (tv) | 10 |
| 층류–층류 (vv) | 5 |

![그림 6. Lockhart-Martinelli 이상 배율 곡선 — X 가 작을수록(기체 지배) 배율이 커진다](figures/fig-lm.svg)

*저압·저유속에서 합리적, 압력·질량유속 증가 시 오차 커짐 — 그래도 단순해서 여전히 개산 표준.*

### 4.5 마찰 정밀은 Friedel — 그리고 그보다 나은 Müller-Steinhagen & Heck

Friedel(1979)은 전액체 기준 배율 φ_lo² 를 Froude·Weber 수로 상관시킨 식이다 (25,000점 데이터 기반).

$$\varphi_{lo}^2 = E + \frac{3.24\,F\,H}{Fr^{0.045}\,We^{0.035}}$$

- 권장 범위: 점도비 μ_L/μ_G < 1000. 고점도유엔 부정확.
- 비교연구들에서 Müller-Steinhagen & Heck(1986)가 전체 정확도에서 대등하거나 우수(특히 환상류)하다는 평가가 반복된다 — 최신 실무에선 병행 검토가 정석.

### 4.6 경사·수직 석유가스 배관은 Beggs & Brill

전 경사각(−90°~+90°)에 적용 가능한 최초의 실용 상관식 (1~1.5인치 관 584회 실험 기반).

1. 수평 기준 유동양식 판정 — Froude 수 $Fr = v_m^2/(gD)$ 와 $\lambda_L$ 조합 (segregated/intermittent/distributed).
2. 수평 홀드업 $H_L(0) = a\,\lambda_L^{\,b} / Fr^{\,c}$ — *segregated: a=0.98, b=0.4846, c=0.0868 · intermittent: a=0.845, b=0.5351, c=0.0173 · distributed: a=1.065, b=0.5824, c=0.0609*
3. 경사보정 $H_L(\theta) = H_L(0)\cdot\psi$.
4. 혼합밀도로 정수두항 + 이상 마찰계수로 마찰항 + 가속항 합산.

*유정·해저 유송관의 사실상 표준. 단, 소구경 실험 기반이라 대구경·고압 외삽 시 오차 주의.*

### 4.7 최종 확정은 기계론적 모델로 — 손계산은 개산까지

- 경험 상관식의 한계(실험범위 외삽)를 넘기 위해 유동양식별 물리 모델을 푸는 기계론적(mechanistic) 접근이 현재 표준: Taitel-Dukler, Xiao, Ansari, TUFFP 통합모델.
- 상용 툴: OLGA(과도해석 표준), LedaFlow, PIPESIM, HYSYS 배관 모듈.
- 실무 흐름: 상관식 손계산 개산 → 상용 툴 확정.

---

## 5. 설계 체크리스트 — 여기서 틀린다

1. 상 판정이 먼저다 — 운전범위 전체(기동·턴다운 포함)에서 단상/다상 확인.
2. 기체는 ΔP/P₁ 부터 계산 — 10%/40% 룰로 취급 결정.
3. 다상은 유동양식부터 — 상관식은 유동양식 밖에서 쉽게 틀린다.
4. 다상 라인은 침식 속도 한계 병행 확인 — API RP 14E, $v_e = C/\sqrt{\rho_m}$.
5. 정의 혼동이 최다 오류원 — Darcy vs Fanning 마찰계수, 슬립 vs 무슬립 홀드업.
6. 상관식 개산엔 ±20~30% 여유, 중요 라인은 상용 툴 확정.

---

## 6. 참고문헌·출처

- Crane TP-410, *Flow of Fluids Through Valves, Fittings and Pipe*.
- Perry's Chemical Engineers' Handbook, Fluid Dynamics 장.
- Lockhart & Martinelli (1949), Chem. Eng. Prog. 45.
- Friedel (1979), European Two-Phase Flow Group Meeting.
- Beggs & Brill (1973), JPT — *A Study of Two-Phase Flow in Inclined Pipes*.
- Müller-Steinhagen & Heck (1986), Chem. Eng. Process. 20.
- 상관식 비교: [Evaluation of frictional pressure drop correlations for two-phase flow in pipes](https://www.researchgate.net/publication/256817067_Evaluation_of_frictional_pressure_drop_correlations_for_two-phase_flow_in_pipes), [Two-Phase Frictional Pressure Drop Multipliers (OSTI)](https://www.osti.gov/servlets/purl/850141)
- Beggs & Brill 정리: [whitson wiki](https://wiki.whitson.com/pipeflow/correlations/beggs_brill/), [NeqSim](https://equinor.github.io/neqsim/wiki/beggs_and_brill_correlation.html), [CheGuide](https://cheguide.com/beggs_brill.html)
- 압축성 유동 판정: [Compressible Fluid Flow Calculation Methods](https://www.researchgate.net/publication/287049261_Compressible_Fluid_Flow_Calculation_Methods), [pipeflowcalculations.com](https://www.pipeflowcalculations.com/pipe-valve-fitting-flow/compressible-gas-flow.xhtml)
- 마찰계수 근사식 리뷰: [A Review of Explicit Approximations of Colebrook's Equation](https://www.mas.bg.ac.rs/_media/istrazivanje/fme/vol39/2/04_mjaric.pdf), [Neutrium — Pressure Loss in Pipe](https://neutrium.net/articles/fluid-flow/pressure-loss-in-pipe/)
