# 상선제품개발팀 팀 에이전트 — 프론트엔드 계획

## 목표
Claude 웹 느낌의 상선제품개발팀 전용 AI 에이전트 프론트엔드(클릭 가능한 프로토타입).
실제 회사 LLM·DB 연결은 나중에, 지금은 mock으로 완결 동작 → 데모·발표에 바로 사용.

## 범위
- IN(이번): UI/UX, Chat·Agent 탭, @멘션 페르소나, 대화 맥락 저장(mock), 산출물 팀폴더 저장(mock), 한화오션 브랜딩
- OUT(나중): 실제 Cloudera AI 호출, SharePoint/레이크하우스 연결, Ranger 권한, 로그인/인증

## 스택 (기존 apps 관례 따름 — 빌드 불필요)
- 단일 `index.html` — React 18 + Tailwind + Babel standalone, 전부 CDN. `npm` 빌드 없이 브라우저에서 바로 열림.
- 아이콘: lucide (CDN)
- 저장: `localStorage` = mock DB
- LLM: mock 응답 엔진(페르소나별 스크립트). 실제 호출 지점은 `callLLM()` 한 함수로 격리 → 나중에 교체.
- 위치: `apps/team-agent/` — `index.html`, `mock-data.js`, `meta.json`

## 화면 구조
```
┌──────────────┬─────────────────────────────────────────┐
│ 사이드바 280px │ 상단바:  [Chat] [Agent]      @김태형 ▾    │
│  한화오션 로고 │─────────────────────────────────────────│
│  [+ 새 대화]   │                                          │
│  대화 히스토리 │   메인 영역 (탭에 따라 전환)              │
│   · 세션 1     │                                          │
│   · 세션 2     │                                          │
│                │                                          │
│  ─────────     │─────────────────────────────────────────│
│  📁 팀 공유폴더 │  입력창  (@멘션 자동완성)         [전송] │
└──────────────┴─────────────────────────────────────────┘
```
- Chat 모드: 메시지 스트림(사용자/에이전트 버블) + 하단 입력창
- Agent 모드: 작업 목록 → 실행 → 스텝 로그(Claude Code식 진행 표시) → 산출물 카드 → [팀 폴더에 저장]
- 팀 공유폴더: 모달/패널 — 저장된 산출물·문서 목록, 클릭해 열람

## 요구사항 → 구현 매핑
1. 팀 공유폴더(DB 연결) → `teamFiles`(localStorage), 사이드바+모달. 실 연결부: `saveToTeamDB()`
2. 메인=챗봇 → Chat 모드가 기본 진입
3. 상단 Chat/Agent 탭 → 탭 상태 전환
4. Agent 작업+산출물 저장 → Agent 모드, 작업 실행 뷰, 결과 `teamFiles`에 저장
5. Claude 웹 UI → 미니멀 레이아웃·넓은 여백·메시지 버블·좌측 세션 사이드바
6. 한화오션 느낌 → 오렌지(#F37321) 포인트 + 차콜/화이트 베이스, 로고 자리
7. 대화 맥락 저장 → `sessions`/`messages` localStorage 자동 저장·복원
8. @멘션 페르소나 → `@` 입력 시 팀원 자동완성 → 선택하면 그 페르소나로 전환(말투·전문성·작업이 사람별로 다르게)

## 데이터 모델 (localStorage mock)
- `sessions[]`  { id, title, mode, messages[], activePersona, createdAt }
- `messages[]`  { role, content, persona?, ts }
- `personas[]`  { id, handle:"@김태형", name, role, tone, expertise, avatarColor }
- `teamFiles[]` { id, name, kind, content, savedFromSession, ts }
- `tasks[]`     { id, title, steps[], status, output }  ← Agent 작업 템플릿

## 페르소나 예시 (mock)
- @김태형 — 상선제품개발팀 배관 책임엔지니어. 말투: 논리적·직설·근거 중심. 전문: 배관/가스선/규격.
- @팀장 — 의사결정·우선순위 관점, 신중한 말투.
- @신입 — 질문형·학습 관점.
(발표 데모에선 김태형 중심)

## 회사 연결 지점 (나중 — 코드에 주석으로 표시)
- `callLLM()`      → Cloudera AI GLM-5.2 (OpenAI 호환 엔드포인트)
- `retrieve()`     → embedqa + rerankqa RAG (팀 문서 검색)
- `saveToTeamDB()` → SharePoint / 레이크하우스
- 권한             → Apache Ranger(질문자 권한 반영)

## 구현 단계
- Phase 1 — 뼈대: 레이아웃, 탭, 브랜딩, mock 데이터 로드
- Phase 2 — Chat: 메시지 스트림, 입력, 맥락 저장/복원, @멘션 자동완성 + 페르소나 전환
- Phase 3 — Agent: 작업 실행 뷰, 스텝 로그, 산출물 → 팀폴더 저장
- Phase 4 — 팀 공유폴더 뷰
- Phase 5 — 폴리시: 전환 애니메이션, 반응형, 데모 시나리오 데이터 채우기

## 데모 시나리오 (발표용)
1. Chat: "@김태형 이 배관 배치 규격상 괜찮아?" → 김태형 말투·전문성으로 답변
2. Agent: "회의록 정리" 작업 실행 → 스텝 진행 → 산출물 → [팀 폴더에 저장]
3. 팀 공유폴더 열어 저장된 산출물 확인

## 성공 기준
- 브라우저에서 index.html 하나로 실행, 로그인 없이 데모 가능
- 8개 요구사항 모두 화면에서 클릭으로 시연됨
- 회사 백엔드 연결 지점이 함수 4개(callLLM/retrieve/saveToTeamDB/권한)로 명확히 격리
