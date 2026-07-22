# 오픈소스·오픈웨이트 AI 모델 라이선스 지형 (2026년 7월 기준)

## 왜 알아야 하나
모델 출시·파생 모델(핀튜닝, 증류)·규제 기사에서 "오픈소스"라는 말이 가장 부정확하게 쓰이는 단어다.
라마·딥시크·젬마·큐원 모두 "오픈소스"로 불리지만 실제 라이선스 조건은 제각각이고, 그 조건이
바로 기업이 상용 서비스에 쓸 수 있는지·EU AI Act 의무를 면제받는지를 가른다.
[ai-model-lineup](ai-model-lineup.md), [ai-regulation](ai-regulation.md), [china-ai-industry](china-ai-industry.md)와
같이 쓰는 배경지식이다.

## 용어부터 정확히 — "오픈소스"와 "오픈웨이트"는 다른 말이다
- **오픈웨이트(open-weight)** — 학습된 가중치(weights) 파일을 내려받아 실행·미세조정할 수 있다.
  학습 코드·학습 데이터는 공개하지 않는 경우가 대부분이다.
- **오픈소스(OSI 기준)** — 가중치뿐 아니라 학습 코드와, 처음부터 모델을 재현·검증할 수 있을 만큼의
  데이터 정보까지 공개해야 한다. Open Source Initiative(OSI)가 2024년 "Open Source AI Definition(OSAID) 1.0"을
  이 기준으로 확정했다.
- OSI 입장은 명확하다 — **가중치만 공개하는 건 오픈소스가 아니다.** 라마·딥시크·큐원·젬마 전부
  이 엄밀한 정의로는 "오픈웨이트"이지 "오픈소스"가 아니다.
- 기사 원칙 — 라이선스 조건(재배포·상업적 이용·파생물 제한)까지 확인하지 않았다면 "오픈소스"
  대신 "오픈웨이트" 또는 "공개 모델"로 쓴다.
- OSI가 OSAID 1.1/2.0 개정을 2026년 4분기까지 추진 중이라는 보도가 있다(데이터 공개 기준 관련 — **확인 필요**).

## 주요 모델별 라이선스 비교

| 모델 | 라이선스 | OSI 승인 여부 | 핵심 제약 |
|---|---|---|---|
| Meta Llama 4 계열 | Llama Community License(커스텀) | 아니오 | 전월 기준 MAU 7억 명 초과 기업은 별도 라이선스 필요(사실상 빅테크 경쟁사 차단), EU 역내 개인·법인엔 멀티모달 모델 라이선스 미부여, 산출물로 non-Llama 모델 학습 금지, 파생물명은 "Llama"로 시작 |
| DeepSeek V3 / R1 | MIT License | 예(코드·가중치 모두) | 사실상 제약 없음 — 상업적 이용·증류(distillation)·재배포 자유 |
| Alibaba Qwen (오픈웨이트 라인업) | Apache 2.0 | 예 | 사실상 제약 없음. 단, Qwen3.7 Max/Plus 등 최상위 플래그십은 API 전용 비공개로 전환(오픈웨이트 아님) |
| Google Gemma | Gemma Terms of Use(커스텀) | 아니오 | 별도 "금지 용도 정책(Prohibited Use Policy)"을 하위 재배포자에게도 강제 전가, 구글이 일방적으로 서비스 이용 제한 가능 |
| Mistral (Small/Large 최신 라인업) | Apache 2.0(주력) + Mistral Research License 병행 | 주력 모델은 예 | 일부 연구용 모델은 비상업적 조건의 MRL 별도 적용 — 모델별로 반드시 개별 확인 |

주의. 표의 조건은 각 사가 자주 바꾼다. 기사 작성 시점에 반드시 해당 모델의 공식 라이선스 원문
(Hugging Face 모델카드의 LICENSE 파일, 또는 각 사 공식 페이지)을 다시 확인한다.

