// 아이템 사전 인덱스(빌드/검색/필터) 테스트 — 초성 검색, 카테고리 필터, 실데이터셋 검색 성능(100ms 이내)
import { describe, expect, it } from "vitest";
import {
  buildItemIndex,
  categoriesForKind,
  categoryLabel,
  DEFAULT_ITEM_FILTERS,
  filterItemIndex,
  searchItemIndex,
  type ItemFilters,
} from "../src/lib/index";
import type { SetItem, UniqueItem } from "../src/types";
import uniquesData from "../data/uniques.json";
import setsData from "../data/sets.json";

const sampleUniques: UniqueItem[] = [
  {
    id: "the-gnasher",
    nameKo: "더 내셔",
    nameEn: "The Gnasher",
    base: "핸드액스",
    qlvl: 7,
    levelReq: 5,
    category: "axes",
    mods: ["힘 +8"],
  },
  {
    id: "nagelring",
    nameKo: "네이글링",
    nameEn: "Nagelring",
    base: "링",
    qlvl: 3,
    levelReq: 3,
    category: "rings",
    mods: ["마법 아이템 발견 확률 +15%"],
  },
];

const sampleSetItems: SetItem[] = [
  {
    id: "aldurs-advance",
    nameKo: "알더의 어드벤스",
    nameEn: "Aldur's Advance",
    setId: "aldurs-watchtower",
    base: "배틀부츠",
    qlvl: 29,
    levelReq: 45,
    category: "boots",
    mods: ["이동 속도 +40%"],
    partialBonuses: [{ piecesRequired: 2, mods: ["민첩 +15"] }],
  },
];

describe("categoryLabel", () => {
  it("정의된 카테고리는 한글 라벨을 반환한다", () => {
    expect(categoryLabel("axes")).toBe("도끼");
    expect(categoryLabel("boots")).toBe("부츠");
  });

  it("정의되지 않은 카테고리는 코드를 그대로 반환한다", () => {
    expect(categoryLabel("unknown-cat")).toBe("unknown-cat");
  });
});

describe("buildItemIndex", () => {
  const index = buildItemIndex(sampleUniques, sampleSetItems);

  it("유니크+세트아이템을 합쳐 인덱스를 만든다", () => {
    expect(index).toHaveLength(3);
  });

  it("각 항목에 kind와 사전 계산된 검색 필드를 부여한다", () => {
    const entry = index.find((e) => e.item.id === "the-gnasher")!;
    expect(entry.kind).toBe("unique");
    expect(entry.searchText).toBe("더 내셔 the gnasher 핸드액스");
    expect(entry.chosungText).toBe("ㄷ ㄴㅅ ㅎㄷㅇㅅ");
  });

  it("세트아이템은 kind가 set이다", () => {
    const entry = index.find((e) => e.item.id === "aldurs-advance")!;
    expect(entry.kind).toBe("set");
  });
});

describe("searchItemIndex", () => {
  const index = buildItemIndex(sampleUniques, sampleSetItems);

  it("빈 질의는 전체를 반환한다", () => {
    expect(searchItemIndex(index, "")).toHaveLength(3);
  });

  it("영문 부분일치로 검색한다", () => {
    expect(searchItemIndex(index, "gnasher").map((e) => e.item.id)).toEqual([
      "the-gnasher",
    ]);
  });

  it("한글 부분일치로 검색한다", () => {
    expect(searchItemIndex(index, "네이글").map((e) => e.item.id)).toEqual([
      "nagelring",
    ]);
  });

  it("초성 검색으로 매칭한다 (공백 없는 이름)", () => {
    expect(searchItemIndex(index, "ㄴㅇㄱㄹ").map((e) => e.item.id)).toEqual([
      "nagelring",
    ]);
  });
});

describe("filterItemIndex", () => {
  const index = buildItemIndex(sampleUniques, sampleSetItems);

  it("기본 필터(유니크)는 유니크만 반환한다", () => {
    expect(
      filterItemIndex(index, DEFAULT_ITEM_FILTERS).map((e) => e.item.id).sort(),
    ).toEqual(["nagelring", "the-gnasher"]);
  });

  it("종류를 세트로 바꾸면 세트아이템만 반환한다", () => {
    const filters: ItemFilters = { ...DEFAULT_ITEM_FILTERS, kind: "set" };
    expect(filterItemIndex(index, filters).map((e) => e.item.id)).toEqual([
      "aldurs-advance",
    ]);
  });

  it("종류+카테고리+검색어를 함께 적용한다", () => {
    const filters: ItemFilters = {
      kind: "unique",
      category: "rings",
      query: "네이글",
    };
    expect(filterItemIndex(index, filters).map((e) => e.item.id)).toEqual([
      "nagelring",
    ]);
  });

  it("카테고리가 맞지 않으면 빈 결과를 반환한다", () => {
    const filters: ItemFilters = {
      kind: "unique",
      category: "boots",
      query: "",
    };
    expect(filterItemIndex(index, filters)).toHaveLength(0);
  });
});

describe("categoriesForKind", () => {
  const index = buildItemIndex(sampleUniques, sampleSetItems);

  it("해당 종류에 실제 존재하는 카테고리만, 한글 라벨 가나다순으로 반환한다", () => {
    expect(categoriesForKind(index, "unique")).toEqual(["axes", "rings"]);
    expect(categoriesForKind(index, "set")).toEqual(["boots"]);
  });
});

describe("성능: 실제 데이터셋 검색 100ms 이내", () => {
  const uniques = uniquesData as UniqueItem[];
  const { setItems } = setsData as { setItems: SetItem[] };

  it("유니크 424종 + 세트아이템 140건 전체 인덱스에서 반복 검색이 100ms 이내로 끝난다", () => {
    const fullIndex = buildItemIndex(uniques, setItems);
    const start = performance.now();
    for (let i = 0; i < 50; i++) {
      searchItemIndex(fullIndex, "ㅇㅂㄹ");
      searchItemIndex(fullIndex, "sword");
      filterItemIndex(fullIndex, { kind: "set", category: "boots", query: "부츠" });
      filterItemIndex(fullIndex, { kind: "unique", category: null, query: "" });
    }
    const elapsed = performance.now() - start;
    expect(elapsed).toBeLessThan(100);
  });
});
