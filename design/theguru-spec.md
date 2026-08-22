<!-- 더구루(theguru.co.kr) 메인 페이지 실측 디자인 스펙 — detail.press 홈 재현용 이식 원본 -->

# 더구루(theguru.co.kr) 메인 디자인 스펙

작성일 2026-07-23. 실측 대상은 아래 원본이다.

| 구분 | 파일 | 크기 |
|---|---|---|
| 데스크톱 메인 HTML | `/tmp/guru-d.html` | 107,808 B |
| 모바일 메인 HTML | `/tmp/guru-m.html` | 58,391 B |

CSS 는 전부 외부 링크라 `curl` 로 받아 `/tmp/gurucss/` 에 저장했다. 파일명은 URL 의 `/` 를 `_` 로 바꾼 것이다.

| 역할 | 원본 URL |
|---|---|
| PC 레이아웃 | `/data/skin/layout/1/m20/images/css/index_cache.css` |
| PC 리셋·유틸(폰트 선언 포함) | `/data/skin/layout/1/m20/images/css/reset_cache.css` (index_cache 가 `@import`) |
| PC 모듈 | `/data/skin/layout/1/m20/images/css/module_cache.css` |
| PC 메인 블록 스킨 | `/data/cache/skin/1/index-cnts.css` |
| PC 헤더 배너 스킨 | `/data/cache/skin/1/head-cnts.css` |
| 공용 타이틀 테마 | `/data/cache/template/content/1/theme_title/index.css` |
| 모바일 리셋 | `/mobile/css/reset.css` |
| 모바일 콘텐츠 | `/mobile/css/content.css` |
| 모바일 미디어쿼리 | `/mobile/css/mquery.css` |
| 모바일 메인 블록 스킨 | `/data/cache/skin/1/mobile_main-cnts.css` |

표기 규칙은 이렇다. **[실측]** 은 위 파일에서 그대로 읽은 값이고, **[추론]** 은 실측값에서 계산하거나 구조로 미뤄 판단한 것이고, **[미확인]** 은 확인하지 못한 것이다. 실측값에는 `파일:줄` 근거를 남겼다.

---

## 1. 레이아웃 골격

### 1-1. 컨테이너 폭 · 여백

**[실측]** `index_cache.css:11~14`

```css
.body_wrap { position: relative; min-width: 1420px; overflow: hidden; background: #fff;}

.wrapper { position: relative; width: 100%; min-width: 1420px;}
.wrapper > div { position: relative; max-width: 1240px; margin: 0 auto; padding: 0 60px;}
.wrapper > div:after { content: ""; display: block; clear: both;}
```

**[실측]** 전역 `box-sizing: border-box` 선언은 없다(리셋에 없고, `box-sizing` 은 개별 규칙에만 등장). 따라서 content-box 계산이다.

**[추론]** 실제 콘텐츠 컬럼 폭 = **1240px**, 좌우 안쪽 여백 60px, 박스 총폭 1360px, 최소 뷰포트 1420px 에서 바깥 여백 30px씩. 즉 반응형이 아니라 **PC 고정폭 1240 + 1420px 이하는 가로 스크롤**이다.

전체 폭 히어로도 같은 폭 규칙을 다시 쓴다 — **[실측]** `index-cnts.css:11,24`

```css
.hdl_018_01 .slide_wrap .photo_box li a { position: relative; display: block; transition: none; text-align: right; max-width: 1240px; margin: 0 auto; padding: 0 60px;}
.hdl_018_01 .thumb_page { position: relative; max-width: 1240px; margin: 0 auto; padding: 0 60px;}
```

### 1-2. 그리드 시스템

**[실측]** `reset_cache.css:141~204` — float 기반 %-그리드다. 갭은 음수 마진 + 자식 마진.

```css
.column { position:relative; margin: 0 -10px;}
.column:after { content:""; display:block; clear:both;}
.column > * { position:relative; float:left; width: 100%;}
.column > * > * { position: relative; margin: 0 10px;}

.column.col02 > * { width: 50%;}
.column.col03 > * { width: 33.3333%;}
.column.col04 > * { width: 25%;}
.column.col05 > * { width: 20%;}
.column.col06 > * { width: 16.6666%;}

.column.m15 { margin: 0 -15px;}
.column.m15 > * > * { margin: 0 15px;}

.column.comlay > * { width: 33.3%;}
.column.comlay > *:first-child { width: 66.7%;}

.column.comlay_rev > * { width: 66.7%;}
.column.comlay_rev > *:first-child { width: 33.3%;}
```

**[추론]** 실제 갭

- 기본 `.column` → 좌우 10px씩 = **컬럼 간 20px**
- `.column.m15` → **30px** (메인 상단 3분할, 2:1 분할에 사용)
- 카드 블록 내부 `.arl_021_01 .column` / `.hdl_002_01 .column` 은 자체 오버라이드로 **24px** (`index-cnts.css:235~236`)

```css
.arl_021_01 .column { margin: -10px -12px 0;}
.arl_021_01 .column > * > * { margin: 0 12px;}
```

**[추론]** 4열 카드 실폭 = 1240 ÷ 4 = 310px, 카드 자체는 310 − 24 = **286px**.

### 1-3. 메인 섹션 DOM 순서 (데스크톱)

`/tmp/guru-d.html` 의 `body` 를 bs4 로 파싱해 위→아래 순서 그대로 뽑았다. **[실측]**

| # | 영역 | 클래스 | 내용 |
|---|---|---|---|
| 0 | 헤더(고정) | `#header` | 로고 + GNB + 상단 유틸 |
| 1 | 전체메뉴 서랍 | `.allnav_wrap` | swiper 로 접혀 있음 |
| 2 | 상단 배너 | `.top_banner` | 좌우 플로팅 광고 |
| 3 | **풀블리드 헤드라인 슬라이더** | `.single_wrap.main_top.topskin > .hdl_018_01` | 기사 10건 슬라이드, 검정 배경 |
| 4 | 섹션 타이틀 「기업&비즈」 | `.bs_tit` | |
| 5 | 3분할 존 | `.column.m15.col03` | ①`arl_005_01`(The BRIEF Daily Topic, 20건) ②`hdl_002_01`(카드 1) + `hdl_003_01`(리스트 3) ③`hdl_002_01`(카드 1) + `hdl_003_01`(당일 0건) |
| 6 | 섹션 타이틀 「금융·증권」 + 4열 카드 | `.bs_tit.c_red` + `.arl_021_01 > ul.column.col04` | 카드 4 |
| 7 | 2:1 존 | `.column.m15.comlay` | 좌 `mov_004`(영상), 우 `arl_076`(**많이 본 뉴스** 8건) |
| 8 | 섹션 타이틀 「건설·부동산」 + 4열 카드 | `.bs_tit` + `.arl_021_01` | 카드 4 |
| 9 | 배너 스트립 | `.banbox_wrap > .column.col05` | 광고 5칸 |
| 10 | 섹션 타이틀 「바이오·생활경제」 | `.bs_tit.c_sub` | |
| 11 | 2:1 존 | `.column.m15.comlay` | 좌 `hdl_018_02`(중형 헤드라인 슬라이드 1), 우 `arl_069_02`(썸네일+발췌 리스트 4) |
| 12 | 섹션 타이틀 「중소기업·IT」 + 4열 카드 | `.bs_tit.c_green` + `.arl_021_01` | 카드 4 |
| 13 | 배너 스트립 | `.banbox_wrap > .column.col05` | 광고 5칸 |
| 14 | 섹션 타이틀 「모빌리티」 | `.bs_tit.c_sub` | |
| 15 | 1:2 존(좌우 반전) | `.column.m15.comlay_rev` | 좌 `arl_069_02`(리스트 4), 우 `hdl_018_02`(중형 헤드라인) |
| 16 | 섹션 타이틀 「글로벌」 | `.bs_tit.c_green` | |
| 17 | **풀블리드 헤드라인 슬라이더(하단)** | `.single_wrap.topskin > .hdl_018_01` | 기사 10건 |
| 18 | 푸터 | `#footer.wrapper` | |

