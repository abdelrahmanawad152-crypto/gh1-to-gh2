"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeftRight,
  BookOpen,
  Check,
  Code2,
  Cpu,
  GripVertical,
  LayoutGrid,
  PauseCircle,
  Play,
  Sliders,
  SplitSquareHorizontal,
  ZoomIn,
} from "lucide-react";
import type { TopicAtlasItem } from "@/lib/gh2-topic-atlas";
import { updatePointerSheen } from "@/lib/gh2-search-client";
import { useJourneyScroll } from "./JourneyScrollContext";
import { ConceptHeader } from "./ConceptVisualPrimitives";
import { Chapter3TopicAtlas } from "./Chapter3TopicAtlas";

type InterfaceTabId =
  | "zoom"
  | "inputs"
  | "inspector"
  | "docs"
  | "scripts"
  | "solver";

const INTERFACE_TABS: {
  id: InterfaceTabId;
  label: string;
  icon: React.ReactNode;
}[] = [
  { id: "zoom", label: "Zoom UI", icon: <ZoomIn className="h-3 w-3" /> },
  {
    id: "inputs",
    label: "Split Inputs",
    icon: <SplitSquareHorizontal className="h-3 w-3" />,
  },
  { id: "inspector", label: "Pin Inspector", icon: <Sliders className="h-3 w-3" /> },
  { id: "docs", label: "? Live Docs", icon: <BookOpen className="h-3 w-3" /> },
  { id: "scripts", label: "C# / Py3", icon: <Code2 className="h-3 w-3" /> },
  { id: "solver", label: "Async & Rhino 9", icon: <Cpu className="h-3 w-3" /> },
];

type CastPairId = "text-num" | "curve-int" | "brep-box" | "pt-plane";

const CAST_MERITS: Record<
  CastPairId,
  { label: string; merit: "Fair" | "Plausible"; detail: string }
> = {
  "text-num": {
    label: "Text → Number",
    merit: "Fair",
    detail: "Parses numeric strings cleanly",
  },
  "curve-int": {
    label: "Curve → Interval",
    merit: "Fair",
    detail: "Extracts curve domain [t0, t1]",
  },
  "brep-box": {
    label: "B-Rep → Box",
    merit: "Plausible",
    detail: "World-aligned fallback bounding box",
  },
  "pt-plane": {
    label: "Point3 → Plane",
    merit: "Plausible",
    detail: "Assumes WorldXY axes at point",
  },
};

type PinName = "Crv" | "Vec" | "Meta";

const PIN_INSPECTOR_DATA: Record<
  PinName,
  {
    type: string;
    modifiers: string[];
    metaRule: { mode: "Strong" | "Weak"; key: string; value: string };
    shoutExpr: string;
  }
> = {
  Crv: {
    type: "Curve",
    modifiers: ["1. Remove Nulls", "2. Trim", "3. Normalise (0..1)"],
    metaRule: { mode: "Weak", key: "Display.Stroke", value: "1.2" },
    shoutExpr: "None",
  },
  Vec: {
    type: "Vector",
    modifiers: ["1. Remove Nulls", "2. Unitise", "3. Expression"],
    metaRule: { mode: "Strong", key: "Axis.Normal#", value: "LocalZ" },
    shoutExpr: "v * Solar.Gain",
  },
  Meta: {
    type: "Meta Data",
    modifiers: ["1. Remove Nulls", "2. Remove Empty", "3. Graft"],
    metaRule: { mode: "Strong", key: "Physics.Material", value: "Timber.Cedar" },
    shoutExpr: "Building.Floor >= 4",
  },
};

const DOC_SNIPPETS = [
  {
    id: "meta-tag",
    title: "Solar Louver Tagging",
    nodes: ["Divide Curve", "Assign Meta Data", "Dot From Meta"],
  },
  {
    id: "constraint-fin",
    title: "Constrained Fin Profile",
    nodes: ["Constraint System", "Extrude", "Display Rules"],
  },
];

