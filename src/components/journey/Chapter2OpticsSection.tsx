"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Code2,
  Compass,
  Eye,
  EyeOff,
  Layers,
  PenTool,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import {
  DEFAULT_PAVILION_PARAMS,
  DISPLAY_RULE_PRESETS,
  type DisplayRulePresetId,
} from "@/lib/display-rules";
import { updatePointerSheen } from "@/lib/gh2-search-client";
import type { EdgeHighlightMode } from "@/components/viewport/RhinoDaylightViewport";
import { OpticalPearScope } from "@/components/viewport/OpticalPearScope";
import { useJourneyScroll } from "./JourneyScrollContext";
import { AskHopperChip, ConceptEquationPill } from "./ConceptVisualPrimitives";

const LENS_LABELS = [
  { index: 0, title: "01 Edges" },
  { index: 1, title: "02 Bake" },
  { index: 2, title: "03 Sketch" },
  { index: 3, title: "04 Native" },
];

const EDGE_MODES: { id: EdgeHighlightMode; label: string }[] = [
  { id: "all", label: "All" },
  { id: "naked", label: "Naked" },
  { id: "interior", label: "Interior" },
  { id: "trimmed", label: "Trimmed" },
  { id: "non-manifold", label: "Non-Manifold" },
];

const LENS_CONFIG = [
  {
    equation: { gh1: "Flat Preview", gh2: "4-Tier + Edge Split" },
    ask: "Explain the 4-tier Viewport Display Override hierarchy and split Brep edge categories (Naked, Interior, Trimmed, Non-Manifold) in GH2.",
  },
  {
    equation: { gh1: "EleFront Bake", gh2: "Display.* + Rules" },
    ask: "How do Display Rules and Display.* metadata (Colour, Stroke, Dashes) drive native Rhino 9 baking in GH2?",
  },
  {
    equation: { gh1: "Rigid Curves", gh2: "2D Constraints" },
    ask: "How do 2D Constraint Systems work in Grasshopper 2 and how do Tab output codes work?",
  },
  {
    equation: { gh1: "3rd-Party Plugins", gh2: "Native Specs (1,431)" },
    ask: "Explain new native Grasshopper 2 geometry tools like Mesh.Graph, Isovist 3D, and Physics.Material.",
  },
] as const;

