// 룬워드 탭 — 카드형 목록 + 필터(텍스트/소켓/베이스/래더) + 상세 뷰
import { useMemo, useState } from "react";
import {
  ButtonItem,
  Dropdown,
  Field,
  PanelSection,
  PanelSectionRow,
  TextField,
  ToggleField,
  type DropdownOption,
} from "@decky/ui";

import runewordsData from "../../data/runewords.json";
import runesData from "../../data/runes.json";
import type { Rune, Runeword } from "../types";
import {
  DEFAULT_RUNEWORD_FILTERS,
  filterRunewords,
  uniqueBases,
  uniqueSocketCounts,
  type RunewordFilters,
} from "../lib/search";
import { secondaryLineStyle } from "../lib/styles";

const runewords = runewordsData as Runeword[];
const runes = runesData as Rune[];
const runeById = new Map(runes.map((r) => [r.id, r]));

function runeSequenceLabel(runeword: Runeword): string {
  return runeword.runes
    .map((id) => runeById.get(id)?.nameKo ?? id)
    .join(" + ");
}

interface RunewordDetailProps {
  runeword: Runeword;
  onBack: () => void;
}

function RunewordDetail({ runeword, onBack }: RunewordDetailProps) {
  return (
    <PanelSection title={`${runeword.nameKo} (${runeword.nameEn})`}>
      <PanelSectionRow>
        <ButtonItem layout="below" onClick={onBack}>
          ← 목록으로
        </ButtonItem>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="룬 순서">{runeSequenceLabel(runeword)}</Field>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="요구 레벨">{runeword.levelReq}</Field>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="소켓 수">{runeword.sockets}</Field>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="베이스">{runeword.bases.join(", ")}</Field>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="래더 전용">{runeword.ladderOnly ? "예" : "아니오"}</Field>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="패치">{runeword.patchAdded}</Field>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="옵션" bottomSeparator="none">
          <div>
            {runeword.mods.map((mod, i) => (
              <div key={i}>{mod}</div>
            ))}
          </div>
        </Field>
      </PanelSectionRow>
    </PanelSection>
  );
}

export function RunewordsTab() {
  const [filters, setFilters] = useState<RunewordFilters>(DEFAULT_RUNEWORD_FILTERS);
  const [selected, setSelected] = useState<Runeword | null>(null);

  const socketOptions = useMemo<DropdownOption[]>(
    () => [
      { data: null, label: "소켓 전체" },
      ...uniqueSocketCounts(runewords).map((sockets) => ({
        data: sockets,
        label: `${sockets}소켓`,
      })),
    ],
    [],
  );

  const baseOptions = useMemo<DropdownOption[]>(
    () => [
      { data: null, label: "베이스 전체" },
      ...uniqueBases(runewords).map((base) => ({ data: base, label: base })),
    ],
    [],
  );

  const filtered = useMemo(
    () => filterRunewords(runewords, runes, filters),
    [filters],
  );

  if (selected) {
    return <RunewordDetail runeword={selected} onBack={() => setSelected(null)} />;
  }

  return (
    <PanelSection title="룬워드">
      <PanelSectionRow>
        <TextField
          label="검색 (이름·룬, 초성 가능)"
          value={filters.query}
          bShowClearAction
          onChange={(e) =>
            setFilters((f) => ({ ...f, query: e.target.value }))
          }
        />
      </PanelSectionRow>
      <PanelSectionRow>
        <Dropdown
          rgOptions={socketOptions}
          selectedOption={filters.sockets}
          strDefaultLabel="소켓 전체"
          onChange={(opt) =>
            setFilters((f) => ({ ...f, sockets: opt.data }))
          }
        />
      </PanelSectionRow>
      <PanelSectionRow>
        <Dropdown
          rgOptions={baseOptions}
          selectedOption={filters.base}
          strDefaultLabel="베이스 전체"
          onChange={(opt) => setFilters((f) => ({ ...f, base: opt.data }))}
        />
      </PanelSectionRow>
      <PanelSectionRow>
        <ToggleField
          label="래더 전용만"
          checked={filters.ladderOnly}
          onChange={(checked) =>
            setFilters((f) => ({ ...f, ladderOnly: checked }))
          }
        />
      </PanelSectionRow>
      {filtered.length === 0 ? (
        <PanelSectionRow>조건에 맞는 룬워드가 없어</PanelSectionRow>
      ) : (
        filtered.map((rw) => (
          <PanelSectionRow key={rw.id}>
            <ButtonItem layout="below" onClick={() => setSelected(rw)}>
              <div>
                {rw.nameKo} ({rw.nameEn})
              </div>
              <div style={secondaryLineStyle}>{runeSequenceLabel(rw)}</div>
            </ButtonItem>
          </PanelSectionRow>
        ))
      )}
    </PanelSection>
  );
}