**[실측]** 타이틀은 항상 콘텐츠보다 **앞**에 온다. 근거는 `guru-d.html` 원문에서 `<div class="bs_tit c_red">…</div><div class="arl_021_01">` 처럼 같은 부모 안에서 타이틀이 먼저 닫히는 것.

**[추론]** #16 「글로벌」 타이틀 뒤에 wrapper 안 블록이 없고 바로 하단 풀블리드 슬라이더(#17)가 오므로, 하단 슬라이더가 「글로벌」 섹션의 본문으로 보인다. 확실치는 않다.

### 1-4. 섹션 간 수직 리듬

**[실측]** 블록 사이는 인라인 `<hr class='skin_margin' style='height:NNpx;'>` 로 띄운다. 데스크톱에서 쓰인 값은 30px×7, 20px×3, 15px×1, 10px×2. 모바일은 5px×10.

**[실측]** `index_cache.css:148` — `.main_wrap > div > .column { margin-top: 40px; margin-bottom: 40px;}`
**[실측]** `reset_cache.css:247` — `.mt40 { margin-top:40px !important;}` (본문 `.wrapper.mt40` 이 헤드라인 슬라이더 아래 40px 을 만든다)
**[실측]** `index_cache.css:141~142` — `#container, .article_top, .main_top { padding-top: 50px;}` / `#container > div { padding: 35px 0;}`

---

## 2. 타이포그래피

### 2-1. 폰트 패밀리

**[실측]** `reset_cache.css:3~37`

```css
@import url('https://fonts.googleapis.com/css?family=Rubik:400,300,400italic');
@import url('https://fonts.googleapis.com/css?family=Oswald:500');
@font-face { font-family: 'BinggraeMelona'; src: url('https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_twelve@1.0/BinggraeMelona.woff') format('woff'); font-weight: normal; font-style: normal; }
@font-face { font-family: 'RIDIBatang'; src: url('https://cdn.jsdelivr.net/gh/projectnoonnu/noonfonts_twelve@1.0/RIDIBatang.woff') format('woff'); font-weight: normal; font-style: normal; }
@font-face { font-family: 'Pretendard Variable'; font-weight: 45 920; font-style: normal; src: local('Pretendard Variable'), url('/data/fonts/PretendardVariable.woff2') format('woff2-variations');}
```

역할 정리.

| 용도 | 패밀리 | 근거 |
|---|---|---|
| 본문 기본(PC) | `맑은고딕, Malgun Gothic, Apple SD Gothic Neo, 돋움, Dotum, Helvetica, Droid Sans, AppleSDGothic, Arial, sans-serif` | `reset_cache.css:61~64` |
| 본문 기본(모바일) | `Apple SD Gothic Neo, Droid Sans, 맑은고딕, Malgun Gothic, 돋움, Dotum, sans-serif` | `_mobile_css_reset.css:26~32` |
| 디스플레이(섹션 제목·헤드라인·푸터 내비·검색) | **BinggraeMelona** (jsdelivr, projectnoonnu 무료 웹폰트) | `index_cache.css:23~24, 27, 155, 124` |
| 랭킹 숫자 | **Rubik** (Google Fonts) | `index-cnts.css:156`, `mobile_main-cnts.css:246` |
| 날짜/더보기(브리핑 위젯) | **Oswald** (Google Fonts) | `index-cnts.css:123,133` |
| RIDIBatang | 별 코너(`.star_tit_wrap`)에만 | `index_cache.css:187` |
| Pretendard | 회사소개 `.intro_wrap` 에만 사용, 메인엔 미사용 | `index_cache.css:332` |

### 2-2. 전역 리셋 값 — 이게 더구루 특유의 "빽빽함"의 정체다

**[실측]** `reset_cache.css:39~47, 61~68, 83`

```css
html, body, div, span, ... , input {
	margin:	0;
	outline:0;
	border:	0;
	padding:0;
	-webkit-text-size-adjust: none;
	-webkit-font-smoothing: antialiased;
	letter-spacing: -0.06em;
}

body, html {
	font-family: 맑은고딕, Malgun Gothic, Apple SD Gothic Neo, 돋움, Dotum, Helvetica, Droid Sans, AppleSDGothic, Arial, sans-serif;
	color: #363636;
	font-size: 13px;
}
h1, h2, h3, h4, h5, h6 { font-size: 13px;}
a { color: #363636; text-decoration:none;}
```

핵심은 두 가지다. **모든 요소에 `letter-spacing: -0.06em`** 이 걸려 있고, **기본 폰트 크기가 13px**, **h1~h6 도 전부 13px 로 리셋**되어 크기는 블록별 CSS 가 전부 지정한다.

**[실측]** `reset_cache.css:114` — `.ffd { font-size: 12px; letter-spacing: -0.03em;}` (발췌문 전용 클래스)

### 2-3. 실측 타이포 표 (데스크톱)

| 역할 | 셀렉터 | size | weight | line-height | letter-spacing | color | 근거 |
|---|---|---|---|---|---|---|---|
| 대형 헤드라인 제목 | `.hdl_018_01 … a b em` | 40px | (상속 normal) | 1.3 | -0.02em | #fff | `index-cnts.css:19` |
| 대형 헤드라인 부제 | `.hdl_018_01 … a b i` | 14px | normal | 1.5 | -0.06em(전역) | #ddd | `index-cnts.css:20` |
| 중형 헤드라인 제목 | `.hdl_018_02 … a b em` | 26px | (normal) | 1.2 (max-h 32px) | -0.06em | #fff | `index-cnts.css:217` |
| **섹션 제목** | `.bs_tit h2 a` | **26px** | (normal) | — | **0** | 브랜드색 | `index_cache.css:157` |
| 섹션 더보기 | `.bs_tit > a` | 13px(상속) | normal | — | 0 | 브랜드색 | `index_cache.css:158` |
| 위젯 제목 | `.tit_set h2 / h2 a` | 17px | (normal) | — | -0.06em | #363636 | `theme_title/index.css:42~43` |
| **카드 제목** | `.arl_021_01 .art_box > a h2`, `.hdl_002_01 …` | **19px** | **bold** | **1.4** (max-h 54px) | -0.06em | **#363636** | `index-cnts.css:239, 101` |
| 카드 발췌문 | `… a p.ffd.clamp.c2` | **12px** | normal | **1.6** (h 39px) | **-0.03em** | **#808080** | `reset_cache.css:114,127`·`index-cnts.css:240` |
| 리스트 제목(썸네일 우측) | `.hdl_003_01 … a h2` | 17px | bold | 1.5 (max-h 102px) | -0.06em | #222 | `index-cnts.css:258` |
| 리스트 제목(발췌 동반) | `.arl_069_02 … a h2` | 17px | bold | 1.5 (max-h 52px) | -0.06em | #222 | `index-cnts.css:45` |
| 리스트 발췌문 | `.arl_069_02 … a p` | 12px(.ffd) | normal | 1.6 (max-h 39px) | -0.03em | #808080 | `index-cnts.css:46` |
| 랭킹 항목 제목 | `.arl_076 … .txt_box h2 > span` | 17px | **normal**(1~3위만 bold) | 1.6 | -0.06em | #222 | `index-cnts.css:155,168~170` |
| 랭킹 숫자 | `.arl_076 … .rank` | **29px** | 700 | 1 | -0.06em | #999 (1~3위 #222) | `index-cnts.css:156,165~167` |
| 브리핑 날짜 | `.arl_005_01 … a i` | 13px | normal | — | **0** | #38d3fb | `index-cnts.css:123` |
| 브리핑 제목 | `.arl_005_01 … a b` | 15px | (normal) | 1.4 (max-h 41px) | -0.06em | #fff | `index-cnts.css:125` |
| 영상 캡션 | `.mov_004 .art_txt` | 15px | — | 1.4 | -0.06em | #fff | `index-cnts.css:88` |
| GNB | `#gnb > li > a` | 16px | 500 | 47px/50px | -0.02em | #fff | `index_cache.css:44~45` |
| 푸터 내비 | `.foot_nav li a` | 14px | — | — | -0.02em | #ede6e0 | `index_cache.css:124` |
| 푸터 본문 | `#footer p` | 12px | — | 1.7 | 0 | #888 | `index_cache.css:117` |

