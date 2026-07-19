// 아이템 탭 — 유니크/세트 전환 + 카테고리 브라우징 + 검색(초성 포함), 세트 상세는 부분/풀셋 보너스까지 표시
import { useMemo, useState } from "react";
import {
  ButtonItem,
  Dropdown,
  Field,
  PanelSection,
  PanelSectionRow,
  TextField,
  type DropdownOption,
} from "@decky/ui";

import uniquesData from "../../data/uniques.json";
import setsData from "../../data/sets.json";
import type { ItemSet, SetItem, UniqueItem } from "../types";
import {
  buildItemIndex,
  categoriesForKind,
  categoryLabel,
  DEFAULT_ITEM_FILTERS,
  filterItemIndex,
  type IndexedItem,
  type ItemFilters,
  type ItemKind,
} from "../lib/index";
import { secondaryLineStyle } from "../lib/styles";

const uniques = uniquesData as UniqueItem[];
const { sets, setItems } = setsData as { sets: ItemSet[]; setItems: SetItem[] };
const itemIndex = buildItemIndex(uniques, setItems);
const setById = new Map(sets.map((s) => [s.id, s]));

function itemSubLabel(entry: IndexedItem): string {
  return `${entry.item.base} · ${categoryLabel(entry.item.category)}`;
}

interface DetailProps {
  entry: IndexedItem;
  onBack: () => void;
}

function UniqueDetail({ entry, onBack }: DetailProps) {
  const item = entry.item as UniqueItem;
  return (
    <PanelSection title={`${item.nameKo} (${item.nameEn})`}>
      <PanelSectionRow>
        <ButtonItem layout="below" onClick={onBack}>
          ← 목록으로
        </ButtonItem>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="베이스">{item.base}</Field>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="카테고리">{categoryLabel(item.category)}</Field>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="퀄리티 레벨">{item.qlvl}</Field>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="요구 레벨">{item.levelReq}</Field>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="옵션" bottomSeparator="none">
          <div>
            {item.mods.map((mod, i) => (
              <div key={i}>{mod}</div>
            ))}
          </div>
        </Field>
      </PanelSectionRow>
    </PanelSection>
  );
}

function SetDetail({ entry, onBack }: DetailProps) {
  const item = entry.item as SetItem;
  const set = setById.get(item.setId);
  const siblingNames = (set?.itemIds ?? [])
    .filter((id) => id !== item.id)
    .map((id) => setItems.find((s) => s.id === id)?.nameKo ?? id);

  return (
    <PanelSection title={`${item.nameKo} (${item.nameEn})`}>
      <PanelSectionRow>
        <ButtonItem layout="below" onClick={onBack}>
          ← 목록으로
        </ButtonItem>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="세트">{set?.nameKo ?? item.setId}</Field>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="베이스">{item.base}</Field>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="카테고리">{categoryLabel(item.category)}</Field>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="요구 레벨">{item.levelReq}</Field>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="세트 구성">{siblingNames.join(", ") || "없음"}</Field>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="고유 옵션" bottomSeparator="none">
          <div>
            {item.mods.map((mod, i) => (
              <div key={i}>{mod}</div>
            ))}
          </div>
        </Field>
      </PanelSectionRow>
      {item.partialBonuses.length > 0 && (
        <PanelSectionRow>
          <Field label="부분 세트 보너스" bottomSeparator="none">
            <div>
              {item.partialBonuses.map((bonus) => (
                <div key={bonus.piecesRequired}>
                  <div style={secondaryLineStyle}>{bonus.piecesRequired}세트</div>
                  {bonus.mods.map((mod, i) => (
                    <div key={i}>{mod}</div>
                  ))}
                </div>
              ))}
            </div>
          </Field>
        </PanelSectionRow>
      )}
      {set && set.fullSetBonus.length > 0 && (
        <PanelSectionRow>
          <Field label="풀 세트 보너스" bottomSeparator="none">
            <div>
              {set.fullSetBonus.map((mod, i) => (
                <div key={i}>{mod}</div>
              ))}
            </div>
          </Field>
        </PanelSectionRow>
      )}
    </PanelSection>
  );
}

export function ItemsTab() {
  const [filters, setFilters] = useState<ItemFilters>(DEFAULT_ITEM_FILTERS);
  const [selected, setSelected] = useState<IndexedItem | null>(null);

  const categoryOptions = useMemo<DropdownOption[]>(
    () => [
      { data: null, label: "카테고리 전체" },
      ...categoriesForKind(itemIndex, filters.kind).map((category) => ({
        data: category,
        label: categoryLabel(category),
      })),
    ],
    [filters.kind],
  );

  const filtered = useMemo(() => filterItemIndex(itemIndex, filters), [filters]);

  function setKind(kind: ItemKind) {
    setFilters((f) => ({ ...f, kind, category: null }));
  }

  if (selected) {
    return selected.kind === "unique" ? (
      <UniqueDetail entry={selected} onBack={() => setSelected(null)} />
    ) : (
      <SetDetail entry={selected} onBack={() => setSelected(null)} />
    );
  }

  return (
    <PanelSection title="아이템">
      <PanelSectionRow>
        <ButtonItem layout="below" onClick={() => setKind("unique")}>
          {filters.kind === "unique" ? "● " : "○ "}유니크
        </ButtonItem>
      </PanelSectionRow>
      <PanelSectionRow>
        <ButtonItem layout="below" onClick={() => setKind("set")}>
          {filters.kind === "set" ? "● " : "○ "}세트
        </ButtonItem>
      </PanelSectionRow>
      <PanelSectionRow>
        <TextField
          label="검색 (이름·베이스, 초성 가능)"
          value={filters.query}
          bShowClearAction
          onChange={(e) =>
            setFilters((f) => ({ ...f, query: e.target.value }))
          }
        />
      </PanelSectionRow>
      <PanelSectionRow>
        <Dropdown
          rgOptions={categoryOptions}
          selectedOption={filters.category}
          strDefaultLabel="카테고리 전체"
          onChange={(opt) =>
            setFilters((f) => ({ ...f, category: opt.data }))
          }
        />
      </PanelSectionRow>
      {filtered.length === 0 ? (
        <PanelSectionRow>조건에 맞는 아이템이 없어</PanelSectionRow>
      ) : (
        filtered.map((entry) => (
          <PanelSectionRow key={entry.item.id}>
            <ButtonItem layout="below" onClick={() => setSelected(entry)}>
              <div>
                {entry.item.nameKo} ({entry.item.nameEn})
              </div>
              <div style={secondaryLineStyle}>{itemSubLabel(entry)}</div>
            </ButtonItem>
          </PanelSectionRow>
        ))
      )}
    </PanelSection>
  );
}
