# PLAN.md — D2R Helper 개발 계획 (Claude Code 실행용)

각 태스크는 독립적으로 완료·커밋 가능한 단위다. 위에서 아래로 순서대로 진행한다.
완료 기준(AC)을 모두 만족하면 체크하고 커밋한다.

---

## Phase 1 — 기반 + Tier 1 참고 DB

### T1.1 프로젝트 스캐폴딩
- [ ] decky-plugin-template 기반으로 초기화 (pnpm, rollup, TS strict)
- [ ] plugin.json 작성: name "D2R Helper", 아이콘 placeholder
- [ ] src/index.tsx: 퀵 액세스 패널에 "D2R Helper" 타이틀 + 빈 탭 4개 렌더 (룬워드 / 룬·큐브 / 크래프팅 / 브레이크포인트)
- [ ] vitest 셋업, 더미 테스트 1개 통과
- AC: pnpm run build 성공, 산출물에 index.js 생성

### T1.2 타입 및 데이터 스키마
- [ ] src/types.ts에 전체 타입 정의:
  - Rune { id, nameKo, nameEn, level, weaponMod, armorMod, shieldMod, order }
  - Runeword { id, nameKo, nameEn, runes: RuneId[], sockets, bases: BaseType[], ladderOnly, patchAdded, levelReq, mods: string[] }
  - CubeRecipe { id, category: 'rune'|'gem'|'upgrade'|'socket'|'uber'|'misc', inputs: string[], output: string, notesKo? }
  - CraftRecipe { id, type: 'blood'|'caster'|'safety'|'hitpower', slot, base, rune, gem, fixedMods: string[] }
  - BreakpointTable { class, form?, stat: 'fcr'|'fhr'|'fbr', frames: { frame: number, value: number }[] }
