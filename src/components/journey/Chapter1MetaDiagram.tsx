"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { plateauEase, useJourneyScroll } from "./JourneyScrollContext";
import { updatePointerSheen } from "@/lib/gh2-search-client";

export function Chapter1MetaDiagram() {
  const { registerBeat, subscribeScroll, getScrollMetrics } = useJourneyScroll();

  const [manualAngle, setManualAngle] = useState<number | null>(null);
  const [overrideMode, setOverrideMode] = useState<"strong" | "weak">("strong");

  const manualAngleRef = useRef<number | null>(null);
  const louverGroupRef = useRef<SVGGElement | null>(null);
  const coordReadoutRef = useRef<SVGTextElement | null>(null);
  const rotateLabelRef = useRef<HTMLSpanElement | null>(null);
  const sliderRef = useRef<HTMLInputElement | null>(null);

  const applyAngleToDom = useCallback((deg: number) => {
    const rad = (deg * Math.PI) / 180;
    const nx = Math.sin(rad);
    const ny = -Math.cos(rad);

    if (louverGroupRef.current) {
      louverGroupRef.current.setAttribute("transform", `rotate(${deg} 250 175)`);
    }
    if (coordReadoutRef.current) {
      coordReadoutRef.current.textContent = `Transform(Rotate ${deg}°) → Axis.Normal# = (${nx.toFixed(2)}, ${(-ny).toFixed(2)}, 0.00)`;
    }
    if (rotateLabelRef.current) {
      rotateLabelRef.current.textContent = `Rotate ${deg}°`;
    }
    if (sliderRef.current && manualAngleRef.current === null) {
      sliderRef.current.value = String(deg);
    }
  }, []);

  useEffect(() => {
    manualAngleRef.current = manualAngle;
    if (manualAngle !== null) {
      applyAngleToDom(manualAngle);
    } else {
      const snap = getScrollMetrics();
      const scrollP = plateauEase(snap.beatProgress["ch1-meta"] ?? 0, 0.08, 0.56);
      applyAngleToDom(Math.round(scrollP * 52));
    }
  }, [applyAngleToDom, getScrollMetrics, manualAngle]);

  useEffect(() => {
    return subscribeScroll((snap) => {
      if (manualAngleRef.current !== null) return;
      const scrollP = plateauEase(snap.beatProgress["ch1-meta"] ?? 0, 0.08, 0.56);
      applyAngleToDom(Math.round(scrollP * 52));
    });
  }, [applyAngleToDom, subscribeScroll]);

  const existingMat = "Alum_1100";
  const incomingMat = "Timber_Oak";
  const resolvedMat = overrideMode === "strong" ? incomingMat : existingMat;

  return (
    <section
      ref={(el) => registerBeat("ch1-meta", el)}
      aria-labelledby="beat-meta-heading"
      className="relative h-[180vh]"
    >
      <div className="sticky top-0 flex min-h-screen flex-col justify-center px-6 py-20 md:px-12 bg-transparent">
        <div
          onPointerMove={updatePointerSheen}
          className="liquid-glass-panel liquid-glass-sheen mx-auto w-full max-w-6xl p-6 md:p-8 space-y-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#141517]/12 pb-5">
            <div className="space-y-2 max-w-2xl">
              <div className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#059669]">
                CHAPTER 01.2 · TRANSFORMABLE KEYS &amp; PIPELINE
              </div>
              <h2
                id="beat-meta-heading"
                className="text-3xl md:text-5xl font-semibold tracking-[-0.035em] text-[#141517]"
              >
                Meta Data &amp; <span className="font-mono text-[#059669]">#</span> Transformable Keys
              </h2>
              <p className="text-sm md:text-base leading-relaxed text-[#52555C]">
                Name keys in dot-separated{" "}
                <code className="tabular-mono text-xs text-[#141517]">Word.Casing</code> (
                <code className="tabular-mono text-xs">Display.Colour</code>,{" "}
                <code className="tabular-mono text-xs">Building.Floor</code>). Append{" "}
                <code className="tabular-mono text-xs font-semibold text-[#059669]">#</code> so
                moving or rotating geometry automatically transforms attached vectors and planes.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-xs text-[#52555C]">
                <span ref={rotateLabelRef} className="tabular-mono">
                  Rotate 0°
                </span>
                <input
                  ref={sliderRef}
                  type="range"
                  min={0}
                  max={85}
                  defaultValue={0}
                  onChange={(e) => setManualAngle(Number(e.target.value))}
                  className="accent-[#059669] w-28"
                />
              </label>
              {manualAngle !== null && (
                <button
                  type="button"
                  onClick={() => setManualAngle(null)}
                  className="tabular-mono text-[10px] underline text-[#059669]"
                >
                  Sync Scroll
                </button>
              )}
            </div>
          </div>

          <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-start">
            {/* Interactive # Transformable Geometry Vector Diagram */}
            <div className="space-y-4">
              <svg
                viewBox="0 0 540 270"
                className="w-full max-w-2xl rounded-2xl border border-[#141517]/12 bg-white/30"
                aria-label="Interactive transformable metadata key visualization"
              >
                {/* CPlane Origin */}
                <line x1="250" y1="20" x2="250" y2="250" stroke="rgba(20,21,23,0.08)" strokeWidth="1" />
                <line x1="30" y1="175" x2="510" y2="175" stroke="rgba(20,21,23,0.08)" strokeWidth="1" />

                {/* Ghost original slab */}
                <rect
                  x="170"
                  y="165"
                  width="160"
                  height="20"
                  rx="4"
                  fill="none"
                  stroke="#8A8D96"
                  strokeDasharray="4 3"
                  strokeWidth="1"
                />

                {/* Rotated architectural louver slab + Axis.Normal# */}
                <g ref={louverGroupRef} transform="rotate(0 250 175)">
                  <rect
                    x="170"
                    y="165"
                    width="160"
                    height="20"
                    rx="4"
                    fill="rgba(234,232,225,0.85)"
                    stroke="#141517"
                    strokeWidth="1.6"
                  />
                  {/* Axis.Normal# Vector arrow rotates WITH geometry */}
                  <line
                    x1="250"
                    y1="165"
                    x2="250"
                    y2="78"
                    stroke="#059669"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 244 88 L 250 75 L 256 88"
                    fill="none"
                    stroke="#059669"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="250" cy="175" r="3.5" fill="#059669" />
                  <text
                    x="260"
                    y="98"
                    fontSize="10.5"
                    fontFamily="var(--font-mono)"
                    fontWeight="600"
                    fill="#059669"
                  >
                    Axis.Normal#
                  </text>
                </g>

                {/* Non-transformable key stays fixed */}
                <g>
                  <circle cx="84" cy="218" r="4" fill="#52555C" />
                  <line x1="84" y1="218" x2="84" y2="178" stroke="#52555C" strokeWidth="1.4" strokeDasharray="3 3" />
                  <text x="94" y="212" fontSize="10" fontFamily="var(--font-mono)" fill="#52555C">
                    Ref.Origin (no # → stays static)
                  </text>
                </g>

                {/* Live coordinate readout */}
                <text ref={coordReadoutRef} x="18" y="26" fontSize="10.5" fontFamily="var(--font-mono)" fill="#141517">
                  Transform(Rotate 0°) → Axis.Normal# = (0.00, 1.00, 0.00)
                </text>
              </svg>

              {/* Core Metadata Math Rule Pipeline */}
              <div className="border-t border-[#141517]/12 pt-4 space-y-2">
                <div className="tabular-mono text-[10px] uppercase tracking-[0.12em] text-[#D97706]">
                  Core Rule · Never Run Math Directly On Metadata
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                  <span className="rounded-lg border border-[#141517]/15 bg-white/55 px-2.5 py-1">
                    🍐 Pear
                  </span>
                  <span className="text-[#8A8D96]">→</span>
                  <span className="rounded-lg border border-[#059669]/35 bg-[#059669]/12 px-2.5 py-1 text-[#047857]">
                    Extract / Harvest Meta Data
                  </span>
                  <span className="text-[#8A8D96]">→</span>
                  <span className="rounded-lg border border-[#141517]/15 bg-white/65 px-2.5 py-1">
                    Compute Normal Math
                  </span>
                  <span className="text-[#8A8D96]">→</span>
                  <span className="rounded-lg border border-[#059669]/35 bg-[#059669]/12 px-2.5 py-1 text-[#047857]">
                    Assign Meta Data
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Naming Rules + Strong vs Weak Modifier */}
            <div className="space-y-6 border-l border-[#141517]/15 pl-6">
              <div className="space-y-2">
                <div className="tabular-mono text-[11px] uppercase tracking-[0.12em] text-[#52555C]">
                  Key Rules (`Word.Casing`)
                </div>
                <ul className="space-y-1.5 text-xs text-[#52555C]">
                  <li>
                    <span className="font-mono text-[#059669]">✓</span> Dot-separated up to 3 parts:{" "}
                    <code className="font-mono text-[#141517]">Building.Element.Material</code>
                  </li>
                  <li>
                    <span className="font-mono text-[#059669]">✓</span> Trailing{" "}
                    <code className="font-mono text-[#059669]">#</code> marks geometric vectors/planes
                    as transformable
                  </li>
                  <li>
                    <span className="font-mono text-[#D97706]">✕</span> No wildcards (
                    <code className="font-mono">*</code>, <code className="font-mono">?</code>),
                    line breaks, or mid-key <code className="font-mono">#</code>
                  </li>
                </ul>
              </div>

              <div className="border-t border-[#141517]/12 pt-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="tabular-mono text-[11px] uppercase tracking-[0.12em] text-[#059669]">
                    Meta Data Modifier: Strong vs. Weak
                  </span>
                  <div className="inline-flex rounded-full border border-[#141517]/15 bg-white/40 p-0.5 font-mono text-[11px]">
                    <button
                      type="button"
                      onClick={() => setOverrideMode("strong")}
                      className={`rounded-full px-2.5 py-0.5 ${
                        overrideMode === "strong"
                          ? "bg-[#059669] text-white"
                          : "text-[#52555C]"
                      }`}
                    >
                      Strong
                    </button>
                    <button
                      type="button"
                      onClick={() => setOverrideMode("weak")}
                      className={`rounded-full px-2.5 py-0.5 ${
                        overrideMode === "weak"
                          ? "bg-[#141517] text-[#F4F3EE]"
                          : "text-[#52555C]"
                      }`}
                    >
                      Weak
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-[#141517]/12 bg-white/35 divide-y divide-[#141517]/10 font-mono text-xs overflow-hidden">
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-[#52555C]">Existing Physics.Material</span>
                    <span className="text-[#141517]">{existingMat}</span>
                  </div>
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-[#52555C]">Modifier Physics.Material</span>
                    <span className="text-[#059669]">{incomingMat}</span>
                  </div>
                  <div className="flex justify-between bg-white/50 px-3 py-2 font-semibold">
                    <span className="text-[#141517]">Resolved Output</span>
                    <span className="text-[#059669]">{resolvedMat}</span>
                  </div>
                  <div className="flex justify-between bg-white/25 px-3 py-2">
                    <span className="text-[#52555C]">Missing Display.Hide</span>
                    <span className="text-[#059669]">false (filled in both)</span>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-[#52555C]">
                  {overrideMode === "strong"
                    ? "Strong overwrites every Pear passing through the pin, even if the key already exists."
                    : "Weak preserves existing Pear metadata and only fills gaps where the key is missing."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
