"use client";

import React, { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, RotateCcw, SlidersHorizontal } from "lucide-react";
import {
  DEFAULT_PAVILION_PARAMS,
  DISPLAY_RULE_PRESETS,
  type DisplayRulePresetId,
} from "@/lib/display-rules";
import { updatePointerSheen } from "@/lib/gh2-search-client";
import type { EdgeHighlightMode } from "@/components/viewport/RhinoDaylightViewport";
import { OpticalPearScope } from "@/components/viewport/OpticalPearScope";
import { useJourneyScroll } from "./JourneyScrollContext";

const LENS_LABELS = [
  { index: 0, title: "01 Display Stack" },
  { index: 1, title: "02 Display Rules" },
  { index: 2, title: "03 2D Constraints" },
];

const EDGE_MODES: { id: EdgeHighlightMode; label: string }[] = [
  { id: "all", label: "All Edges" },
  { id: "naked", label: "Naked" },
  { id: "interior", label: "Interior" },
  { id: "trimmed", label: "Trimmed" },
  { id: "non-manifold", label: "Non-Manifold" },
];

const DISPLAY_HIERARCHY = [
  { tier: "01", name: "Application Display Settings", detail: "Splits Brep edges: Naked / Interior / Trimmed / Non-Manifold" },
  { tier: "02", name: "Parameter Colour Override", detail: "Overrides geometry tint per input/output capsule parameter" },
  { tier: "03", name: "Item Meta Data (Display.*)", detail: "Display.Colour, Display.Stroke, Display.Dashes, Display.Hide, Display.Anchor" },
  { tier: "04", name: "Display Rules (Highest)", detail: "Ordered rule scripts evaluated against Pear metadata" },
];

