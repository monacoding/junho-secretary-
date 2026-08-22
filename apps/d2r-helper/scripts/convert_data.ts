// 공개 데이터셋(blizzhackers/d2data, scripts/raw-data/*)을 uniques.json/sets.json 스키마로 변환하는 CLI
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import type { UniqueItem, SetItem, SetBonus, ItemSet } from "../src/types";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const rawDir = path.join(scriptDir, "raw-data");
const dataDir = path.join(scriptDir, "..", "data");

function loadRaw<T>(name: string): T {
  return JSON.parse(readFileSync(path.join(rawDir, name), "utf-8")) as T;
}

interface RawUniqueItem {
  index: string;
  code?: string;
  itemName?: string;
  lvl?: number;
  lvlReq?: number;
  [key: string]: unknown;
}

interface RawSetItem {
  index: string;
  set?: string;
  code?: string;
  itemName?: string;
  lvl?: number;
  lvlReq?: number;
  [key: string]: unknown;
}

interface RawSet {
  index: string;
  name?: string;
  [key: string]: unknown;
}

interface BaseItemInfo {
  nameEn: string;
  nameKo: string | null;
  type: string;
}

const uniqueItemsRaw = loadRaw<RawUniqueItem[]>("uniqueitems.json");
const setItemsRaw = loadRaw<RawSetItem[]>("setitems.json");
const setsRaw = loadRaw<RawSet[]>("sets.json");
const korNames = loadRaw<Record<string, string>>("names-kor.json");
const baseItems = loadRaw<Record<string, BaseItemInfo>>("base-items.json");
const itemTypeCategory = loadRaw<Record<string, string>>("item-types.json");
const skillNamesEn = loadRaw<Record<string, string>>("skills.json");

const manualReview: string[] = [];

// ---------- 공통 유틸 ----------

