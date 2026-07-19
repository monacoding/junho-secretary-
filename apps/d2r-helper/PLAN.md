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
- [x] scripts/validate-data.ts: zod 스키마로 data/*.json 전수 검증, pnpm run validate-data 등록
- AC: 빈 배열 JSON 5개로 validate 통과

### T1.3 Tier 1 데이터 입력
- [x] runes.json: 룬 33종 전량 (엘~조드), 한/영 병기
- [x] runewords.json: 룬워드 전량 (오리지널+확장+2.4/2.5/2.6 신규) — 94종 입력
- [x] cube_recipes.json: 룬 3:1 합성, 보석 합성, 아이템 업그레이드, 소켓, 우버 열쇠/장기, 주요 기타 레시피
- [x] crafts.json: 4계열 크래프팅 전 슬롯 — 36종
- [x] breakpoints.json: 전 직업 FCR/FHR + 변신(늑대/곰) FCR/FHR, FBR
- [x] 불확실 수치는 하단 "검증 필요"에 기록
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
- [x] 폰트 크기/여백 점검 (덱 화면 기준 가독성)
- [x] README.md: 사이드로드 설치 방법
- AC: 빌드 산출물 zip 생성 스크립트 (`pnpm run package`)

---

## Phase 2 — Tier 2 DB 확장

### T2.1 유니크/세트 데이터 파이프라인
- [x] scripts/convert_data.ts: blizzhackers/d2data(scripts/raw-data/*) 를 uniques.json/sets.json 스키마로 변환
- [x] 타입 추가: UniqueItem { id, nameKo, nameEn, base, qlvl, levelReq, mods, category }, SetItem, SetBonus, ItemSet (src/types.ts)
- [x] 변환 불가/누락 항목은 로그로 출력해 수동 입력 목록화 (scripts/CONVERT-MANUAL-REVIEW.md, 실행 시 자동 갱신)
- [x] validate-data.ts에 uniques.json/sets.json zod 스키마 추가
- AC: 유니크 424종 변환(≥350 충족, 미구현 플레이스홀더 9건 제외), 세트 35개·세트아이템 140건, validate-data 통과

### T2.2 아이템 탭
- [x] 새 탭 "아이템": 유니크/세트 전환, 카테고리 브라우징 + 검색(초성 포함)
- [x] 세트 상세: 부분/풀셋 보너스 표시
- AC: 검색 100ms 이내 (사전 인덱스 빌드, lib/index.ts + 테스트) — src/lib/index.ts(buildItemIndex/searchItemIndex/filterItemIndex), test/index.test.ts 실데이터셋(유니크 424+세트아이템 140) 반복검색 성능 테스트 포함 15건 통과

### T2.3 파밍 탭
- [x] farming.json: 지역 21개(alvl85 헬 지역, 면역표 포함) + 카운테스/헬포지 룬 범위, 갬블 ilvl 표, 라주크 소켓 표, 용병 요약, 레벨 구간별 사냥터
- [x] 새 탭 "파밍": 섹션 아코디언
- [x] src/lib/farming.ts: 데미지 타입 멀티선택 → 면역 없는 지역만 필터 순수 함수 + 테스트(test/farming.test.ts, 7케이스)
- AC: validate-data 통과(지역 21개), vitest 전체 54건 통과, `pnpm run build` 성공(렌더 확인)

### T2.4 v0.2 마감
- [x] 데이터 오탈자 검수 패스 (스크립트로 nameKo 누락/중복 id 검출)
- AC: package 산출물 생성 — scripts/check-data-typos.ts(`pnpm run check-typos`) 신설: nameKo 누락, id 중복(파일 내부 + uniques.json↔sets.json 교차), 룬워드/크래프팅/파밍의 룬 id 참조, 세트↔세트아이템 상호참조 무결성 검사, 이상 0건. nameKo===nameEn(미번역 추정) 52건은 CONVERT-MANUAL-REVIEW.md 기존 기록(유니크 36+세트아이템 13+세트 3)과 정확히 일치 확인(신규 문제 아님). validate-data(8개 파일 전량 OK) + vitest 54건 통과 + `pnpm run build` 성공 재확인. version 0.1.0→0.2.0 갱신 후 `pnpm run package` → out/d2r-helper-v0.2.0.zip 생성 확인.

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
- **[해결] T2.4에서 발견: `data/breakpoints.json` 커밋 누락 복구**: T1.3에서 이미 완성돼 있던 브레이크포인트 34건(9~11번 항목 검증 필요 절 기존 서술과 내용 일치)이 실제로는 한 번도 커밋되지 않고 워킹트리에만 남아 있었음(HEAD 기준 파일은 여전히 `[]`) — T2.4 QA 중 발견해 별도 커밋으로 반영. `breakpointTableSchema`(scripts/validate-data.ts)와 `BreakpointTable`(src/types.ts)에는 `uncertain`/`uncertainNote` 필드가 선언돼 있지 않아(zod가 미선언 키를 조용히 strip) 파일 안의 우려 표시 6건이 스키마상 드러나지 않고 UI에도 노출되지 않음 — FarmingZone/RuneRange처럼 타입에 필드를 추가해 표시하는 건 T2.4 범위 밖이라 후속 과제로 남김.
- **[해결] runewords.json / crafts.json 입력 완료**: 과거 빈 배열이던 두 파일 입력 완료 — runewords.json 94건(AC 룬워드 수 ≥ 85 충족), crafts.json 36건. validate-data(zod) 통과. 상세 검수는 아래 항목 참조.
- **[수정] runewords.json `patchAdded` 표기 정리**: 23건이 `"1.10 (구 래더 전용, 현재 비래더 가능)"`처럼 서술형 문자열이라 RunewordsTab의 좁은 패치 필드에 긴 문장이 그대로 노출됐고, 래더 여부는 이미 `ladderOnly` 불리언과 중복이었음 — 순수 버전 `"1.10"`으로 통일(현 patchAdded 값: 1.09/1.10/1.11/2.4/2.6). zod가 `z.string()`이라 검증으로는 안 걸리던 문제.
- `data/breakpoints.json`: 아마존/바바리안/소서리스 기본 FCR, 소서리스 라이트닝 FCR(117%→12프레임, 194%→11프레임)은 표본 대조로 확인됨. 그 외 네크로맨서 뱀파이어(트랭오울) 폼, 드루이드 늑대·곰인간 전 스탯 표는 전수 대조하지 못함 — 이미 파일 내 `uncertain`/`uncertainNote`로 표시된 항목(네크로 뱀파이어 FHR, 바바리안 FBR 2차 브레이크포인트, 곰인간 FBR 애니메이션 베이스)은 그대로 유효하니 유지.
- `data/cube_recipes.json`: `gem-magic-weapon-socket-low/mid/high`(매직 무기 소켓 생성 시 결과 아이템레벨 산정 방식)는 출처 간 서술이 엇갈려 표본 검증 범위에서 확인 못함 — uncertain 유지.
- `data/runewords.json` 검수(94건, validate-data 통과, 소켓 수=룬 개수·룬 id 유효성·중복 id 전수 대조 통과): 룬 조합·소켓·레벨요구는 표본 대조로 대부분 정확했음(Enigma/Infinity/Grief/Spirit/Insight/Fortitude/Call to Arms/Last Wish/Beast/Phoenix/Doom 등 20여 종 대조, 2.6 신규 헬름 5종 Shael+Io 세트도 패치노트와 일치). 발견 후 수정 완료: `leaf`(꽃잎) mods에 `캐릭터 레벨당 방어력 +None` 파싱 버그(값 누락 템플릿 잔재)와 `flickering-flame`에서 잘못 복사된 것으로 보이는 "화염 스킬 데미지 +3%" 항목이 섞여 있었음 — 실제 Leaf(1.09, Tir+Ral, 스태프) 공식 옵션 기준 "방어력 +10"(레벨당 아님, 고정값)으로 정정하고 화염 스킬 데미지 항목 제거.
- **[확인 필요] `nameKo` 한글명 오역 의심 4건**: 자동 변환 과정에서 뜻이 어긋나거나 부자연스러운 번역으로 보이나, 공식 로컬라이제이션 원문을 직접 대조하지 못해 정정하지 않고 표시만 해둠 — 공식 용어 확인 후 일괄 수정 필요.
  - `delirium`: 현재 "대표위원"(delegate/representative 의미) — "Delirium"(섬망/광기)과 무관해 보임.
  - `lawbringer`: 현재 "법률위반"(법 위반이라는 뜻) — "Lawbringer"(법을 가져오는 자)와 반대 뉘앙스로 보임.
  - `pattern`: 현재 "은어"(은어=속어/jargon 또는 물고기 이름) — "Pattern"(무늬/패턴)과 무관해 보임.
  - `rhyme`: 현재 "제왕 운시" — 부자연스러운 조어로 보임, 공식 표기(예: "라임" 음역 등) 대조 필요.
- `data/runes.json`(이번 PR 범위 밖, 기존 파일): `hel` 룬의 `level` 필드가 0으로 기록돼 있음. 실제 헬 룬 요구 레벨은 33(다른 룬들의 +2 간격 순서상 Dol=31 다음)이며, `myth` 룬워드(hel+amn+nef, levelReq 33)의 "레벨=룬 중 최고 레벨" 정합성 검증 중 이 값으로만 33이 맞아떨어져 발견됨 — runewords.json 쪽은 정정 불필요(33 그대로 정확), runes.json의 hel level=0만 별도로 고쳐야 룬 탭 표시가 정확해짐.
- **[확인 필요] T2.1 uniques.json/sets.json 자동 변환 미확인 100건**: `scripts/CONVERT-MANUAL-REVIEW.md`(실행 시 자동 갱신)에 전체 목록 — 유니크 한글명 미확인 36건(주로 2.6+ 신규 콘텐츠, `RESEARCH-uniques-sets.md` §2 예측과 일치), 베이스 아이템 한글명 미확인 6건, mods 미변환/미확인 스탯 코드(주로 `skill`류 — 로컬 문자열에 해당 스킬명 자체가 없는 경우, `ffix1~6` 등 룬워드형 시설 코드, `randclassskill`/`skill-rand`/`dmg-elem` 등 특수 포맷 33건) — 자동으로 값은 보존하되 `[미확인:...]`/`[미변환:...]` 표시로 데이터에 남겨뒀으니 UI에서 그대로 노출되지 않게 주의.
- **[참고] `base-items.json`(raw-data) 한글 표기 스팟체크 이상 1건**: `Tulwar`(code `9fc`) 가 "털워"로 표기됨(통상 "탈와르"/"털와르") — raw-data 스냅샷 자체의 표기 오류로 보이나 400여 개 베이스 아이템 전수 검수는 T2.1 범위 밖이라 정정하지 않고 기록만 함.
- **[확인 필요] T2.3 `data/farming.json` 웹 리서치 기반 불확실 항목**: 여러 소스(maxroll/purediablo/d2runewizard/d2r.world 등) 교차 검증했으나 아래는 소스 간 수치가 엇갈리거나 원자료 대조를 못해 각 항목에 `uncertain`/`uncertainNote`로 표시함.
  - `zones` 중 늪지 구덩이 1~3층·하수도 1~2층·쿠라스트 사원 계열(랜덤 서브레벨)·월드스톤 성채 1~3층: 면역 몬스터 구성이 표본 대조가 아닌 요약 재인용 기준.
  - `countessRunes`: 나이트메어 상한(Ko vs Ort), 헬 상한(Lo vs Ist) — 다수설을 채택했으나 재검증 권장.
  - `hellforgeRunes`: 헬 난이도 최저 룬(Mal vs Hel) — 다수설(Mal)을 채택.
  - `larzukSockets`: 소켓 개수가 완료 난이도가 아니라 아이템 ilvl로 결정된다는 메커니즘은 확실하나, ilvl 구간별 카테고리 최대치 세부 수치는 소스 간 편차 있음.
  - `gamble.notesKo`의 서클릿 보너스 정확한 계산식은 미확정.

## 명시적 비범위
- 맵/좌표, 자동 줍기, 아이템 필터, 메모리·패킷 접근 일체
- 테러 존 등 온라인 API 연동 (v1.0 이후 별도 논의)