**날짜·기자명에 대해** — **[실측]** 데스크톱 메인에는 **별도의 날짜/기자명 요소가 없다**. 발췌문 첫머리에 `[더구루=정등용 기자]` 가 본문 그대로 들어가 있을 뿐이다(`guru-d.html`, `.arl_021_01` 카드 예시). 날짜·기자명이 독립 필드로 나오는 건 모바일뿐이다.

**[실측]** 모바일 — `mobile_main-cnts.css:135` (날짜), `:171` (기자명)

```css
.m_hdl_003 .art_box b { display: block; font-size: 13px; color: #999; font-weight: 400;}
.m_arl_010 .lt_tcell > div > b { font-weight: 200; font-size: 13px; color: #666;}
```

---

## 3. 색상 팔레트

### 3-1. 브랜드 / 섹션 강조색

**[실측]** `module_cache.css:4~9`

```css
.c_black { color: #363636 !important;}
.t01 { color: #2abfe5 !important;} /* 공통 텍스트 컬러 */
.t02 { color: #bd7acc !important;} /* 부제목 등 포인트 텍스트 컬러 */
.c01 { background-color: #2abfe5 !important; color: #fff !important;} /* 공통 배경 컬러 */
```

**[실측]** `index_cache.css:155~167` — 섹션 타이틀은 색상 변형 4종이다.

```css
.bs_tit { position: relative; font-family: 'BinggraeMelona', 맑은고딕, Malgun Gothic, Apple SD Gothic Neo, 돋움, Dotum, Helvetica, Droid Sans, AppleSDGothic, Arial, sans-serif;}
.bs_tit h2 { border-bottom: 1px solid #2abfe5; padding-bottom: 11px; margin-bottom: 20px;}
.bs_tit h2 a { font-size: 26px; color: #2abfe5; letter-spacing: 0;}
.bs_tit > a { position: absolute; right: 0; bottom: 15px; letter-spacing: 0; color: #2abfe5;}

.bs_tit.c_sub h2 { border-color: #bd7acc;}
.bs_tit.c_sub h2 a, .bs_tit.c_sub > a { color: #bd7acc;}

.bs_tit.c_green h2 { border-color: #03968b;}
.bs_tit.c_green h2 a, .bs_tit.c_green > a { color: #03968b;}

.bs_tit.c_red h2 { border-color: #a6170c;}
.bs_tit.c_red h2 a, .bs_tit.c_red > a { color: #a6170c;}
```

**[실측]** 이 페이지에서의 색-섹션 매핑은 이렇다.

| 섹션 | 클래스 | 색 |
|---|---|---|
| 기업&비즈 / 건설·부동산 | (기본) | `#2abfe5` 시안 |
| 금융·증권 | `.c_red` | `#a6170c` 다크 레드 |
| 바이오·생활경제 / 모빌리티 | `.c_sub` | `#bd7acc` 라일락 |
| 중소기업·IT / 글로벌 | `.c_green` | `#03968b` 틸 |

### 3-2. 전체 팔레트

| 토큰 | HEX | 쓰임 | 근거 |
|---|---|---|---|
| brand | `#2abfe5` | 기본 섹션색, 링크 포인트, `.hdl_003_01` 썸네일 좌측 5px 바 | `module_cache.css:5`, `index-cnts.css:257` |
| brand-alt(밝은) | `#38d3fb` | 브리핑 위젯 날짜·더보기 | `index-cnts.css:123,133` |
| brand-deep | `#1694b5` / `#2d7b8f` / `#348fa7` | 브리핑 위젯 보조선·스크롤바 | `index-cnts.css:118,121,124,131` |
| sub(라일락) | `#bd7acc` | `.c_sub` 섹션, `.arl_069_02` 썸네일 좌측 바, 모바일 랭킹 1~3위 | `index_cache.css:161`, `index-cnts.css:44`, `mobile_main-cnts.css:248` |
| green | `#03968b` | `.c_green` 섹션 | `index_cache.css:163` |
| red | `#a6170c` | `.c_red` 섹션 | `index_cache.css:166` |
| text-strong | `#222` | 리스트 제목, 랭킹 1~3위 숫자 | `index-cnts.css:45,155,258,167` |
| text-base | `#363636` | body 기본, 카드 제목, 링크 기본 | `reset_cache.css:63, 83` |
| text-muted | `#808080` | 발췌문, 슬라이드 넘버 | `index-cnts.css:240,46,201` |
| text-dim | `#999` | 랭킹 숫자(4위~), 모바일 부제·날짜 | `index-cnts.css:156`, `mobile_main-cnts.css:135` |
| text-footer | `#888` | 푸터 본문 | `index_cache.css:117` |
| line-strong | `#848484` | `.tit_set.ts01` 위 선 | `theme_title/index.css:46` |
| line-card | `#dedede` | 카드 테두리, `.tit_set.ts01` 아래 선 | `index-cnts.css:237,99` |
| line-list | `#e0e0e0` | 랭킹 리스트 구분선 | `index-cnts.css:147` |
| line-thin | `#ddd` | 썸네일 테두리, 모바일 리스트 구분선 | `index-cnts.css:151` |
| line-box | `#ccc` | 배너 스트립 테두리 | `index_cache.css:176` |
| header/footer bg | `#333740` (실제 `rgba(51,55,64,.9)`) | 고정 헤더, 푸터 | `index_cache.css:27, 114` |
| hero bg | `#000` / `#222` | 풀블리드·중형 헤드라인 배경 | `index-cnts.css:4,211` |
| page bg | `#fff` | | `index_cache.css:11` |
| 모바일 page bg | `#efefef` | | `_mobile_css_reset.css:26~32` |

### 3-3. 카테고리 라벨 / [단독] 태그

**[실측]** 데스크톱 메인에는 **카테고리 라벨 뱃지도, [단독] 태그 스타일도 없다.** `[단독]`, `[르포]`, `[영상]` 은 제목 텍스트 안에 대괄호 문자로 그냥 들어간다(`guru-d.html` 의 `.arl_076 … h2 > span` 예: `[단독] 트럼프, 한화에 '2조2300억' 일감 맡긴다…`). 별도 마크업이 전혀 없다.