- [ ] scripts/validate-data.ts: zod 스키마로 data/*.json 전수 검증, pnpm run validate-data 등록
- AC: 빈 배열 JSON 5개로 validate 통과

### T1.3 Tier 1 데이터 입력
- [ ] runes.json: 룬 33종 전량 (엘~조드), 한/영 병기
- [ ] runewords.json: 룬워드 전량 (오리지널+확장+2.4/2.5/2.6 신규, 약 90종)
- [ ] cube_recipes.json: 룬 3:1 합성, 보석 합성, 아이템 업그레이드, 소켓, 우버 열쇠/장기, 주요 기타 레시피
- [ ] crafts.json: 4계열 크래프팅 전 슬롯
- [ ] breakpoints.json: 전 직업 FCR/FHR + 변신(늑대/곰) FCR/FHR, FBR
- [ ] 불확실 수치는 하단 "검증 필요"에 기록
- AC: validate-data 통과, 룬워드 수 ≥ 85

### T1.4 룬워드 탭
- [ ] 목록: 이름(한/영) + 룬 나열 카드형
- [ ] 필터: 텍스트 검색(한/영 이름·룬 이름), 소켓 수, 베이스 종류, 래더 전용 토글
- [ ] 상세 뷰: 룬 순서, 요구 레벨, 옵션 전문
- [ ] src/lib/search.ts: 필터 로직 순수 함수 + 테스트 (한글 초성 검색 포함 — 예: "ㅅㅅㄲㄲ" → 수수께끼)
- AC: 테스트 통과, 필터 조합 동작

### T1.5 룬·큐브 탭 / 크래프팅 탭 / 브레이크포인트 탭
- [ ] 룬 등급표 (order 순 정렬, 각 룬의 부위별 옵션)
- [ ] 큐브 레시피 카테고리별 아코디언
- [ ] 크래프팅 4계열 × 슬롯 표시
- [ ] 브레이크포인트: 직업 드롭다운 → 해당 표만 표시. 좁은 패널 고려해 2열(프레임/필요수치)
- AC: 4개 탭 모두 데이터 렌더, 게임패드 포커스 이동 가능

### T1.6 v0.1 마감
- [ ] 폰트 크기/여백 점검 (덱 화면 기준 가독성)
- [ ] README.md: 사이드로드 설치 방법
- AC: 빌드 산출물 zip 생성 스크립트 (`pnpm run package`)

---

## Phase 2 — Tier 2 DB 확장

### T2.1 유니크/세트 데이터 파이프라인
- [ ] scripts/convert_data.ts: 커뮤니티 오픈 데이터셋(예: blizzhackers/d2data 또는 d2r 데이터 덤프)을 uniques.json/sets.json 스키마로 변환
- [ ] 타입 추가: UniqueItem { id, nameKo, nameEn, base, qlvl, mods, category }, SetItem, SetBonus
- [ ] 변환 불가/누락 항목은 로그로 출력해 수동 입력 목록화
- AC: 유니크 ≥ 350종 변환, validate 통과

### T2.2 아이템 탭
- [ ] 새 탭 "아이템": 유니크/세트 전환, 카테고리 브라우징 + 검색(초성 포함)
- [ ] 세트 상세: 부분/풀셋 보너스 표시
- AC: 검색 100ms 이내 (사전 인덱스 빌드, lib/index.ts + 테스트)

### T2.3 파밍 탭
- [ ] farming.json: 85지역+면역표, 카운테스/헬포지 룬 범위, 갬블 ilvl 표, 라주크 소켓 표, 용병 요약, 레벨 구간별 사냥터
- [ ] 새 탭 "파밍": 섹션 아코디언
- AC: validate 통과, 렌더 확인

### T2.4 v0.2 마감
- [ ] 데이터 오탈자 검수 패스 (스크립트로 nameKo 누락/중복 id 검출)
- AC: package 산출물 생성

---

## Phase 3 — Tier 3 인터랙티브

### T3.1 백엔드 도입 (영속 저장)
- [ ] main.py: load_state()/save_state(json) 2개 메서드, 설정 디렉토리에 state.json 저장
- [ ] 프론트 storage.ts: @decky/api callable 래핑, 입력 즉시 저장(디바운스 500ms) — 덱 슬립 대비
- [ ] 저장 실패 시 UI 토스트
- AC: 재부팅 후 상태 복원 확인용 수동 테스트 절차를 README에 기록

### T3.2 보유 룬 필터 (킬러 기능)
- [ ] 룬워드 탭에 "내 룬" 모드: 룬별 +/- 카운터 (저장됨)
- [ ] lib/craftable.ts: 보유 룬으로 (a) 즉시 제작 가능 (b) 1개 부족 (c) 하위 룬 합성 경로로 가능 — 3단계 판정 + 합성 경로 제안 ("탈×3 → 랄")
- [ ] 합성 경로는 보석 요구 포함해 정확히 계산, 테스트 필수 (엣지: 조드 등 최상위, 순환 없음 검증)
- AC: craftable.ts 테스트 ≥ 10케이스 통과

### T3.3 홀리 그레일 트래커
- [ ] 새 탭 "그레일": 유니크/세트 체크리스트 (Phase 2 DB 재사용), 카테고리별 진행률 %
- [ ] 전체 진행률 요약 카드
- [ ] CSV 내보내기/가져오기 (d2-holy-grail 웹앱 포맷 호환) — lib/grail-csv.ts + 테스트
- AC: 체크 상태 영속, CSV 라운드트립 테스트 통과

### T3.4 런 카운터 + 타이머
- [ ] 새 탭 "런": 런 이름 선택(카운테스/메피/바알 등 프리셋+커스텀), 시작/랩/종료
- [ ] 기록: 런 수, 최근/평균 시간. 패널 닫혀도 타이머 유지 (timestamp 기반 계산, setInterval 의존 금지)
- AC: 패널 재진입 시 경과 시간 정확, lib/timer.ts 테스트 통과

### T3.5 MF 계산기
- [ ] 파밍 탭 내 섹션: MF 수치 입력 → 유니크/세트/레어 실효율 (감소 수익 공식)
- AC: 공식 테스트 (알려진 기준값: MF 300 → 유니크 실효 약 190%대 검증)

### T3.6 v1.0 마감
- [ ] 전 탭 성능/포커스 점검, 번들 크기 확인 (데이터 포함 < 5MB 목표)
- [ ] Decky 스토어 제출 요건 체크리스트 작성 (라이선스, README, 스크린샷)
- AC: package 산출물 + 제출 문서

---

## 검증 필요 (데이터 입력 중 불확실 항목 기록)
- **[블로커] runewords.json / crafts.json 미입력**: T1.3 빌더가 시간 초과로 중단되어 두 파일이 빈 배열(`[]`) 상태. T1.3 AC(룬워드 수 ≥ 85) 미충족 — 룬워드·크래프팅 데이터 입력을 이어서 완료해야 함. 검수 대상에서 제외됨(대조할 데이터 없음).
- `data/breakpoints.json`: 아마존/바바리안/소서리스 기본 FCR, 소서리스 라이트닝 FCR(117%→12프레임, 194%→11프레임)은 표본 대조로 확인됨. 그 외 네크로맨서 뱀파이어(트랭오울) 폼, 드루이드 늑대·곰인간 전 스탯 표는 전수 대조하지 못함 — 이미 파일 내 `uncertain`/`uncertainNote`로 표시된 항목(네크로 뱀파이어 FHR, 바바리안 FBR 2차 브레이크포인트, 곰인간 FBR 애니메이션 베이스)은 그대로 유효하니 유지.
- `data/cube_recipes.json`: `gem-magic-weapon-socket-low/mid/high`(매직 무기 소켓 생성 시 결과 아이템레벨 산정 방식)는 출처 간 서술이 엇갈려 표본 검증 범위에서 확인 못함 — uncertain 유지.

## 명시적 비범위
- 맵/좌표, 자동 줍기, 아이템 필터, 메모리·패킷 접근 일체
- 테러 존 등 온라인 API 연동 (v1.0 이후 별도 논의)
