// D2R Helper 퀵 액세스 패널: 타이틀 + 룬워드/룬·큐브/크래프팅/브레이크포인트 4개 탭 진입점
import { Tabs, staticClasses } from "@decky/ui";
import { definePlugin } from "@decky/api";
import { useState } from "react";
import { GiRuneStone } from "react-icons/gi";

import { RunewordsTab } from "./tabs/RunewordsTab";
import { RunesCubeTab } from "./tabs/RunesCubeTab";
import { CraftingTab } from "./tabs/CraftingTab";
import { BreakpointsTab } from "./tabs/BreakpointsTab";
import { FarmingTab } from "./tabs/FarmingTab";
import { ItemsTab } from "./tabs/ItemsTab";

function Content() {
  const [activeTab, setActiveTab] = useState("runewords");

  return (
    <Tabs
      activeTab={activeTab}
      onShowTab={setActiveTab}
      tabs={[
        { id: "runewords", title: "룬워드", content: <RunewordsTab /> },
        { id: "runes-cube", title: "룬·큐브", content: <RunesCubeTab /> },
        { id: "crafting", title: "크래프팅", content: <CraftingTab /> },
        { id: "breakpoints", title: "브레이크포인트", content: <BreakpointsTab /> },
        { id: "items", title: "아이템", content: <ItemsTab /> },
        { id: "farming", title: "파밍", content: <FarmingTab /> },
      ]}
    />
  );
}

export default definePlugin(() => {
  return {
    name: "D2R Helper",
    titleView: <div className={staticClasses.Title}>D2R Helper</div>,
    content: <Content />,
    icon: <GiRuneStone />,
  };
});
