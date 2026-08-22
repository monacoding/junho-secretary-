---
name: report-design
description: 보고서·PDF 문서를 디자인/렌더링할 때(양식 개선, 새 보고서 템플릿, 인쇄 품질 문제). 인쇄 타이포·페이지 CSS·표지 패턴·표 규칙과 오픈소스 레퍼런스(Eisvogel/Typst/print CSS)를 담은 실전 체크리스트.
---

# 보고서 디자인 스킬 (2026-07-21 리서치 이식)

Markdown → HTML → Chrome headless PDF 파이프라인(`scripts/md-to-forge-pdf.mjs`(패턴포지), `scripts/md-to-argus-pdf.mjs`(한준호)) 기준의 문서 디자인 지식.

## 1. 구조 원칙 (컨설팅 보고서 문법)
- 피라미드 원칙 — 결론 먼저. 1페이지 요약(핵심 지표·결론·권고)을 문서 맨 앞에 둔다.
- 액션 타이틀 — 섹션 제목만 이어 읽어도 스토리가 되게 쓴다 ("2. 단상 액체" 보다 "2. 액체는 Darcy-Weisbach 로 끝난다").
- 표·그림마다 테이크어웨이 한 줄. 출처(source line)는 작게 하단에.
- 절제 — 색 2계열(브랜드+액센트) 이내, 서체 1종, 여백을 아끼지 않는다.

## 2. 페이지 세팅 (print CSS 표준)
```css
@page { size: A4; margin: 16mm 14mm 18mm; }          /* 절대단위(mm)만 사용 */
p { orphans: 3; widows: 3; }                          /* 외톨이 줄 방지, 기본 2보다 3이 확실히 낫다 */
h2, h3 { page-break-after: avoid; }                   /* 제목이 페이지 끝에 고아로 남는 것 방지 */
table, figure, .callout { page-break-inside: avoid; } /* 통짜 블록은 안 쪼갠다 */
tr { page-break-inside: avoid; }
thead { display: table-header-group; }                /* 페이지 넘어가면 표 헤더 반복 */
* { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
```
- 검증된 교훈: Chrome headless 에서 `position:fixed` 반복 푸터는 본문과 겹치거나(bottom 양수) 여백에서 잘린다(bottom 음수). 매 페이지 푸터가 꼭 필요하면 DevTools 프로토콜 headerTemplate/footerTemplate 이 정석이고, CLI 로는 문서 끝 정적 푸터로 타협한다.

## 3. 타이포 스케일 (인쇄 기준, pt)
- 본문 10~11pt, line-height 1.5~1.65. 한글은 line-height 하한을 1.6 쪽으로.
- 위계: h1 15~22pt / h2 12~18pt / h3 10.5~15pt — 스케일 비율 1.25~1.333 유지.
- 표 본문은 본문보다 1~1.5pt 작게(9pt 전후). 캡션·메타 7.5~8pt.
- 숫자 많은 표는 우측 정렬 + tabular numerals(`font-variant-numeric: tabular-nums`).
- 한글 폰트 스택: "Apple SD Gothic Neo", "Malgun Gothic" 폴백. 브랜드 폰트는 @font-face woff2 임베드.

## 4. 표지·아이덴티티 패턴 (Eisvogel 이식)
- 표지 문법: 배경색 면 + 상단 굵은 룰(rule, 4pt 급 액센트) + 로고 + 제목/부제/문서번호/날짜. 완전한 표지가 과하면 본문 1페이지 상단 "브랜드 밴드"(현 PF 방식)로 축약.
- 워터마크(DRAFT/CONFIDENTIAL)·페이지 배경은 표지에만. 본문은 종이색 유지.
- 문서번호 체계 유지: PF-<분류>-<YYMMDD>-<NN>(소연) / ARG-(한준호).

