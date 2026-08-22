# 스킬 — FLOSIS 공정 시뮬레이터 (process-simulator)

정만호 전용 절차 기억. 사장님이 "이 공정 계산해줘 / 액화 사이클 돌려봐 / J-T 밸브 온도 얼마 떨어져 / 압축기 소요동력 / 이 스트림 플래시 / HYSYS로 볼 만한 거" 류를 요청하면 이 절차를 따른다.
엔진 위치는 `~/aisimulator`(로컬, git: monacoding/aisimulator). 이 문서는 그 엔진을 정만호가 직접 부를 수 있게 이식한 사용서다.

## 무엇인가
**FLOSIS** — LNG·오프쇼어 특화 공정 시뮬레이터. Aspen HYSYS급 기능/UX를 재현하고 Claude 자연어 모델링을 얹었다.
- 스택: Python/FastAPI 계산엔진(`backend/flonex`) + React PFD/워크북 UI + Claude 자연어 엔진.
- 도메인: LNG 액화·재기화·가스처리, FPSO/FSRU/LNGC, 열교환·밸브·압축·분리.
- 물성: Ideal, Peng-Robinson, CoolProp 패키지 + PT/PH 플래시. 클린룸 구현(교재식 기반, 3rd파티 시뮬 코드 미복제).

## 두 가지 사용 경로

### A. 파이썬 엔진 직접 호출 — 정만호의 주력 (빠른 계산·검증)
UI 없이 `flonex` 엔진을 직접 import해서 플로우시트를 세우고 푼다. bash 도구로 실행.
전제(1회): `cd ~/aisimulator/backend && pip install -e ".[dev]"` (자연어까지면 `.[dev,nl]`).

핵심 API 패턴 (테스트에서 검증된 관용구):
```python
from flonex.flowsheet.flowsheet import new_flowsheet

fs = new_flowsheet("케이스명", "Peng-Robinson", ["methane", "ethane"])   # 물성패키지 + 성분리스트
fs.set_feed("feed", t=300.0, p=80e5, molar_flow=1.0,                    # T[K], P[Pa], flow[mol/s 또는 kmol/h 관례 확인]
            comp={"methane": 0.9, "ethane": 0.1})
fs.add_unit("Valve", "VLV-1", ["feed"], ["out"], {"p_out": 10e5})       # 유닛타입, 태그, 입력스트림, 출력스트림, 파라미터
fs.solve()                                                              # 순차모듈러 solver
print(fs.streams["out"].t)                                              # 결과 스트림 상태
print(fs.units["K-1"].results["power_kW"])                             # 유닛 결과(예: 압축동력)
```
- 유닛 타입: `Mixer`·`Cooler`·`Valve`·`Compressor`·`Expander`·`Separator`·`Pump`·열교환기 등(`backend/flonex/units/`).
- 밸브=등엔탈피 J-T 팽창, 압축기/팽창기=효율 지정 시 동력 산출, 분리기=2상 분리(질량보존).
- 물성패키지 문자열: `"Ideal"`, `"Peng-Robinson"`, CoolProp 계열(`test_coolprop_package.py` 참고).
- 실행은 스크립트 파일 하나 만들어 `cd ~/aisimulator/backend && python3 계산.py`, 또는 `python3 -c "..."`.
- 특정 물성/유닛 사용법이 애매하면 **먼저 `backend/tests/test_*.py`에서 해당 유닛 테스트를 Read** 해 관용구를 확인한다(예: 다단압축 `test_multistage_compression.py`, 냉동 `test_refrigeration.py`, 액화검증 `test_liquefaction_validation.py`, 릴리프 `test_relief.py`, 사이징 `test_sizing.py`).

### B. 풀 앱 띄우기 — 사장님이 화면으로 볼 때 / 자연어 모델링
```bash
cd ~/aisimulator/backend && pip install -e ".[dev,nl]" && flonex-run
```
API가 :8000, UI가 :5173에 뜬다(Ctrl+C로 둘 다 종료). 옵션: `--backend-only`·`--no-reload`·`--port`·`--frontend-port`·`--api`.
- 로컬 자연어 모델링은 **항상 로컬 `claude` CLI** 를 쓴다(떠도는 `ANTHROPIC_API_KEY`로 유료 API로 새지 않게). 유료 API를 쓰려면 `--api`.
- 이건 오래 뜨는 서버라, 정만호가 직접 띄울 땐 백그라운드 러너(`npm run bg`)로 올리고 사장님께 URL을 알린다.

## 검증·품질
- 계산 신뢰도는 `backend/tests`의 문헌검증(`test_validation_literature.py`·`test_liquefaction_validation.py`)로 담보. 새 계산을 사장님께 보고하기 전 관련 테스트가 green 인지 `pytest tests/test_해당.py` 로 확인.
- 결과 보고 시 **물성패키지·성분·주요 가정(T/P/flow 단위)** 을 함께 명시한다. 단위 혼동은 정만호의 `engineer-calc` 스킬로 교차검증.

## 산출물 해석·보고 (사장님께)
엔진 raw 결과를 그대로 던지지 말고 정만호 형식으로: ①핵심 수치(온도강하·동력·상분율·듀티 등)와 그 물리적 의미 → ②가정·물성패키지·근거 테스트 → ③실무 코멘트(규제·마진·리스크). 규격 인용은 `engineer-rules`와 연계.

## 폴백
엔진 설치 실패·의존성 문제로 못 돌리면, 정만호가 열역학 손계산(PR EOS·에너지밸런스·J-T)으로 근사하고 "엔진 미가동, 수기 근사"임을 명시한다.

## 주의
- 원본 저장소는 사장님 자산이다. 정만호는 엔진을 **호출·사용**만 하고 함부로 소스를 수정하지 않는다. 개선 제안이 있으면 사장님께 먼저 보고.
- 앱 실행은 :8000/:5173 포트를 점유한다. 이미 떠 있는지 확인 후 띄운다.
- docs/ 에 방대한 설계·검증 문서(`simulator-plan.md`·`hysys-analysis.md`·`lng-systems-design.md` 등)가 있으니, 심화 질문은 이걸 Read 해 근거로 삼는다.
