// detail.press 홈 디자인 시스템 — 한 곳에서 관리.
//   · OLLAMA_CSS : 디자인 토큰 + 컴포넌트 CSS (WordPress 전역 추가 CSS + 미리보기 공용)
//   · homeBlocks(cats) : WordPress 블록 마크업으로 된 뉴스룸 홈 (wp-fix.js 가 사용)
//   · previewHtml(...) : 동일 CSS 로 렌더링한 정적 미리보기 (자격증명 없이 결과 확인용)
//
// 구성(레퍼런스: theguru.co.kr 같은 국내 뉴스 포털):
//   상단 네이비 내비바(브랜드 + 카테고리) → 대형 헤드라인(사진 위 제목)
//   → 섹션 블록(제목 + 하단 실선 + 더보기 + 카드/존) 반복 → 본문/사이드바 2단 → 푸터.
//   폭은 1240px. 테마(twentytwentyfour)의 좁은 본문 폭을 벗어나야 해서 뷰포트 기준으로 브레이크아웃한다.
//
// 클래스 접두사 olla- 는 초기 디자인(Ollama 풍 단칸 레이아웃)에서 온 이름이다. 지금 구성과는
// 무관하지만, 전역 CSS 덮어쓰기 가드(wp-fix.js)와 코어 방어막 선택자가 이 이름에 걸려 있어 유지한다.

// 사이트 한 줄 소개 — 여기 한 곳만 진실원본이다.
// 푸터·사이트 설명·링크 미리보기(og:description)가 각자 문구를 들고 있어서, 쇼핑 사이트 시절
// 문구("꼭 필요한 제품만, 솔직하게" / "사기 전에 한 번 더 들여다보는 곳")가 지면 곳곳에 남아 있었다.
// 뉴스로 방향을 튼 뒤에도 한 군데만 고쳐선 나머지가 그대로였다.
export const TAGLINE = "모든 정보의 디테일을 한 눈에";

