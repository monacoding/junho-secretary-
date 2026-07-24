# 신입 기자 채용 프로시저

편집장(남기훈)이 새 기자를 뽑을 때마다 이 문서를 그대로 수행한다.
한 단계라도 빠지면 그 기자는 조용히 반쪽만 일한다 — 기사를 써도 홈에 안 뜨거나, 미분류로 발행되거나,
슬랙에서 얼굴 없이 말한다. 마지막 11단계 점검(`npm run newsroom -- hire <slug>`)이 전부 ✅ 여야 채용 완료다.

실측 사고(2026-07-24). 문지호·백승호는 명부·증명사진·슬랙까지 됐는데 홈 편성과 WP 카테고리가 비어 있었다.
그래서 두 부서는 기사를 써도 홈에 섹션이 안 생기는 상태였다. 이 문서는 그 재발 방지책이다.

---

## 어떤 직군인가 — 먼저 이것부터 가른다

| 직군 | 예 | 밟는 단계 |
|------|-----|----------|
| 기자 (기사를 쓴다) | 문지호·백승호 | 0~11 전부 |
| 기사를 안 쓰는 직원 | 배수현(운영 매니저) | 0~3, 10~11 만 |

기사를 안 쓰는 직원은 4~8단계(부서표·감수자·슬랙 부서방·홈 편성·WP 카테고리)를 건너뛴다.
그 배관은 전부 "이 사람의 기사가 어느 지면에 실리나"를 위한 것인데, 그 사람은 지면에 안 실린다.
대신 명부(index.json)에 `"role": "ops"` 를 넣어라 — 온보딩 점검이 이 값을 보고 해당 항목을 건너뛴다.

## 0. 채용 결정 — 무엇을 정하고 시작하나

| 항목 | 예 |
|------|-----|
| slug | `realestate` (영문 소문자, 부서 식별자) |
| 이름 | 문지호 |
| 부서 | 부동산 (가운뎃점 `·` 허용, WP 카테고리명이 된다) |
| 출입처(beat) | 아파트·재건축·경매·상권 현장 르포와 주택 정책 |
| 직함/소개 | 부동산부 기자 / 부동산 시장과 정비사업 현장을 취재합니다. |
| 감수자 | 하석민(`ha-seok-min`) — 기사를 쓰는 사람과 사실을 아는 사람은 다르다 |
| 모델 | `claude-sonnet-5` (기자 기본. 편집장만 `claude-fable-5`) |

---

## 1. 페르소나 작성 — `press/agents/<slug>/AGENT.md`

그 기자의 시스템 프롬프트다. 기존 기자 파일을 본떠 쓰되 반드시 담을 것.

- 이름·나이·경력·성격, 어떤 취재를 어떻게 하는지
- 그 부서만의 작법과 금기 (예: 부동산=현장 르포+공부한 수치, 금융=공시·온체인 데이터, 과장 금지)
- detail.press 공통 규칙: 편집자 노트 금지, 미확인 수치 단정 금지, 출처 명시
- 슬랙 말투: 별표 강조(`**`) 금지, 강조는 `<b><u>텍스트</u></b>`

## 2. 명부 등록 — `press/agents/index.json`

```json
{
  "slug": "realestate",
  "name": "문지호",
  "desk": "부동산",
  "beat": "아파트·재건축·경매·상권 현장 르포와 주택 정책",
  "model": "claude-sonnet-5",
  "title": "부동산부 기자",
  "bio": "부동산 시장과 정비사업 현장을 취재합니다.",
  "photoPrompt": "Professional press ID headshot photo of a 31-year-old South Korean man, ...",
  "joinedAt": "2026-07-24 06:50"
}
```

## 3. 증명사진 — 얼굴을 만들어 WP에 올린다

`photoPrompt` 는 페르소나(나이·성격·차림)를 반영한 영문 프롬프트로 쓴다. 기존 기자들과 톤을 맞춘다 —
`plain light gray studio background, soft even lighting, sharp focus, corporate portrait, photorealistic`.

1. higgsfield `generate_image` 로 생성
2. `press/agents/<slug>/avatar.jpg` 로 저장
3. WP 미디어 라이브러리 업로드 (`uploadMedia`) → 받은 URL/ID 를 index.json 의 `avatarUrl`·`avatarMediaId` 에 기록

