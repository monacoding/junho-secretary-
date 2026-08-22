// data/*.json 5종을 zod 스키마로 전수 검증하는 CLI
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { z } from "zod";

const runeSchema = z.object({
  id: z.string(),
  nameKo: z.string(),
  nameEn: z.string(),
  level: z.number(),
  weaponMod: z.string(),
  armorMod: z.string(),
  shieldMod: z.string(),
  order: z.number(),
});

const runewordSchema = z.object({
  id: z.string(),
  nameKo: z.string(),
  nameEn: z.string(),
  runes: z.array(z.string()),
  sockets: z.number(),
  bases: z.array(z.string()),
  ladderOnly: z.boolean(),
  patchAdded: z.string(),
  levelReq: z.number(),
  mods: z.array(z.string()),
});

const cubeRecipeSchema = z.object({
  id: z.string(),
  category: z.enum(["rune", "gem", "upgrade", "socket", "uber", "misc"]),
  inputs: z.array(z.string()),
  output: z.string(),
  notesKo: z.string().optional(),
});

const craftRecipeSchema = z.object({
  id: z.string(),
  type: z.enum(["blood", "caster", "safety", "hitpower"]),
  slot: z.string(),
  base: z.string(),
  rune: z.string(),
  gem: z.string(),
  fixedMods: z.array(z.string()),
});

const breakpointTableSchema = z.object({
  class: z.string(),
  form: z.string().optional(),
  stat: z.enum(["fcr", "fhr", "fbr"]),
  frames: z.array(
    z.object({
      frame: z.number(),
      value: z.number(),
    }),
  ),
});

const setBonusSchema = z.object({
  piecesRequired: z.number(),
  mods: z.array(z.string()),
});

const uniqueItemSchema = z.object({
  id: z.string(),
  nameKo: z.string(),
  nameEn: z.string(),
  base: z.string(),
  qlvl: z.number(),
  levelReq: z.number(),
  category: z.string(),
  mods: z.array(z.string()),
});

const setItemSchema = z.object({
  id: z.string(),
  nameKo: z.string(),
  nameEn: z.string(),
  setId: z.string(),
  base: z.string(),
  qlvl: z.number(),
  levelReq: z.number(),
  category: z.string(),
  mods: z.array(z.string()),
  partialBonuses: z.array(setBonusSchema),
});

const itemSetSchema = z.object({
  id: z.string(),
  nameKo: z.string(),
  nameEn: z.string(),
  itemIds: z.array(z.string()),
  partialSetBonuses: z.array(setBonusSchema),
  fullSetBonus: z.array(z.string()),
});

const setsFileSchema = z.object({
  sets: z.array(itemSetSchema),
  setItems: z.array(setItemSchema),
});

const damageTypeSchema = z.enum([
  "physical",
  "fire",
  "cold",
  "lightning",
  "poison",
  "magic",
]);

const farmingZoneSchema = z.object({
  id: z.string(),
  nameKo: z.string(),
  nameEn: z.string(),
  act: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  boss: z.string().optional(),
  immunities: z.array(damageTypeSchema),
  notesKo: z.string().optional(),
  uncertain: z.boolean().optional(),
  uncertainNote: z.string().optional(),
});

const runeRangeSchema = z.object({
  source: z.enum(["countess", "hellforge"]),
  difficulty: z.enum(["normal", "nightmare", "hell"]),
  runeMin: z.string(),
  runeMax: z.string(),
  notesKo: z.string().optional(),
  uncertain: z.boolean().optional(),
  uncertainNote: z.string().optional(),
});

const gambleIlvlTableSchema = z.object({
  formula: z.string(),
  examples: z.array(
    z.object({
      charLevel: z.number(),
      ilvlMin: z.number(),
      ilvlMax: z.number(),
    }),
  ),
  notesKo: z.string().optional(),
});

const larzukSocketEntrySchema = z.object({
  category: z.string(),
  ilvlRange: z.string(),
  maxSockets: z.number(),
});

const mercenarySummarySchema = z.object({
  act: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(5)]),
  nameKo: z.string(),
  auraOrSkills: z.array(z.string()),
  popular: z.boolean(),
  notesKo: z.string().optional(),
});

const levelingZoneSchema = z.object({
  levelRange: z.string(),
  zoneKo: z.string(),
  notesKo: z.string().optional(),
});

const farmingDataSchema = z.object({
  zones: z.array(farmingZoneSchema),
  countessRunes: z.array(runeRangeSchema),
  hellforgeRunes: z.array(runeRangeSchema),
  gamble: gambleIlvlTableSchema,
  larzukSockets: z.array(larzukSocketEntrySchema),
  larzukNotesKo: z.string(),
  mercenaries: z.array(mercenarySummarySchema),
  levelingZones: z.array(levelingZoneSchema),
});

const dataDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "data",
);

const targets: { file: string; schema: z.ZodType; count: (json: unknown) => string }[] = [
  { file: "runes.json", schema: z.array(runeSchema), count: (j) => `${(j as unknown[]).length}건` },
  { file: "runewords.json", schema: z.array(runewordSchema), count: (j) => `${(j as unknown[]).length}건` },
  { file: "cube_recipes.json", schema: z.array(cubeRecipeSchema), count: (j) => `${(j as unknown[]).length}건` },
  { file: "crafts.json", schema: z.array(craftRecipeSchema), count: (j) => `${(j as unknown[]).length}건` },
  { file: "breakpoints.json", schema: z.array(breakpointTableSchema), count: (j) => `${(j as unknown[]).length}건` },
  { file: "uniques.json", schema: z.array(uniqueItemSchema), count: (j) => `${(j as unknown[]).length}건` },
  {
    file: "sets.json",
    schema: setsFileSchema,
    count: (j) => {
      const { sets, setItems } = j as { sets: unknown[]; setItems: unknown[] };
      return `세트 ${sets.length}개, 세트 아이템 ${setItems.length}건`;
    },
  },
  {
    file: "farming.json",
    schema: farmingDataSchema,
    count: (j) => {
      const { zones } = j as { zones: unknown[] };
      return `지역 ${zones.length}개`;
    },
  },
];

let hasError = false;

for (const { file, schema, count } of targets) {
  const filePath = path.join(dataDir, file);
  const raw = readFileSync(filePath, "utf-8");
  const json = JSON.parse(raw);
  const result = schema.safeParse(json);
  if (result.success) {
    console.log(`OK  ${file} (${count(json)})`);
  } else {
    hasError = true;
    console.error(`FAIL ${file}`);
    console.error(result.error.format());
  }
}

if (hasError) {
  process.exit(1);
}
