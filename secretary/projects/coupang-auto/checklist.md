# 쿠팡 자동 수익 루프 — 체크리스트

목표: 형이 링크·상품을 지정하지 않아도, 웹 조사로 잘 팔릴 상품을 스스로 골라
detail.press 글 발행 + 유튜브 쇼츠 제작까지 무한 루프로 돌린다.

- [x] 쿠팡 파트너스 API 키 연결 (.env, goldbox/search/best/deeplink 검증)
- [x] 유튜브 업로드 인증 생존 확인 (살까말까 채널 UC9k1HMl_UOfoNb42oyaBcmA)
- [x] `src/coupang-scout.js` — 트렌드 조사 → 후보 수집 → 1개 선정
- [x] `src/coupang-bot.js` — 선정을 스카우트로 교체(폴백 유지) + 발행 후 쇼츠 위임
- [x] 쇼츠는 서지우(seo-ji-woo)에게 bg 러너로 detached 위임
- [x] 스카우트 단독 검증 (`npm run coupang -- --dry-run`)
- [x] 1사이클 실전 검증 (draft 발행 + 쇼츠 브리프 생성)
- [x] launchd 상시 루프 등록 (`com.junho.coupang-auto`)
- [x] 첫 발행분 검증 (2,634자·이미지 5장·단점 섹션)
- [x] 연속 루프 전환 + 쇼츠 큐 워커 분리
- [ ] 발행 페이스(현재 하루 ~90편) 형과 상의해 확정
