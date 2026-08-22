// 게시 모듈 공용 유틸.
import { readFileSync, writeFileSync, renameSync } from "node:fs";

// 지연 프로미스. (여러 모듈이 각자 정의하던 것을 통합)
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 원자적 파일 쓰기 — tmp 에 쓴 뒤 rename 으로 교체(중단 시 원본 보존).
export function atomicWrite(path, body) {
  const tmp = path + ".tmp";
  writeFileSync(tmp, body, "utf8");
  renameSync(tmp, path);
}

// 원자적 JSON 쓰기(들여쓰기 2 + 끝 개행). 다수 모듈의 tmp+rename 복붙을 대체.
export function atomicWriteJson(path, obj, { trailingNewline = false } = {}) {
  atomicWrite(path, JSON.stringify(obj, null, 2) + (trailingNewline ? "\n" : ""));
}

// 인자가 "@경로" 면 파일을 읽고, 아니면 그대로 텍스트로 사용.
// (긴 글을 쉘 인자로 넘길 때 생기는 이스케이프 문제를 피하려고 파일 방식을 권장)
export function readContentArg(arg) {
  if (!arg) return "";
  if (arg.startsWith("@")) return readFileSync(arg.slice(1), "utf8").trim();
  return arg;
}