// ── 디자인 토큰 + 컴포넌트 CSS ─────────────────────────────────────────────
// WP 다른 페이지에 영향 없도록 전부 `.olla-home` 아래로 스코프.
// WordPress 블록 클래스(.wp-block-post*)와 미리보기 시맨틱 클래스를 함께 타겟 → 한 벌로 양쪽 커버.
// 웹폰트 @import 는 넣지 않는다. WordPress.com SafeCSS 가 @import 를 제거하므로
// (실측: 저장된 추가 CSS 에 0건) 웹폰트는 한 번도 로드된 적이 없었다.
// 미리보기에서만 폰트가 보여 "미리보기≠실제"를 만드는 함정이라 걷어냈다.
export const OLLAMA_CSS = `
/* 토큰은 :root 에 둔다. 예전엔 .olla-home 에만 있었는데, 그러면 홈 본문 밖(마스트헤드·푸터·
 * 카테고리 목록·기사 페이지)에서 var(--navy) 같은 값이 통째로 비어 색이 안 먹는다. */
/* 리브랜딩(theguru 이탈) — 팔레트를 통째로 교체했다. 더구루 판박이의 정체는 시안 강조색 +
 * 섹션마다 도는 4색(시안/레드/라일락/틸) + 전역 -0.06em 자간이었다(design/theguru-spec.md 이탈 검토).
 * FT·Semafor·Axios 는 하나같이 순검정(#000)·순회색(#808080) 없이 웜/쿨 다크 잉크 한 벌만 쓰고,
 * 강조색도 섹션마다 색상(hue)을 바꾸지 않고 같은 파랑 계열의 톤(명도)만 바꾼다 — "컬러 절제 +
 * 톤 변주". 그래서 c-red/c-sub/c-green(색상 로테이션) 토큰은 없앴고, 대신 accent 계열 안에서
 * 밝기만 다른 accent-deep/accent-mute 를 더했다. ink/charcoal/body/mute 는 순회색이 아니라
 * 전부 쿨톤(파랑기가 도는) 다크 그레이다 — 신문 잉크에 가깝게, 액센트(navy)와 같은 색공간에서
 * 나오게 해 팔레트 전체가 한 가족처럼 보이게 한다. */
:root{
  --ink:#1a2233;--ink-deep:#0b1420;--charcoal:#2b313d;--body:#6b7280;--mute:#8b93a3;
  --canvas:#ffffff;--soft:#f4f6f9;--dark:#14213d;--navy:#14213d;
  --accent:#1d4e89;--accent-deep:#0f2f57;--accent-mute:#6b85a8;
  --hairline:#e2e5ea;--hairline-strong:#a7adb8;--line-list:#e6e8ec;--line-thin:#dcdfe4;
  --sans:-apple-system,system-ui,"Apple SD Gothic Neo","Pretendard","Noto Sans KR",Segoe UI,Roboto,sans-serif;
}
/* 값별 근거 —
 * ink #1a2233 : 순검정(#222222) 대신 남색 쪽으로 10~15도 튼 잉크. 본문 글자색으로 쓰기엔
 *   순검정보다 화면에서 눈부심이 덜하고, navy 액센트와 같은 색상환 조각이라 팔레트가 갈라지지 않는다.
 * ink-deep #0b1420 : 히어로 풀블리드·중형 헤드라인 배경처럼 "거의 검정"이 필요한 자리용.
 *   순검정(#000000)이 아니라 ink 보다 한 단계 더 짙은 같은 색상이라 사진이 그 위에 있어도 색끼리 안 싸운다.
 * charcoal #2b313d / body #6b7280 / mute #8b93a3 : 제목·본문·보조텍스트 3단 위계. 순회색(#808080·#999999)
 *   대신 전부 남색 쪽으로 튼 톤이라 어떤 크기·굵기로 섞여도 "같은 잉크통에서 나온" 느낌이 유지된다.
 * soft #f4f6f9 : 사진 없는 카드·썸네일 자리표시자의 배경. 흰 캔버스보다 살짝 어둡되 톤은 hairline 과
 *   같은 계열 — 그 자체가 눈에 띄면 안 되는 자리라 팔레트 안에서 가장 존재감 없는 색을 쓴다.
 * accent #1d4e89 / accent-deep #0f2f57 / accent-mute #6b85a8 : 강조색 하나(파랑)를 명도만 바꿔 세 단계로
 *   쓴다 — 옛 시안(#2abfe5)은 채도가 높아 눈에 띄긴 해도 "전문지"보다 "스타트업 랜딩"에 가까웠다.
 *   navy(#14213d)에 가까운 어두운 파랑은 신뢰감·안정감이 우선인 매체 톤에 맞고, 세 단계 명도만으로
 *   섹션·1~3위 랭킹 강조 같은 "색상 로테이션이 하던 일"을 대신한다.
 * hairline 계열(#e2e5ea/#a7adb8/#e6e8ec/#dcdfe4) : 옛 회색 계열(#dedede 등)도 순회색이었다. 넷 다 살짝
 *   푸른 기를 얹어 ink/accent 와 같은 색공간에 놓이게 하면서, 서로 값 차이는 그대로 남겨 굵은 선/얇은 선/
 *   목록 구분선/카드 테두리의 위계를 유지한다. */
/* 서체는 사이트 전체가 한 벌이어야 한다. 여기까지는 홈만 산세리프였고 카테고리 목록·기사 페이지는
 * 테마 기본 세리프(Cardo)라, 같은 사이트의 두 페이지가 다른 매체처럼 보였다.
 * 테마 h1~h6 규칙이 (0,0,1) 이라 body 를 앞에 붙여 (0,0,2) 로 이긴다. */
body{font-family:var(--sans);-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
body h1,body h2,body h3,body h4,body h5,body h6{font-family:var(--sans);letter-spacing:-.02em}
.olla-home{
  font-size:13px;color:var(--charcoal);background:var(--canvas);
}
/* 전역 자간 -0.01em — 더구루의 전역 -0.06em("빽빽함")을 걷어냈다. 그 값은 같은 글자 크기에서
 * 한 줄에 들어가는 글자 수를 늘려 지면을 빽빽하게 만드는, theguru 특유의 신호였다.
 * FT·Axios 류 전문지는 자간을 거의 정상값에 가깝게 두고(관성이 아니라 절제), 화면을 읽기 편하게
 * 남겨 둔 여백으로 "여유 있는 매체"라는 인상을 만든다. -0.01em 은 시스템 폰트 기본 자간을
 * 거의 그대로 두면서 살짝만 조인 값이다. 예외는 섹션 제목(0)뿐 — 발췌문·내비는 이제 전역값과
 * 사실상 같아 따로 지정하지 않는다(과거엔 -0.03em/-0.02em으로 전역보다 "느슨하게" 보이려 했지만,
 * 전역 자체가 느슨해진 지금은 그 차등이 필요 없다). */
.olla-home,.olla-home *{letter-spacing:-.01em}
/* 폭은 테마와 싸우지 않고 워드프레스 정식 경로로 얻는다 — homeBlocks() 가 바깥 그룹에 align:full 을
 * 주면 테마가 알아서 화면 전체 폭을 내주고, 여기서 max-width 로 1240 까지만 쓰고 가운데 정렬한다.
 * 예전엔 left:50% + translateX(-50%) 로 억지 브레이크아웃을 했는데, 테마가 거는 margin-inline:auto
 * 가 그 위에 겹쳐 창이 넓을수록 오른쪽으로 밀렸다(1680px 에서 왼쪽 336 / 오른쪽 104, 실측).
 * 특이도 싸움으로 margin 을 0 으로 눌러도 테마가 이겨서, 원인 자체를 없애는 쪽으로 갔다.
 * align:full 을 받은 요소에는 테마가 margin:-104px 를 걸어 전역 좌우 여백을 상쇄한다(전체폭 구현 방식).
 * 그래서 여기서 max-width + margin:auto 로 가운데를 잡으려 하면 그 음수 여백과 싸우게 되고,
 * 실제로 특이도에서 밀려 왼쪽에 딱 붙었다(1920px 에서 왼 0 / 오 680, 실측).
 * 그래서 폭 제한을 margin 이 아니라 padding 으로 건다 — 요소는 화면 전체를 덮은 채로 두고,
 * 좌우 padding 을 (화면폭-1240)/2 로 줘 내용만 가운데 1240px 에 앉힌다. 음수 여백과 충돌하지 않는다.
 * %가 아니라 vw 를 쓰는 이유: %는 부모 콘텐츠 박스(=화면폭-208) 기준이라 계산이 어긋난다. */
/* 기사 페이지 — 테마 기본값은 제목이 세리프(Cardo) 40px 라 블로그처럼 보인다.
 * 뉴스 기사는 제목·본문이 같은 산세리프 계열이어야 신문처럼 읽힌다. 폭도 620 → 700 으로 살짝 넓혔다. */
body.single .wp-block-post-title{
  font-size:34px;line-height:1.35;letter-spacing:-.02em;font-weight:800;color:var(--ink-deep);
}
body.single .wp-block-post-content{font-size:17.5px;line-height:1.85;color:var(--charcoal)}
/* 기자 바이라인 — 본문 맨 앞 "최도현 기자". 작성자를 테마 메타에서 뺐으니(계정=회장) 여기가 서명이다. */
.dp-byline{font-size:14px;font-weight:600;color:var(--accent);margin:0 0 22px;letter-spacing:-.02em}
/* 기사 하단 기자 소개 박스 — 증명사진 + 이름·직함 + 한 줄 소개. 신문 기명기사의 기자 프로필과 같다. */
.dp-author{display:flex;gap:16px;align-items:center;margin:40px 0 8px;padding:20px;
  border:1px solid var(--hairline);border-radius:10px;background:var(--soft)}
.dp-author-photo{width:72px;height:72px;border-radius:50%;object-fit:cover;flex:0 0 72px;border:1px solid var(--hairline)}
.dp-author-name{font-size:16px;font-weight:700;color:var(--ink-deep);letter-spacing:-.02em}
.dp-author-role{font-size:13px;font-weight:500;color:var(--accent);margin-left:2px}
.dp-author-bio{font-size:13.5px;line-height:1.65;color:var(--body);margin-top:6px}
body.single .wp-block-post-content p{margin:0 0 20px}
body.single .wp-block-post-content h2{
  font-size:22px;font-weight:700;color:var(--ink-deep);margin:40px 0 14px;
  padding-bottom:8px;border-bottom:1px solid var(--hairline);
}
body.single .wp-block-post-content h3{font-size:19px;font-weight:700;color:var(--ink-deep);margin:32px 0 10px}
/* 폭은 테마가 정한 620px 를 그대로 쓴다. max-width 만 덮어쓰면 테마가 :where() 로 함께 걸어둔
 * margin-inline:auto 가 딸려오지 않아 가운데 정렬이 풀린다 — 실측: 본문만 left 0 / 905px 로 튀어
 * 제목·사진(left 330)과 어긋났다. 넓히려면 margin:0 auto 를 같이 줘야 한다. */
/* 마스트헤드·푸터는 홈 본문이 아니라 테마의 header/footer 템플릿 파트에 산다(siteHeaderPart 참고).
 * 예전엔 홈 본문 첫 줄·마지막 줄로 넣고 홈에서만 테마 헤더·푸터를 숨겼는데, 그러면 카테고리
 * 목록과 기사 페이지에는 우리 내비바가 아예 없고 테마 기본 헤더(사이트 제목 + 소개/블로그/연락)가
 * 남아, 같은 사이트의 세 페이지가 서로 다른 매체처럼 보였다.
 * 템플릿 파트로 옮기면 한 벌이 모든 페이지에 자동으로 깔린다.
 * 파트 바깥 껍데기(header/footer 태그)에 테마가 거는 폭·여백은 여기서 지운다 — 우리 판이
 * 화면 전체를 덮어야 하는데 테마가 620px 안으로 밀어 넣으면 네이비 띠가 가운데만 칠해진다. */
header.wp-block-template-part,footer.wp-block-template-part{
  max-width:none;width:auto;margin:0;padding:0;
}
/* padding-bottom 은 0 이다. 푸터가 화면 전체를 네이비로 덮으므로 그 아래 흰 띠가 남으면 안 된다. */
.olla-home.olla-home{
  max-width:none;
  padding-left:max(16px,calc((100vw - 1240px) / 2));
  padding-right:max(16px,calc((100vw - 1240px) / 2));
  padding-top:0;padding-bottom:0;
}
/* 바깥 폭만 넓히면 소용없다 — 테마의 constrained 레이아웃 규칙
 * (.is-layout-constrained > :where(...){max-width:content-size}) 가 안쪽 블록을 다시 620px 로 묶는다
 * (실측: .olla-home 은 1240px 인데 자식 섹션이 전부 670px 로 눌려 내비가 두 줄로 접혔다).
 * 코어 규칙은 :where() 라 특이도 (0,1,0) — 클래스 두 개로 이긴다.
 * 코어가 wp:html 로 넣은 평범한 div(내비바·섹션헤더·푸터)도 같은 규칙에 걸리므로
 * 클래스 선택자만으로는 부족하다 — .olla-home 을 두 번 써서 특이도를 (0,2,0)으로 올린다.
 * 주의: 이 주석 블록이 중간에서 닫힌 적이 있다(줄 끝에 별-슬래시가 하나 더 붙어서).
 * 그러면 남은 주석 문장이 아래 셀렉터 앞에 그대로 붙어 규칙이 통째로 무효가 된다 —
 * 실제로 배포된 CSS 가 그 상태였고, hero 가 668px 로 눌렸던 원인이다. */
.olla-home.olla-home > *,
.olla-home .wp-block-group,.olla-home .wp-block-query,.olla-home .wp-block-post-template{
  max-width:none;width:auto;margin-left:0;margin-right:0;
}
/* 자간은 위 전역 규칙(-0.01em)에 맡긴다 — 여기서 다시 지정하면 특이도가 같아 제목만 헐거워진다.
 * font-family:inherit 이 핵심이다. 테마가 h1~h6 에 font-family 로 세리프(Cardo)를
 * 걸어 두는데(특이도 (0,0,1)), 우리 규칙이 font-family 를 아예 안 잡고 있어서 홈의 모든 제목 —
 * 브랜드·섹션 헤더·카드 제목 — 이 세리프로 나왔다(실측: computed fontFamily 가 'Cardo').
 * 뉴스 카드 제목이 세리프면 더구루가 아니라 문예지가 된다. .olla-home 의 산세리프 스택을 물려받게 한다. */
.olla-home :where(h1,h2,h3,h4){color:var(--ink);margin:0;font-weight:700;font-family:inherit}
.olla-home a{color:var(--ink);text-decoration:none}
.olla-home p{margin:0}

/* ── 상단 내비바 — 플랫 마스트헤드(리브랜딩으로 더구루 사선 판 폐기) ─────────────
 * 원본(#header, index_cache.css:26~45)은 19도 기운 회색 판 두 장 + GNB 점(●) 구분자다.
 * 처음 리브랜딩 때 색만 바꿨더니 여전히 더구루 헤더로 바로 읽혔다 — 사선 판과 원형 점은
 * 색이 아니라 기하학으로 각인된 시그니처라 형태 자체를 걷어내야 한다(검수 지적).
 * FT·Bloomberg·Axios 류 마스트헤드는 전부 플랫이다 — 판·기울임 없이 바 배경 위에
 * 워드마크를 직접 얹는다. 바 자체(50px sticky, 좌 로고/우 GNB)는 그대로 두고 스킨만 바꾼다.
 * 지금까지 우리 내비바는 1240 안쪽에 갇힌 라운드 6px 박스였다 — 바로 아래 검정 풀블리드
 * 히어로와 폭이 어긋나 지면 맨 위가 두 겹으로 보였다.
 * 이제 홈 본문이 아니라 header 템플릿 파트에 살아서 모든 페이지 맨 위에 온다.
 * fixed 가 아니라 sticky 다 — fixed 면 문서 흐름에서 빠져 페이지마다 그 50px 을 따로 비워 줘야 하고,
 * 그 보정을 홈에만 걸어 뒀던 게 예전 구조였다. sticky 는 제 자리를 차지하면서 스크롤에도 붙어 있다.
 * 클래스를 두 번 써 (0,2,0) 으로 올린 건 테마의 :where() 폭 규칙(0,1,0)을 이기기 위해서다. */
.olla-hero.olla-hero{
  position:sticky;left:0;top:0;z-index:10000;width:100%;height:50px;box-sizing:border-box;
  background:rgba(20,33,61,.94);border-radius:0;margin:0;overflow:hidden;max-width:none;
  display:flex;align-items:center;gap:0;flex-wrap:nowrap;
  padding:0 max(16px,calc((100vw - 1240px) / 2));
}
/* 워드마크는 판 없이 네이비 바 위에 직접 선다 — 20px 800 흰 글자, 웨이트·크기만으로 무게를
 * 잡는다(전문지 조사: 웹폰트 없는 매체도 마스트헤드는 굵은 산세리프 워드마크 하나로 끝낸다). */
.olla-hero h1{height:50px;display:flex;align-items:center;margin:0}
.olla-hero h1 a{display:block;text-decoration:none}
.olla-hero h1 b{display:block;font-size:20px;font-weight:800;color:#fff;letter-spacing:-.01em}
/* 부제는 판이 아니라 킥커 라벨이다 — 11px 대문자 자간 .08em 반투명 흰색.
 * 워드마크와는 1px 반투명 세로줄로 구분한다. 점(●) 구분자는 더구루 시그니처라 어디에도 안 쓴다. */
.olla-hero .sub{
  height:50px;display:flex;align-items:center;margin-left:14px;padding-left:14px;
  border-left:1px solid rgba(255,255,255,.2);
}
.olla-hero .sub b{
  display:block;font-size:11px;font-weight:600;color:rgba(255,255,255,.55);
  letter-spacing:.08em;text-transform:uppercase;
}
.olla-pills{display:flex;gap:0;flex-wrap:nowrap;align-items:center;margin-left:15px}
/* GNB 는 자간을 -0.02em 만 준다 — 메뉴는 빽빽하면 되레 읽기 나쁘다(전역 -0.01em 보다 살짝 더 조인다). */
.olla-hero a.olla-pill{
  position:relative;color:#fff;font-size:16px;font-weight:500;letter-spacing:-.02em;
  padding:0 14px;line-height:50px;display:inline-block;white-space:nowrap;text-decoration:none;
}
/* 항목 사이 구분자는 1px×12px 반투명 세로줄이다 — 3px 원형 점은 원본 #gnb li a:after
 * 시그니처라 형태째 교체했다(리브랜딩 1순위 디테일). left:0 이 양쪽 padding 14px 의 경계다. */
.olla-hero a.olla-pill + a.olla-pill::before{
  content:"";position:absolute;left:0;top:50%;margin-top:-6px;
  width:1px;height:12px;background:rgba(255,255,255,.2);
}
.olla-hero a.olla-pill:hover{color:var(--mute);background:none}
/* 현재 보고 있는 부서에 불을 켜 준다 — 컬러 글자(--accent #1d4e89)는 네이비 바 위에서
 * 명도차가 없어 안 보인다. 흰 700 + 밑면 2px 라이트 네이비로 이중 신호를 준다.
 * border-bottom 이 아니라 inset shadow 인 건 50px 바(overflow:hidden)에서 border 가 잘려서다. */
.olla-hero a.olla-pill.is-current{color:#fff;font-weight:700;box-shadow:inset 0 -2px 0 var(--accent-mute)}

/* ── 섹션 헤더 ────────────────────────────────────────
 * 더구루 .bs_tit 실측(index_cache.css:155~167) — 26px 컬러 제목 + 1px 컬러 밑줄,
 * 더보기는 우측 하단에 같은 색. 밑줄이 2px 네이비에서 1px 컬러로 바뀌는 게 인상 차이의 핵심이다.
 * 원본은 BinggraeMelona 라 weight 가 normal 인데, 웹폰트를 못 쓰니(SafeCSS) 스펙 8-2 권고대로
 * weight 700 + 자간 -0.02em 으로 무게감을 대신한다. */
.olla-section{margin-top:56px}
.olla-secthead{
  display:flex;justify-content:space-between;align-items:baseline;
  border-bottom:1px solid var(--accent);padding-bottom:11px;margin-bottom:20px;
}
.olla-secthead h2{font-size:26px;font-weight:700;color:var(--accent);letter-spacing:0}
.olla-secthead a{font-size:13px;color:var(--accent);letter-spacing:0}
.olla-secthead a:hover{opacity:.75}
/* 섹션마다 색을 돌리던 자리 — 더구루는 색상(hue)을 돌렸다(시안→레드→라일락→틸).
 * 리브랜딩 원칙은 "컬러 절제 + 톤 변주" — 색상은 하나(accent, 파랑)만 쓰고 section마다
 * 밝기(명도)만 바꾼다. 클래스 이름(olla-tone-red 등)은 homeBlocks() 마크업이 그대로
 * 물고 있어 CSS 훅으로만 재사용한다 — 실제로 칠해지는 색은 더 이상 빨강·라일락·초록이 아니다. */
.olla-secthead.olla-tone-red{border-bottom-color:var(--ink)}
.olla-secthead.olla-tone-red h2,.olla-secthead.olla-tone-red a{color:var(--ink)}
.olla-secthead.olla-tone-sub{border-bottom-color:var(--accent-mute)}
.olla-secthead.olla-tone-sub h2,.olla-secthead.olla-tone-sub a{color:var(--accent-mute)}
.olla-secthead.olla-tone-green{border-bottom-color:var(--accent-deep)}
.olla-secthead.olla-tone-green h2,.olla-secthead.olla-tone-green a{color:var(--accent-deep)}

/* ── 글 그리드 (WP query + 미리보기 공용) ─────────────────────────────────
 * 코어와 정면으로 부딪히는 구간이라 특이도(specificity)를 명시해 둔다.
 * 소스 순서에 기대지 않고 특이도만으로 이긴다 → !important 불필요.
 *
 *   코어  .wp-block-post-template.is-flex-container                    = (0,2,0)
 *   우리  .olla-home ul.wp-block-post-template                         = (0,2,2)  타입 2개로 승
 *
 *   코어  ….is-flex-container.is-flex-container.columns-3>li{width:33%} = (0,4,1)
 *   우리  ….is-flex-container.is-flex-container[class*="columns-"]>li   = (0,5,1)  클래스 5개로 승
 *         ([class*=…] 속성 선택자도 클래스 열에 카운트 → columns-N 을 열거할 필요가 없다)
 *
 * 이 li 리셋이 없으면: 그리드가 셀을 224px 주는데 코어가 그 안에서 카드를 다시 33%(≈60px)로
 * 눌러 한글 제목이 한 글자씩 세로로 쪼개진다. 마크업에서 displayLayout 을 뺐지만(grid() 참고),
 * 에디터나 코어가 그 클래스를 되살려도 안 깨지도록 방어막을 함께 둔다. */
/* align-items:stretch — 카드에 테두리가 생긴 뒤로는 행마다 높이가 다르면 상자 밑단이 들쭉날쭉해
 * 미완성으로 보인다(실측: 사진 카드 385px vs 텍스트 카드 223px). 예전에 stretch 를 걷어냈던 이유였던
 * "짧은 텍스트 카드 아래의 빈 회색 판"은, 텍스트 카드 발췌문을 남는 높이만큼 늘려서 없앤다(아래 참고). */
.olla-home ul.wp-block-post-template,.olla-home .olla-grid{
  display:grid;grid-template-columns:repeat(3,1fr);gap:28px 24px;
  list-style:none;margin:0;padding:0;align-items:stretch;
}
.olla-home .olla-cols-1 ul.wp-block-post-template,.olla-home .olla-cols-1 .olla-grid{grid-template-columns:1fr}
.olla-home .olla-cols-2 ul.wp-block-post-template,.olla-home .olla-cols-2 .olla-grid{grid-template-columns:repeat(2,1fr)}
.olla-home .olla-cols-3 ul.wp-block-post-template,.olla-home .olla-cols-3 .olla-grid{grid-template-columns:repeat(3,1fr)}
.olla-home .olla-cols-4 ul.wp-block-post-template,.olla-home .olla-cols-4 .olla-grid{grid-template-columns:repeat(4,1fr)}

/* 방어막: 코어가 is-flex-container·columns-N 을 되살려도 셀 폭을 뺏기지 않는다. */
.olla-home .wp-block-post-template.is-flex-container.is-flex-container[class*="columns-"]>li,
.olla-home .wp-block-post-template.is-flex-container.is-flex-container>li{
  width:auto;max-width:none;flex:initial;margin:0;
}

/* ── 기사 카드 ────────────────────────────────────────
 * 더구루 .arl_021_01 실측(index-cnts.css:232~243) — 카드 전체를 1px #dedede 로 두른다.
 * 라운드도 그림자도 없다. 썸네일은 테두리 바로 안쪽에 여백 0 으로 붙고(3:2 고정, module_cache.css:12~17
 * 의 .bf32 = padding-top 66.7%), 이미지↔텍스트 간격도 0 이다. 대신 텍스트 박스에만 padding 17px.
 * hover 는 opacity .75 하나뿐 — transform·shadow 없음.
 * 카드에 얹히는 건 사진·제목·발췌 세 층뿐이다. 카테고리 라벨도 날짜도 없다 — 원본 데스크톱 메인엔
 * 뱃지 마크업 자체가 없고(스펙 3-3), 날짜·기자명도 독립 필드가 아니라 발췌문 첫머리 텍스트다(스펙 2-3).
 * 워드프레스는 텍스트를 감싸는 div 를 만들어 주지 않는다(figure/title/excerpt 가 형제).
 * 그래서 "텍스트 박스 padding 17px" 을 자식마다 나눠 준다 — 좌우는 전 자식, 위는 제목, 아래는 발췌.
 * 원본의 height:98px 고정은 옮기지 않는다(스펙 8-3) — 폰트가 달라 넘친다. 대신 세 층의 합이
 * 17+54+5+38+17 = 131px 로 원본 텍스트 박스(98 + padding 34 = 132px)와 저절로 맞는다. */
/* gap 이 아니라 각 요소의 margin 으로 띄운다 — flex gap 은 사진↔텍스트 사이에도 똑같이 끼어들어
 * "이미지↔텍스트 간격 0" 이 안 된다(실측: 6px 이 떠서 텍스트 박스 윗여백이 17 대신 23px 이 됐다). */
.olla-home .wp-block-post,.olla-card{
  display:flex;flex-direction:column;gap:0;margin:0;padding:0;background:none;
  border:1px solid var(--hairline);
}
/* border-radius:0 이 핵심이다. 테마 전역 스타일이 모든 대표이미지에 24px 라운드를 건다
 * (global-styles-inline-css 의 :root :where(.wp-block-post-featured-image img,…) 규칙, 실측 24px).
 * 여긴 CSS 가 아니라 자바스크립트 템플릿 리터럴 안이라 주석에도 역따옴표를 쓰면 문자열이 거기서
 * 끊긴다 — 한 번 그렇게 깨뜨렸다. 카드 상자는 우리가 각지게 잡아 놨는데 그 안의 사진만 모서리가 둥그니 1px 테두리와
 * 사진 사이에 네 귀퉁이마다 흰 초승달이 남는다 — 더구루의 딱 떨어지는 상자와 정반대 인상이다.
 * 스펙 4-3 은 "그림자·라운드 없음"이고, 팔레트에도 라운드 토큰이 없다.
 * 새는 자리가 카드만이 아니었다 — 실측 라이브 홈의 대표이미지 21장 중 19장(4열 카드·최신 기사
 * 155x103·3분할 존 제목 리스트·사이드 랭킹 90x60)이 전부 24px 이었다. 90x60 짜리 랭킹 썸네일에
 * 24px 이면 반지름이 사진 높이의 40%라 사진이 아니라 알약으로 보인다.
 * 이 한 줄로 다 잡히는 건 아래 블록별 규칙들이 폭·높이만 덮어쓰고 라운드는 안 건드리기 때문이다 —
 * 여기 (0,2,0) 이 테마의 :root :where(…) (0,1,0) 을 이겨서 스무 장 전부에 그대로 내려간다.
 * 히어로·중형 헤드라인은 각자 규칙에서 이미 0 으로 눌러 두고 있어 그대로다. */
.olla-home .wp-block-post-featured-image img,.olla-card .thumb{
  width:100%;aspect-ratio:3/2;object-fit:cover;display:block;background:var(--soft);
  border:0;border-radius:0;
}
/* line-height:0 이 없으면 인라인 img 아래 글꼴 베이스라인 여백이 남아 테두리와 사진 사이가 뜬다. */
.olla-home .wp-block-post-featured-image{margin:0;line-height:0}
.olla-home .wp-block-post > :not(.wp-block-post-featured-image),
.olla-card > :not(.thumb){padding-left:17px;padding-right:17px}
/* 줄 수 제한은 -webkit-line-clamp 이 아니라 "줄높이 px × 줄 수" 로 자른다.
 * SafeCSS(csstidy)가 -webkit-line-clamp 와 -webkit-box-orient 를 통째로 지우기 때문이다
 * (실측: 배포된 CSS 에 0건 — 미리보기에서만 먹혀 "미리보기≠실제"를 만들던 함정이었다).
 * 원본도 실은 같은 방식이다(.clamp.c2{height:39px}, reset_cache.css:126~131).
 * line-height 를 em 이 아니라 px 로 박아야 2줄이 딱 떨어진다 — 19×1.4=26.6 이면 3번째 줄이
 * 0.8px 삐져나온다. 27px×2=54px 로 고정하면 제목이 한 줄인 카드도 높이가 같아진다. */
/* 텍스트 박스의 윗변은 제목이 맡는다 — 카테고리 라벨을 걷어낸 뒤로 사진 바로 다음이 제목이다.
 * 이 17px 은 padding 이 아니라 margin 이어야 한다. 테마가 전역 box-sizing:border-box 를 걸어 두기
 * 때문에 padding 을 주면 위에서 정한 height:54px 안으로 먹혀 들어가 2줄이 1.3줄로 잘린다
 * (실측: 라이브 제목 박스가 71 이 아니라 54 로 나오고 두 번째 줄이 반쯤 깎였다).
 * margin 은 height 계산 밖이라 box-sizing 과 무관하게 항상 같은 자리를 만든다. */
.olla-home .wp-block-post-title,.olla-card h3{
  font-size:19px;font-weight:700;line-height:27px;color:var(--charcoal);height:54px;overflow:hidden;
  margin-top:17px;
}
.olla-home .wp-block-post-title a,.olla-card h3 a{color:var(--charcoal)}
.olla-home .wp-block-post-title a:hover,.olla-card h3 a:hover{opacity:.75}
/* 발췌문만 자간이 헐겁다(-0.03em, reset_cache.css:114) — 작은 회색 글씨는 빽빽하면 안 읽힌다. */
/* 원본도 제목 아래 발췌문에 margin-top:5px 하나만 준다(index-cnts.css:241).
 * 텍스트 박스의 아랫변은 발췌문이 맡는다 — 날짜를 걷어낸 뒤로 발췌가 마지막 층이다.
 * 아래 17px 도 제목과 같은 이유로 padding 이 아니라 margin 이다(border-box 가 height 를 먹는다). */
.olla-home .wp-block-post-excerpt,.olla-card .excerpt{
  font-size:12px;color:var(--body);line-height:19px;margin:5px 0 17px;letter-spacing:-.03em;
  height:38px;overflow:hidden;
}
.olla-home .wp-block-post-excerpt__more-text{display:none}
.olla-home .wp-block-post-date,.olla-card .date{font-size:12px;color:var(--mute)}
/* 날짜는 마크업에 남겨 두되 데스크톱 카드에선 감춘다 — 좁은 화면 목록 행에서 원본이 기자명을 놓는
 * 자리(m_arl_010, 13px #666)를 이 날짜가 대신 채우기 때문이다(아래 모바일 블록에서 다시 켠다). */
.olla-home .olla-cards .wp-block-post-date{display:none}
.olla-home .wp-block-post:hover .wp-block-post-featured-image img{opacity:.75}

/* ── 이미지 있는 카드 / 없는 카드 ────────────────────────────────────────
 * 홈에 뜨는 글의 상당수는 대표이미지가 없다. 여기까지는 그런 카드에 연회색 판을 깔고 왼쪽에
 * 굵은 네이비 괘선을 세워 "처음부터 두 종류의 카드가 있는 것"처럼 꾸몄다. 그런데 지면 최상단
 * 4칸 중 두 칸과 3분할 존 두 열의 머리 기사가 한꺼번에 회색이 되니, 첫 화면이 되레
 * "사진 못 구한 신문"으로 읽혔다(실측: 라이브 상단 스트립 4장 중 2장, 3분할 존 3열 중 2열).
 * 원본은 이 자리를 아예 장식하지 않는다 — .arl_021_01 의 no_img 규칙은 padding-left:0 하나뿐이고
 * (index-cnts.css:374, 스펙 4-3) 팔레트에도 카드용 회색 배경은 없다(스펙 3-2).
 * 그래서 사진 유무와 무관하게 흰 바탕 + 1px #dedede 테두리 한 벌로 통일한다. 사진이 없으면
 * 제목이 카드 맨 위에서 시작할 뿐이고, hover 도 원본대로 링크의 opacity .75 하나로 끝난다.
 * 사진형에서 발췌문을 감추지 않는 것도 같은 이유다 — 더구루 카드는 사진·제목·발췌 세 층이
 * 다 있어야 그 비례가 나온다.
 * 사진이 없는 만큼 발췌문이 그 자리를 대신 채운다 — 최소 4줄(19×4)이고, 같은 행의 사진 카드가 더
 * 크면 flex 로 남는 높이를 마저 먹는다. 그래서 stretch 를 걸어도 아래가 빈 판으로 남지 않는다.
 * flex-basis 는 auto 가 아니라 0 이다. auto 면 기준 높이가 글 길이가 되어, 발췌문이 긴 텍스트 카드가
 * 되레 행 높이를 끌어올린다 — 남는 자리를 채우라고 준 규칙이 자리를 만들어 내는 꼴이다.
 * 0 으로 두면 카드 높이는 언제나 같은 행의 사진 카드가 정하고, 발췌문은 그 안에서만 늘어난다. */
.olla-home .wp-block-post:not(.has-post-thumbnail) .wp-block-post-excerpt,.olla-card.is-text .excerpt{
  height:auto;min-height:76px;flex:1 1 0;
}

/* ── 대형 헤드라인 — 더구루 .hdl_018_01 실측(index-cnts.css:4~30) ─────────────
 * 원본 구조는 "화면 전체를 검정으로 깔고, 1240px 정렬선 오른쪽 끝에 5:3 사진(max 1000px)을 붙이고,
 * 제목은 사진 위가 아니라 왼쪽 여백에서 시작해 겹치는 만큼만 그라디언트로 녹인다" 다.
 * 사진을 화면 폭에 꽉 채우고 제목을 그 위에 얹는 흔한 히어로와 인상이 완전히 다르다 —
 * 검정 여백이 지면의 위쪽 무게를 잡아 준다.
 * 좌우 218px 마스크(sl.png/sr.png)는 스펙 8-2 권고대로 linear-gradient 로 대체했다.
 *
 * 풀블리드는 .olla-home 의 좌우 padding 을 음수 마진으로 정확히 상쇄해 얻는다.
 * (100% - 100vw)/2 는 padding 이 (100vw-1240)/2 든 16px 이든 항상 그 값의 음수와 같다 —
 * 100% 가 곧 .olla-home 의 콘텐츠 폭이라 두 경우가 자동으로 맞아떨어진다.
 * 클래스를 두 번 써 (0,3,0) 으로 올린 건 위 폭 리셋(.olla-home .wp-block-query{margin-left:0})을 이기기 위해서다. */
.olla-home .olla-hero-post.olla-hero-post{
  margin:20px calc((100% - 100vw) / 2) 0;
  padding:0 calc((100vw - 100%) / 2);
  background:var(--ink-deep);
}
/* 100vw 는 스크롤바까지 세는 폭이라 풀블리드 블록이 스크롤바 폭만큼 삐져나온다.
 * 홈에만 가로 넘침을 잘라 가짜 가로 스크롤바를 막는다(세로 스크롤·sticky 는 쓰는 데가 없다). */
/* hidden 이 아니라 clip 이다 — overflow:hidden 은 body 를 스크롤 컨테이너로 만들어
 * 그 안의 position:sticky(마스트헤드)를 죽인다. clip 은 자르기만 하고 스크롤 컨테이너가 안 된다. */
body.home{overflow-x:clip}
/* 정렬선은 위 래퍼의 좌우 padding 이 이미 잡아 놨다 — 여기서 max-width + margin:0 auto 로 다시 잡으면
 * 안 된다. li 는 그리드 아이템이라 auto 마진이 stretch 를 꺼 버리고, 그러면 폭이 사진의 고유 폭으로
 * 쪼그라든다(실측: 1240 이어야 할 li 가 940 이 되어 카드 그리드보다 150px 안쪽으로 밀려 들어왔다). */
.olla-home .olla-hero-post .wp-block-post,.olla-herocard{
  position:relative;display:block;background:none;border:0;padding:0;gap:0;border-radius:0;margin:0;
}
/* 히어로는 제목·날짜를 사진 위에 절대배치한다 — 일반 카드의 텍스트 박스 padding(17px)이 남아 있으면
 * left:30px 에 17px 이 더 얹혀 좌측 정렬선이 어긋난다. (0,4,0) 으로 눌러 0 으로 되돌린다. */
.olla-home .olla-hero-post .wp-block-post > *{padding:0}
/* 사진은 오른쪽 끝에 붙고 지면 폭의 80.65% — 원본 text-align:right + img max-width:1000px 과 같다
 * (1000 ÷ 1240 = 80.65%). px 가 아니라 비율인 게 중요하다. 1240 정렬선이 온전한 넓은 화면에서는
 * 80.65% 가 정확히 1000px 이라 원본 좌표 그대로지만, 화면이 1272px 아래로 내려가면 지면 폭이
 * (화면폭 - 32) 로 줄어드는데 사진만 1000px 로 버텨 왼쪽 검정 여백을 통째로 잡아먹었다.
 * 실측(1152px): 사진이 x136 에서 시작해 왼쪽 여백이 136px 뿐인데 제목은 x46~496 까지 뻗어,
 * 40px 흰 제목의 둘째 줄이 마스크(354px 까지) 밖 밝은 주황 하늘 위에 그대로 얹혔다.
 * 비율로 두면 사진·마스크·제목이 같은 배율로 줄어 어느 폭에서도 원본 비례가 유지된다. */
.olla-home .olla-hero-post .wp-block-post-featured-image,.olla-herocard .thumb-wrap{
  position:relative;display:block;max-width:80.65%;margin:0 0 0 auto;line-height:0;
}
.olla-home .olla-hero-post .wp-block-post-featured-image img,.olla-herocard .thumb{
  width:100%;aspect-ratio:5/3;object-fit:cover;border:0;border-radius:0;opacity:.9;
}
/* 사진 좌우 가장자리를 검정에 녹이는 마스크. 왼쪽 마스크가 제목과 사진이 겹치는 구간을
 * 덮어 준다(1240 정렬선에서 사진 왼쪽 여백 240px, 제목 폭 450px → 겹침 240px 로 마스크 218px 언저리).
 * 폭은 사진 기준 21.8% 다 — 원본 218px 을 사진 폭 1000px 으로 나눈 값이라 넓은 화면에선 218px 그대로이고,
 * 사진이 줄면 마스크도 같은 배율로 줄어 겹침 구간과의 관계가 안 깨진다.
 * 주의: 주석에 부등호(작은쪽 기호)를 쓰면 안 된다. WordPress.com 이 그걸 HTML 태그 시작으로 보고
 * 다음 닫는 부등호까지 통째로 지운다 — 실제로 이 줄에 하나 썼다가 아래 규칙 60줄이 배포본에서 사라졌다. */
.olla-home .olla-hero-post .wp-block-post-featured-image::before,
.olla-home .olla-hero-post .wp-block-post-featured-image::after{
  content:"";position:absolute;top:0;height:100%;width:21.8%;z-index:2;pointer-events:none;
}
.olla-home .olla-hero-post .wp-block-post-featured-image::before{
  left:-1px;background:linear-gradient(to right,var(--ink-deep),rgba(0,0,0,0));
}
.olla-home .olla-hero-post .wp-block-post-featured-image::after{
  right:-1px;background:linear-gradient(to left,var(--ink-deep),rgba(0,0,0,0));
}
/* 사진 아랫단 115px 그림자(원본 bg_shadow.png) — 밝은 사진에서도 아래 텍스트가 뜨지 않게. */
.olla-home .olla-hero-post .wp-block-post::after,.olla-herocard::after{
  content:"";position:absolute;left:0;right:0;bottom:0;height:115px;z-index:1;pointer-events:none;
  background:linear-gradient(to top,rgba(0,0,0,.92),rgba(0,0,0,0));
}
/* 제목 40px, 폭 450px 로 묶어 왼쪽에서 아래로 자란다. 원본 letter-spacing -0.02em·그림자 그대로.
 * bottom 216px = 날짜 자리(180) + 날짜 줄높이(21) + 원본 margin-bottom(15).
 * 좌표와 폭은 사진·마스크와 같은 이유로 비율이다 — 30 ÷ 1240 = 2.42%, 450 ÷ 1240 = 36.29%.
 * 글자 크기도 같이 줄어야 한 줄에 들어가는 글자 수가 안 변한다. font-size 는 % 가 없으니
 * 지면 폭을 vw 로 되짚어 쓴다 — 지면 폭이 min(1240, 화면폭 - 32) 이므로
 * 40 x 지면폭/1240 = 3.226vw - 1px 이고, 넓은 화면에선 min() 이 40px 에서 잘라 준다.
 * 실측 대조: 화면 1272px 이상이면 40px(원본 그대로), 1025px 이면 32px 로 앉는다.
 * 줄 수 제한도 px 가 아니라 em 이어야 배율을 따라간다 — 1.3 x 3줄 = 3.9em(40px 에서 156px 그대로). */
.olla-home .olla-hero-post .wp-block-post-title,.olla-herocard h3{
  position:absolute;left:2.42%;bottom:216px;z-index:3;width:100%;max-width:36.29%;
  font-size:min(40px,calc(3.226vw - 1px));line-height:1.3;font-weight:700;color:#fff;letter-spacing:-.02em;
  height:auto;max-height:3.9em;overflow:hidden;word-break:keep-all;
  text-shadow:0 0 10px rgba(0,0,0,.9);
}
.olla-home .olla-hero-post .wp-block-post-title a,.olla-herocard h3 a{color:#fff}
.olla-home .olla-hero-post .wp-block-post-title a:hover,.olla-herocard h3 a:hover{color:#fff;text-decoration:underline}
.olla-home .olla-hero-post .wp-block-post-excerpt,.olla-herocard .excerpt{display:none}
/* 원본은 제목 아래 14px #ddd 부제를 두는 자리다(현재 원본에선 주석 처리돼 미노출). 우린 날짜를 넣는다. */
.olla-home .olla-hero-post .wp-block-post-date,.olla-herocard .date{
  position:absolute;left:2.42%;bottom:180px;z-index:3;margin:0;
  font-size:14px;line-height:21px;color:var(--line-thin);text-shadow:0 0 8px rgba(0,0,0,.9);
}
/* 사진 없는 글이 헤드라인에 걸리면 figure 자체가 없어 높이가 0 이 된다 — 검정 판을 직접 세운다. */
.olla-home .olla-hero-post .wp-block-post:not(.has-post-thumbnail),.olla-herocard.is-text{
  min-height:420px;
}
.olla-home .olla-hero-post .wp-block-post:not(.has-post-thumbnail) .wp-block-post-excerpt{display:none}

/* 히어로 바로 아래 첫 블록은 40px 을 띄운다 — 원본이 헤드라인 슬라이더 다음 wrapper 에 .mt40 을
 * 거는 값 그대로다(reset_cache.css:247, 스펙 1-4). 예전엔 이 자리에 4칸 스트립이 14px 로 붙어
 * 있었는데, 그 스트립이 바로 아래 3분할 존과 같은 기사를 두 번 싣고 있어 걷어냈다(homeBlocks 참고). */
.olla-home .olla-hero-post + .olla-section{margin-top:40px}

/* ── 본문 + 랭킹 2단 — 더구루 2:1 존 실측(reset_cache.css:75~79, 스펙 1-3 #7) ───
 * 더구루 메인에는 "본문 + 사이드바" 2단이 아예 없다. 랭킹(arl_076)은 사이드바가 아니라
 * 2:1 존의 오른쪽 3분의 1에 들어간다 — 좌 영상(mov_004) 817px / 우 랭킹 393px.
 * 우리는 여기까지 1fr + 300px 짜리 블로그식 사이드바였다. 그래서 랭킹 제목 열이 168px 밖에
 * 안 돼(실측) 17px 제목이 한 줄에 여덟 자쯤에서 꺾였다. 스펙대로 393px 로 넓히면 261px 이 된다.
 * 폭·갭은 2:1 존과 같은 값을 쓴다(817 + 30 + 393 = 1240). align-items:start 도 마찬가지 —
 * stretch 로 두면 짧은 쪽 열이 늘어나 아래 여백이 열 안쪽에 생긴다. */
.olla-home .olla-split{
  display:grid;grid-template-columns:817fr 393fr;gap:30px;align-items:start;margin-top:56px;
}
/* 코어 흐름 레이아웃이 첫 자식이 아닌 형제마다 margin-block-start 를 얹는다(실측 19.2px).
 * 2:1 존·3분할 존에서는 이미 지웠는데 이 존만 빠져 있어, 오른쪽 열이 통째로 20px 아래에서 시작했다
 * (실측 1440px: 왼쪽 열 y2567 / 오른쪽 열 y2587). 열 안쪽도 같은 규칙에 걸린다 — 헤더에 준
 * margin-bottom 11px 이 19.2px 과 상쇄되면서 큰 쪽이 이겨, 헤더와 목록 사이가 두 열 모두 19px 로
 * 벌어져 있었다. 존과 두 열을 한꺼번에 눌러야 헤더 밑 11px 이 실제로 나온다. */
.olla-home .olla-split > *,.olla-home .olla-main > *,.olla-home .olla-side > *{margin-top:0}
/* 사이드바는 섹션이 아니라 위젯이라 헤더 형태가 다르다 — 더구루 .tit_set.ts01 실측(theme_title:41~46).
 * 위 굵은 선(#848484) + 아래 얇은 선(#dedede) 사이에 17px 무채색 제목. 컬러 로테이션을 타지 않는다.
 * 3분할 존의 열도 같은 위젯이다 — 26px 컬러 제목을 열마다 세 번 세우면 393px 폭에서 제목이 지면을
 * 잡아먹는다. 원본도 3분할 존 안에서는 열 제목을 skin_tit(17px)로 낮춘다.
 * 하단 2단 존의 왼쪽 열(최신 기사)도 같은 위젯이다. 여기까지 이 열만 26px 컬러 제목 + 1px 컬러
 * 밑줄이었는데, 그 헤더는 지면 폭을 가로지르라고 만든 것이라 817px 열에 갇히면 옆의 17px 무채색
 * 헤더와 크기·색·선 굵기가 전부 어긋난다(실측 1440px: 왼 26px 시안 h43 / 오른 17px 회색 h47).
 * 원본 2:1 존도 두 열이 각자 .tit_set 위젯 헤더를 쓰고, 26px 컬러 제목은 존 바깥에서 존 전체를
 * 덮을 때만 쓴다(스펙 1-3 #7). 열 헤더 한 벌로 통일한다. */
.olla-home .olla-side .olla-secthead,
.olla-home .olla-main .olla-secthead,
.olla-home .olla-tcol .olla-secthead{
  border-top:1px solid var(--hairline-strong);border-bottom:1px solid var(--hairline);
  padding:11px 0 14px;margin-bottom:11px;
}
.olla-home .olla-side .olla-secthead h2,
.olla-home .olla-main .olla-secthead h2,
.olla-home .olla-tcol .olla-secthead h2{font-size:17px;color:var(--charcoal);letter-spacing:-.01em}
/* 열 헤더의 더보기는 부서로 들어가는 길이다 — 26px 섹션 헤더의 컬러 링크보다 한 단계 낮춘다. */
.olla-home .olla-tcol .olla-secthead a{font-size:12px;color:var(--mute)}
/* 사이드바 랭킹 목록 — 더구루 .arl_076 실측(index-cnts.css:140~179).
 * 한 줄 62px, 좌측부터 [순위 30px][여백 10px][썸네일 90x60][여백 13px][제목 17px 2줄].
 * 워드프레스는 순위 i 태그도 썸네일 자리표시자도 만들어 주지 않으니 li 를 3열 그리드로 잡고
 * 두 의사요소를 grid-column 으로 못 박는다 — DOM 순서(figure→terms→title)와 상관없이 칸이 고정된다.
 * ::before 를 자리표시자, ::after 를 순위 숫자로 쓴 건 칠해지는 순서 때문이다.
 * ::after 는 형제들보다 위에 그려져서, 자리표시자로 쓰면 회색 판이 사진을 덮는다. */
.olla-home .olla-side ul.wp-block-post-template{grid-template-columns:1fr;gap:0;counter-reset:rank}
.olla-home .olla-side .wp-block-post,.olla-home .olla-side .olla-card{
  counter-increment:rank;
  display:grid;grid-template-columns:40px 92px minmax(0,1fr);align-items:center;gap:0;
  padding:12px 0;background:none;border:0;border-top:1px solid var(--line-list);
}
/* 첫 줄만 위 실선과 여백이 없다(원본 :first-child 규칙). */
.olla-home .olla-side ul.wp-block-post-template > li:first-child{border-top:0;padding-top:0}
/* 목록 항목은 카드가 아니다 — 카드의 텍스트 박스 padding(좌우 17px·위아래 17px)을 전부 지워야
 * 그리드 열 폭이 그대로 좌표가 된다. (0,4,0) 으로 카드 규칙들을 누른다. */
.olla-home .olla-side .wp-block-post > *{padding:0}
/* 순위 숫자 — 원본은 Rubik 700 italic 29px. 웹폰트를 못 쓰니(SafeCSS) 스펙 8-2 권고대로
 * 시스템 산세리프 italic 800 으로 근사한다. 30px 폭 가운데 정렬 + 오른쪽 10px 여백 = 40px 열. */
.olla-home .olla-side .wp-block-post::after,.olla-home .olla-side .olla-card::after{
  content:counter(rank);grid-column:1;grid-row:1;
  font-size:29px;font-weight:800;font-style:italic;color:var(--mute);
  line-height:1;text-align:center;padding-right:10px;letter-spacing:-.02em;
}
/* 썸네일 자리표시자 — 홈에 걸리는 글의 상당수가 대표이미지가 없다. 없다고 칸까지 비면
 * 제목이 썸네일 자리로 밀려들어 좌측 정렬선이 줄마다 달라진다. 사진 유무와 무관하게 칸을 먼저 깐다. */
.olla-home .olla-side .wp-block-post::before,.olla-home .olla-side .olla-card::before{
  content:"";grid-column:2;grid-row:1;
  height:62px;box-sizing:border-box;background:var(--soft);border:1px solid var(--hairline);
}
.olla-home .olla-side .wp-block-post-featured-image{
  display:block;grid-column:2;grid-row:1;margin:0;line-height:0;
  box-sizing:border-box;border:1px solid var(--hairline);
}
/* 코어가 img 에 aspect-ratio:3/2 를 인라인으로 박아 CSS 로는 못 이긴다. 다행히 90x60 이 정확히
 * 3:2 라 폭·높이를 둘 다 못박으면(그러면 aspect-ratio 는 무시된다) 그대로 맞아떨어진다. */
.olla-home .olla-side .wp-block-post-featured-image img{
  width:100%;height:60px;object-fit:cover;border:0;
}
/* 제목 17px normal, 줄높이 1.6(≈27px)에 2줄. 세로 가운데 정렬은 그리드 align-items:center 가 맡는다
 * (원본은 display:table-cell + vertical-align:middle 로 같은 걸 한다).
 * 사진 없는 글도 목록에선 같은 크기여야 하므로 텍스트 카드 규칙(0,4,0)을 함께 눌러 둔다. */
.olla-home .olla-side .wp-block-post-title,
.olla-home .olla-side .wp-block-post:not(.has-post-thumbnail) .wp-block-post-title{
  grid-column:3;grid-row:1;margin:0;padding-left:13px;
  font-size:17px;font-weight:400;line-height:27px;height:auto;max-height:54px;overflow:hidden;color:var(--ink);
}
.olla-home .olla-side .wp-block-post-title a{color:var(--ink)}
/* 1~3위만 숫자가 검고 제목이 굵다 — 더구루 랭킹의 시그니처(.rank1~3). */
.olla-home .olla-side ul.wp-block-post-template > li:nth-child(-n+3)::after{color:var(--ink)}
.olla-home .olla-side ul.wp-block-post-template > li:nth-child(-n+3) .wp-block-post-title{font-weight:700}
/* 랭킹 줄은 [숫자][사진][제목] 세 칸뿐이다 — 발췌·날짜는 자리를 뺏을 뿐이다. */
.olla-home .olla-side .wp-block-post-excerpt,
.olla-home .olla-side .wp-block-post-date{display:none}
/* 사진 없는 줄은 92px 썸네일 칸을 제목에 되돌려준다.
 * 자리표시자를 그대로 두면 우리 지면에선 회색 판이 4위부터 아래로 다섯 개 늘어서 랭킹이
 * "사진이 깨진 목록"으로 읽힌다(실측: 라이브 4~8위 전부 자리표시자). 더구루는 기사마다 사진이
 * 있어 생기지 않는 문제라, 원본을 그대로 옮긴 게 오히려 지면을 망가뜨린 자리다.
 * 원본도 좁은 화면 랭킹(m_arl_004)에선 썸네일을 아예 버리고 [숫자][제목] 두 열로 간다 —
 * 사진 없는 줄을 그 모양으로 떨어뜨리는 것이니 스펙 밖으로 나가는 게 아니다.
 * 숫자 열 40px 은 그대로라 줄의 왼쪽 끝은 사진 줄과 같고, 제목만 105px 넓어진다.
 * ::before 는 지우지 않고 폭 0 인 투명 막대로 남긴다 — 줄 높이 62px 을 세우는 게 그 역할이라
 * 통째로 없애면 텍스트 줄만 78px 로 얕아져 랭킹 줄 간격이 들쭉날쭉해진다. */
.olla-home .olla-side .wp-block-post:not(.has-post-thumbnail){grid-template-columns:40px minmax(0,1fr)}
.olla-home .olla-side .wp-block-post:not(.has-post-thumbnail)::before{
  grid-column:2;width:0;background:none;border:0;
}
.olla-home .olla-side .wp-block-post:not(.has-post-thumbnail) .wp-block-post-title{
  grid-column:2;padding-left:0;
}

/* ── 썸네일 리스트 — 더구루 .arl_069_02 실측(index-cnts.css:35~50) ────────────
 * 더구루 지면은 카드만으로 채우지 않는다. 4열 카드 사이사이에 "좌측 155px 썸네일 + 우측 제목·발췌"
 * 리스트를 끼워 리듬을 만든다. 카드만 늘어놓으면 같은 덩어리가 반복돼 지면이 평평해진다.
 * 실측 좌표는 이렇다 — 항목 높이 103px(=155x0.667, 3:2), 텍스트는 padding-left 175px
 * (썸네일 155 + 여백 20), 제목 17px bold 줄높이 1.5 두 줄(max-h 52px), 발췌 12px 두 줄(max-h 39px).
 * 썸네일 왼쪽에 붙는 5px 컬러 바가 섹션 색을 다시 찍는 시그니처 디테일이다.
 * 바는 ::after 다 — 형제(figure)보다 나중에 그려져야 사진 위에 얹힌다. */
.olla-home .olla-list ul.wp-block-post-template{gap:19px 24px}
/* 줄 높이 103px 은 제목·발췌가 아니라 줄 자체가 들고 있어야 한다 — 원본도 링크 상자에 height:103px 을 주고
 * 안쪽 글자는 max-height 로만 자른다(index-cnts.css:469~473). 예전엔 그 103px 을 제목 height:52px 로
 * 대신 세웠는데, 그러면 제목이 한 줄인 줄에서 26px 이 제목 상자 안에 갇혀 제목과 발췌문 사이가
 * 통째로 빈다(실측: 라이브 최신 기사 여섯 줄 전부 제목 1줄 + 틈 36px).
 * 행 트랙을 auto 1fr 로 두면 남는 높이가 마지막 줄 아래로 흘러 글자 덩어리가 위에서 붙는다. */
.olla-home .olla-list .wp-block-post{
  position:relative;min-height:103px;
  display:grid;grid-template-columns:155px minmax(0,1fr);grid-template-rows:auto 1fr;align-content:start;
  gap:0;padding:0;background:none;border:0;
}
/* 카드의 좌우 17px 패딩을 지우고, 대신 텍스트 열에만 20px 을 준다 = 원본 padding-left 175px. */
.olla-home .olla-list .wp-block-post > :not(.wp-block-post-featured-image){padding:0 0 0 20px}
.olla-home .olla-list .wp-block-post::after{
  content:"";position:absolute;left:0;top:0;width:5px;height:103px;z-index:1;background:var(--accent);
}
.olla-home .olla-list .wp-block-post-featured-image{
  grid-column:1;grid-row:1 / span 2;margin:0;line-height:0;
}
/* 코어가 img 에 aspect-ratio:3/2 를 인라인으로 박는다 — 155x103 도 3:2 라 폭·높이를 둘 다 못박으면
 * (그러면 aspect-ratio 는 무시된다) 그대로 맞아떨어진다. 사이드 랭킹 90x60 과 같은 수법이다. */
.olla-home .olla-list .wp-block-post-featured-image img{
  width:155px;height:103px;object-fit:cover;border:0;
}
/* 최대 3 + 52 + 10 + 38 = 103px — 두 줄짜리 제목이 걸린 줄이 썸네일 높이와 정확히 맞아떨어진다.
 * height 가 아니라 max-height 다. 한 줄짜리 제목까지 52px 상자에 가두면 남는 26px 이 제목과
 * 발췌문 사이에 틈으로 남는다(스펙 8-1 도 하드코딩 height 를 옮기지 말라고 못 박는다).
 * height:auto 를 같이 써야 실제로 풀린다 — 카드 제목 기본 규칙이 height:54px 을 걸어 두기 때문에
 * max-height 만 얹으면 54 가 52 로 깎일 뿐 한 줄짜리 제목도 여전히 52px 상자에 갇힌다(실측).
 * 사진 없는 글도 목록에선 같은 크기여야 하므로 텍스트 카드 규칙(0,4,0)을 함께 눌러 둔다. */
.olla-home .olla-list .wp-block-post-title,
.olla-home .olla-list .wp-block-post:not(.has-post-thumbnail) .wp-block-post-title{
  grid-column:2;grid-row:1;margin:3px 0 0;
  font-size:17px;font-weight:700;line-height:26px;height:auto;max-height:52px;overflow:hidden;color:var(--ink);
}
.olla-home .olla-list .wp-block-post-title a{color:var(--ink)}
.olla-home .olla-list .wp-block-post-excerpt,
.olla-home .olla-list .wp-block-post:not(.has-post-thumbnail) .wp-block-post-excerpt{
  grid-column:2;grid-row:2;margin:10px 0 0;flex:none;min-height:0;
  font-size:12px;line-height:19px;height:38px;overflow:hidden;color:var(--body);letter-spacing:-.03em;
}
/* 원본 리스트에는 날짜 요소가 없다 — 더구루 데스크톱 메인엔 날짜/기자명 필드 자체가
 * 없고 발췌문 첫머리에 텍스트로 섞여 들어갈 뿐이다(스펙 2-3 실측). 자리만 뺏는다. */
.olla-home .olla-list .wp-block-post-date{display:none}
/* 사진 없는 줄은 155px 썸네일 칸을 텍스트에 되돌려준다.
 * 원본 더구루에는 대표이미지 없는 기사가 없지만 우리 지면엔 흔하다. 예전엔 그 칸에 연회색
 * 자리표시자를 깔아 좌표를 지켰는데, 사진 없는 글만 걸리는 자리에서는 빈 회색 판이 세로로
 * 여섯 개 늘어서 "사진이 깨진 목록"으로 읽혔다(실측: 라이브 최신 기사 6줄 전부 자리표시자).
 * 카드에서 이미 쓴 원리를 그대로 옮긴다 — 사진이 없으면 없는 대로 다른 종류의 줄로 만든다.
 * 줄 높이는 그대로 103px 이다(제목 3+52 + 발췌 10+38) — 텍스트 폭만 175px 넓어져 리듬이 안 흔들린다.
 * 좌측 5px 컬러 바는 남긴다. 사진 유무와 무관하게 줄의 왼쪽 끝을 잡아 주는 게 그 바의 역할이라,
 * 사진 줄과 섞여도 목록 전체의 좌측 정렬선은 그대로다. 텍스트는 바를 피해 25px 에서 시작한다. */
.olla-home .olla-list .wp-block-post:not(.has-post-thumbnail){grid-template-columns:minmax(0,1fr)}
.olla-home .olla-list .wp-block-post:not(.has-post-thumbnail) .wp-block-post-title,
.olla-home .olla-list .wp-block-post:not(.has-post-thumbnail) .wp-block-post-excerpt{
  grid-column:1;padding-left:25px;
}

/* ── 3분할 존 — 더구루 .column.m15.col03 실측(스펙 1-3 #5) ─────────────────────
 * 원본 메인은 풀블리드 히어로 바로 아래를 세 열로 쪼갠다. 열마다 [카드 1건 + 제목만 리스트 3건]
 * (hdl_002_01 + hdl_003_01) 이 얹히고 열 사이는 30px(.column.m15)다.
 * 우리 홈은 여기까지 뉴스 부서 셋을 4열 카드 행 세 줄로 따로따로 냈다 — 부서마다 글이 서너 편뿐이라
 * 행마다 네 번째 칸이 비었고, 같은 크기 카드 행이 네 줄 이어져 지면이 평평했다.
 * 세 부서를 세 열로 세우면 빈 칸이 사라지고 부서 셋이 한 화면에 같이 들어온다.
 * 열 폭은 (1240 - 30 - 30) / 3 = 393px 로 2:1 존 오른쪽 열과 같다.
 * grid-auto-flow:column 인 이유 — 살아 있는 뉴스 부서가 둘뿐이어도 열이 저절로 둘이 된다.
 *
 * 행은 셋으로 못 박는다 — [부서 헤더][머리 카드][제목만 리스트]. 열마다 따로 쌓게 두면 머리 기사에
 * 사진이 있는 열만 카드가 커져서 그 아래 리스트가 열마다 다른 높이에서 시작한다(실측: 사진 열 394px
 * / 텍스트 열 190px, 리스트 시작점이 204px 어긋나고 존 밑단도 그만큼 들쭉날쭉했다).
 * 그러면 세 열이 한 덩어리가 아니라 따로 노는 세 뭉치로 읽힌다 — 원본은 기사마다 사진이 있어
 * 저절로 맞아떨어지던 자리다. 행을 공유시키면 사진 유무와 무관하게 같은 층이 같은 줄에 선다.
 * align-items 는 start 가 아니라 stretch 다. 짧은 카드가 행 높이만큼 늘어나야 그 안의 발췌문이
 * 남는 자리를 채운다(위 텍스트 카드 규칙) — start 로 두면 카드와 리스트 사이가 흰 구멍으로 남는다.
 * 세로 간격은 gap 이 아니라 각 층의 margin 이 맡는다(헤더 11px, 리스트 30px) — 층마다 값이 달라서다. */
.olla-home .olla-trio{
  display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);
  grid-template-rows:auto auto auto;gap:0 30px;align-items:stretch;
}
/* 열은 상자가 아니라 좌표다 — display:contents 로 열 상자를 지우면 아홉 조각(헤더·카드·리스트 × 3)이
 * 3분할 존 격자에 직접 앉는다. auto-flow:column + 3행이라 조각들은 열 하나를 채우고 다음 열로 넘어가니
 * DOM 은 부서별로 묶여 있는데 배치는 층별로 정렬되는, 두 마리를 다 잡는 자리다.
 * 실측 확인: 열 상자의 자식은 정확히 셋뿐이다(워드프레스가 끼워 넣는 요소가 없다) — 하나라도 더 생기면
 * 다음 열이 통째로 한 칸씩 밀리므로, 열 구조를 건드릴 땐 이 전제를 먼저 확인해야 한다. */
.olla-home .olla-tcol{display:contents}
/* 행 높이는 카드가 든 래퍼(query div)까지만 저절로 전해진다 — 그 안의 ul·li 는 블록이라 그냥 두면
 * 카드가 원래 높이 그대로다. 래퍼를 세로 flex 로 만들고 목록에 flex:1 을 줘 높이를 카드까지 내려보낸다. */
.olla-home .olla-tcol .olla-cards{display:flex;flex-direction:column}
.olla-home .olla-tcol .olla-cards ul.wp-block-post-template{flex:1 1 auto}
/* 코어 흐름 레이아웃이 두 번째 자식마다 margin-block-start:24px 를 얹는다 — 열이 어긋난다. */
.olla-home .olla-trio > *,.olla-home .olla-tcol > *{margin-top:0}
/* 카드와 리스트 사이 30px 은 원본이 두 블록 사이에 끼우는 skin_margin 값 그대로다(스펙 1-4). */
.olla-home .olla-tcol .olla-hlist{margin-top:30px}
/* 3분할 존은 항상 첫 섹션이라 강조색은 기본(accent 네이비 #1d4e89) 하나뿐이다 — 2:1 존처럼 톤 분기를 두지 않는다. */

/* ── 제목만 리스트 — 더구루 .hdl_003_01 실측(index-cnts.css:248~262) ───────────
 * 3분할 존의 열은 폭이 393px 뿐이라 썸네일 155px 을 빼면 글자 자리가 218px 밖에 없다.
 * 여기에 12px 발췌까지 넣으면 제목도 발췌도 다 잘려 둘 다 안 읽힌다 — 원본도 이 자리에선
 * 발췌를 빼고 제목을 최대 네 줄까지 흘린다(2:1 존의 arl_069_02 와 갈리는 지점이다).
 * 좌표는 항목 높이 103px, 텍스트 좌표 175px(썸네일 155 + 여백 20), 항목 사이 15px,
 * 제목 17px bold 네 줄(원본 max-height 102px). 썸네일 왼쪽 5px 컬러 바는 리스트와 같다. */
.olla-home .olla-hlist ul.wp-block-post-template{gap:15px}
.olla-home .olla-hlist .wp-block-post{
  position:relative;
  display:grid;grid-template-columns:155px minmax(0,1fr);align-content:start;
  gap:0;padding:0;background:none;border:0;
}
.olla-home .olla-hlist .wp-block-post > :not(.wp-block-post-featured-image){padding:0 0 0 20px}
.olla-home .olla-hlist .wp-block-post::before{
  content:"";grid-column:1;grid-row:1;height:103px;background:var(--soft);
}
.olla-home .olla-hlist .wp-block-post::after{
  content:"";position:absolute;left:0;top:0;width:5px;height:103px;z-index:1;background:var(--accent);
}
.olla-home .olla-hlist .wp-block-post-featured-image{
  grid-column:1;grid-row:1;margin:0;line-height:0;
}
.olla-home .olla-hlist .wp-block-post-featured-image img{
  width:155px;height:103px;object-fit:cover;border:0;
}
/* 25px x 4 = 100px — 썸네일 높이(103) 안에 네 줄이 들어간다. 줄높이를 em 으로 두면 마지막 줄이 삐져나온다. */
.olla-home .olla-hlist .wp-block-post-title,
.olla-home .olla-hlist .wp-block-post:not(.has-post-thumbnail) .wp-block-post-title{
  grid-column:2;grid-row:1;margin:0;
  font-size:17px;font-weight:700;line-height:25px;height:100px;overflow:hidden;color:var(--ink);
}
.olla-home .olla-hlist .wp-block-post-title a{color:var(--ink)}
/* 이 자리엔 제목 하나뿐이다 — 원본 hdl_003_01 도 a 안에 썸네일과 h2 둘뿐이다. */
.olla-home .olla-hlist .wp-block-post-excerpt,
.olla-home .olla-hlist .wp-block-post:not(.has-post-thumbnail) .wp-block-post-excerpt,
.olla-home .olla-hlist .wp-block-post-date{display:none}
/* 사진 없는 줄은 155px 썸네일 칸을 제목에 되돌려준다 — 최신 기사 리스트(.olla-list)에서 쓴 원리를
 * 그대로 옮긴 것이다. 3분할 존은 열 폭이 393px 뿐이라 자리표시자가 열의 40%를 회색으로 덮는다
 * (실측: 라이브 3분할 존 리스트 여섯 줄 중 네 줄이 회색 판이었다).
 * 여기선 열 좌표가 고정이라 칸을 그냥 없앨 수 없다 — ::before 를 지우지 않고 폭만 0 으로 접어
 * 투명한 103px 막대로 남긴다. 줄 높이를 세우는 게 그 역할이라 통째로 지우면 제목 100px 만 남아
 * 줄마다 3px 씩 어긋나고, 열 밑단이 사진 줄 유무에 따라 흔들린다.
 * 좌측 5px 컬러 바는 남긴다 — 사진 유무와 무관하게 줄의 왼쪽 끝을 잡아 주는 게 그 바의 역할이다. */
.olla-home .olla-hlist .wp-block-post:not(.has-post-thumbnail){grid-template-columns:minmax(0,1fr)}
.olla-home .olla-hlist .wp-block-post:not(.has-post-thumbnail)::before{width:0;background:none}
.olla-home .olla-hlist .wp-block-post:not(.has-post-thumbnail) .wp-block-post-title{
  grid-column:1;padding-left:25px;
}

/* ── 2:1 존 — 더구루 .column.m15.comlay 실측(reset_cache.css:75~79, 스펙 1-3 #11·#15) ──
 * 더구루 메인은 4열 카드 행만 반복하지 않는다. 카드 행 사이에 "좌 중형 헤드라인 + 우 썸네일 리스트"
 * 2:1 존을 끼워 지면에 리듬을 만든다. 같은 크기 카드가 다섯 줄 이어지면 지면이 평평해지고,
 * 어느 기사가 큰 기사인지 지면이 말해주지 않는다.
 * 실측 좌표는 이렇다 — 래퍼를 좌우 15px 씩 바깥으로 빼서(m15) 1270 을 만들고 66.7% / 33.3% 로
 * 쪼갠 뒤 자식마다 15px 여백을 주니, 실제 콘텐츠 폭이 817 / 393 이고 사이 간격이 30px 이 된다.
 * 817 은 원본이 중형 헤드라인에만 따로 서빙하는 이미지 폭(817x470)과 정확히 같다.
 * fr 로 817:393 을 주면 1240 에서 그 값이 그대로 떨어진다(817 + 30 + 393 = 1240). */
.olla-home .olla-duo{
  display:grid;grid-template-columns:817fr 393fr;gap:30px;align-items:start;
}
/* 코어의 흐름 레이아웃 규칙이 두 번째 자식에 margin-block-start:24px 을 얹는다 —
 * 그리드에선 열을 만들지 못하고 오른쪽 열만 24px 아래로 내려앉는다. */
.olla-home .olla-duo > *{margin-top:0}
/* 썸네일 왼쪽 5px 바가 섹션 색을 다시 찍는 게 원본의 시그니처다(스펙 4-6).
 * 기본값(accent 네이비)은 리스트 규칙이 이미 갖고 있으니 나머지 세 톤만 덮는다. */
.olla-home .olla-duo.olla-tone-red .olla-list .wp-block-post::after{background:var(--ink)}
.olla-home .olla-duo.olla-tone-sub .olla-list .wp-block-post::after{background:var(--accent-mute)}
.olla-home .olla-duo.olla-tone-green .olla-list .wp-block-post::after{background:var(--accent-deep)}

/* ── 중형 헤드라인 — 더구루 .hdl_018_02 실측(index-cnts.css:209~227) ────────────
 * 어두운(--ink) 판 위에 사진을 깔고, 아래 115px 그림자 위에 흰 제목을 얹는다.
 * 대형 히어로(40px 제목이 사진 옆 검정 여백에서 시작)와는 배치가 다르다 — 여긴 제목이
 * 사진 위에 직접 올라간다. 제목·부제 모두 원본이 .ofe 로 한 줄 말줄임이다(스펙 4-5) —
 * 두 줄로 흐르면 사진을 가려서 사진과 글자가 서로를 잡아먹는다. */
.olla-home .olla-mid .wp-block-post{
  position:relative;display:block;background:var(--ink);border:0;border-radius:0;padding:0;gap:0;margin:0;
}
/* 카드의 텍스트 박스 padding(17px)이 남으면 제목의 left:20px 위에 얹혀 정렬선이 어긋난다. */
.olla-home .olla-mid .wp-block-post > *{padding:0}
.olla-home .olla-mid .wp-block-post-featured-image{display:block;margin:0;line-height:0}
.olla-home .olla-mid .wp-block-post-featured-image img{
  width:100%;aspect-ratio:16/9;object-fit:cover;border:0;border-radius:0;opacity:.9;
}
.olla-home .olla-mid .wp-block-post::after{
  content:"";position:absolute;left:0;right:0;bottom:0;height:115px;z-index:1;pointer-events:none;
  background:linear-gradient(to top,rgba(0,0,0,.92),rgba(0,0,0,0));
}
.olla-home .olla-mid .wp-block-post-title{
  position:absolute;left:20px;right:20px;bottom:44px;z-index:3;margin:0;
  font-size:26px;line-height:32px;height:32px;font-weight:700;color:#fff;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
  text-shadow:0 0 5px rgba(0,0,0,.85);
}
.olla-home .olla-mid .wp-block-post-title a{color:#fff}
.olla-home .olla-mid .wp-block-post-title a:hover{color:#fff;text-decoration:underline}
/* 부제 자리 — 원본은 흰 글씨 한 줄이다. 사진 없는 글에도 같은 크기여야 하므로
 * 텍스트 카드 규칙(발췌를 4줄로 늘리는 (0,4,0))을 함께 눌러 둔다. */
.olla-home .olla-mid .wp-block-post-excerpt,
.olla-home .olla-mid .wp-block-post:not(.has-post-thumbnail) .wp-block-post-excerpt{
  position:absolute;left:20px;right:20px;bottom:14px;z-index:3;margin:0;
  font-size:13px;line-height:20px;height:20px;min-height:0;flex:none;color:#ffffff;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.01em;
  text-shadow:0 0 5px rgba(0,0,0,.85);
}
.olla-home .olla-mid .wp-block-post-date{display:none}
/* 사진 없는 글이 걸리면 figure 가 아예 없어 높이가 0 이 된다 — 검정 판을 직접 세운다. */
.olla-home .olla-mid .wp-block-post:not(.has-post-thumbnail){
  min-height:300px;
}

/* ── 푸터 — 더구루 #footer 실측(index_cache.css:113~127) ──────────────────────
 * 원본 푸터는 화면 전체를 진한 네이비로 덮고 안쪽을 전부 가운데 정렬한다. 흰 바탕에 얇은 선
 * 하나로 끝내는 블로그 푸터와 인상이 다르다 — 지면의 아래쪽 무게를 헤더와 같은 색으로 받는다.
 * 좌표는 로고 위 40px·아래 20px, 메뉴 아래 20px, 바닥 50px.
 * 마스트헤드와 같이 footer 템플릿 파트에 살아서 모든 페이지 맨 아래에 온다 — 그래서 홈 좌우
 * padding 을 음수 마진으로 상쇄하던 예전 수법이 필요 없다. 제 폭이 이미 화면 전체다. */
.olla-foot.olla-foot{
  margin:64px 0 0;max-width:none;box-sizing:border-box;
  padding:40px max(16px,calc((100vw - 1240px) / 2)) 50px;
  background:var(--navy);text-align:center;display:block;
}
.olla-foot .brand{
  font-size:22px;font-weight:800;color:#fff;letter-spacing:.02em;padding-bottom:20px;
}
.olla-foot .brand a{color:#fff;text-decoration:none}
/* 메뉴는 밑줄은 hover 에서만 나타난다(원본 transition border-color).
 * 글자색은 line-thin(밝은 쿨그레이) — 예전 웜톤 #ede6e0 는 새 쿨네이비 배경과 색온도가 어긋난다. */
.olla-foot .foot-nav{margin-bottom:20px;font-size:0}
.olla-foot .foot-nav a{
  position:relative;display:inline-block;font-size:14px;color:var(--line-thin);margin:0 12px;
  letter-spacing:-.02em;border-bottom:1px solid transparent;text-decoration:none;
}
.olla-foot .foot-nav a:hover{border-bottom-color:#fff}
/* 항목 사이 1px 흰 세로줄 — 첫 항목 앞에는 없다(원본 :first-child:after{display:none}). */
.olla-foot .foot-nav a + a::before{
  content:"";position:absolute;left:-12px;top:4px;width:1px;height:13px;background:#fff;
}
/* 소개·전체 기사·연락 줄은 부서 줄보다 한 급 작다 — 지면으로 가는 길이 먼저고 이건 안내다.
 * foot-nav 클래스를 같이 주지 않는다: 저건 "부서 메뉴"라는 뜻이고, 카테고리가 하나도 없을 때
 * 부서 메뉴가 사라지는지를 검사하는 테스트가 이 줄을 부서 메뉴로 오해한다. */
.olla-foot .foot-meta{margin-bottom:24px;font-size:0}
.olla-foot .foot-meta a{
  display:inline-block;font-size:13px;color:var(--mute);margin:0 10px;
  letter-spacing:-.02em;border-bottom:1px solid transparent;text-decoration:none;
}
.olla-foot .foot-meta a:hover{border-bottom-color:var(--mute)}
/* 푸터 본문만 자간이 0 이다(원본 #footer p{letter-spacing:0}) — 작은 회색 글씨는 빽빽하면 안 읽힌다. */
.olla-foot p{font-size:12px;color:var(--mute);line-height:1.7;letter-spacing:0;margin:0}
.olla-foot p + p{margin-top:10px}
/* 매체 설명만 폭을 잡아 준다 — 12px 글씨가 1240px 를 가로지르면 한 줄이 너무 길어 안 읽힌다. */
.olla-foot .foot-about{max-width:560px;margin-left:auto;margin-right:auto}

/* ── 카테고리 목록 (아카이브) ──────────────────────────────────────────────
 * 여기까지 이 지면은 테마 기본값이었다 — 세리프 40px 제목에 영문 접두사("Category: 조선·해양"),
 * 3:4 세로 사진에 24px 라운드. 홈이 3:2 각진 카드에 산세리프인데 한 클릭 건너에서 판이 바뀌니
 * 다른 사이트로 넘어온 것처럼 보였다. 홈 카드 CSS 를 그대로 물려받도록 래퍼에 .olla-home 을
 * 붙이고(archiveTemplate 참고), 여기서는 그 지면에만 필요한 것 — 제목줄과 페이지 넘김 — 만 더한다. */
.olla-archive{padding-top:36px}
/* 제목줄은 홈 섹션 헤더(.olla-secthead)와 같은 형태다 — 26px 컬러 제목 + 1px 컬러 밑줄. */
.olla-archive .wp-block-query-title{
  font-size:26px;font-weight:700;color:var(--accent);letter-spacing:0;line-height:1.2;
  border-bottom:1px solid var(--accent);padding:0 0 11px;margin:0 0 20px;
}
/* 아카이브 카드는 홈 4열 카드 행과 같은 격자를 쓴다 — 지면 전체가 한 격자여야 포털로 읽힌다. */
.olla-archive .olla-cards ul.wp-block-post-template{gap:28px 24px}
.olla-archive .wp-block-query-pagination{
  display:flex;justify-content:center;gap:8px;margin:44px 0 0;flex-wrap:wrap;
}
.olla-archive .wp-block-query-pagination a,
.olla-archive .wp-block-query-pagination .page-numbers{
  display:inline-block;min-width:34px;padding:7px 10px;text-align:center;
  border:1px solid var(--hairline);font-size:13px;color:var(--charcoal);text-decoration:none;
}
.olla-archive .wp-block-query-pagination .current{
  background:var(--navy);border-color:var(--navy);color:#fff;font-weight:700;
}
.olla-archive .wp-block-query-pagination a:hover{border-color:var(--hairline-strong)}

/* ── 기사 페이지 ──────────────────────────────────────────────────────────
 * 바이라인은 테마 기본이 "Jul 23, 2026 — by 김태형 in 쇼핑" 이라 한국어 지면에 영문 날짜가 박힌다.
 * 형식 자체는 post-meta 템플릿 파트에서 Y-m-d 로 바꾸고(postMetaPart 참고), 여기서는 크기·색만 잡는다. */
body.single .wp-block-post-date,
body.single .wp-block-post-author-name,
body.single .wp-block-post-terms{font-size:13px;color:var(--body)}
body.single .wp-block-post-date a,
body.single .wp-block-post-author-name a{color:var(--body);text-decoration:none}
body.single .wp-block-post-terms a{color:var(--accent);text-decoration:none}
/* 대표 사진도 홈 카드와 같이 각지게 — 테마 전역 스타일이 24px 라운드를 건다. */
body.single .wp-block-post-featured-image img,
body.archive .wp-block-post-featured-image img{border-radius:0}

/* ── 기사 꼬리 (다른 기사 · 이전/다음 · 댓글) ────────────────────────────────
 * 여기까지 기사 끝은 테마 기본이었다(실측 2026-07-24): 사진이 한 장도 없이 파란 밑줄 링크로
 * "Previous: …" "Next: …" 만 있었고, 그 위아래로 200px 넘는 빈칸이 남았다. 뉴스 지면의 기사 끝은
 * 다음에 읽을 것을 사진으로 보여주는 자리라, 카드 네 장을 먼저 놓고 이전/다음·댓글을 뒤로 보낸다
 * (마크업은 singleTemplate 참고). 여기서는 그 세 덩이의 꼴만 잡는다. */
/* 이전/다음 — 두 칸으로 갈라 세운다. 테마 기본은 링크가 파란 밑줄이고 라벨이 영문이라
 * 지면 어디에도 없는 색이 기사 끝에서만 튀었다. 라벨 한국어는 singleTemplate 에서 준다. */
.olla-postnav{
  max-width:1240px;margin:56px auto 0;padding:24px 20px 0;border-top:1px solid var(--hairline);
  display:grid;grid-template-columns:1fr 1fr;gap:24px;
}
.olla-postnav .wp-block-post-navigation-link{
  font-size:12px;color:var(--mute);letter-spacing:-.01em;min-width:0;
}
.olla-postnav .post-navigation-link-next{text-align:right}
.olla-postnav .wp-block-post-navigation-link a{
  display:block;margin-top:6px;font-size:16px;font-weight:700;line-height:1.5;
  letter-spacing:-.03em;color:var(--ink);text-decoration:none;
}
.olla-postnav .wp-block-post-navigation-link a:hover{text-decoration:underline}
/* 라벨은 링크 안에 들어오므로(linkLabel) 제목과 크기가 같아진다 — 라벨만 작은 회색으로 되돌린다. */
.olla-postnav .post-navigation-link__label{
  display:block;font-size:12px;font-weight:500;color:var(--mute);letter-spacing:0;margin-bottom:6px;
}
/* 화살표 span 은 링크 밖 형제라 그대로 두면 라벨 위·아래로 따로 떨어진다(실측).
 * 방향은 라벨이 이미 말하고 있으니, span 은 접고 화살표를 라벨 줄에 글자로 붙인다. */
.olla-postnav .wp-block-post-navigation-link__arrow-previous,
.olla-postnav .wp-block-post-navigation-link__arrow-next{display:none}
/* 유니코드 이스케이프(\\2192)를 쓰면 안 된다 — SafeCSS 가 저장하면서 역슬래시를 한 번 더 escape 해
 * 화면에 "\\2192" 라는 글자가 그대로 찍혔다(실측). 화살표는 글자 그대로 넣는다. */
.olla-postnav .post-navigation-link-previous .post-navigation-link__label::before{content:"\u2190  "}
.olla-postnav .post-navigation-link-next .post-navigation-link__label::after{content:"  \u2192"}

/* 댓글 — 테마 기본 제목이 세리프 대형이라 기사 본문보다 커 보였다. 지면 서체로 맞추고 여백을 줄인다. */
.olla-comments{max-width:1240px;margin:56px auto 0;padding:0 20px}
.olla-comments .wp-block-comments-title,
.olla-comments h2,
.olla-comments h3{
  font-size:20px!important;font-weight:700;color:var(--ink);letter-spacing:-.02em;margin:0 0 16px;
}
.olla-comments .wp-block-post-comments-form{padding:0}
/* 꼬리의 좁은 화면 규칙은 이 파일 맨 끝에 있다 — 반응형 블록 사이에 끼면 아래 @media 들의
 * 시작 위치가 바뀌어, 구간별로 CSS 를 잘라 검사하는 테스트가 엉뚱한 구간을 본다. */

/* ── 반응형 ────────────────────────────────────────── */
/* .olla-cols-N 규칙이 (0,3,2) 라, 여기서도 같은 무게로 맞춰야 이긴다.
 * (미디어쿼리는 특이도에 기여하지 않는다 — 예전엔 소스 순서로만 겨우 이기고 있었다.) */
@media(max-width:1024px){
  /* ── 4열 카드 행도 이 구간에서 열을 지킨다 ──────────────────────────────
   * 예전엔 여기서 4열을 2열로 접었다. 그러면 카드가 484px 짜리 반쪽 전면 카드가 되어
   * 3:2 사진 한 장이 482x321 을 먹었고, 카드 네 장이 두 줄로 쌓여 섹션 하나가
   * 390 → 1000px 이 됐다(1024px 라이브 실측). 화면이 216px 좁아졌는데 사진은 2.5배,
   * 섹션은 2.6배가 되는 셈이라 3분할 존·2:1 존에서 이미 고친 것과 똑같은 병이다.
   * 열을 지키면 (992 - 24x3) / 4 = 230px 로 앉고 사진은 153px 이 된다.
   * 좁아져서 실제로 못 버티는 건 열이 아니라 카드 제목 하나다 — 230px 에서 좌우 여백 34px 을
   * 빼면 글자 자리가 196px 뿐이라 19px 제목이 열한 자에서 꺾인다. 그 글자만 아래에서 줄인다. */
  /* ── 하단 2단 존(최신 기사 + 랭킹)도 이 구간에서 열을 지킨다 ──────────────
   * 예전엔 여기서 두 열을 세로로 풀었다. 그러면 랭킹 한 줄이 화면을 가로질러
   * [숫자][90x60 썸네일][860px 한 줄 제목]이 되어, 사진 옆에 짧은 제목 하나만 뜬 채
   * 오른쪽 700px 이 통째로 비었다(1024px 라이브 실측: 제목 열 261 → 860px).
   * 존 높이도 776 → 1577px 로 두 배가 되고 문서가 3785 → 4310px 이 됐다.
   * 열을 지키면 (992 - 30) 을 817:393 으로 나눠 649 / 313 이 되고, 왼쪽 최신 기사 줄은
   * 데스크톱 좌표(썸네일 155 + 텍스트)를 한 치도 안 줄이고 그대로 앉는다.
   * 좁아져서 실제로 못 버티는 건 열이 아니라 오른쪽 랭킹의 썸네일 하나다 — 313px 에서
   * 숫자 40 + 썸네일 92 를 빼면 제목이 181px 뿐이라 17px 제목이 열 자에서 꺾인다.
   * 그 썸네일만 아래 769~1024 블록에서 접는다. */
  /* 2:1 존은 이 구간에서도 열을 지킨다 — 세로로 푸는 건 768px 아래에서다.
   * 열을 풀면 중형 헤드라인이 992px 전면 판이 되어 16:9 사진 한 장이 558px 을 먹었고,
   * 존 하나가 1051px(화면 한 장 반)이 됐다(1024px 라이브 실측). 3분할 존과 같은 병이다.
   * 열을 지키면 (992 - 30) 을 817:393 으로 나눠 649 / 313 이 되고, 사진은 365px 로 앉는다.
   * 좁아져서 실제로 못 버티는 건 열이 아니라 오른쪽 리스트 하나다 — 313px 에서 썸네일 155px 을
   * 빼면 글자 자리가 138px 뿐이다. 그 줄만 아래 769~1024 블록에서 접는다. */
  /* ── 3분할 존은 이 구간에서도 열을 지킨다 ────────────────────────────────
   * 1024px 에서 열 폭은 (992 - 60) / 3 = 310px 이고, 이건 더구루 4열 카드의 실폭 그대로다
   * (1240 ÷ 4 = 310, 스펙 1-2). 즉 머리 카드는 데스크톱 카드를 한 치도 안 줄이고 앉는다.
   * 예전엔 여기서 열을 세로로 풀었는데, 그러면 머리 카드가 992px 짜리 전면 카드가 되어
   * 3:2 사진 한 장이 661px 을 먹었다 — 부서 셋이 각각 화면 한 장씩 차지해 3분할 존만
   * 704 → 2131px 로 세 배가 됐고 문서 전체가 3785 → 7200px 이 됐다(1024px 라이브 실측).
   * 노트북·아이패드 가로가 통째로 이 구간이라, 지면이 포털이 아니라 사진 슬라이드로 읽혔다.
   * 좁아져서 실제로 못 버티는 건 열이 아니라 제목 리스트 하나다 — 310px 에서 썸네일 155px 을
   * 빼면 글자 자리가 135px 뿐이라 17px 제목이 여덟 자에서 꺾인다. 그 줄만 아래에서 접는다. */
  /* ── 좁은 열의 제목 리스트 — 더구루 .m_arl_010 실측(mobile_main-cnts.css:143~175) ──
   * 원본도 열이 좁아지면 [좌 155px 썸네일 + 우 텍스트]를 버리고 정반대로 뒤집는다 —
   * 텍스트가 왼쪽, 썸네일이 오른쪽 32.17%, 카드 테두리 대신 아래 1px 구분선 하나.
   * 310px 열에서 텍스트 197px + 썸네일 100px 이 되어 16px 제목 두 줄이 열두 자씩 흐른다.
   * 좁은 화면(768px 이하) 블록이 카드·리스트에 이미 쓰는 것과 같은 모양이라, 화면이 더 줄어도
   * 줄의 생김새가 안 바뀐다. 날짜는 켜지 않는다 — 원본 hdl_003_01 은 제목 하나뿐이다(스펙 4-6). */
  .olla-home .olla-hlist ul.wp-block-post-template{gap:0}
  .olla-home .olla-hlist .wp-block-post{
    display:grid;grid-template-columns:minmax(0,1fr) 32.17%;
    gap:0;padding:12px 0;background:none;border:0;border-bottom:1px solid var(--line-thin);
  }
  .olla-home .olla-hlist .wp-block-post:not(.has-post-thumbnail){grid-template-columns:1fr}
  .olla-home .olla-hlist .wp-block-post > :not(.wp-block-post-featured-image){
    grid-column:1;padding:0 13px 0 0;
  }
  .olla-home .olla-hlist .wp-block-post-featured-image{
    grid-column:2;grid-row:1;align-self:center;margin:0;line-height:0;
  }
  /* 데스크톱에서 못박아 둔 155x103 대신 열 폭에 맞춘다 — 코어가 img 에 인라인으로 박아 둔
   * aspect-ratio:3/2 가 여기선 오히려 높이를 대신 잡아 준다. */
  .olla-home .olla-hlist .wp-block-post-featured-image img{width:100%;height:auto}
  .olla-home .olla-hlist .wp-block-post-title,
  .olla-home .olla-hlist .wp-block-post:not(.has-post-thumbnail) .wp-block-post-title{
    grid-column:1;grid-row:1;margin:0;padding-left:0;
    font-size:16px;font-weight:400;line-height:20px;height:40px;overflow:hidden;color:var(--ink);
  }
  /* 자리표시자(::before)와 좌측 5px 컬러 바(::after)는 썸네일이 왼쪽에 있을 때의 좌표 장치다 —
   * 썸네일이 오른쪽으로 넘어가면 줄 맨 앞에 정체 모를 색 막대만 남는다. */
  .olla-home .olla-hlist .wp-block-post::before,
  .olla-home .olla-hlist .wp-block-post::after{display:none}
  .olla-home .olla-mid .wp-block-post-title{font-size:22px;line-height:28px;height:28px;bottom:40px}
  /* 사진이 정렬선을 다 먹으면 왼쪽 검정 여백이 사라져 제목이 갈 곳이 없다 → 사진 위에 얹는 모드로 바꾼다.
   * 좌우 218px 마스크는 이때 사진 한가운데까지 먹어 들어가므로 접는다. */
  .olla-home .olla-hero-post .wp-block-post-featured-image{max-width:none}
  .olla-home .olla-hero-post .wp-block-post-featured-image::before,
  .olla-home .olla-hero-post .wp-block-post-featured-image::after{display:none}
  .olla-home .olla-hero-post .wp-block-post::after{
    height:65%;background:linear-gradient(to top,rgba(0,0,0,.92),rgba(0,0,0,.5) 45%,rgba(0,0,0,0));
  }
  /* 좌표를 다시 px 로 못 박는다 — 사진이 지면을 다 먹는 모드라 위쪽 비율 좌표(2.42%)를 그대로 두면
   * 왼쪽 여백만 화면 폭에 따라 24px 언저리로 줄어 오른쪽 30px 과 어긋난다. */
  .olla-home .olla-hero-post .wp-block-post-title{
    left:30px;right:30px;width:auto;max-width:none;bottom:88px;font-size:30px;line-height:40px;max-height:120px;
  }
  .olla-home .olla-hero-post .wp-block-post-date{left:30px;bottom:52px}
}
/* ── 769~1024px 의 2:1 존 오른쪽 리스트 — 더구루 .m_arl_010 실측(mobile_main-cnts.css:143~175) ──
 * 3분할 존 제목 리스트에 이미 쓴 수법을 그대로 옮긴다. 열이 313px 로 좁아지면 [좌 155px 썸네일 +
 * 우 텍스트]가 안 서니 원본처럼 정반대로 뒤집는다 — 텍스트가 왼쪽, 썸네일이 오른쪽 32.17%,
 * 카드 테두리 대신 아래 1px 구분선 하나. 313px 열에서 텍스트 200px + 썸네일 101px 이 되고
 * 줄 높이는 12 + 67 + 12 = 91px 이라 네 줄이 364px — 왼쪽 중형 헤드라인 사진(365px)과 밑단이 맞는다.
 * 발췌문과 좌측 5px 컬러 바는 접는다. 200px 폭에서 12px 발췌 두 줄은 여섯 자에서 꺾이고,
 * 썸네일이 오른쪽으로 넘어가면 줄 맨 앞의 컬러 바는 정체 모를 색 막대로만 남는다.
 * 아래쪽 경계를 769px 로 둔 건 768px 이하에서 이 존이 세로로 풀리기 때문이다 — 그때는
 * 모바일 블록의 한 줄 규칙이 맡아야 해서, (0,4,0) 인 이 규칙이 거기까지 내려가면 안 된다. */
@media(min-width:769px) and (max-width:1024px){
  .olla-home .olla-duo .olla-list ul.wp-block-post-template{gap:0}
  /* 줄 높이를 세우는 103px 바닥과 auto 1fr 행 트랙은 155px 썸네일이 왼쪽에 설 때의 좌표다 —
   * 썸네일이 오른쪽으로 넘어간 이 줄에서는 되돌려야 91px 리듬이 나온다. */
  .olla-home .olla-duo .olla-list .wp-block-post{
    display:grid;grid-template-columns:minmax(0,1fr) 32.17%;grid-template-rows:auto;min-height:0;
    gap:0;padding:12px 0;background:none;border:0;border-bottom:1px solid var(--line-thin);
  }
  .olla-home .olla-duo .olla-list .wp-block-post:not(.has-post-thumbnail){grid-template-columns:1fr}
  .olla-home .olla-duo .olla-list .wp-block-post > :not(.wp-block-post-featured-image){
    grid-column:1;padding:0 13px 0 0;
  }
  .olla-home .olla-duo .olla-list .wp-block-post-featured-image{
    grid-column:2;grid-row:1;align-self:center;margin:0;line-height:0;
  }
  /* 데스크톱에서 못박아 둔 155x103 대신 열 폭에 맞춘다 — 코어가 img 에 인라인으로 박아 둔
   * aspect-ratio:3/2 가 여기선 오히려 높이를 대신 잡아 준다. */
  .olla-home .olla-duo .olla-list .wp-block-post-featured-image img{width:100%;height:auto}
  .olla-home .olla-duo .olla-list .wp-block-post-title,
  .olla-home .olla-duo .olla-list .wp-block-post:not(.has-post-thumbnail) .wp-block-post-title{
    grid-column:1;grid-row:1;margin:0;padding-left:0;
    font-size:16px;font-weight:400;line-height:20px;height:40px;overflow:hidden;color:var(--ink);
  }
  .olla-home .olla-duo .olla-list .wp-block-post-excerpt,
  .olla-home .olla-duo .olla-list .wp-block-post:not(.has-post-thumbnail) .wp-block-post-excerpt,
  .olla-home .olla-duo .olla-list .wp-block-post::after{display:none}
  /* ── 769~1024px 의 4열 카드 제목 ────────────────────────────────────────
   * 열은 위에서 지켰으니 여기선 카드 안쪽만 좁은 폭에 맞춘다. 원본 19px 은 286px 카드 기준이고
   * (스펙 4-3), 이 구간의 카드는 230px(1024) ~ 166px(769) 라 같은 크기를 그대로 두면
   * 제목이 열한 자에서 꺾인다. 16px 로 낮추면 196px 폭에서 열세 자씩 두 줄이 흐른다.
   * 줄높이는 22px 로 못 박는다 — em 으로 두면 세 번째 줄이 삐져나온다(카드 규칙과 같은 이유).
   * 발췌문은 12px 두 줄 그대로다. 원본 카드는 사진·제목·발췌 세 층이 다 있어야 그 비례가 나온다.
   * 3분할 존 머리 카드(.olla-tcol .olla-cards)는 건드리지 않는다 — 그쪽 열은 이 구간에서도
   * 311px 이라 19px 제목이 그대로 선다. 그래서 선택자를 .olla-cols-4 로 못 박았다. */
  .olla-home .olla-cols-4 .wp-block-post-title{font-size:16px;line-height:22px;height:44px}
  /* ── 769~1024px 의 랭킹 줄 — 더구루 .m_arl_004 실측(mobile_main-cnts.css:239~250) ──
   * 열은 위에서 지켰으니 여기선 줄 안쪽만 좁은 폭에 맞춘다. 원본 데스크톱 랭킹(.arl_076)의
   * 90x60 썸네일은 1240 지면에서 제목에 261px 을 남겨 주는 좌표다(스펙 5-2). 313px 열에서
   * 같은 썸네일을 그대로 두면 제목이 181px 로 쪼그라들어 17px 두 줄이 열 자씩에서 꺾인다.
   * 원본도 열이 좁아지면 썸네일을 아예 버리고 [숫자][제목] 두 열로 간다(스펙 5-3) —
   * 사진 없는 줄에 이미 쓰고 있는 모양 그대로라, 지면에 새 생김새가 하나도 안 늘어난다.
   * 썸네일을 접으면 제목이 273px 을 되찾아 데스크톱(261px)보다 오히려 넓어진다.
   * ::before 는 지우지 않고 폭 0 인 투명 막대로 남긴다 — 줄 높이 62px 을 세우는 게 그 역할이라
   * 통째로 없애면 줄이 얕아져 랭킹 여덟 줄의 간격이 들쭉날쭉해진다.
   * 선택자에 .olla-side 를 두 번 써 데스크톱의 사진 유무 분기 규칙((0,4,0))과 같은 무게로 맞춘다
   * (같은 무게면 뒤에 오는 이쪽이 이긴다). 768px 아래는 모바일 랭킹 규칙이 따로 맡는다. */
  .olla-home .olla-side.olla-side .wp-block-post{grid-template-columns:40px minmax(0,1fr)}
  .olla-home .olla-side.olla-side .wp-block-post-featured-image{display:none}
  .olla-home .olla-side.olla-side .wp-block-post::before{
    grid-column:2;width:0;background:none;border:0;
  }
  .olla-home .olla-side.olla-side .wp-block-post-title{grid-column:2;padding-left:0}
}
@media(max-width:768px){
  /* 2:1 존을 세로로 푸는 건 여기서부터다. 열 폭이 (736 - 30) 에서 497 / 209 로 떨어지면
   * 오른쪽 리스트는 썸네일 67px 을 빼고 글자가 109px 밖에 안 남아 제목이 다섯 자에서 꺾인다. */
  .olla-home .olla-duo{grid-template-columns:1fr;gap:24px}
  /* 하단 2단 존을 세로로 푸는 것도 여기서부터다. 열 폭이 (736 - 30) 에서 478 / 228 로 떨어지면
   * 랭킹은 썸네일을 접어도 제목이 188px 밖에 안 남고, 왼쪽 최신 기사 줄은 썸네일 155px 을 뺀
   * 글자 자리가 303px 로 줄어 17px 제목 두 줄이 열두 자에서 꺾인다.
   * 세로로 풀리면 두 열 모두 모바일 한 줄 규칙(아래)이 맡으므로 좌표가 다시 잡힌다. */
  .olla-home .olla-split{grid-template-columns:1fr;gap:32px}
  /* 3분할 존을 세로로 푸는 건 여기서부터다. 열 폭이 (736 - 60) / 3 = 225px 로 떨어지면
   * 머리 카드의 3:2 사진이 150px 밖에 안 돼 카드가 우표만 해지고, 19px 제목도 여섯 자에서 꺾인다.
   * 열이 세로로 쌓이면 공유 행은 의미가 없다 — 열 상자를 되살려야 [헤더][카드][리스트]가 부서별로
   * 뭉쳐 다닌다. display:contents 를 그대로 두면 아홉 조각이 한 줄씩 늘어서 부서 순서가 섞인다. */
  .olla-home .olla-trio{grid-auto-flow:row;grid-template-rows:none;gap:32px}
  .olla-home .olla-tcol{display:block}
  .olla-home .olla-cols-1 ul.wp-block-post-template,
  .olla-home .olla-cols-2 ul.wp-block-post-template,
  .olla-home .olla-cols-3 ul.wp-block-post-template,
  .olla-home .olla-cols-4 ul.wp-block-post-template,
  .olla-home .olla-grid{grid-template-columns:1fr}
  /* ── 모바일 섹션 헤더 — 더구루 .mts01 실측(theme_title/index.css:218~226) ──────
   * 데스크톱은 26px 컬러 제목 + 지면 폭을 가로지르는 1px 컬러 밑줄인데, 모바일은
   * 18px 검정 bold + 글자 폭만큼의 2px 검정 밑줄이고 섹션 색 구분이 아예 없다.
   * 좁은 화면에서 컬러 밑줄이 화면을 가로지르면 줄이 제목보다 커 보인다.
   * 클래스를 두 번 써 (0,3,0) 으로 올린 건 사이드바 위젯 헤더 규칙과 같은 무게로 맞추기 위해서다
   * (같은 무게면 뒤에 오는 이쪽이 이긴다). 더보기는 원본대로 우측 절대배치. */
  .olla-home .olla-secthead.olla-secthead{
    position:relative;display:block;border:0;padding:0;margin-bottom:12px;
  }
  .olla-home .olla-secthead.olla-secthead h2{
    display:inline-block;font-size:18px;font-weight:700;color:var(--ink);
    border-bottom:2px solid var(--ink);padding-bottom:1px;
  }
  .olla-home .olla-secthead.olla-secthead a{
    position:absolute;right:0;top:4px;font-size:12px;color:var(--mute);
  }
  /* ── 모바일 목록 행 — 더구루 .m_arl_010 실측(mobile_main-cnts.css:143~175) ─────
   * 더구루 모바일은 데스크톱과 정반대다 — 텍스트가 왼쪽, 썸네일이 오른쪽(32.17%)이고,
   * 카드 테두리 대신 아래 1px 구분선 하나로 줄을 나눈다. 한 줄이 100px 안쪽이라
   * 첫 화면에 대여섯 건이 들어온다. 지금까지 우리 모바일은 3:2 사진을 머리에 인 카드를
   * 그대로 세로로 쌓아서 한 화면에 두 건밖에 안 들어왔다 — 같은 기사 수에 스크롤이 세 배였다.
   * 그래서 4칸 스트립·섹션 카드·최신 리스트를 좁은 화면에선 전부 이 한 줄로 접는다.
   * 데스크톱 카드/리스트 규칙을 눌러야 하므로 선택자 무게를 (0,3,0) 이상으로 맞춰 둔다. */
  .olla-home .olla-cards ul.wp-block-post-template,
  .olla-home .olla-list ul.wp-block-post-template,
  .olla-home .olla-hlist ul.wp-block-post-template{gap:0}
  /* 데스크톱 리스트 줄이 들고 있는 103px 바닥은 155px 썸네일 좌표다 — 한 줄로 접힌 여기선 되돌린다. */
  .olla-home .olla-cards .wp-block-post,
  .olla-home .olla-list .wp-block-post,
  .olla-home .olla-hlist .wp-block-post{
    display:grid;grid-template-columns:minmax(0,1fr) 32.17%;grid-template-rows:auto auto;min-height:0;
    gap:0;padding:12px 0;background:none;border:0;border-bottom:1px solid var(--line-thin);
  }
  /* 사진 없는 글은 오른쪽 칸을 비워두지 않고 텍스트가 줄 전체를 쓴다(원본 li.on_img 유무와 같다). */
  .olla-home .olla-cards .wp-block-post:not(.has-post-thumbnail),
  .olla-home .olla-list .wp-block-post:not(.has-post-thumbnail),
  .olla-home .olla-hlist .wp-block-post:not(.has-post-thumbnail){grid-template-columns:1fr}
  /* 텍스트는 왼쪽 열(제목 1행·날짜 2행), 사진은 오른쪽 열에서 두 행을 걸친다.
   * DOM 순서는 figure 가 맨 앞이지만 grid-column 으로 못 박으면 순서와 무관하게 자리가 잡힌다. */
  .olla-home .olla-cards .wp-block-post > :not(.wp-block-post-featured-image),
  .olla-home .olla-list .wp-block-post > :not(.wp-block-post-featured-image),
  .olla-home .olla-hlist .wp-block-post > :not(.wp-block-post-featured-image){
    grid-column:1;padding:0 13px 0 0;
  }
  .olla-home .olla-cards .wp-block-post-featured-image,
  .olla-home .olla-list .wp-block-post-featured-image,
  .olla-home .olla-hlist .wp-block-post-featured-image{
    grid-column:2;grid-row:1 / span 2;align-self:center;margin:0;line-height:0;
  }
  /* 데스크톱에서 못박아 둔 155x103(리스트)·3:2(카드) 대신 열 폭에 맞춰 늘린다.
   * 코어가 img 에 인라인으로 박아 둔 aspect-ratio:3/2 가 여기선 오히려 높이를 대신 잡아 준다. */
  .olla-home .olla-cards .wp-block-post-featured-image img,
  .olla-home .olla-list .wp-block-post-featured-image img,
  .olla-home .olla-hlist .wp-block-post-featured-image img{width:100%;height:auto}
  /* 제목 16px 2줄. 자간은 전역 -0.01em 을 그대로 물려받는다 — 별도 지정 없음. */
  .olla-home .olla-cards .wp-block-post-title,
  .olla-home .olla-list .wp-block-post-title,
  .olla-home .olla-hlist .wp-block-post-title,
  .olla-home .olla-cards .wp-block-post:not(.has-post-thumbnail) .wp-block-post-title,
  .olla-home .olla-list .wp-block-post:not(.has-post-thumbnail) .wp-block-post-title,
  .olla-home .olla-hlist .wp-block-post:not(.has-post-thumbnail) .wp-block-post-title{
    grid-column:1;grid-row:1;margin:0;
    font-size:16px;font-weight:400;line-height:20px;height:40px;overflow:hidden;color:var(--ink);
  }
  /* 원본은 이 자리에 기자명을 13px 회색으로 둔다 — 우리는 같은 자리에 날짜를 넣는다. */
  .olla-home .olla-cards .wp-block-post-date,
  .olla-home .olla-list .wp-block-post-date,
  .olla-home .olla-hlist .wp-block-post-date{
    display:block;grid-column:1;grid-row:2;margin:6px 0 0;font-size:13px;color:var(--mute);
  }
  /* 한 줄에 남는 건 제목과 날짜뿐이다 — 발췌와 리스트의 컬러 바·자리표시자는 접는다. */
  .olla-home .olla-cards .wp-block-post-excerpt,
  .olla-home .olla-cards .wp-block-post:not(.has-post-thumbnail) .wp-block-post-excerpt,
  .olla-home .olla-list .wp-block-post-excerpt,
  .olla-home .olla-list .wp-block-post:not(.has-post-thumbnail) .wp-block-post-excerpt,
  .olla-home .olla-list .wp-block-post::after,
  .olla-home .olla-hlist .wp-block-post::before,
  .olla-home .olla-hlist .wp-block-post::after{display:none}
  /* 데스크톱에서 사진 없는 줄의 텍스트를 25px 들여쓴 건 컬러 바를 피하려는 것이다 —
   * 바를 접는 좁은 화면에선 되돌려야 사진 있는 줄과 왼쪽 끝이 맞는다. */
  .olla-home .olla-list .wp-block-post:not(.has-post-thumbnail) .wp-block-post-title,
  .olla-home .olla-hlist .wp-block-post:not(.has-post-thumbnail) .wp-block-post-title{padding-left:0}
  /* ── 모바일 부서 열 머리 기사 — 더구루 .m_hdl_003 실측(mobile_main-cnts.css:118~137) ────
   * 원본 모바일은 섹션마다 두 층으로 간다 — [대형 헤드라인 1건][리스트 4건](스펙 6-4 #3~#4).
   * 머리 기사는 2.15:1 사진 아래 20px 제목·15px 부제·13px 날짜를 쌓아 아래 리스트 줄과
   * 확실히 다른 크기로 앉는다. 우리 모바일은 여기까지 그 머리 카드까지 리스트와 같은 한 줄로
   * 접어서, 부서마다 똑같이 생긴 줄 넷이 평평하게 늘어섰다(실측 390px: 사진 줄 102px·텍스트 줄 91px
   * 로 높이만 다르고 생김새는 동일). 어느 게 그 부서의 머리 기사인지 지면이 말해주지 않는다.
   * 게다가 데스크톱에서 카드와 리스트를 띄우던 30px 이 그대로 남아, 한 목록이 첫 줄 다음에서
   * 통째로 끊긴 것처럼 보였다(실측: 첫 줄 밑에만 구멍 30px, 나머지 줄 사이는 0).
   * 좌표는 모바일 히어로가 이미 쓰고 있는 m_hdl_003 그대로다 — 지면에 새 생김새가 늘지 않는다.
   * 사진은 히어로처럼 화면 끝까지 빼지 않고 열 폭 안에 둔다. 부서 헤더 아래 안쪽 블록이라
   * 풀블리드로 빼면 헤더·리스트와 왼쪽 끝이 어긋난다.
   * 제목은 원본이 400 인데 700 으로 둔다 — 원본은 기사마다 사진이 있어 사진만으로 층이 갈리지만,
   * 우리 부서 머리 기사는 사진이 없는 쪽이 더 많아(실측: 세 부서 중 둘) 400 이면 16px 리스트 줄과
   * 굵기·색이 같은 긴 줄로만 읽힌다. 우리 모바일 히어로도 같은 자리에서 700 이다.
   * 4열 카드 섹션(.olla-cards 만 붙는 인사이트)은 그대로 한 줄이다 — 원본도 그 자리(m_arl_008)엔
   * 머리 기사를 따로 두지 않는다. 그래서 선택자를 .olla-tcol 로 못 박았고, 덤으로 (0,4,0) 이 되어
   * 위 한 줄 규칙((0,3,0))을 누른다. */
  .olla-home .olla-tcol .olla-cards .wp-block-post{display:block;padding:0;border:0}
  .olla-home .olla-tcol .olla-cards .wp-block-post > :not(.wp-block-post-featured-image){padding:0}
  /* 비율은 figure 가 아니라 그 안의 a 에 건다 — 코어가 img 에 aspect-ratio:3/2 를 인라인으로 박아
   * CSS 로는 못 이기지만, 부모 a 를 높이가 정해진 블록으로 만들고 img 에 height:100% 를 주면
   * 폭·높이가 둘 다 확정돼 aspect-ratio 는 무시된다(모바일 히어로와 같은 수법이다). */
  .olla-home .olla-tcol .olla-cards .wp-block-post-featured-image{
    display:block;margin:0;line-height:0;background:var(--ink-deep);
  }
  .olla-home .olla-tcol .olla-cards .wp-block-post-featured-image a{display:block;aspect-ratio:2.15/1}
  .olla-home .olla-tcol .olla-cards .wp-block-post-featured-image img{width:100%;height:100%;object-fit:cover}
  .olla-home .olla-tcol .olla-cards .wp-block-post-title,
  .olla-home .olla-tcol .olla-cards .wp-block-post:not(.has-post-thumbnail) .wp-block-post-title{
    margin:14px 0 9px;font-size:20px;font-weight:700;line-height:26px;
    height:auto;max-height:78px;overflow:hidden;
  }
  /* 데스크톱 카드에서 사진 자리를 대신 채우라고 늘려 둔 발췌문(min-height 76px·flex 1)이
   * 여기선 원본 부제(15px #999 세 줄) 자리를 맡는다 — 늘어나는 규칙을 함께 눌러야 세 줄에서 끊긴다. */
  .olla-home .olla-tcol .olla-cards .wp-block-post-excerpt,
  .olla-home .olla-tcol .olla-cards .wp-block-post:not(.has-post-thumbnail) .wp-block-post-excerpt{
    display:block;margin:0 0 10px;
    font-size:15px;line-height:18px;height:auto;max-height:54px;min-height:0;flex:none;overflow:hidden;
    color:var(--mute);letter-spacing:-.01em;
  }
  .olla-home .olla-tcol .olla-cards .wp-block-post-date{display:block;margin:0;font-size:13px;color:var(--mute)}
  /* 머리 기사와 리스트 사이는 원본 모바일이 블록 사이에 끼우는 skin_margin 5px 그대로다(스펙 1-4).
   * 데스크톱의 30px 은 카드 한 장과 리스트를 띄우는 값이라 한 열로 쌓인 좁은 화면에선 구멍이 된다. */
  .olla-home .olla-tcol .olla-hlist{margin-top:5px}
  /* 좁은 화면에선 상단 고정을 푼다 — 카테고리가 두 줄로 접히면 50px 바에 안 들어가고,
   * 390px 화면에서 고정 바가 50px 을 상시 먹으면 첫 화면 기사 수가 한 건 줄어든다.
   * 흐름으로 되돌리는 대신 풀블리드는 유지한다(히어로와 같은 음수 마진 수법).
   * width:auto 가 핵심이다. 데스크톱에서 준 width:100% 를 그대로 두면 100% 가 홈의 콘텐츠 폭
   * (화면폭 빼기 좌우 padding)으로 굳어, 음수 마진으로 왼쪽만 밀려나고 오른쪽은 32px 모자란다
   * (실측 390px: 폭이 390 이 아니라 358 이었다). */
  /* 마스트헤드는 이제 홈 본문 밖(header 템플릿 파트)이라 폭이 이미 화면 전체다 —
   * 홈 좌우 padding 을 상쇄하던 음수 마진 수법이 필요 없다. */
  .olla-hero.olla-hero{
    position:static;height:auto;width:auto;flex-wrap:wrap;overflow:visible;
    margin:0;padding:0 16px 10px;
  }
  .olla-pills{margin-left:0;flex-wrap:wrap;width:100%}
  .olla-hero a.olla-pill{line-height:2.2;padding:0 10px 0 0;font-size:14px}
  /* 항목이 줄바꿈되면 줄 첫머리에 구분자만 덩그러니 남는다 — 좁은 화면에선 접는다. */
  .olla-hero a.olla-pill + a.olla-pill::before{display:none}
  /* ── 모바일 대형 헤드라인 — 더구루 .m_hdl_003 실측(mobile_main-cnts.css:118~137) ────
   * 원본 모바일은 히어로를 두 층으로 나눈다 — 위는 어두운(--ink-deep) 판에 얹힌 2.15:1 사진(padding-top 46.471%),
   * 아래는 흰 바탕에 제목 20px 3줄 + 부제 15px #999 3줄 + 날짜 13px. 글자가 사진 위에 얹히지 않는다.
   * 지금까지 우리 모바일 히어로는 데스크톱과 같은 5:3 사진 위에 24px 흰 제목을 얹고, 밝은 사진에서
   * 글자가 묻히는 걸 그라디언트를 사진 전체에 까는 식으로 계속 덧대 왔다(실측: 커버리지 65% → 100%).
   * 사진을 어둡게 덮을수록 사진은 안 보이고 글자 대비는 여전히 아슬아슬한, 둘 다 지는 싸움이다.
   * 층을 나누면 사진은 사진대로 밝게 보이고 제목은 검정 글씨로 확실히 읽힌다.
   * 덤으로 데스크톱에서 감춰 둔 발췌문이 부제 자리를 얻는다.
   *
   * 검정 풀블리드 판은 데스크톱에서 사진 옆 여백을 채우려던 것이다 — 글자가 아래로 내려온 뒤에는
   * 그 판 위에 검정 글씨를 얹는 꼴이 된다. 어두운 판은 사진 뒤(figure)에만 남긴다.
   * padding 을 0 으로 두는 건 사진을 화면 끝까지 내보내려는 것이다(원본도 사진만 전체 폭이다).
   * 음수 마진 쪽은 건드리지 않는다 — 100% 가 홈 콘텐츠 폭이라 padding 이 0 이어도 좌우 -16px 로 맞는다. */
  .olla-home .olla-hero-post.olla-hero-post{background:none;padding:0}
  /* 비율은 figure 가 아니라 그 안의 a 에 건다. 코어가 img 에 aspect-ratio:5/3 을 인라인으로 박아
   * CSS 로는 못 이기지만, 부모 a 를 높이가 정해진 블록으로 만들고 img 에 height:100% 를 주면
   * 폭·높이가 둘 다 확정돼 aspect-ratio 는 무시된다(리스트 155x103 과 같은 수법이다). */
  .olla-home .olla-hero-post .wp-block-post-featured-image{max-width:none;background:var(--ink-deep)}
  .olla-home .olla-hero-post .wp-block-post-featured-image a{display:block;aspect-ratio:2.15/1}
  .olla-home .olla-hero-post .wp-block-post-featured-image img{height:100%;opacity:1}
  /* 사진 아랫단 그림자는 글자가 사진 위에 있을 때만 필요하다 — 층을 나눴으니 걷어낸다. */
  .olla-home .olla-hero-post .wp-block-post::after,.olla-herocard::after{display:none}
  /* 글자는 사진과 달리 지면 정렬선(16px) 안쪽에 선다 — 원본도 사진은 화면 끝까지, 글자는 17px 안쪽이다. */
  .olla-home .olla-hero-post .wp-block-post > :not(.wp-block-post-featured-image){padding:0 16px}
  .olla-home .olla-hero-post .wp-block-post-title{
    position:static;margin:14px 0 9px;
    font-size:20px;line-height:26px;height:auto;max-height:78px;overflow:hidden;
    color:var(--ink);text-shadow:none;
  }
  .olla-home .olla-hero-post .wp-block-post-title a{color:var(--ink)}
  /* 데스크톱에서 감춰 둔 발췌문이 여기선 원본 부제(15px #999, 세 줄) 자리를 맡는다.
   * 사진 없는 글을 따로 숨기는 (0,4,0) 규칙까지 같이 눌러야 실제로 켜진다. */
  .olla-home .olla-hero-post .wp-block-post-excerpt,
  .olla-home .olla-hero-post .wp-block-post:not(.has-post-thumbnail) .wp-block-post-excerpt{
    display:block;position:static;margin:0 0 10px;
    font-size:15px;line-height:18px;height:auto;max-height:54px;min-height:0;flex:none;overflow:hidden;
    color:var(--mute);letter-spacing:-.01em;
  }
  .olla-home .olla-hero-post .wp-block-post-date{
    position:static;margin:0 0 17px;font-size:13px;line-height:1.4;color:var(--mute);text-shadow:none;
  }
  /* 사진 없는 글이 걸리면 검정 판을 세울 이유가 없다 — 제목·부제만 남는 텍스트 히어로가 된다. */
  .olla-home .olla-hero-post .wp-block-post:not(.has-post-thumbnail){min-height:0}
  /* 390px 화면에서 사진 높이가 219px(16:9)뿐이라 26px 제목은 사진의 8분의 1을 덮는다. */
  .olla-home .olla-mid .wp-block-post-title{font-size:20px;line-height:26px;height:26px;bottom:34px;left:15px;right:15px}
  .olla-home .olla-mid .wp-block-post-excerpt{bottom:10px;left:15px;right:15px;font-size:12px;line-height:18px;height:18px}
  /* ── 모바일 사이드 랭킹 — 더구루 .m_arl_004 실측(mobile_main-cnts.css:239~250) ────
   * 데스크톱 랭킹(.arl_076)은 [29px 숫자][90x60 썸네일][17px 2줄 제목]으로 한 줄 62px 인데,
   * 좁은 화면에서 원본은 아예 다른 블록을 쓴다 — 썸네일을 버리고 텍스트 한 줄만 남긴다.
   * 90px 썸네일이 390px 화면의 4분의 1을 먹고, 제목까지 2줄이면 열 건이 화면 다섯 장이 된다.
   * 숫자는 20px 가는 회색(--mute), 1~3위만 accent-mute 로 밝혀 대비를 주고 제목은 16px normal 한 줄 말줄임이다.
   * 데스크톱은 1~3위 제목까지 굵히지만 모바일 원본은 숫자 색 대비 하나로 끝낸다 — 그 굵기도 눌러 없앤다.
   * 좌표는 숫자 열 44px 하나뿐이고, 줄 사이와 블록 아래에 1px #ddd 를 둔다.
   * 선택자에 .olla-side 를 두 번 써 데스크톱 규칙(최대 (0,4,1))보다 무겁게 만든다. */
  .olla-home .olla-side.olla-side ul.wp-block-post-template{border-bottom:1px solid var(--line-thin)}
  .olla-home .olla-side.olla-side .wp-block-post{
    grid-template-columns:44px minmax(0,1fr);
    padding:15px 0 13px;border-top:1px solid var(--line-thin);
  }
  /* 첫 줄만 위 실선이 없다. 데스크톱은 padding-top 도 0 으로 붙였는데, 모바일 원본은 선만 지우고
   * 여백(15px)은 그대로 둔다 — 위젯 헤더 밑줄과 첫 제목이 붙으면 답답하다. */
  .olla-home .olla-side.olla-side ul.wp-block-post-template > li:first-child{border-top:0;padding-top:15px}
  /* 썸네일과 그 자리표시자를 통째로 접는다 — 원본 모바일 랭킹에는 사진 칸 자체가 없다. */
  .olla-home .olla-side.olla-side .wp-block-post-featured-image,
  .olla-home .olla-side.olla-side .wp-block-post::before{display:none}
  /* 숫자는 원본이 Rubik 300 20px 이고 italic 이 아니다 — 데스크톱에서 준 italic 800 을 되돌린다. */
  .olla-home .olla-side.olla-side .wp-block-post::after{
    font-size:20px;font-weight:300;font-style:normal;color:var(--mute);padding-right:0;
  }
  .olla-home .olla-side.olla-side ul.wp-block-post-template > li:nth-child(-n+3)::after{color:var(--accent-mute)}
  /* 제목은 3열에서 2열로 옮긴다(열이 둘뿐인데 3열을 그대로 두면 암시적 세 번째 칸이 생겨 줄이 어긋난다).
   * 16px normal 한 줄, 넘치면 말줄임 — 두 줄로 흐르면 원본의 촘촘한 열 건 리듬이 깨진다. */
  .olla-home .olla-side.olla-side ul.wp-block-post-template > li .wp-block-post-title{
    grid-column:2;padding-left:0;font-size:16px;font-weight:400;line-height:1.2;
    height:auto;max-height:none;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;
  }
  .olla-section{margin-top:40px}
}
/* ── 641~768px 의 목록 — 더구루 모바일 #container.col02 실측(스펙 6-2·6-3) ─────────
 * 위 블록이 768px 아래에서 지면을 한 열로 접는데, 그 한 열이 이 구간에선 너무 넓다.
 * 목록 줄은 [텍스트 + 오른쪽 썸네일 32.17%] 인데 줄 폭이 736px 이 되면 그 32.17% 가
 * 237x158 짜리 사진이 되어(실측 768px) 줄 하나가 183px 로 부푼다. 같은 목록의 사진 없는
 * 줄은 91px 이라 줄 높이가 사진 유무로 정확히 두 배 차이 나고, 왼쪽에는 16px 제목 한 줄만
 * 놓인 채 95px 이 통째로 빈다. 지면 전체로는 문서가 6320px(768) 까지 늘어 — 390px 폰(4644)
 * 보다 오히려 1700px 더 길다. 화면이 넓어졌는데 스크롤이 길어지는 구간인 셈이다.
 * 원본 모바일은 이 폭을 한 열로 쓰지 않는다 — 641~960px 에서 #container.col02 가 지면을
 * 두 열로 가르고, 그래서 줄 폭이 480px 을 넘지 않아 썸네일도 154px 에서 멈춘다.
 * 같은 원리를 우리 지면 모양에 맞춰 옮긴다. 우리 홈은 블록이 세로로 쌓인 한 덩어리라
 * 가를 대상이 블록이 아니라 목록 줄이다 — 줄을 두 열로 세우면 줄 폭이 356px 로 떨어져
 * 썸네일이 114px, 줄 높이가 100px 로 앉는다(390px 폰의 115x77·101px 과 같은 리듬이다).
 * 열 사이 24px 은 카드 그리드 갭 그대로다(스펙 1-2).
 * 사이드 랭킹(.olla-side)은 두 열로 가르지 않는다 — 순위는 세로로 이어져야 읽히고,
 * 원본 모바일 랭킹(m_arl_004)도 열 건을 한 열로 쌓는다(스펙 5-3).
 * 부서 머리 기사(.olla-tcol .olla-cards)도 제외한다 — 글이 한 건뿐이라 두 열로 두면
 * 2.15:1 머리 사진이 왼쪽 절반에만 앉고 오른쪽이 통째로 빈다. (0,4,1) 로 되돌린다.
 *
 * 그 대신 부서 열은 목록 줄이 아니라 부서 자체를 두 열로 가른다 — [머리 기사 | 제목 리스트].
 * 목록만 갈라 놓으면 머리 기사가 여전히 줄 폭을 통째로 쓰는 탓에 2.15:1 사진이 736x342 전면
 * 판으로 남아(실측 768px), 첫 부서 열 하나가 618px 을 먹고 3분할 존이 1214px 이 된다 —
 * 열이 세 줄로 서는 820px(존 525px·문서 3121px)보다 좁은 화면이 오히려 1000px 더 길다.
 * 원본 모바일이 이 폭에서 지면을 con_primary / con_secondary 두 열로 가르는 게(스펙 6-2)
 * 바로 이 상황을 막는 장치다. 우리 지면에서 가를 수 있는 가장 큰 덩어리가 부서 열이라
 * 같은 수법을 거기에 옮긴다 — 머리 사진이 356px 로 떨어지고 리스트가 그 옆에 서면서
 * 첫 부서 열이 618 → 350px 대로 앉는다.
 * 부서 이름 헤더는 두 열 위를 가로지른다(원본도 섹션 헤더는 열 위에 한 줄로 얹힌다).
 * 리스트는 오른쪽 절반 안에서 다시 한 열로 되돌린다 — 절반 폭이 356px 이라 위 두 열 규칙이
 * 만들던 줄 폭과 같다. 카드와 리스트 사이 5px 은 위아래로 쌓일 때 값이라 옆으로 서면 0 이다. */
@media(min-width:641px) and (max-width:768px){
  .olla-home .olla-cards ul.wp-block-post-template,
  .olla-home .olla-list ul.wp-block-post-template{grid-template-columns:repeat(2,1fr);gap:0 24px}
  .olla-home .olla-tcol .olla-cards ul.wp-block-post-template{grid-template-columns:1fr}
  .olla-home .olla-tcol{display:grid;grid-template-columns:repeat(2,1fr);gap:0 24px;align-items:start}
  .olla-home .olla-tcol .olla-secthead{grid-column:1 / -1}
  .olla-home .olla-tcol .olla-hlist{margin-top:0}
}

/* ── 기사 꼬리의 좁은 화면 ────────────────────────────────────────────────
 * 위쪽 @media 들 사이가 아니라 맨 끝에 둔다 — 사이에 끼우면 구간별로 CSS 를 잘라 검사하는
 * 테스트(css.slice(indexOf("@media(max-width:768px)")))가 엉뚱한 구간을 본다. */
@media(max-width:768px){
  .olla-postnav{grid-template-columns:1fr;gap:20px;margin-top:40px}
  .olla-postnav .post-navigation-link-next{text-align:left}
}
`.trim();

