// 룬 등급표/큐브 레시피/크래프팅/브레이크포인트 탭 공용 그룹핑·정렬 순수 함수
import type {
  BreakpointStat,
  BreakpointTable,
  CraftRecipe,
  CraftRecipeType,
  CubeRecipe,
  CubeRecipeCategory,
  Rune,
} from "../types";

export const CUBE_CATEGORY_LABELS: Record<CubeRecipeCategory, string> = {
  rune: "룬 업그레이드",
  gem: "보석",
  upgrade: "아이템 업그레이드",
  socket: "소켓",
  uber: "우버",
  misc: "기타",
};

export const CUBE_CATEGORY_ORDER: CubeRecipeCategory[] = [
  "rune",
  "gem",
  "upgrade",
  "socket",
  "uber",
  "misc",
];

export const CRAFT_TYPE_LABELS: Record<CraftRecipeType, string> = {
  blood: "블러드 (생명력)",
  caster: "캐스터 (마나)",
  safety: "세이프티 (방어)",
  hitpower: "히트파워 (히트 파워)",
};

export const CRAFT_TYPE_ORDER: CraftRecipeType[] = [
  "blood",
  "caster",
  "safety",
  "hitpower",
];

export const BREAKPOINT_STAT_LABELS: Record<BreakpointStat, string> = {
  fcr: "시전 속도 (FCR)",
  fhr: "히트 리커버리 (FHR)",
  fbr: "블록 속도 (FBR)",
};

/** 룬을 order 오름차순으로 정렬한 새 배열 반환 */
export function sortRunesByOrder(runes: Rune[]): Rune[] {
  return [...runes].sort((a, b) => a.order - b.order);
}

/** 큐브 레시피를 카테고리별로 묶어 고정 순서(CUBE_CATEGORY_ORDER)로 반환 */
export function groupCubeRecipesByCategory(
  recipes: CubeRecipe[],
): { category: CubeRecipeCategory; recipes: CubeRecipe[] }[] {
  return CUBE_CATEGORY_ORDER.map((category) => ({
    category,
    recipes: recipes.filter((r) => r.category === category),
  })).filter((group) => group.recipes.length > 0);
}

/** 크래프팅 레시피를 4계열별로 묶어 고정 순서(CRAFT_TYPE_ORDER)로 반환 */
export function groupCraftsByType(
  crafts: CraftRecipe[],
): { type: CraftRecipeType; crafts: CraftRecipe[] }[] {
  return CRAFT_TYPE_ORDER.map((type) => ({
    type,
    crafts: crafts.filter((c) => c.type === type),
  })).filter((group) => group.crafts.length > 0);
}

/** 직업 목록(중복 제거, 데이터 등장 순서 유지) */
export function uniqueClasses(tables: BreakpointTable[]): string[] {
  return [...new Set(tables.map((t) => t.class))];
}

/** 특정 직업+스탯에 해당하는 브레이크포인트 표들(폼별로 여러 개일 수 있음) */
export function findBreakpointTables(
  tables: BreakpointTable[],
  className: string,
  stat: BreakpointStat,
): BreakpointTable[] {
  return tables.filter((t) => t.class === className && t.stat === stat);
}

/** 특정 직업이 보유한 스탯 목록(중복 제거, fcr/fhr/fbr 고정 순서) */
export function statsForClass(
  tables: BreakpointTable[],
  className: string,
): BreakpointStat[] {
  const order: BreakpointStat[] = ["fcr", "fhr", "fbr"];
  const owned = new Set(
    tables.filter((t) => t.class === className).map((t) => t.stat),
  );
  return order.filter((s) => owned.has(s));
}
