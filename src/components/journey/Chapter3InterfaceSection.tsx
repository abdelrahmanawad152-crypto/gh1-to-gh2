"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  Cpu,
  GripVertical,
  PauseCircle,
  Play,
  Sparkles,
  ZoomIn,
} from "lucide-react";
import { updatePointerSheen } from "@/lib/gh2-search-client";
import { useJourneyScroll } from "./JourneyScrollContext";

type CastPairId = "text-num" | "curve-int" | "brep-box" | "pt-plane";

const CAST_MERITS: Record<
  CastPairId,
  { label: string; merit: "Fair" | "Plausible"; detail: string }
> = {
  "text-num": {
    label: "Text → Number",
    merit: "Fair",
    detail: "Parses numeric string literals cleanly; fails explicitly on non-numeric formatted Panel prose.",
  },
  "curve-int": {
    label: "Curve → Interval",
    merit: "Fair",
    detail: "Extracts the curve's parameterization domain [t0, t1] without sampling geometry.",
  },
  "brep-box": {
    label: "B-Rep → Box",
    merit: "Plausible",
    detail: "Constructs a world-aligned bounding box; valid fallback but loses orientation & topology.",
  },
  "pt-plane": {
    label: "Point3 → Plane",
    merit: "Plausible",
    detail: "Uses the point as WorldXY origin; axes must be assumed so GH2 ranks it below Fair.",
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
    modifiers: ["1. Remove Nulls", "2. Trim", "3. Curve: Normalise (0..1)"],
    metaRule: { mode: "Weak", key: "Display.Stroke", value: "1.2" },
    shoutExpr: "None",
  },
  Vec: {
    type: "Vector",
    modifiers: ["1. Remove Nulls", "2. Vector: Unitise", "3. Expression"],
    metaRule: { mode: "Strong", key: "Axis.Normal#", value: "LocalZ" },
    shoutExpr: "v * Solar.Gain (reads Shout wire-free)",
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
    summary: "Attaches Solar.Radiation & Axis.Normal# directly onto curves, then tags them in Rhino 9.",
  },
  {
    id: "constraint-fin",
    title: "Constrained Fin Profile",
    nodes: ["Constraint System", "Extrude", "Display Rules"],
    summary: "Sketches a tangent louver profile driven by named Width/r_fillet pins with ΔDoF = 0.",
  },
];

