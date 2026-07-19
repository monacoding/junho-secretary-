// 파밍 탭 — 섹션 아코디언(지역 면역표/카운테스·헬포지 룬범위/갬블 ilvl/라주크 소켓/용병/레벨구간별 사냥터)
import { useMemo, useState } from "react";
import { ButtonItem, Field, PanelSection, PanelSectionRow } from "@decky/ui";

import farmingData from "../../data/farming.json";
import type {
  DamageType,
  FarmingData,
  FarmingZone,
  GambleIlvlEntry,
  LarzukSocketEntry,
  LevelingZone,
  MercenarySummary,
  RuneRange,
} from "../types";
import {
  DAMAGE_TYPE_LABELS,
  DAMAGE_TYPE_ORDER,
  filterZonesByImmunity,
  groupZonesByAct,
} from "../lib/farming";
import { secondaryLineStyle } from "../lib/styles";

const farming = farmingData as FarmingData;

const RUNE_LABELS: Record<string, string> = {
  el: "엘", eld: "엘드", tir: "티르", nef: "네프", eth: "에스", ith: "이스",
  tal: "탈", ral: "랄", ort: "오르트", thul: "툴", amn: "앰", sol: "솔",
  shael: "샤엘", dol: "돌", hel: "헬", io: "이오", lum: "룸", ko: "코",
  fal: "팔", lem: "렘", pul: "풀", um: "움", mal: "말", ist: "이스트",
  gul: "굴", vex: "벡스", ohm: "옴", lo: "로", sur: "수르", ber: "베르",
  jah: "자", cham: "챔", zod: "조드",
};

function runeLabel(id: string): string {
  return RUNE_LABELS[id] ?? id;
}

const DIFFICULTY_LABELS: Record<string, string> = {
  normal: "노말",
  nightmare: "나이트메어",
  hell: "헬",
};

type SectionId =
  | "zones"
  | "countess-hellforge"
  | "gamble"
  | "larzuk"
  | "mercenaries"
  | "leveling";

const SECTIONS: { id: SectionId; title: string }[] = [
  { id: "zones", title: "지역별 면역표" },
  { id: "countess-hellforge", title: "카운테스 / 헬포지 룬 범위" },
  { id: "gamble", title: "갬블 ilvl 표" },
  { id: "larzuk", title: "라주크 소켓 표" },
  { id: "mercenaries", title: "용병 요약" },
  { id: "leveling", title: "레벨 구간별 사냥터" },
];

function ZoneRow({ zone }: { zone: FarmingZone }) {
  const immuneLabel =
    zone.immunities.length === 0
      ? "면역 없음"
      : zone.immunities.map((imm) => DAMAGE_TYPE_LABELS[imm]).join(", ");
  return (
    <PanelSectionRow>
      <Field label={`${zone.nameKo} (Act ${zone.act})`} bottomSeparator="standard">
        <div>{immuneLabel}</div>
        {zone.boss && <div style={secondaryLineStyle}>보스: {zone.boss}</div>}
        {zone.notesKo && <div style={secondaryLineStyle}>{zone.notesKo}</div>}
        {zone.uncertain && (
          <div style={secondaryLineStyle}>⚠ 확인 필요: {zone.uncertainNote}</div>
        )}
      </Field>
    </PanelSectionRow>
  );
}

function ZonesSection() {
  const [selected, setSelected] = useState<Set<DamageType>>(new Set());

  function toggle(type: DamageType) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  }

  const filtered = useMemo(
    () => filterZonesByImmunity(farming.zones, [...selected]),
    [selected],
  );
  const groups = useMemo(() => groupZonesByAct(filtered), [filtered]);

  return (
    <>
      <PanelSectionRow>
        <div style={secondaryLineStyle}>
          내 빌드 데미지 타입 선택 → 면역 없는 지역만 표시
        </div>
      </PanelSectionRow>
      {DAMAGE_TYPE_ORDER.map((type) => (
        <PanelSectionRow key={type}>
          <ButtonItem layout="below" onClick={() => toggle(type)}>
            {selected.has(type) ? "☑ " : "☐ "}
            {DAMAGE_TYPE_LABELS[type]}
          </ButtonItem>
        </PanelSectionRow>
      ))}
      <PanelSectionRow>
        <div style={secondaryLineStyle}>
          {filtered.length}/{farming.zones.length}개 지역 표시 중
        </div>
      </PanelSectionRow>
      {groups.map((group) => (
        <div key={group.act}>
          {group.zones.map((zone) => (
            <ZoneRow key={zone.id} zone={zone} />
          ))}
        </div>
      ))}
    </>
  );
}