export function Chapter3InterfaceSection({
  topics,
}: {
  topics: TopicAtlasItem[];
}) {
  const { registerBeat, openAskHopper } = useJourneyScroll();

  const [activeTab, setActiveTab] = useState<InterfaceTabId>("zoom");

  // 3.1 Zoomable UI
  const [zoomPct, setZoomPct] = useState(145);

  // 3.2 Split Inputs + Cast Merit
  const [castPair, setCastPair] = useState<CastPairId>("curve-int");

  // 3.3 Parameter Inspector
  const [selectedPin, setSelectedPin] = useState<PinName>("Vec");
  const [inspectorOverrideMode, setInspectorOverrideMode] = useState<"Strong" | "Weak">("Strong");

  // 3.4 Built-in ? Interactive Docs drag-to-canvas
  const [dragSnippetId, setDragSnippetId] = useState<string | null>(null);
  const [spawnedSnippetIds, setSpawnedSnippetIds] = useState<string[]>(["meta-tag"]);

  // 3.5 C# & Python 3 Scripting Overhaul
  const [scriptLang, setScriptLang] = useState<"csharp" | "python">("csharp");
  const [scriptMode, setScriptMode] = useState<"script" | "sdk">("script");
  const [threadMode, setThreadMode] = useState<"One" | "Many" | "UI">("Many");
  const [pickPears, setPickPears] = useState(true);
  const [breakpoints, setBreakpoints] = useState<number[]>([3]);

  // 3.6 Parallel Async Solver
  const [solverMode, setSolverMode] = useState<"idle" | "gh1" | "gh2" | "cancelled">("idle");
  const [coreProgress, setCoreProgress] = useState<number[]>([0, 0, 0, 0, 0, 0, 0, 0]);
  const [gh1Progress, setGh1Progress] = useState(0);
  const solverTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (solverTimerRef.current) window.clearInterval(solverTimerRef.current);
    };
  }, []);

  const stopSolverTimer = () => {
    if (solverTimerRef.current) {
      window.clearInterval(solverTimerRef.current);
      solverTimerRef.current = null;
    }
  };

  const runGh1Solver = () => {
    stopSolverTimer();
    setSolverMode("gh1");
    setGh1Progress(8);
    solverTimerRef.current = window.setInterval(() => {
      setGh1Progress((p) => {
        if (p >= 100) {
          stopSolverTimer();
          setSolverMode("idle");
          return 100;
        }
        return Math.min(100, p + 9);
      });
    }, 150);
  };

  const runGh2Solver = () => {
    stopSolverTimer();
    setSolverMode("gh2");
    setCoreProgress([10, 14, 8, 12, 16, 9, 11, 13]);
    solverTimerRef.current = window.setInterval(() => {
      setCoreProgress((prev) => {
        const next = prev.map((v, i) => Math.min(100, v + 11 + ((i * 3) % 7)));
        if (next.every((v) => v >= 100)) {
          stopSolverTimer();
          setSolverMode("idle");
        }
        return next;
      });
    }, 110);
  };

  const cancelGh2Solver = () => {
    stopSolverTimer();
    setSolverMode("cancelled");
  };

  const toggleBreakpoint = (lineNum: number) => {
    setBreakpoints((prev) =>
      prev.includes(lineNum) ? prev.filter((n) => n !== lineNum) : [...prev, lineNum]
    );
  };

  const spawnSnippet = (id: string) => {
    setSpawnedSnippetIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const pinData = PIN_INSPECTOR_DATA[selectedPin];

  const scriptLines =
    scriptLang === "csharp"
      ? scriptMode === "script"
        ? [
            "// GH2 Script-Mode (Top-to-bottom C#)",
            `// Threading: ${threadMode} | Pick Pears: ${pickPears ? "ON" : "OFF"}`,
            pickPears
              ? "var floor = brepPear.Meta.Get<int>(\"Building.Floor\");"
              : "var floor = 4; // Raw Brep only",
            "var moved = brepPear.Value.DuplicateBrep();",
            "moved.Translate(0, 0, floor * 0.45);",
            pickPears
              ? "Out = moved.WithMeta(\"Building.Floor\", floor + 1);"
              : "Out = moved;",
          ]
        : [
            "// GH2 SDK-Mode (Class + Breakpoints)",
            `[Threading(ExecutionMode.${threadMode})]`,
            "public sealed class LouverTwist : GH_Component {",
            pickPears
              ? "  protected override void SolveInstance(IPearAccess da) {"
              : "  protected override void SolveInstance(IDataAccess da) {",
            pickPears
              ? "    var pear = da.GetPear<Brep>(0);"
              : "    var brep = da.GetItem<Brep>(0);",
            "    da.SetData(0, TransformWithMeta(pear));",
            "  }",
            "}",
          ]
      : scriptMode === "script"
      ? [
          "# GH2 Script-Mode (CPython 3)",
          `# Threading: ${threadMode} | Pick Pears: ${pickPears ? "ON" : "OFF"}`,
          pickPears
            ? "floor = brep_pear.meta['Building.Floor']"
            : "floor = 4  # Raw Brep only",
          "geo = brep_pear.value.Duplicate()",
          "geo.Translate(Vector3d(0, 0, floor * 0.45))",
          pickPears
            ? "out_pear = Pear(geo, meta={**brep_pear.meta, 'Building.Floor': floor + 1})"
            : "out_geo = geo",
        ]
      : [
          "# GH2 SDK-Mode (Python 3 Class)",
          `# ExecutionMode.${threadMode}`,
          "class LouverTwist(GH2ScriptComponent):",
          "    def solve(self, access):",
          pickPears
            ? "        pear = access.get_pear(0)"
            : "        brep = access.get_item(0)",
          "        access.set_pear(0, pear.transform(xform))",
        ];

  const activeCanvasDocs = DOC_SNIPPETS.filter((d) => spawnedSnippetIds.includes(d.id));

  return (
    <section
      ref={(el) => registerBeat("ch3-interface", el)}
      aria-labelledby="ch3-heading"
      className="relative bg-transparent px-4 sm:px-6 py-12 md:py-20 md:px-12"
    >
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Interactive 6-Tab Chapter 3 Interface & Workflow Workbench */}
        <div
          onPointerMove={updatePointerSheen}
          className="liquid-glass-panel liquid-glass-sheen p-4 sm:p-5 md:p-6 space-y-5"
        >
          <ConceptHeader
            size="lg"
            icon={<LayoutGrid className="h-3.5 w-3.5" />}
            tag="CH 03 · Interface & Workflow"
            title="The New GH2 Interface"
            titleId="ch3-heading"
            subtitle="Progressive zoom, typed inputs, live docs, Pick Pears, async cores."
            equation={{
              gh1: "Static Canvas",
              gh2: "Adaptive Workspace",
            }}
            askQuestion="What are the main interface and workflow changes between Grasshopper 1 and Grasshopper 2?"
            onAsk={openAskHopper}
          />

          {/* 6 Icon-Led Visual Workbench Tabs */}
          <div
            role="tablist"
            aria-label="Chapter 03 Interface & Workflow stations"
            className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6 rounded-2xl border border-[#141517]/12 bg-white/55 p-1"
          >
            {INTERFACE_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-semibold transition-colors ${
                    active
                      ? "bg-[#141517] text-[#F4F3EE] shadow-xs"
                      : "text-[#52555C] hover:bg-white/75 hover:text-[#141517]"
                  }`}
                >
                  <span aria-hidden="true" className={active ? "text-[#10B981]" : "text-[#059669]"}>
                    {tab.icon}
                  </span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab 1: Zoomable UI */}
          {activeTab === "zoom" && (
            <div className="space-y-4">
              <ConceptHeader
                size="sm"
                icon={<ZoomIn className="h-3.5 w-3.5" />}
                tag="3.1 · Zoomable UI"
                title="Controls Emerge on Zoom"
                subtitle="Labels, pips, and scrubbers progressively unlock as you zoom in."
                equation={{
                  gh1: "Context Menus",
                  gh2: "Progressive Zoom",
                }}
                askQuestion="How does Grasshopper 2's Zoomable UI work across zoom levels?"
                onAsk={openAskHopper}
              />

              <div className="grid gap-5 lg:grid-cols-[0.95fr_1.25fr] lg:items-center">
                <div className="space-y-3.5">
                  <svg
                    viewBox="0 0 340 62"
                    className="w-full rounded-xl border border-[#141517]/12 bg-white/40"
                    aria-label="Zoom thresholds unlocking capsule detail from 75% to 210%"
                  >
                    <line x1="28" y1="24" x2="312" y2="24" stroke="#141517" strokeOpacity="0.2" strokeWidth="2" />
                    <line
                      x1="28"
                      y1="24"
                      x2={28 + Math.round(((zoomPct - 65) / 155) * 284)}
                      y2="24"
                      stroke="#059669"
                      strokeWidth="2.5"
                    />
                    <circle cx="48" cy="24" r="5" fill={zoomPct >= 65 ? "#D97706" : "#8A8D96"} />
                    <text x="48" y="46" textAnchor="middle" fontSize="8.5" fontFamily="var(--font-mono)" fill="#141517">
                      75% Pins
                    </text>
                    <circle cx="170" cy="24" r="5" fill={zoomPct >= 115 ? "#059669" : "#8A8D96"} />
                    <text x="170" y="46" textAnchor="middle" fontSize="8.5" fontFamily="var(--font-mono)" fill="#047857">
                      125% Pips
                    </text>
                    <circle cx="292" cy="24" r="5" fill={zoomPct >= 150 ? "#059669" : "#8A8D96"} />
                    <text x="292" y="46" textAnchor="middle" fontSize="8.5" fontFamily="var(--font-mono)" fill="#047857">
                      210% Scrub
                    </text>
                  </svg>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { label: "75%", val: 75 },
                      { label: "125%", val: 125 },
                      { label: "210%", val: 210 },
                    ].map((preset) => (
                      <button
                        key={preset.val}
                        type="button"
                        onClick={() => setZoomPct(preset.val)}
                        className={`rounded-full border px-3 py-1 font-mono text-[11px] transition-colors ${
                          Math.abs(zoomPct - preset.val) < 12
                            ? "border-[#059669] bg-[#047857] text-white"
                            : "border-[#141517]/15 text-[#52555C] hover:text-[#141517]"
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <label className="flex items-center gap-2.5">
                    <ZoomIn className="h-4 w-4 text-[#059669]" />
                    <input
                      type="range"
                      min={65}
                      max={220}
                      value={zoomPct}
                      onChange={(e) => setZoomPct(Number(e.target.value))}
                      className="w-44 accent-[#059669]"
                    />
                    <span className="tabular-mono text-xs font-semibold text-[#141517]">
                      {zoomPct}%
                    </span>
                  </label>
                </div>

                <div className="flex min-h-[205px] items-center justify-center overflow-hidden rounded-2xl border border-[#141517]/12 bg-white/30 p-5">
                  <div
                    style={{ transform: `scale(${(0.76 + (zoomPct - 65) / 360).toFixed(3)})` }}
                    className="w-full max-w-[330px] rounded-[16px] border border-[#141517]/20 bg-[#F4F3EE] p-1 shadow-sm transition-transform duration-150"
                  >
                    <div className="rounded-[12px] bg-[#141517] px-3 py-1.5 flex items-center justify-between text-[#F4F3EE]">
                      <span className="font-mono text-xs font-semibold">Divide Curve</span>
                      {zoomPct >= 115 && (
                        <span className="tabular-mono rounded-full bg-[#059669] px-2 py-0.5 text-[9px]">
                          0.4 ms
                        </span>
                      )}
                    </div>

                    <div className="px-3 py-2.5 space-y-2 font-mono text-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
                          <span className="text-[#141517]">
                            {zoomPct >= 105 ? "Curve" : "C"}
                          </span>
                          {zoomPct >= 115 && (
                            <span className="inline-flex gap-1" title="Normalise + Remove Nulls">
                              <span className="h-2 w-2 rounded-full bg-[#059669]" />
                              <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                            </span>
                          )}
                        </div>
                        <span className="text-[#52555C]">
                          {zoomPct >= 105 ? "Points" : "P"}
                        </span>
                      </div>

                      {zoomPct >= 150 ? (
                        <div className="rounded-lg border border-[#059669]/30 bg-white px-2.5 py-1.5 space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-[#52555C]">Count</span>
                            <span className="font-semibold text-[#059669]">16 seg</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[#EAE8E1]">
                            <div className="h-full w-2/3 rounded-full bg-[#059669]" />
                          </div>
                          <div className="flex justify-between text-[10px] text-[#52555C]">
                            <span>AbsTol: 0.001</span>
                            <span>&#123;0;0..7&#125;[16]</span>
                          </div>
                        </div>
                      ) : (
                        <div className="text-[10px] text-[#52555C]">
                          {zoomPct < 105 ? "Zoom > 105% · pips" : "Zoom ≥ 150% · scrubbers"}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Split Input Widgets & Cast Merit */}
          {activeTab === "inputs" && (
            <div className="space-y-4">
              <ConceptHeader
                size="sm"
                icon={<SplitSquareHorizontal className="h-3.5 w-3.5" />}
                tag="3.2 · Typed Inputs"
                title="One Panel Splits Into Three"
                subtitle="Separate display inspection from typed literals and raw text strings."
                equation={{
                  gh1: "// Panel",
                  gh2: "Panel + Value + Text",
                }}
                askQuestion="Why did GH2 split GH1 Panel into Panel, Value, and Text Input, and how do Fair vs Plausible casts work?"
                onAsk={openAskHopper}
              />

              <div data-lenis-prevent className="max-w-full overflow-x-auto">
                <svg
                  viewBox="0 0 700 124"
                  className="w-full min-w-[520px] rounded-2xl border border-[#141517]/12 bg-white/35"
                  aria-label="GH1 Panel splitting into three typed GH2 widgets: Panel, Value, and Text Input"
                >
                <g transform="translate(18, 34)">
                  <rect
                    x="0"
                    y="0"
                    width="162"
                    height="56"
                    rx="10"
                    fill="rgba(217,119,6,0.14)"
                    stroke="#D97706"
                    strokeWidth="1.5"
                  />
                  <text x="14" y="23" fontSize="11" fontFamily="var(--font-mono)" fontWeight="700" fill="#B45309">
                    GH1 // Panel
                  </text>
                  <text x="14" y="40" fontSize="9.5" fontFamily="var(--font-mono)" fill="#52555C">
                    Display + Float + Text
                  </text>
                </g>

                <path d="M 182 62 C 260 62, 270 24, 348 24" fill="none" stroke="#059669" strokeWidth="1.6" />
                <path d="M 182 62 L 348 62" fill="none" stroke="#059669" strokeWidth="1.6" />
                <path d="M 182 62 C 260 62, 270 100, 348 100" fill="none" stroke="#141517" strokeWidth="1.5" />

                <g transform="translate(352, 8)">
                  <rect x="0" y="0" width="328" height="32" rx="8" fill="rgba(244,243,238,0.9)" stroke="#141517" strokeWidth="1.3" />
                  <text x="14" y="20" fontSize="10.5" fontFamily="var(--font-mono)" fontWeight="700" fill="#141517">
                    Panel
                  </text>
                  <text x="314" y="20" textAnchor="end" fontSize="9.5" fontFamily="var(--font-mono)" fill="#047857">
                    Read-only · Pear &amp; Site Inspector
                  </text>
                </g>

                <g transform="translate(352, 46)">
                  <rect x="0" y="0" width="328" height="32" rx="8" fill="rgba(5,150,105,0.12)" stroke="#059669" strokeWidth="1.4" />
                  <text x="14" y="20" fontSize="10.5" fontFamily="var(--font-mono)" fontWeight="700" fill="#047857">
                    Value
                  </text>
                  <text x="314" y="20" textAnchor="end" fontSize="9.5" fontFamily="var(--font-mono)" fill="#141517">
                    Typed Literal · Float · Angle · RGB
                  </text>
                </g>

                <g transform="translate(352, 84)">
                  <rect x="0" y="0" width="328" height="32" rx="8" fill="rgba(244,243,238,0.9)" stroke="#141517" strokeWidth="1.3" />
                  <text x="14" y="20" fontSize="10.5" fontFamily="var(--font-mono)" fontWeight="700" fill="#141517">
                    Text Input
                  </text>
                  <text x="314" y="20" textAnchor="end" fontSize="9.5" fontFamily="var(--font-mono)" fill="#52555C">
                    Explicit String · Rules &amp; Shout
                  </text>
                </g>
              </svg>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(CAST_MERITS) as CastPairId[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCastPair(key)}
                      className={`rounded-full border px-3 py-1 font-mono text-[11px] transition-colors ${
                        castPair === key
                          ? "border-[#141517] bg-[#141517] text-[#F4F3EE]"
                          : "border-[#141517]/15 text-[#52555C] hover:text-[#141517]"
                      }`}
                    >
                      {CAST_MERITS[key].label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2.5 text-xs">
                  <span
                    className={`tabular-mono rounded-full px-2.5 py-0.5 font-semibold ${
                      CAST_MERITS[castPair].merit === "Fair"
                        ? "bg-[#059669]/15 text-[#047857]"
                        : "bg-[#D97706]/15 text-[#B45309]"
                    }`}
                  >
                    {CAST_MERITS[castPair].merit} Cast
                  </span>
                  <span className="font-mono text-[11px] text-[#52555C]">{CAST_MERITS[castPair].detail}</span>
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Parameter Inspector */}
          {activeTab === "inspector" && (
            <div className="space-y-4">
              <ConceptHeader
                size="sm"
                icon={<Sliders className="h-3.5 w-3.5" />}
                tag="3.3 · Pin Inspector"
                title="Inspect Any Pin Inline"
                subtitle="Click circular pin dots for order, metadata, and Shout expressions."
                equation={{
                  gh1: "Hidden Flags",
                  gh2: "Inspector Dots",
                }}
                askQuestion="How do Parameter Inspector panels and modifier dots work on GH2 pins?"
                onAsk={openAskHopper}
              />

              <div className="grid gap-5 lg:grid-cols-[0.95fr_1.2fr] lg:items-center">
                <div className="space-y-3">
                  <svg
                    viewBox="0 0 340 48"
                    className="w-full rounded-xl border border-[#141517]/12 bg-white/40"
                    aria-label="Pin dot opening the inline Parameter Inspector"
                  >
                    <rect x="12" y="10" width="96" height="28" rx="8" fill="#141517" />
                    <text x="60" y="28" textAnchor="middle" fontSize="10" fontFamily="var(--font-mono)" fill="#F4F3EE">
                      {selectedPin} Pin
                    </text>
                    <circle cx="124" cy="24" r="4" fill="#059669" />
                    <circle cx="136" cy="24" r="4" fill="#10B981" />
                    <circle cx="148" cy="24" r="4" fill="#D97706" />
                    <path d="M 158 24 L 204 24" stroke="#059669" strokeWidth="1.5" strokeDasharray="3 2" />
                    <rect x="208" y="10" width="120" height="28" rx="8" fill="rgba(5,150,105,0.12)" stroke="#059669" strokeWidth="1.2" />
                    <text x="268" y="28" textAnchor="middle" fontSize="9.5" fontFamily="var(--font-mono)" fontWeight="600" fill="#047857">
                      Inspector Pop-Out
                    </text>
                  </svg>

                  <div className="w-full rounded-[16px] border border-[#141517]/16 bg-white/35 p-2.5 space-y-1.5">
                    {(["Crv", "Vec", "Meta"] as PinName[]).map((pin) => {
                      const active = selectedPin === pin;
                      return (
                        <button
                          key={pin}
                          type="button"
                          onClick={() => setSelectedPin(pin)}
                          className={`flex w-full items-center justify-between rounded-xl border px-3 py-1.5 font-mono text-xs transition-colors ${
                            active
                              ? "border-[#059669] bg-white text-[#141517]"
                              : "border-transparent bg-white/55 text-[#52555C] hover:bg-white/85"
                          }`}
                        >
                          <span className="font-semibold">{pin}</span>
                          <span className="flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
                            <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
                            {pin !== "Crv" && <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div
                  onPointerMove={updatePointerSheen}
                  className="liquid-glass-drawer liquid-glass-sheen"
                >
                  <div className="liquid-glass-drawer-inner bg-[var(--lg-bg-elevated)] border border-white/75 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="tabular-mono text-[10px] uppercase tracking-[0.12em] text-[#059669]">
                          Inspector · {selectedPin}
                        </span>
                        <div className="text-sm font-semibold text-[#141517]">
                          Type: {pinData.type}
                        </div>
                      </div>
                      <div className="inline-flex rounded-full border border-[#141517]/15 p-0.5 font-mono text-[10px]">
                        {(["Strong", "Weak"] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setInspectorOverrideMode(m)}
                            className={`rounded-full px-2.5 py-0.5 ${
                              inspectorOverrideMode === m
                                ? "bg-[#047857] text-white"
                                : "text-[#52555C]"
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1 font-mono text-xs">
                      {pinData.modifiers.map((mod) => (
                        <div
                          key={mod}
                          className="flex items-center gap-2 rounded-lg border border-[#141517]/8 bg-[#F4F3EE] px-2.5 py-1 text-[#141517]"
                        >
                          <span className="h-2 w-2 rounded-full bg-[#059669]" />
                          <span>{mod}</span>
                        </div>
                      ))}
                    </div>

                    <div className="grid gap-2 border-t border-[#141517]/10 pt-2.5 font-mono text-[11px] sm:grid-cols-2">
                      <div>
                        <div className="text-[10px] text-[#52555C]">Meta ({inspectorOverrideMode})</div>
                        <div className="mt-0.5 text-[#141517]">
                          {pinData.metaRule.key}: <span className="text-[#059669]">{pinData.metaRule.value}</span>
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#52555C]">Shout Expr</div>
                        <div className="mt-0.5 text-[#059669]">{pinData.shoutExpr}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: Built-In ? Interactive Docs */}
          {activeTab === "docs" && (
            <div className="space-y-4">
              <ConceptHeader
                size="sm"
                icon={<BookOpen className="h-3.5 w-3.5" />}
                tag="3.4 · Live Docs"
                title="Drag Help Onto Canvas"
                subtitle="Press ? and drag interactive diagrams as working nodes."
                equation={{
                  gh1: "Static Tooltip",
                  gh2: "? Live Graph",
                }}
                askQuestion="How do the built-in ? Interactive Docs work in Grasshopper 2?"
                onAsk={openAskHopper}
              />

              <div className="grid gap-5 lg:grid-cols-[0.95fr_1.2fr] lg:items-start">
                <div className="space-y-2.5">
                  <svg
                    viewBox="0 0 340 42"
                    className="w-full rounded-xl border border-[#141517]/12 bg-white/40"
                    aria-label="Press ? to drag interactive docs onto the canvas"
                  >
                    <circle cx="24" cy="21" r="10" fill="#141517" />
                    <text x="24" y="25" textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)" fontWeight="700" fill="#F4F3EE">
                      ?
                    </text>
                    <path d="M 40 21 L 128 21" stroke="#059669" strokeWidth="1.6" strokeDasharray="4 3" />
                    <path d="M 122 17 L 130 21 L 122 25" fill="none" stroke="#059669" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    <rect x="136" y="8" width="192" height="26" rx="8" fill="rgba(5,150,105,0.12)" stroke="#059669" strokeWidth="1.2" />
                    <text x="232" y="24" textAnchor="middle" fontSize="9.5" fontFamily="var(--font-mono)" fontWeight="600" fill="#047857">
                      Drag Diagram → Live Nodes
                    </text>
                  </svg>

                  {DOC_SNIPPETS.map((doc) => {
                    const alreadySpawned = spawnedSnippetIds.includes(doc.id);
                    return (
                      <div
                        key={doc.id}
                        draggable
                        onDragStart={() => setDragSnippetId(doc.id)}
                        onDragEnd={() => setDragSnippetId(null)}
                        className="cursor-grab active:cursor-grabbing rounded-2xl border border-[#141517]/15 bg-white/40 p-3 transition-colors hover:border-[#059669]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <GripVertical className="h-4 w-4 text-[#52555C]" />
                            <BookOpen className="h-3.5 w-3.5 text-[#059669]" />
                            <span className="text-xs font-semibold text-[#141517]">{doc.title}</span>
                          </div>
                          <span className="tabular-mono rounded-full bg-[#059669]/12 px-2 py-0.5 text-[9.5px] font-semibold text-[#059669]">
                            Interactive in GH2
                          </span>
                        </div>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="font-mono text-[10px] text-[#52555C]">
                            {doc.nodes.join(" → ")}
                          </span>
                          <button
                            type="button"
                            onClick={() => spawnSnippet(doc.id)}
                            className="tabular-mono text-[10.5px] font-semibold text-[#059669] hover:underline"
                          >
                            {alreadySpawned ? "✓ On Canvas" : "+ Spawn"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragSnippetId) spawnSnippet(dragSnippetId);
                    setDragSnippetId(null);
                  }}
                  className="min-h-[210px] rounded-2xl border border-dashed border-[#059669]/55 bg-white/25 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="tabular-mono text-[10px] uppercase tracking-[0.12em] text-[#059669]">
                      Canvas Drop Zone
                    </span>
                    <span className="tabular-mono text-[10px] text-[#52555C]">
                      {activeCanvasDocs.length} live
                    </span>
                  </div>

                  <div className="space-y-3">
                    {activeCanvasDocs.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex flex-wrap items-center gap-2 rounded-xl border border-[#141517]/15 bg-[#F4F3EE]/95 p-3 shadow-xs"
                      >
                        {doc.nodes.map((node, i) => (
                          <React.Fragment key={node}>
                            <div className="rounded-lg border border-[#141517]/20 bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-[#141517]">
                              {node}
                            </div>
                            {i < doc.nodes.length - 1 && (
                              <span className="font-mono text-xs text-[#059669]">━━▶</span>
                            )}
                          </React.Fragment>
                        ))}
                        <span className="ml-auto inline-flex items-center gap-1 font-mono text-[10px] text-[#059669]">
                          <Check className="h-3 w-3" /> Live
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 5: C# & Python 3 Scripting */}
          {activeTab === "scripts" && (
            <div className="space-y-4">
              <ConceptHeader
                size="sm"
                icon={<Code2 className="h-3.5 w-3.5" />}
                tag="3.5 · Script Overhaul"
                title="Script/SDK, Threads & Pears"
                subtitle="Switch C#/Py3, multi-threading, breakpoints, and direct Pear metadata access."
                equation={{
                  gh1: "RunScript + UserDict",
                  gh2: "Pick Pears + Py3",
                }}
                askQuestion="Explain Script-Mode vs SDK-Mode, Threading (One/Many/UI), and Pick Pears in GH2 C# and Python 3."
                onAsk={openAskHopper}
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <svg
                  viewBox="0 0 380 42"
                  className="w-full max-w-sm rounded-xl border border-[#141517]/12 bg-white/40"
                  aria-label="Pear script pipeline"
                >
                  <rect x="8" y="8" width="106" height="26" rx="7" fill="rgba(5,150,105,0.12)" stroke="#059669" strokeWidth="1.2" />
                  <text x="61" y="24" textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fontWeight="600" fill="#047857">
                    {pickPears ? "Pear<Brep,Meta>" : "Raw Brep"}
                  </text>
                  <text x="128" y="24" textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)" fill="#141517">
                    →
                  </text>
                  <rect x="140" y="8" width="104" height="26" rx="7" fill="#141517" />
                  <text x="192" y="24" textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fill="#F4F3EE">
                    {scriptLang === "csharp" ? "C#" : "Py3"} · {threadMode}
                  </text>
                  <text x="258" y="24" textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)" fill="#141517">
                    →
                  </text>
                  <rect x="270" y="8" width="102" height="26" rx="7" fill="rgba(5,150,105,0.12)" stroke="#059669" strokeWidth="1.2" />
                  <text x="321" y="24" textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fontWeight="600" fill="#047857">
                    Out Pear
                  </text>
                </svg>

                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="inline-flex rounded-full border border-[#141517]/15 p-0.5 font-mono text-[11px]">
                    {(["csharp", "python"] as const).map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setScriptLang(lang)}
                        className={`rounded-full px-2.5 py-0.5 ${
                          scriptLang === lang ? "bg-[#141517] text-[#F4F3EE]" : "text-[#52555C]"
                        }`}
                      >
                        {lang === "csharp" ? "C#" : "Py3"}
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex rounded-full border border-[#141517]/15 p-0.5 font-mono text-[11px]">
                    {(["script", "sdk"] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setScriptMode(mode)}
                        className={`rounded-full px-2.5 py-0.5 ${
                          scriptMode === mode ? "bg-[#047857] text-white" : "text-[#52555C]"
                        }`}
                      >
                        {mode === "script" ? "Script-Mode" : "SDK-Mode"}
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex rounded-full border border-[#141517]/15 p-0.5 font-mono text-[11px]">
                    {(["One", "Many", "UI"] as const).map((th) => (
                      <button
                        key={th}
                        type="button"
                        onClick={() => setThreadMode(th)}
                        className={`rounded-full px-2 py-0.5 ${
                          threadMode === th ? "bg-[#141517] text-[#F4F3EE]" : "text-[#52555C]"
                        }`}
                      >
                        {th}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setPickPears((v) => !v)}
                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                      pickPears
                        ? "border-[#059669] bg-[#059669]/12 text-[#047857]"
                        : "border-[#141517]/15 text-[#52555C]"
                    }`}
                  >
                    Pick Pears: {pickPears ? "ON" : "OFF"}
                  </button>
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="min-w-0 rounded-2xl border border-[#D97706]/35 bg-white/30 p-3.5 space-y-1.5">
                  <div className="tabular-mono text-[10px] font-semibold uppercase tracking-wider text-[#B45309]">
                    GH1 RunScript + UserDict
                  </div>
                  <pre
                    data-lenis-prevent
                    className="overflow-x-auto font-mono text-[11px] leading-relaxed text-[#52555C]"
                  >
{`private void RunScript(Brep geo, int floor, ref object A) {
  var copy = geo.DuplicateBrep();
  copy.UserDictionary.Set("Floor", floor);
  A = copy;
}`}
                  </pre>
                </div>

                <div className="min-w-0 rounded-2xl border border-[#059669]/40 bg-white/55 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="tabular-mono text-[10px] font-semibold uppercase tracking-wider text-[#059669]">
                      GH2 {scriptLang === "csharp" ? "C#" : "Python 3"} · Breakpoints
                    </span>
                    <span className="tabular-mono text-[10px] text-[#52555C]">
                      {breakpoints.length} active
                    </span>
                  </div>
                  <div data-lenis-prevent className="max-w-full overflow-x-auto">
                    <div className="min-w-max space-y-0.5 font-mono text-[11px] leading-relaxed">
                      {scriptLines.map((line, idx) => {
                        const lineNo = idx + 1;
                        const hasBp = breakpoints.includes(lineNo);
                        return (
                          <div
                            key={`${scriptLang}-${scriptMode}-${lineNo}`}
                            className={`flex items-start gap-2 rounded px-1.5 py-0.5 ${
                              hasBp ? "bg-[#DC2626]/8" : ""
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleBreakpoint(lineNo)}
                              aria-label={`Toggle breakpoint on line ${lineNo}`}
                              className="tabular-mono flex w-7 shrink-0 items-center justify-end gap-1 text-[10px] text-[#52555C] hover:text-[#DC2626]"
                            >
                              <span
                                className={`h-2 w-2 rounded-full ${
                                  hasBp ? "bg-[#DC2626]" : "bg-transparent"
                                }`}
                              />
                              {lineNo}
                            </button>
                            <code className="whitespace-pre text-[#141517]">{line}</code>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 6: Async Solver & Rhino 9 Side-by-Side */}
          {activeTab === "solver" && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-4">
                <ConceptHeader
                  size="sm"
                  icon={<Cpu className="h-3.5 w-3.5" />}
                  tag="3.6 · Async Solver"
                  title="Cancel Solves Mid-Flight"
                  subtitle="Multi-core async solving keeps Rhino responsive and immediately cancellable."
                  equation={{
                    gh1: "1-Core Freeze",
                    gh2: "8-Core Async",
                  }}
                  askQuestion="How does Grasshopper 2's async multi-core solver work and allow cancelling mid-flight?"
                  onAsk={openAskHopper}
                />

                <svg
                  viewBox="0 0 380 68"
                  className="w-full rounded-xl border border-[#141517]/12 bg-white/35"
                  aria-label="1-core blocked GH1 UI thread vs 8-core async GH2 worker pool"
                >
                  <text x="12" y="20" fontSize="9.5" fontFamily="var(--font-mono)" fontWeight="600" fill="#B45309">
                    GH1 · 1 Thread
                  </text>
                  <rect x="116" y="10" width="248" height="14" rx="4" fill="rgba(217,119,6,0.22)" stroke="#D97706" strokeWidth="1.2" />
                  <text x="240" y="20" textAnchor="middle" fontSize="8.5" fontFamily="var(--font-mono)" fill="#B45309">
                    UI Blocked
                  </text>

                  <text x="12" y="48" fontSize="9.5" fontFamily="var(--font-mono)" fontWeight="600" fill="#047857">
                    GH2 · 8 Cores
                  </text>
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((c) => (
                    <rect
                      key={c}
                      x={116 + c * 32}
                      y="36"
                      width="26"
                      height="18"
                      rx="4"
                      fill="rgba(5,150,105,0.18)"
                      stroke="#059669"
                      strokeWidth="1.1"
                    />
                  ))}
                </svg>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={runGh1Solver}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D97706] px-3 py-1 text-xs font-semibold text-[#B45309] hover:bg-[#D97706] hover:text-white transition-colors"
                  >
                    <Play className="h-3 w-3" />
                    <span>GH1 (1-Core)</span>
                  </button>
                  <button
                    type="button"
                    onClick={runGh2Solver}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#059669] px-3 py-1 text-xs font-semibold text-white hover:bg-[#047857] transition-colors"
                  >
                    <Cpu className="h-3 w-3" />
                    <span>GH2 Async (8 Cores)</span>
                  </button>
                  {solverMode === "gh2" && (
                    <button
                      type="button"
                      onClick={cancelGh2Solver}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#DC2626] px-3 py-1 text-xs font-semibold text-white"
                    >
                      <PauseCircle className="h-3.5 w-3.5" />
                      <span>Cancel</span>
                    </button>
                  )}
                </div>

                <div className="space-y-2.5 rounded-2xl border border-[#141517]/12 bg-white/35 p-3 font-mono text-xs">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10.5px]">
                      <span className="text-[#B45309]">GH1 Main UI</span>
                      <span>{solverMode === "gh1" ? "FROZEN" : `${gh1Progress}%`}</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#141517]/10">
                      <div
                        className="h-full rounded-full bg-[#D97706] transition-all"
                        style={{ width: `${gh1Progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1 pt-1.5 border-t border-[#141517]/10">
                    <div className="flex justify-between text-[10.5px]">
                      <span className="text-[#059669]">GH2 Pool</span>
                      <span className="text-[#047857]">
                        {solverMode === "cancelled"
                          ? "Cancelled"
                          : solverMode === "gh2"
                          ? "Responsive"
                          : "Ready"}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {coreProgress.map((val, i) => (
                        <div key={i} className="h-1.5 w-full rounded-full bg-[#141517]/10">
                          <div
                            className="h-full rounded-full bg-[#059669] transition-all"
                            style={{ width: `${val}%` }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4 border-t pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6 border-[#141517]/15">
                <ConceptHeader
                  size="sm"
                  icon={<ArrowLeftRight className="h-3.5 w-3.5" />}
                  tag="Rhino 9 Side-by-Side"
                  title={
                    <>
                      GH1 + GH2 via <code className="font-mono text-[#059669]">.ghdata</code>
                    </>
                  }
                  subtitle="Run .gh legacy containers beside .ghz documents and bridge via .ghdata."
                  equation={{
                    gh1: ".gh Legacy",
                    gh2: ".ghz + .ghdata",
                  }}
                  askQuestion="How do .ghz files, .gh legacy containers, and .ghdata work together side-by-side in Rhino 9?"
                  onAsk={openAskHopper}
                />

                <svg
                  viewBox="0 0 380 144"
                  className="w-full rounded-2xl border border-[#141517]/12 bg-white/35"
                  aria-label="Side-by-side GH1 and GH2 interoperability via .ghdata in Rhino 9"
                >
                  <rect x="10" y="10" width="360" height="124" rx="12" fill="none" stroke="rgba(20,21,23,0.16)" strokeDasharray="4 3" />
                  <text x="20" y="26" fontSize="9" fontFamily="var(--font-mono)" fill="#52555C">
                    RHINO 9 SIDE-BY-SIDE
                  </text>

                  <rect x="20" y="38" width="128" height="78" rx="10" fill="rgba(217,119,6,0.12)" stroke="#D97706" strokeWidth="1.4" />
                  <text x="84" y="60" textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)" fontWeight="700" fill="#B45309">
                    GH1 · .gh
                  </text>
                  <text x="84" y="78" textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fill="#52555C">
                    Legacy Container
                  </text>
                  <text x="84" y="95" textAnchor="middle" fontSize="8.5" fontFamily="var(--font-mono)" fill="#B45309">
                    Ladybug · Kangaroo
                  </text>

                  <line x1="152" y1="77" x2="226" y2="77" stroke="#141517" strokeWidth="1.8" />
                  <path d="M 220 72 L 228 77 L 220 82" fill="none" stroke="#141517" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  <rect x="160" y="53" width="60" height="18" rx="6" fill="#141517" />
                  <text x="190" y="65" textAnchor="middle" fontSize="8.5" fontFamily="var(--font-mono)" fill="#F4F3EE">
                    .ghdata
                  </text>

                  <rect x="232" y="38" width="128" height="78" rx="10" fill="rgba(5,150,105,0.12)" stroke="#059669" strokeWidth="1.5" />
                  <text x="296" y="60" textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)" fontWeight="700" fill="#047857">
                    GH2 · .ghz
                  </text>
                  <text x="296" y="78" textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fill="#141517">
                    Native Binary
                  </text>
                  <text x="296" y="95" textAnchor="middle" fontSize="8.5" fontFamily="var(--font-mono)" fill="#059669">
                    Pears &amp; Display Rules
                  </text>
                </svg>

                <div className="flex flex-wrap gap-1.5 font-mono text-[10.5px]">
                  <span className="rounded-full border border-[#059669]/30 bg-[#059669]/10 px-2.5 py-0.5 text-[#047857]">
                    .ghz Native
                  </span>
                  <span className="rounded-full border border-[#D97706]/30 bg-[#D97706]/10 px-2.5 py-0.5 text-[#B45309]">
                    .gh Legacy Container
                  </span>
                  <span className="rounded-full border border-[#141517]/15 bg-white/60 px-2.5 py-0.5 text-[#141517]">
                    .ghdata Bridge
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Complete 66-Topic Visual Atlas Strip right before Chapter 4 Split-Screen Bridge */}
        <Chapter3TopicAtlas topics={topics} />
      </div>
    </section>
  );
}
