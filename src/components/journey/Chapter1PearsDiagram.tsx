"use client";

import React, { useEffect, useRef, useState } from "react";
import { GitFork, Layers, Package } from "lucide-react";
import { plateauEase, useJourneyScroll } from "./JourneyScrollContext";
import { updatePointerSheen } from "@/lib/gh2-search-client";
import { ConceptHeader } from "./ConceptVisualPrimitives";

interface PearItem {
  index: number;
  geo: string;
  material: string;
  floor: number;
  colour: string;
  nullFlag: boolean;
}

const PEAR_ITEMS: PearItem[] = [
  { index: 0, geo: "Slab_00", material: "Limestone", floor: 1, colour: "#D6D1C4", nullFlag: false },
  { index: 1, geo: "Slab_01", material: "Timber_Oak", floor: 2, colour: "#D97706", nullFlag: false },
  { index: 2, geo: "Slab_02", material: "Alum_1100", floor: 3, colour: "#059669", nullFlag: false },
  { index: 3, geo: "Slab_03", material: "Glass_LowE", floor: 4, colour: "#2C3038", nullFlag: false },
];

const GH1_ROWS = [
  {
    label: "Geo {0;1}",
    y: 44,
    vals: ["Slab_00", "Slab_01", "Slab_02", "Slab_03"],
    culledVals: ["Slab_00", "—", "Slab_02", "Slab_03"],
  },
  {
    label: "Mat {0;1}",
    y: 112,
    vals: ["Limestone", "Timber", "Alum_1100", "Glass"],
    culledVals: ["Limestone", "Timber", "Alum_1100", "Glass"],
  },
  {
    label: "Flr {0;1}",
    y: 180,
    vals: ["Flr 1", "Flr 2", "Flr 3", "Flr 4"],
    culledVals: ["Flr 1", "Flr 2", "Flr 3", "Flr 4"],
  },
];

