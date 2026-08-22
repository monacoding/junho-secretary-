# 한화오션 발표자료 생성기 — v9 디자인 시스템(토스 레이아웃 × 한화 오렌지)을 python-pptx 하나로 이식한 스탠드얼론
"""hanwha_deck.py — 슬라이드 명세(SLIDES 리스트)를 편집하고 실행하면 .pptx가 나온다.

필요한 것: `pip install python-pptx` 뿐. (아이콘·사진은 선택 — 경로가 있으면 넣고 없으면 생략)
사용:  python hanwha_deck.py [출력파일.pptx]

지원 슬라이드 타입:
  cover / contents / cards(2~3열 카드) / rows(리스트) / quote(초대형 한 줄) /
  steps(경력·프로세스 스텝) / timeline(마일스톤) / chart(네이티브 바차트) /
  two_panel(좌우 대비 패널) / stats(숫자 강조) / text_photo(글+사진) / closing

디자인 토큰은 한화오션 실무 양식(오렌지)과 토스(TDS) 레이아웃 문법에서 추출.
"""

import sys
import os
from pptx import Presentation
from pptx.util import Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.chart.data import CategoryChartData
from pptx.enum.chart import XL_CHART_TYPE, XL_LABEL_POSITION

# ── 디자인 토큰 (v9) ─────────────────────────────────────────
OR    = RGBColor(0xF3, 0x73, 0x21)   # 한화 오렌지 (타이틀·강조)
ORD   = RGBColor(0xD9, 0x5F, 0x10)   # 진오렌지 (차트·강조 텍스트)
PEACH = RGBColor(0xFD, 0xEE, 0xE0)   # 강조 카드 배경
FG    = RGBColor(0x3C, 0x3B, 0x39)   # 본문 진회색
BODY  = RGBColor(0x5F, 0x5E, 0x5B)
MUTED = RGBColor(0xA3, 0xA2, 0x9F)
SURF  = RGBColor(0xF1, 0xF1, 0xF0)   # 카드 배경
BORD  = RGBColor(0xE4, 0xE3, 0xE1)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
FONT  = "Malgun Gothic"

PT = 12700  # 1pt = 12700 EMU. 슬라이드 좌표는 전부 pt 단위로 쓴다 (16:9 = 720×405pt)


def _pt(v):
    return Emu(int(v * PT))


def _text(slide, x, y, w, h, runs, size=11, color=BODY, bold=False, align=PP_ALIGN.LEFT,
          anchor=MSO_ANCHOR.TOP, line=1.35):
    """텍스트박스. runs는 문자열 또는 [(텍스트, {bold, color, size}), ...]"""
    box = slide.shapes.add_textbox(_pt(x), _pt(y), _pt(w), _pt(h))
    tf = box.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    if isinstance(runs, str):
        runs = [[(ln, {})] for ln in runs.split("\n")]
    elif runs and isinstance(runs[0], tuple):
        runs = [runs]  # 런 튜플 리스트 하나 = 단일 문단
    for i, para in enumerate(runs):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = line
        if isinstance(para, str):
            para = [(para, {})]
        for t, o in para:
            r = p.add_run()
            r.text = t
            r.font.name = FONT
            r.font.size = Pt(o.get("size", size))
            r.font.bold = o.get("bold", bold)
            r.font.color.rgb = o.get("color", color)
    return box


def _card(slide, x, y, w, h, fill=SURF, radius=0.10):
    sh = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, _pt(x), _pt(y), _pt(w), _pt(h))
    sh.adjustments[0] = radius
    sh.fill.solid()
    sh.fill.fore_color.rgb = fill
    sh.line.fill.background()
    sh.shadow.inherit = False
    return sh


def _pic(slide, path, x, y, w, h):
    if path and os.path.exists(path):
        slide.shapes.add_picture(path, _pt(x), _pt(y), _pt(w), _pt(h))
        return True
    return False


def _header(slide, kicker, title, sub, no):
    _text(slide, 36, 26, 640, 16, kicker, size=10.5, color=OR, bold=True)
    _text(slide, 36, 44, 648, 28, title, size=20, color=OR)
    if sub:
        _text(slide, 36, 74, 648, 16, sub, size=10.5, color=BODY)
    _text(slide, 520, 387, 164, 12, f"Tech Academy 2차수 · {no}", size=8, color=MUTED, align=PP_ALIGN.RIGHT)


