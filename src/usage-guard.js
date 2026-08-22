// LLM 사용량(토큰/크레딧) 소진을 감지하고, 소진 상태면 발행을 막는 공통 가드.
//   detail.press 발행 진입점(기사·쿠팡·뉴스룸)에서 공유한다.
//   - detectUsageLimit(...texts): CLI 출력에 "사용량 한도" 신호가 있는지 판별
//   - noteUsageLimit(resetAtMs): 소진 사실을 파일에 기록(재개 시각까지 잠금)
//   - publishBlock(): 지금 발행이 막혀 있는지 { blocked, until } 로 반환
import { existsSync, readFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./config.js";
import { atomicWriteJson } from "./util.js";

const LOCK_FILE = join(ROOT, "data", "usage-limit.json");
// 재개 시각을 못 읽었을 때 기본 잠금 시간(구독 사용량은 보통 5시간 창).
const DEFAULT_COOLDOWN_MS = Number(process.env.USAGE_LIMIT_COOLDOWN_MS || 5 * 60 * 60 * 1000);

// CLI/구독이 사용량 한도에 걸렸을 때 뱉는 문구들. (일시적 429 과부하와는 구분 — 그건 재시도 대상)
const LIMIT_PATTERNS = [
  /Claude(?:\s+AI)?\s+usage limit reached/i,
  /usage limit reached/i,
  /reached your usage limit/i,
  /\b5-?hour limit reached/i,
  /your limit will reset/i,
  /limit will reset at/i,
  /사용(?:량)?\s*한도(?:에)?\s*(?:도달|초과)/,
  /insufficient.?quota/i,
  /credit(?:s)? (?:exhausted|exceeded|depleted)/i,
  /out of credits/i,
  /spending limit/i,
];

// 여러 텍스트(stdout/stderr/error)를 합쳐 사용량 한도 신호를 찾는다.
// 반환: { limited, resetAt }  — resetAt 은 파싱되면 epoch(ms), 아니면 null.
export function detectUsageLimit(...texts) {
  const blob = texts.filter(Boolean).join("\n");
  if (!blob) return { limited: false, resetAt: null };
  const hit = LIMIT_PATTERNS.some((re) => re.test(blob));
  if (!hit) return { limited: false, resetAt: null };
  return { limited: true, resetAt: parseResetAt(blob) };
}

// "...reached|1730000000" 형태의 epoch(초/밀리초)를 재개 시각으로 파싱.
function parseResetAt(blob) {
  const m = blob.match(/reached\s*\|\s*(\d{10,13})/i) || blob.match(/\breset[^0-9]{0,20}(\d{10,13})\b/i);
  if (!m) return null;
  const n = Number(m[1]);
  if (!Number.isFinite(n)) return null;
  return String(m[1]).length <= 10 ? n * 1000 : n; // 10자리=초 → ms
}

// 사용량 소진을 기록해 그 시각까지 발행을 잠근다.
export function noteUsageLimit(resetAtMs = null) {
  const blockedUntil = Number.isFinite(resetAtMs) && resetAtMs > Date.now() ? resetAtMs : Date.now() + DEFAULT_COOLDOWN_MS;
  mkdirSync(join(ROOT, "data"), { recursive: true });
  atomicWriteJson(LOCK_FILE, { blockedUntil, at: new Date().toISOString() });
  return blockedUntil;
}

// 지금 발행이 막혀 있나? { blocked, until }. 잠금이 지났으면 자동 해제(막힘 아님).
export function publishBlock() {
  if (!existsSync(LOCK_FILE)) return { blocked: false, until: null };
  let data;
  try { data = JSON.parse(readFileSync(LOCK_FILE, "utf8")); } catch { return { blocked: false, until: null }; }
  const until = Number(data?.blockedUntil);
  if (!Number.isFinite(until) || until <= Date.now()) return { blocked: false, until: null };
  return { blocked: true, until };
}

// 발행 진입점에서 쓸 표준 차단 결과. runClaude 결과를 넘기면 이번 실행의 소진도 감지·기록한다.
// 반환: 막혔으면 { ok:false, blocked:true, error }, 아니면 null.
export function guardPublish(claudeResult = null) {
  if (claudeResult) {
    const d = detectUsageLimit(claudeResult.out, claudeResult.err, claudeResult.error);
    if (d.limited) noteUsageLimit(d.resetAt);
  }
  const b = publishBlock();
  if (!b.blocked) return null;
  const kst = new Date(b.until).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" });
  return {
    ok: false,
    blocked: true,
    error: `LLM 사용량 소진 — 발행 중단. 재개 예정 ${kst}`,
  };
}
