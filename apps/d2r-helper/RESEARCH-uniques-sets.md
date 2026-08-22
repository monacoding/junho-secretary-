# RESEARCH-uniques-sets.md — T2.1 유니크/세트 데이터 소스 조사·검증

조사일: 2026-07-19. 목적: PLAN.md T2.1(유니크/세트 데이터 파이프라인) 착수 전 데이터 소스 확정과 스키마 매핑 규칙 수립.

## 1. 후보 데이터셋 비교

| 저장소 | 라이선스 | 최신 반영 패치 | 최근 업데이트 | 판정 |
|---|---|---|---|---|
| **blizzhackers/d2data** | MIT (GitHub API로 확인) | D2R 3.0 | 2026-05-25 (push), 2026-07-06 (활동) | **채택** |
| betenner/d2rdata | MIT | D2R 2.4 | 2022-05-15 (방치) | 기각 — 패치 2개 이상 뒤처짐 |
| pinkufairy/D2R-Excel | **라이선스 없음**(All rights reserved 기본값) | 최신(2026-05-21) | 활발 | 기각 — 라이선스 불명이라 재배포/데이터 임베드 리스크 |

**채택: `blizzhackers/d2data`** (https://github.com/blizzhackers/d2data)
- D2R CASC(게임 데이터 저장소)에서 추출한 `.txt` 원본을 JSON으로 그대로 옮긴 구조 — 가공 없이 원본 필드명 유지.
- `json/` 폴더에 `uniqueitems.json`(433건), `setitems.json`(140건), `sets.json`(35세트), `superuniques.json`, `itemtypes.json`, `itemstatcost.json`, `weapons.json`/`armor.json`/`misc.json`, 그리고 **`localestrings-kor.json`**(한국어 공식 로컬라이제이션 8,713건)까지 포함.

**라이선스 주의**: 저장소 자체는 MIT지만, 이는 "추출·변환 스크립트/저장소 구성"에 대한 라이선스이고 원본 데이터(아이템명·수치)는 Blizzard 게임 콘텐츠다. maxroll/diablo2.io/d2runewizard 등 기존 커뮤니티 도구도 동일 데이터를 공공연히 사용 중이며, 우리도 오프라인 팬 참고 도구(비상업, 사실 데이터 나열)로 동일 선례를 따르는 것으로 판단 — T1.3 룬워드 데이터와 같은 리스크 수준.

## 2. 필드 구조 확인 (실제 fetch 결과)

### uniqueitems.json (dict, key=행번호 문자열)
```json
{
  "index": "The Gnasher",      // 영문 표시명 — 로컬 스트링 키로도 그대로 쓰임
  "*ID": 0,
  "rarity": 1,
  "lvl": 7,                     // qlvl (드롭 quality level)
  "lvl req": 5,                 // 캐릭터 레벨 요구치 (qlvl과 별개!)
  "code": "hax",                // 베이스 아이템 코드
  "*ItemName": "Hand Axe",      // 베이스 아이템 영문명 (이미 조인되어 있음)
  "prop1": "str", "min1": 8, "max1": 8,   // 이하 prop/min/max 반복 (최대 12조)
  "version": 0                  // 0=클래식, 100=LoD (D2R 신규분 패치버전 태그 아님)
}
```

### setitems.json — uniqueitems와 거의 동일 구조 + `set`(소속 세트명), 부분세트 보너스는 `aprop{n}{a|b|c}`/`amin`/`amax` (세트 내 보유 개수별 추가 보너스).

### sets.json (35세트) — 세트 전체 보너스
```json
{
  "index": "Aldur's Watchtower",
  "name": "Aldur's Watchtower",
  "PCode2a": "att%", "PMin2a": 150, "PMax2a": 150,   // 부분 세트 보너스(P계열)
  "FCode1": "res-all", "FMin1": 50, "FMax1": 50,      // 풀세트 보너스(F계열)
  "UIClass": "dru"
}
```

### localestrings-kor.json (dict, key=영문 문자열 그대로) — **핵심 발견**
`uniqueitems.index`, `setitems.index`, `sets.name`이 **영문 그대로 이 파일의 key**이고 value가 공식 한국어 명칭이다.
```
"The Gnasher" -> "더 내셔"
"Aldur's Advance" -> "알더의 어드벤스"
"Aldur's Watchtower" -> "알더의 와치타워"
```
매칭률 검증 결과:
- 유니크 433건 중 397건 매칭(36건 미매칭)
- 세트아이템 140건 중 127건 매칭(13건 미매칭)
- 세트 35개 중 32개 매칭(3개 미매칭)

미매칭은 대부분 최근 추가 콘텐츠로 보임(예: `Wraithstep`, `Bane's Authority`류, `Bane's/Horazon's/Warlord's` 신규 세트 3종, `Ars Al'Diablolos` 등) — 이 스냅샷 시점 한국어 문자열 테이블이 아직 반영 전이거나 별도 확인 필요. 룬워드(`Enigma` 등)는 이 파일에 아예 없음 — 룬워드명은 게임 내 동적 조합 표기라 별도 문자열 키 체계이며, 이미 T1.3에서 수동 입력 완료된 영역이라 T2.1 범위 밖.

## 3. UniqueItem/SetItem/SetBonus 스키마 필드 대응표

| 스키마 필드 | 소스 | 비고 |
|---|---|---|
| `id` | 없음(생성 필요) | `nameEn` kebab-slug로 생성 — runes.json/runewords.json과 동일 컨벤션(`ancients-pledge` 식) |
| `nameEn` | `uniqueitems.index` / `setitems.index` | 그대로 사용 |
| `nameKo` | `localestrings-kor[index]` | §4 매핑 규칙 참조. 미매칭 36+13+3건은 별도 목록화 |
| `base` | `uniqueitems["*ItemName"]` | 이미 영문 베이스명이 조인되어 있어 weapons/armor/misc.json 역참조 불필요. **단, 스키마상 `base`의 언어가 미정** — nameKo/nameEn처럼 이중화할지, 영문 유지할지 구현 전 결정 필요(권고: 베이스 아이템도 이미 D2R 한글판에 고유 명칭이 있으므로 한글 표기가 사용자 경험상 자연스러움 → `baseKo`/`baseEn` 분리 검토 권고) |
| `qlvl` | `uniqueitems.lvl` | **`lvl req`(캐릭터 레벨 요구)와 혼동 주의** — 스키마엔 qlvl만 있으나 Runeword 타입처럼 `levelReq` 별도 필드 추가를 T2.1 구현 시 검토 권고 |
| `category` | `code` → weapons/armor/misc.json의 `type` → `itemtypes.json[Code].StorePage`(대분류: weap/armo/misc) 또는 `.UICategory`(세분류: axes/boots/rings/charm 등) | 대분류·세분류 중 어느 걸 `category`로 쓸지는 T2.2 탭 브라우징 UX(대분류 탭 vs 세분류 필터)에 따라 결정 |
| `mods` | `prop1..prop12`/`min`/`max` (세트는 `aprop`/`amin`/`amax` 추가) | **가장 큰 미해결 과제** — §5 참조. 원본은 스탯 코드일 뿐 사람이 읽는 한국어 문장이 아님 |
| `SetItem.set` | `setitems.set` | 세트명 원문, `Set.id`로 join |
| `SetBonus`(부분) | `setitems.aprop{n}{letter}`/`amin`/`amax` | 보유 개수별(2/3/4...) 보너스 — 몇 개째 보너스인지는 letter 접미사(a,b,c...) 순서로 유추, 그룹핑 로직 필요 |
| `SetBonus`(풀세트) | `sets.FCode{n}`/`FMin`/`FMax` | |
| `Set.partialBonus` | `sets.PCode{n}a`/`PMin`/`PMax` | 세트 2개 착용 시 보너스 |

## 4. nameKo 매핑 규칙

1. **1차 규칙(자동)**: `uniqueitems.index`/`setitems.index`/`sets.name` 문자열을 **정확히 일치**하는 key로 `localestrings-kor.json`에서 조회 → 값이 있으면 공식 한국어 명칭으로 채택. (D2R 클라이언트가 실제 로컬라이제이션에 쓰는 원본 문자열 테이블이므로 신뢰도 최상 — 별도 번역 불필요)
2. **2차 규칙(수동, 불확실 목록)**: 1차 규칙 미매칭 52건(유니크 36 + 세트아이템 13 + 세트 3)은 자동 채우지 않고 별도 "미확인" 목록으로 분리. 처리 순서:
   - a) 최신 패치(3.0 근접) 시점 `localestrings-kor.json` 재확인 스냅샷으로 재조회 (이번 조사에서 받은 파일이 몇 패치 전 스냅샷일 가능성 있음)
   - b) 그래도 없으면 T1.3에서 확립한 원칙(의미 있는 영단어는 번역, 고유명사는 통용 음역)에 따라 수동 작성 — 단, 룬워드 4건(`delirium`/`lawbringer`/`pattern`/`rhyme`)처럼 확정 없이 넘어가지 말고 이번엔 처음부터 "확인 필요" 표기 후 공식 소스 대조 전엔 데이터에 반영하지 않는 편을 권고(오역 부채를 늘리지 않기 위함).
