# 온디바이스·엣지 AI 반도체 — AI PC·스마트폰 NPU 지형 (2026년 7월 기준)

## 왜 따로 봐야 하나
`ai-chips` 지식은 데이터센터용 GPU·HBM 공급망을 다룬다. 이 문서는 그와 별개로,
**개인 기기(PC·스마트폰)에서 로컬로 도는 추론 칩(NPU)** 시장을 다룬다.
플레이어(퀄컴·인텔·AMD·애플·삼성)와 단위(TOPS)가 겹쳐 보이지만 시장 성격이 다르다.
클라우드 추론 대체가 아니라 "네트워크 없이, 배터리로, 프라이버시 지키며 도는 AI"가 핵심 가치다.

## 용어 — TOPS
**TOPS(Tera Operations Per Second, 초당 조 단위 연산)**. NPU 성능 표기의 표준 단위지만
제조사마다 정밀도(INT8/INT4 등)·측정 조건이 달라 **회사 간 TOPS 숫자를 그대로 비교하면 안 된다**.
기사에서 비교할 땐 반드시 "같은 벤치마크·같은 정밀도 기준인가"를 확인 문구로 남긴다.

## PC용 NPU — Copilot+ PC 기준선
마이크로소프트가 정의한 **Copilot+ PC** 요건(실시간 번역·이미지 생성·로컬 검색 등을 온디바이스로 구동).
- NPU 40 TOPS 이상, RAM 16GB 이상, 저장공간 256GB 이상, Windows 11 24H2 이상.
- 이 40 TOPS 기준선이 PC용 NPU 스펙 경쟁의 사실상 규제선 역할을 한다.

| 진영 | 2026년 주력 | NPU 성능 | 비고 |
|---|---|---|---|
| 퀄컴 | Snapdragon X2 Elite | 약 80 TOPS | 2026년 상반기부터 노트북 탑재 시작, 전작 X Elite(45 TOPS) 대비 약 2배 |
| 인텔 | Panther Lake (Core Ultra 300, NPU5) | 최대 50 TOPS | 2026년 1월 출시, Lunar Lake 후속. Intel 18A 공정 |
| AMD | Ryzen AI 300 / Ryzen AI Max | 50~75 TOPS | Ryzen AI 400 세대 진행 중 |

시장 점유율(2026년 추정, 확인 필요) — AMD 약 42%, 인텔 약 38%, 나머지가 퀄컴 Snapdragon X 계열.
AI PC 전체 출하량은 2026년 1억 2,000만 대 이상 전망(업계 추정치, 기관명 확인 필요).

## 모바일용 NPU — 스마트폰
- **퀄컴 스냅드래곤 8 엘리트 5세대** — 헥사곤 NPU 약 80 TOPS. 3세대 커스텀 오라이온 CPU + 아드레노 GPU.
  전작 대비 CPU 39%, GPU 최대 2.3배(카메라 관련 워크로드) 성능 향상 주장(자체 발표치).
- **삼성 엑시노스 2600** — Arm 기반 10코어 CPU. 생성형 AI 성능 전작 대비 113% 향상 주장.
  자체 벤치마크에서 분류·객체탐지·자연어 3개 부문 스냅드래곤 8 엘리트 5세대 대비 우위 주장(자사 측정, 교차검증 필요).
- **갤럭시 S26 이원화 전략** — 최상위 갤럭시 S26 울트라는 스냅드래곤 8 엘리트 전량 탑재,
  나머지 라인업은 엑시노스 2600과 병행(모델별 칩셋 이원화는 삼성의 기존 관행).

## 애플 — Neural Engine
- **M5** — 16코어 Neural Engine, LLM 워크로드 45 TOPS 이상 처리(애플 발표).
  GPU 코어별 Neural Accelerator 추가로 온디바이스 LLM 추론 처리량이 M4 대비 약 4배(애플 자체 측정).
- 메모리 대역폭 M5 기본 153GB/s, M5 Max는 500GB/s 이상으로 추정(확인 필요) — 대역폭이
  로컬 LLM 실행 가능 모델 크기를 사실상 좌우한다.
- **Siri 2.0**(2026년 봄 macOS/iOS 업데이트 동반 예정, 정확한 버전·일정 확인 필요) —
  온디바이스 LLM 기반 앱 간 작업 처리를 표방.

## 기사에서 짚을 각도
1. **CUDA 생태계 격차와 무관한 시장** — 온디바이스 NPU는 추론 전용 소형 모델이 대상이라
   데이터센터처럼 소프트웨어 생태계 종속이 덜하다. 국산 팹리스(리벨리온 등)의 기회 구간이
   데이터센터보다 오히려 여기(엣지·온디바이스) 쪽일 수 있다는 관점으로 접근 가능.
2. **TOPS 인플레이션 경계** — 제조사 발표 TOPS를 그대로 실사용 체감 성능으로 옮기지 않는다.
   실제 앱(로컬 번역·이미지 생성 등) 반응속도·배터리 소모로 검증된 리뷰를 우선 인용.
3. **"AI PC 교체 수요"가 실제 매출로 이어지는가** — 40 TOPS 기준을 못 채우는 기존 PC 재고가
   여전히 많아 교체 사이클이 예상보다 느리다는 지적이 있다(확인 필요, 인텔·AMD 실적발표 코멘트 확인).
4. **메모리(HBM/LPDDR) 수요와의 연결** — 온디바이스 LLM이 커질수록 PC용 LPDDR·모바일 D램
   고용량화 수요가 늘어난다. `memory-chip-supercycle` 지식과 교차 인용 가능.

## 확인 필요
- 2026년 AI PC 출하량 실측치(기관명·발표 시점 특정).
- Copilot+ PC 실제 채택률(전체 PC 판매 대비 비중).
- 갤럭시 S26 지역별 칩셋 이원화 정확한 비율.
- 애플 M5 Max 메모리 대역폭 공식 수치(현재는 루머 단계로 인용됨).

Sources: [Panther Lake vs Ryzen AI 400](https://tech-insider.org/intel-panther-lake-vs-amd-ryzen-ai-400-2026/), [NPU Comparison 2026](https://localaimaster.com/blog/npu-comparison-2026), [Windows 11 Copilot+ PC Requirements](https://itdaily.com/news/workplace/windows-copilot-plus-pc-system-requirements/), [Apple M5 newsroom](https://www.apple.com/newsroom/2025/10/apple-unleashes-m5-the-next-big-leap-in-ai-performance-for-apple-silicon/), [엑시노스 2600 벤치마크 보도](https://www.businessplus.kr/news/articleView.html?idxno=107445), [스냅드래곤 8 엘리트 5세대 보도](https://www.betanews.net/article/view/beta202605220107)
