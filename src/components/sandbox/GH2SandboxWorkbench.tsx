"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Eye, EyeOff, RotateCcw } from "lucide-react";
import {
  DEFAULT_PAVILION_PARAMS,
  DISPLAY_RULE_PRESETS,
  type PavilionParams,
} from "@/lib/display-rules";
import { updatePointerSheen } from "@/lib/gh2-search-client";
import {
  RhinoDaylightViewport,
  type RhinoViewportHandle,
  type ShadingMode,
} from "@/components/viewport/RhinoDaylightViewport";
import { OpticalPearScope } from "@/components/viewport/OpticalPearScope";
import { useOptionalJourneyScroll } from "@/components/journey/JourneyScrollContext";
import { GH2CanvasWorkspace } from "./GH2CanvasWorkspace";

export function GH2SandboxWorkbench({ standalone = false }: { standalone?: boolean }) {
  const journey = useOptionalJourneyScroll();
  const useSharedViewport = !standalone && Boolean(journey);

  const localViewportRef = useRef<RhinoViewportHandle | null>(null);
  const activeViewportRef = useSharedViewport
    ? journey!.sharedViewportRef
    : localViewportRef;

  const [params, setParams] = useState<PavilionParams>(DEFAULT_PAVILION_PARAMS);
  const [ruleText, setRuleText] = useState(DISPLAY_RULE_PRESETS[0].rules);
  const [shadingMode, setShadingMode] = useState<ShadingMode>("shaded");
  const [scopeActive, setScopeActive] = useState(true);
  const [wheelZoomRequested, setWheelZoomRequested] = useState(standalone);
  const wheelZoomEnabled = useSharedViewport
    ? wheelZoomRequested && journey?.activeBeat === "ch5-sandbox"
    : wheelZoomRequested;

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
      wheelZoomEnabled,
    });
  }, [journey, params, ruleText, shadingMode, useSharedViewport, wheelZoomEnabled]);

  return (
    <div
      className={`grid grid-cols-1 lg:grid-cols-2 ${
        useSharedViewport ? "bg-transparent pointer-events-none" : "bg-[#F4F3EE]"
      } ${standalone ? "min-h-screen lg:h-screen pt-16" : "min-h-[840px] lg:h-screen"}`}
    >
      {/* LEFT 50% PANE: Rhino 9 Daylight Viewport + Optical Pear Scope */}
      <div
        className={`relative h-[52vh] min-h-[400px] lg:h-full border-b lg:border-b-0 lg:border-r border-[#141517]/15 overflow-hidden ${
          useSharedViewport ? "bg-transparent pointer-events-none" : ""
        }`}
      >
        {!useSharedViewport && (
          <RhinoDaylightViewport
            ref={localViewportRef}
            params={params}
            displayRules={ruleText}
            shadingMode={shadingMode}
            enableZoom={wheelZoomEnabled}
            interactive
          />
        )}

        <OpticalPearScope
          viewportRef={activeViewportRef}
          active={scopeActive}
          initialPos={{ xPct: 0.44, yPct: 0.5 }}
          refreshKey={`${ruleText}-${JSON.stringify(params)}-${shadingMode}`}
        />

        {/* Top Viewport Liquid Glass Controls */}
        <div
          className={`pointer-events-auto absolute inset-x-4 z-30 flex flex-wrap items-center justify-between gap-2 ${
            standalone ? "top-4" : "top-20"
          }`}
        >
          <div
            onPointerMove={updatePointerSheen}
            className="liquid-glass-pill liquid-glass-sheen liquid-glass-refract-ring flex items-center gap-1 p-1"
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
                className={`liquid-glass-pill liquid-glass-sheen h-8 px-2.5 font-mono text-[10px] font-medium ${
                  wheelZoomEnabled ? "text-[#059669]" : "text-[#52555C]"
                }`}
              >
                Wheel Zoom: {wheelZoomEnabled ? "ON" : "OFF"}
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

        {/* Subtle Rhino Viewport Caption */}
        <div
          className={`pointer-events-none absolute left-4 z-20 rounded-full border border-[#141517]/10 bg-white/85 px-3 py-1 font-mono text-[10px] text-[#52555C] backdrop-blur-sm ${
            standalone ? "bottom-4" : "bottom-16"
          }`}
        >
          Rhino 9 Daylight · {params.floors} Flr × {params.louversPerFloor} Louvers
          {params.cullOddLouvers ? " (Odd Culled)" : ""}
          {params.reverseTwist ? " · Reversed" : ""} · Drag to Orbit
        </div>
      </div>

      {/* RIGHT 50% PANE: Authentic Interactive GH2 Workspace */}
      <div className="relative h-[680px] lg:h-full overflow-hidden border-l-0">
        <GH2CanvasWorkspace
          standalone={standalone}
          onSceneChange={handleSceneChange}
        />
      </div>
    </div>
  );
}
