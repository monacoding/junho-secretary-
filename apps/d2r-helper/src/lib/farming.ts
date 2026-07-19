// 파밍 탭 공용 순수 함수 — 데미지 타입 멀티선택 → 면역 없는 지역만 필터, 액트별 그룹핑
import type { DamageType, FarmingZone } from "../types";

export const DAMAGE_TYPE_LABELS: Record<DamageType, string> = {
  physical: "물리",
  fire: "화염",
  cold: "냉기",
  lightning: "전기",
  poison: "독",
  magic: "마법",
};

export const DAMAGE_TYPE_ORDER: DamageType[] = [
  "physical",
  "fire",
  "cold",
  "lightning",
  "poison",
  "magic",
];

/** 선택한 데미지 타입 중 하나라도 면역인 지역을 제외하고 반환(선택 없으면 전체 반환) */
export function filterZonesByImmunity(
  zones: FarmingZone[],
  selectedTypes: DamageType[],
): FarmingZone[] {
  if (selectedTypes.length === 0) return zones;
  return zones.filter(
    (zone) => !zone.immunities.some((imm) => selectedTypes.includes(imm)),
  );
}

/** 지역을 액트(1~5) 오름차순으로 그룹핑 */
export function groupZonesByAct(
  zones: FarmingZone[],
): { act: number; zones: FarmingZone[] }[] {
  const acts = [...new Set(zones.map((z) => z.act))].sort((a, b) => a - b);
  return acts.map((act) => ({
    act,
    zones: zones.filter((z) => z.act === act),
  }));
}