export function Chapter1PearsDiagram() {
  const { registerBeat, subscribeScroll, openAskHopper } = useJourneyScroll();

  const [selectedIndex, setSelectedIndex] = useState(2);
  const [simulateCull, setSimulateCull] = useState(false);

  const foldLabelRef = useRef<HTMLSpanElement | null>(null);
  const gh1GroupRef = useRef<SVGGElement | null>(null);
  const rowRefs = useRef<(SVGGElement | null)[]>([]);
  const userDictRef = useRef<SVGGElement | null>(null);
  const arrowsRef = useRef<SVGGElement | null>(null);
  const gh2GroupRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    return subscribeScroll((snap) => {
      const raw = snap.beatProgress["ch1-pears"] ?? 0;
      const fold = plateauEase(raw, 0.08, 0.54);

      if (foldLabelRef.current) {
        foldLabelRef.current.textContent = `Fold ${Math.round(fold * 100)}%`;
      }

      const gh1RowsVisible = Math.max(0, 1 - fold * 1.15);
      const gh2Alpha = Math.min(1, fold * 1.25);

      if (gh1GroupRef.current) {
        gh1GroupRef.current.setAttribute(
          "opacity",
          (0.3 + gh1RowsVisible * 0.7).toFixed(3)
        );
      }

      GH1_ROWS.forEach((row, idx) => {
        const g = rowRefs.current[idx];
        if (!g) return;
        const dy = (112 - row.y) * fold * 0.85;
        const dx = fold * 135;
        g.setAttribute("transform", `translate(${dx.toFixed(2)}, ${dy.toFixed(2)})`);
      });

      if (userDictRef.current) {
        userDictRef.current.setAttribute(
          "transform",
          `translate(${(fold * 90).toFixed(2)}, ${(-fold * 48).toFixed(2)})`
        );
        userDictRef.current.setAttribute(
          "opacity",
          Math.max(0, 1 - fold * 0.85).toFixed(3)
        );
      }

      if (arrowsRef.current) {
        arrowsRef.current.setAttribute(
          "opacity",
          (0.35 + gh2Alpha * 0.65).toFixed(3)
        );
      }

      if (gh2GroupRef.current) {
        gh2GroupRef.current.setAttribute(
          "opacity",
          (0.35 + gh2Alpha * 0.65).toFixed(3)
        );
      }
    });
  }, [subscribeScroll]);

  const activePear = PEAR_ITEMS[selectedIndex] ?? PEAR_ITEMS[0];

  return (
    <section
      ref={(el) => registerBeat("ch1-pears", el)}
      aria-labelledby="beat-pears-heading"
      className="relative h-auto lg:h-[180vh]"
    >
      <div className="relative lg:sticky lg:top-0 flex lg:min-h-screen flex-col justify-center px-4 sm:px-6 py-8 md:py-14 lg:py-16 md:px-12 bg-transparent">
        <div
          onPointerMove={updatePointerSheen}
          className="liquid-glass-panel liquid-glass-sheen mx-auto w-full max-w-5xl p-4 md:p-6 space-y-4"
        >
          <ConceptHeader
            size="lg"
            icon={<Package className="h-3.5 w-3.5" />}
            tag="01.1 · Atomic Data"
            title="Pears, Twigs & Sites"
            titleId="beat-pears-heading"
            subtitle="Geometry and metadata travel inside one atomic Pear—never desyncing on cull."
            equation={{
              gh1: "3 Parallel Trees",
              gh2: "1 Pear Twig",
              gh1Icon: <GitFork className="h-3 w-3" />,
              gh2Icon: <Layers className="h-3 w-3" />,
            }}
            askQuestion="Explain Pears, Twigs, and Sites in GH2 and how they replace GH1 parallel trees and UserDictionary hacks."
            onAsk={openAskHopper}
            rightSlot={
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSimulateCull((v) => !v)}
                  className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                    simulateCull
                      ? "border-[#D97706] bg-[#D97706] text-white"
                      : "border-[#141517]/18 bg-white/55 text-[#141517] hover:border-[#D97706] hover:text-[#D97706]"
                  }`}
                >
                  {simulateCull ? "Cull [1] Active" : "Simulate Cull [1]"}
                </button>
                <span ref={foldLabelRef} className="tabular-mono text-[10.5px] text-[#52555C]">
                  Fold 0%
                </span>
              </div>
            }
          />

          {/* Scrubbed Architectural Vector Morph + Live Inspector */}
          <div className="grid gap-5 lg:grid-cols-[1.45fr_0.85fr] lg:items-center">
            <div data-lenis-prevent className="relative max-w-full overflow-x-auto min-w-0">
              <svg
                viewBox="0 0 760 306"
                width={760}
                height={306}
                className="aspect-[760/306] h-auto w-full min-w-[520px] max-w-3xl select-none"
                aria-label="Diagram morphing parallel GH1 trees into atomic GH2 Pears"
              >
                {/* Left: GH1 Parallel Trees */}
                <g ref={gh1GroupRef} opacity={1}>
                  <text
                    x="18"
                    y="22"
                    fontSize="10.5"
                    fontFamily="var(--font-mono)"
                    fill="#D97706"
                    fontWeight="600"
                  >
                    GH1 · PARALLEL TREES
                  </text>

                  {GH1_ROWS.map((row, rIdx) => {
                    const vals = simulateCull ? row.culledVals : row.vals;
                    return (
                      <g
                        key={row.label}
                        ref={(el) => {
                          rowRefs.current[rIdx] = el;
                        }}
                      >
                        <text
                          x="18"
                          y={row.y + 18}
                          fontSize="10"
                          fontFamily="var(--font-mono)"
                          fill="#52555C"
                        >
                          {row.label}
                        </text>
                        {vals.map((val, cIdx) => {
                          const x = 112 + cIdx * 66;
                          const desynced = simulateCull && rIdx > 0 && cIdx >= 1;
                          return (
                            <g key={`${row.label}-${cIdx}`}>
                              <rect
                                x={x}
                                y={row.y}
                                width="60"
                                height="28"
                                rx="6"
                                fill={
                                  desynced
                                    ? "rgba(217,119,6,0.16)"
                                    : "rgba(244,243,238,0.75)"
                                }
                                stroke={desynced ? "#D97706" : "#8A8D96"}
                                strokeWidth={desynced ? "1.4" : "1"}
                              />
                              <text
                                x={x + 30}
                                y={row.y + 17.5}
                                textAnchor="middle"
                                fontSize="9"
                                fontFamily="var(--font-mono)"
                                fill={desynced ? "#B45309" : "#141517"}
                              >
                                {val}
                              </text>
                            </g>
                          );
                        })}
                      </g>
                    );
                  })}

                  <g ref={userDictRef} opacity={1}>
                    <rect
                      x="18"
                      y="232"
                      width="352"
                      height="28"
                      rx="8"
                      fill="none"
                      stroke="#D97706"
                      strokeDasharray="4 4"
                      strokeWidth="1.2"
                    />
                    <text
                      x="194"
                      y="250"
                      textAnchor="middle"
                      fontSize="9.5"
                      fontFamily="var(--font-mono)"
                      fill="#B45309"
                    >
                      UserDict Hack (stripped on Point3d)
                    </text>
                  </g>
                </g>

                {/* Convergence Arrows */}
                <g ref={arrowsRef} opacity={0.35}>
                  <path
                    d="M 412 104 L 446 150 M 412 150 L 446 150 M 412 196 L 446 150"
                    fill="none"
                    stroke="#059669"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 440 144 L 448 150 L 440 156"
                    fill="none"
                    stroke="#059669"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>

                {/* Right: GH2 Atomic Twig & Pears */}
                <g ref={gh2GroupRef} opacity={0.35}>
                  <text
                    x="466"
                    y="22"
                    fontSize="10.5"
                    fontFamily="var(--font-mono)"
                    fill="#059669"
                    fontWeight="600"
                  >
                    GH2 · TWIG &#123;0;1&#125; PEARS
                  </text>

                  <rect
                    x="462"
                    y="38"
                    width="284"
                    height="242"
                    rx="16"
                    fill="none"
                    stroke="#059669"
                    strokeWidth="1.5"
                    strokeOpacity="0.45"
                  />

                  {PEAR_ITEMS.map((item) => {
                    const y = 52 + item.index * 56;
                    const isCulled = simulateCull && item.index === 1;
                    const isSelected = selectedIndex === item.index;
                    return (
                      <g
                        key={item.index}
                        onClick={() => setSelectedIndex(item.index)}
                        className="cursor-pointer"
                      >
                        <rect
                          x="476"
                          y={y}
                          width="256"
                          height="44"
                          rx="12"
                          fill={
                            isCulled
                              ? "rgba(138,141,150,0.14)"
                              : isSelected
                              ? "rgba(5,150,105,0.14)"
                              : "rgba(244,243,238,0.72)"
                          }
                          stroke={
                            isCulled
                              ? "#8A8D96"
                              : isSelected
                              ? "#059669"
                              : "rgba(20,21,23,0.18)"
                          }
                          strokeDasharray={isCulled ? "4 3" : undefined}
                          strokeWidth={isSelected ? "1.8" : "1.1"}
                        />
                        <path
                          d={`M 498 ${y + 11} C 501 ${y + 11}, 503 ${y + 15}, 504 ${y + 19} C 505 ${y + 24}, 502.5 ${y + 32}, 498 ${y + 32} C 493.5 ${y + 32}, 491 ${y + 24}, 492 ${y + 19} C 493 ${y + 15}, 495 ${y + 11}, 498 ${y + 11} Z`}
                          fill={isCulled ? "#8A8D96" : "#059669"}
                          fillOpacity={isCulled ? "0.25" : "0.28"}
                          stroke={isCulled ? "#8A8D96" : "#059669"}
                          strokeWidth="1.4"
                        />
                        <text
                          x="516"
                          y={y + 19}
                          fontSize="11"
                          fontFamily="var(--font-mono)"
                          fontWeight="600"
                          fill={isCulled ? "#8A8D96" : "#141517"}
                        >
                          {isCulled ? `Null · [${item.index}]` : `${item.geo}`}
                        </text>
                        <text
                          x="516"
                          y={y + 33}
                          fontSize="9.5"
                          fontFamily="var(--font-mono)"
                          fill="#52555C"
                        >
                          {isCulled
                            ? "Null Flag = true (siblings safe)"
                            : `{0;1}[${item.index}] · Flr ${item.floor} · ${item.material}`}
                        </text>
                      </g>
                    );
                  })}
                </g>
              </svg>
            </div>

            {/* Pear Inspector */}
            <div className="min-w-0 border-t pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5 border-[#141517]/15 space-y-3">
              <div className="flex items-center justify-between">
                <span className="tabular-mono text-[10.5px] uppercase tracking-[0.12em] text-[#059669]">
                  Pear Inspector
                </span>
                <span className="tabular-mono text-xs font-semibold text-[#141517]">
                  &#123;0;1&#125;[{activePear.index}]
                </span>
              </div>

              <div className="divide-y divide-[#141517]/10 border-y border-[#141517]/12 font-mono text-xs">
                <div className="flex justify-between py-2">
                  <span className="text-[#52555C]">Value</span>
                  <span className="font-semibold text-[#141517]">
                    {simulateCull && activePear.index === 1 ? "null (Brep)" : `Brep (${activePear.geo})`}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-[#52555C]">Site</span>
                  <span className="tabular-mono text-[#059669]">
                    &#123;0;1&#125;[{activePear.index}]
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-[#52555C]">Null Flag</span>
                  <span className="tabular-mono text-[#141517]">
                    {simulateCull && activePear.index === 1 ? "true" : "false"}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-[#52555C]">Floor</span>
                  <span className="tabular-mono text-[#141517]">{activePear.floor}</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-[#52555C]">Material</span>
                  <span className="text-[#141517]">{activePear.material}</span>
                </div>
              </div>

              <div
                className={`inline-flex w-full items-center justify-center rounded-full border px-3 py-1 font-mono text-[10.5px] font-semibold ${
                  simulateCull
                    ? "border-[#D97706]/35 bg-[#D97706]/12 text-[#B45309]"
                    : "border-[#141517]/12 bg-white/55 text-[#52555C]"
                }`}
              >
                {simulateCull
                  ? "⚠ GH1 Index Shift · ✓ GH2 Meta Locked"
                  : "Click Pear or Simulate Cull [1]"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