## 5. 색 운용
- 60(종이/배경 중립)-30(잉크/본문)-10(액센트) 배분. 액센트는 제목 언더라인·표 헤더 보더·키 숫자에만.
- 표: 헤더는 진한 배경+흰 글자, 본문 zebra 는 채도 없는 아주 옅은 톤(#f6~f8 급). 셀 보더는 연하게.
- 차트 색은 dataviz 스킬 검증 절차를 따른다.
- 특정 회사 무드 요청 시 design-refs 스킬(로컬 440개 DESIGN.md)에서 토큰 추출.

## 5.4 수식은 LaTeX 로 — 유니코드 흉내 금지
- PF 렌더러가 KaTeX 빌드타임 렌더를 지원한다: 블록 `$$...$$`, 인라인 `$...$`. ρv²/2 같은 유니코드 조합 대신 진짜 조판 수식으로 쓴다.
- 한글 첨자는 `\text{마찰}` 로 감싼다 (strict:"ignore" 라 안전). CSS·폰트는 로컬 node_modules/katex 에서 file:// 로 로드 — 네트워크 불필요.
- 표 셀 안 간단식(64/Re 등)은 텍스트 유지가 오히려 깔끔하다. 본문 유도식·정의식만 수식화.

## 5.5 도해는 필수다 — 글·표만 있는 보고서는 미완성
- 보고서마다 최소 2~3개의 도해를 넣는다. 종류: ① 개념 도해(스키매틱) ② 실계산 차트(상관식을 실제로 계산해 그린 곡선) ③ 결정 플로차트 ④ 유형 일러스트.
- 제작: md 파일 옆 `figures/gen.mjs` 로 SVG 를 코드 생성(재현 가능), md 에서 `![캡션](figures/x.svg)` 로 참조. PF 렌더러가 file:// 절대경로로 자동 해석.
- 차트는 dataviz 스킬 절차를 따른다 — 크기 시리즈는 시퀀셜 램프(엠버 밝기 단계, 밝기 단조성 확인), 곡선이 수렴하면 직접 라벨 대신 범례.
- SVG 함정: 텍스트 안의 `<` 는 `&lt;` 로 이스케이프해야 한다 (파싱 에러로 도해가 통째로 안 나옴).
- 각 도해에도 액션 타이틀(결론 문장)을 제목으로 박는다.

## 5.6 실물 이미지 소싱 — 그리는 것 + 가져오는 것 병행
- 구글 이미지는 직접 긁지 않는다(차단·라이선스 불명). 대신 위키미디어 커먼즈 API 로 검색한다.
  `curl "https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=<검색어>&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url|extmetadata|mime&iiurlwidth=1400&format=json"`
- extmetadata 의 LicenseShortName 을 확인하고, 캡션에 *(출처: Wikimedia Commons, CC BY-SA 4.0)* 식으로 표기한다. 태형 개인 참고자료(비상업)용이라 CC 계열이면 충분하고, 발행·상업 전환 시엔 라이선스 재검토.
- 다운로드는 md 옆 `figures/web/` 에 저장, 반드시 Read 로 열어 품질 검수 — 클립아트급·저해상도·주제 어긋난 이미지는 버린다 (검색어를 영문 전문용어로 좁히면 명중률 높음).
- 좋은 조합: 내 코드생성 도해(단순화 버전) + 커먼즈 원본(전체 정보 버전) 나란히 — Moody 선도에서 검증된 패턴.
- 큰 이미지·사진은 렌더러가 max-height 88mm 로 제한해 페이지 빈 공간을 막는다.

## 6. 검수 루프 (필수)
1. 렌더 후 `sips -s format png <pdf> --out <png>` 로 1페이지를 뽑아 Read 로 눈검수한다 (겹침·잘림·고아 제목).
2. 장문이면 마지막 페이지도 확인 (`qpdf --split-pages` 또는 Chrome 재렌더 범위 지정).
3. 표가 페이지에 걸치면 thead 반복·tr 비분할이 실제로 작동했는지 본다.

## 7. 레퍼런스 (더 파고 싶을 때)
- [Eisvogel (pandoc LaTeX 템플릿)](https://github.com/Wandmalfarbe/pandoc-latex-template) — 표지·타이틀바·헤더푸터 변수 설계가 교과서.
- [Typst Universe report 카테고리](https://typst.app/universe/search?category=report) — biz-report(비즈니스 다챕터·인포박스), ilm(미니멀), modern-technique-report 등 최신 레이아웃 아이디어.
- [print-css.rocks](https://print-css.rocks/) — CSS Paged Media 튜토리얼 전반.
- [PDFBolt print CSS 정리](https://pdfbolt.com/blog/optimizing-html-for-pdf) — 위 2장 스니펫 출처.
- 컨설팅 문법: [Slideworks — How McKinsey makes presentations](https://slideworks.io/resources/how-mckinsey-consultants-make-presentations).
