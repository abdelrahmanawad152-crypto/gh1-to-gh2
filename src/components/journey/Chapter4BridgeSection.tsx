"use client";

import React, { useEffect, useRef } from "react";
import { ArrowDown } from "lucide-react";
import { updatePointerSheen } from "@/lib/gh2-search-client";
import { plateauEase, useJourneyScroll } from "./JourneyScrollContext";

const GH2_NODES = [
  {
    code: "01",
    name: "Tower Generator",
    role: "Creates parametric limestone slabs + timber louvers",
  },
  {
    code: "02",
    name: "Meta Assign + Pips",
    role: "Attaches Floor, Solar & Axis.Normal# onto atomic Pears + inline Null/Empty/Graft",
  },
  {
    code: "03",
    name: "Shout → Listen",
    role: "Wireless broadcast of Solar.Field across canvas without relay wires",
  },
  {
    code: "04",
    name: "Display Rules",
    role: "Live Tint / Hide / Show / Stroke syntax directly driving Rhino 9 viewport",
  },
];

const GH1_EQUIVALENTS = [
  "Series",
  "Rotate",
  "Scale",
  "Clean Tree",
  "Remove Empty",
  "Reverse",
  "Graft",
  "C# UserDict",
  "Hidden Relay",
  "Gradient",
  "Custom Preview",
];

export function Chapter4BridgeSection() {
  const { registerBeat, subscribeScroll, scrollToTarget } = useJourneyScroll();

  const rightPaneRef = useRef<HTMLDivElement | null>(null);
  const narratorRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const updatePane = (raw: number) => {
      const p = plateauEase(raw, 0.06, 0.56);
      const isDesktop =
        typeof window !== "undefined" ? window.innerWidth >= 1024 : true;

      if (rightPaneRef.current) {
        if (isDesktop) {
          const offsetPct = (1 - p) * 100;
          rightPaneRef.current.style.transform = `translate3d(${offsetPct.toFixed(2)}%, 0, 0)`;
          rightPaneRef.current.style.opacity = Math.min(1, p * 1.45).toFixed(3);
        } else {
          rightPaneRef.current.style.transform = "none";
          rightPaneRef.current.style.opacity = "1";
        }
      }

      if (narratorRef.current) {
        narratorRef.current.textContent =
          p < 0.35
            ? "01 · Gliding the 3D Rhino 9 Daylight Pavilion into the left 50% viewport..."
            : p < 0.72
            ? "02 · Unfolding the 4-capsule GH2 definition on the right drafting canvas..."
            : "03 · 11 legacy GH1 utility nodes collapsed into 4 native GH2 capsules.";
      }
    };

    const unsubscribe = subscribeScroll((snap) => {
      updatePane(snap.beatProgress["ch4-bridge"] ?? 0);
    });

    const onResize = () => {
      const pane = rightPaneRef.current;
      if (!pane) return;
      const isDesktop = window.innerWidth >= 1024;
      if (!isDesktop) {
        pane.style.transform = "none";
        pane.style.opacity = "1";
      } else {
        const curOpacity = Number.parseFloat(pane.style.opacity || "0");
        if (Number.isFinite(curOpacity) && curOpacity === 0) {
          pane.style.transform = "translate3d(100%, 0, 0)";
        }
      }
    };
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      unsubscribe();
      window.removeEventListener("resize", onResize);
    };
  }, [subscribeScroll]);

  return (
    <section
      ref={(el) => registerBeat("ch4-bridge", el)}
      aria-labelledby="ch4-bridge-heading"
      className="relative h-auto lg:h-[190vh]"
    >
      <div className="relative lg:sticky lg:top-0 lg:h-screen w-full lg:overflow-hidden bg-transparent">
        {/* Transparent 3D Peek Window on Mobile & Tablet (< 1024px) */}
        <div className="h-[34vh] min-h-[220px] lg:hidden" aria-hidden="true" />

        {/* Right Pane: Tactile GH2 Canvas glides smoothly into right 50% on desktop; static below 1024px */}
        <div
          ref={rightPaneRef}
          data-lenis-prevent
          style={{
            willChange: "transform, opacity",
          }}
          className="drafting-plane-dense pointer-events-auto relative border-t border-[#141517]/15 px-4 sm:px-6 py-8 flex flex-col justify-center max-lg:!transform-none max-lg:!opacity-100 lg:absolute lg:inset-y-0 lg:left-auto lg:right-0 lg:h-full lg:w-1/2 lg:border-t-0 lg:border-l lg:overflow-y-auto lg:px-10 lg:py-24"
        >
          <div className="mx-auto w-full max-w-xl space-y-6">
            <div className="space-y-2 border-b border-[#141517]/12 pb-4">
              <span className="tabular-mono text-[10.5px] uppercase tracking-[0.14em] text-[#059669]">
                CHAPTER 04 · THE SPLIT-SCREEN BRIDGE
              </span>
              <h2
                id="ch4-bridge-heading"
                className="text-[clamp(1.45rem,4vw,2.25rem)] font-semibold tracking-[-0.03em] text-[#141517]"
              >
                11 GH1 Nodes → 4 GH2 Capsules
              </h2>
            </div>

            <div className="space-y-2.5">
              {GH2_NODES.map((node) => (
                <div
                  key={node.code}
                  className="flex items-start gap-3 border-l-2 border-[#059669] bg-[#F4F3EE]/90 px-3.5 py-2.5"
                >
                  <span className="tabular-mono text-xs font-semibold text-[#059669] pt-0.5">
                    {node.code}
                  </span>
                  <div>
                    <div className="font-mono text-xs font-semibold text-[#141517]">
                      {node.name}
                    </div>
                    <div className="text-xs text-[#52555C]">{node.role}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-2">
              <div className="tabular-mono text-[10px] uppercase tracking-[0.12em] text-[#D97706]">
                Replaced Legacy GH1 Equivalents (11 Nodes)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {GH1_EQUIVALENTS.map((name) => (
                  <span
                    key={name}
                    className="rounded-full border border-dashed border-[#D97706]/55 bg-[#D97706]/8 px-2.5 py-0.5 font-mono text-[10px] text-[#B45309]"
                  >
                    {name}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-2 lg:hidden">
              <button
                type="button"
                onClick={() => scrollToTarget("ch5-sandbox")}
                className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-full bg-[#047857] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#065f46] transition-colors"
              >
                <span>Chapter 05 Sandbox</span>
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Minimal Floating Plane 2 Liquid Glass Narrator (Desktop >= 1024px) */}
        <div className="pointer-events-auto absolute bottom-16 left-1/2 z-30 hidden -translate-x-1/2 w-[min(620px,calc(100vw-2rem))] lg:block">
          <div
            onPointerMove={updatePointerSheen}
            className="liquid-glass-pill liquid-glass-sheen flex flex-wrap items-center justify-between gap-3 px-4 py-2"
          >
            <span ref={narratorRef} className="text-xs font-medium text-[#141517]">
              01 · Gliding the 3D Rhino 9 Daylight Pavilion into the left 50% viewport...
            </span>
            <button
              type="button"
              onClick={() => scrollToTarget("ch5-sandbox")}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#047857] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#065f46] transition-colors"
            >
              <span>Chapter 05 Sandbox</span>
              <ArrowDown className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
