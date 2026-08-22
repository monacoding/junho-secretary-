// 룬워드 탭 검색/필터 순수 함수 — 한글 초성 검색 포함, UI와 분리해 단독 테스트 가능
import type { Rune, Runeword } from "../types";

const HANGUL_BASE = 0xac00;
const HANGUL_LAST = 0xd7a3;
const JUNGSUNG_COUNT = 21;
const JONGSUNG_COUNT = 28;

const CHOSUNG_LIST = [
  "ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ",
  "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
];
const CHOSUNG_SET = new Set(CHOSUNG_LIST);

/** 문자열에서 한글 음절만 초성으로 치환하고, 나머지 문자는 그대로 둔다 */
export function chosungOf(text: string): string {
  let result = "";
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (code >= HANGUL_BASE && code <= HANGUL_LAST) {
      const chosungIndex = Math.floor(
        (code - HANGUL_BASE) / (JUNGSUNG_COUNT * JONGSUNG_COUNT),
      );
      result += CHOSUNG_LIST[chosungIndex];
    } else {
      result += ch;
    }
  }
  return result;
}

/** 질의문이 초성으로만 이루어져 있는지 (예: "ㅅㅅㄲㄲ") */
export function isChosungQuery(query: string): boolean {
  if (query.length === 0) return false;
  return [...query].every((ch) => CHOSUNG_SET.has(ch));
}

/** 일반 부분일치 + 초성 검색을 함께 지원하는 텍스트 매칭 */
export function matchText(target: string, query: string): boolean {
  const q = query.trim();
  if (q === "") return true;
  if (target.toLowerCase().includes(q.toLowerCase())) return true;
  if (isChosungQuery(q)) return chosungOf(target).includes(q);
  return false;
}

export interface RunewordFilters {
  query: string;
  sockets: number | null;
  base: string | null;
  ladderOnly: boolean;
}

export const DEFAULT_RUNEWORD_FILTERS: RunewordFilters = {
  query: "",
  sockets: null,
  base: null,
  ladderOnly: false,
};

/** 룬워드 이름(한/영) 또는 구성 룬 이름(한/영)에 질의문이 매칭되는지 */
function runewordTextMatches(
  runeword: Runeword,
  runeById: Map<string, Rune>,
  query: string,
): boolean {
  if (query.trim() === "") return true;
  if (matchText(runeword.nameKo, query) || matchText(runeword.nameEn, query)) {
    return true;
  }
  return runeword.runes.some((runeId) => {
    const rune = runeById.get(runeId);
    if (!rune) return false;
    return matchText(rune.nameKo, query) || matchText(rune.nameEn, query);
  });
}

export function filterRunewords(
  runewords: Runeword[],
  runes: Rune[],
  filters: RunewordFilters,
): Runeword[] {
  const runeById = new Map(runes.map((r) => [r.id, r]));
  return runewords.filter((rw) => {
    if (filters.sockets != null && rw.sockets !== filters.sockets) return false;
    if (filters.base != null && !rw.bases.includes(filters.base)) return false;
    if (filters.ladderOnly && !rw.ladderOnly) return false;
    if (!runewordTextMatches(rw, runeById, filters.query)) return false;
    return true;
  });
}

/** 필터 드롭다운용 소켓 수 옵션 (오름차순, 중복 제거) */
export function uniqueSocketCounts(runewords: Runeword[]): number[] {
  return [...new Set(runewords.map((rw) => rw.sockets))].sort((a, b) => a - b);
}

/** 필터 드롭다운용 베이스 옵션 (가나다/알파벳 순, 중복 제거) */
export function uniqueBases(runewords: Runeword[]): string[] {
  return [...new Set(runewords.flatMap((rw) => rw.bases))].sort((a, b) =>
    a.localeCompare(b, "ko"),
  );
}
