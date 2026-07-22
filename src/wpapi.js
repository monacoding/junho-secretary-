// 통합 WordPress REST 클라이언트.
// 두 가지 인증/엔드포인트를 모두 지원한다(환경변수로 자동 선택):
//
//  (A) WordPress.com — 모든 플랜에서 동작. OAuth Bearer 토큰 사용.
//      .env: WPCOM_TOKEN=<액세스 토큰>   WORDPRESS_SITE=detail.press
//      → https://public-api.wordpress.com/wp/v2/sites/<site>/...
//
//  (B) 자체 호스팅 / WordPress.com Business(풀 wp-admin) — 애플리케이션 비밀번호(Basic).
//      .env: WORDPRESS_BASE_URL=https://detail.press
//            WORDPRESS_USERNAME=<아이디>  WORDPRESS_APP_PASSWORD=<앱 비번>
//      → https://detail.press/wp-json/wp/v2/...
import "./config.js"; // .env 로드
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./config.js";

const env = process.env;

// 주소창 #access_token=... 에서 복사하면 토큰에 %2F 같은 URL 인코딩이 섞일 수 있다.
// 안전하게 디코드(깨진 시퀀스면 원본 유지)하고 양끝 공백/따옴표를 제거한다.
function cleanToken(raw) {
  if (!raw) return raw;
  let t = raw.trim().replace(/^["']|["']$/g, "");
  try {
    t = decodeURIComponent(t);
  } catch {
    /* 유효한 % 시퀀스가 아니면 원본 사용 */
  }
  return t;
}

// WPCOM_TOKEN 은 .env 파일이 항상 최신 진실원본이다.
// 장수 프로세스(텔레그램 봇)가 옛 토큰을 process.env 로 물려주면 갱신된 .env 를 이겨버려
// "토큰 갱신했는데도 계속 401" 사고가 반복됐다(2026-07). 그래서 이 키만 파일을 우선한다.
function freshWpcomToken() {
  try {
    const line = readFileSync(join(ROOT, ".env"), "utf8").split("\n")
      .map((l) => l.trim()).find((l) => l.startsWith("WPCOM_TOKEN="));
    const v = line?.slice("WPCOM_TOKEN=".length).trim();
    if (v) return v;
  } catch { /* .env 없으면 환경변수로 */ }
  return env.WPCOM_TOKEN;
}

function buildClient() {
  const token = cleanToken(freshWpcomToken());
  // 도메인만 필요. https:// 나 경로/슬래시가 붙어 와도 안전하게 도메인만 추출.
  const site = (env.WORDPRESS_SITE || env.WORDPRESS_BASE_URL || "")
    .trim()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");

  if (token && site) {
    return {
      mode: "wpcom",
      site,
      base: `https://public-api.wordpress.com/wp/v2/sites/${site}`,
      v1: `https://public-api.wordpress.com/rest/v1.1/sites/${site}`,
      headers: { Authorization: `Bearer ${token}` },
      label: `WordPress.com(${site}) · OAuth 토큰`,
    };
  }

  const baseUrl = (env.WORDPRESS_BASE_URL || "").replace(/\/$/, "");
  const user = env.WORDPRESS_USERNAME;
  const pass = env.WORDPRESS_APP_PASSWORD;
  if (baseUrl && user && pass) {
    return {
      mode: "basic",
      base: `${baseUrl}/wp-json/wp/v2`,
      headers: { Authorization: "Basic " + Buffer.from(`${user}:${pass}`).toString("base64") },
      label: `${baseUrl} · 애플리케이션 비밀번호`,
    };
  }

  return null;
}

export const client = buildClient();

export function hasClient() {
  return Boolean(client);
}

// REST 호출. path 는 "/posts" 처럼 선두 슬래시 포함.
export async function wp(method, path, body) {
  if (!client) {
    throw new Error(
      "WordPress 자격증명이 없습니다. .env 에 (WPCOM_TOKEN + WORDPRESS_SITE) 또는 " +
        "(WORDPRESS_BASE_URL + WORDPRESS_USERNAME + WORDPRESS_APP_PASSWORD) 를 설정하세요."
    );
  }
  const res = await fetch(`${client.base}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...client.headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = json?.message || `${res.status} ${res.statusText}`;
    const err = new Error(msg);
    err.status = res.status;
    err.code = json?.code;
    throw err;
  }
  return json;
}

// 카테고리 아카이브의 진짜 주소를 사이트에 직접 물어본다.
//
// REST 가 주는 slug/link 를 못 믿는 사고가 있었다(2026-07). 한글 이름으로 만든 카테고리의
// link 가 이름을 퍼센트인코딩한 주소(/category/%ec%a1%b0.../)로 오는데 그 주소는 404 고,
// 사이트가 실제로 여는 건 영문 슬러그(/category/shipbuilding/) 였다. 홈이 link 를 그대로
// 믿는 바람에 카테고리 링크 5개가 전부 404 였다.
// ?cat=<id> 는 WP 가 정식 아카이브 주소로 301 해 주니 이게 유일하게 확실한 출처다.
export async function resolveCategoryLinks(cats = [], site = client?.site) {
  const host = String(site || "").replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  if (!host || !Array.isArray(cats)) return cats;
  return Promise.all(
    cats.map(async (c) => {
      if (!c?.id) return c;
      try {
        const res = await fetch(`https://${host}/?cat=${c.id}`, { redirect: "manual" });
        const loc = res.headers.get("location");
        // /category/ 로 가는 리다이렉트만 채택. 그 밖(로그인·홈 등)이면 원래 link 를 둔다.
        if (loc && loc.includes("/category/")) {
          return { ...c, link: loc.replace(/^http:/, "https:") };
        }
      } catch { /* 네트워크가 안 되면 REST 가 준 link 로 간다 */ }
      return c;
    }),
  );
}