function RuneRangeRow({ range }: { range: RuneRange }) {
  return (
    <PanelSectionRow>
      <Field label={DIFFICULTY_LABELS[range.difficulty]} bottomSeparator="standard">
        <div>
          {runeLabel(range.runeMin)} ~ {runeLabel(range.runeMax)}
        </div>
        {range.notesKo && <div style={secondaryLineStyle}>{range.notesKo}</div>}
        {range.uncertain && (
          <div style={secondaryLineStyle}>⚠ 확인 필요: {range.uncertainNote}</div>
        )}
      </Field>
    </PanelSectionRow>
  );
}

function CountessHellforgeSection() {
  return (
    <>
      <PanelSectionRow>
        <div style={secondaryLineStyle}>카운테스 (Act 1, 트리스트럼 지하)</div>
      </PanelSectionRow>
      {farming.countessRunes.map((r) => (
        <RuneRangeRow key={`countess-${r.difficulty}`} range={r} />
      ))}
      <PanelSectionRow>
        <div style={secondaryLineStyle}>헬포지 (Act 5, 배신의 화로)</div>
      </PanelSectionRow>
      {farming.hellforgeRunes.map((r) => (
        <RuneRangeRow key={`hellforge-${r.difficulty}`} range={r} />
      ))}
    </>
  );
}

function GambleSection() {
  return (
    <>
      <PanelSectionRow>
        <Field label="공식" bottomSeparator="standard">
          {farming.gamble.formula}
        </Field>
      </PanelSectionRow>
      {farming.gamble.examples.map((e: GambleIlvlEntry) => (
        <PanelSectionRow key={e.charLevel}>
          <Field label={`레벨 ${e.charLevel}`}>
            ilvl {e.ilvlMin} ~ {e.ilvlMax}
          </Field>
        </PanelSectionRow>
      ))}
      {farming.gamble.notesKo && (
        <PanelSectionRow>
          <div style={secondaryLineStyle}>{farming.gamble.notesKo}</div>
        </PanelSectionRow>
      )}
    </>
  );
}

function LarzukSection() {
  return (
    <>
      <PanelSectionRow>
        <div style={secondaryLineStyle}>{farming.larzukNotesKo}</div>
      </PanelSectionRow>
      {farming.larzukSockets.map((entry: LarzukSocketEntry, i: number) => (
        <PanelSectionRow key={`${entry.category}-${entry.ilvlRange}`}>
          <Field
            label={`${entry.category} (ilvl ${entry.ilvlRange})`}
            bottomSeparator={i === farming.larzukSockets.length - 1 ? "none" : "standard"}
          >
            최대 {entry.maxSockets}소켓
          </Field>
        </PanelSectionRow>
      ))}
    </>
  );
}

function MercenariesSection() {
  return (
    <>
      {farming.mercenaries.map((m: MercenarySummary, i: number) => (
        <PanelSectionRow key={`${m.act}-${m.nameKo}`}>
          <Field
            label={`Act ${m.act} — ${m.nameKo}${m.popular ? " ★" : ""}`}
            bottomSeparator={i === farming.mercenaries.length - 1 ? "none" : "standard"}
          >
            <div>{m.auraOrSkills.join(" / ")}</div>
            {m.notesKo && <div style={secondaryLineStyle}>{m.notesKo}</div>}
          </Field>
        </PanelSectionRow>
      ))}
    </>
  );
}

function LevelingSection() {
  return (
    <>
      {farming.levelingZones.map((z: LevelingZone, i: number) => (
        <PanelSectionRow key={z.levelRange}>
          <Field
            label={`레벨 ${z.levelRange}`}
            bottomSeparator={i === farming.levelingZones.length - 1 ? "none" : "standard"}
          >
            <div>{z.zoneKo}</div>
            {z.notesKo && <div style={secondaryLineStyle}>{z.notesKo}</div>}
          </Field>
        </PanelSectionRow>
      ))}
    </>
  );
}

function sectionContent(id: SectionId) {
  switch (id) {
    case "zones":
      return <ZonesSection />;
    case "countess-hellforge":
      return <CountessHellforgeSection />;
    case "gamble":
      return <GambleSection />;
    case "larzuk":
      return <LarzukSection />;
    case "mercenaries":
      return <MercenariesSection />;
    case "leveling":
      return <LevelingSection />;
  }
}

export function FarmingTab() {
  const [expanded, setExpanded] = useState<Set<SectionId>>(new Set(["zones"]));

  function toggle(id: SectionId) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <>
      {SECTIONS.map((section) => {
        const isOpen = expanded.has(section.id);
        return (
          <PanelSection key={section.id} title={section.title}>
            <PanelSectionRow>
              <ButtonItem layout="below" onClick={() => toggle(section.id)}>
                {isOpen ? "▼ 접기" : "▶ 펼치기"}
              </ButtonItem>
            </PanelSectionRow>
            {isOpen && sectionContent(section.id)}
          </PanelSection>
        );
      })}
    </>
  );
}