def _blank(prs):
    return prs.slides.add_slide(prs.slide_layouts[6])


# ── 슬라이드 타입 렌더러 ─────────────────────────────────────
def r_cover(prs, s):
    sl = _blank(prs)
    _text(sl, 40, 52, 640, 16, s.get("kicker", ""), size=11, color=OR, bold=True)
    _text(sl, 40, 76, 640, 90, s["title"], size=31, color=OR, line=1.3)
    _text(sl, 40, 172, 640, 20, s.get("sub", ""), size=12.5, color=BODY)
    photos = s.get("photos", [])
    for i, p in enumerate(photos[:3]):
        _pic(sl, p, 40 + i * 216, 210, 208, 139)
    _text(sl, 40, 366, 400, 16, [(s.get("author", ""), {"bold": True})], size=11, color=FG)
    _pic(sl, s.get("logo"), 610, 360, 70, 24)
    if s.get("credit"):
        _text(sl, 40, 387, 420, 10, s["credit"], size=6.5, color=MUTED)


def r_contents(prs, s):
    sl = _blank(prs)
    _header(sl, s.get("kicker", "CONTENTS"), s.get("title", "발표 목차"), "", s["no"])
    y = 96
    for g, items in s["groups"]:
        _text(sl, 36, y + 6, 280, 18, [(g, {"bold": True})], size=14, color=FG)
        for i, (n, t) in enumerate(items):
            _text(sl, 400, y + 6 + i * 16, 30, 14, [(n, {"bold": True})], size=9.5, color=OR)
            _text(sl, 436, y + 6 + i * 16, 250, 14, t, size=10, color=BODY)
        y += max(len(items) * 16 + 12, 42)
        ln = sl.shapes.add_shape(MSO_SHAPE.RECTANGLE, _pt(36), _pt(y + 4), _pt(648), Emu(9525))
        ln.fill.solid(); ln.fill.fore_color.rgb = BORD; ln.line.fill.background(); ln.shadow.inherit = False
        y += 7


