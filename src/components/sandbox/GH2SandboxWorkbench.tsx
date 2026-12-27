"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Eye, EyeOff, RotateCcw } from "lucide-react";
import {
  DEFAULT_PAVILION_PARAMS,
  DISPLAY_RULE_PRESETS,
  type PavilionParams,
} from "@/lib/display-rules";
import { updatePointerSheen } from "@/lib/gh2-search-client";
import { useMediaQuery } from "@/lib/use-media-query";
import {
  RhinoDaylightViewport,
  type RhinoViewportHandle,
  type ShadingMode,
} from "@/components/viewport/RhinoDaylightViewport";
import { OpticalPearScope } from "@/components/viewport/OpticalPearScope";
import { useOptionalJourneyScroll } from "@/components/journey/JourneyScrollContext";
import { GH2CanvasWorkspace } from "./GH2CanvasWorkspace";

type MobileSandboxTab = "3d" | "canvas" | "inspector";

export function GH2SandboxWorkbench({ standalone = false }: { standalone?: boolean }) {
  const journey = useOptionalJourneyScroll();
  const useSharedViewport = !standalone && Boolean(journey);
  const isCompactLayout = useMediaQuery("(max-width: 1023px)");

  const localViewportRef = useRef<RhinoViewportHandle | null>(null);
  const activeViewportRef = useSharedViewport
    ? journey!.sharedViewportRef
    : localViewportRef;

  const [params, setParams] = useState<PavilionParams>(DEFAULT_PAVILION_PARAMS);
  const [ruleText, setRuleText] = useState(DISPLAY_RULE_PRESETS[0].rules);
  const [shadingMode, setShadingMode] = useState<ShadingMode>("shaded");
  const [scopeActive, setScopeActive] = useState(true);
  const [wheelZoomRequested, setWheelZoomRequested] = useState(standalone);
  const [mobileTab, setMobileTab] = useState<MobileSandboxTab>("3d");

  const effectiveWheelZoom = isCompactLayout
    ? mobileTab === "3d"
    : useSharedViewport
    ? wheelZoomRequested && journey?.activeBeat === "ch5-sandbox"
    : wheelZoomRequested;

  const effectiveViewportPaused = isCompactLayout && mobileTab !== "3d";

  const handleSceneChange = useCallback(
    (scene: { params: PavilionParams; displayRules: string }) => {
      setParams(scene.params);
      setRuleText(scene.displayRules);
    },
    []
  );

  useEffect(() => {
    if (!useSharedViewport || !journey) return;
    journey.updateCh5Scene({
      params,
      displayRules: ruleText,
      shadingMode,
      wheelZoomEnabled: effectiveWheelZoom,
      viewportPaused: effectiveViewportPaused,
    });
  }, [
    effectiveViewportPaused,
    effectiveWheelZoom,
    journey,
    params,
    ruleText,
    shadingMode,
    useSharedViewport,
  ]);

  return (
    <div
      className={`flex flex-col lg:grid lg:grid-cols-2 ${
        useSharedViewport ? "bg-transparent pointer-events-none" : "bg-[#F4F3EE]"
      } ${
        standalone
          ? "min-h-[100dvh] lg:h-screen pt-14 md:pt-16"
          : "min-h-[calc(100dvh-56px)] lg:min-h-[840px] lg:h-screen"
      }`}
    >
      {/* Mobile & Tablet Sticky Segmented Tab Bar (< 1024px) */}
      <div className="sticky top-14 md:top-16 z-30 border-b border-[#141517]/12 bg-[#F4F3EE]/96 px-3 py-2 pointer-events-auto lg:hidden">
        <div
          role="tablist"
          aria-label="Sandbox workspace views"
          className="grid grid-cols-3 gap-1 rounded-2xl border border-[#141517]/12 bg-[#EAE8E1]/80 p-1"
        >
          {(
            [
              { id: "3d", label: "3D View" },
              { id: "canvas", label: "GH2 Canvas" },
              { id: "inspector", label: "Inspector" },
            ] as const
          ).map((tab) => {
            const active = mobileTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMobileTab(tab.id)}
                className={`min-h-[40px] rounded-xl px-2 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#141517] text-[#F4F3EE] shadow-xs"
                    : "text-[#52555C] hover:text-[#141517]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* LEFT 50% PANE (100% on < 1024px): Rhino 9 Daylight Viewport + Optical Pear Scope */}
      <div
        className={`${
          mobileTab === "3d" ? "block" : "hidden lg:block"
        } relative w-full h-[calc(100dvh-116px)] min-h-[440px] lg:h-full border-b lg:border-b-0 lg:border-r border-[#141517]/15 overflow-hidden ${
          useSharedViewport ? "bg-transparent pointer-events-none" : ""
        }`}
      >
        {!useSharedViewport && (
          <RhinoDaylightViewport
            ref={localViewportRef}
            params={params}
            displayRules={ruleText}
            shadingMode={shadingMode}
            enableZoom={effectiveWheelZoom}
            paused={effectiveViewportPaused}
            interactive
          />
        )}

        <OpticalPearScope
          viewportRef={activeViewportRef}
          active={scopeActive && (!isCompactLayout || mobileTab === "3d")}
          initialPos={{ xPct: 0.44, yPct: 0.44 }}
          refreshKey={`${ruleText}-${JSON.stringify(params)}-${shadingMode}`}
        />

        {/* Top Viewport Liquid Glass Controls */}
        <div
          className={`pointer-events-auto absolute inset-x-3 sm:inset-x-4 z-30 flex flex-wrap items-center justify-between gap-2 top-3 ${
            standalone ? "lg:top-4" : "lg:top-20"
          }`}
        >
          <div
            onPointerMove={updatePointerSheen}
            className="liquid-glass-pill liquid-glass-sheen flex items-center gap-1 p-1"
          >
            {(["shaded", "technical", "thermal"] as ShadingMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setShadingMode(mode)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors ${
                  shadingMode === mode
                    ? "bg-[#141517] text-[#F4F3EE]"
                    : "text-[#52555C] hover:text-[#141517]"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {!standalone && (
              <button
                type="button"
                onClick={() => setWheelZoomRequested((v) => !v)}
                onPointerMove={updatePointerSheen}
                className={`liquid-glass-pill liquid-glass-sheen hidden lg:inline-flex h-8 items-center px-2.5 font-mono text-[10px] font-medium ${
                  effectiveWheelZoom ? "text-[#059669]" : "text-[#52555C]"
                }`}
              >
                Wheel Zoom: {effectiveWheelZoom ? "ON" : "OFF"}
              </button>
            )}
            <button
              type="button"
              onClick={() => setScopeActive((v) => !v)}
              onPointerMove={updatePointerSheen}
              className={`liquid-glass-pill liquid-glass-sheen flex h-8 items-center gap-1.5 px-3 text-[11px] font-semibold ${
                scopeActive ? "text-[#059669]" : "text-[#52555C]"
              }`}
            >
              {scopeActive ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              <span>Pear Scope</span>
            </button>
            <button
              type="button"
              onClick={() => activeViewportRef.current?.resetCamera()}
              onPointerMove={updatePointerSheen}
              aria-label="Reset 3D viewport camera"
              className="liquid-glass-pill liquid-glass-sheen flex h-8 items-center gap-1 px-2.5 text-[11px] text-[#52555C] hover:text-[#141517]"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Subtle Rhino Viewport Caption (hidden when compact Pear Scope uses bottom bar) */}
        <div
          className={`pointer-events-none absolute left-4 z-20 hidden lg:block rounded-full border border-[#141517]/10 bg-white/85 px-3 py-1 font-mono text-[10px] text-[#52555C] backdrop-blur-sm ${
            standalone ? "bottom-4" : "bottom-16"
          }`}
        >
          Rhino 9 Daylight · {params.floors} Flr × {params.louversPerFloor} Louvers
          {params.cullOddLouvers ? " (Odd Culled)" : ""}
          {params.reverseTwist ? " · Reversed" : ""} · Drag to Orbit
        </div>
      </div>

      {/* RIGHT 50% PANE (100% on < 1024px): Interactive GH2 Workspace or Inspector */}
      <div
        className={`${
          mobileTab === "3d" ? "hidden lg:block" : "block"
        } relative w-full h-[calc(100dvh-116px)] min-h-[500px] lg:h-full overflow-hidden border-l-0 bg-[#F4F3EE] pointer-events-auto`}
      >
        <GH2CanvasWorkspace
          standalone={standalone}
          onSceneChange={handleSceneChange}
          scopeActive={scopeActive}
          onToggleScope={() => setScopeActive((v) => !v)}
          mobileMode={
            isCompactLayout
              ? mobileTab === "inspector"
                ? "inspector"
                : "canvas"
              : "desktop"
          }
          onSwitchToInspector={() => setMobileTab("inspector")}
          onSwitchToCanvas={() => setMobileTab("canvas")}
        />
      </div>
    </div>
  );
}