export function Chapter3InterfaceSection() {
  const { registerBeat, openAskHopper } = useJourneyScroll();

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
            "// GH2 Script-Mode (Top-to-bottom C# statements)",
            `// Threading: ${threadMode} | Pick Pears: ${pickPears ? "ON" : "OFF"}`,
            pickPears
              ? "var floor = brepPear.Meta.Get<int>(\"Building.Floor\");"
              : "var floor = 4; // Raw Brep only (meta hidden)",
            "var moved = brepPear.Value.DuplicateBrep();",
            "moved.Translate(0, 0, floor * 0.45);",
            pickPears
              ? "Out = moved.WithMeta(\"Building.Floor\", floor + 1);"
              : "Out = moved;",
          ]
        : [
            "// GH2 SDK-Mode (Full class + Debugger Breakpoints)",
            `[Threading(ExecutionMode.${threadMode})]`,
            "public sealed class LouverTwistComponent : GH_Component {",
            pickPears
              ? "  protected override void SolveInstance(IPearAccess da) {"
              : "  protected override void SolveInstance(IDataAccess da) {",
            pickPears
              ? "    var pear = da.GetPear<Brep>(0); // Direct Meta read"
              : "    var brep = da.GetItem<Brep>(0);",
            "    da.SetData(0, TransformWithMeta(pear));",
            "  }",
            "}",
          ]
      : scriptMode === "script"
      ? [
          "# GH2 Script-Mode (Python 3 — CPython native)",
          `# Threading: ${threadMode} | Pick Pears: ${pickPears ? "ON" : "OFF"}`,
          pickPears
            ? "floor = brep_pear.meta['Building.Floor']"
            : "floor = 4  # Enable Pick Pears to access .meta",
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
            ? "        pear = access.get_pear(0)  # Value + Meta"
            : "        brep = access.get_item(0)",
          "        access.set_pear(0, pear.transform(xform))",
        ];

  const activeCanvasDocs = DOC_SNIPPETS.filter((d) => spawnedSnippetIds.includes(d.id));

  return (
    <section
      ref={(el) => registerBeat("ch3-interface", el)}
      aria-labelledby="ch3-heading"
      className="relative bg-transparent px-6 py-24 md:px-12"
    >
      <div className="mx-auto max-w-6xl space-y-12">
        {/* Chapter Header */}
        <header
          onPointerMove={updatePointerSheen}
          className="liquid-glass-panel liquid-glass-sheen flex flex-wrap items-end justify-between gap-6 p-6 md:p-8"
        >
          <div className="max-w-3xl space-y-3">
            <span className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#059669]">
              CHAPTER 03 · INTERFACE &amp; WORKFLOW OVERHAUL
            </span>
            <h2
              id="ch3-heading"
              className="text-3xl md:text-5xl font-semibold tracking-[-0.035em] text-[#141517]"
            >
              Mastering the New Grasshopper 2 Interface
            </h2>
            <p className="text-sm md:text-base leading-relaxed text-[#52555C]">
              Everything that disorients a GH1 veteran on first launch — progressive zoom controls,
              split input widgets, pin inspector dots, draggable <code className="font-mono">?</code>{" "}
              docs, C#/Python 3 <code className="font-mono">Pick Pears</code>, and non-blocking
              multi-core solving.
            </p>
          </div>

          <button
            type="button"
            onClick={() => openAskHopper("What changed in the Grasshopper 2 interface vs GH1?")}
            className="inline-flex items-center gap-2 rounded-full border border-[#059669]/35 bg-[#059669]/12 px-4 py-2 text-xs font-semibold text-[#047857] hover:bg-[#059669] hover:text-white transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Ask Hopper about GH2 UI</span>
          </button>
        </header>

        {/* Station 3.1: Zoomable UI (Progressive Controls) */}
        <article
          onPointerMove={updatePointerSheen}
          className="liquid-glass-panel liquid-glass-sheen grid gap-8 p-6 md:p-8 lg:grid-cols-[0.95fr_1.25fr] lg:items-center"
        >
          <div className="space-y-4">
            <div className="tabular-mono text-[11px] uppercase tracking-[0.12em] text-[#059669]">
              3.1 · Zoomable UI (Progressive Controls)
            </div>
            <h3 className="text-2xl font-semibold tracking-[-0.025em] text-[#141517]">
              Controls emerge only as you zoom closer
            </h3>
            <p className="text-sm leading-relaxed text-[#52555C]">
              Instead of hunting through right-click menus or crowding zoomed-out graphs, GH2 reveals
              pin labels, modifier pips, inline scrubbers, and precision tolerance pins progressively
              by canvas zoom level.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {[
                { label: "Overview 75%", val: 75 },
                { label: "Standard 125%", val: 125 },
                { label: "Detail 210%", val: 210 },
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
            <label className="flex items-center gap-3 pt-1">
              <ZoomIn className="h-4 w-4 text-[#059669]" />
              <input
                type="range"
                min={65}
                max={220}
                value={zoomPct}
                onChange={(e) => setZoomPct(Number(e.target.value))}
                className="w-48 accent-[#059669]"
              />
              <span className="tabular-mono text-xs font-semibold text-[#141517]">
                {zoomPct}%
              </span>
            </label>
          </div>

          {/* Interactive Zoomable GH2 Capsule Mock */}
          <div className="flex min-h-[230px] items-center justify-center rounded-2xl border border-[#141517]/12 bg-white/25 p-6">
            <div
              style={{ transform: `scale(${(0.76 + (zoomPct - 65) / 360).toFixed(3)})` }}
              className="w-full max-w-[340px] rounded-[16px] border border-[#141517]/20 bg-[#F4F3EE] p-1 shadow-sm transition-transform duration-150"
            >
              <div className="rounded-[12px] bg-[#141517] px-3 py-2 flex items-center justify-between text-[#F4F3EE]">
                <span className="font-mono text-xs font-semibold">Divide Curve</span>
                {zoomPct >= 115 && (
                  <span className="tabular-mono rounded-full bg-[#059669] px-2 py-0.5 text-[9px]">
                    0.4 ms
                  </span>
                )}
              </div>

              <div className="px-3 py-3 space-y-2.5 font-mono text-xs">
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
                  <div className="rounded-lg border border-[#059669]/30 bg-white px-2.5 py-2 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#52555C]">Count</span>
                      <span className="font-semibold text-[#059669]">16 segments</span>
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
                  <div className="text-[10.5px] text-[#52555C]">
                    {zoomPct < 105
                      ? "Zoom > 105% to reveal modifier pips"
                      : "Zoom ≥ 150% to reveal inline scrubbers & tolerances"}
                  </div>
                )}
              </div>
            </div>
          </div>
        </article>

        {/* Station 3.2: Split Input Widgets & Conversion Merit */}
        <article
          onPointerMove={updatePointerSheen}
          className="liquid-glass-panel liquid-glass-sheen space-y-6 p-6 md:p-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <div className="tabular-mono text-[11px] uppercase tracking-[0.12em] text-[#059669]">
                3.2 · Split Input Widgets &amp; Ranked Type Casts
              </div>
              <h3 className="text-2xl font-semibold tracking-[-0.025em] text-[#141517]">
                One GH1 <code className="font-mono text-[#D97706]">{"// Panel"}</code> → Three Purpose-Built Widgets
              </h3>
            </div>
            <span className="tabular-mono text-xs text-[#52555C]">
              Stop feeding formatted display prose into geometry pins
            </span>
          </div>

          <div className="grid border-y border-[#141517]/12 divide-y md:divide-y-0 md:divide-x divide-[#141517]/10 md:grid-cols-3">
            {[
              {
                name: "Panel",
                role: "Display & Pear Inspector Only",
                tag: "Read-only output",
                desc: "Shows formatted values, Sites, and Pear Meta Data dictionaries cleanly without accidentally mutating upstream types.",
              },
              {
                name: "Value",
                role: "Typed Persistent Literal",
                tag: "Number · Angle · Colour",
                desc: "Holds true strongly-typed constants (64-bit float, Angle with unit, RGB Colour) rather than untyped text strings.",
              },
              {
                name: "Text Input",
                role: "Explicit String Entry",
                tag: "Text literal",
                desc: "Dedicated multi-line or single-line text entry for Display Rules, Shout channel names, and file paths.",
              },
            ].map((w) => (
              <div key={w.name} className="p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-semibold text-[#141517]">{w.name}</span>
                  <span className="tabular-mono rounded-full border border-[#059669]/30 px-2 py-0.5 text-[10px] text-[#059669]">
                    {w.tag}
                  </span>
                </div>
                <div className="text-xs font-semibold text-[#059669]">{w.role}</div>
                <p className="text-xs leading-relaxed text-[#52555C]">{w.desc}</p>
              </div>
            ))}
          </div>

          {/* Ranked Type Conversion Merit */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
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
            <div className="flex items-center gap-3 text-xs">
              <span
                className={`tabular-mono rounded-full px-2.5 py-0.5 font-semibold ${
                  CAST_MERITS[castPair].merit === "Fair"
                    ? "bg-[#059669]/15 text-[#047857]"
                    : "bg-[#D97706]/15 text-[#B45309]"
                }`}
              >
                {CAST_MERITS[castPair].merit} Cast
              </span>
              <span className="text-[#52555C]">{CAST_MERITS[castPair].detail}</span>
            </div>
          </div>
        </article>

        {/* Station 3.3: Parameter Inspector Panels & Modifier Dots */}
        <article
          onPointerMove={updatePointerSheen}
          className="liquid-glass-panel liquid-glass-sheen grid gap-8 p-6 md:p-8 lg:grid-cols-[1fr_1.15fr] lg:items-center"
        >
          <div className="space-y-4">
            <div className="tabular-mono text-[11px] uppercase tracking-[0.12em] text-[#059669]">
              3.3 · Parameter Inspector Panels &amp; Modifier Dots
            </div>
            <h3 className="text-2xl font-semibold tracking-[-0.025em] text-[#141517]">
              Inspect execution order, Strong/Weak Meta &amp; Shout expressions on any pin
            </h3>
            <p className="text-sm leading-relaxed text-[#52555C]">
              Active modifiers appear as tiny circular dots beside parameter names. Click any pin
              below to open its Parameter Inspector panel and switch between{" "}
              <strong className="text-[#141517]">Strong</strong> and{" "}
              <strong className="text-[#141517]">Weak</strong> metadata assignment.
            </p>

            {/* Interactive Pin Strip */}
            <div className="w-full max-w-sm rounded-[16px] border border-[#141517]/20 bg-white/30 p-3 space-y-2">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#52555C]">
                Louver Array · Click Pin Dots
              </div>
              {(["Crv", "Vec", "Meta"] as PinName[]).map((pin) => {
                const active = selectedPin === pin;
                return (
                  <button
                    key={pin}
                    type="button"
                    onClick={() => setSelectedPin(pin)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 font-mono text-xs transition-colors ${
                      active
                        ? "border-[#059669] bg-white text-[#141517]"
                        : "border-transparent bg-white/50 text-[#52555C] hover:bg-white/80"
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

          {/* Plane 2 Liquid Glass Parameter Inspector Pop-Out */}
          <div
            onPointerMove={updatePointerSheen}
            className="liquid-glass-drawer liquid-glass-sheen liquid-glass-refract-ring"
          >
            <div className="liquid-glass-drawer-inner bg-white/18 border border-[#141517]/8 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="tabular-mono text-[10px] uppercase tracking-[0.12em] text-[#059669]">
                    Parameter Inspector · {selectedPin}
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

              <div className="space-y-1.5 font-mono text-xs">
                <div className="text-[10px] uppercase text-[#52555C]">Fixed Modifier Order</div>
                {pinData.modifiers.map((mod) => (
                  <div
                    key={mod}
                    className="flex items-center gap-2 rounded-lg border border-[#141517]/8 bg-[#F4F3EE] px-2.5 py-1.5 text-[#141517]"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#059669]" />
                    <span>{mod}</span>
                  </div>
                ))}
              </div>

              <div className="grid gap-2 border-t border-[#141517]/10 pt-3 font-mono text-[11px] sm:grid-cols-2">
                <div>
                  <div className="text-[10px] text-[#52555C]">Meta Data Modifier ({inspectorOverrideMode})</div>
                  <div className="mt-0.5 text-[#141517]">
                    {pinData.metaRule.key}: <span className="text-[#059669]">{pinData.metaRule.value}</span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#52555C]">Wire-Free Shout Expression</div>
                  <div className="mt-0.5 text-[#059669]">{pinData.shoutExpr}</div>
                </div>
              </div>
            </div>
          </div>
        </article>

        {/* Station 3.4: Built-In ? Interactive Docs (Drag to Canvas) */}
        <article
          onPointerMove={updatePointerSheen}
          className="liquid-glass-panel liquid-glass-sheen grid gap-8 p-6 md:p-8 lg:grid-cols-[0.95fr_1.2fr] lg:items-start"
        >
          <div className="space-y-4">
            <div className="tabular-mono text-[11px] uppercase tracking-[0.12em] text-[#059669]">
              3.4 · Built-In <code className="font-mono">?</code> Interactive Docs
            </div>
            <h3 className="text-2xl font-semibold tracking-[-0.025em] text-[#141517]">
              Drag help diagrams directly onto the canvas
            </h3>
            <p className="text-sm leading-relaxed text-[#52555C]">
              Press <code className="font-mono text-[#141517]">?</code> inside GH2 to browse 120+
              interactive definitions and 534 glossary terms. Drag any diagram badged{" "}
              <strong className="text-[#059669]">Interactive in Grasshopper 2</strong> straight onto
              your canvas to spawn live working nodes.
            </p>

            {/* Draggable Help Cards */}
            <div className="space-y-2.5">
              {DOC_SNIPPETS.map((doc) => {
                const alreadySpawned = spawnedSnippetIds.includes(doc.id);
                return (
                  <div
                    key={doc.id}
                    draggable
                    onDragStart={() => setDragSnippetId(doc.id)}
                    onDragEnd={() => setDragSnippetId(null)}
                    className="cursor-grab active:cursor-grabbing rounded-2xl border border-[#141517]/15 bg-white/35 p-3.5 transition-colors hover:border-[#059669]"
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
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[#52555C]">{doc.summary}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="font-mono text-[10px] text-[#52555C]">
                        {doc.nodes.join(" → ")}
                      </span>
                      <button
                        type="button"
                        onClick={() => spawnSnippet(doc.id)}
                        className="tabular-mono text-[10.5px] font-semibold text-[#059669] hover:underline"
                      >
                        {alreadySpawned ? "✓ On Canvas" : "+ Spawn on Canvas"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Drop Canvas Zone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (dragSnippetId) spawnSnippet(dragSnippetId);
              setDragSnippetId(null);
            }}
            className="min-h-[260px] rounded-2xl border border-dashed border-[#059669]/55 bg-white/25 p-5 flex flex-col justify-between gap-4"
          >
            <div className="flex items-center justify-between">
              <span className="tabular-mono text-[10px] uppercase tracking-[0.12em] text-[#059669]">
                GH2 Canvas Drop Zone (Drag a ? diagram here)
              </span>
              <span className="tabular-mono text-[10px] text-[#52555C]">
                {activeCanvasDocs.length} live definition(s)
              </span>
            </div>

            <div className="space-y-4">
              {activeCanvasDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-wrap items-center gap-2 rounded-xl border border-[#141517]/15 bg-[#F4F3EE]/95 p-3 shadow-xs"
                >
                  {doc.nodes.map((node, i) => (
                    <React.Fragment key={node}>
                      <div className="rounded-lg border border-[#141517]/20 bg-white px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[#141517]">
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
        </article>

        {/* Station 3.5: C# & Python 3 Scripting Overhaul */}
        <article
          onPointerMove={updatePointerSheen}
          className="liquid-glass-panel liquid-glass-sheen space-y-6 p-6 md:p-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <div className="tabular-mono text-[11px] uppercase tracking-[0.12em] text-[#059669]">
                3.5 · C# &amp; Python 3 Scripting Overhaul
              </div>
              <h3 className="text-2xl font-semibold tracking-[-0.025em] text-[#141517]">
                Script-Mode vs. SDK-Mode, Threading &amp; <code className="font-mono text-[#059669]">Pick Pears</code>
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-full border border-[#141517]/15 p-0.5 font-mono text-[11px]">
                {(["csharp", "python"] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setScriptLang(lang)}
                    className={`rounded-full px-3 py-1 ${
                      scriptLang === lang ? "bg-[#141517] text-[#F4F3EE]" : "text-[#52555C]"
                    }`}
                  >
                    {lang === "csharp" ? "C#" : "Python 3"}
                  </button>
                ))}
              </div>

              <div className="inline-flex rounded-full border border-[#141517]/15 p-0.5 font-mono text-[11px]">
                {(["script", "sdk"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setScriptMode(mode)}
                    className={`rounded-full px-3 py-1 ${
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
                    className={`rounded-full px-2.5 py-1 ${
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
                className={`rounded-full border px-3 py-1 font-mono text-[11px] font-semibold ${
                  pickPears
                    ? "border-[#059669] bg-[#059669]/12 text-[#047857]"
                    : "border-[#141517]/15 text-[#52555C]"
                }`}
              >
                Pick Pears: {pickPears ? "ON" : "OFF"}
              </button>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* GH1 Legacy Reference */}
            <div className="rounded-2xl border border-[#D97706]/35 bg-white/30 p-4 space-y-2">
              <div className="tabular-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#B45309]">
                Legacy GH1 RunScript + UserDictionary Hack
              </div>
              <pre className="overflow-x-auto font-mono text-[11.5px] leading-relaxed text-[#52555C]">
{`private void RunScript(Brep geo, int floor, ref object A) {
  // No Pick Pears; UserDictionary stripped on Point3d/double
  // Single UI thread blocks Rhino unless manual Parallel.For
  var copy = geo.DuplicateBrep();
  copy.UserDictionary.Set("Floor", floor);
  A = copy;
}`}
              </pre>
            </div>

            {/* GH2 Interactive Code + Clickable Breakpoint Gutter */}
            <div className="rounded-2xl border border-[#059669]/40 bg-white/55 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="tabular-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#059669]">
                  GH2 {scriptLang === "csharp" ? "C#" : "Python 3"} · Click Line # For Breakpoints
                </span>
                <span className="tabular-mono text-[10px] text-[#52555C]">
                  {breakpoints.length} breakpoint(s)
                </span>
              </div>
              <div className="space-y-0.5 font-mono text-[11.5px] leading-relaxed">
                {scriptLines.map((line, idx) => {
                  const lineNo = idx + 1;
                  const hasBp = breakpoints.includes(lineNo);
                  return (
                    <div
                      key={`${scriptLang}-${scriptMode}-${lineNo}`}
                      className={`flex items-start gap-2.5 rounded px-1.5 py-0.5 ${
                        hasBp ? "bg-[#DC2626]/8" : ""
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleBreakpoint(lineNo)}
                        aria-label={`Toggle breakpoint on line ${lineNo}`}
                        className="tabular-mono flex w-7 shrink-0 items-center justify-end gap-1 text-[10.5px] text-[#52555C] hover:text-[#DC2626]"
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
        </article>

        {/* Station 3.6: Parallel Async Solver + Side-by-Side Rhino 9 Workflow */}
        <article
          onPointerMove={updatePointerSheen}
          className="liquid-glass-panel liquid-glass-sheen grid gap-10 p-6 md:p-8 lg:grid-cols-2"
        >
          {/* Multi-Core Cancellable Solver */}
          <div className="space-y-4">
            <div className="tabular-mono text-[11px] uppercase tracking-[0.12em] text-[#059669]">
              3.6 · Multi-Core Async &amp; Cancellable Solver
            </div>
            <h3 className="text-2xl font-semibold tracking-[-0.025em] text-[#141517]">
              Cancel heavy solves mid-flight — never freeze Rhino
            </h3>
            <p className="text-sm leading-relaxed text-[#52555C]">
              Nudge a slider by mistake during a 4,000-louver intersection? GH2 solves asynchronously
              across CPU cores so Rhino 9 stays responsive and lets you abort immediately.
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={runGh1Solver}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D97706] px-3.5 py-1.5 text-xs font-semibold text-[#B45309] hover:bg-[#D97706] hover:text-white transition-colors"
              >
                <Play className="h-3 w-3" />
                <span>Simulate GH1 (1-Core)</span>
              </button>
              <button
                type="button"
                onClick={runGh2Solver}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#059669] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#047857] transition-colors"
              >
                <Cpu className="h-3 w-3" />
                <span>Run GH2 Async (8 Cores)</span>
              </button>
              {solverMode === "gh2" && (
                <button
                  type="button"
                  onClick={cancelGh2Solver}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#DC2626] px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  <PauseCircle className="h-3.5 w-3.5" />
                  <span>Cancel Solve</span>
                </button>
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-[#141517]/12 bg-white/35 p-4 font-mono text-xs">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[#B45309]">GH1 Main UI Thread</span>
                  <span>
                    {solverMode === "gh1" ? "UI FROZEN (Not Responding)" : `${gh1Progress}%`}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#141517]/10">
                  <div
                    className="h-full rounded-full bg-[#D97706] transition-all"
                    style={{ width: `${gh1Progress}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[#141517]/10">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[#059669]">GH2 Worker Pool (Async)</span>
                  <span className="text-[#047857]">
                    {solverMode === "cancelled"
                      ? "Cancelled cleanly"
                      : solverMode === "gh2"
                      ? "Rhino UI Responsive"
                      : "Ready"}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {coreProgress.map((val, i) => (
                    <div key={i} className="space-y-0.5">
                      <div className="h-1.5 w-full rounded-full bg-[#141517]/10">
                        <div
                          className="h-full rounded-full bg-[#059669] transition-all"
                          style={{ width: `${val}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Side-by-Side Rhino 9 Ecosystem */}
          <div className="space-y-4 border-t pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8 border-[#141517]/15">
            <div className="tabular-mono text-[11px] uppercase tracking-[0.12em] text-[#52555C]">
              Side-by-Side Rhino 9 Interoperability
            </div>
            <h3 className="text-2xl font-semibold tracking-[-0.025em] text-[#141517]">
              Run GH1 &amp; GH2 together via <code className="font-mono text-[#059669]">.ghdata</code>
            </h3>
            <div className="divide-y divide-[#141517]/10 border-y border-[#141517]/12 text-xs">
              <div className="py-3 flex justify-between gap-4">
                <span className="font-mono font-semibold text-[#059669]">.ghz</span>
                <span className="text-[#52555C] text-right">
                  Native Grasshopper 2 document format (fast binary serialization)
                </span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="font-mono font-semibold text-[#D97706]">.gh / Legacy Container</span>
                <span className="text-[#52555C] text-right">
                  GH2 can wrap legacy .gh nodes in background containers, though native .ghz is preferred
                </span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="font-mono font-semibold text-[#141517]">.ghdata Bridge</span>
                <span className="text-[#52555C] text-right">
                  Exchange geometry cleanly between GH1 and GH2 running side-by-side inside Rhino 9
                </span>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[#52555C]">
              <strong className="text-[#141517]">Candid Rhino 9 tip:</strong> GH1 third-party plugins
              (Ladybug, Kangaroo, Wasp) do not load natively in GH2 because the SDK is completely
              rewritten. Keep plugin-heavy production runs in GH1 and pass clean geometry into GH2
              via <code className="font-mono">.ghdata</code>.
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}
