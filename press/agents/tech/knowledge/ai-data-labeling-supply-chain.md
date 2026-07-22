# AI 학습데이터 공급망 — 데이터 레이블링·RLHF·합성데이터 벤더 지형 (2026년 7월 기준)

## 왜 알아야 하나
프런티어 모델 기사에서 "사후학습(post-training)"을 다룰 때 반드시 등장하는 배경이다. RLHF·평가(eval)·에이전트용 RL 환경 구축을 사람이 하는 산업이고, 최근엔 이 산업 자체가 빅테크 인수·소송·인력 논란의 무대가 됐다(Scale AI-메타 딜이 대표적). "리버스 acqui-hire"(`ai-reverse-acquihire.md`)와 맞닿아 있지만 초점이 다르다 — 저쪽은 인재 흡수 딜 구조, 이쪽은 데이터 벤더 산업 자체.

## 핵심 용어
- **데이터 레이블링(data labeling/annotation)**: 원본 데이터(텍스트·이미지·코드)에 사람이 정답·태그를 붙이는 작업. 사전학습용.
- **RLHF(인간 피드백 강화학습)**: 모델 출력 두 개 중 더 나은 것을 사람이 고르거나 점수 매기는 방식. 정렬(alignment)·사후학습 핵심 단계.
- **RL 환경/버리파이어(RL environments·verifiers)**: 에이전트가 실제로 행동하고 보상을 받는 시뮬레이션 과제(코딩·브라우저 조작·게임 등). 2025년 하반기부터 업계가 "레이블링"에서 이쪽으로 무게중심을 옮기는 중.
- **합성데이터(synthetic data)**: 실제 데이터가 아니라 모델이 생성한 학습용 데이터. 프라이버시 문제 회피, "데이터 월(data wall)" 대응 수단.
- **데이터 월**: 공개 웹 고품질 텍스트가 유한하다는 문제의식. 추정치로 공개 고품질 텍스트 총량 약 300조 토큰, GPT-4 학습에 6~13조 토큰 사용 — 2028년 전후 소진 예측이 나오나 이건 추정이지 확정된 수치는 아니다(확인 필요).

## 주요 벤더 프로필

| 기업 | 포지션 | 2024~26 수치(출처 확인) | 비고 |
|---|---|---|---|
| Scale AI | 원조 1위, 이제 메타 계열 | 2025.6 메타가 49% 지분에 143억 달러 투자, 이후 밸류 290억+ | CEO 알렉산더 왕이 메타 슈퍼인텔리전스랩 이동. 구글(연 2억 달러 규모 최대 고객)·MS·xAI·OpenAI가 딜 직후 거래 중단 — "경쟁사 소유 파이프라인에 미공개 모델 데이터를 흘릴 수 없다"는 중립성 문제 |
| Surge AI | 부트스트랩 독립계 1위 | 2024 매출 12억 달러, 계약직 약 5만 명·정직원 130명, 밸류 추정 150억~250억 달러(투자 라운드 미확정) | 무차입 흑자 운영. 고객에 OpenAI·MS·메타·앤스로픽 |
| Mercor | 급성장 독립계 | 2025 3.5억 달러 조달, 밸류 100억 달러 | 2025~26 오분류 소송, 해킹으로 계약자 SSN·W-9·면접 영상 유출 → 1주일새 연방소송 5건 |
| Handshake AI | 채용 플랫폼에서 피벗 | 2026.4 연환산 총매출 약 11억 달러(전년동기 대비 +349%), 순매출(계약자 지급 후) 약 4.5억 달러. 레거시 채용사업은 약 1.5억 달러로 축소 | 2026.1 Cleanlab 인수해 평가·RL 환경으로 확장. 원래 Gen Z 대상 취업 네트워크였던 회사의 "재창업" 사례 |
| Turing | 독립계 | ARR 3억 달러, 조달 2.25억 달러로 흑자 전환 | |
| Invisible Technologies | 데이터+에이전틱 워크플로 자동화 확장형 | 2025.9 시리즈에서 1억 달러 조달, 밸류 20억 달러+. 2024 매출 1.34억 달러(2020 대비 48배 성장) | Surge보다 폭넓게 "데이터→배포된 워크플로"까지 커버 |
| Toloka | RLHF·전문가 정렬 | 비상장, 규모 미확인 | 감사 추적(audit trail) 강점 내세움 |
| Appen | 레거시 1세대, 쇠퇴 중 | 매출 2023년 2.7억 달러→2025년말 2.31억 달러. 2024.3 구글 계약 종료로 FY24 -14%(2.343억 호주달러), H1 FY25 -10% | 생성형 AI 프로젝트 비중은 FY25 Q4 44%(전년 34%)로 늘려 방향 전환 시도 중이나 반등은 아직 미확인 |
| NVIDIA (Gretel 인수) | 합성데이터 툴 자체 내재화 | 2025.3 Gretel 인수, NeMo에 편입 후 "NeMo Data Designer"로 개명, Apache 2.0 오픈소스화 | 프라이버시 안전 정형데이터 증강에 강점 |