def r_cards(prs, s):
    sl = _blank(prs)
    _header(sl, s["kicker"], s["title"], s.get("sub", ""), s["no"])
    items = s["items"]
    cols = s.get("cols", 3 if len(items) % 3 == 0 else 2)
    gap = 18
    w = (648 - gap * (cols - 1)) / cols
    rows_n = -(-len(items) // cols)
    h = min(196, (240 - (rows_n - 1) * 14) / rows_n) if rows_n > 1 else s.get("h", 196)
    for i, it in enumerate(items):
        x = 36 + (i % cols) * (w + gap)
        y = 106 + (i // cols) * (h + 14)
        _card(sl, x, y, w, h, PEACH if it.get("hot") else SURF)
        _text(sl, x + 20, y + 16, w - 40, 20, [(it["t"], {"bold": True})], size=12,
              color=ORD if it.get("hot") else FG)
        _text(sl, x + 20, y + 44, w - 40, h - 60, it["b"], size=9.5, color=BODY, line=1.6)
    if s.get("tagline"):
        _text(sl, 36, 328, 648, 16, s["tagline"], size=11, color=MUTED, align=PP_ALIGN.CENTER)


def r_rows(prs, s):
    sl = _blank(prs)
    _header(sl, s["kicker"], s["title"], s.get("sub", ""), s["no"])
    for i, m in enumerate(s["items"]):
        y = 116 + i * 58
        dot = sl.shapes.add_shape(MSO_SHAPE.OVAL, _pt(46), _pt(y + 6), _pt(8), _pt(8))
        dot.fill.solid(); dot.fill.fore_color.rgb = OR; dot.line.fill.background(); dot.shadow.inherit = False
        _text(sl, 74, y, 600, 30, m, size=12.5, color=FG, line=1.5)
        ln = sl.shapes.add_shape(MSO_SHAPE.RECTANGLE, _pt(74), _pt(y + 36), _pt(600), Emu(9525))
        ln.fill.solid(); ln.fill.fore_color.rgb = BORD; ln.line.fill.background(); ln.shadow.inherit = False
    if s.get("banner"):
        _card(sl, 36, 312, 648, 56, PEACH)
        _text(sl, 36, 328, 648, 20, [(s["banner"], {"bold": True})], size=13, color=ORD, align=PP_ALIGN.CENTER)


def r_quote(prs, s):
    sl = _blank(prs)
    _text(sl, 60, 150, 600, 80, s["quote"], size=s.get("size", 34), color=OR,
          align=PP_ALIGN.CENTER, line=1.35)
    if s.get("sub"):
        _text(sl, 60, 250, 600, 20, s["sub"], size=13, color=BODY, align=PP_ALIGN.CENTER)
    _text(sl, 520, 387, 164, 12, f"Tech Academy 2차수 · {s['no']}", size=8, color=MUTED, align=PP_ALIGN.RIGHT)


def r_steps(prs, s):
    sl = _blank(prs)
    _header(sl, s["kicker"], s["title"], s.get("sub", ""), s["no"])
    steps = s["steps"]
    n = len(steps)
    gap = 14
    w = (648 - gap * (n - 1)) / n
    for i, st in enumerate(steps):
        x = 36 + i * (w + gap)
        hot = st.get("hot")
        _card(sl, x, 148, w, 72, OR if hot else SURF, radius=0.16)
        _text(sl, x + 6, 148, w - 12, 72,
              [[(st["t"], {"bold": True, "size": 11.5})], [(st["s"], {"size": 9.5})]],
              color=WHITE if hot else FG, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, line=1.2)
        _text(sl, x - 6, 228, w + 12, 30, st.get("d", ""), size=8.5, color=MUTED, align=PP_ALIGN.CENTER, line=1.4)
        if i < n - 1:
            _text(sl, x + w - 2, 170, gap + 6, 20, [( "→", {"bold": True})], size=12, color=OR, align=PP_ALIGN.CENTER)
    if s.get("tagline"):
        _text(sl, 36, 330, 648, 16, s["tagline"], size=10.5, color=MUTED, align=PP_ALIGN.CENTER)


def r_timeline(prs, s):
    sl = _blank(prs)
    _header(sl, s["kicker"], s["title"], s.get("sub", ""), s["no"])
    miles = s["miles"]
    cy = 220
    ln = sl.shapes.add_shape(MSO_SHAPE.RECTANGLE, _pt(60), _pt(cy), _pt(600), Emu(19050))
    ln.fill.solid(); ln.fill.fore_color.rgb = BORD; ln.line.fill.background(); ln.shadow.inherit = False
    for i, (yr, label, hot) in enumerate(miles):
        cx = 90 + i * (540 / (len(miles) - 1))
        r = 8 if hot else 6
        dot = sl.shapes.add_shape(MSO_SHAPE.OVAL, _pt(cx - r), _pt(cy - r + 0.75), _pt(r * 2), _pt(r * 2))
        dot.fill.solid(); dot.fill.fore_color.rgb = OR if hot else WHITE
        dot.line.color.rgb = OR if hot else MUTED; dot.line.width = Pt(1.5); dot.shadow.inherit = False
        _text(sl, cx - 50, cy - 34, 100, 16, [(yr, {"bold": True})], size=10.5,
              color=ORD if hot else FG, align=PP_ALIGN.CENTER)
        _text(sl, cx - 70, cy + 16, 140, 26, label, size=8.5, color=BODY, align=PP_ALIGN.CENTER, line=1.3)


def r_chart(prs, s):
    sl = _blank(prs)
    _header(sl, s["kicker"], s["title"], s.get("sub", ""), s["no"])
    if s.get("caption"):
        _text(sl, 36, 104, 648, 16, s["caption"], size=10.5, color=BODY)
    data = CategoryChartData()
    data.categories = s["labels"]
    data.add_series(s.get("series", "값"), s["values"])
    kind = XL_CHART_TYPE.BAR_CLUSTERED if s.get("dir") == "bar" else XL_CHART_TYPE.COLUMN_CLUSTERED
    gf = sl.shapes.add_chart(kind, _pt(36), _pt(128), _pt(648), _pt(230), data)
    ch = gf.chart
    ch.has_legend = False
    ch.has_title = False
    plot = ch.plots[0]
    plot.gap_width = 60
    plot.series[0].format.fill.solid()
    plot.series[0].format.fill.fore_color.rgb = ORD
    plot.has_data_labels = True
    dl = plot.data_labels
    dl.font.size = Pt(10); dl.font.color.rgb = FG; dl.font.name = FONT
    dl.position = XL_LABEL_POSITION.OUTSIDE_END
    val_ax = ch.value_axis
    val_ax.has_major_gridlines = False
    val_ax.visible = False
    cat_ax = ch.category_axis
    cat_ax.format.line.fill.background()
    cat_ax.tick_labels.font.size = Pt(10); cat_ax.tick_labels.font.name = FONT
    cat_ax.tick_labels.font.color.rgb = FG


def r_two_panel(prs, s):
    sl = _blank(prs)
    _header(sl, s["kicker"], s["title"], s.get("sub", ""), s["no"])
    for i, p in enumerate(s["panels"]):
        x = 36 + i * 336
        _card(sl, x, 104, 312, 168, PEACH if p.get("hot") else SURF)
        _text(sl, x + 24, 120, 264, 22, [(p["t"], {"bold": True})], size=15, color=ORD if p.get("hot") else FG)
        _text(sl, x + 24, 144, 264, 14, [(p["tag"], {"bold": True})], size=8.5, color=OR if p.get("hot") else MUTED)
        _text(sl, x + 24, 164, 264, 100, p["b"], size=10, color=BODY, line=1.7)
    _text(sl, 344, 168, 32, 36, [("+", {"bold": True})], size=24, color=OR, align=PP_ALIGN.CENTER)
    if s.get("tagline"):
        _text(sl, 36, 306, 648, 40, s["tagline"], size=11, color=BODY, align=PP_ALIGN.CENTER, line=1.7)


def r_stats(prs, s):
    sl = _blank(prs)
    _header(sl, s["kicker"], s["title"], s.get("sub", ""), s["no"])
    n = len(s["stats"])
    gap = 16
    w = (648 - gap * (n - 1)) / n
    for i, (num, label) in enumerate(s["stats"]):
        x = 36 + i * (w + gap)
        _card(sl, x, 104, w, 88)
        _text(sl, x + 18, 116, w - 36, 30, [(num, {"bold": True})], size=20, color=ORD)
        _text(sl, x + 18, 150, w - 36, 16, label, size=10, color=BODY)
    for j, b in enumerate(s.get("body", [])):
        _text(sl, 36, 214 + j * 34, 648, 30, b["t"], size=b.get("size", 11.5),
              color=b.get("color", BODY), bold=b.get("bold", False), line=1.7)


def r_text_photo(prs, s):
    sl = _blank(prs)
    _header(sl, s["kicker"], s["title"], s.get("sub", ""), s["no"])
    _text(sl, 36, 108, 330, 180, s["text"], size=11, color=BODY, line=1.85)
    if not _pic(sl, s.get("photo"), 388, 104, 296, 206):
        _card(sl, 388, 104, 296, 206)
        _text(sl, 388, 190, 296, 20, "(사진 자리)", size=10, color=MUTED, align=PP_ALIGN.CENTER)
    if s.get("photo_credit"):
        _text(sl, 388, 314, 296, 12, s["photo_credit"], size=7.5, color=MUTED, align=PP_ALIGN.RIGHT)
    if s.get("callout"):
        _card(sl, 36, 288, 330, 84, PEACH)
        _text(sl, 56, 302, 290, 60, s["callout"], size=10, color=BODY, line=1.65)


def r_closing(prs, s):
    sl = _blank(prs)
    _text(sl, 60, 150, 600, 60, [[(s.get("title", "감사합니다"), {"color": OR}), (".", {"color": FG})]],
          size=40, align=PP_ALIGN.CENTER)
    _text(sl, 60, 226, 600, 20, s.get("sub", "Q&A"), size=13, color=BODY, align=PP_ALIGN.CENTER)
    _text(sl, 60, 300, 600, 16, s.get("author", ""), size=10.5, color=MUTED, align=PP_ALIGN.CENTER)
    _pic(sl, s.get("logo"), 324, 340, 72, 25)


RENDER = {"cover": r_cover, "contents": r_contents, "cards": r_cards, "rows": r_rows,
          "quote": r_quote, "steps": r_steps, "timeline": r_timeline, "chart": r_chart,
          "two_panel": r_two_panel, "stats": r_stats, "text_photo": r_text_photo, "closing": r_closing}


# ── 여기부터 내용 명세: 이 부분만 고치면 다른 발표자료가 된다 ──
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tech-academy-deck-v9")  # 선택적 에셋 폴더
SLIDES = [
    {"type": "cover", "kicker": "한화오션 Tech Academy 2차수 · 2026. 7. 27.",
     "title": "도면 너머의 조선업,\n세계 무대에 서기까지",
     "sub": "멀티 퓨얼 프로젝트 수행 경과 및 GASTECH 2026 발표 소개",
     "photos": [f"{A}/photo1.png", f"{A}/photo2.png", f"{A}/photo3.png"],
     "author": "상선제품개발팀 김태형 책임엔지니어", "logo": f"{A}/logo.png",
     "credit": "사진: Wikimedia Commons — kees torn·IikaJzuchiN·VileGecko, CC BY-SA"},
    {"type": "contents", "no": "02", "groups": [
        ("연사 소개", [("03", "가스선과 함께 걸어온 길"), ("04", "조금 다른 이력")]),
        ("조선업과 우리 팀", [("05", "조선업에 대한 일반적 인식"), ("06", "조선업의 기술적 실체"), ("07", "상선제품개발팀")]),
        ("GASTECH와 멀티 퓨얼", [("08", "조선 산업의 당면 과제"), ("09", "멀티 퓨얼 — 규제·제약·해결"), ("12", "GASTECH 소개와 나의 역할")]),
        ("여러분에게", [("14", "커리어 계획"), ("15", "예비 입사자 여러분께")])]},
    {"type": "steps", "no": "03", "kicker": "01 연사 소개", "title": "가스선과 함께 걸어온 길",
     "sub": "가스운반선 설계를 중심으로 기본설계에서 제품개발까지 수행해 왔습니다",
     "steps": [
         {"t": "인하대학교", "s": "조선해양공학과", "d": "조선해양공학 전공"},
         {"t": "현대중공업", "s": "가스선 기본설계", "d": "LNG·가스운반선 기본설계 수행"},
         {"t": "현대중공업", "s": "선장설계 프로세스과", "d": "설계 프로세스 개선 (파견)"},
         {"t": "한화오션", "s": "상선제품개발팀", "d": "차세대 상선 제품 개발 · 현재", "hot": True}],
     "tagline": "상세 설계 실무에서 제품 기획·개발로 업무 영역을 확장해 온 경력 경로입니다."},
    {"type": "cards", "no": "04", "kicker": "01 연사 소개", "title": "조금 다른 이력",
     "sub": "전공 외 역량은 엔지니어링 문제 해결의 폭을 넓힙니다", "cols": 3, "items": [
         {"t": "중국어중국학 복수전공", "b": "세계 조선 시장의 주요 경쟁국인 중국을 이해하기 위한 언어 역량과 글로벌 협업 기반"},
         {"t": "방통대 컴퓨터학과 재학", "b": "설계 자동화·AI 전환에 대비한 조선 도메인 지식과 소프트웨어 역량의 병행 학습"},
         {"t": "바텐더 자격증", "b": "업무 외 영역에서의 자기계발과 대인 커뮤니케이션 역량 배양"}],
     "tagline": "복합적 역량은 정형화되지 않은 문제 해결의 기반이 됩니다."},
    {"type": "cards", "no": "05", "kicker": "02 조선업과 우리 팀", "title": "조선업에 대한 일반적 인식",
     "sub": "조선업에 대해 다음과 같은 인식이 존재합니다", "cols": 2, "items": [
         {"t": '"하루 종일 도면만 그리는 일?"', "b": ""}, {"t": '"엑셀과 문서 작업의 연속?"', "b": ""},
         {"t": '"철판 자르고 용접하는 굴뚝산업?"', "b": ""}, {"t": '"AI·IT와는 거리가 먼 전통 산업?"', "b": ""}],
     "tagline": "→ 실제 조선업의 기술적 실체를 소개하겠습니다."},
    {"type": "cards", "no": "06", "kicker": "02 조선업과 우리 팀", "title": "조선업의 기술적 실체",
     "sub": "조선업은 다수의 첨단 공학 분야가 통합된 종합 엔지니어링 산업입니다", "cols": 3, "items": [
         {"t": "유체역학", "b": "선형 최적화·CFD 해석 기반 연료 효율 개선"},
         {"t": "극저온 공학", "b": "-163℃ LNG 화물창 및 단열 시스템 설계"},
         {"t": "구조·재료", "b": "대형 구조물 구조 해석 및 신소재 적용"},
         {"t": "제어·전장", "b": "추진·발전·항해 시스템의 통합 설계"},
         {"t": "친환경 에너지", "b": "암모니아·수소·풍력 등 대체 연료 적용 기술"},
         {"t": "AI·디지털", "b": "설계 자동화 · 스마트십 · 디지털 트윈 구축"}],
     "tagline": "선박 1척은 수백만 개 부품과 수십 개 공학 분야가 통합된 시스템입니다."},
    {"type": "text_photo", "no": "07", "kicker": "02 조선업과 우리 팀", "title": "상선제품개발팀",
     "sub": "차세대 상선 제품 개발을 담당하는 조직입니다",
     "text": "신규 시스템·친환경 연료를 적용한 미래 제품을 개발합니다.\n\n· 차세대 선형·화물시스템 컨셉 개발\n· 친환경 연료 적용 설계, 시장·규제 분석\n· 기본·구조·기장·전장·배관 전 분야 엔지니어 구성\n\n전 직종이 한 팀에 모여 있어 컨셉에서 제품까지의 개발 사이클이 짧습니다.",
     "photo": f"{A}/yard-card.png", "photo_credit": "한화오션 거제사업장(옥포) — IikaJzuchiN, CC BY-SA 4.0"},
    {"type": "timeline", "no": "08", "kicker": "03 GASTECH와 멀티 퓨얼", "title": "조선 산업의 당면 과제",
     "sub": "친환경 연료 전환이 조선 산업의 핵심 과제로 부상했습니다",
     "miles": [("'23", "EEXI·CII 시행", False), ("'24", "EU ETS 해운 적용", False),
               ("'25", "FuelEU Maritime", False), ("'27~", "IMO GFI (1년 연기)", True),
               ("2050", "Net-Zero 목표", True)]},
    {"type": "chart", "no": "09", "kicker": "03 GASTECH와 멀티 퓨얼", "title": "멀티 퓨얼 ① — 규제와 암모니아",
     "sub": "탄소 규제 강화에 따라 암모니아 연료가 부상하고 있습니다",
     "caption": "해상 운송 암모니아 물동량 전망 (백만 톤 · 출처: BRS, 한화오션 IR 재인용)",
     "labels": ["2025", "2030", "2035"], "values": [8, 26, 40], "dir": "bar",
     "series": "해상 운송 암모니아(백만 톤)"},
    {"type": "cards", "no": "10", "kicker": "03 GASTECH와 멀티 퓨얼", "title": "멀티 퓨얼 ② — 기술적 제약",
     "sub": "다만 암모니아 단독 적용에는 다음의 기술적 제약이 존재합니다", "cols": 2, "items": [
         {"t": "독성", "b": "누출 시 인체 유해성이 높아 기존 대비 강화된 안전 설계 요구"},
         {"t": "연소 성능", "b": "낮은 착화성·화염전파 속도로 파일럿 연료 병용 필요"},
         {"t": "N₂O 배출", "b": "불완전 연소 시 CO₂ 대비 265배 온실효과의 아산화질소 발생"},
         {"t": "경제성·공급", "b": "그린 암모니아 가격 경쟁력 및 벙커링 인프라 미성숙"}],
     "tagline": "→ 기술 성숙을 기다리는 대신, 현 시점에서 실현 가능한 대안이 필요합니다."},
    {"type": "two_panel", "no": "11", "kicker": "03 GASTECH와 멀티 퓨얼", "title": "멀티 퓨얼 ③ — 해결 방안",
     "sub": "LNG·암모니아 멀티 퓨얼 — 전환기의 최적 솔루션입니다", "panels": [
         {"t": "LNG", "tag": "PROVEN · 검증된 현재", "b": "장기간 축적된 극저온 기술 기반\n즉시 탄소 감축 · 안정적 공급망\n암모니아 상용화 전까지의 주력 연료"},
         {"t": "암모니아 NH₃", "tag": "ZERO-CARBON · 무탄소 미래", "hot": True,
          "b": "연소 시 CO₂ 무배출\n-33℃ 액화로 취급 용이\n규제 강화에 따라 경쟁력 확대"}],
     "tagline": "운항 조건·규제·연료 가격에 따라 최적 연료를 선택하는 규제 선제 대응형 선박입니다.\n한화오션의 가스운반선·극저온 기술 역량이 그 기반입니다."},
    {"type": "stats", "no": "12", "kicker": "03 GASTECH와 멀티 퓨얼", "title": "GASTECH 소개",
     "sub": "세계 최대 규모의 가스 산업 전시회 겸 컨퍼런스입니다",
     "stats": [("100+", "참가국"), ("50,000+", "참관객"), ("800+", "전시 기업"), ("1,000+", "연사")],
     "body": [
         {"t": "글로벌 에너지 기업·선주·선급·조선소가 참여하여 기술 방향을 논의하는 자리입니다."},
         {"t": "GASTECH 발표는 해당 분야 기술 전문성에 대한 국제적 인정을 의미합니다.", "bold": True, "color": ORD, "size": 13},
         {"t": "한화오션에서는 발표자로 CHS솔루션연구팀 정해원 책임연구원이 함께 참여합니다. (규모 수치는 개략치)", "size": 9.5, "color": MUTED}]},
    {"type": "text_photo", "no": "13", "kicker": "03 GASTECH와 멀티 퓨얼", "title": "나의 역할",
     "sub": "GASTECH 2026에서 한화오션의 멀티 퓨얼 기술을 발표합니다",
     "text": "GASTECH 2026에서 한화오션의 멀티 퓨얼 기술을 발표할 예정입니다.\n\n청중은 전 세계 선주·에너지 기업·조선소의 기술 책임자들로, 발표 성과는 회사의 기술 브랜드 제고와 수주 경쟁력으로 이어집니다.",
     "photo": f"{A}/ship-card.png", "photo_credit": "가스운반선 GAS ZEUS — VileGecko, CC BY-SA 4.0",
     "callout": "발표 기회는 일상 업무의 성과를 기록하고 정리해 온 엔지니어에게 주어집니다. 여러분께도 동일한 기회가 열려 있습니다."},
    {"type": "steps", "no": "14", "kicker": "04 여러분에게", "title": "커리어 계획",
     "sub": "설계 전문성과 AI 역량을 결합한 커리어를 계획하고 있습니다",
     "steps": [
         {"t": "지금", "s": "멀티 퓨얼 제품 개발", "d": "친환경 연료 선박 컨셉의 제품화 완수"},
         {"t": "다음", "s": "설계 × AI 융합", "d": "컴퓨터공학 학습 기반 설계 자동화 주도"},
         {"t": "그 너머", "s": "미래 선박의 표준", "d": "차세대 제품의 산업 표준화 기여", "hot": True}],
     "tagline": "도메인 지식(조선)과 신기술 역량(AI·SW)을 겸비한 인력은 희소성이 높습니다."},
    {"type": "rows", "no": "15", "kicker": "04 여러분에게", "title": "예비 입사자 여러분께",
     "sub": "입사 전 준비할 것은 스펙이 아니라 문제의식입니다", "items": [
         "기술 역량은 입사 후 습득 가능합니다. 문제의식은 스스로 길러야 합니다.",
         "기록하고 정리하는 습관이 발표·특허·커리어의 기반이 됩니다.",
         "전공 외 학습(언어·SW·커뮤니케이션)을 권장합니다. 복합 역량이 경쟁력이 됩니다."],
     "banner": "한화오션은 여러분의 문제의식을 세계 무대로 연결하는 회사입니다."},
    {"type": "closing", "author": "상선제품개발팀 김태형 책임엔지니어", "logo": f"{A}/logo.png"},
]


def build(out="output.pptx"):
    prs = Presentation()
    prs.slide_width = _pt(720)
    prs.slide_height = _pt(405)
    for s in SLIDES:
        RENDER[s["type"]](prs, s)
    prs.save(out)
    print(f"완료: {out} ({len(SLIDES)}장)")


if __name__ == "__main__":
    build(sys.argv[1] if len(sys.argv) > 1 else "output.pptx")