// ── 디자인 토큰(실제 값) ──────────────────────────────────────────────────
// WordPress.com 의 추가 CSS 처리기(SafeCSS)는 CSS 커스텀 변수 *정의*(`--ink:#111827`)를
// 제거하면서 `var(--ink)` *참조*는 남겨, 색이 전부 깨진다. 그래서 전역 CSS 로 넣기 전
// flattenCss() 로 변수를 실제 값으로 풀어 넣는다.
// 값은 리브랜딩 팔레트(:root 위 주석 참고 — theguru 이탈, 컬러 절제 + 톤 변주)를 그대로 옮긴 것이다.
// :root 와 이 객체는 반드시 같은 값을 들고 있어야 한다 — flattenCss() 는 :root 텍스트를 파싱하지
// 않고 이 표로 var() 를 치환하므로, 둘이 어긋나면 미리보기(:root 를 읽는 브라우저)와 실배포
// (flattenCss 결과)가 서로 다른 색으로 보인다.
const TOKENS = {
  "--ink": "#1a2233", "--ink-deep": "#0b1420", "--charcoal": "#2b313d",
  "--body": "#6b7280", "--mute": "#8b93a3", "--canvas": "#ffffff",
  "--soft": "#f4f6f9", "--dark": "#14213d", "--navy": "#14213d",
  "--accent": "#1d4e89", "--accent-deep": "#0f2f57", "--accent-mute": "#6b85a8",
  "--hairline": "#e2e5ea", "--hairline-strong": "#a7adb8", "--line-list": "#e6e8ec",
  // 모바일 목록 구분선(line-thin) — 카드 테두리(hairline)보다 한 톤 진하다.
  "--line-thin": "#dcdfe4",
  // 서체 스택도 토큰이다 — 마스트헤드·본문·카드가 한 벌을 써야 페이지마다 인상이 안 갈린다.
  "--sans": '-apple-system,system-ui,"Apple SD Gothic Neo","Pretendard","Noto Sans KR",Segoe UI,Roboto,sans-serif',
};

