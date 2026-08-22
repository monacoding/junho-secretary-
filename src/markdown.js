// 외부 의존성 없는 경량 마크다운 → HTML 변환기.
// wordpress.js(글 발행)와 setup-site.js(사이트 구성)가 함께 쓴다.

export function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// 인라인 마크다운 → HTML (코드/이미지/링크/굵게/기울임).
export function inline(s) {
  return s
    .replace(/`([^`]+)`/g, (_, c) => `<code>${escapeHtml(c)}</code>`)
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1">')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>");
}

// 블록 수준 마크다운 → HTML.
export function mdToHtml(md) {
  const lines = String(md).replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let para = [];
  let listType = null; // "ul" | "ol"

  const flushPara = () => {
    if (para.length) {
      // 문단 안의 줄바꿈은 <br> 로 살린다. 공백으로 합치면 기사 부제 두 줄이 한 줄로 붙어버린다.
      out.push(`<p>${para.map((l) => inline(l.trim())).join("<br>")}</p>`);
      para = [];
    }
  };
  const closeList = () => {
    if (listType) {
      out.push(`</${listType}>`);
      listType = null;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (/^```/.test(trimmed)) {
      flushPara();
      closeList();
      const lang = trimmed.slice(3).trim();
      const buf = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i].trim())) buf.push(lines[i++]);
      out.push(
        `<pre><code${lang ? ` class="language-${lang}"` : ""}>${escapeHtml(buf.join("\n"))}</code></pre>`
      );
      continue;
    }

    if (trimmed === "") {
      flushPara();
      closeList();
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flushPara();
      closeList();
      out.push("<hr>");
      continue;
    }

    const h = trimmed.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      flushPara();
      closeList();
      const lvl = h[1].length;
      out.push(`<h${lvl}>${inline(h[2].trim())}</h${lvl}>`);
      continue;
    }

    const bq = trimmed.match(/^>\s?(.*)$/);
    if (bq) {
      flushPara();
      closeList();
      out.push(`<blockquote><p>${inline(bq[1])}</p></blockquote>`);
      continue;
    }

    const ul = trimmed.match(/^[-*+]\s+(.*)$/);
    if (ul) {
      flushPara();
      if (listType !== "ul") {
        closeList();
        out.push("<ul>");
        listType = "ul";
      }
      out.push(`<li>${inline(ul[1])}</li>`);
      continue;
    }

    const ol = trimmed.match(/^\d+\.\s+(.*)$/);
    if (ol) {
      flushPara();
      if (listType !== "ol") {
        closeList();
        out.push("<ol>");
        listType = "ol";
      }
      out.push(`<li>${inline(ol[1])}</li>`);
      continue;
    }

    closeList();
    para.push(trimmed);
  }

  flushPara();
  closeList();
  return out.join("\n");
}

// claude/시스템이 정상 글 대신 뱉는 사용량한도·에러 출력의 시그니처.
// 이게 본문으로 그대로 발행돼 사고가 났다(weekly-limit 문구 156건). 발행 전 반드시 걸러낸다.
const NON_ARTICLE_SIGNATURES = [
  /you'?ve hit your .{0,20}limit/i, // "You've hit your weekly limit"
  /\b(usage|weekly|rate)\s+limit\b/i,
  /resets?\b.{0,40}\b(am|pm)\b/i, // "resets Jul 27 at 9pm"
  /I'?ve exhausted/i, // draft #21 사례
  /too many requests|\b429\b/i,
  /API Error|Execution error|Connection closed/i,
  /please run \/login/i,
];

// 이 텍스트가 실제로 발행 가능한 '글'인지 검사한다. { ok, reason }.
// (1) '# 제목' 형식의 마크다운이어야 하고, (2) 사용량한도·시스템 에러 출력이 섞이면 안 된다.
export function assertPublishableArticle(text) {
  const t = String(text || "").trim();
  if (t.length < 200) return { ok: false, reason: `본문이 너무 짧음(${t.length}자)` };
  if (!/^#\s+\S/m.test(t))
    return { ok: false, reason: "'# 제목' 형식의 글이 아님(에러/한도 출력일 가능성)" };
  for (const re of NON_ARTICLE_SIGNATURES) {
    if (re.test(t)) return { ok: false, reason: `발행 금지 시그니처 감지(${re.source})` };
  }
  return { ok: true };
}

// 첫 '# 제목' 줄을 제목으로 떼어내고 나머지를 본문으로 반환.
export function splitTitle(md) {
  const lines = String(md).split("\n");
  const idx = lines.findIndex((l) => /^#\s+/.test(l.trim()));
  if (idx === -1) {
    const first = (lines.find((l) => l.trim()) || "제목 없음").replace(/^#+\s*/, "").trim();
    return { title: first.slice(0, 120), body: String(md).trim() };
  }
  const title = lines[idx].replace(/^#\s+/, "").trim();
  const body = [...lines.slice(0, idx), ...lines.slice(idx + 1)].join("\n").trim();
  return { title, body };
}