강조 요소로 실제 존재하는 건 이 둘뿐이다. **[실측]**

```css
/* 모바일 섹션 리스트의 카테고리 접두 라벨 — mobile_main-cnts.css:298 */
.m_ext_001 .section_list > li > a > strong > em { color: #2abfe5; margin-top:-1px; margin-right:7px; font-weight: 500; font-style: normal;}

/* 모바일 랭킹 카드의 순위 뱃지 — mobile_main-cnts.css:99 */
.m_arl_013 .hoz_list li a > b { position: absolute; left: 5px; top: 0; z-index: 5; display: block; height: 24px; line-height: 25px; border: 1px solid #1dacd1; background: #2abfe5; color: #fff; font-family: Rubik, sans-serif; font-weight: normal; font-size: 16px; padding: 0 5px; min-width: 14px; text-align: center;}
```

---

## 4. 카드 컴포넌트

### 4-1. 썸네일 종횡비 — **3:2 통일**

**[실측]** `module_cache.css:12~17`

```css
.bf32 { position: relative; display: block;}
.bf32:before { content: ""; display: block; padding-top: 66.7%;}
.bf169 { position: relative; display: block;}
.bf169:before { content: ""; display: block; padding-top: 56.3%;}
.bfbox { position: absolute; top: 0; right: 0; bottom: 0; left: 0; display: block; z-index: 1;}
.bfbox img { width: 100%; height: 100%;}
```

**[실측]** 메인 HTML 에서 `.bf32` 는 45회 등장, `.bf169` 는 **0회**. 즉 메인 카드·리스트 썸네일은 전부 **3:2 (66.7%)** 다. 16:9 헬퍼는 정의만 있고 메인에선 안 쓴다.

**[실측]** 실제 서빙되는 이미지 크기도 3:2 로 딱 떨어진다.

| 위치 | 파일명 접미사 |
|---|---|
| 4열 카드 · 상단 카드 | `_391x261_c0.jpg` |
| 3분할 리스트 썸네일 | `_155x103_c0.jpg` (`width="178" height="118"` 속성은 남아 있으나 CSS 가 155px 로 덮음) |
| 랭킹 리스트 썸네일 | `_90x60_c0.jpg` |
| 풀블리드 히어로 | `_1000x600_c0.jpg` (5:3) |
| 중형 헤드라인 | `_817x470_c0.jpg` (≈16:9.2) |
| 영상 인디케이터 | `_255x190_c0.jpg` |

### 4-2. 제목 줄 수 제한 (line-clamp)

**[실측]** `reset_cache.css:126~138` — 클램프는 높이까지 하드코딩한 유틸이다.

```css
.clamp { display: block; line-height: 1.6; overflow: hidden; display:-webkit-box; -webkit-box-orient:vertical;}
.clamp.c2 { height: 39px; -webkit-line-clamp:2;}
.clamp.c3 { height: 58px; -webkit-line-clamp:3;}
.clamp.c4 { height: 77px; -webkit-line-clamp:4;}
.clamp.c5 { height: 96px; -webkit-line-clamp:5;}
.clamp.c6 { height: 115px; -webkit-line-clamp:6;}

.clamp13 { display: block; line-height: 1.3; overflow: hidden; display:-webkit-box; -webkit-box-orient:vertical;}
.clamp13.c2 { height: 31px; -webkit-line-clamp:2;}
```

**[실측]** `theme_title/index.css:476` 에는 높이 없는 순수 클램프도 있다.

```css
.cmp.c1 { -webkit-line-clamp:1;} .cmp.c2 { -webkit-line-clamp:2;} .cmp.c3 { -webkit-line-clamp:3;} ...
```

**[실측]** 메인에서의 사용 빈도 — `clamp c2` 42회, `ffd clamp c2` 22회, `clamp c4` 3회, `art_txt cmp c2` 5회.

**[추론]** 실전 규칙: **카드 제목 2줄, 발췌문 2줄, 3분할 리스트 제목 4줄.** 높이가 `.clamp.c2 { height:39px }` 로 고정돼 있지만 블록 CSS 가 더 높은 특이도로 `height:auto; max-height:54px` 를 덮어쓴다(`index-cnts.css:239`). 그래서 카드 제목은 19px×1.4 = 26.6px/줄 → 2줄 53.2px ≒ max-height 54px 로 맞아떨어진다.

### 4-3. 일반 카드 (4열 · `arl_021_01` / `hdl_002_01`)

두 스킨은 CSS 가 **완전히 동일**하다. **[실측]** `index-cnts.css:232~243` (와 `94~105`)

```css
.arl_021_01 { position: relative; overflow: hidden;}

.arl_021_01 .art_box { position: relative; margin-top: 10px;}
.arl_021_01 .column { margin: -10px -12px 0;}
.arl_021_01 .column > * > * { margin: 0 12px;}
.arl_021_01 .art_box > a { display: block; position: relative; overflow: visible !important; border: 1px solid #dedede;}
.arl_021_01 .art_box > a > div { padding: 17px; height: 98px;}
.arl_021_01 .art_box > a h2 { font-size: 19px; font-weight: bold; line-height: 1.4; margin: 0 0 0 -1px; color: #363636; height: auto; max-height: 54px;}
.arl_021_01 .art_box > a p { margin-top: 5px; margin-bottom: -2px; color: #808080;}
.arl_021_01 .art_box > a img { transition: opacity .3s ease;}
.arl_021_01 .art_box.no_img > a { padding-left: 0;}
.arl_021_01 .art_box > a:hover h2, .arl_021_01 .art_box > a:hover p, .arl_021_01 .art_box > a:hover img { opacity: .75;}
```

마크업 원형 **[실측]** (`guru-d.html`)

```html
<li class="art_box">
  <a href="/news/article.html?no=104719">
    <span class="bf32"><span class="bfbox"><img src="…_391x261_c0.jpg" alt=""></span></span>
    <div>
      <h2 class="clamp c2">스페이스X, 내달 최대 1160억 달러 규모 주식 보호예수 해제…</h2>
      <p class="ffd clamp c2">[더구루=정등용 기자] 미국 우주항공 기업 …</p>
    </div>
  </a>
</li>
```

정리하면 이렇다.

- 카드 전체를 `1px solid #dedede` 테두리로 감싼다. 그림자·라운드 **없음**.
- 이미지는 테두리 바로 안쪽, 여백 0 (`.bf32` 가 카드 폭 100%).
- **이미지↔텍스트 간격은 0**이고, 대신 텍스트 블록에 `padding: 17px` 이 들어간다.
- 텍스트 블록 높이 `98px` 고정 → 카드 높이가 전부 같다.
- 제목 아래 발췌문 `margin-top: 5px`.
- 카드 사이 세로 간격 `margin-top: 10px`, 가로 갭 24px.
- hover 는 `opacity: .75` 뿐 (transform·shadow 없음).

### 4-4. 대형 헤드라인 카드 (`hdl_018_01`) — 풀블리드 히어로

**[실측]** `index-cnts.css:4~30`

