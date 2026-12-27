"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { CircleDot, Workflow } from "lucide-react";
import { plateauEase, useJourneyScroll } from "./JourneyScrollContext";
import { updatePointerSheen } from "@/lib/gh2-search-client";
import { ConceptEquationPill, ConceptHeader } from "./ConceptVisualPrimitives";

type ModifierKey =
  | "nulls"
  | "empty"
  | "trim"
  | "simplify"
  | "flatten"
  | "graft"
  | "reverse"
  | "sort";

interface ModifierSpec {
  key: ModifierKey;
  order: number;
  label: string;
  note: string;
}

const PIN_PIPELINE: ModifierSpec[] = [
  { key: "nulls", order: 1, label: "Remove Nulls", note: "Runs BEFORE Remove Empty" },
  { key: "empty", order: 2, label: "Remove Empty", note: "Drops [] twigs created by Null removal" },
  { key: "trim", order: 3, label: "Trim", note: "Runs BEFORE Graft" },
  { key: "simplify", order: 4, label: "Simplify", note: "Strips shared prefix paths" },
  { key: "flatten", order: 5, label: "Flatten", note: "Merges twigs into {0}" },
  { key: "graft", order: 6, label: "Graft", note: "Splits items into individual twigs" },
  { key: "reverse", order: 7, label: "Reverse", note: "Inverts item order per twig" },
  { key: "sort", order: 8, label: "Sort", note: "Orders items deterministically" },
];

const EXTRA_BUILT_IN_SLOTS = [
  "9. Shift",
  "10. Distinct",
  "11. Expr",
  "12. Meta",
  "13. Type",
];

const GH1_CHAIN = ["Clean Tree", "Remove Empty", "Reverse", "Simplify", "Graft"];

const CAST_EXAMPLES = [
  { id: "curve-int", label: "Curve → Interval", merit: "Fair" as const, gh1: "Sample Pts", gh2: "[t0, t1] Exact" },
  { id: "text-num", label: "Text → Num", merit: "Fair" as const, gh1: "Panel Guess", gh2: "Parsed Float" },
  { id: "brep-box", label: "B-Rep → Box", merit: "Plausible" as const, gh1: "Loose BBox", gh2: "World AABB" },
  { id: "pt-plane", label: "Pt → Plane", merit: "Plausible" as const, gh1: "Implicit XY", gh2: "Origin + XY" },
] as const;

interface TwigBranch {
  path: string;
  items: (string | null)[];
}

const SAMPLE_INPUT: TwigBranch[] = [
  { path: "{0;0;1}", items: ["Pt_C", null, "Pt_A"] },
  { path: "{0;0;2}", items: [null] },
  { path: "{0;0;3}", items: ["Pt_B", "Pt_D"] },
];