## 라이선스에서 반복 등장하는 제약 유형
- **MAU/규모 캡** — 라마식. 특정 규모 이상 기업엔 별도 협상 라이선스를 요구해 빅테크 경쟁사의
  무임승차를 막는 구조. "오픈"이라 부르지만 사실상 대기업 배제 조항이다.
- **지역 제한** — 라마 멀티모달 모델의 EU 역내 라이선스 미부여가 대표 사례. EU AI Act 리스크
  회피 목적이라는 해석이 많다(회사 공식 사유 확인 필요).
- **산출물 재사용 금지(output restriction)** — 모델이 만든 출력으로 경쟁 모델을 학습시키는 것을 금지.
  증류를 통한 저비용 경쟁 모델 등장을 막으려는 조항.
- **하위 재배포자 강제 전가(flow-down)** — 젬마식. 재배포자가 자기 서비스 약관에도 원본 라이선스의
  금지조항을 그대로 넣어야 한다. 안 지키면 원 제공사가 서비스를 원격으로 중단시킬 권리를 갖기도 한다.
- **파생물 네이밍 요구** — "Llama로 시작하는 이름" 같은 브랜드 조항. 상표 관리 목적.

## 규제와의 접점 — EU AI Act 제53조 오픈소스 면제
- EU AI Act는 범용AI(GPAI) 제공자에게 기술문서·저작권 정책 등 의무를 부과하지만,
  **"자유 오픈소스 라이선스"로 배포되는 모델은 일부 의무를 면제**한다(제53조 2항).
- 면제를 받으려면 세 조건을 동시에 충족해야 한다.
  ① 접근·사용·수정·배포를 허용하는 자유 오픈소스 라이선스로 배포.
  ② 가중치·아키텍처 정보·사용법 정보를 공개.
  ③ 유상 판매·수익화를 하지 않을 것.
- 면제를 받아도 **저작권 준수 정책 수립·저작권 유보사항 명시 의무는 남는다.**
- **결정적 예외 — 시스템릭 리스크(1025 FLOPs 이상 학습 연산량) 모델은 오픈소스여도 면제 자체가
  통째로 사라진다.** 초대형 모델은 "오픈소스라서 규제 열외"라는 방어가 통하지 않는다는 뜻.
- 이 구조 때문에 커스텀 제약이 붙은 라마 커뮤니티 라이선스·젬마 약관은 "자유 오픈소스 라이선스"
  요건을 충족하지 못할 가능성이 있다(법률 자문 없이 단정하지 않는다 — **확인 필요**).

## 기사 작성 체크리스트
1. "오픈소스"라고 쓰기 전에 학습 코드·데이터까지 공개했는지 확인했는가, 아니면 "오픈웨이트"가 정확한가.
2. 상업적 이용 여부를 다룰 때 MAU 캡·지역 제한·산출물 제한 세 가지를 각각 확인했는가.
3. 라이선스 원문 링크(Hugging Face LICENSE 또는 공식 약관 페이지)를 출처로 남겼는가.
4. EU 관련 기사라면 AI Act 제53조 면제 요건(무상·비수익화 포함)까지 충족하는지 구분했는가.

Sources: [Meta Llama Community License 분석](https://conductatlas.com/platform/meta/llama-community-license-agreement/),
[Open Source AI Definition 관련 논의](https://www.moesif.com/blog/technical/api-development/Open-Source-AI/),
[DeepSeek-R1 LICENSE(Hugging Face)](https://huggingface.co/deepseek-ai/DeepSeek-R1/blob/main/LICENSE),
[Gemma Terms of Use](https://ai.google.dev/gemma/terms), [Gemma Prohibited Use Policy](https://ai.google.dev/gemma/prohibited_use_policy),
[Mistral 라이선스 현황](https://www.testingcatalog.com/mistral-releases-mistral-small-4-model-under-apache-2-0-licence/),
[EU AI Act 제53조 오픈소스 면제 해설(Hugging Face)](https://huggingface.co/blog/yjernite/eu-act-os-guideai).
