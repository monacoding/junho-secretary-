// 룬워드 검색/필터 순수 함수 테스트 — 초성 검색 포함
import { describe, expect, it } from "vitest";
import {
  chosungOf,
  DEFAULT_RUNEWORD_FILTERS,
  filterRunewords,
  isChosungQuery,
  matchText,
  uniqueBases,
  uniqueSocketCounts,
  type RunewordFilters,
} from "../src/lib/search";
import type { Rune, Runeword } from "../src/types";

const runes: Rune[] = [
  { id: "tal", nameKo: "탈", nameEn: "Tal", level: 17, weaponMod: "", armorMod: "", shieldMod: "", order: 7 },
  { id: "eth", nameKo: "에스", nameEn: "Eth", level: 15, weaponMod: "", armorMod: "", shieldMod: "", order: 5 },
  { id: "ort", nameKo: "오르트", nameEn: "Ort", level: 21, weaponMod: "", armorMod: "", shieldMod: "", order: 9 },
  { id: "thul", nameKo: "툴", nameEn: "Thul", level: 23, weaponMod: "", armorMod: "", shieldMod: "", order: 10 },
  { id: "shael", nameKo: "샤엘", nameEn: "Shael", level: 29, weaponMod: "", armorMod: "", shieldMod: "", order: 13 },
];

const runewords: Runeword[] = [
  {
    id: "enigma",
    nameKo: "수수께끼",
    nameEn: "Enigma",
    runes: ["jah", "ith", "ber"],
    sockets: 3,
    bases: ["갑옷"],
    ladderOnly: false,
    patchAdded: "1.10",
    levelReq: 65,
    mods: ["순간이동", "생명력 +750"],
  },
  {
    id: "spirit",
    nameKo: "정신",
    nameEn: "Spirit",
    runes: ["tal", "thul", "ort", "amn"],
    sockets: 4,
    bases: ["방패"],
    ladderOnly: false,
    patchAdded: "1.09",
    levelReq: 25,
    mods: ["주문 시전 속도 +25%", "생명력 +89~112"],
  },
  {
    id: "stealth",
    nameKo: "은신",
    nameEn: "Stealth",
    runes: ["tal", "eth"],
    sockets: 2,
    bases: ["갑옷"],
    ladderOnly: false,
    patchAdded: "1.09",
    levelReq: 17,
    mods: ["공격 속도 +20%", "히트 리커버리 +20%"],
  },
  {
    id: "grief",
    nameKo: "슬픔",
    nameEn: "Grief",
    runes: ["eth", "tir", "lo", "mal", "ral"],
    sockets: 5,
    bases: ["무기"],
    ladderOnly: true,
    patchAdded: "1.10",
    levelReq: 62,
    mods: ["강화 데미지 +340%"],
  },
];

describe("chosungOf", () => {
  it("한글 음절을 초성으로 치환한다", () => {
    expect(chosungOf("수수께끼")).toBe("ㅅㅅㄲㄲ");
  });

  it("한글이 아닌 문자는 그대로 둔다", () => {
    expect(chosungOf("Enigma")).toBe("Enigma");
  });
});

describe("isChosungQuery", () => {
  it("초성으로만 이루어진 질의를 인식한다", () => {
    expect(isChosungQuery("ㅅㅅㄲㄲ")).toBe(true);
  });

  it("일반 텍스트는 초성 질의가 아니다", () => {
    expect(isChosungQuery("수수께끼")).toBe(false);
    expect(isChosungQuery("")).toBe(false);
  });
});

describe("matchText", () => {
  it("부분 일치를 대소문자 무시하고 찾는다", () => {
    expect(matchText("Enigma", "enig")).toBe(true);
    expect(matchText("수수께끼", "수수")).toBe(true);
  });

  it("초성 질의로 매칭한다", () => {
    expect(matchText("수수께끼", "ㅅㅅㄲㄲ")).toBe(true);
    expect(matchText("수수께끼", "ㅅㅅ")).toBe(true);
    expect(matchText("정신", "ㅅㅅㄲㄲ")).toBe(false);
  });

  it("빈 질의는 항상 매칭한다", () => {
    expect(matchText("아무거나", "")).toBe(true);
  });
});

describe("filterRunewords", () => {
  it("빈 필터는 전체를 반환한다", () => {
    expect(filterRunewords(runewords, runes, DEFAULT_RUNEWORD_FILTERS)).toHaveLength(4);
  });

  it("초성 검색으로 수수께끼를 찾는다", () => {
    const filters: RunewordFilters = { ...DEFAULT_RUNEWORD_FILTERS, query: "ㅅㅅㄲㄲ" };
    const result = filterRunewords(runewords, runes, filters);
    expect(result.map((r) => r.id)).toEqual(["enigma"]);
  });

  it("영문 이름으로 검색한다", () => {
    const filters: RunewordFilters = { ...DEFAULT_RUNEWORD_FILTERS, query: "spirit" };
    expect(filterRunewords(runewords, runes, filters).map((r) => r.id)).toEqual(["spirit"]);
  });

  it("룬 이름으로 검색한다 (샤엘은 어떤 룬워드에도 없어야 빈 결과)", () => {
    const filters: RunewordFilters = { ...DEFAULT_RUNEWORD_FILTERS, query: "샤엘" };
    expect(filterRunewords(runewords, runes, filters)).toHaveLength(0);
  });

  it("룬 이름(에스)으로 은신과 슬픔을 찾는다", () => {
    const filters: RunewordFilters = { ...DEFAULT_RUNEWORD_FILTERS, query: "에스" };
    expect(filterRunewords(runewords, runes, filters).map((r) => r.id).sort()).toEqual([
      "grief",
      "stealth",
    ]);
  });

  it("소켓 수로 필터링한다", () => {
    const filters: RunewordFilters = { ...DEFAULT_RUNEWORD_FILTERS, sockets: 2 };
    expect(filterRunewords(runewords, runes, filters).map((r) => r.id)).toEqual(["stealth"]);
  });

  it("베이스 종류로 필터링한다", () => {
    const filters: RunewordFilters = { ...DEFAULT_RUNEWORD_FILTERS, base: "갑옷" };
    expect(filterRunewords(runewords, runes, filters).map((r) => r.id).sort()).toEqual([
      "enigma",
      "stealth",
    ]);
  });

  it("래더 전용 토글로 필터링한다", () => {
    const filters: RunewordFilters = { ...DEFAULT_RUNEWORD_FILTERS, ladderOnly: true };
    expect(filterRunewords(runewords, runes, filters).map((r) => r.id)).toEqual(["grief"]);
  });

  it("필터 조합(베이스+소켓+텍스트)이 함께 동작한다", () => {
    const filters: RunewordFilters = {
      query: "탈",
      sockets: 2,
      base: "갑옷",
      ladderOnly: false,
    };
    expect(filterRunewords(runewords, runes, filters).map((r) => r.id)).toEqual(["stealth"]);
  });

  it("필터 조합 결과가 없을 수도 있다", () => {
    const filters: RunewordFilters = {
      ...DEFAULT_RUNEWORD_FILTERS,
      base: "무기",
      sockets: 2,
    };
    expect(filterRunewords(runewords, runes, filters)).toHaveLength(0);
  });
});

describe("uniqueSocketCounts / uniqueBases", () => {
  it("소켓 수를 오름차순 중복제거해 반환한다", () => {
    expect(uniqueSocketCounts(runewords)).toEqual([2, 3, 4, 5]);
  });

  it("베이스 종류를 중복제거해 반환한다", () => {
    expect(uniqueBases(runewords).sort()).toEqual(["갑옷", "무기", "방패"]);
  });
});
