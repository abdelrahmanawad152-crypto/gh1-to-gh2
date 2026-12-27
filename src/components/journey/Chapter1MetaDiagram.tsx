"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Compass, Hash, Tag } from "lucide-react";
import { smoothstep, useJourneyScroll } from "./JourneyScrollContext";
import { ConceptHeader } from "./ConceptVisualPrimitives";

export function Chapter1MetaDiagram() {
  const { registerBeat, subscribeScroll, getScrollMetrics, openAskHopper } =
    useJourneyScroll();

  const [manualAngle, setManualAngle] = useState<number | null>(null);
  const [overrideMode, setOverrideMode] = useState<"strong" | "weak">("strong");

  const cardRef = useRef<HTMLDivElement | null>(null);
  const manualAngleRef = useRef<number | null>(null);
  const lastDegRef = useRef<number>(-1);
  const louverGroupRef = useRef<SVGGElement | null>(null);
  const coordReadoutRef = useRef<SVGTextElement | null>(null);
  const rotateLabelRef = useRef<HTMLSpanElement | null>(null);
  const sliderRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    const reveal = () => {
      el.dataset.revealed = "true";
    };

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      reveal();
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      reveal();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          reveal();
          observer.disconnect();
        }
      },
      { threshold: 0.08 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const applyAngleToDom = useCallback((deg: number) => {
    if (deg === lastDegRef.current) return;
    lastDegRef.current = deg;

    const rad = (deg * Math.PI) / 180;
    const nx = Math.sin(rad);
    const ny = -Math.cos(rad);

    if (louverGroupRef.current) {
      louverGroupRef.current.setAttribute("transform", `rotate(${deg} 250 175)`);
    }
    if (coordReadoutRef.current) {
      coordReadoutRef.current.textContent = `Rotate(${deg}°) → Axis.Normal# = (${nx.toFixed(2)}, ${(-ny).toFixed(2)}, 0.00)`;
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
      const scrollP = smoothstep(0.05, 0.85, snap.beatProgress["ch1-meta"] ?? 0);
      applyAngleToDom(Math.round(scrollP * 52));
    }
  }, [applyAngleToDom, getScrollMetrics, manualAngle]);

  useEffect(() => {
    return subscribeScroll((snap) => {
      if (manualAngleRef.current !== null) return;
      const scrollP = smoothstep(0.05, 0.85, snap.beatProgress["ch1-meta"] ?? 0);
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
      className="relative bg-transparent px-4 sm:px-6 py-14 md:py-24 lg:py-28 md:px-12"
    >
      <div
        ref={cardRef}
        className="journey-glass-card journey-card-reveal mx-auto w-full max-w-5xl p-4 md:p-6 space-y-4"
      >
        <ConceptHeader
          size="lg"
          icon={<Hash className="h-3.5 w-3.5" />}
          tag="01.2 · Transformable Meta"
          title={
            <>
              Meta Data &amp; <span className="font-mono text-[#059669]">#</span> Keys
            </>
          }
          titleId="beat-meta-heading"
          subtitle="Append # so geometry transforms automatically update attached vectors and planes."
          equation={{
            gh1: "Static Keys",
            gh2: "Axis.Normal#",
            gh1Icon: <Tag className="h-3 w-3" />,
            gh2Icon: <Compass className="h-3 w-3" />,
          }}
          askQuestion="Why does # at the end of a GH2 metadata key matter, and how do Strong vs Weak Meta Data Modifiers differ?"
          onAsk={openAskHopper}
          rightSlot={
            <div className="flex items-center gap-2.5">
              <label className="flex items-center gap-2 text-xs text-[#52555C]">
                <span ref={rotateLabelRef} className="tabular-mono min-w-[74px]">
                  Rotate 0°
                </span>
                <input
                  ref={sliderRef}
                  type="range"
                  min={0}
                  max={85}
                  defaultValue={0}
                  onChange={(e) => setManualAngle(Number(e.target.value))}
                  className="accent-[#059669] w-24"
                />
              </label>
              <div className="min-w-[68px] text-right">
                <button
                  type="button"
                  onClick={() => setManualAngle(null)}
                  tabIndex={manualAngle !== null ? 0 : -1}
                  aria-hidden={manualAngle === null}
                  className={`tabular-mono text-[10px] underline text-[#059669] whitespace-nowrap transition-opacity ${
                    manualAngle !== null
                      ? "opacity-100"
                      : "opacity-0 pointer-events-none"
                  }`}
                >
                  Sync Scroll
                </button>
              </div>
            </div>
          }
        />

        <div className="grid gap-5 lg:grid-cols-[1.22fr_0.98fr] lg:items-start">
          {/* Interactive # Transformable Vector SVG + Flow Strip */}
          <div className="min-w-0 min-h-[210px] space-y-3">
              <svg
                viewBox="0 0 540 250"
                width={540}
                height={250}
                className="aspect-[540/250] h-auto w-full max-w-2xl rounded-2xl border border-[#141517]/12 bg-white/30"
                aria-label="Interactive transformable metadata key visualization"
              >
                <line x1="250" y1="20" x2="250" y2="236" stroke="rgba(20,21,23,0.08)" strokeWidth="1" />
                <line x1="30" y1="175" x2="510" y2="175" stroke="rgba(20,21,23,0.08)" strokeWidth="1" />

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

                <g>
                  <circle cx="84" cy="212" r="4" fill="#D97706" />
                  <line x1="84" y1="212" x2="84" y2="178" stroke="#D97706" strokeWidth="1.4" strokeDasharray="3 3" />
                  <text x="94" y="208" fontSize="10" fontFamily="var(--font-mono)" fill="#B45309">
                    Ref.Origin (static)
                  </text>
                </g>

                <text ref={coordReadoutRef} x="18" y="26" fontSize="10.5" fontFamily="var(--font-mono)" fill="#141517">
                  Rotate(0°) → Axis.Normal# = (0.00, 1.00, 0.00)
                </text>
              </svg>

              {/* Visual Pipeline Chip Flow */}
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                <span className="rounded-lg border border-[#141517]/15 bg-white/60 px-2.5 py-1">
                  🍐 Pear
                </span>
                <span className="text-[#8A8D96]">→</span>
                <span className="rounded-lg border border-[#059669]/35 bg-[#059669]/12 px-2.5 py-1 text-[#047857]">
                  Extract
                </span>
                <span className="text-[#8A8D96]">→</span>
                <span className="rounded-lg border border-[#141517]/15 bg-white/60 px-2.5 py-1">
                  Math
                </span>
                <span className="text-[#8A8D96]">→</span>
                <span className="rounded-lg border border-[#059669]/35 bg-[#059669]/12 px-2.5 py-1 text-[#047857]">
                  Assign
                </span>
              </div>
            </div>

            {/* Right: Key Syntax Badges + Strong/Weak Override Table */}
            <div className="min-w-0 min-h-[296px] space-y-4 border-t pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5 border-[#141517]/15">
              <div className="flex flex-wrap gap-1.5 font-mono text-[10.5px]">
                <span className="rounded-full border border-[#059669]/30 bg-[#059669]/10 px-2.5 py-0.5 text-[#047857]">
                  ✓ Word.Casing
                </span>
                <span className="rounded-full border border-[#059669]/30 bg-[#059669]/10 px-2.5 py-0.5 text-[#047857]">
                  ✓ Trailing #
                </span>
                <span className="rounded-full border border-[#D97706]/30 bg-[#D97706]/10 px-2.5 py-0.5 text-[#B45309]">
                  ✕ * ? mid-#
                </span>
              </div>

              <div className="border-t border-[#141517]/12 pt-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="tabular-mono text-[10.5px] uppercase tracking-[0.12em] text-[#059669]">
                    Meta Override
                  </span>
                  <div className="inline-flex rounded-full border border-[#141517]/15 bg-white/40 p-0.5 font-mono text-[10.5px]">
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

                {/* Interactive Strong vs. Weak Meta Modifier Mini-Diagram */}
                <svg
                  viewBox="0 0 320 74"
                  width={320}
                  height={74}
                  className="aspect-[320/74] h-auto w-full rounded-xl border border-[#141517]/12 bg-white/45"
                  aria-label="Strong vs Weak Meta Data modifier behavior on existing and missing Pear keys"
                >
                  {/* Incoming Pear */}
                  <rect x="8" y="8" width="96" height="58" rx="8" fill="rgba(244,243,238,0.9)" stroke="rgba(20,21,23,0.18)" />
                  <text x="16" y="21" fontSize="8" fontFamily="var(--font-mono)" fill="#52555C">
                    IN PEAR
                  </text>
                  <text x="16" y="38" fontSize="8.5" fontFamily="var(--font-mono)" fill="#141517">
                    Mat: Alum
                  </text>
                  <text x="16" y="54" fontSize="8.5" fontFamily="var(--font-mono)" fill="#8A8D96">
                    Hide: ∅
                  </text>

                  {/* Modifier Box */}
                  <path d="M 107 37 L 122 37" stroke="#141517" strokeWidth="1.4" />
                  <rect x="124" y="13" width="76" height="48" rx="8" fill={overrideMode === "strong" ? "rgba(5,150,105,0.12)" : "rgba(20,21,23,0.06)"} stroke={overrideMode === "strong" ? "#059669" : "#141517"} strokeWidth="1.2" />
                  <text x="162" y="27" textAnchor="middle" fontSize="8" fontFamily="var(--font-mono)" fontWeight="700" fill={overrideMode === "strong" ? "#047857" : "#141517"}>
                    {overrideMode === "strong" ? "STRONG" : "WEAK"}
                  </text>
                  <text x="162" y="42" textAnchor="middle" fontSize="8" fontFamily="var(--font-mono)" fill="#141517">
                    Mat: Oak
                  </text>
                  <text x="162" y="54" textAnchor="middle" fontSize="8" fontFamily="var(--font-mono)" fill="#047857">
                    Hide: false
                  </text>

                  {/* Output Pear */}
                  <path d="M 203 37 L 218 37" stroke="#059669" strokeWidth="1.4" />
                  <rect x="220" y="8" width="92" height="58" rx="8" fill="rgba(5,150,105,0.1)" stroke="#059669" strokeWidth="1.3" />
                  <text x="228" y="21" fontSize="8" fontFamily="var(--font-mono)" fill="#047857">
                    OUT PEAR
                  </text>
                  {overrideMode === "strong" ? (
                    <>
                      <text x="228" y="38" fontSize="8.5" fontFamily="var(--font-mono)" fontWeight="700" fill="#047857">
                        Mat: Oak
                      </text>
                      <line x1="40" y1="35" x2="66" y2="35" stroke="#D97706" strokeWidth="1.5" />
                    </>
                  ) : (
                    <>
                      <text x="228" y="38" fontSize="8.5" fontFamily="var(--font-mono)" fontWeight="600" fill="#141517">
                        Mat: Alum
                      </text>
                      <rect x="284" y="28" width="22" height="12" rx="4" fill="#141517" />
                      <text x="295" y="37" textAnchor="middle" fontSize="7" fontFamily="var(--font-mono)" fill="#F4F3EE">
                        KEPT
                      </text>
                    </>
                  )}
                  <text x="228" y="54" fontSize="8.5" fontFamily="var(--font-mono)" fontWeight="700" fill="#047857">
                    Hide: false
                  </text>
                </svg>

                <div className="rounded-xl border border-[#141517]/12 bg-white/40 divide-y divide-[#141517]/10 font-mono text-xs overflow-hidden">
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-[#52555C]">Existing</span>
                    <span className="text-[#141517]">{existingMat}</span>
                  </div>
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-[#52555C]">Incoming</span>
                    <span className="text-[#059669]">{incomingMat}</span>
                  </div>
                  <div className="flex justify-between bg-white/60 px-3 py-2 font-semibold">
                    <span className="text-[#141517]">Output</span>
                    <span className="text-[#059669]">{resolvedMat}</span>
                  </div>
                </div>

                <div className="inline-flex w-full items-center justify-center whitespace-nowrap rounded-full border border-[#141517]/10 bg-white/55 px-3 py-1 font-mono text-[10.5px] font-medium text-[#52555C]">
                  {overrideMode === "strong"
                    ? "Overwrites existing keys"
                    : "Fills missing keys only"}
                </div>
              </div>
            </div>
          </div>
      </div>
    </section>
  );
}
