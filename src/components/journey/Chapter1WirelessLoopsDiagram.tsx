"use client";

import React, { useEffect, useRef, useState } from "react";
import { Cable, Radio, Repeat } from "lucide-react";
import { plateauEase, useJourneyScroll } from "./JourneyScrollContext";
import { updatePointerSheen } from "@/lib/gh2-search-client";
import { ConceptHeader } from "./ConceptVisualPrimitives";

export function Chapter1WirelessLoopsDiagram() {
  const { registerBeat, subscribeScroll, openAskHopper } = useJourneyScroll();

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
      className="relative h-auto lg:h-[180vh]"
    >
      <div className="relative lg:sticky lg:top-0 flex lg:min-h-screen flex-col justify-center px-4 sm:px-6 py-8 md:py-14 lg:py-16 md:px-12 bg-transparent">
        <div
          onPointerMove={updatePointerSheen}
          className="liquid-glass-panel liquid-glass-sheen mx-auto w-full max-w-5xl p-4 md:p-6 space-y-4"
        >
          <ConceptHeader
            size="lg"
            icon={<Radio className="h-3.5 w-3.5" />}
            tag="01.4 · Wireless & Loops"
            title="Shout, Listen & Loops"
            titleId="beat-wireless-heading"
            subtitle="Replace hidden wires with Shout channels and Anemone with native Looping Clusters."
            equation={{
              gh1: "Hidden Wires + Anemone",
              gh2: "Shout + Loop Cluster",
              gh1Icon: <Cable className="h-3 w-3" />,
              gh2Icon: <Repeat className="h-3 w-3" />,
            }}
            askQuestion="How do Shout/Listen wireless channels and native Looping Clusters work in Grasshopper 2?"
            onAsk={openAskHopper}
            rightSlot={
              <span ref={morphLabelRef} className="tabular-mono text-[10.5px] text-[#52555C]">
                Morph 0%
              </span>
            }
          />

          <div className="grid gap-5 lg:grid-cols-2">
            {/* Left: Wireless Shout -> Listen */}
            <div className="min-w-0 space-y-3">
              <div className="flex items-center justify-between">
                <span className="tabular-mono text-[10.5px] uppercase tracking-[0.12em] text-[#059669]">
                  01 · Shout / Listen
                </span>
                <button
                  type="button"
                  onClick={() => setWireSnipped((prev) => !(prev ?? isWireless))}
                  className={`rounded-full border px-3 py-0.5 font-mono text-[11px] font-medium transition-colors ${
                    isWireless
                      ? "border-[#059669] bg-[#047857] text-white"
                      : "border-[#D97706] bg-white/55 text-[#B45309]"
                  }`}
                >
                  {isWireless ? "Wireless Active" : "Snip Wire → Shout"}
                </button>
              </div>

              <svg
                viewBox="0 0 460 208"
                width={460}
                height={208}
                className="aspect-[460/208] h-auto w-full rounded-2xl border border-[#141517]/12 bg-white/30"
                aria-label="Wire splitting into Shout and Listen wireless channel"
              >
                {!isWireless && (
                  <g>
                    <path
                      d="M 118 84 C 195 84, 200 144, 286 144"
                      fill="none"
                      stroke="#D97706"
                      strokeWidth="2.2"
                      strokeDasharray="6 4"
                    />
                    <path
                      d="M 118 84 C 195 84, 205 56, 286 56"
                      fill="none"
                      stroke="#D97706"
                      strokeWidth="1.6"
                      strokeOpacity="0.65"
                    />
                    <text x="162" y="134" fontSize="9.5" fontFamily="var(--font-mono)" fill="#B45309">
                      GH1 Hidden Wire
                    </text>
                  </g>
                )}

                <g transform="translate(22, 56)">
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
                    height="54"
                    rx="12"
                    fill="rgba(244,243,238,0.82)"
                    stroke={isWireless ? "#059669" : "#141517"}
                    strokeWidth="1.6"
                  />
                  <text x="12" y="22" fontSize="11" fontFamily="var(--font-mono)" fontWeight="600" fill="#059669">
                    Shout
                  </text>
                  <text x="12" y="38" fontSize="10" fontFamily="var(--font-mono)" fill="#141517">
                    &quot;Solar.Gain&quot;
                  </text>
                </g>

                <g transform="translate(284, 30)">
                  <rect
                    x="0"
                    y="0"
                    width="154"
                    height="50"
                    rx="12"
                    fill="rgba(244,243,238,0.82)"
                    stroke={isWireless ? "#059669" : "#8A8D96"}
                    strokeWidth="1.5"
                  />
                  <text x="12" y="21" fontSize="10.5" fontFamily="var(--font-mono)" fontWeight="600" fill="#141517">
                    Listen (&quot;Solar.Gain&quot;)
                  </text>
                  <text x="12" y="38" fontSize="9.5" fontFamily="var(--font-mono)" fill="#059669">
                    Cross-doc sync
                  </text>
                </g>

                <g transform="translate(284, 118)">
                  <rect
                    x="0"
                    y="0"
                    width="154"
                    height="54"
                    rx="12"
                    fill="rgba(244,243,238,0.82)"
                    stroke={isWireless ? "#059669" : "#8A8D96"}
                    strokeWidth="1.5"
                  />
                  <text x="12" y="22" fontSize="10.5" fontFamily="var(--font-mono)" fontWeight="600" fill="#141517">
                    Pin Expr ●
                  </text>
                  <text x="12" y="39" fontSize="9.5" fontFamily="var(--font-mono)" fill="#059669">
                    x * Solar.Gain
                  </text>
                </g>
              </svg>
            </div>

            {/* Right: Native Looping Clusters */}
            <div className="min-w-0 space-y-3 border-t pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5 border-[#141517]/15">
              <div className="flex items-center justify-between">
                <span className="tabular-mono text-[10.5px] uppercase tracking-[0.12em] text-[#059669]">
                  02 · Looping Cluster
                </span>
                <div className="flex items-center gap-2">
                  <span className="tabular-mono text-[10.5px] text-[#52555C]">
                    Repeat: {loopStep}/5
                  </span>
                  <button
                    type="button"
                    onClick={() => setLoopStep((s) => (s >= 5 ? 1 : s + 1))}
                    className="rounded-full border border-[#059669]/35 bg-[#059669]/12 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#047857] hover:bg-[#059669] hover:text-white transition-colors"
                  >
                    Step Loop
                  </button>
                </div>
              </div>

              <svg
                viewBox="0 0 460 208"
                width={460}
                height={208}
                className="aspect-[460/208] h-auto w-full rounded-2xl border border-[#141517]/12 bg-white/30"
                aria-label="Native GH2 Looping Cluster with Loop Repeats pin"
              >
                <rect
                  x="22"
                  y="20"
                  width="230"
                  height="164"
                  rx="16"
                  fill="rgba(244,243,238,0.82)"
                  stroke="#059669"
                  strokeWidth="1.6"
                />
                <rect x="30" y="28" width="214" height="24" rx="10" fill="#141517" />
                <text x="137" y="44" textAnchor="middle" fontSize="10" fontFamily="var(--font-mono)" fill="#F4F3EE">
                  GH2 Looping Cluster
                </text>

                <text x="36" y="74" fontSize="10" fontFamily="var(--font-mono)" fill="#059669">
                  ● Loop Repeats = {loopStep}
                </text>
                <text x="36" y="92" fontSize="9.5" fontFamily="var(--font-mono)" fill="#52555C">
                  Stop if Δ &lt; 0.01
                </text>

                <path
                  d="M 192 122 C 232 122, 232 162, 137 162 C 46 162, 46 122, 86 122"
                  fill="none"
                  stroke="#059669"
                  strokeWidth="1.8"
                />
                <path
                  d="M 80 116 L 88 122 L 80 128"
                  fill="none"
                  stroke="#059669"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <text x="137" y="126" textAnchor="middle" fontSize="10" fontFamily="var(--font-mono)" fill="#141517">
                  Out → Next In
                </text>

                <g transform="translate(278, 24)">
                  <text x="0" y="12" fontSize="10" fontFamily="var(--font-mono)" fill="#52555C">
                    Setback Mass
                  </text>
                  {Array.from({ length: loopStep }).map((_, idx) => {
                    const w = 148 - idx * 22;
                    const h = 21;
                    const x = (148 - w) / 2;
                    const y = 142 - idx * 25;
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