```css
.hdl_018_01 { position: relative; width: 100%; min-width: 1240px; background: #000; overflow: hidden;}
.hdl_018_01 .slide_wrap .photo_box li a { position: relative; display: block; transition: none; text-align: right; max-width: 1240px; margin: 0 auto; padding: 0 60px;}
.hdl_018_01 .slide_wrap .photo_box li a > span { content: ""; display: block; width: 100%; height: 115px; position: absolute; left: 0; bottom: -1px; background: url(…/bg_shadow.png) repeat-x 0 bottom; z-index: 2;}
.hdl_018_01 .img_wrap { position: relative; display: inline-block;}
.hdl_018_01 .img_wrap:after { position: absolute; right: -1px; top: 0; content: ""; display: block; width: 218px; height: 100%; background: url(…/sr.png) repeat-y 0 0; z-index: 2;}
.hdl_018_01 .img_wrap:before { position: absolute; left: -1px; top: 0; content: ""; display: block; width: 218px; height: 100%; background: url(…/sl.png) repeat-y 0 0; z-index: 2;}
.hdl_018_01 .img_wrap img { opacity: .9;}
.hdl_018_01 .slide_wrap .photo_box li a img { width: 100%;  max-width: 1000px; transition: opacity .3s ease;}
.hdl_018_01 .slide_wrap .photo_box li a b { position: absolute; left: 0; bottom: 180px; display: block; z-index: 3; width: 100%; max-width: 450px; text-align: left;}
.hdl_018_01 .slide_wrap .photo_box li a b em { display: block; font-size: 40px; color: #fff; margin-left: 30px; margin-bottom: 15px; line-height: 1.3; font-style: normal; word-break: keep-all; letter-spacing: -0.02em; font-family: 'BinggraeMelona', …; text-shadow: 0 0 10px rgba(0,0,0,.9);}
.hdl_018_01 .slide_wrap .photo_box li a b i { display: block; font-size: 14px; color: #ddd; font-style: normal; font-weight: normal; margin-left: 30px; line-height: 1.5;}

.hdl_018_01 .thumb_wrap { position: absolute; left: 0; bottom: 50px; width: 100%; min-width: 1420px;}
.hdl_018_01 .thumb_page li { float: left; margin-right: 10px;}
.hdl_018_01 .thumb_page li a span { position: absolute; left: 1px; top: 1px; content: ""; display: none; width: 100%; height: 100%; margin: -1px; z-index: 30; border: 3px solid #fff; box-sizing: border-box;}
.hdl_018_01 .thumb_page li a.active span { display: block;}
```

**일반 카드와의 차이 정리.**

| 항목 | 일반 카드 | 대형 헤드라인 |
|---|---|---|
| 폭 | 286px (4열) | 화면 전체(검정 배경) + 이미지 max 1000px 우측 정렬 |
| 이미지 비율 | 3:2 (`.bf32`) | 5:3 (`1000x600`) |
| 제목 | 19px bold, 검정 계열 | **40px**, BinggraeMelona, 흰색, 그림자 |
| 부제 | 발췌문 12px 회색 | 14px `#ddd` (현재 HTML 에선 **주석 처리돼 미노출**) |
| 텍스트 위치 | 이미지 아래 | 이미지 위 절대배치, `bottom: 180px`, 폭 max 450px |
| 페이저 | 없음 | 하단 `bottom: 50px` 썸네일 스트립, 활성 항목 `3px solid #fff` |
| 좌우 처리 | — | `sl.png`/`sr.png` 218px 그라디언트 마스크로 이미지 가장자리를 검정에 녹임 |

**[실측]** `guru-d.html` 에서 히어로 부제 `<i>` 는 `<!--` `-->` 로 감싸 주석 처리돼 있다. 즉 **현재는 제목 한 줄만 노출**된다.

### 4-5. 중형 헤드라인 (`hdl_018_02`)

**[실측]** `index-cnts.css:209~227`

```css
.hdl_018_02 .slide_wrap { position: relative; background: #222;}
.hdl_018_02 .photo_box li a:after { position: absolute; top: 0; right: 0; bottom: 0; left: 0; width: 100%; height: 100%; border: 1px solid rgba(0,0,0,.075); box-sizing: border-box; content: ''; z-index: 2;}
.hdl_018_02 .photo_box li a > span { content: ""; display: block; width: 100%; height: 115px; position: absolute; left: 0; bottom: -1px; background: url(…/bg_shadow.png) repeat-x 0 bottom; z-index: 2;}
.hdl_018_02 .photo_box li a img { width: 100%; opacity: .9; transition: opacity .3s ease;}
.hdl_018_02 .photo_box li a b { position: absolute; left: 0; bottom: 11px; display: block; z-index: 3; width: 100%;}
.hdl_018_02 .photo_box li a b em { display: block; font-size: 26px; color: #fff; margin: 0 20px; line-height: 1.2; height: inherit !important; max-height: 32px; font-style: normal; font-family: 'BinggraeMelona', …; text-shadow: 0 0 5px rgba(0,0,0,.85);}
.hdl_018_02 .photo_box li a b i { display: block; color: #fff; font-style: normal; font-weight: normal; margin: 15px 20px; }
```

**[실측]** 제목·부제 모두 `.ofe` (`reset_cache.css:123`) 로 한 줄 말줄임 처리된다 — `.ofe { display: block; text-overflow:ellipsis; overflow:hidden; white-space:nowrap;}`.

### 4-6. 썸네일 리스트 (`hdl_003_01` / `arl_069_02`)

둘 다 좌측 155px 썸네일 + 우측 텍스트. **[실측]** `index-cnts.css:248~262` / `35~50`

```css
/* 제목만 (3분할 우측 컬럼) */
.hdl_003_01 .art_list_all > li { margin-top: 15px;}
.hdl_003_01 .art_list_all > li > a { position: relative; display: block; height: 103px; padding-left: 175px;}
.hdl_003_01 .art_list_all > li > a > span { position: absolute; left: 0; top: 0; display: block; width: 155px;}
.hdl_003_01 .art_list_all > li > a > span > span:before { position: absolute; top: 0; left: 0; content: ""; display: block; width: 5px; height: 100%; background: #2abfe5; z-index: 1;}
.hdl_003_01 .art_list_all > li > a h2 { font-size: 17px; font-weight: bold; line-height: 1.5; height: auto !important; max-height: 102px; color: #222;}

/* 제목 + 발췌 (2:1 존 우측) */
.arl_069_02 .art_list_all > li { margin-top: 19px;}
.arl_069_02 .art_list_all > li > a { position: relative; display: block; height: 103px; padding-left: 175px;}
.arl_069_02 .art_list_all > li > a > span { position: absolute; left: 0; top: 0; display: block; width: 155px;}
.arl_069_02 .art_list_all > li > a > span > span:before { position: absolute; top: 0; left: 0; content: ""; display: block; width: 5px; height: 100%; background: #bd7acc; z-index: 1;}
.arl_069_02 .art_list_all > li > a h2 { position: relative; top: 3px; font-size: 17px; font-weight: bold; line-height: 1.5; height: auto !important; max-height: 52px; color: #222; margin-bottom: 10px;}
.arl_069_02 .art_list_all > li > a p { height: inherit !important; max-height: 39px; color: #808080; margin-top: 5px;}
```

**[추론]** 썸네일 155px + 여백 20px = `padding-left: 175px`. 항목 높이 103px = 155×0.667. 썸네일 좌측의 5px 컬러 바가 섹션 색을 다시 찍는 시그니처 디테일이다(시안/라일락).

---

## 5. 랭킹 블록 — "많이 본 뉴스" (`arl_076`)

### 5-1. 위젯 헤더

**[실측]** `theme_title/index.css:41~46, 56~57`

