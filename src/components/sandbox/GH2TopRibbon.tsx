"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Cpu,
  Ghost,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import {
  GH2_COMPONENT_SPECS,
  GH2_RIBBON_TABS,
  type GH2NodeKind,
  type GH2RibbonTab,
} from "@/lib/gh2-graph-engine";
import { GH2ComponentIcon } from "./GH2ComponentIcons";

interface GH2TopRibbonProps {
  activeTab: GH2RibbonTab;
  onSelectTab: (tab: GH2RibbonTab) => void;
  onSpawnNode: (kind: GH2NodeKind) => void;
  solveTimeMs: number;
  hasCycle: boolean;
  ghostOverlay: boolean;
  onToggleGhost: () => void;
  missions: { id: string; title: string; hint: string; done: boolean }[];
  missionsOpen: boolean;
  onToggleMissions: () => void;
  onResetGraph: () => void;
}

export function GH2TopRibbon({
  activeTab,
  onSelectTab,
  onSpawnNode,
  solveTimeMs,
  hasCycle,
  ghostOverlay,
  onToggleGhost,
  missions,
  missionsOpen,
  onToggleMissions,
  onResetGraph,
}: GH2TopRibbonProps) {
  const activeTabDef =
    GH2_RIBBON_TABS.find((t) => t.tab === activeTab) ?? GH2_RIBBON_TABS[0];
  const completedCount = missions.filter((m) => m.done).length;

  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsClient(true);
  }, []);

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="relative z-30 shrink-0 border-b border-[#141517]/12 bg-[#FAF9F5]/92 backdrop-blur-md select-none"
    >
      {/* Row 1: GH2 Document Header + Async Multi-Core Status + Actions */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar border-b border-[#141517]/8 px-3 py-1.5 lg:flex-wrap lg:overflow-visible">
        <div className="flex shrink-0 items-center gap-2">
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#141517]/12 bg-white px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#141517] shadow-2xs whitespace-nowrap">
            <span className="h-2 w-2 rounded-full bg-[#059669]" />
            <span>Pavilion_Facade.ghz</span>
          </span>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium whitespace-nowrap ${
              hasCycle
                ? "border-[#D97706]/50 bg-[#D97706]/12 text-[#B45309]"
                : "border-[#059669]/30 bg-[#059669]/10 text-[#047857]"
            }`}
          >
            <Cpu className="h-3 w-3" />
            <span suppressHydrationWarning>
              {hasCycle
                ? "Cycle Guard"
                : `Async 8-Core · ${isClient ? solveTimeMs.toFixed(1) : "0.2"} ms`}
            </span>
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleGhost}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-semibold whitespace-nowrap transition-colors ${
              ghostOverlay
                ? "border-[#D97706] bg-[#D97706]/15 text-[#B45309]"
                : "border-[#141517]/14 bg-white text-[#52555C] hover:text-[#141517]"
            }`}
          >
            <Ghost className="h-3 w-3" />
            <span>GH1 Ghost (11→4)</span>
          </button>

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={onToggleMissions}
              className="inline-flex items-center gap-1 rounded-full border border-[#141517]/14 bg-white px-2.5 py-1 text-[10.5px] font-semibold whitespace-nowrap text-[#141517] hover:border-[#059669]"
            >
              <Sparkles className="h-3 w-3 text-[#059669]" />
              <span>Missions ({completedCount}/3)</span>
              {missionsOpen ? (
                <ChevronUp className="h-3 w-3 text-[#52555C]" />
              ) : (
                <ChevronDown className="h-3 w-3 text-[#52555C]" />
              )}
            </button>

            {missionsOpen && (
              <div
                data-lenis-prevent
                className="fixed right-3 top-32 lg:absolute lg:right-0 lg:top-9 z-40 w-[min(290px,calc(100vw-1.5rem))] rounded-2xl border border-[#141517]/15 bg-[#FAF9F5]/98 p-3 shadow-xl backdrop-blur-md space-y-2"
              >
                <div className="flex items-center justify-between border-b border-[#141517]/10 pb-1.5">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#059669]">
                    GH2 Refactor Missions
                  </span>
                  <span className="tabular-mono text-[10px] text-[#52555C]">
                    {completedCount}/3 Complete
                  </span>
                </div>
                {missions.map((m) => (
                  <div key={m.id} className="flex items-start gap-2 text-[10.5px]">
                    {m.done ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#059669]" />
                    ) : (
                      <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8A8D96]" />
                    )}
                    <div>
                      <div
                        className={`font-semibold ${
                          m.done ? "text-[#059669] line-through" : "text-[#141517]"
                        }`}
                      >
                        {m.title}
                      </div>
                      <div className="text-[#52555C]">{m.hint}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onResetGraph}
            title="Reset GH2 graph"
            className="inline-flex items-center gap-1 rounded-full border border-[#141517]/14 bg-white px-2.5 py-1 text-[10.5px] font-medium text-[#52555C] hover:text-[#141517]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Row 2: GH2 Category Tabs + Clickable Component Icon Palette */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar px-3 py-1.5 lg:flex-wrap lg:overflow-visible">
        <div
          role="tablist"
          aria-label="Grasshopper 2 component tabs"
          className="flex shrink-0 items-center gap-0.5 rounded-lg bg-[#EAE8E1]/70 p-0.5"
        >
          {GH2_RIBBON_TABS.map(({ tab }) => {
            const isActive = tab === activeTab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectTab(tab)}
                className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? "bg-white text-[#141517] shadow-2xs"
                    : "text-[#52555C] hover:text-[#141517]"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-1.5 lg:flex-wrap">
          {activeTabDef.kinds.map((kind) => {
            const spec = GH2_COMPONENT_SPECS[kind];
            return (
              <button
                key={kind}
                type="button"
                onClick={() => onSpawnNode(kind)}
                title={`Drop ${spec.name}: ${spec.description}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#141517]/12 bg-white px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-[#141517] shadow-2xs transition-colors hover:border-[#059669] hover:text-[#047857]"
              >
                <GH2ComponentIcon kind={kind} className="h-3.5 w-3.5 text-[#141517]" />
                <span>{spec.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
