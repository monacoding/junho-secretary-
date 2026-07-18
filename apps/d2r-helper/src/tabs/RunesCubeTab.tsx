// 룬·큐브 탭 — 룬 등급표(order 정렬·부위별 옵션)와 큐브 레시피(카테고리별 아코디언)를 전환해서 보여줌
import { useMemo, useState } from "react";
import { ButtonItem, Field, PanelSection, PanelSectionRow } from "@decky/ui";

import runesData from "../../data/runes.json";
import cubeRecipesData from "../../data/cube_recipes.json";
import type { CubeRecipe, CubeRecipeCategory, Rune } from "../types";
import {
  CUBE_CATEGORY_LABELS,
  groupCubeRecipesByCategory,
  sortRunesByOrder,
} from "../lib/group";
import { secondaryLineStyle } from "../lib/styles";

const runes = runesData as Rune[];
const cubeRecipes = cubeRecipesData as CubeRecipe[];

type ViewMode = "runes" | "cube";

function RuneDetail({ rune, onBack }: { rune: Rune; onBack: () => void }) {
  return (
    <PanelSection title={`${rune.nameKo} (${rune.nameEn})`}>
      <PanelSectionRow>
        <ButtonItem layout="below" onClick={onBack}>
          ← 목록으로
        </ButtonItem>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="요구 레벨">{rune.level === 0 ? "없음" : rune.level}</Field>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="무기 소켓">{rune.weaponMod}</Field>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="방어구 소켓">{rune.armorMod}</Field>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="방패 소켓" bottomSeparator="none">
          {rune.shieldMod}
        </Field>
      </PanelSectionRow>
    </PanelSection>
  );
}

function RunesList() {
  const sorted = useMemo(() => sortRunesByOrder(runes), []);
  const [selected, setSelected] = useState<Rune | null>(null);

  if (selected) {
    return <RuneDetail rune={selected} onBack={() => setSelected(null)} />;
  }

  return (
    <PanelSection title="룬 등급표">
      {sorted.map((rune) => (
        <PanelSectionRow key={rune.id}>
          <ButtonItem layout="below" onClick={() => setSelected(rune)}>
            <div>
              {rune.order}. {rune.nameKo} ({rune.nameEn})
            </div>
            <div style={secondaryLineStyle}>
              요구 레벨 {rune.level === 0 ? "없음" : rune.level}
            </div>
          </ButtonItem>
        </PanelSectionRow>
      ))}
    </PanelSection>
  );
}

function CubeRecipeDetail({
  recipe,
  onBack,
}: {
  recipe: CubeRecipe;
  onBack: () => void;
}) {
  return (
    <PanelSection title={CUBE_CATEGORY_LABELS[recipe.category]}>
      <PanelSectionRow>
        <ButtonItem layout="below" onClick={onBack}>
          ← 목록으로
        </ButtonItem>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="재료">
          <div>
            {recipe.inputs.map((input, i) => (
              <div key={i}>{input}</div>
            ))}
          </div>
        </Field>
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="결과" bottomSeparator={recipe.notesKo ? "standard" : "none"}>
          {recipe.output}
        </Field>
      </PanelSectionRow>
      {recipe.notesKo && (
        <PanelSectionRow>
          <Field label="비고" bottomSeparator="none">
            {recipe.notesKo}
          </Field>
        </PanelSectionRow>
      )}
    </PanelSection>
  );
}

function CubeRecipesList() {
  const groups = useMemo(() => groupCubeRecipesByCategory(cubeRecipes), []);
  const [expanded, setExpanded] = useState<Set<CubeRecipeCategory>>(new Set());
  const [selected, setSelected] = useState<CubeRecipe | null>(null);

  if (selected) {
    return (
      <CubeRecipeDetail recipe={selected} onBack={() => setSelected(null)} />
    );
  }

  function toggle(category: CubeRecipeCategory) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  }

  return (
    <PanelSection title="큐브 레시피">
      {groups.map(({ category, recipes }) => {
        const isOpen = expanded.has(category);
        return (
          <div key={category}>
            <PanelSectionRow>
              <ButtonItem layout="below" onClick={() => toggle(category)}>
                {isOpen ? "▼ " : "▶ "}
                {CUBE_CATEGORY_LABELS[category]} ({recipes.length})
              </ButtonItem>
            </PanelSectionRow>
            {isOpen &&
              recipes.map((recipe) => (
                <PanelSectionRow key={recipe.id}>
                  <ButtonItem
                    layout="below"
                    onClick={() => setSelected(recipe)}
                  >
                    <div>{recipe.inputs.join(" + ")}</div>
                    <div style={secondaryLineStyle}>→ {recipe.output}</div>
                  </ButtonItem>
                </PanelSectionRow>
              ))}
          </div>
        );
      })}
    </PanelSection>
  );
}

export function RunesCubeTab() {
  const [view, setView] = useState<ViewMode>("runes");

  return (
    <>
      <PanelSection>
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={() => setView("runes")}>
            {view === "runes" ? "● " : "○ "}룬 등급표
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={() => setView("cube")}>
            {view === "cube" ? "● " : "○ "}큐브 레시피
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>
      {view === "runes" ? <RunesList /> : <CubeRecipesList />}
    </>
  );
}