```css
.tit_set { position: relative; margin-bottom: 13px; margin-bottom: calc(17px - 7px);}
.tit_set h2 { color: #363636; margin-right: 30px; font-size: 17px; text-overflow:ellipsis; overflow:hidden; white-space:nowrap;}
.tit_set h2 a { color: #363636; font-size: 17px; …; vertical-align: middle;}
.tit_set .btn_art_more { position: absolute; top: 50%; right: 0; margin-top: -9px; display: block; padding-right: 1px;}
.tit_set.ts01 { border-top: 1px solid #848484; border-bottom: 1px solid #dedede; padding: 11px 0 14px;}
.tit_set .ics { display: block; padding-left: 10px;}
.tit_set .ics:before { display: inline-block; height: 17px; background: url(…/btn_art_more.png) no-repeat 0 0;}
```

마크업 **[실측]**

```html
<div class="tit_set ts01">
  <h2><a href="/news/best_list_all.html?lay_no=2808" style="color:#2abfe5">많이 본 뉴스</a></h2>
  <a href="…" class="btn_art_more"><span class="ics ics01"><span class="blind">더보기</span></span></a>
</div>
```

제목색 `#2abfe5` 는 CSS 가 아니라 **인라인 style** 로 들어간다.

### 5-2. 목록 · 순위 숫자

**[실측]** `index-cnts.css:140~179`

```css
.arl_076 .tit_set { margin-bottom: 11px;}

.arl_076 .art_list.line > li { margin: 12px 0 0; border-top: 1px solid #e0e0e0; padding-top: 12px;}
.arl_076 .art_list.line > li:first-child { padding-top: 0; border-top: 0;}

.arl_076 .art_list > li > a { position: relative; display: block; padding-left: 145px; height: 62px;}
.arl_076 .art_list > li > a > span { position: absolute; left: 40px; top: 0; display: block; width: 90px; height: 60px; overflow: hidden; border: 1px solid #ddd; transition: opacity .3s ease;}
.arl_076 .art_list > li > a > span img { width: 90px; height: 60px;}
.arl_076 .art_list > li > a .txt_box { display: table; width: 100%; table-layout: fixed;}
.arl_076 .art_list > li > a .txt_box h2 { display: table-cell; width: 100%; height: 60px; vertical-align: middle;}
.arl_076 .art_list > li > a .txt_box h2 > span { display: block; font-size: 17px; font-weight: normal; color: #222; line-height: 1.6; overflow: hidden; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2;}
.arl_076 .art_list > li > a .rank { position: absolute; left: 0; top: 50%; width: 30px; font-size: 29px; color: #999; display: block; font-family: rubik, sans-serif; font-weight: 700; font-style: italic; text-align: center; line-height: 1; margin-top: -14px;}

.arl_076 .rank1 .rank,
.arl_076 .rank2 .rank,
.arl_076 .rank3 .rank { color: #222 !important;}
.arl_076 .rank1 .txt_box span,
.arl_076 .rank2 .txt_box span,
.arl_076 .rank3 .txt_box span { font-weight: bold !important;}
```

마크업 **[실측]**

```html
<ul class="art_list line on_img">
  <li>
    <a href="/news/article.html?no=104501" class="rank1">
      <i class="rank notranslate">1</i>
      <span class="thumb"><img src="…_90x60_c0.jpg" width="90" height="60" alt=""></span>
      <div class="txt_box">
        <h2><span>[단독] 트럼프, 한화에 '2조2300억' 일감 맡긴다…</span></h2>
      </div>
    </a>
  </li>
  …
</ul>
```

정리.

- 항목 8건(`guru-d.html` 실측).
- 한 줄 높이 62px, 좌측부터 [순위 30px][여백 10px][썸네일 90×60][여백 15px][제목].
- 순위 숫자 **Rubik 700 italic 29px**, 4위부터 `#999`, **1~3위는 `#222` + 제목 bold**.
- 항목 사이 `1px solid #e0e0e0` (첫 항목은 선 없음), 위아래 12px.
- 제목은 17px normal, line-height 1.6, 2줄 클램프, 세로 가운데 정렬(`display:table-cell`).
- 순위 `<i>` 에 `notranslate` 클래스를 달아 번역기가 숫자를 건드리지 못하게 막는다.

### 5-3. 모바일 랭킹 2종

**[실측]** `mobile_main-cnts.css:239~250` — 텍스트 전용 랭킹(「많이 본 기사」)

```css
.m_arl_004 { position: relative; border-bottom: 1px solid #ddd;}
.m_arl_004 .rank_list > li { position:relative; padding-left: 44px;}
.m_arl_004 .rank_list > li > a { display:block; padding:15px 15px 13px 0; line-height:1; border-top:1px solid #ddd;}
.m_arl_004 .rank_list > li:first-child a { border-top: 0;}
.m_arl_004 .rank_list > li > a > strong { display:block; text-overflow:ellipsis; overflow:hidden; white-space:nowrap; font-weight:normal; line-height:1.2; font-size: 16px; font-weight: 400;}
.m_arl_004 .rank_list > li > a > span { position:absolute; left:10px; top:11px; display:block; width:30px; font-family: rubik, sans-serif; color: #bdbdbd; font-size: 20px; font-weight: 300; text-align: center;}
.m_arl_004 .rank_list > li > a > span.rank01,
.m_arl_004 .rank_list > li > a > span.rank02,
.m_arl_004 .rank_list > li > a > span.rank03 { color: #bd7acc;}
```

**[실측]** `mobile_main-cnts.css:93~110` — 가로 스와이프 랭킹(「랭킹뉴스」)은 카드 좌상단에 시안 뱃지(4-3-3 위 인용 참조), 카드 폭 166px, 썸네일 156×104.

---

## 6. 모바일 대응

### 6-1. 핵심 — **반응형이 아니라 별도 사이트다**

**[실측]** 데스크톱은 `min-width: 1420px` 고정(`index_cache.css:11,13`)이고, 모바일은 `/mobile/` 이하의 **완전히 다른 HTML·CSS·URL**(`/mobile/article.html?no=…`)이다. 브레이크포인트로 데스크톱이 모바일이 되는 구조가 아니다. UA 분기로 문서 자체를 갈아끼운다.

### 6-2. 모바일 컨테이너

**[실측]** `_mobile_css_content.css:4~5, 102~106`

```css
#body_wrap { position:relative; width:100%; min-width:320px; overflow:hidden;}
#wrapper { width:100%; min-width:320px; min-height:300px; box-shadow:0 0 20px #000;}
#container { position:relative; margin: 0 auto; overflow: hidden; clear:both; max-width: 960px;}
#container.col02 { padding: 0; max-width: 960px;}
.con_primary { position:relative;}
.con_secondary { position:relative;}
.con_primary > div, .con_secondary > div { padding:10px 5px;}
```

**[실측]** `_mobile_css_module.css:69~71` — `.col02 { position:relative;}` … `.col02 > div, .col02 > li { position:relative; float:left; width:50%;}`

**[추론]** 즉 641~960px 구간에서는 `#container.col02` 아래 `.con_primary` / `.con_secondary` 가 **2열**로 나뉘고, 그 아래는 1열이 된다.

### 6-3. 브레이크포인트 (모바일 CSS 전체에서 이게 전부다)

**[실측]** `_mobile_css_mquery.css`

```css
@media all and (max-width:640px){
#container { padding: 0;}
#container.col02:after, #container.col64:after { display:none;}
#container > div > div { padding:0;}
#container .con_primary { float:none; width:100%;}
#container .con_secondary { float:none; width:100%;}
#footer > div { border-top:none;}
}

@media all and (max-width:981px){
#container { padding: 0;}
}
```