// OLLAMA_CSS 에서 var() 참조를 실제 값으로 치환하고 변수 정의 라인을 제거한다.
// (WordPress.com 추가 CSS 에 그대로 넣을 수 있는 "변수 없는" CSS 를 만든다.)
export function flattenCss(css = OLLAMA_CSS) {
  let out = css;
  // 긴 이름 먼저 치환 → --hairline-strong 이 --hairline 보다 먼저.
  for (const name of Object.keys(TOKENS).sort((a, b) => b.length - a.length)) {
    out = out.replaceAll(`var(${name})`, TOKENS[name]);
  }
  // 남은 변수 정의 라인(--x: ...;) 제거 — 어차피 SafeCSS 가 지우므로 미리 깔끔히.
  out = out.replace(/\s*--[\w-]+\s*:\s*[^;}]+;?/g, "");
  // 토큰만 들어 있던 :root 는 위에서 알맹이가 빠져 빈 규칙으로 남는다 — 같이 지운다.
  out = out.replace(/:root\{\s*\}\n?/g, "");
  return out.trim();
}

// ── WordPress 블록 빌더 ───────────────────────────────────────────────────

// 글 카드 그리드(Query Loop). big=true → 대형 헤드라인(사진 위 제목), mid=true → 2:1 존의 중형 헤드라인.
function grid({ perPage = 6, columns = 3, categoryId = null, categoryIds = null, offset = 0, big = false, mid = false, excerptWords = 0, className = "", inherit = false, withPagination = false } = {}) {
  // 카테고리는 하나(categoryId) 또는 여럿(categoryIds) 으로 건다.
  // 여럿을 거는 이유: 헤드라인에 제휴 글이 못 올라오게 뉴스 부서만 묶어야 한다.
  // inherit:true 는 아카이브 전용이다 — 어느 카테고리를 볼지는 주소가 이미 정했으니
  // 여기서 다시 묶으면 안 되고, 페이지 넘김도 그 질의를 그대로 물려받아야 동작한다.
  const ids = categoryIds?.length ? categoryIds : categoryId ? [categoryId] : null;
  const query = inherit
    ? { perPage, pages: 0, offset: 0, postType: "post", order: "desc", orderBy: "date", inherit: true }
    : {
        perPage, pages: 0, offset, postType: "post",
        order: "desc", orderBy: "date", inherit: false,
        ...(ids ? { taxQuery: { category: ids } } : {}),
      };
  // displayLayout 을 넘기지 않는다. 코어는 displayLayout.type==="flex" 일 때만 <ul> 에
  // `is-flex-container columns-N` 을 붙이는데, 거기 딸린 코어 규칙
  // `…columns-3>li{width:calc(33.33333% - .83333em)}` 가 우리 그리드 셀 안에서 카드를
  // 다시 33% 로 눌러 붕괴시킨다. 열 배치는 전적으로 우리 CSS(.olla-cols-N)가 맡는다.
  const classes = [`olla-cols-${columns}`, className].filter(Boolean).join(" ");
  const attrs = { query, className: classes };
  const inner = [
    // 썸네일이 없으면 코어가 빈 문자열을 반환한다(빈 박스가 아님) → 마크업 분기가 필요 없다.
    // 코어는 aspectRatio 를 img 에 인라인 style 로 박는다 → CSS 로는 못 이긴다. 여기서 3:2 로 맞춘다
    // (더구루 메인 썸네일은 .bf32 = 66.7% 하나뿐, 16:9 헬퍼는 정의만 있고 0회 사용).
    // 히어로만 5:3 — 원본이 히어로에만 1000x600 을 따로 서빙한다(스펙 4-1).
    // 중형 헤드라인은 817x470(≈16:9.2) 이라 코어가 주는 16/9 로 근사한다.
    `<!-- wp:post-featured-image {"isLink":true,"aspectRatio":"${big ? "5/3" : mid ? "16/9" : "3/2"}"} /-->`,
    // 카테고리 라벨은 넣지 않는다 — 더구루 데스크톱 메인엔 뱃지 마크업 자체가 없고(스펙 3-3),
    // 우리 지면에선 바로 위 섹션 헤더가 이미 같은 이름을 말하고 있다.
    `<!-- wp:post-title {"isLink":true,"level":${big || mid ? 2 : 3}} /-->`,
    // 발췌문은 모든 카드에 넉넉히 넣는다. 사진 카드는 CSS 가 2줄에서 자르므로 길어도 손해가 없고,
    // 사진 없는 카드는 이 글이 사진 자리를 대신 채워야 해서 짧으면 아래가 빈 판으로 남는다
    // (20단어면 3줄도 못 채웠다). 자르는 건 전적으로 CSS 높이가 맡는다.
    // 중형 헤드라인 부제는 어차피 한 줄에서 잘리므로 짧게 뽑는다.
    // excerptWords 로 자리에 맞춰 더 길게 뽑을 수도 있다 — 3분할 존 머리 카드처럼 사진이 없으면
    // 발췌문이 카드 한 장을 통째로 채워야 하는 자리가 있다.
    `<!-- wp:post-excerpt {"excerptLength":${excerptWords || (big ? 40 : mid ? 20 : 55)}} /-->`,
    // 날짜 형식을 못 박는다. 비워 두면 워드프레스가 사이트 기본 형식(F j, Y)을 써서
    // 한국어 지면에 "July 22, 2026" 이 그대로 박힌다 — 실측: 라이브 홈에 영문 날짜가 33곳이었다.
    // 데스크톱은 히어로에서만 보이지만, 좁은 화면에선 모든 목록 줄이 이 자리를 쓰므로 지면 전체가 영문이 된다.
    // 원본도 날짜를 노출하는 자리(모바일 대형 헤드라인)에선 "2026-07-21 11:29" 숫자 형식이다(스펙 6-7).
    // 히어로만 시간까지 쓴다 — 목록 줄의 이 자리는 원본이 기자명을 놓는 자리라 대응하는 형식이 없고,
    // 좁은 폭에서 시간은 자리만 먹는다.
    `<!-- wp:post-date {"format":"${big ? "Y-m-d H:i" : "Y-m-d"}"} /-->`,
  ];
  return [
    `<!-- wp:query ${JSON.stringify(attrs)} -->`,
    `<div class="wp-block-query ${classes}">`,
    "<!-- wp:post-template -->",
    ...inner,
    "<!-- /wp:post-template -->",
    // 페이지 넘김은 아카이브에만 붙인다 — 홈의 블록들은 정해진 건수만 보여주고 끝나는 자리다.
    ...(withPagination
      ? [
          '<!-- wp:query-pagination {"paginationArrow":"none"} -->',
          "<!-- wp:query-pagination-previous /-->",
          "<!-- wp:query-pagination-numbers /-->",
          "<!-- wp:query-pagination-next /-->",
          "<!-- /wp:query-pagination -->",
        ]
      : []),
    "</div>",
    "<!-- /wp:query -->",
  ].join("\n");
}