export function Chapter2OpticsSection() {
  const {
    registerBeat,
    subscribeScroll,
    setActiveDisplayRule,
    sharedViewportRef,
    updateCh2Scene,
    openAskHopper,
  } = useJourneyScroll();

  const [scrollLens, setScrollLens] = useState(0);
  const scrollLensRef = useRef(0);
  const [manualLens, setManualLens] = useState<number | null>(null);
  const activeLens = manualLens ?? scrollLens;

  const [scopeOpen, setScopeOpen] = useState(true);
  const [edgeHighlight, setEdgeHighlight] = useState<EdgeHighlightMode>("all");
  const [twistDeg, setTwistDeg] = useState<number>(DEFAULT_PAVILION_PARAMS.twistDeg);

  const [manualPresetId, setManualPresetId] = useState<DisplayRulePresetId | null>(null);
  const [customRules, setCustomRules] = useState<string | null>(null);

  const [sketchWidth, setSketchWidth] = useState(76);
  const [sketchRadius, setSketchRadius] = useState(18);
  const [outputMode, setOutputMode] = useState(false);

  const [nativeTool, setNativeTool] = useState<"mesh" | "isovist" | "physics">("mesh");

  useEffect(() => {
    return subscribeScroll((snap) => {
      const raw = snap.beatProgress["ch2-optics"] ?? 0;
      const nextLens = raw < 0.25 ? 0 : raw < 0.5 ? 1 : raw < 0.75 ? 2 : 3;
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

  const currentLensMeta = LENS_CONFIG[activeLens] ?? LENS_CONFIG[0];

  return (
    <section
      ref={(el) => registerBeat("ch2-optics", el)}
      aria-labelledby="ch2-optics-heading"
      className="relative h-auto lg:h-[260vh]"
    >
      <div className="relative lg:sticky lg:top-0 lg:h-screen w-full lg:overflow-hidden bg-transparent">
        {/* Unobstructed 3D Band on mobile (< 1024px) + full sticky overlay on desktop */}
        <div className="relative h-[46vh] min-h-[320px] lg:static lg:h-full">
          {/* Draggable Crystal Optical Pear Scope */}
          <OpticalPearScope
            viewportRef={sharedViewportRef}
            active={scopeOpen}
            initialPos={{ xPct: 0.58, yPct: 0.50 }}
            refreshKey={`${activeRuleText}-${twistDeg}`}
          />

          {/* Top-Right Floating Liquid Glass Viewport Controls */}
          <div className="pointer-events-auto absolute inset-x-3 top-3 z-30 flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 lg:inset-x-auto lg:right-6 lg:top-20">
            <div
              onPointerMove={updatePointerSheen}
              className="liquid-glass-pill liquid-glass-sheen flex h-9 items-center gap-2 px-2.5 sm:gap-2.5 sm:px-3 text-[11px]"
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
                  className="w-16 sm:w-20 accent-[#059669]"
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
        </div>

        {/* Sleek Left-Rail Floating Liquid Glass Concept Lens (stacked below 3D band on < 1024px) */}
        <aside
          aria-label="Chapter 02 Optics and Display Rules Lens"
          className="pointer-events-auto relative z-30 w-full px-4 sm:px-6 pt-3 pb-10 lg:p-0 lg:absolute lg:left-6 lg:top-20 lg:w-[392px]"
        >
          <div className="liquid-glass-drawer">
            <div
              data-lenis-prevent
              className="liquid-glass-drawer-inner bg-[var(--lg-bg-elevated)] border border-white/75 p-3.5 space-y-2.5 lg:max-h-[calc(100vh-10.5rem)] lg:overflow-y-auto"
            >
              {/* Compact Header */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 tabular-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#059669]">
                    <Compass className="h-3 w-3" aria-hidden="true" />
                    <span>02 · 3D Optics</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    {manualLens !== null && (
                      <button
                        type="button"
                        onClick={() => setManualLens(null)}
                        className="tabular-mono text-[10px] text-[#059669] underline"
                      >
                        Sync
                      </button>
                    )}
                    <AskHopperChip
                      question={currentLensMeta.ask}
                      onAsk={openAskHopper}
                      compact
                    />
                  </div>
                </div>

                <h2
                  id="ch2-optics-heading"
                  className="text-lg font-semibold tracking-[-0.025em] text-[#141517]"
                >
                  Optics, Rules &amp; Geometry
                </h2>

                <ConceptEquationPill
                  gh1={currentLensMeta.equation.gh1}
                  gh2={currentLensMeta.equation.gh2}
                  compact
                />
              </div>

              {/* 4-Lens Switcher Pills */}
              <div className="grid grid-cols-4 gap-1 rounded-full border border-[#141517]/10 bg-white/75 p-0.5">
                {LENS_LABELS.map((lens) => (
                  <button
                    key={lens.index}
                    type="button"
                    onClick={() => setManualLens(lens.index)}
                    className={`rounded-full px-1.5 py-1 text-[10px] font-semibold tracking-tight transition-colors ${
                      activeLens === lens.index
                        ? "bg-[#141517] text-[#F4F3EE]"
                        : "text-[#52555C] hover:text-[#141517]"
                    }`}
                  >
                    {lens.title}
                  </button>
                ))}
              </div>

              {/* Lens 01: Display Stack + Split Brep Edge Styles */}
              {activeLens === 0 && (
                <div className="space-y-2.5">
                  <p className="text-xs leading-snug text-[#52555C]">
                    Four-tier display overrides and split Brep edges replace flat red/green previews.
                  </p>

                  {/* 4-Tier Override Stack SVG */}
                  <svg
                    viewBox="0 0 320 100"
                    className="w-full rounded-[14px] border border-[#141517]/12 bg-white/55"
                    aria-label="4-tier GH2 Viewport Display Override priority stack"
                  >
                    <rect x="10" y="7" width="300" height="19" rx="5" fill="rgba(244,243,238,0.85)" stroke="rgba(20,21,23,0.16)" strokeWidth="1" />
                    <text x="18" y="19" fontSize="8.5" fontFamily="var(--font-mono)" fill="#52555C">
                      01 · App Display Settings
                    </text>
                    <text x="302" y="19" textAnchor="end" fontSize="8" fontFamily="var(--font-mono)" fill="#8A8D96">
                      Edge Split
                    </text>

                    <rect x="10" y="29" width="300" height="19" rx="5" fill="rgba(244,243,238,0.9)" stroke="rgba(20,21,23,0.22)" strokeWidth="1" />
                    <text x="18" y="41" fontSize="8.5" fontFamily="var(--font-mono)" fill="#141517">
                      02 · Parameter Colour
                    </text>
                    <text x="302" y="41" textAnchor="end" fontSize="8" fontFamily="var(--font-mono)" fill="#52555C">
                      Per Pin
                    </text>

                    <rect x="10" y="51" width="300" height="19" rx="5" fill="rgba(217,119,6,0.1)" stroke="#D97706" strokeWidth="1" />
                    <text x="18" y="63" fontSize="8.5" fontFamily="var(--font-mono)" fill="#B45309">
                      03 · Display.* Meta Data
                    </text>
                    <text x="302" y="63" textAnchor="end" fontSize="8" fontFamily="var(--font-mono)" fill="#B45309">
                      Per Pear
                    </text>

                    <rect x="10" y="73" width="300" height="21" rx="6" fill="rgba(5,150,105,0.16)" stroke="#059669" strokeWidth="1.5" />
                    <text x="18" y="87" fontSize="9" fontFamily="var(--font-mono)" fontWeight="700" fill="#047857">
                      04 · Display Rules
                    </text>
                    <text x="302" y="87" textAnchor="end" fontSize="8" fontFamily="var(--font-mono)" fontWeight="700" fill="#047857">
                      Highest ▲
                    </text>
                  </svg>

                  {/* Interactive Split Brep Edge Styles SVG Mini-Diagram */}
                  <svg
                    viewBox="0 0 320 78"
                    className="w-full rounded-[14px] border border-[#141517]/12 bg-white/55"
                    aria-label="Split Brep edge categories diagram"
                  >
                    {/* Isometric Brep Shell */}
                    <polygon points="26,56 78,66 138,44 86,34" fill="rgba(234,232,225,0.85)" stroke="rgba(20,21,23,0.15)" />
                    <polygon points="26,56 26,24 86,12 86,34" fill="rgba(244,243,238,0.8)" stroke="rgba(20,21,23,0.15)" />

                    {/* Naked outer seam (Amber) */}
                    <path
                      d="M 26 24 L 86 12 L 138 44 L 78 66 L 26 56 Z"
                      fill="none"
                      stroke={edgeHighlight === "naked" || edgeHighlight === "all" ? "#D97706" : "#8A8D96"}
                      strokeWidth={edgeHighlight === "naked" ? "2.8" : "1.8"}
                      opacity={edgeHighlight === "all" || edgeHighlight === "naked" ? 1 : 0.35}
                    />
                    {/* Interior crease (Ink) */}
                    <line
                      x1="26"
                      y1="56"
                      x2="86"
                      y2="34"
                      stroke="#141517"
                      strokeWidth={edgeHighlight === "interior" ? "2.8" : "1.6"}
                      opacity={edgeHighlight === "all" || edgeHighlight === "interior" ? 1 : 0.3}
                    />
                    {/* Trimmed aperture loop (Emerald) */}
                    <ellipse
                      cx="84"
                      cy="48"
                      rx="16"
                      ry="7"
                      fill="#F4F3EE"
                      stroke={edgeHighlight === "trimmed" || edgeHighlight === "all" ? "#059669" : "#8A8D96"}
                      strokeWidth={edgeHighlight === "trimmed" ? "2.8" : "1.6"}
                      opacity={edgeHighlight === "all" || edgeHighlight === "trimmed" ? 1 : 0.35}
                    />
                    {/* Non-manifold T-junction fin (Red) */}
                    <line
                      x1="56"
                      y1="18"
                      x2="56"
                      y2="45"
                      stroke={edgeHighlight === "non-manifold" || edgeHighlight === "all" ? "#DC2626" : "#8A8D96"}
                      strokeWidth={edgeHighlight === "non-manifold" ? "2.8" : "1.6"}
                      opacity={edgeHighlight === "all" || edgeHighlight === "non-manifold" ? 1 : 0.35}
                    />

                    {/* Live Edge Legend */}
                    <g fontSize="8.5" fontFamily="var(--font-mono)">
                      <circle cx="164" cy="18" r="3" fill="#D97706" />
                      <text x="172" y="21" fontWeight={edgeHighlight === "naked" ? "700" : "400"} fill="#B45309">
                        Naked (Open Seam)
                      </text>
                      <circle cx="164" cy="34" r="3" fill="#141517" />
                      <text x="172" y="37" fontWeight={edgeHighlight === "interior" ? "700" : "400"} fill="#141517">
                        Interior (Joined)
                      </text>
                      <circle cx="164" cy="50" r="3" fill="#059669" />
                      <text x="172" y="53" fontWeight={edgeHighlight === "trimmed" ? "700" : "400"} fill="#047857">
                        Trimmed (Cut Loop)
                      </text>
                      <circle cx="164" cy="66" r="3" fill="#DC2626" />
                      <text x="172" y="69" fontWeight={edgeHighlight === "non-manifold" ? "700" : "400"} fill="#DC2626">
                        Non-Manifold (3+ Faces)
                      </text>
                    </g>
                  </svg>

                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1 tabular-mono text-[10px] uppercase tracking-[0.1em] text-[#52555C]">
                      <Layers className="h-3 w-3 text-[#059669]" />
                      <span>Split Brep Edges</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {EDGE_MODES.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setEdgeHighlight(m.id)}
                          className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium transition-colors ${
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

              {/* Lens 02: Display Rules & Metadata-Driven Baking */}
              {activeLens === 1 && (
                <div className="space-y-2.5">
                  <p className="text-xs leading-snug text-[#52555C]">
                    Pear metadata styles the live 3D pavilion and native Rhino 9 baking.
                  </p>

                  {/* Metadata-Driven Baking SVG Mini-Diagram */}
                  <svg
                    viewBox="0 0 320 78"
                    className="w-full rounded-[14px] border border-[#141517]/12 bg-white/55"
                    aria-label="Metadata-driven baking pipeline from Display.* Pear keys to Rhino 9 attributes"
                  >
                    {/* Pear Meta Keys */}
                    <rect x="8" y="8" width="122" height="62" rx="8" fill="rgba(244,243,238,0.9)" stroke="#059669" strokeWidth="1.2" />
                    <text x="16" y="21" fontSize="8" fontFamily="var(--font-mono)" fontWeight="700" fill="#047857">
                      PEAR DISPLAY.*
                    </text>
                    <circle cx="20" cy="33" r="3.5" fill="#059669" />
                    <text x="28" y="36" fontSize="8" fontFamily="var(--font-mono)" fill="#141517">
                      Display.Colour
                    </text>
                    <line x1="16" y1="48" x2="32" y2="48" stroke="#141517" strokeWidth="2.4" />
                    <text x="36" y="51" fontSize="8" fontFamily="var(--font-mono)" fill="#141517">
                      Display.Stroke
                    </text>
                    <line x1="16" y1="62" x2="32" y2="62" stroke="#D97706" strokeWidth="1.8" strokeDasharray="3 2" />
                    <text x="36" y="65" fontSize="8" fontFamily="var(--font-mono)" fill="#B45309">
                      Display.Dashes
                    </text>

                    {/* Branch Arrows */}
                    <path d="M 132 39 L 172 23" fill="none" stroke="#059669" strokeWidth="1.4" />
                    <path d="M 132 39 L 172 56" fill="none" stroke="#141517" strokeWidth="1.4" />

                    {/* Viewport Preview */}
                    <rect x="174" y="9" width="138" height="27" rx="7" fill="rgba(5,150,105,0.12)" stroke="#059669" strokeWidth="1.2" />
                    <text x="243" y="26" textAnchor="middle" fontSize="8.5" fontFamily="var(--font-mono)" fontWeight="600" fill="#047857">
                      Viewport Preview
                    </text>

                    {/* Native Rhino 9 Bake */}
                    <rect x="174" y="42" width="138" height="27" rx="7" fill="#141517" />
                    <text x="243" y="59" textAnchor="middle" fontSize="8.5" fontFamily="var(--font-mono)" fontWeight="600" fill="#F4F3EE">
                      Native Rhino 9 Bake
                    </text>
                  </svg>

                  <div className="flex flex-wrap gap-1">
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
                          className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium transition-colors ${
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
                        className="inline-flex items-center gap-1 tabular-mono text-[10px] uppercase tracking-[0.1em] text-[#059669]"
                      >
                        <Code2 className="h-3 w-3" />
                        <span>Live Rule Editor</span>
                      </label>
                      {customRules && (
                        <button
                          type="button"
                          onClick={() => setCustomRules(null)}
                          className="tabular-mono text-[10px] text-[#52555C] underline"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                    <textarea
                      id="ch2-rule-editor"
                      rows={3}
                      value={activeRuleText}
                      onChange={(e) => setCustomRules(e.target.value)}
                      spellCheck={false}
                      data-lenis-prevent
                      className="w-full rounded-[14px] border border-[#141517]/14 bg-[#F4F3EE]/90 p-2 font-mono text-[11px] leading-relaxed text-[#141517] focus:border-[#059669] focus-visible:ring-2 focus-visible:ring-[#059669]/40 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Lens 03: 2D Constraint Systems */}
              {activeLens === 2 && (
                <div className="space-y-2.5">
                  <p className="text-xs leading-snug text-[#52555C]">
                    Named sketch dimensions auto-generate input pins; Tab assigns output codes.
                  </p>

                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 tabular-mono text-[10px] text-[#059669]">
                      <PenTool className="h-3 w-3" />
                      <span>ΔDoF = 0</span>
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
                      {outputMode ? "Tab: Outputs" : "Tab: Sketch"}
                    </button>
                  </div>

                  <svg
                    viewBox="0 0 320 128"
                    className="w-full rounded-[14px] border border-[#141517]/12 bg-[#F4F3EE]"
                    aria-label="Interactive 2D Constraint System sketch"
                  >
                    <g fontSize="9" fontFamily="var(--font-mono)">
                      <circle cx="14" cy="42" r="3.5" fill="#059669" />
                      <text x="22" y="45" fill="#141517">
                        Width ({sketchWidth})
                      </text>
                      <circle cx="14" cy="82" r="3.5" fill="#059669" />
                      <text x="22" y="85" fill="#141517">
                        r_hole ({sketchRadius})
                      </text>
                    </g>

                    <g transform="translate(115, 20)">
                      <rect
                        x="0"
                        y="0"
                        width={sketchWidth}
                        height="74"
                        rx={Math.min(20, sketchRadius * 0.45)}
                        fill={outputMode ? "rgba(5,150,105,0.12)" : "#EAE8E1"}
                        stroke={outputMode ? "#059669" : "#141517"}
                        strokeWidth={outputMode ? "2" : "1.5"}
                      />
                      <circle
                        cx={sketchWidth * 0.5}
                        cy="37"
                        r={sketchRadius * 0.55}
                        fill="#F4F3EE"
                        stroke={outputMode ? "#D97706" : "#059669"}
                        strokeWidth="1.6"
                      />
                      {!outputMode ? (
                        <text x={sketchWidth * 0.5} y="90" textAnchor="middle" fontSize="8.5" fontFamily="var(--font-mono)" fill="#059669">
                          ⊥ ∥ Tangent · W={sketchWidth}
                        </text>
                      ) : (
                        <>
                          <text x={sketchWidth + 8} y="24" fontSize="8.5" fontFamily="var(--font-mono)" fill="#059669">
                            rim_2
                          </text>
                          <text x={sketchWidth + 8} y="42" fontSize="8.5" fontFamily="var(--font-mono)" fill="#D97706">
                            Holes
                          </text>
                        </>
                      )}
                    </g>

                    <g fontSize="9" fontFamily="var(--font-mono)">
                      <circle cx="304" cy="38" r="3.5" fill="#141517" />
                      <text x="296" y="41" textAnchor="end" fill="#141517">
                        Edges
                      </text>
                      <circle cx="304" cy="62" r="3.5" fill="#D97706" />
                      <text x="296" y="65" textAnchor="end" fill="#D97706">
                        Holes
                      </text>
                      <circle cx="304" cy="86" r="3.5" fill="#059669" />
                      <text x="296" y="89" textAnchor="end" fill="#059669">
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

              {/* Lens 04: New Native Geometry Tools */}
              {activeLens === 3 && (
                <div className="space-y-2.5">
                  <p className="text-xs leading-snug text-[#52555C]">
                    Mesh graphs, 3D visibility rays, and physics materials ship natively.
                  </p>

                  <div className="grid grid-cols-3 gap-1 rounded-full border border-[#141517]/12 bg-white/75 p-0.5 font-mono text-[10px]">
                    {(
                      [
                        { id: "mesh", label: "Mesh.Graph" },
                        { id: "isovist", label: "Isovist 3D" },
                        { id: "physics", label: "Physics.Mat" },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setNativeTool(t.id)}
                        className={`rounded-full px-1.5 py-1 font-semibold transition-colors ${
                          nativeTool === t.id
                            ? "bg-[#047857] text-white"
                            : "text-[#52555C] hover:text-[#141517]"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <svg
                    viewBox="0 0 320 124"
                    className="w-full rounded-[14px] border border-[#141517]/12 bg-[#F4F3EE]"
                    aria-label="New native GH2 geometry tools visual diagram"
                  >
                    {nativeTool === "mesh" && (
                      <g>
                        {/* Triangulated Mesh */}
                        <polygon points="28,96 74,30 132,54" fill="rgba(234,232,225,0.9)" stroke="#141517" strokeWidth="1.1" />
                        <polygon points="28,96 132,54 96,104" fill="rgba(234,232,225,0.7)" stroke="#141517" strokeWidth="1.1" />
                        <polygon points="74,30 132,54 174,24" fill="rgba(234,232,225,0.8)" stroke="#141517" strokeWidth="1.1" />
                        <polygon points="132,54 174,24 192,88" fill="rgba(234,232,225,0.65)" stroke="#141517" strokeWidth="1.1" />
                        <polygon points="132,54 192,88 96,104" fill="rgba(234,232,225,0.75)" stroke="#141517" strokeWidth="1.1" />

                        {/* Emerald Dual Graph Path */}
                        <polyline points="72,62 96,80 144,68 134,42" fill="none" stroke="#059669" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                        {[
                          [72, 62],
                          [96, 80],
                          [144, 68],
                          [134, 42],
                        ].map(([cx, cy], idx) => (
                          <circle key={idx} cx={cx} cy={cy} r="4" fill="#059669" stroke="#F4F3EE" strokeWidth="1.2" />
                        ))}

                        <text x="212" y="42" fontSize="9.5" fontFamily="var(--font-mono)" fontWeight="700" fill="#047857">
                          Mesh.Graph
                        </text>
                        <text x="212" y="58" fontSize="8" fontFamily="var(--font-mono)" fill="#141517">
                          Adjacency + Shortest
                        </text>
                        <text x="212" y="72" fontSize="8" fontFamily="var(--font-mono)" fill="#52555C">
                          Zero 3rd-party plugin
                        </text>
                      </g>
                    )}

                    {nativeTool === "isovist" && (
                      <g>
                        {/* Louver Obstacles */}
                        <rect x="132" y="20" width="14" height="32" rx="3" fill="#141517" />
                        <rect x="174" y="64" width="14" height="40" rx="3" fill="#141517" />

                        {/* Visibility Rays */}
                        <line x1="48" y1="64" x2="132" y2="34" stroke="#059669" strokeWidth="1.6" />
                        <line x1="48" y1="64" x2="132" y2="48" stroke="#059669" strokeWidth="1.6" />
                        <line x1="48" y1="64" x2="210" y2="54" stroke="#059669" strokeWidth="1.6" />
                        <line x1="48" y1="64" x2="174" y2="76" stroke="#059669" strokeWidth="1.6" />
                        <line x1="48" y1="64" x2="146" y2="104" stroke="#059669" strokeWidth="1.6" />

                        {/* Shadow Occlusion */}
                        <line x1="146" y1="36" x2="206" y2="18" stroke="#D97706" strokeWidth="1.3" strokeDasharray="3 2" />
                        <line x1="188" y1="78" x2="222" y2="86" stroke="#D97706" strokeWidth="1.3" strokeDasharray="3 2" />

                        {/* Observer */}
                        <circle cx="48" cy="64" r="7" fill="#059669" fillOpacity="0.22" stroke="#059669" strokeWidth="1.8" />
                        <circle cx="48" cy="64" r="2.5" fill="#047857" />

                        <text x="220" y="42" fontSize="9.5" fontFamily="var(--font-mono)" fontWeight="700" fill="#047857">
                          Isovist 3D
                        </text>
                        <text x="220" y="58" fontSize="8" fontFamily="var(--font-mono)" fill="#141517">
                          3D Ray Occlusion
                        </text>
                        <text x="220" y="72" fontSize="8" fontFamily="var(--font-mono)" fill="#B45309">
                          Shadow Vectors
                        </text>
                      </g>
                    )}

                    {nativeTool === "physics" && (
                      <g>
                        <rect x="18" y="24" width="118" height="74" rx="10" fill="rgba(5,150,105,0.12)" stroke="#059669" strokeWidth="1.5" />
                        <text x="77" y="44" textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fontWeight="700" fill="#141517">
                          Brep Pear
                        </text>
                        <rect x="28" y="54" width="98" height="28" rx="6" fill="#FFFFFF" stroke="#059669" strokeWidth="1" />
                        <text x="77" y="67" textAnchor="middle" fontSize="8" fontFamily="var(--font-mono)" fontWeight="600" fill="#047857">
                          Physics.Material
                        </text>
                        <text x="77" y="78" textAnchor="middle" fontSize="8" fontFamily="var(--font-mono)" fill="#141517">
                          Timber.Cedar
                        </text>

                        <path d="M 140 61 L 166 61" stroke="#059669" strokeWidth="1.6" />
                        <rect x="170" y="20" width="136" height="82" rx="10" fill="#FFFFFF" stroke="rgba(20,21,23,0.16)" />
                        <text x="182" y="40" fontSize="8.5" fontFamily="var(--font-mono)" fill="#141517">
                          ρ = 380 kg/m³
                        </text>
                        <text x="182" y="60" fontSize="8.5" fontFamily="var(--font-mono)" fill="#047857">
                          E = 9.8 GPa
                        </text>
                        <text x="182" y="80" fontSize="8.5" fontFamily="var(--font-mono)" fill="#52555C">
                          μ = 0.42 (Friction)
                        </text>
                      </g>
                    )}
                  </svg>

                  <div className="inline-flex items-center gap-1.5 font-mono text-[10px] text-[#059669]">
                    <Sparkles className="h-3 w-3" />
                    <span>Native Spec · Zero External Plugin</span>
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
