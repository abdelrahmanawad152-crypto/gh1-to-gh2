"use client";

import React from "react";
import { ArrowDown, GitBranch, Layers, Package, Sparkles } from "lucide-react";
import { useJourneyScroll, type BeatId } from "./JourneyScrollContext";
import { updatePointerSheen } from "@/lib/gh2-search-client";
import { AskHopperChip, ConceptEquationPill } from "./ConceptVisualPrimitives";

const ROADMAP: {
  code: string;
  title: string;
  target: BeatId;
}[] = [
  { code: "00", title: "Landing", target: "ch0-hero" },
  { code: "01", title: "Pears & Pins", target: "ch1-pears" },
  { code: "02", title: "3D Optics", target: "ch2-optics" },
  { code: "03", title: "New UI", target: "ch3-interface" },
  { code: "04", title: "50/50 Bridge", target: "ch4-bridge" },
  { code: "05", title: "Sandbox", target: "ch5-sandbox" },
];

const QUICK_QUESTIONS = [
  "What is a Pear?",
  "Why # keys?",
  "Clean Tree?",
];

export function Chapter0Hero({ totalDocs }: { totalDocs: number }) {
  const {
    registerBeat,
    welcomePerchRef,
    hopperScrollMode,
    setHopperScrollMode,
    openAskHopper,
    scrollToTarget,
    hasDepartedHero,
  } = useJourneyScroll();

  return (
    <section
      ref={(el) => registerBeat("ch0-hero", el)}
      aria-labelledby="hero-heading"
      className="relative min-h-screen pt-20 pb-12 px-6 md:px-12 flex flex-col justify-between bg-transparent"
    >
      <div className="mx-auto w-full max-w-5xl space-y-5 pt-2 md:pt-4">
        {/* Compact coordinate status pills */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="liquid-glass-pill tabular-mono inline-flex items-center px-3 py-1 text-[10.5px] uppercase tracking-[0.14em] text-[#52555C]">
            CH 00 · RHINO 9.4 · GH2 SHIFT
          </span>
          <span className="liquid-glass-pill tabular-mono inline-flex items-center px-3 py-1 text-[10.5px] font-medium text-[#059669]">
            {totalDocs.toLocaleString("en-US")} DOCS INDEXED
          </span>
        </div>

        {/* Plane 2 Sleek Liquid Glass Hero + Welcome Perch */}
        <div className="grid gap-5 lg:grid-cols-[1.28fr_0.92fr] lg:items-end">
          <div
            onPointerMove={updatePointerSheen}
            className="liquid-glass-panel liquid-glass-sheen p-5 md:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#059669]">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rhino 9.4 Shift</span>
              </div>
              <AskHopperChip
                question="Give me a concise overview of the biggest paradigm shifts from Grasshopper 1 to Grasshopper 2."
                onAsk={openAskHopper}
              />
            </div>

            <h1
              id="hero-heading"
              className="text-[clamp(2.2rem,4.6vw,3.9rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-[#141517]"
            >
              Unlearn GH1.{" "}
              <span className="text-[#059669]">Enter GH2.</span>
            </h1>

            <p className="text-sm md:text-base leading-snug text-[#52555C]">
              Rewire Data Trees, previews, and scripts for Grasshopper 2.
            </p>

            {/* Architectural Shift SVG: 3 Amber GH1 Wires -> 1 Emerald GH2 Capsule */}
            <svg
              viewBox="0 0 460 76"
              className="w-full rounded-2xl border border-[#141517]/10 bg-white/35"
              aria-label="Architectural schematic showing three GH1 trees collapsing into one GH2 atomic Pear capsule"
            >
              {/* Left: 3 GH1 amber utility blocks & wires */}
              <g>
                <rect x="14" y="10" width="68" height="14" rx="4" fill="rgba(217,119,6,0.14)" stroke="#D97706" strokeWidth="1.2" />
                <text x="48" y="20" textAnchor="middle" fontSize="8" fontFamily="var(--font-mono)" fill="#B45309">
                  Clean Tree
                </text>
                <rect x="14" y="31" width="68" height="14" rx="4" fill="rgba(217,119,6,0.14)" stroke="#D97706" strokeWidth="1.2" />
                <text x="48" y="41" textAnchor="middle" fontSize="8" fontFamily="var(--font-mono)" fill="#B45309">
                  UserDict
                </text>
                <rect x="14" y="52" width="68" height="14" rx="4" fill="rgba(217,119,6,0.14)" stroke="#D97706" strokeWidth="1.2" />
                <text x="48" y="62" textAnchor="middle" fontSize="8" fontFamily="var(--font-mono)" fill="#B45309">
                  Preview
                </text>

                <path d="M 84 17 C 135 17, 150 38, 204 38" fill="none" stroke="#D97706" strokeWidth="1.4" strokeDasharray="4 3" />
                <path d="M 84 38 L 204 38" fill="none" stroke="#D97706" strokeWidth="1.4" strokeDasharray="4 3" />
                <path d="M 84 59 C 135 59, 150 38, 204 38" fill="none" stroke="#D97706" strokeWidth="1.4" strokeDasharray="4 3" />
              </g>

              {/* Center conversion arrow */}
              <path d="M 200 32 L 210 38 L 200 44" fill="none" stroke="#141517" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />

              {/* Right: Sleek GH2 Capsule + Pips + Pear badge */}
              <g transform="translate(220, 12)">
                <rect x="0" y="0" width="226" height="52" rx="13" fill="rgba(244,243,238,0.88)" stroke="#141517" strokeWidth="1.5" />
                <rect x="5" y="5" width="216" height="18" rx="8" fill="#141517" />
                <text x="113" y="17" textAnchor="middle" fontSize="8.5" fontFamily="var(--font-mono)" fill="#F4F3EE">
                  GH2 · Atomic Capsule
                </text>
                <circle cx="18" cy="37" r="4" fill="#059669" />
                <circle cx="30" cy="37" r="3.5" fill="#10B981" />
                <text x="42" y="40" fontSize="9" fontFamily="var(--font-mono)" fontWeight="600" fill="#141517">
                  Pear&lt;Geo, Meta#&gt;
                </text>
                <rect x="158" y="29" width="58" height="16" rx="8" fill="rgba(5,150,105,0.14)" stroke="#059669" strokeWidth="1" />
                <text x="187" y="40" textAnchor="middle" fontSize="8" fontFamily="var(--font-mono)" fontWeight="600" fill="#047857">
                  Async 8x
                </text>
              </g>
            </svg>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <ConceptEquationPill
                gh1="Parallel Trees"
                gh2="Atomic Pears"
                gh1Icon={<GitBranch className="h-3 w-3" />}
                gh2Icon={<Package className="h-3 w-3" />}
              />
              <button
                type="button"
                onClick={() => scrollToTarget("ch1-pears")}
                className="inline-flex items-center gap-2 rounded-full bg-[#141517] px-4 py-2 text-xs font-semibold text-[#F4F3EE] transition-transform hover:-translate-y-0.5 hover:bg-[#059669]"
              >
                <span>Begin Chapter 01</span>
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Sleek Crystal Liquid Glass Welcome Perch */}
          <div
            onPointerMove={updatePointerSheen}
            className="liquid-glass-perch liquid-glass-sheen liquid-glass-refract-ring"
          >
            <div className="liquid-glass-perch-inner bg-white/15 border border-[#141517]/8 p-4 space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#059669]">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>AI Companion</span>
                  </div>
                  <h2 className="text-base font-semibold tracking-tight text-[#141517]">
                    Meet Hopper
                  </h2>
                  <p className="text-xs leading-snug text-[#52555C]">
                    2,031 official Rhino 9.4 docs indexed.
                  </p>
                </div>

                {/* Physical anchor where Hopper rests before scroll departure */}
                <div
                  ref={welcomePerchRef}
                  aria-label="Hopper welcome perch pedestal"
                  className="relative flex h-14 w-16 shrink-0 flex-col items-center justify-end rounded-2xl border border-white/80 bg-white/55 shadow-inner"
                >
                  <div className="mb-1.5 h-1.5 w-10 rounded-full bg-[#059669]/20" />
                  {hasDepartedHero && (
                    <span className="tabular-mono absolute inset-0 flex items-center justify-center text-[9px] text-[#52555C]">
                      on canvas
                    </span>
                  )}
                </div>
              </div>

              {/* Scroll Behavior Mode Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#141517]/8 pt-2.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#52555C]">
                  Scroll Mode
                </span>
                <div
                  role="group"
                  aria-label="Hopper scroll communication mode"
                  className="flex items-center rounded-full border border-[#141517]/10 bg-white/70 p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => setHopperScrollMode("iconography")}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                      hopperScrollMode === "iconography"
                        ? "bg-[#047857] text-white"
                        : "text-[#52555C] hover:text-[#141517]"
                    }`}
                  >
                    Iconography
                  </button>
                  <button
                    type="button"
                    onClick={() => setHopperScrollMode("tutor-hints")}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                      hopperScrollMode === "tutor-hints"
                        ? "bg-[#141517] text-[#F4F3EE]"
                        : "text-[#52555C] hover:text-[#141517]"
                    }`}
                  >
                    Tutor Hints
                  </button>
                </div>
              </div>

              {/* Quick Ask Hopper Chips */}
              <div className="flex flex-wrap gap-1.5 border-t border-[#141517]/8 pt-2.5">
                {QUICK_QUESTIONS.map((q) => (
                  <AskHopperChip
                    key={q}
                    question={q}
                    label={q}
                    onAsk={openAskHopper}
                    compact
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Compact 6-Chapter Liquid Glass Roadmap */}
      <div
        onPointerMove={updatePointerSheen}
        className="liquid-glass-panel liquid-glass-sheen mx-auto mt-6 w-full max-w-5xl p-3 md:p-4"
      >
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-6">
          {ROADMAP.map((ch) => (
            <button
              key={ch.code}
              type="button"
              onClick={() => scrollToTarget(ch.target)}
              className="group flex items-center justify-between rounded-xl border border-[#141517]/8 bg-white/40 px-3 py-2 text-left transition-colors hover:border-[#059669]/40 hover:bg-white/70"
            >
              <div>
                <div className="tabular-mono text-[10px] font-semibold text-[#059669]">
                  {ch.code}
                </div>
                <div className="text-xs font-semibold tracking-tight text-[#141517] group-hover:text-[#059669]">
                  {ch.title}
                </div>
              </div>
              <span className="h-1.5 w-1.5 rounded-full bg-[#059669]/70" />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