3. **베이스 아이템명(`base`)**: 위 1차 규칙과 별개로, 베이스 아이템(`Hand Axe` 등)의 한국어명은 `localestrings-kor.json`에 없었음(무기/방어구 일반명은 다른 문자열 테이블 소속으로 추정) — 별도 소스 필요.

## 5. mods(옵션 텍스트) — 가장 큰 리스크, 별도 작업 필요

`uniqueitems`/`setitems`의 `prop*`/`min*`/`max*`는 스탯 **코드**(`str`, `res-fire`, `dmg%`, `skilltab` 등)일 뿐, 사람이 읽는 문장이 아니다. 이를 한국어 옵션 문장으로 바꾸려면:

- `itemstatcost.json`에서 스탯 코드 → `descfunc`(약 33종 포맷 패턴 번호) + `descstrpos`/`descstrneg`(문자열 테이블 키, 예: `"ModitemAttratvsM"`) 조회.
- 이 `descstrpos` 키들은 **`localestrings-kor.json`에는 없음** — 이건 이름 테이블이고, 스탯 문구 테이블은 D2R 클라이언트 설치 폴더의 `Data/local/lng/strings/*.json`(예: `item-modifiers.json`, `item-nameaffixes.json` 등, Blizzard 공식 한국어 템플릿, `%d` 플레이스홀더 포함) 쪽에 있을 것으로 추정됨 — 이번 조사에서 blizzhackers/d2data 저장소 안에서는 확인하지 못함(해당 리포는 `.txt` 파생 구조 데이터 위주, UI 문자열 테이블은 미포함).
- 따라서 옵션 문장 생성은 (a) `itemstatcost`로 스탯 종류 파악 → (b) 실제 게임 클라이언트의 로컬 문자열 파일(사용자 소유 정품 설치본에서 추출, 재배포 아님·개인 참고용)에서 공식 한국어 템플릿 매칭 → (c) `descfunc` 포맷 규칙(수치 부호/퍼센트/스킬트리 이름 삽입 등)을 재현하는 소규모 변환 스크립트, 이 3단계 조합이 필요. 룬/룬워드(T1.3)는 33종/94종 규모라 수동 작성이 가능했지만, 유니크 433종 × 평균 5~7모드 ≈ 2,000줄 이상은 수동 작성이 비현실적 — **변환 스크립트가 사실상 필수**.
- 이 작업은 T2.1의 "변환 스크립트" 범위 자체이자 규모가 가장 큰 부분이므로, 착수 전 로컬 문자열 파일 확보 가능 여부부터 확인 권고.