// 섹션 강조색 로테이션 — 더구루는 섹션마다 밑줄·제목 색을 바꿔 지면에 리듬을 준다.
// 첫 섹션은 기본색(accent 네이비)이라 클래스가 없다.
const SECTION_TONES = ["", "olla-tone-red", "olla-tone-sub", "olla-tone-green"];

// 2:1 존 — 좌 중형 헤드라인 1건 + 우 썸네일 리스트 4건 (더구루 .column.m15.comlay, 스펙 1-3 #11).
// 톤 클래스를 래퍼에도 달아 리스트 썸네일 좌측 5px 바가 섹션 색을 따라가게 한다.
function duoZone(categoryId, tone = "") {
  const cls = ["olla-duo", tone].filter(Boolean).join(" ");
  return [
    `<!-- wp:group {"className":"${cls}"} -->`,
    `<div class="wp-block-group ${cls}">`,
    grid({ perPage: 1, columns: 1, categoryId, mid: true, className: "olla-mid" }),
    // 리스트 4건 = 4×103 + 3×19 = 469px 로, 왼쪽 817px 사진(16:9 → 460px)과 밑단이 거의 맞는다.
    grid({ perPage: DUO_LIST_POSTS, columns: 1, offset: 1, categoryId, className: "olla-list" }),
    "</div>",
    "<!-- /wp:group -->",
  ].join("\n");
}