export function Chapter2OpticsSection() {
  const {
    registerBeat,
    subscribeScroll,
    setActiveDisplayRule,
    sharedViewportRef,
    updateCh2Scene,
  } = useJourneyScroll();

  const [scrollLens, setScrollLens] = useState(0);
  const scrollLensRef = useRef(0);
  const [manualLens, setManualLens] = useState<number | null>(null);
  const activeLens = manualLens ?? scrollLens;

  const [scopeOpen, setScopeOpen] = useState(true);
  const [edgeHighlight, setEdgeHighlight] = useState<EdgeHighlightMode>("all");
  const [twistDeg, setTwistDeg] = useState<number>(DEFAULT_PAVILION_PARAMS.twistDeg);

  // Display Rule state: defaults to scroll-choreographed preview on Lens 02 unless user interacts
  const [manualPresetId, setManualPresetId] = useState<DisplayRulePresetId | null>(null);
  const [customRules, setCustomRules] = useState<string | null>(null);

  // 2D Constraint Systems interactive state
  const [sketchWidth, setSketchWidth] = useState(76);
  const [sketchRadius, setSketchRadius] = useState(18);
  const [outputMode, setOutputMode] = useState(false);

  useEffect(() => {
    return subscribeScroll((snap) => {
      const raw = snap.beatProgress["ch2-optics"] ?? 0;
      const nextLens = raw < 0.34 ? 0 : raw < 0.68 ? 1 : 2;
      if (nextLens !== scrollLensRef.current) {
        scrollLensRef.current = nextLens;
        setScrollLens(nextLens);
      }
    });
  }, [subscribeScroll]);

  const effectivePresetId: DisplayRulePresetId =
    manualPresetId ?? (activeLens === 1 ? "solar-thermal" : "daylight");
  const activePreset =
    DISPLAY_RULE_PRESETS.find((p) => p.id === effectivePresetId) ??
    DISPLAY_RULE_PRESETS[0];
  const activeRuleText = customRules ?? activePreset.rules;

  useEffect(() => {
    setActiveDisplayRule(customRules ? "Custom Display Rule" : activePreset.label);
  }, [activePreset.label, customRules, setActiveDisplayRule]);

  useEffect(() => {
    updateCh2Scene({
      twistDeg,
      displayRules: activeRuleText,
      edgeHighlight,
    });
  }, [activeRuleText, edgeHighlight, twistDeg, updateCh2Scene]);

  return (
    <section
      ref={(el) => registerBeat("ch2-optics", el)}
      aria-labelledby="ch2-optics-heading"
      className="relative h-[260vh]"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-transparent">
        {/* Restored Draggable Crystal Optical Pear Scope */}
        <OpticalPearScope
          viewportRef={sharedViewportRef}
          active={scopeOpen}
          initialPos={{ xPct: 0.58, yPct: 0.50 }}
          refreshKey={`${activeRuleText}-${twistDeg}`}
        />

        {/* Top-Right Floating Liquid Glass Viewport Controls */}
        <div className="pointer-events-auto absolute right-4 top-[4.5rem] z-30 flex flex-wrap items-center justify-end gap-2 sm:top-20 sm:right-6">
          <div
            onPointerMove={updatePointerSheen}
            className="liquid-glass-pill liquid-glass-sheen liquid-glass-refract-ring flex h-9 items-center gap-2.5 px-3 text-[11px]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#059669]" />
            <label className="flex items-center gap-2 text-[#141517]">
              <span className="tabular-mono">Twist {twistDeg}°</span>
              <input
                type="range"
                min={0}
                max={90}
                value={twistDeg}
                onChange={(e) => setTwistDeg(Number(e.target.value))}
                className="w-20 accent-[#059669]"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={() => setScopeOpen((v) => !v)}
            onPointerMove={updatePointerSheen}
            className={`liquid-glass-pill liquid-glass-sheen flex h-9 items-center gap-1.5 px-3 text-[11px] font-semibold ${
              scopeOpen ? "text-[#059669]" : "text-[#52555C]"
            }`}
          >
            {scopeOpen ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span>Pear Scope</span>
          </button>

          <button
            type="button"
            onClick={() => sharedViewportRef.current?.resetCamera()}
            onPointerMove={updatePointerSheen}
            aria-label="Reset 3D camera orbit"
            className="liquid-glass-pill liquid-glass-sheen flex h-9 items-center gap-1 px-3 text-[11px] font-medium text-[#52555C] hover:text-[#141517]"
          >
            <RotateCcw className="h-3 w-3" />
            <span className="hidden sm:inline">Reset Orbit</span>
          </button>
        </div>

        {/* Left-Rail Plane 2 Floating Liquid Glass Concept Lens */}
        <aside
          aria-label="Chapter 02 Optics and Display Rules Lens"
          className="pointer-events-auto absolute left-4 top-32 z-30 w-[min(404px,calc(100vw-2rem))] sm:left-6 sm:top-24"
        >
          <div className="liquid-glass-drawer liquid-glass-refract-ring">
            <div className="liquid-glass-drawer-inner bg-white/15 border border-[#141517]/8 p-4 space-y-3.5 max-h-[calc(100vh-11rem)] overflow-y-auto">
              {/* Lens Header */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="tabular-mono text-[10px] uppercase tracking-[0.14em] text-[#059669]">
                    CHAPTER 02 · 3D OPTICS &amp; DISPLAY RULES
                  </span>
                  <h2
                    id="ch2-optics-heading"
                    className="mt-0.5 text-lg font-semibold tracking-[-0.025em] text-[#141517]"
                  >
                    Daylight Pavilion &amp; Pear Optics
                  </h2>
                </div>
                {manualLens !== null && (
                  <button
                    type="button"
                    onClick={() => setManualLens(null)}
                    className="tabular-mono shrink-0 text-[10px] text-[#059669] underline"
                  >
                    Sync Scroll
                  </button>
                )}
              </div>

              {/* Lens Switcher Pills */}
              <div className="grid grid-cols-3 gap-1 rounded-full border border-[#141517]/10 bg-white/75 p-0.5">
                {LENS_LABELS.map((lens) => (
                  <button
                    key={lens.index}
                    type="button"
                    onClick={() => setManualLens(lens.index)}
                    className={`rounded-full px-2 py-1 text-[10.5px] font-semibold tracking-tight transition-colors ${
                      activeLens === lens.index
                        ? "bg-[#141517] text-[#F4F3EE]"
                        : "text-[#52555C] hover:text-[#141517]"
                    }`}
                  >
                    {lens.title}
                  </button>
                ))}
              </div>

              {/* Lens 01: Viewport Display Override Stack */}
              {activeLens === 0 && (
                <div className="space-y-3">
                  <p className="text-xs leading-relaxed text-[#52555C]">
                    GH2 replaces flat red/green GH1 previews with a 4-tier{" "}
                    <strong className="text-[#141517]">Viewport Display Override Stack</strong>{" "}
                    and splits Brep edges by topological role.
                  </p>

                  <div className="divide-y divide-[#141517]/10 border-y border-[#141517]/12">
                    {DISPLAY_HIERARCHY.map((item) => (
                      <div key={item.tier} className="py-2 flex items-start gap-2.5">
                        <span className="tabular-mono text-[10px] font-semibold text-[#059669] pt-0.5">
                          {item.tier}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#141517]">
                            {item.name}
                          </div>
                          <div className="text-[11px] leading-snug text-[#52555C]">
                            {item.detail}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1.5">
                    <div className="tabular-mono text-[10px] uppercase tracking-[0.1em] text-[#52555C]">
                      Inspect Split Brep Edge Categories
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {EDGE_MODES.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setEdgeHighlight(m.id)}
                          className={`rounded-full border px-2.5 py-1 text-[10.5px] font-medium transition-colors ${
                            edgeHighlight === m.id
                              ? "border-[#047857] bg-[#047857] text-white"
                              : "border-[#141517]/12 bg-white/80 text-[#52555C] hover:text-[#141517]"
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Lens 02: Interactive Display Rule Syntax */}
              {activeLens === 1 && (
                <div className="space-y-3">
                  <p className="text-xs leading-relaxed text-[#52555C]">
                    Write short top-to-bottom{" "}
                    <code className="font-mono text-[11px] text-[#141517]">
                      command filter -&gt; property
                    </code>{" "}
                    scripts in the Rule Editor. Later rules override earlier ones live on the 3D
                    pavilion.
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {DISPLAY_RULE_PRESETS.map((preset) => {
                      const active = !customRules && effectivePresetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setManualPresetId(preset.id);
                            setCustomRules(null);
                          }}
                          className={`rounded-full border px-2.5 py-1 font-mono text-[10px] font-medium transition-colors ${
                            active
                              ? "border-[#047857] bg-[#047857] text-white"
                              : "border-[#141517]/12 bg-white/80 text-[#52555C] hover:border-[#059669]"
                          }`}
                        >
                          {preset.shortTag}
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="ch2-rule-editor"
                        className="tabular-mono text-[10px] uppercase tracking-[0.1em] text-[#059669]"
                      >
                        Live Rule Editor (Editable)
                      </label>
                      {customRules && (
                        <button
                          type="button"
                          onClick={() => setCustomRules(null)}
                          className="tabular-mono text-[10px] text-[#52555C] underline"
                        >
                          Reset Preset
                        </button>
                      )}
                    </div>
                    <textarea
                      id="ch2-rule-editor"
                      rows={4}
                      value={activeRuleText}
                      onChange={(e) => setCustomRules(e.target.value)}
                      spellCheck={false}
                      className="w-full rounded-[14px] border border-[#141517]/14 bg-[#F4F3EE]/90 p-2.5 font-mono text-[11px] leading-relaxed text-[#141517] focus:border-[#059669] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Lens 03: 2D Constraint Systems */}
              {activeLens === 2 && (
                <div className="space-y-3">
                  <p className="text-xs leading-relaxed text-[#52555C]">
                    Double-click a <strong className="text-[#141517]">Constraint System</strong> to
                    draw with CAD rules (<code className="font-mono">Tangent</code>,{" "}
                    <code className="font-mono">Perpendicular</code>,{" "}
                    <code className="font-mono">Equal</code>, <code className="font-mono">Sweep</code>).
                    Named dimensions auto-become input pins; <code className="font-mono">Tab</code>{" "}
                    assigns output codes.
                  </p>

                  <div className="flex items-center justify-between">
                    <span className="tabular-mono text-[10px] text-[#059669]">
                      ΔDoF = 0 (Fully Constrained)
                    </span>
                    <button
                      type="button"
                      onClick={() => setOutputMode((v) => !v)}
                      className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                        outputMode
                          ? "border-[#047857] bg-[#047857] text-white"
                          : "border-[#141517]/15 bg-white text-[#141517]"
                      }`}
                    >
                      {outputMode ? "Tab: Output Mode" : "Tab: Sketch Mode"}
                    </button>
                  </div>

                  {/* Interactive 2D Constrained Louver Bracket Sketch */}
                  <svg
                    viewBox="0 0 320 132"
                    className="w-full rounded-[14px] border border-[#141517]/12 bg-[#F4F3EE]"
                    aria-label="Interactive 2D Constraint System sketch"
                  >
                    {/* Input pins left */}
                    <g fontSize="9" fontFamily="var(--font-mono)">
                      <circle cx="14" cy="44" r="3.5" fill="#059669" />
                      <text x="22" y="47" fill="#141517">
                        Width ({sketchWidth})
                      </text>
                      <circle cx="14" cy="84" r="3.5" fill="#059669" />
                      <text x="22" y="87" fill="#141517">
                        r_hole ({sketchRadius})
                      </text>
                    </g>

                    {/* Solved constrained plate profile */}
                    <g transform="translate(115, 22)">
                      <rect
                        x="0"
                        y="0"
                        width={sketchWidth}
                        height="76"
                        rx={Math.min(20, sketchRadius * 0.45)}
                        fill={outputMode ? "rgba(5,150,105,0.12)" : "#EAE8E1"}
                        stroke={outputMode ? "#059669" : "#141517"}
                        strokeWidth={outputMode ? "2" : "1.5"}
                      />
                      <circle
                        cx={sketchWidth * 0.5}
                        cy="38"
                        r={sketchRadius * 0.55}
                        fill="#F4F3EE"
                        stroke={outputMode ? "#D97706" : "#059669"}
                        strokeWidth="1.6"
                      />
                      {!outputMode ? (
                        <>
                          <text x={sketchWidth * 0.5} y="92" textAnchor="middle" fontSize="8.5" fontFamily="var(--font-mono)" fill="#059669">
                            ⊥ ∥ Tangent · Width={sketchWidth}
                          </text>
                        </>
                      ) : (
                        <>
                          <text x={sketchWidth + 8} y="24" fontSize="8.5" fontFamily="var(--font-mono)" fill="#059669">
                            Code: rim_2
                          </text>
                          <text x={sketchWidth + 8} y="42" fontSize="8.5" fontFamily="var(--font-mono)" fill="#D97706">
                            Code: Holes
                          </text>
                        </>
                      )}
                    </g>

                    {/* Output pins right */}
                    <g fontSize="9" fontFamily="var(--font-mono)">
                      <circle cx="304" cy="40" r="3.5" fill="#141517" />
                      <text x="296" y="43" textAnchor="end" fill="#141517">
                        Edges
                      </text>
                      <circle cx="304" cy="64" r="3.5" fill="#D97706" />
                      <text x="296" y="67" textAnchor="end" fill="#D97706">
                        Holes
                      </text>
                      <circle cx="304" cy="88" r="3.5" fill="#059669" />
                      <text x="296" y="91" textAnchor="end" fill="#059669">
                        rim_2
                      </text>
                    </g>
                  </svg>

                  <div className="grid grid-cols-2 gap-3 text-[11px]">
                    <label className="space-y-1">
                      <span className="tabular-mono text-[#52555C]">
                        Width: {sketchWidth} mm
                      </span>
                      <input
                        type="range"
                        min={52}
                        max={108}
                        value={sketchWidth}
                        onChange={(e) => setSketchWidth(Number(e.target.value))}
                        className="w-full accent-[#059669]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="tabular-mono text-[#52555C]">
                        r_hole: {sketchRadius} mm
                      </span>
                      <input
                        type="range"
                        min={10}
                        max={28}
                        value={sketchRadius}
                        onChange={(e) => setSketchRadius(Number(e.target.value))}
                        className="w-full accent-[#059669]"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