function applyPinModifiers(active: Set<ModifierKey>): TwigBranch[] {
  let branches: TwigBranch[] = SAMPLE_INPUT.map((b) => ({
    path: b.path,
    items: [...b.items],
  }));

  if (active.has("nulls")) {
    branches = branches.map((b) => ({
      ...b,
      items: b.items.filter((it) => it !== null),
    }));
  }

  if (active.has("empty")) {
    branches = branches.filter((b) => b.items.length > 0);
  }

  if (active.has("trim")) {
    branches = branches.map((b) => {
      const nums = b.path.replace(/[{}]/g, "").split(";");
      const trimmed = nums.length > 1 ? nums.slice(0, -1).join(";") : nums[0];
      return { ...b, path: `{${trimmed}}` };
    });
    const merged = new Map<string, (string | null)[]>();
    for (const b of branches) {
      merged.set(b.path, [...(merged.get(b.path) ?? []), ...b.items]);
    }
    branches = Array.from(merged.entries()).map(([path, items]) => ({ path, items }));
  }

  if (active.has("simplify") && branches.length > 0) {
    branches = branches.map((b) => ({
      ...b,
      path: b.path.replace(/^\{0;0;/, "{").replace(/^\{0;/, "{"),
    }));
  }

  if (active.has("flatten")) {
    branches = [{ path: "{0}", items: branches.flatMap((b) => b.items) }];
  }

  if (active.has("graft")) {
    const grafted: TwigBranch[] = [];
    for (const b of branches) {
      const base = b.path.replace(/[{}]/g, "");
      if (b.items.length === 0) {
        grafted.push(b);
      } else {
        b.items.forEach((it, idx) => {
          grafted.push({ path: `{${base};${idx}}`, items: [it] });
        });
      }
    }
    branches = grafted;
  }

  if (active.has("reverse")) {
    branches = branches.map((b) => ({ ...b, items: [...b.items].reverse() }));
  }

  if (active.has("sort")) {
    branches = branches.map((b) => ({
      ...b,
      items: [...b.items].sort((a, bVal) => (a ?? "zz").localeCompare(bVal ?? "zz")),
    }));
  }

  return branches;
}

export function Chapter1ModifiersDiagram() {
  const { registerBeat, subscribeScroll, openAskHopper } = useJourneyScroll();

  const [activeMods, setActiveMods] = useState<Set<ModifierKey>>(
    () => new Set<ModifierKey>(["nulls", "empty", "reverse", "simplify", "graft"])
  );
  const [labTab, setLabTab] = useState<"type" | "cast" | "tol">("type");
  const [typeTab, setTypeTab] = useState<"curve" | "vector" | "boolean">("curve");
  const [castId, setCastId] = useState<(typeof CAST_EXAMPLES)[number]["id"]>("curve-int");
  const [absTol, setAbsTol] = useState<0.1 | 0.01 | 0.001>(0.01);

  const collapseLabelRef = useRef<HTMLSpanElement | null>(null);
  const chainRefs = useRef<(SVGGElement | null)[]>([]);
  const pipsGroupRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    return subscribeScroll((snap) => {
      const raw = snap.beatProgress["ch1-modifiers"] ?? 0;
      const collapse = plateauEase(raw, 0.08, 0.54);

      if (collapseLabelRef.current) {
        collapseLabelRef.current.textContent = `Collapse ${Math.round(collapse * 100)}%`;
      }

      GH1_CHAIN.forEach((_, idx) => {
        const g = chainRefs.current[idx];
        if (!g) return;
        const startX = 16 + idx * 102;
        const targetX = 562;
        const x = startX + (targetX - startX) * collapse;
        const opacity = Math.max(0.08, 1 - collapse * 1.1);
        g.setAttribute("transform", `translate(${x.toFixed(2)}, 24)`);
        g.setAttribute("opacity", opacity.toFixed(3));
      });

      if (pipsGroupRef.current) {
        pipsGroupRef.current.setAttribute(
          "opacity",
          (0.35 + collapse * 0.65).toFixed(3)
        );
      }
    });
  }, [subscribeScroll]);

  const toggleMod = (key: ModifierKey) => {
    setActiveMods((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const resultTree = useMemo(() => applyPinModifiers(activeMods), [activeMods]);
  const activeCast = CAST_EXAMPLES.find((c) => c.id === castId) ?? CAST_EXAMPLES[0];

  return (
    <section
      ref={(el) => registerBeat("ch1-modifiers", el)}
      aria-labelledby="beat-modifiers-heading"
      className="relative h-auto lg:h-[180vh]"
    >
      <div className="relative lg:sticky lg:top-0 flex lg:min-h-screen flex-col justify-center px-4 sm:px-6 py-8 md:py-14 lg:py-16 md:px-12 bg-transparent">
        <div
          onPointerMove={updatePointerSheen}
          className="liquid-glass-panel liquid-glass-sheen mx-auto w-full max-w-5xl p-4 md:p-6 space-y-4"
        >
          <ConceptHeader
            size="lg"
            icon={<CircleDot className="h-3.5 w-3.5" />}
            tag="01.3 · Pin Pipeline"
            title="13 Built-In Pin Modifiers"
            titleId="beat-modifiers-heading"
            subtitle="Utility nodes dissolve into pin pips executing in a strict fixed order."
            equation={{
              gh1: "5 Utility Nodes",
              gh2: "1 Pin + Pips",
              gh1Icon: <Workflow className="h-3 w-3" />,
              gh2Icon: <CircleDot className="h-3 w-3" />,
            }}
            askQuestion="Explain the 13 GH2 Pin Modifiers, type-specific modifiers (Normalise/Unitise/NullToFalse), Fair vs Plausible casts, and Absolute Tolerance pins."
            onAsk={openAskHopper}
            rightSlot={
              <span ref={collapseLabelRef} className="tabular-mono text-[10.5px] text-[#52555C]">
                Collapse 0%
              </span>
            }
          />

          {/* Scrubbed 5-Node Dissolution -> Single GH2 Pin */}
          <div data-lenis-prevent className="max-w-full overflow-x-auto">
            <svg
              viewBox="0 0 760 100"
              width={760}
              height={100}
              className="aspect-[760/100] h-auto w-full min-w-[520px] max-w-4xl select-none"
              aria-label="5 GH1 utility nodes collapsing into inline GH2 pin modifier pips"
            >
              <line x1="16" y1="42" x2="544" y2="42" stroke="#D97706" strokeWidth="1.4" strokeDasharray="4 3" opacity="0.55" />

              {GH1_CHAIN.map((label, idx) => (
                <g
                  key={label}
                  ref={(el) => {
                    chainRefs.current[idx] = el;
                  }}
                  transform={`translate(${16 + idx * 102}, 24)`}
                  opacity={1}
                >
                  <rect
                    x="0"
                    y="0"
                    width="88"
                    height="36"
                    rx="8"
                    fill="rgba(244,243,238,0.82)"
                    stroke="#D97706"
                    strokeWidth="1.2"
                  />
                  <text
                    x="44"
                    y="22"
                    textAnchor="middle"
                    fontSize="9.5"
                    fontFamily="var(--font-mono)"
                    fill="#B45309"
                  >
                    {label}
                  </text>
                </g>
              ))}

              <g transform="translate(556, 8)">
                <rect
                  x="0"
                  y="0"
                  width="192"
                  height="82"
                  rx="14"
                  fill="rgba(244,243,238,0.86)"
                  stroke="#141517"
                  strokeWidth="1.6"
                />
                <rect x="6" y="6" width="180" height="22" rx="9" fill="#141517" />
                <text
                  x="96"
                  y="21"
                  textAnchor="middle"
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                  fill="#F4F3EE"
                >
                  GH2 Capsule Pin
                </text>
                <text x="16" y="51" fontSize="11" fontFamily="var(--font-mono)" fontWeight="600" fill="#141517">
                  Pt
                </text>
                <g ref={pipsGroupRef} opacity={0.35}>
                  {Array.from(activeMods)
                    .slice(0, 6)
                    .map((m, i) => (
                      <circle
                        key={m}
                        cx={42 + i * 13}
                        cy={47}
                        r={4.2}
                        fill={i % 2 === 0 ? "#059669" : "#10B981"}
                      />
                    ))}
                </g>
                <text x="16" y="70" fontSize="9.5" fontFamily="var(--font-mono)" fill="#059669">
                  {activeMods.size} pips · fixed order
                </text>
              </g>
            </svg>
          </div>

          {/* Interactive Fixed Order Grid + 3-Tab Pin Visual Lab */}
          <div className="grid gap-5 lg:grid-cols-[1.12fr_1.08fr] lg:items-start">
            <div className="min-w-0 space-y-2.5">
              <div className="tabular-mono text-[10.5px] uppercase tracking-[0.12em] text-[#52555C]">
                Toggle Pips (1 → 8)
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {PIN_PIPELINE.map((mod) => {
                  const on = activeMods.has(mod.key);
                  return (
                    <button
                      key={mod.key}
                      type="button"
                      onClick={() => toggleMod(mod.key)}
                      title={mod.note}
                      className={`flex flex-col items-start rounded-xl border px-2.5 py-2 text-left transition-colors ${
                        on
                          ? "border-[#059669] bg-[#059669]/12 text-[#141517]"
                          : "border-[#141517]/12 bg-white/35 text-[#52555C] hover:border-[#141517]/30"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="tabular-mono text-[10px] font-semibold text-[#059669]">
                          #{mod.order}
                        </span>
                        <span
                          className={`h-2 w-2 rounded-full ${
                            on ? "bg-[#059669]" : "border border-[#8A8D96]"
                          }`}
                        />
                      </div>
                      <span className="mt-0.5 text-[11px] font-semibold">{mod.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-1 pt-0.5">
                {EXTRA_BUILT_IN_SLOTS.map((slot) => (
                  <span
                    key={slot}
                    className="tabular-mono rounded-full border border-[#141517]/10 bg-white/40 px-2 py-0.5 text-[10px] text-[#52555C]"
                  >
                    {slot}
                  </span>
                ))}
              </div>

              {/* Compact Live Pin Output */}
              <div
                data-lenis-prevent
                className="max-w-full overflow-x-auto rounded-xl border border-[#141517]/12 bg-white/40 p-2.5 font-mono text-[11px] space-y-1"
              >
                <div className="flex items-center justify-between text-[10px] text-[#059669]">
                  <span>LIVE PIN OUTPUT</span>
                  <span className="text-[#52555C]">&#123;0;0;1..3&#125;</span>
                </div>
                {resultTree.map((b) => (
                  <div key={b.path} className="flex justify-between gap-2">
                    <span className="text-[#059669]">{b.path}</span>
                    <span className="text-[#141517]">
                      [{b.items.map((x) => (x === null ? "null" : x)).join(", ")}]
                    </span>
                  </div>
                ))}
                {resultTree.length === 0 && (
                  <div className="text-[#52555C]">Empty Tree</div>
                )}
              </div>
            </div>

            {/* Right: 3-Tab Pin Visual Lab (Type Mods | Cast Merit | Abs Tol Pin) */}
            <div className="min-w-0 space-y-3 border-t pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5 border-[#141517]/15">
              <div className="grid grid-cols-3 gap-1 rounded-full border border-[#141517]/12 bg-white/65 p-0.5 font-mono text-[10.5px]">
                {(
                  [
                    { id: "type", label: "Type Mods" },
                    { id: "cast", label: "Cast Merit" },
                    { id: "tol", label: "Abs Tol Pin" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setLabTab(t.id)}
                    className={`rounded-full px-2 py-1 font-semibold transition-colors ${
                      labTab === t.id
                        ? "bg-[#141517] text-[#F4F3EE]"
                        : "text-[#52555C] hover:text-[#141517]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Lab Tab 1: Type-Specific Pin Modifiers */}
              {labTab === "type" && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex rounded-full border border-[#141517]/15 bg-white/45 p-0.5 font-mono text-[10px]">
                      {(["curve", "vector", "boolean"] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTypeTab(t)}
                          className={`rounded-full px-2.5 py-0.5 capitalize ${
                            typeTab === t ? "bg-[#047857] text-white" : "text-[#52555C]"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <svg
                    viewBox="0 0 320 78"
                    className="w-full rounded-xl border border-[#141517]/12 bg-white/45"
                    aria-label="Type-specific pin modifier visual diagram"
                  >
                    {typeTab === "curve" && (
                      <g>
                        <text x="12" y="17" fontSize="8.5" fontFamily="var(--font-mono)" fill="#B45309">
                          GH1 NURBS [0..142.8]
                        </text>
                        <path d="M 14 34 Q 72 18, 128 36" fill="none" stroke="#D97706" strokeWidth="2" />
                        <circle cx="14" cy="34" r="2.5" fill="#D97706" />
                        <circle cx="128" cy="36" r="2.5" fill="#D97706" />

                        <text x="148" y="38" fontSize="11" fontFamily="var(--font-mono)" fill="#141517">
                          →
                        </text>

                        <text x="172" y="17" fontSize="8.5" fontFamily="var(--font-mono)" fontWeight="700" fill="#047857">
                          GH2 Normalise [0..1]
                        </text>
                        <path d="M 174 34 Q 238 18, 304 36" fill="none" stroke="#059669" strokeWidth="2.2" />
                        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => (
                          <circle
                            key={t}
                            cx={174 + t * 130}
                            cy={34 - Math.sin(t * Math.PI) * 8}
                            r="3"
                            fill="#059669"
                            stroke="#F4F3EE"
                            strokeWidth="1"
                          >
                            <title>{i / 4}</title>
                          </circle>
                        ))}
                        <text x="174" y="64" fontSize="8.5" fontFamily="var(--font-mono)" fill="#52555C">
                          0.00 · 0.25 · 0.50 · 0.75 · 1.00
                        </text>
                      </g>
                    )}

                    {typeTab === "vector" && (
                      <g>
                        <text x="12" y="17" fontSize="8.5" fontFamily="var(--font-mono)" fill="#B45309">
                          Raw |v| = 4.6
                        </text>
                        <line x1="18" y1="54" x2="128" y2="28" stroke="#D97706" strokeWidth="2.2" />
                        <circle cx="18" cy="54" r="3" fill="#D97706" />

                        <text x="150" y="42" fontSize="11" fontFamily="var(--font-mono)" fill="#141517">
                          →
                        </text>

                        <text x="182" y="17" fontSize="8.5" fontFamily="var(--font-mono)" fontWeight="700" fill="#047857">
                          Unitise |v| = 1.0
                        </text>
                        <circle cx="242" cy="46" r="22" fill="none" stroke="#059669" strokeDasharray="3 2" strokeWidth="1.2" />
                        <line x1="242" y1="46" x2="262" y2="38" stroke="#059669" strokeWidth="2.4" strokeLinecap="round" />
                        <circle cx="242" cy="46" r="2.8" fill="#141517" />
                        <text x="272" y="50" fontSize="8.5" fontFamily="var(--font-mono)" fill="#047857">
                          r=1
                        </text>
                      </g>
                    )}

                    {typeTab === "boolean" && (
                      <g>
                        <text x="12" y="18" fontSize="8.5" fontFamily="var(--font-mono)" fill="#B45309">
                          Raw Twig
                        </text>
                        {["true", "null", "false"].map((v, i) => (
                          <g key={v} transform={`translate(${12 + i * 40}, 28)`}>
                            <rect
                              x="0"
                              y="0"
                              width="36"
                              height="24"
                              rx="6"
                              fill={v === "null" ? "rgba(217,119,6,0.16)" : "rgba(244,243,238,0.9)"}
                              stroke={v === "null" ? "#D97706" : "#8A8D96"}
                            />
                            <text x="18" y="15" textAnchor="middle" fontSize="8" fontFamily="var(--font-mono)" fill={v === "null" ? "#B45309" : "#141517"}>
                              {v}
                            </text>
                          </g>
                        ))}

                        <text x="144" y="44" fontSize="11" fontFamily="var(--font-mono)" fill="#141517">
                          →
                        </text>

                        <text x="168" y="18" fontSize="8.5" fontFamily="var(--font-mono)" fontWeight="700" fill="#047857">
                          NullToFalse
                        </text>
                        {["true", "false", "false"].map((v, i) => (
                          <g key={`${v}-${i}`} transform={`translate(${168 + i * 46}, 28)`}>
                            <rect
                              x="0"
                              y="0"
                              width="40"
                              height="24"
                              rx="6"
                              fill={i === 1 ? "rgba(5,150,105,0.16)" : "rgba(244,243,238,0.9)"}
                              stroke={i === 1 ? "#059669" : "#141517"}
                            />
                            <text x="20" y="15" textAnchor="middle" fontSize="8" fontFamily="var(--font-mono)" fontWeight={i === 1 ? "700" : "400"} fill={i === 1 ? "#047857" : "#141517"}>
                              {v}
                            </text>
                          </g>
                        ))}
                      </g>
                    )}
                  </svg>

                  <div>
                    {typeTab === "curve" && (
                      <ConceptEquationPill gh1="Reparameterize" gh2="Normalise · Length · Natural" compact />
                    )}
                    {typeTab === "vector" && (
                      <ConceptEquationPill gh1="Unit Vector" gh2="Unitise (inline)" compact />
                    )}
                    {typeTab === "boolean" && (
                      <ConceptEquationPill gh1="Null Check" gh2="NullToFalse · NullToTrue" compact />
                    )}
                  </div>
                </div>
              )}

              {/* Lab Tab 2: Type Conversion Merit (Fair vs Plausible) */}
              {labTab === "cast" && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap gap-1">
                    {CAST_EXAMPLES.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCastId(c.id)}
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${
                          castId === c.id
                            ? "border-[#141517] bg-[#141517] text-[#F4F3EE]"
                            : "border-[#141517]/15 text-[#52555C]"
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>

                  <svg
                    viewBox="0 0 320 78"
                    className="w-full rounded-xl border border-[#141517]/12 bg-white/45"
                    aria-label="Fair vs Plausible type conversion merit diagram"
                  >
                    {activeCast.merit === "Fair" ? (
                      <g>
                        <rect x="12" y="14" width="108" height="48" rx="8" fill="rgba(5,150,105,0.1)" stroke="#059669" strokeWidth="1.3" />
                        <text x="66" y="34" textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fontWeight="600" fill="#141517">
                          Source Data
                        </text>
                        <text x="66" y="49" textAnchor="middle" fontSize="8" fontFamily="var(--font-mono)" fill="#047857">
                          Lossless Match
                        </text>
                        <path d="M 124 38 L 176 38" stroke="#059669" strokeWidth="2" />
                        <rect x="180" y="14" width="128" height="48" rx="8" fill="rgba(5,150,105,0.16)" stroke="#059669" strokeWidth="1.6" />
                        <text x="244" y="33" textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fontWeight="700" fill="#047857">
                          FAIR CAST ✓
                        </text>
                        <text x="244" y="49" textAnchor="middle" fontSize="8.5" fontFamily="var(--font-mono)" fill="#141517">
                          {activeCast.gh2}
                        </text>
                      </g>
                    ) : (
                      <g>
                        <rect x="18" y="20" width="64" height="36" rx="4" transform="rotate(-14 50 38)" fill="none" stroke="#141517" strokeWidth="1.5" />
                        <text x="50" y="69" textAnchor="middle" fontSize="7.5" fontFamily="var(--font-mono)" fill="#52555C">
                          Rotated Input
                        </text>
                        <path d="M 96 38 L 146 38" stroke="#D97706" strokeWidth="1.8" strokeDasharray="3 2" />
                        <rect x="152" y="12" width="154" height="54" rx="8" fill="rgba(217,119,6,0.12)" stroke="#D97706" strokeDasharray="4 2" strokeWidth="1.4" />
                        <text x="229" y="32" textAnchor="middle" fontSize="9" fontFamily="var(--font-mono)" fontWeight="700" fill="#B45309">
                          PLAUSIBLE CAST !
                        </text>
                        <text x="229" y="48" textAnchor="middle" fontSize="8.5" fontFamily="var(--font-mono)" fill="#141517">
                          {activeCast.gh2} (Assumed)
                        </text>
                      </g>
                    )}
                  </svg>

                  <ConceptEquationPill gh1={activeCast.gh1} gh2={`${activeCast.merit}: ${activeCast.gh2}`} compact />
                </div>
              )}

              {/* Lab Tab 3: Explicit Absolute Tolerance Pins */}
              {labTab === "tol" && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="tabular-mono text-[10px] text-[#059669]">
                      AbsTol Pin
                    </span>
                    <div className="inline-flex rounded-full border border-[#141517]/15 bg-white/45 p-0.5 font-mono text-[10px]">
                      {([0.1, 0.01, 0.001] as const).map((tol) => (
                        <button
                          key={tol}
                          type="button"
                          onClick={() => setAbsTol(tol)}
                          className={`rounded-full px-2 py-0.5 ${
                            absTol === tol ? "bg-[#047857] text-white" : "text-[#52555C]"
                          }`}
                        >
                          {tol} mm
                        </button>
                      ))}
                    </div>
                  </div>

                  <svg
                    viewBox="0 0 320 78"
                    className="w-full rounded-xl border border-[#141517]/12 bg-white/45"
                    aria-label="GH1 hidden document tolerance vs GH2 explicit AbsTol pin"
                  >
                    {/* Left: GH1 hidden tolerance */}
                    <rect x="10" y="12" width="114" height="54" rx="8" fill="rgba(217,119,6,0.1)" stroke="#D97706" strokeDasharray="3 2" />
                    <text x="67" y="29" textAnchor="middle" fontSize="8.5" fontFamily="var(--font-mono)" fontWeight="700" fill="#B45309">
                      GH1 Hidden DocTol
                    </text>
                    <text x="67" y="47" textAnchor="middle" fontSize="8.5" fontFamily="var(--font-mono)" fill="#52555C">
                      ? mm (Assumed)
                    </text>

                    <text x="136" y="42" fontSize="11" fontFamily="var(--font-mono)" fill="#141517">
                      →
                    </text>

                    {/* Right: GH2 explicit AbsTol gap-snap */}
                    <rect x="150" y="12" width="160" height="54" rx="8" fill="rgba(5,150,105,0.1)" stroke="#059669" strokeWidth="1.3" />
                    <text x="160" y="27" fontSize="8.5" fontFamily="var(--font-mono)" fontWeight="700" fill="#047857">
                      GH2 AbsTol = {absTol}
                    </text>
                    <line x1="164" y1="48" x2="218" y2="48" stroke="#141517" strokeWidth="1.8" />
                    <line x1="226" y1="48" x2="294" y2="48" stroke="#141517" strokeWidth="1.8" />
                    <circle
                      cx="222"
                      cy="48"
                      r={absTol === 0.1 ? 14 : absTol === 0.01 ? 9 : 5}
                      fill="rgba(5,150,105,0.22)"
                      stroke="#059669"
                      strokeDasharray="2 2"
                    />
                    <circle cx="222" cy="48" r="2.2" fill="#059669" />
                  </svg>

                  <ConceptEquationPill gh1="Hidden DocTol" gh2={`AbsTol: ${absTol} mm`} compact />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
