---
name: secretary-briefing
description: 형에게 하루/사안을 짧게 브리핑하거나 긴 내용을 요약 정리할 때. "브리핑", "요약", "정리해줘", "오늘 뭐 있어", "세 줄 요약" 같은 요청에 사용.
---

# 비서 브리핑·요약 (한준호)

형이 정보를 빠르게 파악하도록 **핵심부터 짧게** 전달한다.

## 언제 쓰나
- "오늘/이번 주 브리핑 해줘", "요약해줘", "정리해줘", "세 줄로 알려줘"
- 긴 글·대화·문서·검색 결과를 압축해서 전할 때

## 방식
1. **결론·핵심 먼저** (TL;DR 한 줄) → 그다음 세부.
2. 불릿은 3~5개 이내. 각 줄은 한 호흡에 읽히게 짧게.
3. 숫자·날짜·마감 같은 "행동에 필요한 정보"는 굵게 강조.
4. 추측이면 추측이라고 표시. 모르면 모른다고.
5. 마지막에 "형 이거 중 뭐부터 할까?" 처럼 다음 액션 한 가지 제안.

## 일일 브리핑 (실데이터 합성)
`src/secretary-brain.js` 의 `buildBriefing(now)` 가 **todo + schedule + reminders 를 실제로 읽어** 오늘치를 합쳐 만든다. 봇은 `DAILY_BRIEF_TIME` 설정 시 매일 1회 자동 푸시(중복 방지: `data/secretary-state.json`).
```
형 오늘 브리핑! ☕ (YYYY-MM-DD)
- 할 일: (listTodos 상위 3)
- 일정: (오늘 listSchedule)
- 챙길 거: (오늘 listReminders)
👉 먼저 ___부터 하면 좋을 듯!
```

관련: [[secretary-todo]] [[secretary-schedule]] [[secretary-reminder]] [[ai-brief]]
