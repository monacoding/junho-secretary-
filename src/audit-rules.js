// 감사 루프가 학습한 제작 규칙을 읽어 프롬프트에 넣을 블록으로 만든다.
// content-audit.js 가 쓰기, 제작 쪽(coupang-post/coupang-bot)이 읽기 — 양쪽이 서로를 import 하면
// 순환이 되므로 읽기만 여기로 분리했다.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./config.js";

export const RULES_FILE = join(process.env.AUDIT_DIR || join(ROOT, "secretary", "audit"), "RULES.md");

// 프롬프트에 붙일 규칙 블록. 규칙이 없으면 빈 문자열(프롬프트에서 filter(Boolean) 으로 사라진다).
export function auditRules() {
  if (!existsSync(RULES_FILE)) return "";
  const lines = readFileSync(RULES_FILE, "utf8")
    .split("\n")
    .filter((l) => l.startsWith("- <!--"))
    .map((l) => "- " + l.replace(/^-\s*<!--[^>]*-->\s*/, "").replace(/\s*\(근거:[^)]*\)\s*$/, ""));
  if (!lines.length) return "";
  return ["", "⚠️ 과거 발행물 감사에서 반복 확인된 결함이다. 아래는 반드시 지켜라:", ...lines].join("\n");
}