// 3분할 존 — 더구루 .column.m15.col03 (스펙 1-3 #5).
// 열 하나 = [부서 위젯 헤더][카드 1건][제목만 리스트 N건]. 원본 ②③열의 hdl_002_01 + hdl_003_01 조합이다.
// 부서 이름과 더보기 링크를 열 헤더가 그대로 들고 있으므로, 카드 행 세 줄을 접어도 길이 사라지지 않는다.
// 첫 열만 한 칸씩 밀어 싣는다 — 히어로가 그 부서의 톱기사를 먼저 가져가기 때문이다(homeBlocks 참고).
// 밀지 않으면 화면 맨 위 40px 헤드라인과 그 바로 아래 첫 열 머리 카드가 같은 기사가 된다.
function trioZone(desks, listCount) {
  const cols = desks.map((c, i) => {
    const skip = i === 0 ? 1 : 0; // 히어로가 이미 쓴 톱기사
    return [
      '<!-- wp:group {"className":"olla-tcol"} -->',
      '<div class="wp-block-group olla-tcol">',
      "<!-- wp:html -->",
      `<div class="olla-secthead"><h2>${esc(c.name)}</h2><a href="${esc(c.link)}">더보기 +</a></div>`,
      "<!-- /wp:html -->",
      grid({ perPage: 1, columns: 1, offset: skip, categoryId: c.id, className: "olla-cards", excerptWords: TRIO_LEAD_WORDS }),
      grid({ perPage: listCount, columns: 1, offset: skip + 1, categoryId: c.id, className: "olla-hlist" }),
      "</div>",
      "<!-- /wp:group -->",
    ].join("\n");
  });
  return [
    '<!-- wp:group {"className":"olla-trio"} -->',
    '<div class="wp-block-group olla-trio">',
    ...cols,
    "</div>",
    "<!-- /wp:group -->",
  ].join("\n");
}