## 시장 구조 — 왜 4개사에 쏠리나
업계 추정으로 AI 학습데이터·RL환경 매출의 75% 이상이 Scale·Surge·Mercor·Handshake 4사에 집중된다(출처: Pebblous 분석, 자체 추정치라 확인 필요). 결정 변수는 규모나 가격이 아니라 **중립성**이다. 프런티어랩은 미공개 모델의 학습 데이터를 경쟁사가 지분을 가진 벤더에 맡기지 않으려 한다 — 메타의 Scale AI 지분 인수 이후 구글·MS·xAI·OpenAI가 즉각 이탈한 이유. 소규모 부트스트랩 Surge가 몸집 큰 Scale을 제치고 앞서 나간 배경이기도 하다.

## 노동·법적 이슈
- 2025~26년 Surge·Mercor·Scale을 상대로 계약직 오분류(misclassification) 소송이 다수 제기됨.
- Mercor는 2026년 해킹으로 계약자 주민등록번호·주소·세금서류(W-9)·녹화된 AI 인터뷰 영상이 유출돼 한 주에 연방소송 5건이 걸림.
- 임금: 2026년 초 기준 미국 AI 트레이너 프리랜서 평균 시급 약 31달러. 일반 어노테이션은 시간당 10~12달러부터, 기술 전문 태스크는 25~30달러, PhD급 전문가 평가는 시간당 50~200달러까지 분포(플랫폼·과제 난이도별 확인 필요, 정확한 표준 임금표는 없음).

## 흐름 — 어디로 가는가
- 파운데이션 모델이 이제 스스로 초벌 레이블링(pre-labeling)을 하면서, 사람 노동은 "엣지 케이스·주관적 판단·규제 도메인" 쪽으로 밀리는 중 — 레거시 대량 어노테이션 시장(Appen형)은 구조적으로 축소.
- 업계 무게중심이 "레이블링"에서 "RL 환경/버리파이어" 구축으로 이동 — 에이전트가 실제로 행동해보는 시뮬레이션 과제 수요 급증(Handshake의 Cleanlab 인수가 이 흐름의 사례).
- 데이터 어노테이션 시장 전체 규모는 2024년 12억 달러에서 2034년 102억 달러로 성장 전망(출처 추정치, 리서치사별 편차 큼 — 확인 필요).

## 확인 필요
- Scale AI의 현재(2026.7) 실제 매출·고객 이탈 후 재무 상태는 비공개라 추정치만 존재.
- Handshake AI의 "전문가 풀 50만 PhD" 등은 회사 측 마케팅 수치로 3자 검증 안 됨.
- 각사 밸류에이션은 라운드마다 언론 보도가 엇갈려 범위로만 제시.

## 출처
- [Pebblous — AI Training-Data Market Concentration](https://blog.pebblous.ai/blog/ai-data-supply-oligopoly/en/)
- [Sacra — Handshake, Indeed for data labelers](https://sacra.com/research/handshake-indeed-for-data-labelers/)
- [Sacra — Surge AI revenue, funding & news](https://sacra.com/c/surge-ai/)
- [Sacra — Invisible revenue, valuation & funding](https://sacra.com/c/invisible/)
- [The Information — Handshake, Mercor Revenue Surges](https://www.theinformation.com/articles/handshake-mercor-revenue-surges-demand-human-contractors-train-ai)
- [TechCrunch — Silicon Valley bets big on 'environments'](https://techcrunch.com/2025/09/21/silicon-valley-bets-big-on-environments-to-train-ai-agents/)
- [Kaizen AI Lab — Mercor 데이터 유출 소송](https://kaizenailab.com/blog/mercor-data-breach-five-lawsuits-ai-training-contractor-risk-2026/)
- [SiliconANGLE — Invisible raises $100M](https://siliconangle.com/2025/09/16/ai-data-provider-invisible-raises-100m-2b-valuation/)
- [Kalkine — Appen 주가·매출 하락](https://kalkine.com.au/news/technology/appen-ltd-asxapx-stock-falling-ai-data-labeling-market-disruption-revenue-decline)