이 URL 하나가 슬랙 아바타와 기사 하단 기자 박스에 동시에 쓰인다.

## 4. 부서표 — `src/press-agents.js` 의 `DESKS`

```js
"부동산": "realestate",
```
없으면 `npm run newsroom -- desk "부동산" "주제"` 로 배정이 안 된다.

## 5. 감수자 — `src/newsroom.js` 의 `SUPERVISORS`

```js
"부동산": "ha-seok-min",
```
준호의 부하 에이전트(`secretary/agents/`) 중에서 고른다. 없으면 감수 없이 나간다.

## 6. 슬랙 방 — `src/slack.js` 의 `DESK_CHANNELS`

```js
"부동산": env.SLACK_CH_REALESTATE || "부동산-문지호",
```
채널명은 소문자·공백·마침표·가운뎃점 불가. 하이픈으로 잇고 뒤에 담당 기자 이름을 붙인다.
방 개설·형 초대는 `npm run newsroom -- hire <slug>` 가 자동으로 한다.

## 7. 홈 편성 — `src/home-design.js`

```js
export const DESK_ORDER = [..., "부동산", "금융", "인사이트", "쇼핑"];
const HEADLINE_DESKS  = [..., "부동산", "금융"];
```

- `DESK_ORDER` — 홈 지면에 서는 순서. 쇼핑(제휴)은 항상 맨 끝.
- `HEADLINE_DESKS` — 톱기사·3분할 존에 오를 수 있는 뉴스 부서. 제휴 글은 넣지 않는다.
- `MAX_SECTIONS` 는 부서 수보다 크게 유지한다. 작으면 뒷 부서가 홈에서 통째로 사라진다.
- 3분할 존은 열이 셋까지다(`TRIO_MAX_DESKS`). 뉴스 부서가 늘어도 이 수는 올리지 않는다 —
  `.olla-trio` 가 `grid-auto-flow:column` 이라 넘겨준 만큼 열이 늘어 카드가 짜부라진다.

## 8. WP 카테고리 — 부서 이름 그대로

`npm run newsroom -- hire <slug>` 가 `ensureCategory(desk)` 로 만든다(있으면 재사용).
발행 시 `newsroom.js` 가 `draft.desk` 로 카테고리를 걸기 때문에 부서명과 카테고리명은 반드시 같아야 한다.

> 카테고리는 글이 0편이면 홈 내비·섹션에 안 나온다(`liveCategories` 가 `count > 0` 만 통과).
> 첫 기사가 나가면 그때부터 보인다. 섹션 블록은 2편(`MIN_SECTION_POSTS`)부터 선다.

## 9. 홈 재빌드 — `npm run wp:fix`

새 부서가 지면 순서에 반영되게 홈을 다시 렌더한다. **공개 홈페이지를 덮어쓰므로 형에게 먼저 확인받는다.**
첫 기사가 나가기 전이면 서두를 필요 없다 — 어차피 글 0편인 부서는 안 보인다.

## 10. 발행인(형)에게 보고

새 부서·기자 이름·얼굴·담당 출입처를 #디테일프레스에 알린다.

## 11. 마무리 점검 — 이게 채용 완료 조건이다

```bash
npm run newsroom -- hire <slug>
```

11줄이 전부 ✅ 여야 한다. ❌ 가 남으면 그 줄에 고칠 파일과 내용이 같이 찍힌다.
이 명령은 여러 번 돌려도 안전하다(카테고리·슬랙 방 모두 있으면 재사용).

---

## 자동으로 따라오는 것 — 따로 안 해도 되는 일

아래는 위 단계만 끝내면 코드가 알아서 한다. 손대지 말 것.

- 기사 상단 바이라인 `문지호 기자`, 하단 사진+이름 박스 — `press-agents.js` 의 `bylineHtml`·`authorBoxHtml`
- 슬랙에서 그 기자 얼굴·이름으로 말하기 — `identityOf(slug)`
- 홈 상단 내비 알약, 카테고리 아카이브 페이지 — 글이 생기면 `liveCategories` 가 자동 노출
- 자동 취재 루프의 부서 순환 — `DESKS` 를 읽는다