// 섹션: 제목(+더보기) 헤더 + 그리드.
function section(headingText, gridHtml, moreLink, tone = "") {
  const cls = ["olla-secthead", tone].filter(Boolean).join(" ");
  const head = [
    '<!-- wp:html -->',
    `<div class="${cls}"><h2>${headingText}</h2>${moreLink ? `<a href="${moreLink}">더보기 +</a>` : ""}</div>`,
    '<!-- /wp:html -->',
  ].join("\n");
  return [
    '<!-- wp:group {"className":"olla-section"} -->',
    '<div class="wp-block-group olla-section">',
    head,
    gridHtml,
    "</div>",
    "<!-- /wp:group -->",
  ].join("\n");
}

// ── 카테고리 선별 ─────────────────────────────────────────────────────────
// 카테고리 이름을 하드코딩하지 않는다. /categories 응답만 신뢰한다.
// (예전엔 ["에세이","리뷰","쇼핑추천"] 을 박아뒀는데, 에세이·쇼핑추천은 글이 0개인 유령 텀이라
//  홈에 빈 섹션이 두 개 렌더되고 정작 글이 많은 노트·쇼핑·뉴스는 섹션이 아예 없었다.)
const CAT_DENY = new Set(["uncategorized", "Uncategorized", "미분류"]);
const MIN_SECTION_POSTS = 2; // 카드 한 장짜리 섹션은 오히려 초라하다
const MAX_SECTIONS = 7; // 부서 수(6) + 인사이트. 이 수를 부서보다 적게 두면 뒷 부서가 홈에서 통째로 사라진다.
const MAX_PILLS = 8;
// 2:1 존은 중형 헤드라인 1건 + 리스트 4건을 쓴다 — 글이 그만큼 있는 섹션만 이 배치로 간다.
// 4열 카드 행은 4편이 딱 차야 격자가 안 비는데, 5편 이상인 섹션은 카드로 두면 나머지가 버려진다.
// 그래서 "글이 넉넉한 섹션일수록 큰 배치"라는 규칙 하나로 지면 리듬과 노출량을 같이 해결한다.
const DUO_LIST_POSTS = 4;
const DUO_MIN_POSTS = 1 + DUO_LIST_POSTS;
// 3분할 존은 뉴스 부서를 열 하나씩 맡긴다 — 부서마다 [카드 1 + 리스트 최대 3]. 원본도 열당 리스트 3건이다.
const TRIO_LIST_POSTS = 3;
const TRIO_MIN_DESKS = 2;
// 3분할 존은 이름 그대로 열이 셋까지다(.olla-trio 는 grid-auto-flow:column — 부서를 넘겨준 만큼
// 열이 늘어난다). 뉴스 부서가 다섯이 된 뒤로 그냥 두면 한 행에 다섯 열이 끼어 카드가 짜부라진다.
const TRIO_MAX_DESKS = 3;
// 3분할 존 머리 카드는 세 열이 같은 행을 쓰므로, 사진 없는 열의 카드가 사진 열 높이(394px)까지 늘어난다.
// 그 안을 발췌문이 채워야 하는데 기본 55단어로는 6줄(114px)밖에 안 돼 나머지가 흰 구멍으로 남는다.
// 100어절이면 10줄(190px)까지 찬다. 그 위로는 올려도 소용없다 — 실측: 160·260 어절로 올려도 글자 수가
// 466자에서 473자로만 늘었다. 워드프레스가 발췌문을 뽑을 때 본문 블록 일부만 쓰기 때문에 원천이
// 470자쯤에서 끝난다. 그래서 299px 자리 중 109px 은 흰 여백으로 남기고 간다 — 없는 글자를 만들어 낼 수는
// 없고, 열이 어긋나는 것보다는 카드 안쪽 여백이 낫다.
const TRIO_LEAD_WORDS = 100;

// 편집국 부서 순서 — 글 수가 아니라 편집 우선순위로 줄을 세운다.
// 제휴 글(쇼핑)이 압도적으로 많아서 count 순으로 두면 홈 전체를 상품 리뷰가 점령하고,
// 그러면 구글도 사람도 이 사이트를 산업 매체로 보지 않는다. 쇼핑은 살리되 맨 끝에 둔다.
export const DESK_ORDER = ["조선·해양", "산업·글로벌", "테크·AI", "부동산", "금융", "인사이트", "쇼핑"];
// 헤드라인·상단 스트립에 올릴 수 있는 부서 — 제휴 글은 여기 못 온다.
const HEADLINE_DESKS = ["조선·해양", "산업·글로벌", "테크·AI", "부동산", "금융"];

const deskRank = (c) => {
  const i = DESK_ORDER.indexOf(c.name);
  return i === -1 ? DESK_ORDER.length : i; // 목록에 없는 카테고리는 뒤로
};

const esc = (s) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// 글이 실제로 있는 카테고리만, 많은 순. 동점은 id 오름차순으로 고정해
// 실행할 때마다 홈 본문이 흔들리지 않게 한다(리비전이 더러워진다).
export function liveCategories(cats = []) {
  return (Array.isArray(cats) ? cats : [])
    .filter((c) => c && c.id && c.link && Number(c.count) > 0)
    .filter((c) => !CAT_DENY.has(c.slug) && !CAT_DENY.has(c.name))
    // 부서 순서가 먼저, 목록에 없는 카테고리끼리는 글 많은 순. 동점은 id 로 고정해 홈이 흔들리지 않게.
    .sort((a, b) => deskRank(a) - deskRank(b) || b.count - a.count || a.id - b.id);
}

// 헤드라인에 올릴 뉴스 부서의 실제 카테고리 ID. 없으면 null → 전체 최신글로 폴백한다.
export function headlineCategoryIds(cats = []) {
  const ids = liveCategories(cats).filter((c) => HEADLINE_DESKS.includes(c.name)).map((c) => c.id);
  return ids.length ? ids : null;
}

// 3분할 존을 맡을 뉴스 부서. 카드 1 + 리스트 1건은 돼야 열이 열답다.
export function trioDesks(cats = []) {
  return sectionCategories(cats)
    .filter((c) => HEADLINE_DESKS.includes(c.name) && c.count >= 2)
    .slice(0, TRIO_MAX_DESKS);
}

// 열마다 글 수가 다르면 열 밑단이 들쭉날쭉해진다 — 가장 여유 없는 부서에 맞춰 리스트 건수를 통일한다.
// 여유 = 그 부서 글 수 - 머리 카드 1건. 첫 부서만 히어로가 톱기사를 먼저 가져가므로 하나를 더 뺀다 —
// 이걸 안 빼면 첫 열 리스트가 마지막 한 줄을 못 채워 그 열만 짧게 끝난다.
// 0 이면 3분할 존을 쓰지 않고 예전처럼 부서마다 4열 카드 행으로 돌아간다.
export function trioListCount(desks = []) {
  if (desks.length < TRIO_MIN_DESKS) return 0;
  const room = desks.map((c, i) => (Number(c.count) || 0) - (i === 0 ? 2 : 1));
  return Math.max(0, Math.min(TRIO_LIST_POSTS, ...room));
}

export function sectionCategories(cats = []) {
  return liveCategories(cats)
    .filter((c) => c.count >= MIN_SECTION_POSTS)
    .slice(0, MAX_SECTIONS);
}

// 지면 맨 아래 「최신 기사」 목록이 뽑아 쓸 재고를 고른다.
// 여기까지 이 목록은 뉴스 부서에서 offset 5 로 뽑았다. 그런데 뉴스는 열 편뿐이고 그중 아홉 편을
// 히어로와 3분할 존이 이미 써 버려서, 하단 여섯 줄이 전부 위에 있던 기사였다(실측: 라이브 홈의
// 최신 기사 여섯 줄이 모두 3분할 존과 중복, 게다가 남은 뉴스는 대표이미지가 없어 사진 칸도 비었다).
// 재고가 남은 곳은 따로 있다 — 쇼핑이 64편 중 다섯 편만 지면에 나온다.
// 그래서 카테고리마다 "위 블록이 몇 편을 썼는지"를 세어, 남은 게 가장 많은 곳에서 그 개수만큼
// 건너뛰고 이어 싣는다. offset 은 카테고리별이라 글이 새로 올라와도 어긋나지 않는다.
// 제목을 「최신 기사」 그대로 두는 건 거짓말이 아니다 — 이 사이트에서 가장 최근에 올라오는 글이
// 실제로 쇼핑이고(실측: 전체 최신 22편이 전부 쇼핑), 이 목록은 그중 위에 안 실린 것부터 잇는다.
const TAIL_POSTS = 6;
export function tailFeed(cats = []) {
  const desks = trioDesks(cats);
  const listCount = trioListCount(desks);
  const used = new Map();
  const add = (id, n) => used.set(id, (used.get(id) || 0) + n);
  // 3분할 존 — 열마다 머리 카드 1 + 리스트 N, 첫 열은 히어로가 톱기사를 먼저 가져간다.
  if (listCount) desks.forEach((c, i) => add(c.id, (i === 0 ? 1 : 0) + 1 + listCount));
  const deskIds = new Set(listCount ? desks.map((c) => c.id) : []);
  // 남은 섹션 — 2:1 존은 중형 헤드라인 1 + 리스트 4, 카드 행은 4장.
  sectionCategories(cats)
    .filter((c) => !deskIds.has(c.id))
    .forEach((c) => add(c.id, c.count >= DUO_MIN_POSTS ? DUO_MIN_POSTS : 4));
  return (
    liveCategories(cats)
      .map((c) => ({ ...c, offset: used.get(c.id) || 0 }))
      // 여섯 줄을 못 채우면 열이 짧게 끝난다 — 그럴 바엔 예전 폴백(뉴스 전체)이 낫다.
      .filter((c) => (Number(c.count) || 0) - c.offset >= TAIL_POSTS)
      .sort((a, b) => b.count - b.offset - (a.count - a.offset) || a.id - b.id)[0] || null
  );
}

// 상단 마스트헤드 — 브랜드 + 카테고리 링크. 모든 페이지의 첫 줄이다.
// 홈 본문이 아니라 header 템플릿 파트로 나가므로(wp-fix.js), 카테고리 목록·기사 페이지도 같은 걸 쓴다.
export function siteHeaderPart(cats = []) {
  const live = liveCategories(cats).slice(0, MAX_PILLS);
  // 전부 실제 텀이라 링크 없는 죽은 <span> 알약이 나올 수 없다.
  const pills = live.map((c) => `<a class="olla-pill" href="${esc(c.link)}">${esc(c.name)}</a>`).join("");
  // 로고·부제를 감싸는 b 는 워드마크·라벨 글자의 스타일 훅이다 — 사선 판 시절(기울인 판 안에서
  // 글자만 되돌리기)의 잔재지만, 마크업을 흔들지 않으려 플랫 마스트헤드에서도 그대로 쓴다.
  // 래퍼는 반드시 div 다. WordPress.com 은 wp:html 안의 nav 태그를 지우고 자식만 남긴다
  // (실측: 배포된 홈에 nav 0건, a 만 남아 .olla-pills 규칙이 통째로 죽어 있었다).
  // 로고는 홈으로 가는 길이다 — 마스트헤드가 모든 페이지에 서니 여기가 유일한 귀가 동선이다.
  return [
    "<!-- wp:html -->",
    '<div class="olla-hero">',
    '<h1><a href="/"><b>DETAIL</b></a></h1>',
    '<span class="sub"><b>Daily Pick</b></span>',
    pills ? `<div class="olla-pills">${pills}</div>` : "",
    "</div>",
    "<!-- /wp:html -->",
  ]
    .filter(Boolean)
    .join("\n");
}

// 푸터 — 발행 주체와 제휴 고지. 쿠팡 파트너스 글이 다수라 사이트 차원의 고지를 남긴다.
// 더구루 푸터는 [로고][메뉴][본문] 을 가운데로 쌓는다(index_cache.css:113~127) — 좌우 분할이 아니다.
// 메뉴는 상단 내비바와 같은 카테고리를 쓴다. 페이지 맨 아래에서 다시 부서로 들어갈 길을 준다.
export function siteFooterPart(cats = [], { year = new Date().getFullYear() } = {}) {
  const live = liveCategories(cats).slice(0, MAX_PILLS);
  const nav = live.map((c) => `<a href="${esc(c.link)}">${esc(c.name)}</a>`).join("");
  return [
    "<!-- wp:html -->",
    '<div class="olla-foot">',
    '<div class="brand"><a href="/">DETAIL</a></div>',
    // 내비바와 같은 이유로 nav 가 아니라 div 다 — WordPress.com 이 nav 를 지운다.
    nav ? `<div class="foot-nav">${nav}</div>` : "",
    // 소개·연락으로 가는 길 — 매체 사이트의 푸터에 이게 없으면 독자도 검색엔진도 "여기가 뭐 하는 곳인지"를
    // 물을 데가 없다(실측 2026-07-24: 구글이 detail.press 를 찾을 때 홈 대신 소개 페이지를 물어 왔다.
    // 홈은 카드 지면뿐이라 매체를 설명하는 문장이 한 줄도 없었기 때문이다).
    '<div class="foot-meta"><a href="/%ec%86%8c%ea%b0%9c/">소개</a><a href="/blog/">전체 기사</a><a href="/%ec%97%b0%eb%9d%bd/">연락</a></div>',
    `<p>detail.press — ${TAGLINE}</p>`,
    // 매체가 무엇을 하는 곳인지 한 문단. 모든 지면 아래에 같은 문장이 깔린다.
    // <br> 로 줄을 끊지 않는다 — 데스크톱 기준으로 끊으면 390px 에서 둘째 줄만 짧게 남아 어긋난다(실측).
    '<p class="foot-about">조선·해양, 산업, 테크, 부동산, 금융을 취재합니다. '
      + '수주 한 건, 정책 한 줄, 실거래 한 건이 산업 안에서 무엇을 바꾸는지 숫자와 출처를 확인해 그 맥락까지 씁니다.</p>',
    "<p>이 사이트의 일부 글은 쿠팡 파트너스 활동의 일환으로,<br>이에 따른 일정액의 수수료를 제공받습니다.</p>",
    `<p>© ${year} detail.press</p>`,
    "</div>",
    "<!-- /wp:html -->",
  ]
    .filter(Boolean)
    .join("\n");
}

// 카테고리 목록(아카이브) 템플릿 — 제목줄 + 홈과 같은 4열 카드 격자 + 페이지 넘김.
// 래퍼에 .olla-home 을 그대로 붙이는 게 핵심이다. 카드·격자·타이포 규칙이 전부 그 클래스에
// 걸려 있어서, 클래스 하나로 홈에서 다듬은 지면이 통째로 따라온다.
export function archiveTemplate(cats = []) {
  return [
    '<!-- wp:template-part {"slug":"header","area":"header","tagName":"header"} /-->',
    '<!-- wp:group {"tagName":"main","className":"olla-home olla-archive","align":"full"} -->',
    '<main class="wp-block-group alignfull olla-home olla-archive">',
    // showPrefix:false — 기본값이면 한국어 지면에 "Category: 조선·해양" 으로 영문 접두사가 박힌다.
    '<!-- wp:query-title {"type":"archive","showPrefix":false} /-->',
    grid({ perPage: 12, columns: 4, className: "olla-cards", inherit: true, withPagination: true }),
    "</main>",
    "<!-- /wp:group -->",
    '<!-- wp:template-part {"slug":"footer","area":"footer","tagName":"footer"} /-->',
  ].join("\n");
}

