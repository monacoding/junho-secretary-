// 브레이크포인트 탭 — 직업 드롭다운 + 스탯/폼 선택 → 프레임/필요수치 2열 표
import { useMemo, useState } from "react";
import {
  Dropdown,
  Field,
  PanelSection,
  PanelSectionRow,
  type DropdownOption,
} from "@decky/ui";

import breakpointsData from "../../data/breakpoints.json";
import type { BreakpointStat, BreakpointTable } from "../types";
import {
  BREAKPOINT_STAT_LABELS,
  findBreakpointTables,
  statsForClass,
  uniqueClasses,
} from "../lib/group";

const breakpoints = breakpointsData as BreakpointTable[];

export function BreakpointsTab() {
  const classes = useMemo(() => uniqueClasses(breakpoints), []);
  const [klass, setKlass] = useState(classes[0]);

  const stats = useMemo(() => statsForClass(breakpoints, klass), [klass]);
  const [stat, setStat] = useState<BreakpointStat>(stats[0]);

  const tables = useMemo(
    () => findBreakpointTables(breakpoints, klass, stat),
    [klass, stat],
  );
  const [formIndex, setFormIndex] = useState(0);
  const table = tables[Math.min(formIndex, tables.length - 1)];

  const classOptions = useMemo<DropdownOption[]>(
    () => classes.map((c) => ({ data: c, label: c })),
    [classes],
  );

  const statOptions = useMemo<DropdownOption[]>(
    () => stats.map((s) => ({ data: s, label: BREAKPOINT_STAT_LABELS[s] })),
    [stats],
  );

  const formOptions = useMemo<DropdownOption[]>(
    () =>
      tables.map((t, i) => ({ data: i, label: t.form ?? "기본" })),
    [tables],
  );

  function onClassChange(opt: { data: string }) {
    const nextStats = statsForClass(breakpoints, opt.data);
    setKlass(opt.data);
    setStat(nextStats[0]);
    setFormIndex(0);
  }

  function onStatChange(opt: { data: BreakpointStat }) {
    setStat(opt.data);
    setFormIndex(0);
  }

  return (
    <PanelSection title="브레이크포인트">
      <PanelSectionRow>
        <Dropdown
          rgOptions={classOptions}
          selectedOption={klass}
          strDefaultLabel={klass}
          onChange={onClassChange}
        />
      </PanelSectionRow>
      <PanelSectionRow>
        <Dropdown
          rgOptions={statOptions}
          selectedOption={stat}
          strDefaultLabel={BREAKPOINT_STAT_LABELS[stat]}
          onChange={onStatChange}
        />
      </PanelSectionRow>
      {tables.length > 1 && (
        <PanelSectionRow>
          <Dropdown
            rgOptions={formOptions}
            selectedOption={formIndex}
            strDefaultLabel={tables[formIndex]?.form ?? "기본"}
            onChange={(opt) => setFormIndex(opt.data)}
          />
        </PanelSectionRow>
      )}
      {!table ? (
        <PanelSectionRow>이 조합의 브레이크포인트 데이터가 없어</PanelSectionRow>
      ) : (
        table.frames.map((f, i) => (
          <PanelSectionRow key={f.frame}>
            <Field
              label={`${f.frame}프레임`}
              bottomSeparator={i === table.frames.length - 1 ? "none" : "standard"}
            >
              필요 수치 {f.value}
            </Field>
          </PanelSectionRow>
        ))
      )}
    </PanelSection>
  );
}
