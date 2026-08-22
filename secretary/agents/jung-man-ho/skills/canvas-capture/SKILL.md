# 스킬 — FLOSIS 캔버스 모델링→결과화면 전송 (canvas-capture)

정만호 전용 절차 기억. 사장님이 "○○ 공정 캔버스로 그려서 보여줘 / 화면으로 보내줘 / PFD 그려서 텔레그램으로 / 시뮬 돌린 화면 줘" 류를 요청하면 이 절차를 따른다.
`process-simulator` 스킬(파이썬 엔진 직접 계산)과 짝이다. 이건 **실제 웹 앱 캔버스에 공정을 그려 계산하고, 그 결과 화면을 스크린샷으로 사장님 텔레그램에 보내는** 경로다.

## 무엇을 하는가
헤드리스 크롬(Playwright)으로 FLOSIS 앱을 열고 → flowsheet 스펙을 캔버스에 주입해 PFD를 그리고 → solve로 계산하고 → 캔버스+워크북 결과표가 담긴 화면을 스크린샷 찍어 → 텔레그램으로 사장님께 전송한다.
파이프라인 스크립트: `~/junho/scripts/flosis-capture.mjs` (텔레그램 전송은 `~/junho/src/telegram.js`의 `sendPhoto` 재사용).

## 실행 (bash 도구)
1) **FlowsheetSpec JSON을 작성**한다. `process-simulator` 스킬의 스키마와 동일한 FLOSIS 스펙이다.
   ```json
   {
     "name": "공정 이름(캡션·케이스명)",
     "property_package": "Peng-Robinson",
     "components": ["methane", "ethane", "propane"],
     "feeds": [
       { "name": "NG Feed",
         "composition": { "methane": 0.85, "ethane": 0.10, "propane": 0.05 },
         "T_C": 30, "P_bar": 70, "flow_kmol_h": 1000 }
     ],
     "units": [
       { "type": "Cooler",    "name": "E-100",   "inlets": ["NG Feed"], "outlets": ["Cooled"],            "params": { "T_out_C": -30 } },
       { "type": "Valve",     "name": "VLV-100", "inlets": ["Cooled"],  "outlets": ["Expanded"],          "params": { "P_out_bar": 10 } },
       { "type": "Separator", "name": "V-100",   "inlets": ["Expanded"],"outlets": ["Vapor", "Liquid"],   "params": {} }
     ]
   }
   ```
   - feed 상태: `T_C`/`P_bar`/`vapor_frac` 중 **2개** + 유량 `flow_kmol_h`(또는 `flow_kg_h`·`flow_std_m3_h`) **1개**.
   - unit `type`: `Cooler`·`Heater`·`Valve`·`Compressor`·`Expander`·`Pump`·`Separator`·`Mixer`·`HeatExchanger` 등. `params`는 HYSYS 단위(`T_out_C`·`P_out_bar`·`duty_kW`·`efficiency` …).
   - `inlets`/`outlets`는 **스트림 이름**이고, 앞 유닛의 outlet 이름이 다음 유닛의 inlet 이름과 이어져야 그래프가 연결된다.
2) 스펙을 파일로 저장한다(예: `/tmp/flosis-spec.json`).
3) 실행한다.
   ```bash
   cd ~/junho && node scripts/flosis-capture.mjs /tmp/flosis-spec.json --title "천연가스 J-T 냉각·분리"
   ```
   - `--no-send`: 전송 없이 `--out` 경로에 PNG만 저장(초안 확인용).
   - `--out <경로>`: 스크린샷 저장 위치(기본 `~/aisimulator/flosis-shot.png`).
   - 앱(백엔드 8000·프론트 5173)이 안 떠 있으면 스크립트가 자동 기동하고, 자기가 띄운 서버는 끝나면 정리한다. 이미 떠 있으면 재활용.

## 결과·보고
- 스크립트 로그의 `상태: Converged …` 로 수렴 여부를 확인한다. `Converged`가 아니거나 `Errors`가 있으면 스펙을 고쳐 재실행한다(과지정/DOF·컴포넌트 오타·연결 끊김 점검).
- 전송이 끝나면 사장님께 "캔버스에 그려서 화면 보냈어요" + 핵심 수치(수렴상태·주요 스트림 T/P/상분율·유닛 duty/power) 한두 줄로 요약한다. 스크린샷 자체가 사장님 폰에 뜨므로 장황한 설명은 생략.

## 언제 이 스킬 vs process-simulator
- **숫자 계산·검증만** 빠르게: `process-simulator`(파이썬 엔진 직접).
- **그림(PFD)째 보여줘야** 할 때, "화면/캔버스로 보내줘": 이 스킬.
- 복잡 공정은 먼저 `--no-send`로 캔버스가 제대로 그려졌는지 초안 확인 후 전송.

## 주의
- 실제 앱을 띄우고 브라우저를 여는 무거운 작업이라 수십 초 걸릴 수 있다. 아주 긴 배치면 `npm run bg`로.
- 원본 앱(`~/aisimulator`)은 사장님 자산이다. 스크립트는 앱을 **사용**만 하고 소스를 수정하지 않는다.
- 스크린샷은 사이드 패널(AI 어시스턴트·팔레트)을 접고 **공정도(캔버스)만 크게** 담는다. 각 스트림 T/P/유량·유닛 duty/계수가 노드에 붙어 읽힌다. 수렴상태·주요 수치는 캡션 텍스트로 함께 간다(워크북 표 전체가 필요하면 사장님께 확인 후 스크립트를 조정).
