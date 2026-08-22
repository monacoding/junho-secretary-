// 공용 디스크 캐시 — 규격/기술문서 조회 결과를 원자적으로 저장(반복 질의 즉답·오프라인).
// data/ 아래 JSON. JUNHO_DATA_DIR 로 override(테스트 격리). 외부 의존성 0.
import { mkdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./config.js";
import { atomicWriteJson } from "./util.js";

export function cacheDir() {
  return process.env.JUNHO_DATA_DIR || join(ROOT, "data");
}
export function cachePath(name) {
  return join(cacheDir(), name);
}
// 없거나 깨졌으면 {} (store.readFeed 관례).
export function readCache(name) {
  const p = cachePath(name);
  if (!existsSync(p)) return {};
  try { return JSON.parse(readFileSync(p, "utf8")); } catch { return {}; }
}
// 원자적 쓰기(tmp→rename).
export function writeCache(name, obj) {
  const dir = cacheDir();
  mkdirSync(dir, { recursive: true });
  const p = cachePath(name);
  atomicWriteJson(p, obj);
  return obj;
}
// asOf(YYYY-MM-DD) 기준 최신 max개만 유지. 반환: 정리된 객체.
export function pruneCache(obj, max = 200) {
  const keys = Object.keys(obj);
  if (keys.length <= max) return obj;
  keys.sort((a, b) => String(obj[b]?.asOf || "").localeCompare(String(obj[a]?.asOf || "")));
  const out = {};
  for (const k of keys.slice(0, max)) out[k] = obj[k];
  return out;
}
