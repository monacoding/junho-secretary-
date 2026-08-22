// 파밍 탭 필터/그룹핑 순수 함수 테스트
import { describe, expect, it } from "vitest";
import {
  DAMAGE_TYPE_ORDER,
  filterZonesByImmunity,
  groupZonesByAct,
} from "../src/lib/farming";
import type { FarmingZone } from "../src/types";

const zones: FarmingZone[] = [
  { id: "a", nameKo: "지역A", nameEn: "Zone A", act: 4, immunities: ["fire", "cold"] },
  { id: "b", nameKo: "지역B", nameEn: "Zone B", act: 2, immunities: ["poison"] },
  { id: "c", nameKo: "지역C", nameEn: "Zone C", act: 1, immunities: [] },
];

describe("filterZonesByImmunity", () => {
  it("선택이 없으면 전체 지역을 반환한다", () => {
    expect(filterZonesByImmunity(zones, [])).toEqual(zones);
  });

  it("선택한 타입에 면역인 지역을 제외한다", () => {
    const result = filterZonesByImmunity(zones, ["fire"]);
    expect(result.map((z) => z.id)).toEqual(["b", "c"]);
  });

  it("여러 타입 선택 시 하나라도 걸리면 제외한다", () => {
    const result = filterZonesByImmunity(zones, ["cold", "poison"]);
    expect(result.map((z) => z.id)).toEqual(["c"]);
  });

  it("면역이 없는 지역은 어떤 선택에도 항상 남는다", () => {
    const result = filterZonesByImmunity(zones, [
      "physical",
      "fire",
      "cold",
      "lightning",
      "poison",
      "magic",
    ]);
    expect(result.map((z) => z.id)).toEqual(["c"]);
  });
});

describe("groupZonesByAct", () => {
  it("액트 오름차순으로 그룹핑한다", () => {
    const groups = groupZonesByAct(zones);
    expect(groups.map((g) => g.act)).toEqual([1, 2, 4]);
  });

  it("각 그룹의 지역이 올바르게 묶인다", () => {
    const groups = groupZonesByAct(zones);
    expect(groups.find((g) => g.act === 4)?.zones.map((z) => z.id)).toEqual(["a"]);
  });
});

describe("DAMAGE_TYPE_ORDER", () => {
  it("6종 데미지 타입을 전부 포함한다", () => {
    expect(DAMAGE_TYPE_ORDER).toHaveLength(6);
  });
});
