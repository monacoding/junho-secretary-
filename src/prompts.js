// 페르소나/글 규칙 로더.
// 글의 규칙·페르소나는 persona.md(없으면 persona.example.md)에서 읽어 프롬프트에 주입한다.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./config.js";

// persona.md → persona.example.md 순으로 읽어 페르소나/규칙 텍스트를 반환.
export function loadPersona() {
  const candidates = [
    process.env.PERSONA_FILE,
    join(ROOT, "persona.md"),
    join(ROOT, "persona.example.md"),
  ];
  for (const p of candidates) {
    if (!p) continue;
    try {
      const t = readFileSync(p, "utf8").trim();
      if (t) return t;
    } catch {
      /* 다음 후보로 */
    }
  }
  return "";
}

// 생성기(fanbot/autobot)에서 프롬프트 맨 앞에 붙일 페르소나 블록.
export function personaBlock() {
  const persona = loadPersona();
  return persona ? `[페르소나/글 규칙 — 반드시 따를 것]\n${persona}\n` : "";
}
