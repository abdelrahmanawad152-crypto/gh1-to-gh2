"use client";

import React, { useEffect, useRef, useState } from "react";
import { plateauEase, useJourneyScroll } from "./JourneyScrollContext";
import { updatePointerSheen } from "@/lib/gh2-search-client";

export function Chapter1WirelessLoopsDiagram() {
  const { registerBeat, subscribeScroll } = useJourneyScroll();

  const [wireSnipped, setWireSnipped] = useState<boolean | null>(null);
  const [scrollWireless, setScrollWireless] = useState(false);
  const [loopStep, setLoopStep] = useState<number>(4);

  const morphLabelRef = useRef<HTMLSpanElement | null>(null);
  const scrollWirelessRef = useRef(false);

  useEffect(() => {
    return subscribeScroll((snap) => {
      const raw = snap.beatProgress["ch1-wireless"] ?? 0;
      const morph = plateauEase(raw, 0.08, 0.54);

      if (morphLabelRef.current) {
        morphLabelRef.current.textContent = `Morph ${Math.round(morph * 100)}%`;
      }

      const nextScrollWireless = morph > 0.42;
      if (nextScrollWireless !== scrollWirelessRef.current) {
        scrollWirelessRef.current = nextScrollWireless;
        setScrollWireless(nextScrollWireless);
      }
    });
  }, [subscribeScroll]);

  const isWireless = wireSnipped ?? scrollWireless;

  return (
    <section
      ref={(el) => registerBeat("ch1-wireless", el)}
      aria-labelledby="beat-wireless-heading"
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
                CHAPTER 01.4 · WIRELESS BROADCAST &amp; RECURSION
              </div>
              <h2
                id="beat-wireless-heading"
                className="text-3xl md:text-5xl font-semibold tracking-[-0.035em] text-[#141517]"
              >
                Wireless <code className="font-mono text-[#059669]">Shout</code> /{" "}
                <code className="font-mono text-[#059669]">Listen</code> &amp; Native Loops
              </h2>
              <p className="text-sm md:text-base leading-relaxed text-[#52555C]">
                Right-click any wire to split it into global{" "}
                <strong className="text-[#141517]">Shout → Listen</strong> broadcasters (also
                callable inside pin expressions with zero wires). And recursion moves inside native{" "}
                <strong className="text-[#141517]">Looping Clusters</strong> with{" "}
                <code className="font-mono text-xs text-[#059669]">Loop Repeats</code> — no Anemone
                or Hoopsnake required.
              </p>
            </div>
            <span ref={morphLabelRef} className="tabular-mono text-[11px] text-[#52555C]">
              Morph 0%
            </span>
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            {/* Left: Wireless Shout -> Listen */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="tabular-mono text-[11px] uppercase tracking-[0.12em] text-[#059669]">
                  01 · Split Wire → Shout / Listen
                </span>
                <button
                  type="button"
                  onClick={() => setWireSnipped((prev) => !(prev ?? isWireless))}
                  className={`rounded-full border px-3 py-1 font-mono text-[11px] font-medium transition-colors ${
                    isWireless
                      ? "border-[#059669] bg-[#047857] text-white"
                      : "border-[#D97706] bg-white/45 text-[#B45309]"
                  }`}
                >
                  {isWireless ? "Wireless Active (Re-Wire)" : "Snip Wire → Shout"}
                </button>
              </div>

              <svg
                viewBox="0 0 460 220"
                className="w-full rounded-2xl border border-[#141517]/12 bg-white/30"
                aria-label="Wire splitting into Shout and Listen wireless channel"
              >
                {/* Legacy hidden wire */}
                {!isWireless && (
                  <g>
                    <path
                      d="M 118 86 C 195 86, 200 148, 286 148"
                      fill="none"
                      stroke="#D97706"
                      strokeWidth="2.2"
                      strokeDasharray="6 4"
                    />
                    <path
                      d="M 118 86 C 195 86, 205 58, 286 58"
                      fill="none"
                      stroke="#D97706"
                      strokeWidth="1.6"
                      strokeOpacity="0.65"
                    />
                    <text x="150" y="138" fontSize="10" fontFamily="var(--font-mono)" fill="#B45309">
                      GH1 Hidden Wire Spaghetti
                    </text>
                  </g>
                )}

                {/* Shout Node */}
                <g transform="translate(22, 58)">
                  {isWireless && (
                    <>
                      <circle cx="96" cy="28" r="18" fill="none" stroke="#059669" strokeWidth="1.4" className="animate-shout-ripple" />
                      <circle cx="96" cy="28" r="12" fill="none" stroke="#10B981" strokeWidth="1.4" />
                    </>
                  )}
                  <rect
                    x="0"
                    y="0"
                    width="112"
                    height="56"
                    rx="12"
                    fill="rgba(244,243,238,0.8)"
                    stroke={isWireless ? "#059669" : "#141517"}
                    strokeWidth="1.6"
                  />
                  <text x="12" y="23" fontSize="11" fontFamily="var(--font-mono)" fontWeight="600" fill="#059669">
                    Shout
                  </text>
                  <text x="12" y="40" fontSize="10" fontFamily="var(--font-mono)" fill="#141517">
                    &quot;Solar.Gain&quot;
                  </text>
                </g>

                {/* Listen Node */}
                <g transform="translate(284, 34)">
                  <rect
                    x="0"
                    y="0"
                    width="154"
                    height="50"
                    rx="12"
                    fill="rgba(244,243,238,0.8)"
                    stroke={isWireless ? "#059669" : "#8A8D96"}
                    strokeWidth="1.5"
                  />
                  <text x="12" y="21" fontSize="10.5" fontFamily="var(--font-mono)" fontWeight="600" fill="#141517">
                    Listen (&quot;Solar.Gain&quot;)
                  </text>
                  <text x="12" y="38" fontSize="9.5" fontFamily="var(--font-mono)" fill="#059669">
                    Global / cross-doc sync
                  </text>
                </g>

                {/* Pin Expression Consumer */}
                <g transform="translate(284, 122)">
                  <rect
                    x="0"
                    y="0"
                    width="154"
                    height="56"
                    rx="12"
                    fill="rgba(244,243,238,0.8)"
                    stroke={isWireless ? "#059669" : "#8A8D96"}
                    strokeWidth="1.5"
                  />
                  <text x="12" y="22" fontSize="10.5" fontFamily="var(--font-mono)" fontWeight="600" fill="#141517">
                    Pin Expression ●
                  </text>
                  <text x="12" y="40" fontSize="9.5" fontFamily="var(--font-mono)" fill="#059669">
                    x * Solar.Gain (no wire!)
                  </text>
                </g>
              </svg>
            </div>

            {/* Right: Native Looping Clusters */}
            <div className="space-y-4 border-t pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8 border-[#141517]/15">
              <div className="flex items-center justify-between">
                <span className="tabular-mono text-[11px] uppercase tracking-[0.12em] text-[#059669]">
                  02 · Native Looping Clusters
                </span>
                <div className="flex items-center gap-2">
                  <span className="tabular-mono text-[11px] text-[#52555C]">
                    Repeat: {loopStep}/5
                  </span>
                  <button
                    type="button"
                    onClick={() => setLoopStep((s) => (s >= 5 ? 1 : s + 1))}
                    className="rounded-full border border-[#059669]/35 bg-[#059669]/12 px-3 py-1 font-mono text-[11px] font-medium text-[#047857] hover:bg-[#059669] hover:text-white transition-colors"
                  >
                    Step Loop
                  </button>
                </div>
              </div>

              <svg
                viewBox="0 0 460 220"
                className="w-full rounded-2xl border border-[#141517]/12 bg-white/30"
                aria-label="Native GH2 Looping Cluster with Loop Repeats pin"
              >
                {/* Cluster Enclosure */}
                <rect
                  x="22"
                  y="24"
                  width="230"
                  height="168"
                  rx="16"
                  fill="rgba(244,243,238,0.8)"
                  stroke="#059669"
                  strokeWidth="1.6"
                />
                <rect x="30" y="32" width="214" height="24" rx="10" fill="#141517" />
                <text x="137" y="48" textAnchor="middle" fontSize="10" fontFamily="var(--font-mono)" fill="#F4F3EE">
                  GH2 Looping Cluster
                </text>

                <text x="36" y="78" fontSize="10" fontFamily="var(--font-mono)" fill="#059669">
                  ● Loop Repeats = {loopStep}
                </text>
                <text x="36" y="96" fontSize="9.5" fontFamily="var(--font-mono)" fill="#52555C">
                  Stop if Δ &lt; 0.01 (convergence)
                </text>

                {/* Feedback loop arrow */}
                <path
                  d="M 192 126 C 232 126, 232 166, 137 166 C 46 166, 46 126, 86 126"
                  fill="none"
                  stroke="#059669"
                  strokeWidth="1.8"
                />
                <path
                  d="M 80 120 L 88 126 L 80 132"
                  fill="none"
                  stroke="#059669"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <text x="137" y="130" textAnchor="middle" fontSize="10" fontFamily="var(--font-mono)" fill="#141517">
                  Output → Next Input
                </text>

                {/* Iterative setback tower preview */}
                <g transform="translate(278, 28)">
                  <text x="0" y="12" fontSize="10" fontFamily="var(--font-mono)" fill="#52555C">
                    Iterative Setback
                  </text>
                  {Array.from({ length: loopStep }).map((_, idx) => {
                    const w = 148 - idx * 22;
                    const h = 22;
                    const x = (148 - w) / 2;
                    const y = 146 - idx * 26;
                    return (
                      <rect
                        key={idx}
                        x={x}
                        y={y}
                        width={w}
                        height={h}
                        rx="3"
                        fill="#059669"
                        fillOpacity={0.16 + idx * 0.12}
                        stroke="#059669"
                        strokeWidth="1.2"
                      />
                    );
                  })}
                </g>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
