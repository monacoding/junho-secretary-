# AI 에이전틱 커머스 — 에이전트 결제·체크아웃 프로토콜 지형 (2026년 7월 기준)

ai-agent-ecosystem이 다루는 MCP·A2A·ARD는 "에이전트가 도구·다른 에이전트에 연결"하는 계층이다.
이 문서는 그 위에서 벌어지는 별개 전쟁 — "AI 에이전트가 사람 대신 실제로 돈을 지불하게 할 것인가"를 다룬다.
카드사·빅테크·결제사가 각자 표준을 밀고 있어 기사에서 이니셜(AP2·ACP·TAP 등)이 뒤섞이기 쉽다.

## 왜 새 프로토콜이 필요한가

- 기존 온라인 결제는 "사람이 카드번호·CVV를 입력"하는 것을 전제로 사기 탐지·인증(3D Secure 등)을 설계했다.
- AI 에이전트가 사용자 대신 검색·장바구니·결제를 자동 수행하면 가맹점·카드사 입장에서 "이 요청이 진짜 사용자 의도를 반영했는가"를 검증할 방법이 없다 — 봇 사기와 구분이 안 된다.
- 그래서 각 진영이 "에이전트의 구매 권한을 암호학적으로 증명"하는 계층을 별도로 만들고 있다.

## 주요 프로토콜 비교

| 프로토콜 | 주도 | 발표일 | 성격 | 핵심 메커니즘 |
|---|---|---|---|---|
| AP2 (Agent Payments Protocol) | Google, 60개+ 파트너(Mastercard·PayPal·Coinbase·Amex·Salesforce 등) | 2025-09-17(출처: Google Cloud 블로그) | 결제수단 불문 개방형 표준, 카드·스테이블코인 모두 대상 | Intent·Cart·Payment 3종 서명 Mandate(W3C Verifiable Credentials)로 의도→장바구니→결제 감사추적 확보 |
| ACP (Agentic Commerce Protocol) | OpenAI + Stripe 공동 개발 | 2025-09-29, ChatGPT 내 "Instant Checkout"과 동시 공개(출처: Stripe 뉴스룸) | 체크아웃·결제 완료에 특화, 가맹점 친화 | 특정 가맹점·금액·시간에 한정된 1회용 Shared Payment Token(SPT) 발급 |
| Visa TAP (Trusted Agent Protocol) | Visa | 2025-10-14(확인 필요 — 출처는 2차 정리 글, Visa 공식 발표 원문 재확인 권장) | 카드망 차원의 신원 검증 계층 | 암호서명 + 가맹점 바인딩 + 시간제한으로 "정당한 에이전트 vs 악성 봇" 구분 |
| Mastercard Agent Pay | Mastercard | 2025-04-29(확인 필요) | 카드망 차원, 기존 MDES(Digital Enablement Service) 확장 | Agentic Token 발급, 발급사(이슈어) 위험관리 유지 |
| x402 | x402 재단(오픈소스, Coinbase 관여) | 확인 필요 | API·데이터·컴퓨팅 자원의 "요청 단위 과금"에 특화, 소매 체크아웃과는 결이 다름 | HTTP 402 상태코드를 실제 결제 트리거로 활용 |

- 한 거래 안에서 여러 프로토콜이 계층으로 함께 쓰일 수 있다 — 예: MCP(도구 연결) + AP2(결제 권한 증명) + ACP(체크아웃 완료). "하나가 이겼다"는 식의 단순화는 피할 것.

## AP2의 3종 Mandate (기사에서 가장 자주 인용되는 구조)

1. **Intent Mandate** — 사용자의 최초 요청("흰 러닝화 사줘")을 캡처, 이후 전체 프로세스의 감사 근거.
2. **Cart Mandate** — 실제 상품·가격을 확정해 변경 불가능하게 기록, 사용자 승인 서명 포함("보는 대로 지불"을 보장).
3. **Payment Mandate** — Cart Mandate 내용과 결제수단을 안전하게 연결, Intent→Cart→Payment 전 구간 추적 가능.
- 목적은 세 가지 질문에 답하는 것 — 승인(Authorization, 사용자가 이 구매를 실제로 위임했는가), 진정성(Authenticity, 에이전트 요청이 사용자 의도를 정확히 반영하는가), 책임성(Accountability, 사기·오류 발생 시 누구 책임인가).

## 거버넌스 이동 — 벤더 표준에서 중립 기구로

- 2026년 5월 26일, FIDO Alliance가 Google AP2와 Mastercard "Verifiable Intent(VI, Google과 공동개발)"를 기증받아 개방형·커뮤니티 주도 거버넌스로 전환한다고 발표(출처: FIDO Alliance).
- MCP가 2025년 12월 Linux Foundation Agentic AI Foundation에 기증된 것과 같은 패턴 — 빅테크 단독 표준이 신뢰를 얻기 위해 중립 표준기구로 이관되는 흐름이 반복되고 있다.

## 기사 쓸 때 체크리스트

1. AP2(결제 권한·Mandate)·ACP(체크아웃·SPT)·TAP/Agent Pay(카드망 신원검증)·x402(API 단위 과금)를 성격이 다른 계층으로 구분했는가.
2. "OpenAI가 결제 표준을 냈다"고 뭉뚱그리지 말고 ACP는 Stripe와 공동개발, 실제 소비자 체감 기능은 ChatGPT "Instant Checkout"임을 구분할 것.
3. 발표일·주도사는 출처를 명시하고, 2차 정리 글에서 가져온 날짜(Visa TAP·Mastercard Agent Pay 등)는 "확인 필요"로 표시해 원 발표자료 재확인을 권장.
4. 거버넌스 이관(Linux Foundation, FIDO Alliance) 여부는 "표준 성숙도"를 가늠하는 신호이니 기사에 반영할 것.
