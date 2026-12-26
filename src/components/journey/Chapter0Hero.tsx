"use client";

import React from "react";
import { ArrowDown, Sparkles } from "lucide-react";
import { useJourneyScroll, type BeatId } from "./JourneyScrollContext";
import { updatePointerSheen } from "@/lib/gh2-search-client";

const ROADMAP: {
  code: string;
  title: string;
  summary: string;
  target?: BeatId;
  status: "active" | "next";
}[] = [
  {
    code: "00",
    title: "Landing & Hopper",
    summary: "Meet your 2,031-doc companion & configure scroll mode",
    target: "ch0-hero",
    status: "active",
  },
  {
    code: "01",
    title: "Unlearning GH1",
    summary: "Pears/Twigs/Sites, # Meta Data, 13 Pin Modifiers, Shout & Loops",
    target: "ch1-pears",
    status: "active",
  },
  {
    code: "02",
    title: "3D Optics & Rules",
    summary: "Daylight Rhino pavilion, Optical Pear Scope & Display Rules",
    target: "ch2-optics",
    status: "active",
  },
  {
    code: "03",
    title: "New GH2 Interface",
    summary: "Zoomable UI, Split Inputs, ? Interactive Docs & C#/Py3 scripts",
    target: "ch3-interface",
    status: "active",
  },
  {
    code: "04",
    title: "Split-Screen Bridge",
    summary: "Live 50/50 transition from 11 GH1 nodes to 4 GH2 capsules",
    target: "ch4-bridge",
    status: "active",
  },
  {
    code: "05",
    title: "Full GH2 Sandbox",
    summary: "Pan/zoom canvas, modifier pips, Shout snipping & GH1 ghost overlay",
    target: "ch5-sandbox",
    status: "active",
  },
];

const QUICK_QUESTIONS = [
  "What is a Pear?",
  "Why does # matter?",
  "Clean Tree in GH2?",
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
      className="relative min-h-screen pt-24 pb-16 px-6 md:px-12 flex flex-col justify-between bg-transparent"
    >
      <div className="mx-auto w-full max-w-6xl space-y-8 pt-2 md:pt-6">
        {/* Drafting coordinate header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-1">
          <span className="liquid-glass-pill tabular-mono inline-flex items-center px-3.5 py-1 text-[11px] uppercase tracking-[0.16em] text-[#52555C]">
            CHAPTER 00 · RHINO 9.4 · GRASSHOPPER 2 PARADIGM SHIFT
          </span>
          <span className="liquid-glass-pill tabular-mono inline-flex items-center px-3.5 py-1 text-[11px] font-medium text-[#059669]">
            {totalDocs.toLocaleString("en-US")} OFFICIAL DOCS INDEXED
          </span>
        </div>

        {/* Plane 2 Liquid Glass Hero Copy Panel + Hero Welcome Perch */}
        <div className="grid gap-8 lg:grid-cols-[1.24fr_0.96fr] lg:items-end">
          <div
            onPointerMove={updatePointerSheen}
            className="liquid-glass-panel liquid-glass-sheen p-6 md:p-8 space-y-6"
          >
            <h1
              id="hero-heading"
              className="text-[clamp(2.5rem,5.4vw,4.9rem)] font-semibold leading-[0.98] tracking-[-0.035em] text-[#141517]"
            >
              Unlearn Grasshopper 1.{" "}
              <span className="text-[#059669]">Enter Grasshopper 2.</span>
            </h1>

            <p className="max-w-2xl text-base md:text-lg leading-relaxed text-[#52555C]">
              Built for experienced Rhino computational designers who already think in Data Trees,
              Graft/Flatten, Custom Preview, and C#/Python scripts. Skip beginner slider tutorials
              — rewire the muscle memory that fights you the first time you open{" "}
              <code className="tabular-mono rounded bg-white/55 px-1.5 py-0.5 text-sm text-[#141517]">
                GH2
              </code>{" "}
              in Rhino 9.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={() => scrollToTarget("ch1-pears")}
                className="inline-flex items-center gap-2 rounded-full bg-[#141517] px-5 py-2.5 text-xs font-semibold text-[#F4F3EE] transition-transform hover:-translate-y-0.5 hover:bg-[#059669]"
              >
                <span>Begin Chapter 01</span>
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <span className="tabular-mono text-xs text-[#52555C]">
                Scroll smoothly with Lenis inertia · Live Rhino 9 pavilion behind
              </span>
            </div>
          </div>

          {/* Plane 2 Crystal Liquid Glass Welcome Perch */}
          <div
            onPointerMove={updatePointerSheen}
            className="liquid-glass-perch liquid-glass-sheen liquid-glass-refract-ring"
          >
            <div className="liquid-glass-perch-inner bg-white/15 border border-[#141517]/8 p-4 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#059669]">
                    <Sparkles className="h-3 w-3" />
                    <span>Hero Welcome Perch</span>
                  </div>
                  <h2 className="text-base font-semibold tracking-tight text-[#141517]">
                    Meet Hopper
                  </h2>
                  <p className="text-xs leading-relaxed text-[#52555C]">
                    Your blown-emerald companion linked to every Rhino 9.4 topic, spec, and term.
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
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#141517]/8 pt-3">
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
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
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
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      hopperScrollMode === "tutor-hints"
                        ? "bg-[#141517] text-[#F4F3EE]"
                        : "text-[#52555C] hover:text-[#141517]"
                    }`}
                  >
                    Tutor Hints
                  </button>
                </div>
              </div>

              {/* Quick test questions */}
              <div className="space-y-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#52555C]">
                  Ask Hopper a quick test question
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => openAskHopper(q)}
                      className="rounded-full border border-[#059669]/25 bg-white/75 px-2.5 py-1 text-[11px] font-medium text-[#141517] hover:border-[#059669] hover:text-[#059669]"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <p className="tabular-mono text-[10px] text-[#52555C]">
                Hover or double-click Hopper to boop — scroll down to watch him leap off the perch.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 6-Chapter Liquid Glass Roadmap */}
      <div
        onPointerMove={updatePointerSheen}
        className="liquid-glass-panel liquid-glass-sheen mx-auto mt-10 w-full max-w-6xl p-4 md:p-5"
      >
        <div className="mb-2 flex items-center justify-between">
          <span className="tabular-mono text-[10px] uppercase tracking-[0.14em] text-[#52555C]">
            6-Chapter Journey Architecture
          </span>
          <span className="tabular-mono text-[10px] text-[#059669]">
            All 6 Chapters Live · 00 Landing → 05 Full Sandbox
          </span>
        </div>
        <div className="grid grid-cols-1 border-t border-[#141517]/12 divide-y divide-[#141517]/10 md:grid-cols-6 md:divide-y-0 md:divide-x">
          {ROADMAP.map((ch) => (
            <button
              key={ch.code}
              type="button"
              onClick={() => ch.target && scrollToTarget(ch.target)}
              className="group text-left px-3.5 py-3 transition-colors hover:bg-white/45"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`tabular-mono text-[11px] font-semibold ${
                    ch.status === "active" ? "text-[#059669]" : "text-[#8A8D96]"
                  }`}
                >
                  {ch.code}
                </span>
                <span className="tabular-mono text-[9px] uppercase tracking-wider text-[#8A8D96]">
                  {ch.status === "active" ? "Live" : "Next"}
                </span>
              </div>
              <div className="mt-1 text-xs font-semibold tracking-tight text-[#141517] group-hover:text-[#059669]">
                {ch.title}
              </div>
              <p className="mt-1 text-[11px] leading-snug text-[#52555C]">{ch.summary}</p>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
