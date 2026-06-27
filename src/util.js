// 게시 모듈 공용 유틸.
import { readFileSync } from "node:fs";

// 인자가 "@경로" 면 파일을 읽고, 아니면 그대로 텍스트로 사용.
// (긴 글을 쉘 인자로 넘길 때 생기는 이스케이프 문제를 피하려고 파일 방식을 권장)
export function readContentArg(arg) {
  if (!arg) return "";
  if (arg.startsWith("@")) return readFileSync(arg.slice(1), "utf8").trim();
  return arg;
}
