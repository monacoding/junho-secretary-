// 아이템(유니크/세트) 탭 전용 사전 인덱스 — 이름/베이스의 소문자·초성 필드를 빌드 시점에 미리 계산해 매 키 입력마다 재계산하지 않는다
import type { SetItem, UniqueItem } from "../types";
import { chosungOf, isChosungQuery } from "./search";

export type ItemKind = "unique" | "set";

export type BrowsableItem = UniqueItem | SetItem;

export interface IndexedItem {
  kind: ItemKind;
  item: BrowsableItem;
  searchText: string;
  chosungText: string;
}

/** raw-data의 세분류 category 코드 → 한글 라벨 (uniques.json/sets.json에 등장하는 33종 전량) */
export const CATEGORY_LABELS: Record<string, string> = {
  amazo: "아마존 전용무기",
  amule: "아뮬렛",
  armor: "갑옷",
  assas: "어쌔신 전용무기",
  axes: "도끼",
  barbh: "바바리안 전용 투구",
  belts: "벨트",
  boots: "부츠",
  bows: "활",
  charm: "참",
  circl: "서클릿",
  daggs: "대거",
  druid: "드루이드 전용 펠트",
  glove: "장갑",
  helms: "투구",
  javel: "재벌린",
  jewel: "주얼",
  maces: "메이스",
  misc: "기타",
  necro: "네크로맨서 전용 헤드",
  palad: "팔라딘 전용 방패",
  poles: "폴암",
  rings: "반지",
  scept: "셉터",
  shlds: "방패",
  sorce: "소서리스 전용 오브",
  spear: "스피어",
  stave: "스태프",
  sword: "검",
  throw: "투척무기",
  wands: "완드",
  warlo: "주술서",
  xbows: "석궁",
};

/** 라벨이 없는 카테고리 코드는 코드 자체를 그대로 보여준다 */
export function categoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}

function toIndexedItem(kind: ItemKind, item: BrowsableItem): IndexedItem {
  return {
    kind,
    item,
    searchText: `${item.nameKo} ${item.nameEn} ${item.base}`.toLowerCase(),
    chosungText: chosungOf(`${item.nameKo} ${item.base}`),
  };
}

/** 유니크+세트아이템을 검색용 사전 인덱스로 변환 */
export function buildItemIndex(
  uniques: UniqueItem[],
  setItems: SetItem[],
): IndexedItem[] {
  return [
    ...uniques.map((item) => toIndexedItem("unique", item)),
    ...setItems.map((item) => toIndexedItem("set", item)),
  ];
}

/** 사전 계산된 필드로 텍스트/초성 검색 */
export function searchItemIndex(
  index: IndexedItem[],
  query: string,
): IndexedItem[] {
  const q = query.trim();
  if (q === "") return index;
  if (isChosungQuery(q)) {
    return index.filter((entry) => entry.chosungText.includes(q));
  }
  const qLower = q.toLowerCase();
  return index.filter((entry) => entry.searchText.includes(qLower));
}

export interface ItemFilters {
  kind: ItemKind;
  category: string | null;
  query: string;
}

export const DEFAULT_ITEM_FILTERS: ItemFilters = {
  kind: "unique",
  category: null,
  query: "",
};

/** 종류(유니크/세트) → 카테고리 → 검색어 순으로 좁혀나가는 조합 필터 */
export function filterItemIndex(
  index: IndexedItem[],
  filters: ItemFilters,
): IndexedItem[] {
  const byKind = index.filter((entry) => entry.kind === filters.kind);
  const byCategory =
    filters.category == null
      ? byKind
      : byKind.filter((entry) => entry.item.category === filters.category);
  return searchItemIndex(byCategory, filters.query);
}

/** 필터 드롭다운용 카테고리 옵션 — 해당 종류에 실제 존재하는 카테고리만, 한글 라벨 가나다순 */
export function categoriesForKind(
  index: IndexedItem[],
  kind: ItemKind,
): string[] {
  const present = new Set(
    index
      .filter((entry) => entry.kind === kind)
      .map((entry) => entry.item.category),
  );
  return [...present].sort((a, b) =>
    categoryLabel(a).localeCompare(categoryLabel(b), "ko"),
  );
}