## 6. 결론 및 T2.1 착수 전 확인 필요 사항

1. **데이터 소스 확정**: `blizzhackers/d2data`(MIT, 패치 3.0, 활발히 유지보수) 사용.
2. **이름 매핑**: `localestrings-kor.json` 정확 일치 조회로 자동화 가능, 미매칭 52건은 목록화해 수동/재확인 처리(§4).
3. **`base` 필드**: 스키마에 언어 구분이 없어 구현 전 `baseKo`/`baseEn` 분리 여부 결정 필요.
4. **`qlvl`/`levelReq` 혼동 주의**: 소스에 `lvl`(qlvl)과 `lvl req`(캐릭터 레벨)가 별개 필드로 존재 — Runeword 타입처럼 스키마에 `levelReq` 추가 검토.
5. **`category`**: `itemtypes.json`의 `StorePage`(대분류)/`UICategory`(세분류) 중 T2.2 탭 UX에 맞는 것 선택.
6. **`mods` 생성이 최대 리스크**: 원본은 스탯 코드뿐이라 한국어 옵션 문장 자동 생성엔 D2R 클라이언트 로컬 문자열 파일(별도 확보 필요) + `descfunc` 포맷 재현 스크립트가 필요 — AC(유니크 ≥350종 변환)를 만족하려면 이 부분부터 실현 가능성 확인 후 착수 권고.
