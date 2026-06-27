# junho-secretary — 개인 비서 "한준호"

태형의 개인 비서 **한준호**. 텔레그램으로 일정·할 일·리마인더·메시지·브리핑을 챙기고,
조선 엔지니어링(단위변환·선급/IMO/IACS 규격·기술문서 요약)과 AI 트렌드 브리핑까지 돕는다.
detail.press 발행 기능도 통합돼 있다. **외부 npm 의존성 0개** (Node 20+, `claude` CLI 구독 모드).

## 주요 기능
- **비서**: 일정/할 일/리마인더 기록·조회, 일일 브리핑, 메시지 초안
- **자동 알림**: 리마인더/일정 때가 되면 텔레그램으로 자동 푸시 (봇 내부 60초 틱)
- **조선 특화**: 단위변환(노트·kN·마력 등), 선급/IMO/IACS 규격 추적, 논문·회의록 요약
- **AI 브리핑**: arXiv 최신 논문 수집 → 한국어 요약
- **발행**: detail.press(WordPress) 기사·쿠팡 글 작성/발행

## 빠른 시작
```bash
cp .env.example .env      # 토큰 채우기 (TELEGRAM_BOT_TOKEN 등)
npm run claude:tg         # 텔레그램 비서봇 실행
npm test                  # 단위 테스트 (node --test, 자격증명 불요)
```

### CLI (자격증명 없이도 동작)
```bash
npm run secretary -- todo add "방수도료 발주 확인"
npm run secretary -- todo list
npm run secretary -- brief
npm run secretary -- "내일 오후 2시 선급 미팅 일정 잡아줘"
```

## 텔레그램에서 (봇에게 말 걸기)
- "우유 사기 할 일에 추가" / "남은 할 일 보여줘" / "우유 사기 끝냈어"
- "내일 2시 치과 일정 잡아줘" / "오늘 일정 뭐 있어"
- "이따 오후 6시 전화하라고 알려줘" / "매일 9시 약 먹기 알려줘"  ← 때 되면 자동 푸시
- "오늘 브리핑" / "12노트 m/s로" / "AI 브리핑" / "선급 IACS 규격 알려줘"

## 구조
```
src/
  secretary-store.js    데이터 레이어 (schedule/todo/reminders, KST)
  secretary-brain.js    의도분류·라우팅·브리핑
  claude-telegram.js    텔레그램 비서봇 + 자동 푸시 틱
  claude-agent.js       claude CLI 호출 헬퍼(runClaudeText/Json)
  secretary.js          CLI 진입점
  engineer-calc.js      단위변환(결정적)
  ai-brief.js           arXiv 수집 + 요약
  (wpapi/reporter*/coupang*/wordpress/wp-*/...)  detail.press 발행
.claude/skills/         비서·조선·AI·발행 스킬 정의
deploy/                 macOS 상시 실행(LaunchAgent)
```

## 상시 실행 (macOS)
```bash
BOT=claude-telegram npm run service:install   # 로그인 시 자동 시작 + 자동 재시작
```
> 모든 시각은 **KST** 기준. 봇이 도는 머신 타임존을 한국으로 두자(`.env` 의 `TZ=Asia/Seoul`).

## 설정 (.env)
`TELEGRAM_BOT_TOKEN`, `TELEGRAM_ALLOWED_CHAT_IDS`(권장), `SECRETARY_PUSH_CHAT_IDS`,
`DAILY_BRIEF_TIME`, `TZ`, (발행 시) WordPress 인증 등 — 자세한 건 `.env.example` 참고.
