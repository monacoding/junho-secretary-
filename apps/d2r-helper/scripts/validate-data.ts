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

const dataDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "data",
);

const targets: { file: string; schema: z.ZodType }[] = [
  { file: "runes.json", schema: z.array(runeSchema) },
  { file: "runewords.json", schema: z.array(runewordSchema) },
  { file: "cube_recipes.json", schema: z.array(cubeRecipeSchema) },
  { file: "crafts.json", schema: z.array(craftRecipeSchema) },
  { file: "breakpoints.json", schema: z.array(breakpointTableSchema) },
];

let hasError = false;

for (const { file, schema } of targets) {
  const filePath = path.join(dataDir, file);
  const raw = readFileSync(filePath, "utf-8");
  const json = JSON.parse(raw);
  const result = schema.safeParse(json);
  if (result.success) {
    console.log(`OK  ${file} (${json.length}건)`);
  } else {
    hasError = true;
    console.error(`FAIL ${file}`);
    console.error(result.error.format());
  }
}

if (hasError) {
  process.exit(1);
}