그 외 `@media only screen and (-webkit-min-device-pixel-ratio:1.5)` 는 레티나 아이콘 스프라이트 교체용이라 레이아웃과 무관하다.

**정리 — [실측] 브레이크포인트는 `640px`, `981px` 두 개뿐이고, 열 수를 바꾸는 건 `640px` 하나다.**

| 뷰포트 | 열 |
|---|---|
| ~640px | `con_primary` / `con_secondary` 각각 100% → **1열** |
| 641~960px | 각각 50% → **2열** |
| 961px~ | `#container` 가 `max-width:960px` 로 중앙 고정, 2열 유지 |

### 6-4. 모바일 섹션 DOM 순서

**[실측]** `/tmp/guru-m.html` 파싱 결과.

`con_primary`(좌/상)
1. `m_arl_001` — 풀블리드 톱 슬라이더 5건, 이미지 3:2(`bfcol:before { padding-top: 66.7% }`), 제목이 이미지 위 `rgba(0,0,0,.7)` 박스에 24px 로 얹힘
2. `m_arl_013` — 「랭킹뉴스」 가로 스와이프 10건, 카드 166px
3. `m_hdl_003` — 「기업&비즈」 대형 헤드라인 1건 (이미지 비율 `padding-top: 46.471%`)
4. `m_arl_010` — 위 섹션의 리스트 4건 (제목 없음)
5. `m_arl_010` — 「금융·증권」 리스트 5건
6. `m_arl_019` — 「단독」 카드 슬라이드 5건, 원형 썸네일 80px

`con_secondary`(우/하)

7. `m_arl_008` — 「생활경제」 2열 그리드 4건
8. `m_hdl_003` — 「자동차」 대형 헤드라인 1건
9. `m_arl_010` — 위 섹션의 리스트 4건
10. `m_arl_014` — 「더구루 인사이트」 가로 스와이프 영상 10건, 배경 `#444`
11. `m_arl_004` — 「많이 본 기사」 텍스트 랭킹 10건
12. `m_ext_001` — 섹션별 탭 리스트

### 6-5. 모바일 섹션 헤더

**[실측]** `theme_title/index.css:218~226`

```css
.tit_box { position: relative;}
.tit_box h2 { font-weight: bold; font-size: 18px; display: inline-block;}
.tit_box h2 a { font-weight: bold; font-size: 18px;}
.tit_box .btn_more { position: absolute; right: 15px; display: block;}

.mts01 { padding: 15px 15px 10px; background: #fff;}
.mts01 h2 { color: #000; padding-bottom: 1px; border-bottom: 2px solid #000;}
.mts01 h2 a { color: #000;}
.mts01 .btn_more { top: 18px;}
```

데스크톱(26px 컬러 제목 + 1px 컬러 밑줄, 폭 100%)과 달리 모바일은 **18px 검정 bold + 글자 폭만큼의 2px 검정 밑줄**이다. 섹션 색 구분이 없다.

### 6-6. 모바일 리스트 카드 (`m_arl_010`) — 텍스트 좌 / 썸네일 우

**[실측]** `mobile_main-cnts.css:143~175`

```css
.m_arl_010 .list_thumb > li { position:relative; border-bottom:1px solid #ddd;}
.m_arl_010 .list_thumb > li > a { position:relative; display:block; padding:20px 15px;}
.m_arl_010 .lt_table { display: table; table-layout: fixed; width: 100%;}
.m_arl_010 .lt_mcell { display: table-cell; width: 32.17%;}
.m_arl_010 .lt_mcell .thumbs { position: relative; border: 1px solid #efefef; display: block;}
.m_arl_010 .lt_tcell { display: table-cell; width: 67.83%; vertical-align: middle;}
.m_arl_010 .lt_tcell > div > h3 {
	display: -webkit-box;
	overflow: hidden;
	text-overflow: ellipsis;
	-webkit-line-clamp: 2;
	-webkit-box-orient: vertical;
	vertical-align: 0;
	letter-spacing: -1px;
	font-weight: 400;
	line-height: 1.2;
}
.m_arl_010 .lt_tcell > div > b { font-weight: 200; font-size: 13px; color: #666;}
.m_arl_010 .list_thumb > li.on_img .lt_tcell > div { padding-right: 13px;}
.m_arl_010 .list_thumb > li.on_img > a { padding: 12px 15px;}
```

**[실측]** 데스크톱과 정반대로 **텍스트가 왼쪽, 썸네일이 오른쪽(32.17%)** 이다. 제목은 16px(body 상속) 2줄 클램프, `letter-spacing: -1px`(px 단위!), 기자명이 13px `#666` 로 붙는다. 썸네일은 `_280x190_c0.jpg`.

### 6-7. 모바일 대형 헤드라인 (`m_hdl_003`)

**[실측]** `mobile_main-cnts.css:118~137`

```css
.m_hdl_003 .thumb_wrap { background: #0e1720;}
.m_hdl_003 .thumb_wrap > span { position: relative; display: block; max-width: 640px; margin: 0 auto;}
.m_hdl_003 .thumb_wrap > span:before { content: ""; display: block; padding-top: 46.471%;}
.m_hdl_003 .clamp { display: block; line-height: 1.5; overflow: hidden; display:-webkit-box; -webkit-box-orient:vertical;}
.m_hdl_003 .clamp.c2 { -webkit-line-clamp:2;}
.m_hdl_003 .clamp.c3 { -webkit-line-clamp:3;}
.m_hdl_003 .art_box { padding: 17px;}
.m_hdl_003 .art_box h2 { font-size: 20px; line-height: 26px; font-weight: 400; margin-bottom: 9px;}
.m_hdl_003 .art_box h3 { font-size: 15px; line-height: 18px; color: #999; font-weight: 400; max-height: 59px; margin-bottom: 12px;}
.m_hdl_003 .art_box b { display: block; font-size: 13px; color: #999; font-weight: 400;}
```

여기서만 제목 3줄 클램프(`clamp c3`), 부제 3줄, 날짜 `2026-07-21 11:29` 형식이 노출된다. 이미지는 680×316(2.15:1) 을 서빙한다.

---

## 7. 이식용 요약 토큰

```css
/* ── 더구루 디자인 토큰 (실측 기반) ── */
--guru-max: 1240px;          /* 콘텐츠 컬럼 */
--guru-pad: 60px;            /* 컨테이너 좌우 안여백 */
--guru-gap-col: 30px;        /* .column.m15 */
--guru-gap-card: 24px;       /* 카드 그리드 */

--guru-brand: #2abfe5;
--guru-sub:   #bd7acc;
--guru-green: #03968b;
--guru-red:   #a6170c;
--guru-navy:  #333740;       /* header/footer */

--guru-text:  #363636;
--guru-head:  #222;
--guru-muted: #808080;
--guru-dim:   #999;

--guru-line-card: #dedede;
--guru-line-list: #e0e0e0;
--guru-line-thin: #ddd;
--guru-line-top:  #848484;

--guru-ls: -0.06em;          /* 전역 자간 */
--guru-base: 13px;           /* PC 기본 */
--guru-sec-title: 26px;      /* 섹션 제목 */
--guru-card-title: 19px;     /* 카드 제목 */
--guru-list-title: 17px;     /* 리스트/랭킹 제목 */
--guru-excerpt: 12px;        /* 발췌문 */
--guru-hero: 40px;           /* 풀블리드 헤드라인 */
--guru-ratio: 66.7%;         /* 썸네일 3:2 */
```

---

## 8. detail.press 에 이식할 때 주의점

