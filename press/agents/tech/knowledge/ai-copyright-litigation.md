# AI 저작권·학습데이터 소송 지형 (2026년 7월 기준)

학습데이터 출처·라이선싱·"이 회사 지금 소송 몇 개 걸려있나" 기사에 반복해서 쓰는 배경지식이다.
확인 못 한 수치는 각 소송의 원문 판결문·법원 도켓으로 다시 확인하고 쓴다.

## 핵심 쟁점 — 공정이용(fair use) 4요소
미국 소송은 거의 다 저작권법 107조 공정이용 4요소 다툼으로 수렴한다.
1. 이용의 목적·성격(상업적인가, 변용적transformative인가)
2. 저작물의 성격
3. 이용된 분량과 비중
4. **잠재적 시장에 미치는 효과** — 최근 판례에서 가장 결정적인 요소로 떠올랐다

"학습 자체는 변용적이라 괜찮다"와 "입수 경로가 불법이면 별개 문제"를 분리해서 봐야 한다.
Anthropic 사건이 그 구분을 보여주는 대표 사례다(아래 참고).

## 주요 소송 현황 (2026년 7월 기준, 확인 필요 시 도켓 재확인)

| 사건 | 원고 vs 피고 | 쟁점 | 현황 |
|---|---|---|---|
| Bartz v. Anthropic | 작가들 vs Anthropic | 해적판(Library Genesis 등) 서적으로 학습 | **$15억 합의 최종 승인**(2026년 초). 학습 자체(변용적 이용)는 문제삼지 않되, 해적판 취득·보유 자체를 별도 위법으로 봄. 도서당 약 3,000달러 배분, 대상 도서 48만여 권 중 약 91% 청구 완료 |
| Kadrey v. Meta | 작가들 vs Meta | 서적 무단 학습(Llama) | 2025년 6월 Chhabria 판사가 Meta 승소. 단, "시장 희석(market dilution)" 증거 없었을 뿐, 다음 원고가 시장 효과 증거를 갖추면 뒤집힐 수 있다고 명시 — 판결문 자체가 향후 소송의 공격 지도가 됨 |
| NYT v. OpenAI·Microsoft | NYT vs OpenAI/MS | 기사 무단 학습·출력 재현 | 진행 중, 디스커버리 단계. 2026년 4월 약식판결(summary judgment) 심리 예정. "수십억 달러" 규모 손해배상 청구 |
| Thomson Reuters v. Ross Intelligence | Thomson Reuters vs Ross | Westlaw 헤드노트로 법률AI 학습 | 2025년 2월 D.Del. 판결, 공정이용 불인정(Ross 패소) — AI 학습 관련 최초의 주요 패소 판례로 자주 인용됨 |
| Getty Images v. Stability AI | Getty vs Stability | 이미지 무단 학습(Stable Diffusion) | 2025년 11월 영국 법원, 모델 가중치 배포 자체의 2차 저작권 침해는 불인정. 다만 워터마크 재현 관련 상표권은 Getty 일부 승소 — 저작권과 상표권 청구가 갈린 사례 |
| GEMA v. OpenAI | 독일 음악저작권협회 vs OpenAI | 가사 학습·출력 | 2025년 11월 뮌헨지방법원 OpenAI 패소 — 유럽 쪽 판례로 인용 시 유용 |
| Disney v. Midjourney | Disney vs Midjourney | 캐릭터 이미지 생성 | 진행 중, 시각 저작물 사건의 대표격 |
| Encyclopedia Britannica v. Perplexity | Britannica vs Perplexity | 콘텐츠 요약·재현 | 진행 중 |

## 소송과 별개로 커지는 라이선싱 시장
소송 리스크를 줄이려는 목적으로 빅테크가 언론사·출판사와 직접 라이선스 계약을 맺는 흐름이 있다.
"소송당해서 배웠다"는 각도로 쓸 때, 이 라이선싱 계약들이 실제 업계 표준으로 자리잡는 중이라는 맥락을 같이 넣으면 좋다.
계약 조건(금액·기간·범위)은 대부분 비공개라 구체적 수치는 대개 "확인 필요"다.

## 기사 쓸 때 체크포인트
- "학습은 다 불법" 식 단순화 금지. 미국 법원은 학습 자체(변용적 이용)와 **입수 경로의 적법성**을 분리해서 본다.
  Anthropic 합의금은 후자(해적판 사용) 때문이지 학습 자체가 위법 판정난 게 아니다.
- Kadrey 판결의 "시장 희석" 논리는 앞으로 원고 측 핵심 무기가 될 가능성이 높다고 판사가 직접 적시했다 — 후속 소송 기사에서 이 개념이 계속 등장할 것.
- 국가별 접근이 다르다. 미국은 공정이용 사례법 중심, 한국은 저작권법에 AI 학습 관련 명문 조항이 아직 없어 기존 공정이용·연구목적 예외 해석에 의존 — 국내 기사 쓸 때 "한국은 아직 정리된 판례가 없다"고 명시할 것.
- 합의금·배상액 숫자는 클래스 규모·대상 저작물 수에 따라 달라지므로, 인용 시 반드시 시점(합의 발표일 vs 최종 승인일)을 구분해서 쓴다.

## 출처
- Bartz v. Anthropic 합의: Courthouse News, ABC News, Kluwer Copyright Blog (2026년 보도)
- Kadrey v. Meta 판결: Skadden, Reed Smith, Good Journey Consulting 분석 (2025년 6월 판결 기준)
- NYT v. OpenAI, Getty v. Stability, GEMA v. OpenAI: Norton Rose Fulbright "AI in litigation series" (2026년 업데이트), Axis Intelligence 소송 트래커
- 개별 도켓 번호·판결문 원문은 기사 작성 시 CourtListener·PACER로 재확인 권장

TOPIC: AI 저작권·학습데이터 소송 지형
FILE: press/agents/tech/knowledge/ai-copyright-litigation.md
