"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Cpu,
  Eye,
  EyeOff,
  Ghost,
  Grid,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import {
  GH2_COMPONENT_SPECS,
  GH2_RIBBON_TABS,
  type GH2RibbonTab,
  type LiveGH2NodeKind,
} from "@/lib/gh2-graph-engine";
import type { OfficialGH2SpecItem } from "@/lib/gh2-spec-catalog";
import { GH2ComponentIcon, GH2TabCategoryIcon } from "./GH2ComponentIcons";

const emptySubscribe = () => () => {};

interface GH2TopRibbonProps {
  activeTab: GH2RibbonTab;
  onSelectTab: (tab: GH2RibbonTab) => void;
  officialSpecs: OfficialGH2SpecItem[];
  onSpawnLiveNode: (kind: LiveGH2NodeKind) => void;
  onSpawnOfficialSpec: (spec: OfficialGH2SpecItem) => void;
  onOpenQuickSearch: () => void;
  solveTimeMs: number;
  hasCycle: boolean;
  previewDisabled: boolean;
  onTogglePreview: () => void;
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
  officialSpecs,
  onSpawnLiveNode,
  onSpawnOfficialSpec,
  onOpenQuickSearch,
  solveTimeMs,
  hasCycle,
  previewDisabled,
  onTogglePreview,
  ghostOverlay,
  onToggleGhost,
  missions,
  missionsOpen,
  onToggleMissions,
  onResetGraph,
}: GH2TopRibbonProps) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [selectedSubByTab, setSelectedSubByTab] = useState<
    Partial<Record<GH2RibbonTab, string>>
  >({});
  const [trayExpanded, setTrayExpanded] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mobileSearch, setMobileSearch] = useState("");

  const activeTabDef =
    GH2_RIBBON_TABS.find((t) => t.tab === activeTab) ?? GH2_RIBBON_TABS[0];
  const completedCount = missions.filter((m) => m.done).length;

  const tabOfficialSpecs = useMemo(
    () => officialSpecs.filter((s) => s.tab === activeTab),
    [activeTab, officialSpecs]
  );

  const subcategories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of tabOfficialSpecs) {
      counts.set(s.sub, (counts.get(s.sub) ?? 0) + 1);
    }
    return [
      { name: "All", count: activeTabDef.kinds.length + tabOfficialSpecs.length },
      ...Array.from(counts.entries()).map(([name, count]) => ({ name, count })),
    ];
  }, [activeTabDef.kinds.length, tabOfficialSpecs]);

  const activeSub = selectedSubByTab[activeTab] ?? "All";
  const safeSub = subcategories.some((s) => s.name === activeSub)
    ? activeSub
    : "All";

  const filteredTabSpecs = useMemo(() => {
    if (safeSub === "All") return tabOfficialSpecs;
    return tabOfficialSpecs.filter((s) => s.sub === safeSub);
  }, [safeSub, tabOfficialSpecs]);

  // Mobile drawer filter (fast inline filter for drawer view)
  const mobileMatches = useMemo(() => {
    const q = mobileSearch.trim().toLowerCase();
    const liveMatches = activeTabDef.kinds.map((k) => GH2_COMPONENT_SPECS[k]);
    if (!q) {
      return {
        live: liveMatches,
        specs: filteredTabSpecs.slice(0, 60),
      };
    }
    const allLive = (Object.values(GH2_COMPONENT_SPECS) as typeof liveMatches).filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
    );
    const matchingSpecs = officialSpecs
      .filter((s) => s.searchHaystack.includes(q))
      .slice(0, 60);
    return { live: allLive, specs: matchingSpecs };
  }, [activeTabDef.kinds, filteredTabSpecs, mobileSearch, officialSpecs]);

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      className="relative z-30 shrink-0 border-b border-[#141517]/12 bg-[#FAF9F5]/95 lg:backdrop-blur-md select-none"
    >
      {/* Row 1: GH2 Document Header + Async Status + Global Actions */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar border-b border-[#141517]/8 px-3 py-1.5">
        <div className="flex shrink-0 items-center gap-2">
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#2C3038]/18 bg-white px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#141517] shadow-2xs whitespace-nowrap">
            <span className="h-2 w-2 rounded-full bg-[#059669]" />
            <span>Pavilion_Facade.ghz</span>
          </span>

          <span
            className={`hidden sm:inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium whitespace-nowrap ${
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

          <button
            type="button"
            onClick={onOpenQuickSearch}
            className="hidden lg:inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#2C3038]/18 bg-white px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#141517] hover:border-[#059669] hover:text-[#047857] whitespace-nowrap"
          >
            <Search className="h-3 w-3 text-[#059669]" />
            <span>
              Catalog ({officialSpecs.length > 0 ? officialSpecs.length.toLocaleString("en-US") : "1,431"} Specs)
            </span>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {/* Mobile Compact Ribbon Drawer Trigger (< 1024px) */}
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="inline-flex lg:hidden shrink-0 items-center gap-1 rounded-full border border-[#059669]/35 bg-[#059669]/10 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[#047857] whitespace-nowrap"
          >
            <Plus className="h-3 w-3" />
            <span>Components ({officialSpecs.length || 1431})</span>
          </button>

          <button
            type="button"
            onClick={onTogglePreview}
            title={previewDisabled ? "Enable 3D Pavilion Preview" : "Disable 3D Pavilion Preview"}
            className={`hidden md:inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-semibold whitespace-nowrap transition-colors ${
              previewDisabled
                ? "border-[#D97706] bg-[#D97706]/14 text-[#B45309]"
                : "border-[#141517]/14 bg-white text-[#52555C] hover:text-[#141517]"
            }`}
          >
            {previewDisabled ? (
              <EyeOff className="h-3 w-3" />
            ) : (
              <Eye className="h-3 w-3 text-[#059669]" />
            )}
            <span>{previewDisabled ? "Preview Off" : "Preview On"}</span>
          </button>

          <button
            type="button"
            onClick={onToggleGhost}
            className={`hidden sm:inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-semibold whitespace-nowrap transition-colors ${
              ghostOverlay
                ? "border-[#D97706] bg-[#D97706]/15 text-[#B45309]"
                : "border-[#141517]/14 bg-white text-[#52555C] hover:text-[#141517]"
            }`}
          >
            <Ghost className="h-3 w-3" />
            <span>GH1 Ghost</span>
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
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Desktop Authentic 11-Tab GH2 Ribbon + Clickable Subcategory Tray (>= 1024px) */}
      <div className="hidden lg:block">
        {/* Row 2: 11 GH2 Ribbon Tabs */}
        <div className="flex items-center justify-between gap-1.5 border-b border-[#141517]/8 px-3 py-1">
          <div
            role="tablist"
            aria-label="Grasshopper 2 ribbon tabs"
            data-lenis-prevent
            className="scroll-fade-right flex flex-1 min-w-0 items-center gap-px overflow-x-auto no-scrollbar rounded-lg bg-[#EAE8E1]/65 p-0.5 pr-6"
          >
            {GH2_RIBBON_TABS.map(({ tab }) => {
              const isActive = tab === activeTab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    onSelectTab(tab);
                  }}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-[10.5px] font-semibold whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-white text-[#141517] shadow-2xs"
                      : "text-[#52555C] hover:text-[#141517]"
                  }`}
                >
                  <GH2TabCategoryIcon tab={tab} className="h-3 w-3" />
                  <span>{tab}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setTrayExpanded((v) => !v)}
            title="Expand full component tray for this tab"
            className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-1.5 py-1 font-mono text-[10px] font-semibold transition-colors ${
              trayExpanded
                ? "border-[#059669] bg-[#059669]/12 text-[#047857]"
                : "border-[#141517]/12 bg-white text-[#52555C] hover:text-[#141517]"
            }`}
          >
            <Grid className="h-3 w-3" />
            <span className="hidden xl:inline">{trayExpanded ? "Hide Tray" : `Tray (${filteredTabSpecs.length + activeTabDef.kinds.length})`}</span>
            <span className="xl:hidden">{trayExpanded ? "Hide" : filteredTabSpecs.length + activeTabDef.kinds.length}</span>
          </button>
        </div>

        {/* Row 3: Subcategory Filter Tray + Live Nodes FIRST followed by Official GH2 Specs */}
        <div className="space-y-1.5 px-3 py-1.5">
          {/* Subcategory Pills */}
          <div
            data-lenis-prevent
            className="flex items-center gap-1 overflow-x-auto no-scrollbar"
          >
            {subcategories.map((sub) => {
              const active = safeSub === sub.name;
              return (
                <button
                  key={sub.name}
                  type="button"
                  onClick={() =>
                    setSelectedSubByTab((prev) => ({
                      ...prev,
                      [activeTab]: sub.name,
                    }))
                  }
                  className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-medium transition-colors whitespace-nowrap ${
                    active
                      ? "border-[#141517] bg-[#141517] text-[#F4F3EE]"
                      : "border-[#141517]/12 bg-white text-[#52555C] hover:border-[#059669]/40 hover:text-[#141517]"
                  }`}
                >
                  {sub.name}{" "}
                  <span className="opacity-70">{sub.count}</span>
                </button>
              );
            })}
          </div>

          {/* Horizontal Scrollable Component Strip (or Expanded Grid Tray) */}
          <div
            data-lenis-prevent
            className={
              trayExpanded
                ? "max-h-[172px] overflow-y-auto flex flex-wrap gap-1.5 pt-0.5 pb-1"
                : "scroll-fade-right flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 pr-6"
            }
          >
            {/* 1. Real Executable Live Sandbox Nodes FIRST */}
            {activeTabDef.kinds.map((kind) => {
              const spec = GH2_COMPONENT_SPECS[kind];
              return (
                <button
                  key={kind}
                  type="button"
                  onClick={() => onSpawnLiveNode(kind)}
                  title={`Live 3D Engine · ${spec.name}: ${spec.description}`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border-[1.25px] border-[#059669]/40 bg-white px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-[#141517] shadow-2xs transition-colors hover:border-[#059669] hover:bg-[#059669]/6"
                >
                  <GH2ComponentIcon
                    kind={kind}
                    tab={activeTab}
                    className="h-3.5 w-3.5"
                  />
                  <span>{spec.name}</span>
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#059669]/12 px-1.5 py-[1px] font-mono text-[8.5px] font-semibold text-[#047857]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
                    Live
                  </span>
                </button>
              );
            })}

            {/* 2. Official GH2 Specs in Active Tab / Subcategory */}
            {(trayExpanded
              ? filteredTabSpecs
              : filteredTabSpecs.slice(0, 28)
            ).map((spec) => (
              <button
                key={spec.docId}
                type="button"
                onClick={() => onSpawnOfficialSpec(spec)}
                title={`Official GH2 Spec (${spec.sub}): ${spec.summary}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#2C3038]/18 bg-white/90 px-2 py-1 text-[10.5px] font-medium whitespace-nowrap text-[#141517] transition-colors hover:border-[#2C3038]/55 hover:bg-white"
              >
                <GH2ComponentIcon
                  kind="official-spec"
                  tab={spec.tab}
                  className="h-3.5 w-3.5"
                />
                <span>{spec.title}</span>
              </button>
            ))}

            {!trayExpanded && filteredTabSpecs.length > 28 && (
              <button
                type="button"
                onClick={() => setTrayExpanded(true)}
                className="shrink-0 rounded-lg border border-dashed border-[#2C3038]/25 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#047857] hover:bg-white"
              >
                +{filteredTabSpecs.length - 28} more specs
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Collapsible Component Ribbon Drawer (< 1024px) via body portal so backdrop-filter never clips fixed positioning */}
      {isClient &&
        mobileDrawerOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="GH2 Component Catalog Drawer"
            data-lenis-prevent
            onPointerDown={(e) => e.stopPropagation()}
            className="fixed inset-0 z-50 flex h-[100dvh] w-full flex-col bg-[#FAF9F5] lg:hidden"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#141517]/12 px-4 py-3">
              <div>
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#059669]">
                  GH2 Component Ribbon
                </div>
                <div className="text-sm font-semibold text-[#141517]">
                  20 Live Nodes + {officialSpecs.length.toLocaleString("en-US")} Official Specs
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close component drawer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#141517]/12 bg-white text-[#141517]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="border-b border-[#141517]/10 px-4 py-2.5 space-y-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#059669]" />
                <input
                  value={mobileSearch}
                  onChange={(e) => setMobileSearch(e.target.value)}
                  placeholder="Search Live nodes or 1,431 GH2 specs..."
                  className="w-full rounded-full border border-[#141517]/15 bg-white py-2 pl-9 pr-4 text-base text-[#141517] placeholder:text-[#8A8D96] focus:border-[#059669] focus:outline-none"
                />
              </div>

              {!mobileSearch.trim() && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {GH2_RIBBON_TABS.map(({ tab }) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => onSelectTab(tab)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${
                        tab === activeTab
                          ? "border-[#141517] bg-[#141517] text-[#F4F3EE]"
                          : "border-[#141517]/12 bg-white text-[#52555C]"
                      }`}
                    >
                      <GH2TabCategoryIcon tab={tab} className="h-3.5 w-3.5" />
                      <span>{tab}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {mobileMatches.live.length > 0 && (
                <div className="space-y-2">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#059669]">
                    Live 3D Engine Nodes
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {mobileMatches.live.map((spec) => (
                      <button
                        key={spec.kind}
                        type="button"
                        onClick={() => {
                          onSpawnLiveNode(spec.kind as LiveGH2NodeKind);
                          setMobileDrawerOpen(false);
                        }}
                        className="flex items-center gap-2.5 rounded-xl border-[1.25px] border-[#059669]/35 bg-white p-2.5 text-left"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#141517]/12 bg-[#FAF9F5]">
                          <GH2ComponentIcon
                            kind={spec.kind}
                            tab={spec.category}
                            className="h-4 w-4"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-xs font-semibold text-[#141517]">
                              {spec.name}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#059669]/12 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#047857]">
                              ● Live
                            </span>
                          </div>
                          <div className="truncate text-[10.5px] text-[#52555C]">
                            {spec.description}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#52555C]">
                  Official GH2 Specs ({mobileMatches.specs.length} shown)
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {mobileMatches.specs.map((spec) => (
                    <button
                      key={spec.docId}
                      type="button"
                      onClick={() => {
                        onSpawnOfficialSpec(spec);
                        setMobileDrawerOpen(false);
                      }}
                      className="flex items-center gap-2.5 rounded-xl border border-[#2C3038]/18 bg-white p-2.5 text-left"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#141517]/12 bg-[#FAF9F5]">
                        <GH2ComponentIcon
                          kind="official-spec"
                          tab={spec.tab}
                          className="h-4 w-4"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-[#141517]">
                            {spec.title}
                          </span>
                          <span className="rounded bg-[#EAE8E1] px-1.5 py-0.5 font-mono text-[9px] text-[#52555C]">
                            {spec.tab}
                          </span>
                        </div>
                        <div className="truncate text-[10.5px] text-[#52555C]">
                          {spec.summary}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
