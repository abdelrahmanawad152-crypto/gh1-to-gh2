"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  DEFAULT_PAVILION_PARAMS,
  DISPLAY_RULE_PRESETS,
} from "@/lib/display-rules";
import type { TopicAtlasItem } from "@/lib/gh2-topic-atlas";
import { RhinoDaylightViewport } from "@/components/viewport/RhinoDaylightViewport";
import {
  JourneyScrollProvider,
  useJourneyScroll,
} from "./JourneyScrollContext";
import { Chapter0Hero } from "./Chapter0Hero";
import { Chapter1PearsDiagram } from "./Chapter1PearsDiagram";
import { Chapter1MetaDiagram } from "./Chapter1MetaDiagram";
import { Chapter1ModifiersDiagram } from "./Chapter1ModifiersDiagram";
import { Chapter1WirelessLoopsDiagram } from "./Chapter1WirelessLoopsDiagram";
import { Chapter2OpticsSection } from "./Chapter2OpticsSection";
import { Chapter3InterfaceSection } from "./Chapter3InterfaceSection";
import { Chapter4BridgeSection } from "./Chapter4BridgeSection";
import { ChapterProgressPill } from "./ChapterProgressPill";
import { HopperCompanion } from "@/components/hopper/HopperCompanion";
import { GH2SandboxWorkbench } from "@/components/sandbox/GH2SandboxWorkbench";

export interface JourneyDocStats {
  topics: number;
  specs: number;
  terms: number;
  total: number;
  rosetta: number;
}

function PersistentJourneyViewport() {
  const { activeBeat, scrollMetricsRef, sharedViewportRef, ch2Scene, ch5Scene } =
    useJourneyScroll();

  const ch2Params = useMemo(
    () => ({
      ...DEFAULT_PAVILION_PARAMS,
      twistDeg: ch2Scene.twistDeg,
    }),
    [ch2Scene.twistDeg]
  );

  const sceneProps = useMemo(() => {
    if (activeBeat === "ch2-optics") {
      return {
        params: ch2Params,
        displayRules: ch2Scene.displayRules,
        shadingMode: "shaded" as const,
        edgeHighlight: ch2Scene.edgeHighlight,
      };
    }
    if (activeBeat === "ch4-bridge") {
      return {
        params: DEFAULT_PAVILION_PARAMS,
        displayRules: DISPLAY_RULE_PRESETS[2].rules,
        shadingMode: "shaded" as const,
        edgeHighlight: "all" as const,
      };
    }
    if (activeBeat === "ch5-sandbox") {
      return {
        params: ch5Scene.params,
        displayRules: ch5Scene.displayRules,
        shadingMode: ch5Scene.shadingMode,
        edgeHighlight: "all" as const,
      };
    }
    return {
      params: DEFAULT_PAVILION_PARAMS,
      displayRules: DISPLAY_RULE_PRESETS[0].rules,
      shadingMode: "shaded" as const,
      edgeHighlight: "all" as const,
    };
  }, [
    activeBeat,
    ch2Params,
    ch2Scene.displayRules,
    ch2Scene.edgeHighlight,
    ch5Scene.displayRules,
    ch5Scene.params,
    ch5Scene.shadingMode,
  ]);

  const isInteractive = activeBeat === "ch5-sandbox";
  const wheelZoomActive = isInteractive && ch5Scene.wheelZoomEnabled;
  const isPaused = activeBeat === "ch5-sandbox" && Boolean(ch5Scene.viewportPaused);

  return (
    <div
      className={`fixed inset-0 z-0 overflow-hidden ${
        isInteractive ? "pointer-events-auto" : "pointer-events-none"
      }`}
      data-lenis-prevent-wheel={wheelZoomActive ? "" : undefined}
    >
      <RhinoDaylightViewport
        ref={sharedViewportRef}
        params={sceneProps.params}
        displayRules={sceneProps.displayRules}
        shadingMode={sceneProps.shadingMode}
        edgeHighlight={sceneProps.edgeHighlight}
        interactive={isInteractive}
        enableZoom={wheelZoomActive}
        paused={isPaused}
        choreographed
        scrollMetricsRef={scrollMetricsRef}
      />
    </div>
  );
}

function Chapter5SandboxSection({ stats }: { stats: JourneyDocStats }) {
  const { registerBeat } = useJourneyScroll();

  return (
    <section
      id="sandbox-portal"
      ref={(el) => registerBeat("ch5-sandbox", el)}
      aria-labelledby="ch5-sandbox-heading"
      className="relative bg-transparent pointer-events-none"
    >
      <div className="sr-only">
        <h2 id="ch5-sandbox-heading">Chapter 05 Full-Viewport GH2 Sandbox</h2>
      </div>
      <GH2SandboxWorkbench />

      {/* Clean Architectural Footer Strip linking multi-page resources */}
      <footer className="drafting-plane relative z-10 pointer-events-auto border-t border-[#141517]/12 px-4 sm:px-6 py-10 pb-24 md:py-12 md:px-12">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="tabular-mono text-[10.5px] uppercase tracking-[0.14em] text-[#059669]">
              GH1 → GH2 · RHINO 9.4 REFERENCE ARCHIVE
            </div>
            <p className="tabular-mono text-xs text-[#52555C]">
              {stats.topics} Topics · {stats.specs.toLocaleString("en-US")} Specs · {stats.terms}{" "}
              Terms · {stats.rosetta} Rosetta Entries
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/sandbox"
              className="tactile-control inline-flex items-center gap-1.5 rounded-full border border-[#141517]/18 bg-white/55 px-4 py-2 text-xs font-semibold text-[#141517] hover:border-[#059669] hover:text-[#047857]"
            >
              <span>Dedicated /sandbox</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/rosetta"
              className="tactile-control inline-flex items-center gap-1.5 rounded-full border border-[#141517]/18 bg-white/55 px-4 py-2 text-xs font-semibold text-[#141517] hover:border-[#059669] hover:text-[#047857]"
            >
              <span>Rosetta Stone ({stats.rosetta})</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/docs"
              className="tactile-control inline-flex items-center gap-1.5 rounded-full bg-[#141517] px-4 py-2 text-xs font-semibold text-[#F4F3EE] hover:bg-[#059669]"
            >
              <span>Browse All {stats.total.toLocaleString("en-US")} Docs</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </footer>
    </section>
  );
}

export function JourneyClient({
  stats,
  topics,
}: {
  stats: JourneyDocStats;
  topics: TopicAtlasItem[];
}) {
  return (
    <JourneyScrollProvider>
      <PersistentJourneyViewport />
      <main id="main-content" className="relative z-10 overflow-x-clip">
        <Chapter0Hero totalDocs={stats.total} />
        <Chapter1PearsDiagram />
        <Chapter1MetaDiagram />
        <Chapter1ModifiersDiagram />
        <Chapter1WirelessLoopsDiagram />
        <Chapter2OpticsSection />
        <Chapter3InterfaceSection topics={topics} />
        <Chapter4BridgeSection />
        <Chapter5SandboxSection stats={stats} />
      </main>
      <ChapterProgressPill />
      <HopperCompanion />
    </JourneyScrollProvider>
  );
}