// 같은 이름의 카테고리가 있으면 재사용, 없으면 생성하여 ID 반환.
export async function ensureCategory(name) {
  const found = await wp("GET", `/categories?search=${encodeURIComponent(name)}`).catch(() => []);
  const hit = Array.isArray(found) ? found.find((c) => c.name === name) : null;
  if (hit) return hit.id;
  const created = await wp("POST", "/categories", { name });
  return created.id;
}

export async function createPage({ title, content, status = "publish" }) {
  return wp("POST", "/pages", { title, content, status });
}

export async function createPost({
  title,
  content,
  status = "publish",
  categories = [],
  featuredMedia,
  excerpt,
} = {}) {
  return wp("POST", "/posts", {
    title,
    content,
    status,
    ...(categories.length ? { categories } : {}),
    ...(featuredMedia ? { featured_media: featuredMedia } : {}),
    // 발췌문을 안 주면 WP 가 본문 앞부분을 잘라 쓴다. 쿠팡 글은 첫 문단이 전부 대가성 고지문이라
    // 홈 카드가 전부 같은 문장으로 도배됐다(실측) — 호출자가 실제 도입부를 넘길 수 있게 한다.
    ...(excerpt ? { excerpt } : {}),
  });
}

// 이미지(바이너리)를 미디어 라이브러리에 업로드. 반환: { id, url }
export async function uploadMedia({ buffer, filename = "image.jpg", mimeType = "image/jpeg" }) {
  if (!client) throw new Error("WordPress 자격증명이 없습니다.");
  const res = await fetch(`${client.base}/media`, {
    method: "POST",
    headers: {
      ...client.headers,
      "Content-Type": mimeType,
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
    body: buffer,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.message || `미디어 업로드 실패 (${res.status})`);
  return { id: json.id, url: json.source_url };
}

// 사이트 제목/태그라인/정적 첫 페이지 설정(플랜에 따라 일부 막힐 수 있어 호출자가 try/catch).
export async function updateSettings(payload) {
  return wp("POST", "/settings", payload);
}

// 사이트 전역 "추가 CSS" 주입(WordPress.com 전용). 본문 <style> 은 sanitize 로
// 제거되므로, 홈 디자인 CSS 는 여기로 넣어야 살아남는다.
//
// ⚠️ add_to_existing 을 false 로 바꾸지 말 것.
//    이건 "이전 커스텀 CSS 에 덧붙일지" 플래그가 아니라 Jetpack Custom CSS 의
//    "테마 CSS 를 대체할지"(Replace theme's CSS) 토글이다.
//    false = 테마 스타일시트를 아예 로드하지 않음 → 헤더·네비·타이포까지 통째로 붕괴한다.
//    css 파라미터는 매 호출마다 저장된 커스텀 CSS 를 "교체"하므로 누적되지 않는다.
//    (실측: csrev=5, 즉 5번 저장된 시점의 저장본에 우리 규칙이 정확히 한 벌만 존재)
export async function setCustomCss(css) {
  return wpcom("POST", "/customcss", { css, add_to_existing: true });
}

// 현재 저장된 추가 CSS 조회 — 덮어쓰기 전 백업/비교용.
export async function getCustomCss() {
  return wpcom("GET", "/customcss");
}

// WordPress.com 전용 REST v1.1 호출 (공개 전환·테마 변경 등).
export async function wpcom(method, path, body) {
  if (!client || client.mode !== "wpcom") {
    throw new Error("WordPress.com(토큰 인증) 전용 기능입니다.");
  }
  const res = await fetch(`${client.v1}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...client.headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json?.error) {
    throw new Error(json?.message || json?.error || `${res.status} ${res.statusText}`);
  }
  return json;
}