// 기사 페이지 — 머리(대표사진·제목·바이라인·본문)는 테마 기본을 그대로 두고 꼬리만 새로 짠다.
//
// 왜 손대나(실측 2026-07-24): 기사 끝이 [구분선][댓글][Previous:/Next:] 순서였고, 이전/다음이
// 파란 밑줄 텍스트뿐이라 기사 끝에 사진이 한 장도 없었다. 영문 라벨("Previous: ")이 한국어 지면에
// 그대로 박혔고, 댓글 제목은 세리프 대형이라 본문보다 커 보였다. 뉴스 지면의 기사 끝은 독자를
// 다음 기사로 넘기는 자리다 — 그래서 순서를 [다른 기사 카드 4장][이전/다음][댓글] 로 뒤집는다.
//
// 다른 기사에 query-loop 대신 latest-posts 를 쓰는 이유: query-loop 에는 "지금 보고 있는 글 빼기"가
// 없어서 최신 글을 읽을 때 그 글이 목록에 또 나온다. latest-posts 의 excludeCurrentPost 가 그걸 막는다.
export function singleTemplate() {
  return [
    '<!-- wp:template-part {"slug":"header","area":"header","tagName":"header"} /-->',
    '<!-- wp:group {"tagName":"main","align":"full"} -->',
    '<main class="wp-block-group alignfull">',
    // ── 머리: 대표사진 → 제목 → 바이라인(post-meta 파트) ──
    '<!-- wp:group {"style":{"spacing":{"padding":{"top":"var:preset|spacing|50"},"margin":{"bottom":"var:preset|spacing|40"}}},"layout":{"type":"constrained"}} -->',
    '<div class="wp-block-group">',
    '<!-- wp:post-featured-image {"style":{"spacing":{"margin":{"bottom":"var:preset|spacing|40"}}}} /-->',
    '<!-- wp:group {"style":{"spacing":{"blockGap":"var:preset|spacing|10"}},"layout":{"type":"flex","orientation":"vertical","justifyContent":"stretch"}} -->',
    '<div class="wp-block-group">',
    '<!-- wp:post-title {"level":1,"fontSize":"x-large"} /-->',
    '<!-- wp:template-part {"slug":"post-meta"} /-->',
    "</div>",
    "<!-- /wp:group -->",
    "</div>",
    "<!-- /wp:group -->",
    // ── 본문 ──
    '<!-- wp:post-content {"lock":{"move":false,"remove":true},"align":"full","layout":{"type":"constrained"}} /-->',
    // 여기 "다른 기사" 카드 4장을 뒀다가 걷어냈다(2026-07-24). 코어 블록에는 "지금 글의 카테고리"를
    // 동적으로 넘길 방법이 없어서 전체 최신 4건이 나왔고, 우리 글은 아홉 중 여덟이 쇼핑이라
    // 조선 기사 끝에 쿠팡 리뷰 네 장이 붙었다(실측). 부서를 못 지키는 추천은 없느니만 못하다.
    // 더구루도 기사 하단엔 추천을 두지 않는다 — 부서별 큐레이션은 사이드바가 맡고,
    // 하단은 [기자의 전체기사][태그][공유][댓글] 로 끝낸다.
    // 발행인 결정(2026-07-24): 되살리지 않는다. 사진 있는 같은 부서 추천은 템플릿으로는 불가라
    // 발행 시점에 본문으로 심어야 하는데, 그러면 목록이 그때로 굳어 시간이 지날수록 낡는다.
    // 더구루를 따라 하단은 [이전/다음(같은 부서)][댓글] 로 끝낸다 — 다음에 읽을 길은 이미 있다.
    // 이 자리에 다시 추천 블록을 넣으려거든 부서를 지킬 수 있는지부터 확인해라.
    // ── 꼬리 ②: 이전/다음 ──
    // tagName:"nav" 를 쓰면 안 된다 — 템플릿을 API 로 저장할 때 워드프레스 KSES 가 <nav> 태그를
    // 통째로 지워서, 그룹이 껍데기 없는 블록이 되고 className 이 사라진다(실측: CSS 가 하나도 안 먹었다).
    // 테마 원본 파일은 KSES 를 안 거치므로 nav 를 쓸 수 있지만, 우리는 사용자 템플릿이라 div 로 간다.
    '<!-- wp:group {"className":"olla-postnav","layout":{"type":"default"}} -->',
    '<div class="wp-block-group olla-postnav">',
    // taxonomy:"category" — 이전/다음을 같은 부서 안에서만 잇는다. 없으면 전체 글에서 시간순으로
    // 이어져서, 조선 기사를 읽다가 다음 기사로 쿠팡 리뷰가 나온다(형 지적 2026-07-24).
    '<!-- wp:post-navigation-link {"type":"previous","label":"이전 기사","showTitle":true,"linkLabel":true,"arrow":"arrow","taxonomy":"category"} /-->',
    '<!-- wp:post-navigation-link {"label":"다음 기사","showTitle":true,"linkLabel":true,"arrow":"arrow","taxonomy":"category"} /-->',
    "</div>",
    "<!-- /wp:group -->",
    // ── 꼬리 ③: 댓글 ──
    '<!-- wp:group {"className":"olla-comments","layout":{"type":"default"}} -->',
    '<div class="wp-block-group olla-comments">',
    '<!-- wp:comments -->',
    '<div class="wp-block-comments">',
    '<!-- wp:comments-title {"level":2} /-->',
    "<!-- wp:comment-template -->",
    '<!-- wp:group {"style":{"spacing":{"margin":{"top":"0","bottom":"var:preset|spacing|30"}}}} -->',
    '<div class="wp-block-group">',
    '<!-- wp:group {"layout":{"type":"flex","flexWrap":"nowrap"},"style":{"spacing":{"blockGap":"0.5em"}}} -->',
    '<div class="wp-block-group">',
    '<!-- wp:avatar {"size":40} /-->',
    "<!-- wp:group -->",
    '<div class="wp-block-group">',
    "<!-- wp:comment-author-name /-->",
    "<!-- wp:comment-date /-->",
    "</div>",
    "<!-- /wp:group -->",
    "</div>",
    "<!-- /wp:group -->",
    "<!-- wp:comment-content /-->",
    '<!-- wp:group {"layout":{"type":"flex","flexWrap":"nowrap"}} -->',
    '<div class="wp-block-group">',
    "<!-- wp:comment-reply-link /-->",
    "</div>",
    "<!-- /wp:group -->",
    "</div>",
    "<!-- /wp:group -->",
    "<!-- /wp:comment-template -->",
    '<!-- wp:comments-pagination {"layout":{"type":"flex","justifyContent":"space-between"}} -->',
    "<!-- wp:comments-pagination-previous /-->",
    "<!-- wp:comments-pagination-next /-->",
    "<!-- /wp:comments-pagination -->",
    "<!-- wp:post-comments-form /-->",
    "</div>",
    "<!-- /wp:comments -->",
    "</div>",
    "<!-- /wp:group -->",
    "</main>",
    "<!-- /wp:group -->",
    '<!-- wp:template-part {"slug":"footer","area":"footer","tagName":"footer"} /-->',
  ].join("\n");
}

// 기사 바이라인 — 날짜 + 카테고리. 작성자(post-author-name)는 뺀다.
// 계정이 하나뿐(김태형=회장)이라 author 를 그대로 두면 모든 기사가 회장이 쓴 꼴이 된다.
// 담당 기자 이름은 글 본문 맨 앞 바이라인(bylineHtml)으로 붙인다.
// 날짜는 Y-m-d 로 못박는다 — 테마 기본 "M j, Y" 는 한국어 지면에 영문 날짜를 남긴다.
export function postMetaPart() {
  return [
    '<!-- wp:group {"layout":{"type":"constrained"}} -->',
    '<div class="wp-block-group">',
    '<!-- wp:group {"style":{"spacing":{"blockGap":"0.5em"}},"layout":{"type":"flex","justifyContent":"left"}} -->',
    '<div class="wp-block-group">',
    '<!-- wp:post-date {"format":"Y-m-d"} /-->',
    '<!-- wp:post-terms {"term":"category"} /-->',
    "</div>",
    "<!-- /wp:group -->",
    "</div>",
    "<!-- /wp:group -->",
  ].join("\n");
}

// 뉴스룸 홈: 대형 헤드라인 → 카테고리 섹션 → 최신/사이드바 2단.
// 마스트헤드와 푸터는 여기 없다 — 모든 페이지가 공유해야 해서 템플릿 파트로 나갔다
// (siteHeaderPart/siteFooterPart). 홈 본문은 홈만의 지면에 집중한다.
// 전체를 .olla-home 그룹으로 감싸 CSS 스코프 적용.
// 주의: OLLAMA_CSS 는 본문 <style> 로 넣으면 WordPress.com 이 sanitize 로 태그를
// 제거해 CSS 가 날것 텍스트로 노출된다. 따라서 스타일은 본문이 아니라 사이트 전역
// "추가 CSS"(wpapi.setCustomCss)로 주입한다. 여기서는 마크업만 생성한다.
export function homeBlocks(cats = []) {
  const body = [];
  const newsIds = headlineCategoryIds(cats);
  const desks = trioDesks(cats);
  const trioList = trioListCount(desks);
  const tail = tailFeed(cats);
  // 톱기사는 편집 1순위 부서(DESK_ORDER 첫 부서)의 최신 글이다. 예전엔 "뉴스 부서 전체의 최신 1건"
  // 이었는데, 그러면 그 글이 어느 부서 것인지 빌드 시점에 알 수 없어 3분할 존 첫 열이 같은 글을
  // 머리 카드로 또 실었다(실측: 라이브 홈에서 히어로와 조선·해양 열 머리 카드가 같은 기사).
  // 부서를 못 박으면 그 열만 한 칸 밀면 되고, 히어로 + 3분할 존이 뉴스를 겹침 없이 나눠 갖는다.
  // 3분할 존이 안 서는 지면(부서가 하나뿐)에서는 예전대로 뉴스 부서 전체에서 뽑는다.
  const lead = trioList ? desks[0] : null;
  body.push(
    grid({
      perPage: 1, columns: 1, big: true, className: "olla-hero-post",
      ...(lead ? { categoryId: lead.id } : { categoryIds: newsIds }),
    }),
  );
  // 히어로 아래 4칸 스트립은 걷어냈다. 원본 메인의 DOM 순서는 [풀블리드 히어로][섹션 타이틀][3분할 존]
  // 이라 그 자리에 카드 행이 없고(스펙 1-3 #3~#5), 우리 지면에서는 그 스트립이 뉴스 2~5번째 글을
  // 실어 바로 아래 3분할 존과 100% 겹쳤다 — 같은 헤드라인 네 개가 한 화면에 두 번 나왔다(실측).
  // 글이 실제로 있는 카테고리만, 많은 순으로. 유령 텀·미분류는 sectionCategories() 가 이미 걸렀다.
  // cats 가 비어도(API 실패) 헤드라인·최신 글은 그대로 렌더된다.
  // 섹션 카드는 4열이다 — 더구루 메인의 카드 행은 예외 없이 .column.col04 하나뿐이고
  // (스펙 1-3 #6·#8·#12), 실폭 1240÷4 = 310, 카드 286px, 갭 24px 이다(스펙 1-2).
  // 지금까지 섹션만 3열이라 카드가 397px 로 부풀어, 다른 카드 행과 열 폭이 어긋났다.
  // 지면 전체가 같은 격자를 쓰는 게 포털처럼 보이는 이유다 — 행마다 폭이 달라지면 잡지가 된다.
  // 글이 5편 이상인 섹션은 카드 행 대신 2:1 존(중형 헤드라인 + 리스트)으로 나간다 —
  // 카드 행만 다섯 줄 반복하면 지면이 평평해진다(더구루도 카드 행 사이에 이 존을 끼운다, 스펙 1-3).
  // 뉴스 부서 셋은 카드 행 세 줄이 아니라 3분할 존 한 덩어리로 묶는다 — 부서마다 글이 서너 편뿐이라
  // 4열 격자에 빈 칸이 남았고, 같은 크기 카드 행이 네 줄 이어져 지면이 평평했다(스펙 1-3 #5).
  const deskIds = new Set(trioList ? desks.map((c) => c.id) : []);
  const rest = sectionCategories(cats).filter((c) => !deskIds.has(c.id));
  // 섹션 강조색은 지면에 나오는 순서대로 돌린다 — 3분할 존도 한 섹션으로 세어야 로테이션이 안 어긋난다.
  const zones = [
    ...(trioList ? [{ name: "뉴스", link: null, render: () => trioZone(desks, trioList) }] : []),
    ...rest.map((c) => ({
      name: c.name,
      link: c.link,
      render: (tone) =>
        c.count >= DUO_MIN_POSTS
          ? duoZone(c.id, tone)
          : grid({ perPage: 4, columns: 4, categoryId: c.id, className: "olla-cards" }),
    })),
  ];
  zones.forEach((z, i) => {
    const tone = SECTION_TONES[i % SECTION_TONES.length];
    body.push(section(esc(z.name), z.render(tone), z.link ? esc(z.link) : null, tone));
  });
  // 본문(최신 글 2열) + 사이드바(새로 올라온 글 목록) 2단.
  // 사이드바를 "많이 본 글"로 하고 싶어도 조회수 API 가 없어(WordPress.com 통계는 별도 권한)
  // 최신순 목록으로 둔다 — 없는 데이터를 랭킹인 척 보여주지 않는다.
  body.push(
    [
      '<!-- wp:group {"className":"olla-split"} -->',
      '<div class="wp-block-group olla-split">',
      '<!-- wp:group {"className":"olla-main"} -->',
      '<div class="wp-block-group olla-main">',
      '<!-- wp:html --><div class="olla-secthead"><h2 id="latest">최신 기사</h2></div><!-- /wp:html -->',
      // 카드가 아니라 썸네일 리스트다 — 위쪽이 온통 카드(히어로 아래 4칸 + 섹션마다 3칸)라
      // 여기까지 카드로 채우면 지면이 평평해진다. 더구루도 카드 행 사이에 리스트를 끼워 리듬을 준다.
      // 열은 하나다. 더구루의 썸네일 리스트(hdl_003_01·arl_069_02)는 예외 없이 1열이고,
      // 2열로 두면 같은 기사 수가 절반 높이에서 끝나 오른쪽 랭킹 열보다 한참 짧게 잘린다.
      // 어디서 뽑을지는 tailFeed() 가 정한다 — 위 블록이 안 쓴 재고가 남은 카테고리에서 그만큼
      // 건너뛰고 잇는다. 재고가 여섯 줄에 못 미치면 예전대로 뉴스 부서에서 뽑는다.
      grid({
        perPage: TAIL_POSTS, columns: 1, className: "olla-list",
        ...(tail ? { categoryId: tail.id, offset: tail.offset } : { categoryIds: newsIds, offset: 5 }),
      }),
      "</div>",
      "<!-- /wp:group -->",
      '<!-- wp:group {"className":"olla-side"} -->',
      '<div class="wp-block-group olla-side">',
      '<!-- wp:html --><div class="olla-secthead"><h2>새로 올라온 기사</h2></div><!-- /wp:html -->',
      grid({ perPage: 8, columns: 1, categoryIds: newsIds }),
      "</div>",
      "<!-- /wp:group -->",
      "</div>",
      "<!-- /wp:group -->",
    ].join("\n"),
  );
  return [
    // align:full — 테마가 본문 폭(620px)으로 묶지 않고 화면 전체를 내주게 하는 코어 정식 경로.
    // 실제 폭 제한(1240)과 가운데 정렬은 CSS 가 맡는다.
    '<!-- wp:group {"className":"olla-home","align":"full"} -->',
    '<div class="wp-block-group alignfull olla-home">',
    body.join("\n\n"),
    "</div>",
    "<!-- /wp:group -->",
  ].join("\n");
}

// ── 정적 미리보기 = 회귀 하네스 ────────────────────────────────────────────
// 예전 미리보기는 <div class="olla-card"> 를 그렸다. 그런데 카드 붕괴 버그는
// <ul class="wp-block-post-template"><li class="wp-block-post"> 경로에서만 터진다.
// 즉 버그가 있는 코드 경로를 한 번도 지나가지 않아서, 그대로 살려봐야 이번 버그를 못 잡는다.
// 그래서 ① WP 가 실제로 뱉는 DOM 그대로 렌더하고 ② 코어 CSS 를 우리 CSS "앞에" 깔고
// ③ OLLAMA_CSS 가 아니라 실제로 배송되는 flattenCss() 결과를 쓴다.

// 코어가 실제로 내보내는 규칙 중 우리와 충돌하는 것만 발췌(라이브 사이트에서 그대로 가져옴).
const CORE_CSS_SIM = `
/* 테마가 거는 전역 border-box. 미리보기에만 없으면 "높이 + padding" 계산이 라이브와 달라진다 —
 * 실측: padding 으로 준 카드 여백이 라이브에선 height 안으로 먹혀 제목 2줄이 잘렸는데
 * 미리보기는 content-box 라 멀쩡해 보였다. 그 함정을 다시 못 만들도록 여기 깔아 둔다. */
*{box-sizing:border-box}
/* 테마 전역 스타일이 모든 대표이미지에 거는 24px 라운드(global-styles-inline-css).
 * 미리보기에 없으면 사진이 저절로 각져 보여서, 그걸 되돌리는 우리 규칙이 사라져도 못 잡는다. */
:root :where(.wp-block-post-featured-image img){border-radius:24px}
.wp-block-post-template{box-sizing:border-box;list-style:none;margin-bottom:0;margin-top:0;max-width:100%;padding:0}
.wp-block-post-template.is-flex-container{display:flex;flex-direction:row;flex-wrap:wrap;gap:1.25em}
.wp-block-post-template.is-flex-container>li{margin:0;width:100%}
@media (min-width:600px){
  .wp-block-post-template.is-flex-container.is-flex-container.columns-3>li{width:calc(33.33333% - .83333em)}
}
:where(.is-layout-flow)>:where(:not(:first-child)){margin-block-start:24px}
`.trim();

// WP 의 post-template 마크업을 그대로 흉내낸다. thumb 없으면 featured-image 를 아예 안 그린다(코어와 동일).
function wpCard({ title, date, excerpt = "", image = "" }, { big = false } = {}) {
  const li = ["wp-block-post", "post", "type-post", "status-publish", image ? "has-post-thumbnail" : ""]
    .filter(Boolean)
    .join(" ");
  const h = big ? "h2" : "h3";
  return [
    `<li class="${li}">`,
    image
      ? `<figure class="wp-block-post-featured-image"><a href="#"><img src="${esc(image)}" alt=""></a></figure>`
      : "",
    `<${h} class="wp-block-post-title"><a href="#">${esc(title)}</a></${h}>`,
    excerpt
      ? `<div class="wp-block-post-excerpt"><p class="wp-block-post-excerpt__excerpt">${esc(excerpt)}</p></div>`
      : "",
    `<div class="wp-block-post-date"><time>${esc(date || "")}</time></div>`,
    "</li>",
  ]
    .filter(Boolean)
    .join("\n");
}

// ulClass 로 코어 클래스를 강제 주입할 수 있다 → 방어막(li width 리셋)이 실제로 이기는지 검증용.
function wpGrid(items, { columns = 3, big = false, ulClass = "", wrapClass = "" } = {}) {
  const ul = ["wp-block-post-template", "is-layout-flow", "wp-block-post-template-is-layout-flow", ulClass]
    .filter(Boolean)
    .join(" ");
  return [
    `<div class="wp-block-query olla-cols-${columns} ${wrapClass}">`,
    `<ul class="${ul}">`,
    items.map((p) => wpCard(p, { big })).join("\n"),
    "</ul>",
    "</div>",
  ].join("\n");
}

export function previewHtml({ posts = [], cats = [] } = {}) {
  const live = liveCategories(cats).slice(0, MAX_PILLS);
  const pills = live.map((c) => `<a class="olla-pill" href="#">${esc(c.name)}</a>`).join("");
  const sec = (title, inner, more = true, tone = "") =>
    `<div class="olla-section"><div class="${["olla-secthead", tone].filter(Boolean).join(" ")}"><h2>${esc(title)}</h2>${
      more ? '<a href="#">더보기 +</a>' : ""
    }</div>${inner}</div>`;
  const byCat = (name) => posts.filter((p) => p.category === name);

  // 색 로테이션도 미리보기에서 그대로 보여야 한다 — homeBlocks() 와 같은 순서로 매긴다.
  // 2:1 존·3분할 존 분기도 homeBlocks() 와 같은 기준으로 갈라야 미리보기가 라이브를 대변한다.
  const desks = trioDesks(cats);
  const trioList = trioListCount(desks);
  // 히어로도 homeBlocks() 와 같은 규칙으로 뽑는다 — 편집 1순위 부서의 톱기사, 없으면 전체 최신.
  const lead = trioList ? desks[0] : null;
  const hero = (lead ? byCat(lead.name)[0] : null) || posts[0];
  // 하단 목록도 homeBlocks() 와 같은 규칙으로 뽑는다 — 재고가 남은 카테고리를 그만큼 건너뛰고 잇는다.
  const tail = tailFeed(cats);
  const latest = tail
    ? byCat(tail.name).slice(tail.offset, tail.offset + TAIL_POSTS)
    : posts.slice(5, 5 + TAIL_POSTS);
  const trio = trioList
    ? `<div class="olla-trio">${desks
        .map((c, i) => {
          const mine = byCat(c.name);
          const skip = i === 0 ? 1 : 0; // 히어로가 이미 쓴 톱기사
          return [
            '<div class="olla-tcol">',
            `<div class="olla-secthead"><h2>${esc(c.name)}</h2><a href="#">더보기 +</a></div>`,
            wpGrid(mine.slice(skip, skip + 1), { columns: 1, wrapClass: "olla-cards" }),
            wpGrid(mine.slice(skip + 1, skip + 1 + trioList), { columns: 1, wrapClass: "olla-hlist" }),
            "</div>",
          ].join("");
        })
        .join("")}</div>`
    : "";
  const deskIds = new Set(trioList ? desks.map((c) => c.id) : []);
  const catSections = sectionCategories(cats)
    .filter((c) => !deskIds.has(c.id))
    .map((c, i) => {
      const mine = byCat(c.name);
      if (!mine.length) return "";
      const tone = SECTION_TONES[(i + (trioList ? 1 : 0)) % SECTION_TONES.length];
      const inner =
        c.count >= DUO_MIN_POSTS
          ? `<div class="${["olla-duo", tone].filter(Boolean).join(" ")}">${wpGrid(mine.slice(0, 1), {
              columns: 1,
              big: true,
              wrapClass: "olla-mid",
            })}${wpGrid(mine.slice(1, 1 + DUO_LIST_POSTS), { columns: 1, wrapClass: "olla-list" })}</div>`
          : wpGrid(mine.slice(0, 4), { columns: 4, wrapClass: "olla-cards" });
      return sec(c.name, inner, true, tone);
    })
    .filter(Boolean)
    .join("\n");

  // 방어막 검증: 코어 클래스를 일부러 붙인 그리드. 여기 카드가 안 쪼그라들면 li 리셋이 살아있는 것.
  const guard = sec(
    "⚠ 방어막 테스트 (코어 클래스 강제 주입 — 이 카드들이 정상 폭이면 통과)",
    wpGrid(latest.slice(0, 3), { columns: 3, ulClass: "is-flex-container columns-3" }),
    false,
  );

  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>detail.press — 홈 미리보기</title>
<style>
/* ① WordPress 코어 CSS (실제 로드 순서대로 우리 CSS 앞에) */
${CORE_CSS_SIM}
/* ② 실제로 사이트에 배송되는 CSS — OLLAMA_CSS 원본이 아니라 flatten 된 결과 */
${flattenCss()}
body{margin:0;background:#fff}
</style></head>
<body>
<!-- 마스트헤드·푸터는 .olla-home 바깥이다 — 라이브에서도 header/footer 템플릿 파트라
     홈 본문의 형제다. 안에 넣어 두면 미리보기에서만 스코프가 달라져 "미리보기≠실제"가 된다. -->
<header class="wp-block-template-part">
  <div class="olla-hero">
    <h1><a href="/"><b>DETAIL</b></a></h1>
    <span class="sub"><b>Daily Pick</b></span>
    ${pills ? `<div class="olla-pills">${pills}</div>` : ""}
  </div>
</header>
<div class="wp-block-group olla-home">
  ${hero ? `<div class="olla-hero-post">${wpGrid([hero], { columns: 1, big: true })}</div>` : ""}
  ${trio ? sec("뉴스", trio, false) : ""}
  ${catSections}
  <div class="olla-split">
    <div class="olla-main">
      <div class="olla-secthead"><h2 id="latest">최신 기사</h2></div>
      ${wpGrid(latest, { columns: 1, wrapClass: "olla-list" })}
    </div>
    <div class="olla-side">
      <div class="olla-secthead"><h2>새로 올라온 글</h2></div>
      ${wpGrid(posts.slice(0, 8), { columns: 1 })}
    </div>
  </div>
  ${guard}
</div>
<footer class="wp-block-template-part">
  <div class="olla-foot">
    <div class="brand"><a href="/">DETAIL</a></div>
    ${live.length ? `<div class="foot-nav">${live.map((c) => `<a href="#">${esc(c.name)}</a>`).join("")}</div>` : ""}
    <p>detail.press — ${TAGLINE}</p>
    <p>이 사이트의 일부 글은 쿠팡 파트너스 활동의 일환으로,<br>이에 따른 일정액의 수수료를 제공받습니다.</p>
    <p>© ${new Date().getFullYear()} detail.press</p>
  </div>
</footer>
</body></html>`;
}
