// 룬 등급표/큐브/크래프팅/브레이크포인트 그룹핑 순수 함수 테스트
import { describe, expect, it } from "vitest";
import {
  CRAFT_TYPE_ORDER,
  CUBE_CATEGORY_ORDER,
  findBreakpointTables,
  groupCraftsByType,
  groupCubeRecipesByCategory,
  sortRunesByOrder,
  statsForClass,
  uniqueClasses,
} from "../src/lib/group";
import type {
  BreakpointTable,
  CraftRecipe,
  CubeRecipe,
  Rune,
} from "../src/types";

const runes: Rune[] = [
  { id: "ort", nameKo: "오르트", nameEn: "Ort", level: 21, weaponMod: "", armorMod: "", shieldMod: "", order: 9 },
  { id: "el", nameKo: "엘", nameEn: "El", level: 11, weaponMod: "", armorMod: "", shieldMod: "", order: 1 },
  { id: "tal", nameKo: "탈", nameEn: "Tal", level: 17, weaponMod: "", armorMod: "", shieldMod: "", order: 7 },
];

describe("sortRunesByOrder", () => {
  it("order 오름차순으로 정렬한다", () => {
    expect(sortRunesByOrder(runes).map((r) => r.id)).toEqual(["el", "tal", "ort"]);
  });

  it("원본 배열을 변경하지 않는다", () => {
    const original = [...runes];
    sortRunesByOrder(runes);
    expect(runes).toEqual(original);
  });
});

const cubeRecipes: CubeRecipe[] = [
  { id: "c1", category: "misc", inputs: ["a"], output: "b" },
  { id: "c2", category: "rune", inputs: ["a"], output: "b" },
  { id: "c3", category: "rune", inputs: ["a"], output: "b" },
];

describe("groupCubeRecipesByCategory", () => {
  it("고정 카테고리 순서(rune 먼저)로 그룹핑한다", () => {
    const groups = groupCubeRecipesByCategory(cubeRecipes);
    expect(groups.map((g) => g.category)).toEqual(["rune", "misc"]);
    expect(groups[0].recipes).toHaveLength(2);
  });

  it("빈 카테고리는 결과에서 제외한다", () => {
    const groups = groupCubeRecipesByCategory(cubeRecipes);
    expect(groups.some((g) => g.category === "gem")).toBe(false);
  });

  it("전체 카테고리 순서 상수를 참조로 노출한다", () => {
    expect(CUBE_CATEGORY_ORDER).toContain("uber");
  });
});

const crafts: CraftRecipe[] = [
  { id: "cr1", type: "caster", slot: "반지", base: "반지", rune: "amn", gem: "최상급 자수정", fixedMods: [] },
  { id: "cr2", type: "blood", slot: "장갑", base: "장갑", rune: "nef", gem: "최상급 루비", fixedMods: [] },
];

describe("groupCraftsByType", () => {
  it("고정 계열 순서(blood 먼저)로 그룹핑한다", () => {
    const groups = groupCraftsByType(crafts);
    expect(groups.map((g) => g.type)).toEqual(["blood", "caster"]);
  });

  it("전체 계열 순서 상수를 참조로 노출한다", () => {
    expect(CRAFT_TYPE_ORDER).toEqual(["blood", "caster", "safety", "hitpower"]);
  });
});

const breakpointTables: BreakpointTable[] = [
  { class: "드루이드", form: "인간", stat: "fcr", frames: [{ frame: 18, value: 0 }] },
  { class: "드루이드", form: "늑대인간", stat: "fcr", frames: [{ frame: 16, value: 0 }] },
  { class: "드루이드", form: "인간", stat: "fhr", frames: [{ frame: 9, value: 0 }] },
  { class: "바바리안", stat: "fcr", frames: [{ frame: 13, value: 0 }] },
];

describe("uniqueClasses", () => {
  it("중복 없이 등장 순서대로 직업 목록을 만든다", () => {
    expect(uniqueClasses(breakpointTables)).toEqual(["드루이드", "바바리안"]);
  });
});

describe("findBreakpointTables", () => {
  it("직업+스탯이 일치하는 표를 전부 반환한다(폼별 다중)", () => {
    const found = findBreakpointTables(breakpointTables, "드루이드", "fcr");
    expect(found.map((t) => t.form)).toEqual(["인간", "늑대인간"]);
  });

  it("일치하는 표가 없으면 빈 배열을 반환한다", () => {
    expect(findBreakpointTables(breakpointTables, "바바리안", "fbr")).toEqual([]);
  });
});

describe("statsForClass", () => {
  it("해당 직업이 보유한 스탯만 fcr/fhr/fbr 순서로 반환한다", () => {
    expect(statsForClass(breakpointTables, "드루이드")).toEqual(["fcr", "fhr"]);
  });

  it("직업이 데이터에 없으면 빈 배열을 반환한다", () => {
    expect(statsForClass(breakpointTables, "없는직업")).toEqual([]);
  });
});
