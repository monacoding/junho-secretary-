// data/*.json 전수 오탈자 검수: nameKo 누락, id 중복, 룬/세트 참조 무결성 검출
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const dataDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "data",
);

function load(file: string): any {
  return JSON.parse(readFileSync(path.join(dataDir, file), "utf-8"));
}

const problems: string[] = [];

function checkNameKo(file: string, entries: { id?: string; nameKo?: unknown }[]) {
  for (const e of entries) {
    if (typeof e.nameKo !== "string" || e.nameKo.trim() === "") {
      problems.push(`[${file}] nameKo 누락: id=${e.id ?? "(id 없음)"}`);
    }
  }
}

function checkDuplicateIds(file: string, entries: { id: string }[]) {
  const seen = new Map<string, number>();
  for (const e of entries) {
    seen.set(e.id, (seen.get(e.id) ?? 0) + 1);
  }
  for (const [id, count] of seen) {
    if (count > 1) problems.push(`[${file}] 중복 id: ${id} (${count}회)`);
  }
}

const runes = load("runes.json");
const runewords = load("runewords.json");
const cubeRecipes = load("cube_recipes.json");
const crafts = load("crafts.json");
const uniques = load("uniques.json");
const setsData = load("sets.json");
const farming = load("farming.json");

checkNameKo("runes.json", runes);
checkDuplicateIds("runes.json", runes);

checkNameKo("runewords.json", runewords);
checkDuplicateIds("runewords.json", runewords);

checkDuplicateIds("cube_recipes.json", cubeRecipes);

checkDuplicateIds("crafts.json", crafts);

checkNameKo("uniques.json", uniques);
checkDuplicateIds("uniques.json", uniques);

checkNameKo("sets.json (sets)", setsData.sets);
checkDuplicateIds("sets.json (sets)", setsData.sets);
checkNameKo("sets.json (setItems)", setsData.setItems);
checkDuplicateIds("sets.json (setItems)", setsData.setItems);

checkNameKo("farming.json (zones)", farming.zones);
checkDuplicateIds("farming.json (zones)", farming.zones);

// uniques와 setItems의 id 공간이 겹치면 안 됨 (그레일 트래커 등에서 id로 아이템 구분)
const uniqueIds = new Set(uniques.map((u: { id: string }) => u.id));
for (const si of setsData.setItems as { id: string }[]) {
  if (uniqueIds.has(si.id)) {
    problems.push(`[uniques.json ↔ sets.json] id 충돌: ${si.id}`);
  }
}

// setItem.setId가 실제 존재하는 세트를 가리키는지, 세트 쪽에서도 서로 역참조하는지
const setIds = new Set(setsData.sets.map((s: { id: string }) => s.id));
for (const si of setsData.setItems as { id: string; setId: string }[]) {
  if (!setIds.has(si.setId)) {
    problems.push(`[sets.json] setItem ${si.id}의 setId(${si.setId})가 sets에 없음`);
  }
}
for (const s of setsData.sets as { id: string; itemIds: string[] }[]) {
  const setItemIds = new Set(setsData.setItems.map((si: { id: string }) => si.id));
  for (const iid of s.itemIds) {
    if (!setItemIds.has(iid)) {
      problems.push(`[sets.json] set ${s.id}의 itemIds에 존재하지 않는 setItem(${iid})`);
    }
  }
}

// 룬워드/크래프팅/파밍이 참조하는 룬 id가 runes.json에 실재하는지
const runeIds = new Set(runes.map((r: { id: string }) => r.id));
for (const rw of runewords as { id: string; runes: string[] }[]) {
  for (const rid of rw.runes) {
    if (!runeIds.has(rid)) {
      problems.push(`[runewords.json] ${rw.id}가 존재하지 않는 룬(${rid}) 참조`);
    }
  }
}
for (const c of crafts as { id: string; rune: string }[]) {
  if (!runeIds.has(c.rune)) {
    problems.push(`[crafts.json] ${c.id}가 존재하지 않는 룬(${c.rune}) 참조`);
  }
}
for (const rr of [...farming.countessRunes, ...farming.hellforgeRunes] as {
  source: string;
  difficulty: string;
  runeMin: string;
  runeMax: string;
}[]) {
  if (!runeIds.has(rr.runeMin)) {
    problems.push(`[farming.json] ${rr.source}/${rr.difficulty}의 runeMin(${rr.runeMin}) 없음`);
  }
  if (!runeIds.has(rr.runeMax)) {
    problems.push(`[farming.json] ${rr.source}/${rr.difficulty}의 runeMax(${rr.runeMax}) 없음`);
  }
}

// nameKo가 nameEn과 완전히 동일 = 번역 미완료 가능성 (에러 아님, 정보성 카운트만)
let untranslatedCount = 0;
for (const [file, entries] of [
  ["uniques.json", uniques],
  ["sets.json (setItems)", setsData.setItems],
  ["sets.json (sets)", setsData.sets],
] as [string, { nameKo: string; nameEn: string }[]][]) {
  for (const e of entries) {
    if (e.nameKo === e.nameEn) untranslatedCount++;
  }
}

if (problems.length > 0) {
  console.error(`FAIL — 문제 ${problems.length}건 발견`);
  for (const p of problems) console.error(" - " + p);
  console.log(`\n(참고) nameKo === nameEn 미번역 추정 ${untranslatedCount}건 — CONVERT-MANUAL-REVIEW.md 기록분과 대조 필요, 에러 아님`);
  process.exit(1);
} else {
  console.log("OK — nameKo 누락 없음, id 중복 없음, 참조 무결성 이상 없음");
  console.log(`(참고) nameKo === nameEn 미번역 추정 ${untranslatedCount}건 — CONVERT-MANUAL-REVIEW.md 기록분과 일치 확인용, 에러 아님`);
}
