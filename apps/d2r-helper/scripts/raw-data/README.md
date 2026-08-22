# raw-data — 원본 데이터 스냅샷

출처: [blizzhackers/d2data](https://github.com/blizzhackers/d2data) (MIT, D2R 3.0 반영), 2026-07-19 조회.
`scripts/convert_data.ts`가 읽는 입력 파일이며, 원본 `json/*.json`에서 변환에 필요한 필드만 남겨 트리밍했다(용량 절감 목적, 필드명은 원본 유지).

| 파일 | 원본 | 내용 |
|---|---|---|
| `uniqueitems.json` | `uniqueitems.json` | 유니크 아이템 433건 |
| `setitems.json` | `setitems.json` | 세트 아이템 140건 |
| `sets.json` | `sets.json` | 세트 35종 (전체/부분 세트 보너스) |
| `names-kor.json` | `localestrings-kor.json` | 위 3개 파일의 `index`/`set`/`name` 키 + `skillname*` 키만 추출한 공식 한국어 명칭 |
| `base-items.json` | `weapons.json`+`armor.json`+`misc.json` | 베이스 아이템 코드별 영/한 이름 + 타입 |
| `item-types.json` | `itemtypes.json` | 아이템 타입 코드 → UI 카테고리 |
| `skills.json` | `skills.json` | 스킬 ID → 영문 스킬명 (mods의 skill/charged/aura 등 par 파라미터 해석용) |

라이선스: 저장소는 MIT이나 원 데이터(아이템명·수치)는 Blizzard 게임 콘텐츠 — 비상업 팬 참고 도구 용도로 사용(T1.3 룬워드 데이터와 동일 판단 기준, `RESEARCH-uniques-sets.md` §1 참조).
