// 크래프팅 탭 — 계열(블러드/캐스터/세이프티/히트파워) 드롭다운 + 슬롯별 목록/상세
import { useMemo, useState } from "react";
import {
  ButtonItem,
  Dropdown,
  Field,
  PanelSection,
  PanelSectionRow,
  type DropdownOption,
} from "@decky/ui";

import craftsData from "../../data/crafts.json";
import runesData from "../../data/runes.json";
import type { CraftRecipe, CraftRecipeType, Rune } from "../types";
import { CRAFT_TYPE_LABELS, CRAFT_TYPE_ORDER, groupCraftsByType } from "../lib/group";
import { secondaryLineStyle } from "../lib/styles";

const crafts = craftsData as CraftRecipe[];
const runes = runesData as Rune[];
const runeById = new Map(runes.map((r) => [r.id, r]));

function runeLabel(runeId: string): string {
  const rune = runeById.get(runeId);
  return rune ? `${rune.nameKo} (${rune.nameEn})` : runeId;
}

function CraftDetail({
  craft,
  onBack,
}: {
  craft: CraftRecipe;
  onBack: () => void;
}) {
  return (
    <PanelSection title={`${CRAFT_TYPE_LABELS[craft.type]} — ${craft.slot}`}>
      <PanelSectionRow>
        <ButtonItem layout="below" onClick={onBack}>
          ← 목록으로
        </ButtonItem>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="베이스 아이템">{craft.base}</Field>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="룬">{runeLabel(craft.rune)}</Field>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="보석">{craft.gem}</Field>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="고정 옵션" bottomSeparator="none">
          <div>
            {craft.fixedMods.map((mod, i) => (
              <div key={i}>{mod}</div>
            ))}
          </div>
        </Field>
      </PanelSectionRow>
    </PanelSection>
  );
}

export function CraftingTab() {
  const groups = useMemo(() => groupCraftsByType(crafts), []);
  const [type, setType] = useState<CraftRecipeType>(CRAFT_TYPE_ORDER[0]);
  const [selected, setSelected] = useState<CraftRecipe | null>(null);

  const typeOptions = useMemo<DropdownOption[]>(
    () =>
      groups.map((g) => ({ data: g.type, label: CRAFT_TYPE_LABELS[g.type] })),
    [groups],
  );

  const current = groups.find((g) => g.type === type)?.crafts ?? [];

  if (selected) {
    return <CraftDetail craft={selected} onBack={() => setSelected(null)} />;
  }

  return (
    <PanelSection title="크래프팅">
      <PanelSectionRow>
        <Dropdown
          rgOptions={typeOptions}
          selectedOption={type}
          strDefaultLabel={CRAFT_TYPE_LABELS[type]}
          onChange={(opt) => setType(opt.data)}
        />
      </PanelSectionRow>
      {current.length === 0 ? (
        <PanelSectionRow>이 계열의 레시피가 없어</PanelSectionRow>
      ) : (
        current.map((craft) => (
          <PanelSectionRow key={craft.id}>
            <ButtonItem layout="below" onClick={() => setSelected(craft)}>
              <div>{craft.slot}</div>
              <div style={secondaryLineStyle}>
                {runeLabel(craft.rune)} + {craft.gem}
              </div>
            </ButtonItem>
          </PanelSectionRow>
        ))
      )}
    </PanelSection>
  );
}