detail.press 는 WordPress.com 이라 세 가지 제약이 있다. ① `@import` 웹폰트는 SafeCSS 가 제거한다. ② 본문 `<style>` 태그는 sanitize 된다. ③ CSS 는 사이트 전역 「추가 CSS」로만 주입할 수 있고, 마크업은 워드프레스 블록(`wp:query`, `wp:post-title` 등)으로만 만든다.

### 8-1. 그대로 재현 가능한 것

| 항목 | 방법 |
|---|---|
| 색 팔레트 전체 | theme.json 팔레트 또는 추가 CSS 의 `:root` 변수. 제약 없음 |
| 1240px 고정 컨테이너 | 워드프레스 `contentSize` 를 1240px 로 잡고, 추가 CSS 로 `padding: 0 60px` 보강 |
| 섹션 헤더(26px 컬러 제목 + 1px 컬러 밑줄 + 우측 더보기) | `wp:heading` + `wp:paragraph` 를 그룹으로 묶고 클래스로 스타일. 「더보기」는 `position:absolute; right:0; bottom:15px` 그대로 이식 가능 |
| 4열 카드 그리드 | `wp:query` + `wp:post-template {"layout":{"type":"grid","columns":4}}`. 다만 워드프레스 그리드는 CSS Grid + `gap` 이라 더구루의 float+음수마진과 다르다 → `gap: 24px` 로 등가 재현 |
| 카드 테두리·17px 패딩·98px 고정 높이 | 추가 CSS 로 `.wp-block-post` 에 그대로 적용 |
| 3:2 썸네일 | `wp:post-featured-image {"aspectRatio":"3/2","scale":"cover"}` — `.bf32` 의 padding-top 해킹 없이 네이티브로 됨 |
| 제목 2줄 / 발췌 2줄 클램프 | `-webkit-line-clamp` 는 추가 CSS 에서 정상 동작. **단 `height:39px` 같은 하드코딩은 옮기지 말고 `max-height` 만 쓸 것** — 워드프레스 기본 폰트가 13px 이 아니라 줄높이가 어긋난다 |
| 랭킹 1~3위 강조 | `wp:query` 결과에 CSS `:nth-child(-n+3)` 로 색·굵기 분기. 순위 숫자는 `counter-reset`/`counter-increment` + `::before` 로 생성 |
| 전역 자간 `-0.06em` | 추가 CSS 로 `body, body * { letter-spacing: -0.06em }` |
| hover `opacity:.75` | 그대로 |
| 헤더/푸터 `#333740` | 템플릿파트 배경색 지정 |

### 8-2. 대체가 필요한 것

| 항목 | 문제 | 대체안 |
|---|---|---|
| **BinggraeMelona 웹폰트** | `@import`·`@font-face` 의 외부 URL 이 SafeCSS 에 제거됨. 게다가 jsdelivr 의 `projectnoonnu` 저장소라 상업적 안정성도 낮음 | ① WordPress.com 플랜이 커스텀 폰트 업로드를 지원하면 theme.json 에 등록 ② 아니면 **Pretendard 나 시스템 한글 폰트(Apple SD Gothic Neo / Malgun Gothic)로 대체**하고 섹션 제목은 `font-weight: 700` + `letter-spacing: -0.02em` 으로 무게감을 보완 |
| **Rubik(랭킹 숫자), Oswald** | 위와 동일 | Google Fonts 는 워드프레스 테마 설정에서 지원되면 그쪽으로, 아니면 `font-style: italic; font-weight: 800` 시스템 산세리프로 근사 |
| 순위 `<i class="rank">` 마크업 | 블록으로 생성 불가 | CSS counter 로 생성 (위 8-1 참조) |
| 히어로 좌우 그라디언트 마스크(`sl.png`/`sr.png` 218px) | 이미지 애셋 의존 | `linear-gradient(90deg, #000 0%, transparent 100%)` 의사요소로 대체 가능 |
| `.hdl_003_01` 썸네일 좌측 5px 컬러 바 | 중첩 `span > span:before` 구조가 필요 | `wp:post-featured-image` 를 감싼 컨테이너에 `::before` 로 붙이면 됨 (재현 가능) |
| 이미지 위 텍스트 절대배치(히어로) | 블록으로는 `wp:cover` 가 가장 근접 | `wp:cover` + `wp:post-title` 조합. `bottom:180px`·`max-width:450px` 는 추가 CSS 로 보정 |

### 8-3. 재현 불가능하거나 포기해야 하는 것

| 항목 | 이유 |
|---|---|
| **min-width 1420px 고정폭 전략** | detail.press 는 모바일 트래픽이 주력일 것이고, 워드프레스 블록 테마는 반응형 전제다. 더구루의 "PC 고정폭 + 별도 모바일 사이트" 2벌 전략은 워드프레스닷컴 한 벌 테마로 못 옮긴다 → **1240px 컨테이너 + 반응형 브레이크포인트**로 재해석해야 한다 |
| 별도 `/mobile/` 사이트 | 워드프레스닷컴은 단일 반응형 템플릿. 6-4 의 모바일 전용 섹션 순서(랭킹 스와이프 → 헤드라인 → 리스트)를 그대로 못 씀 → 데스크톱 순서를 유지한 채 CSS 로 1열 붕괴만 처리 |
| swiper/bxSlider 기반 슬라이더 (`hdl_018_01`, `m_arl_013`, `m_arl_014`) | 본문 `<script>` 주입 불가. `wp:query` 에는 캐러셀 레이아웃이 없음 | CSS `scroll-snap` + `overflow-x:auto` 로 스크립트 없는 가로 스와이프를 만들거나, 슬라이더를 포기하고 **정적 그리드**로 대체 |
| `.arl_005_01` 의 slimScroll 스크롤 박스(573px 고정 높이 내부 스크롤 20건) | JS 플러그인 의존 | `overflow-y:auto; max-height:573px` 로 근사는 되지만 커스텀 스크롤바 색(`#348fa7`)은 `::-webkit-scrollbar` 로만 부분 재현 |
| `mov_004` 유튜브 임베드 + 썸네일 인디케이터 연동 | 클릭 시 iframe `src` 교체가 JS | 대표 영상 1개 임베드 + 아래 링크 리스트로 단순화 |
| 인라인 `<hr class="skin_margin" style="height:30px">` 리듬 | 워드프레스가 인라인 style 을 지우진 않지만 블록 에디터에서 관리 불가 | `wp:spacer` 블록 또는 섹션 `margin-bottom: 30px` 로 치환 |
| 카드 텍스트 영역 `height: 98px` 고정 | 폰트가 바뀌면 2줄 제목이 넘치거나 남는다 | `min-height` 로 바꾸고 `line-clamp` 에 맡길 것 |

### 8-4. 이식 우선순위 제안 (형이 홈만 손볼 때)

1. **색 + 자간 + 섹션 헤더** — 이것만 해도 "더구루 같다"의 60% 가 나온다. 26px 컬러 제목 + 1px 컬러 밑줄 + 우측 「더보기」, 섹션마다 색 로테이션(시안/레드/라일락/틸).
2. **4열 카드** — 3:2 썸네일, `1px solid #dedede` 테두리, 17px 패딩, 제목 19px bold 2줄, 발췌 12px `#808080` 2줄.
3. **랭킹 블록** — Rubik italic 대체 폰트로 큰 숫자, 1~3위만 `#222`+bold.
4. **풀블리드 히어로** — `wp:cover` 로 40px 흰 제목 + 그림자.
5. 슬라이더류는 마지막에, 가능하면 정적으로.