function slugify(nameEn: string): string {
  return nameEn
    .toLowerCase()
    .replace(/'/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const usedIds = new Set<string>();
function makeId(nameEn: string): string {
  const base = slugify(nameEn);
  let id = base;
  let n = 2;
  while (usedIds.has(id)) {
    id = `${base}-${n++}`;
  }
  usedIds.add(id);
  return id;
}

function range(min: number, max: number): string {
  if (min === max) return String(min);
  return `${min}~${max}`;
}

// ---------- 스킬명 해석 ----------

// 공식 로컬 문자열(names-kor.json)에 없는 스킬(주로 드루이드·2.4+ 신규 콘텐츠) 수동 보강
const SKILL_NAME_FALLBACK_KO: Record<string, string> = {
  maul: "마울",
  fury: "퓨리",
  volcano: "볼케이노",
  firestorm: "파이어스톰",
  eruption: "이럽션",
  rabies: "레이비즈",
  "fire mastery": "화염 숙련",
  "cold mastery": "냉기 숙련",
  "lightning mastery": "번개 숙련",
  "cloak of shadows": "클록 오브 섀도우",
  tornado: "토네이도",
  "oak sage": "오크 세이지",
  "feral rage": "페럴 레이지",
  "heart of wolverine": "하트 오브 울버린",
  "spirit of barbs": "스피릿 오브 바브스",
  twister: "트위스터",
  venom: "베놈",
  raven: "레이븐",
  wearwolf: "웨어울프",
  werewolf: "웨어울프",
  "summon fenris": "서몬 펜리스",
  "shape shifting": "쉐이프 시프팅",
  fade: "페이드",
  "arctic blast": "아크틱 블래스트",
  "wake of fire sentry": "웨이크 오브 파이어 센트리",
  "inferno sentry": "인페르노 센트리",
  "plague poppy": "플레이그 포피",
};

function normalizeSkillKey(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}

const skillsByNormalizedName = new Map<string, string>();
for (const [id, en] of Object.entries(skillNamesEn)) {
  skillsByNormalizedName.set(normalizeSkillKey(en), id);
}

function resolveSkillId(par: string | number): string | null {
  if (typeof par === "number") return skillNamesEn[String(par)] !== undefined ? String(par) : null;
  if (/^\d+$/.test(par)) return skillNamesEn[par] !== undefined ? par : null;
  return skillsByNormalizedName.get(normalizeSkillKey(par)) ?? null;
}

function skillKo(par: string | number | undefined): { text: string; uncertain: boolean } {
  if (par === undefined) return { text: "[미확인:스킬 참조 없음]", uncertain: true };
  const id = resolveSkillId(par);
  if (id !== null) {
    const ko = korNames[`skillname${id}`];
    if (ko) return { text: ko, uncertain: false };
    const en = skillNamesEn[id];
    const fb = SKILL_NAME_FALLBACK_KO[en.toLowerCase()];
    if (fb) return { text: fb, uncertain: false };
    return { text: `[미확인:${en}]`, uncertain: true };
  }
  const parStr = String(par);
  const fb = SKILL_NAME_FALLBACK_KO[parStr.toLowerCase()];
  if (fb) return { text: fb, uncertain: false };
  return { text: `[미확인:${parStr}]`, uncertain: true };
}

// ---------- 스킬탭/클래스 ----------

const CLASS_KO: Record<string, string> = {
  ama: "아마존",
  sor: "소서리스",
  nec: "네크로맨서",
  pal: "팔라딘",
  bar: "바바리안",
  dru: "드루이드",
  ass: "어쌔신",
  war: "워록",
};

const SKILL_TAB_GROUPS: { start: number; class: string; names: string[] }[] = [
  { start: 0, class: "아마존", names: ["활과 석궁 스킬", "패시브 및 매직 스킬", "창과 투창 스킬"] },
  { start: 3, class: "소서리스", names: ["화염 마법", "번개 마법", "냉기 마법"] },
  { start: 6, class: "네크로맨서", names: ["소환 마법", "독과 뼈 마법", "저주"] },
  { start: 9, class: "팔라딘", names: ["전투 스킬", "공격 오라", "방어 오라"] },
  { start: 12, class: "바바리안", names: ["전투 스킬", "숙련", "전쟁의 함성"] },
  { start: 15, class: "드루이드", names: ["소환 마법", "변신 스킬", "정령 마법"] },
  { start: 18, class: "어쌔신", names: ["함정 스킬", "그림자 기술", "무술"] },
];

function skillTabLabel(tabId: number): string | null {
  for (const g of SKILL_TAB_GROUPS) {
    if (tabId >= g.start && tabId < g.start + g.names.length) {
      return `${g.class} ${g.names[tabId - g.start]}`;
    }
  }
  return null;
}

// ---------- 스탯 코드 → 한국어 옵션 문장 ----------

const SIMPLE_MODS: Record<string, (r: string) => string> = {
  str: (r) => `힘 +${r}`,
  dex: (r) => `민첩 +${r}`,
  vit: (r) => `활력 +${r}`,
  enr: (r) => `에너지 +${r}`,
  stam: (r) => `최대 스태미나 +${r}`,
  hp: (r) => `최대 생명력 +${r}`,
  mana: (r) => `최대 마나 +${r}`,
  "hp%": (r) => `최대 생명력 +${r}%`,
  "mana%": (r) => `최대 마나 +${r}%`,
  ac: (r) => `방어력 +${r}`,
  "ac%": (r) => `방어력 +${r}%`,
  "ac/lvl": (r) => `캐릭터 레벨당 방어력 +${r}`,
  "ac-miss": (r) => `발사 무기 상대 방어력 +${r}`,
  "ac-hth": (r) => `근접 공격 상대 방어력 +${r}`,
  att: (r) => `공격 등급 +${r}`,
  "att%": (r) => `공격 등급 +${r}%`,
  "att/lvl": (r) => `캐릭터 레벨당 공격 등급 +${r}`,
  "att%/lvl": (r) => `캐릭터 레벨당 공격 등급 +${r}%`,
  "att-undead": (r) => `언데드 상대 공격 등급 +${r}`,
  "att-demon": (r) => `악마 상대 공격 등급 +${r}`,
  "att-und/lvl": (r) => `캐릭터 레벨당 언데드 상대 공격 등급 +${r}`,
  "dmg%": (r) => `데미지 +${r}%`,
  "dmg%/lvl": (r) => `캐릭터 레벨당 최대 데미지 +${r}%`,
  dmg: (r) => `데미지 +${r}`,
  "dmg-min": (r) => `최소 데미지 +${r}`,
  "dmg-max": (r) => `최대 데미지 +${r}`,
  "dmg/lvl": (r) => `캐릭터 레벨당 최대 데미지 +${r}`,
  "dmg-undead": (r) => `언데드 상대 데미지 +${r}%`,
  "dmg-demon": (r) => `악마 상대 데미지 +${r}%`,
  "dmg-und/lvl": (r) => `캐릭터 레벨당 언데드 상대 데미지 +${r}%`,
  "dmg-to-mana": (r) => `받는 피해의 ${r}%가 마나로 전환`,
  "dmg-ac": (r) => `공격 시 대상 방어력 -${r}`,
  "red-dmg": (r) => `받는 데미지 -${r}`,
  "red-dmg%": (r) => `받는 데미지 -${r}%`,
  "red-mag": (r) => `받는 마법 데미지 -${r}`,
  thorns: (r) => `공격자 받는 데미지 +${r}`,
  "thorns/lvl": (r) => `캐릭터 레벨당 공격자 받는 데미지 +${r}`,
  "light-thorns": (r) => `공격자 받는 번개 데미지 +${r}`,
  crush: (r) => `크러싱 블로우 확률 +${r}%`,
  deadly: (r) => `디들리 스트라이크 확률 +${r}%`,
  "deadly/lvl": (r) => `캐릭터 8레벨당 디들리 스트라이크 확률 +${r}%`,
  openwounds: (r) => `오픈 운즈 확률 +${r}%`,
  "ignore-ac": () => `대상 방어력 무시`,
  "reduce-ac": (r) => `대상 방어력 -${r}%`,
  knock: () => `넉백`,
  freeze: (r) => `프리즈 대상 +${r}`,
  "half-freeze": () => `프리즈 지속시간 절반`,
  nofreeze: () => `프리즈 면역`,
  slow: (r) => `대상 이동/공격 속도 -${r}%`,
  stupidity: (r) => `피격 시 대상 혼란 +${r}`,
  howl: (r) => `공격 시 대상 도주 확률 +${r}%`,
  pierce: (r) => `관통 공격 +${r}%`,
  lifesteal: (r) => `생명력 흡수 +${r}%`,
  manasteal: (r) => `마나 흡수 +${r}%`,
  "mana-kill": (r) => `처치 시 마나 +${r} 회복`,
  "heal-kill": (r) => `처치 시 체력 +${r} 회복`,
  "demon-heal": (r) => `악마 처치 시 체력 +${r} 회복`,
  regen: (r) => `생명력 재생 +${r}`,
  "regen-mana": (r) => `마나 회복 속도 +${r}%`,
  "regen-stam": (r) => `스태미나 회복 속도 +${r}%`,
  "regen-stam/lvl": (r) => `캐릭터 레벨당 스태미나 회복 속도 +${r}%`,
  noheal: () => `대상 체력 회복 불가`,
  stamdrain: (r) => `스태미나 소모 속도 -${r}%`,
  swing1: (r) => `공격 속도 +${r}%`,
  swing2: (r) => `공격 속도 +${r}%`,
  swing3: (r) => `공격 속도 +${r}%`,
  cast1: (r) => `캐스팅 속도 +${r}%`,
  cast2: (r) => `캐스팅 속도 +${r}%`,
  cast3: (r) => `캐스팅 속도 +${r}%`,
  move1: (r) => `이동 속도 +${r}%`,
  move2: (r) => `이동 속도 +${r}%`,
  move3: (r) => `이동 속도 +${r}%`,
  balance1: (r) => `적중 회복 속도 +${r}%`,
  balance2: (r) => `적중 회복 속도 +${r}%`,
  balance3: (r) => `적중 회복 속도 +${r}%`,
  block: (r) => `블록 확률 +${r}%`,
  block2: (r) => `블록 속도 +${r}%`,
  block3: (r) => `블록 속도 +${r}%`,
  ease: (r) => `착용 요구치 -${r}%`,
  dur: (r) => `최대 내구도 +${r}`,
  "rep-dur": (r) => `내구도 자동 회복(초당 ${r})`,
  "rep-quant": (r) => `수량 자동 회복(초당 ${r})`,
  indestruct: () => `파괴되지 않음(내구도 무한)`,
  ethereal: () => `에테리얼`,
  sock: (r) => `소켓 +${r}`,
  "mag%": (r) => `마법 아이템 발견 확률 +${r}%`,
  "mag%/lvl": (r) => `캐릭터 레벨당 마법 아이템 발견 확률 +${r}%`,
  "gold%": (r) => `골드 획득량 +${r}%`,
  "gold%/lvl": (r) => `캐릭터 레벨당 골드 획득량 +${r}%`,
  addxp: (r) => `경험치 획득량 +${r}%`,
  light: (r) => `시야 범위 +${r}`,
  stack: (r) => `최대 중첩 수량 +${r}`,
  bloody: () => `피 이펙트 강화(시각 효과)`,
  rip: () => `처치한 몬스터 부활 불가`,

  "res-fire": (r) => `화염 저항 +${r}%`,
  "res-cold": (r) => `냉기 저항 +${r}%`,
  "res-ltng": (r) => `번개 저항 +${r}%`,
  "res-pois": (r) => `독 저항 +${r}%`,
  "res-all": (r) => `모든 속성 저항 +${r}%`,
  "res-mag": (r) => `마법 저항 +${r}%`,
  "res-fire-max": (r) => `최대 화염 저항 +${r}%`,
  "res-cold-max": (r) => `최대 냉기 저항 +${r}%`,
  "res-ltng-max": (r) => `최대 번개 저항 +${r}%`,
  "res-pois-max": (r) => `최대 독 저항 +${r}%`,
  "res-all-max": (r) => `최대 모든 속성 저항 +${r}%`,
  "res-pois-len": (r) => `독 지속시간 -${r}%`,
  "res-ltng/lvl": (r) => `캐릭터 레벨당 번개 저항 +${r}%`,
  "pierce-fire": (r) => `대상 화염 저항 -${r}%`,
  "pierce-cold": (r) => `대상 냉기 저항 -${r}%`,
  "pierce-ltng": (r) => `대상 번개 저항 -${r}%`,
  "pierce-pois": (r) => `대상 독 저항 -${r}%`,
  "pierce-mag": (r) => `대상 마법 저항 -${r}%`,
  "pierce-immunity-fire": () => `몬스터 화염 면역 무시`,
  "pierce-immunity-cold": () => `몬스터 냉기 면역 무시`,
  "pierce-immunity-light": () => `몬스터 번개 면역 무시`,
  "pierce-immunity-poison": () => `몬스터 독 면역 무시`,
  "pierce-immunity-magic": () => `몬스터 마법 면역 무시`,
  "pierce-immunity-damage": () => `몬스터 물리 면역 무시`,

  "extra-fire": (r) => `화염 스킬 데미지 +${r}%`,
  "extra-cold": (r) => `냉기 스킬 데미지 +${r}%`,
  "extra-ltng": (r) => `번개 스킬 데미지 +${r}%`,
  "extra-pois": (r) => `독 스킬 데미지 +${r}%`,
  "extra-mag": (r) => `마법 스킬 데미지 +${r}%`,

  "abs-fire": (r) => `화염 피해 흡수 +${r}%`,
  "abs-cold": (r) => `냉기 피해 흡수 +${r}%`,
  "abs-ltng": (r) => `번개 피해 흡수 +${r}%`,
  "abs-fire%": (r) => `화염 피해 흡수 +${r}`,
  "abs-cold%": (r) => `냉기 피해 흡수 +${r}`,
  "abs-ltng%": (r) => `번개 피해 흡수 +${r}`,

  "dmg-fire": (r) => `화염 데미지 ${r} 추가`,
  "dmg-cold": (r) => `냉기 데미지 ${r} 추가`,
  "dmg-ltng": (r) => `번개 데미지 ${r} 추가`,
  "dmg-pois": (r) => `독 데미지 ${r} 추가(지속)`,
  "dmg-mag": (r) => `마법 데미지 ${r} 추가`,
  "dmg-norm": (r) => `물리 데미지 ${r} 추가`,
  "fire-min": (r) => `최소 화염 데미지 +${r}`,
  "fire-max": (r) => `최대 화염 데미지 +${r}`,
  "cold-min": (r) => `최소 냉기 데미지 +${r}`,
  "cold-max": (r) => `최대 냉기 데미지 +${r}`,
  "ltng-min": (r) => `최소 번개 데미지 +${r}`,
  "ltng-max": (r) => `최대 번개 데미지 +${r}`,
  "pois-min": (r) => `최소 독 데미지 +${r}`,
  "pois-max": (r) => `최대 독 데미지 +${r}`,
  "pois-len": (r) => `독 지속시간 +${r}프레임`,
  "cold-len": (r) => `냉기 지속시간 +${r}프레임`,

  "str/lvl": (r) => `캐릭터 레벨당 힘 +${r}`,
  "dex/lvl": (r) => `캐릭터 레벨당 민첩 +${r}`,
  "vit/lvl": (r) => `캐릭터 레벨당 활력 +${r}`,
  "mana/lvl": (r) => `캐릭터 레벨당 마나 +${r}`,
  "hp/lvl": (r) => `캐릭터 레벨당 생명력 +${r}`,

  magicarrow: () => `매직 애로우 발사`,
  explosivearrow: () => `익스플로전 애로우/볼트 발사`,
};

// func1=11 계열(공격/피격/사망 등 이벤트 시 스킬 시전) 라벨
const SKILL_EVENT_LABEL: Record<string, string> = {
  "hit-skill": "공격 적중 시",
  "att-skill": "공격 시",
  "gethit-skill": "피격 시",
  "death-skill": "사망 시",
  "kill-skill": "처치 시",
  "levelup-skill": "레벨업 시",
};

interface ModResult {
  text: string | null;
  uncertain?: boolean;
}

function convertMod(rawCode: string, min: number | undefined, max: number | undefined, par?: string | number): ModResult {
  const code = rawCode.replace(/^\*/, "").toLowerCase();

  if (code === "state") return { text: null };

  // 원본 데이터는 값이 min/max(범위)에 오는 경우와 par(단일값)에만 오는 경우가 섞여 있다
  // (예: "sock"/"*-lvl"류는 par1에만 값이 들어있고 min1/max1은 아예 없음) — par가 스킬 참조가 아니라
  // 순수 숫자일 때만 이 fallback을 적용한다. skill/aura 등 스킬 참조 코드는 항상 min/max가 함께 채워져 있어 영향 없음.
  const hasRange = min !== undefined && max !== undefined;
  const parNum =
    typeof par === "number" ? par : typeof par === "string" && /^-?\d+$/.test(par) ? Number(par) : undefined;
  const effMin = hasRange ? min : parNum;
  const effMax = hasRange ? max : parNum;

  if (effMin === undefined || effMax === undefined) {
    return { text: `[미변환:${code} 값 없음]`, uncertain: true };
  }

  const r = range(effMin, effMax);

  if (code === "skill" || code === "oskill") {
    const { text, uncertain } = skillKo(par!);
    return { text: `${text} 스킬 레벨 +${r}`, uncertain };
  }
  if (SKILL_EVENT_LABEL[code]) {
    const { text, uncertain } = skillKo(par!);
    return { text: `${SKILL_EVENT_LABEL[code]} ${effMin}% 확률로 레벨 ${effMax} ${text} 시전`, uncertain };
  }
  if (code === "charged") {
    const { text, uncertain } = skillKo(par!);
    return { text: `레벨 ${effMax} ${text} 스킬 충전 ${effMin}회`, uncertain };
  }
  if (code === "aura") {
    const { text, uncertain } = skillKo(par!);
    return { text: `${text} 오라 레벨 +${r}`, uncertain };
  }
  if (code === "skilltab") {
    const tabId = Number(par);
    const label = skillTabLabel(tabId);
    if (!label) return { text: `[미확인 스킬탭:${tabId}] 레벨 +${r}`, uncertain: true };
    return { text: `${label} 레벨 +${r}` };
  }
  if (code === "fireskill") return { text: `화염 스킬 레벨 +${r}` };
  if (code === "allskills") return { text: `모든 스킬 레벨 +${r}` };
  if (code === "all-stats") return { text: `모든 스탯 +${r}` };
  if (code in CLASS_KO) {
    return { text: `${CLASS_KO[code]} 전용 스킬 레벨 +${r}`, uncertain: code === "war" };
  }

  const simple = SIMPLE_MODS[code];
  if (simple) return { text: simple(r) };

  return { text: `[미변환:${code} ${r}]`, uncertain: true };
}

// ---------- 베이스 아이템 / 카테고리 ----------

function resolveBase(code: string | undefined, ownerName: string): { base: string; category: string } {
  if (!code) {
    manualReview.push(`- ${ownerName}: 베이스 아이템 코드 없음`);
    return { base: "?", category: "misc" };
  }
  const info = baseItems[code];
  if (!info) {
    manualReview.push(`- ${ownerName}: 베이스 아이템(code=${code}) 정보 없음`);
    return { base: code, category: "misc" };
  }
  if (!info.nameKo) {
    manualReview.push(`- ${ownerName}: 베이스 아이템 한글명 미확인(code=${code}, en=${info.nameEn})`);
  }
  const category = itemTypeCategory[info.type] ?? "misc";
  return { base: info.nameKo ?? info.nameEn, category };
}

function extractMods(row: Record<string, unknown>, propCount: number, ownerName: string): string[] {
  const mods: string[] = [];
  const unmapped: string[] = [];
  for (let i = 1; i <= propCount; i++) {
    const code = row[`prop${i}`] as string | undefined;
    if (!code) continue;
    const min = row[`min${i}`] as number;
    const max = row[`max${i}`] as number;
    const par = row[`par${i}`] as string | number | undefined;
    const { text, uncertain } = convertMod(code, min, max, par);
    if (text === null) continue;
    if (uncertain) unmapped.push(`${code}(par=${par ?? "-"}, ${min}~${max})`);
    mods.push(text);
  }
  if (unmapped.length) manualReview.push(`- ${ownerName} mods 미확인/미변환: ${unmapped.join(", ")}`);
  return mods;
}

// ---------- 유니크 아이템 변환 ----------

const uniques: UniqueItem[] = [];
let skippedDisabled = 0;

for (const row of uniqueItemsRaw) {
  if (!row.code) {
    // disableChronicle 등 미구현 플레이스홀더 행(코드/수치 없음) — 실제 게임에 존재하지 않는 아이템
    skippedDisabled++;
    continue;
  }
  const nameEn = row.index;
  const nameKo = korNames[nameEn];
  if (!nameKo) manualReview.push(`- 유니크 한글명 미확인: ${nameEn}`);
  const { base, category } = resolveBase(row.code, nameEn);
  const mods = extractMods(row, 12, nameEn);

  uniques.push({
    id: makeId(nameEn),
    nameKo: nameKo ?? nameEn,
    nameEn,
    base,
    qlvl: row.lvl ?? 0,
    levelReq: row.lvlReq ?? 0,
    category,
    mods,
  });
}

// ---------- 세트 아이템 / 세트 변환 ----------

function extractPartialBonuses(row: Record<string, unknown>, ownerName: string): SetBonus[] {
  const byCount = new Map<number, string[]>();
  for (let n = 1; n <= 5; n++) {
    for (const l of ["a", "b", "c"]) {
      const code = row[`aprop${n}${l}`] as string | undefined;
      if (!code) continue;
      const min = row[`amin${n}${l}`] as number;
      const max = row[`amax${n}${l}`] as number;
      const par = row[`apar${n}${l}`] as string | number | undefined;
      const { text, uncertain } = convertMod(code, min, max, par);
      if (text === null) continue;
      if (uncertain) manualReview.push(`- ${ownerName} 부분세트보너스 미변환: ${code}(${min}~${max})`);
      const piecesRequired = n + 1; // aprop1x = 세트 아이템 2개 착용 시
      const arr = byCount.get(piecesRequired) ?? [];
      arr.push(text);
      byCount.set(piecesRequired, arr);
    }
  }
  return [...byCount.entries()]
    .sort(([a], [b]) => a - b)
    .map(([piecesRequired, mods]) => ({ piecesRequired, mods }));
}

const setItems: SetItem[] = [];

for (const row of setItemsRaw) {
  const nameEn = row.index;
  const nameKo = korNames[nameEn];
  if (!nameKo) manualReview.push(`- 세트아이템 한글명 미확인: ${nameEn}`);
  const { base, category } = resolveBase(row.code, nameEn);
  const mods = extractMods(row, 9, nameEn);
  const partialBonuses = extractPartialBonuses(row, nameEn);
  const id = makeId(nameEn);

  setItems.push({
    id,
    nameKo: nameKo ?? nameEn,
    nameEn,
    setId: slugify(row.set ?? ""),
    base,
    qlvl: row.lvl ?? 0,
    levelReq: row.lvlReq ?? 0,
    category,
    mods,
    partialBonuses,
  });
}

function extractSetPartialBonuses(row: Record<string, unknown>, ownerName: string): SetBonus[] {
  const byCount = new Map<number, string[]>();
  for (let n = 2; n <= 5; n++) {
    for (const l of ["a", "b"]) {
      const code = row[`PCode${n}${l}`] as string | undefined;
      if (!code) continue;
      const min = row[`PMin${n}${l}`] as number;
      const max = row[`PMax${n}${l}`] as number;
      const par = row[`PParam${n}${l}`] as string | number | undefined;
      const { text, uncertain } = convertMod(code, min, max, par);
      if (text === null) continue;
      if (uncertain) manualReview.push(`- ${ownerName} 세트 부분보너스 미변환: ${code}(${min}~${max})`);
      const arr = byCount.get(n) ?? [];
      arr.push(text);
      byCount.set(n, arr);
    }
  }
  return [...byCount.entries()]
    .sort(([a], [b]) => a - b)
    .map(([piecesRequired, mods]) => ({ piecesRequired, mods }));
}

function extractFullSetBonus(row: Record<string, unknown>, ownerName: string): string[] {
  const mods: string[] = [];
  for (let n = 1; n <= 8; n++) {
    const code = row[`FCode${n}`] as string | undefined;
    if (!code) continue;
    const min = row[`FMin${n}`] as number;
    const max = row[`FMax${n}`] as number;
    const par = row[`FParam${n}`] as string | number | undefined;
    const { text, uncertain } = convertMod(code, min, max, par);
    if (text === null) continue;
    if (uncertain) manualReview.push(`- ${ownerName} 풀세트보너스 미변환: ${code}(${min}~${max})`);
    mods.push(text);
  }
  return mods;
}

const sets: ItemSet[] = [];

for (const row of setsRaw) {
  const nameEn = row.name ?? row.index;
  const nameKo = korNames[nameEn];
  if (!nameKo) manualReview.push(`- 세트 한글명 미확인: ${nameEn}`);
  const setId = slugify(nameEn);
  const itemIds = setItems.filter((si) => si.setId === setId).map((si) => si.id);

  sets.push({
    id: setId,
    nameKo: nameKo ?? nameEn,
    nameEn,
    itemIds,
    partialSetBonuses: extractSetPartialBonuses(row, nameEn),
    fullSetBonus: extractFullSetBonus(row, nameEn),
  });
}

// ---------- 출력 ----------

writeFileSync(path.join(dataDir, "uniques.json"), JSON.stringify(uniques, null, 2) + "\n");
writeFileSync(path.join(dataDir, "sets.json"), JSON.stringify({ sets, setItems }, null, 2) + "\n");

console.log(`uniques.json: ${uniques.length}건 변환 (미구현 플레이스홀더 ${skippedDisabled}건 제외)`);
console.log(`sets.json: 세트 ${sets.length}개, 세트 아이템 ${setItems.length}건 변환`);
console.log(`수동 확인 필요 항목: ${manualReview.length}건 (scripts/CONVERT-MANUAL-REVIEW.md 참조)`);

const reviewDoc = [
  "# CONVERT-MANUAL-REVIEW.md — T2.1 변환 자동 로그 (convert_data.ts 실행 결과)",
  "",
  "이 파일은 `pnpm exec tsx scripts/convert_data.ts` 실행 시 자동 생성/갱신된다.",
  "한글명 미확인, 베이스 아이템 정보 누락, mods 미변환 스탯 코드를 모아둔다 — PLAN.md 검증 필요 절로 옮길 항목을 여기서 추린다.",
  "",
  `- 총 ${manualReview.length}건`,
  "",
  ...manualReview,
  "",
].join("\n");
writeFileSync(path.join(scriptDir, "CONVERT-MANUAL-REVIEW.md"), reviewDoc);
