---
name: engineer-calc
description: 조선/엔지니어링 단위 변환·계산 노트가 필요할 때. "12노트 m/s로", "100마력 kW로 변환", "5톤 kN", "단위 환산" 같은 요청에 사용.
---

# 조선 단위 변환·계산 노트 (한준호)

형이 자주 쓰는 단위를 **즉시·정확히** 환산한다. 추측 없이 결정적 계산(`src/engineer-calc.js`).

## 동작
- 텔레그램/CLI 에서 "값 단위 → 단위"를 보내면 `convert()`가 바로 환산해 답한다.
  예) "12노트 m/s로" → `12kn = 6.173328m/s`
- 코드: `src/engineer-calc.js` 의 `convert(text)` / `convert` 결과의 `note`.
- 의도 분류에서 `looksLikeCalc(text)` 가 참이면 자동으로 이 경로로 라우팅된다.

## 지원 차원·단위
- **속도**: m/s, km/h, kn(노트), mph
- **길이**: m, km, nm(해리), ft, in
- **질량**: kg, t(톤), lb
- **힘**: N, kN, kgf, tonf
- **동력**: W, kW, hp, PS(마력)
- **압력**: Pa, kPa, bar, MPa

> 차원이 다르면(예: 질량 t ↔ 힘 kN) 변환하지 않고 그 점을 알린다. 무게를 힘으로 보려면 `tonf`/`kgf` 사용.

## 계산 노트
복잡한 다단계 계산은 `calcNote(steps)` 로 가정·식·자릿수를 단계별로 남긴다.
중요한 수치는 **굵게**, 가정은 "가정:"으로 명시. 불확실하면 단정하지 말 것.

## 말투
"형, 12노트면 약 6.17 m/s야 ⚙️"

관련: [[engineer-rules]] [[engineer-techdoc]] [[secretary-briefing]]
