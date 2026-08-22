// D2R 참고 데이터(룬/룬워드/큐브/크래프팅/브레이크포인트) 도메인 타입 정의
export type RuneId = string;

export type BaseType = string;

export interface Rune {
  id: RuneId;
  nameKo: string;
  nameEn: string;
  level: number;
  weaponMod: string;
  armorMod: string;
  shieldMod: string;
  order: number;
}

export interface Runeword {
  id: string;
  nameKo: string;
  nameEn: string;
  runes: RuneId[];
  sockets: number;
  bases: BaseType[];
  ladderOnly: boolean;
  patchAdded: string;
  levelReq: number;
  mods: string[];
}

export type CubeRecipeCategory =
  | "rune"
  | "gem"
  | "upgrade"
  | "socket"
  | "uber"
  | "misc";

export interface CubeRecipe {
  id: string;
  category: CubeRecipeCategory;
  inputs: string[];
  output: string;
  notesKo?: string;
}

export type CraftRecipeType = "blood" | "caster" | "safety" | "hitpower";

export interface CraftRecipe {
  id: string;
  type: CraftRecipeType;
  slot: string;
  base: string;
  rune: RuneId;
  gem: string;
  fixedMods: string[];
}

export type BreakpointStat = "fcr" | "fhr" | "fbr";

export interface BreakpointFrame {
  frame: number;
  value: number;
}

export interface BreakpointTable {
  class: string;
  form?: string;
  stat: BreakpointStat;
  frames: BreakpointFrame[];
}

export interface UniqueItem {
  id: string;
  nameKo: string;
  nameEn: string;
  base: string;
  qlvl: number;
  levelReq: number;
  category: string;
  mods: string[];
}

export interface SetBonus {
  piecesRequired: number;
  mods: string[];
}

export interface SetItem {
  id: string;
  nameKo: string;
  nameEn: string;
  setId: string;
  base: string;
  qlvl: number;
  levelReq: number;
  category: string;
  mods: string[];
  partialBonuses: SetBonus[];
}

export interface ItemSet {
  id: string;
  nameKo: string;
  nameEn: string;
  itemIds: string[];
  partialSetBonuses: SetBonus[];
  fullSetBonus: string[];
}

export type DamageType =
  | "physical"
  | "fire"
  | "cold"
  | "lightning"
  | "poison"
  | "magic";

export interface FarmingZone {
  id: string;
  nameKo: string;
  nameEn: string;
  act: 1 | 2 | 3 | 4 | 5;
  boss?: string;
  immunities: DamageType[];
  notesKo?: string;
  uncertain?: boolean;
  uncertainNote?: string;
}

export type RuneSource = "countess" | "hellforge";
export type Difficulty = "normal" | "nightmare" | "hell";

export interface RuneRange {
  source: RuneSource;
  difficulty: Difficulty;
  runeMin: RuneId;
  runeMax: RuneId;
  notesKo?: string;
  uncertain?: boolean;
  uncertainNote?: string;
}

export interface GambleIlvlEntry {
  charLevel: number;
  ilvlMin: number;
  ilvlMax: number;
}

export interface GambleIlvlTable {
  formula: string;
  examples: GambleIlvlEntry[];
  notesKo?: string;
}

export interface LarzukSocketEntry {
  category: string;
  ilvlRange: string;
  maxSockets: number;
}

export interface MercenarySummary {
  act: 1 | 2 | 3 | 5;
  nameKo: string;
  auraOrSkills: string[];
  popular: boolean;
  notesKo?: string;
}

export interface LevelingZone {
  levelRange: string;
  zoneKo: string;
  notesKo?: string;
}

export interface FarmingData {
  zones: FarmingZone[];
  countessRunes: RuneRange[];
  hellforgeRunes: RuneRange[];
  gamble: GambleIlvlTable;
  larzukSockets: LarzukSocketEntry[];
  larzukNotesKo: string;
  mercenaries: MercenarySummary[];
  levelingZones: LevelingZone[];
}
