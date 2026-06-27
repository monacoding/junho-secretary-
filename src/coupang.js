// 쿠팡 파트너스 Open API 클라이언트 (HMAC 서명 인증).
// 문서: https://developers.coupangcorp.com  /  https://partners.coupang.com (기술센터)
//
// .env:
//   COUPANG_ACCESS_KEY   파트너스 기술센터에서 발급한 Access Key
//   COUPANG_SECRET_KEY   Secret Key
//   COUPANG_SUBID        (선택) 채널/추적용 sub id
//
// ⚠️ 제휴 수익은 본인 파트너스 계정에 귀속됩니다. 키는 비밀로 보관하세요.
import crypto from "node:crypto";
import "./config.js"; // .env 로드

const DOMAIN = "https://api-gateway.coupang.com";
const BASE = "/v2/providers/affiliate_open_api/apis/openapi/v1";

const accessKey = process.env.COUPANG_ACCESS_KEY || "";
const secretKey = process.env.COUPANG_SECRET_KEY || "";
const subId = process.env.COUPANG_SUBID || "";

export function hasCoupangCreds() {
  return Boolean(accessKey && secretKey);
}

// CEA HMAC 인증 헤더 생성. message = signed-date + method + path + query(? 제외).
function authHeader(method, urlpath) {
  const [path, query = ""] = urlpath.split("?");
  const datetime =
    new Date().toISOString().slice(2, 19).replace(/[:-]/g, "") + "Z"; // yyMMddTHHmmssZ
  const message = datetime + method + path + query;
  const signature = crypto.createHmac("sha256", secretKey).update(message).digest("hex");
  return `CEA algorithm=HmacSHA256, access-key=${accessKey}, signed-date=${datetime}, signature=${signature}`;
}

async function call(method, urlpath, body) {
  if (!hasCoupangCreds()) {
    throw new Error("쿠팡 자격증명 없음 (.env 의 COUPANG_ACCESS_KEY / COUPANG_SECRET_KEY).");
  }
  const res = await fetch(DOMAIN + urlpath, {
    method,
    headers: {
      "Content-Type": "application/json;charset=UTF-8",
      Authorization: authHeader(method, urlpath),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || (json.rCode != null && String(json.rCode) !== "0")) {
    throw new Error(`쿠팡 API 오류: ${json.rMessage || res.status} ${JSON.stringify(json).slice(0, 200)}`);
  }
  return json;
}

// 베스트 카테고리 상품 목록. 반환 항목의 productUrl 은 이미 제휴 링크.
export async function bestCategory(categoryId, limit = 20) {
  let path = `${BASE}/products/bestcategories/${categoryId}?limit=${limit}`;
  if (subId) path += `&subId=${encodeURIComponent(subId)}`;
  const json = await call("GET", path);
  return json.data || [];
}

// 골드박스(오늘의 특가).
export async function goldbox() {
  const json = await call("GET", `${BASE}/products/goldbox`);
  return json.data || [];
}

// 키워드 검색.
export async function search(keyword, limit = 20) {
  let path = `${BASE}/products/search?keyword=${encodeURIComponent(keyword)}&limit=${limit}`;
  if (subId) path += `&subId=${encodeURIComponent(subId)}`;
  const json = await call("GET", path);
  return json.data?.productData || json.data || [];
}

// 임의의 쿠팡 상품 URL → 제휴 딥링크로 변환.
export async function deeplink(urls) {
  const json = await call("POST", `${BASE}/deeplink`, {
    coupangUrls: Array.isArray(urls) ? urls : [urls],
    ...(subId ? { subId } : {}),
  });
  return json.data || [];
}

// 쿠팡 카테고리 ID ↔ 이름 (로테이션/표시용).
export const CATEGORIES = {
  1001: "여성패션",
  1002: "남성패션",
  1003: "베이비패션",
  1004: "뷰티",
  1005: "출산/유아동",
  1006: "식품",
  1007: "주방용품",
  1008: "생활용품",
  1009: "홈인테리어",
  1010: "가전디지털",
  1011: "스포츠/레저",
  1012: "자동차용품",
  1013: "도서/음반/DVD",
  1014: "완구/취미",
  1015: "문구/오피스",
  1016: "반려동물용품",
  1017: "헬스/건강식품",
};
