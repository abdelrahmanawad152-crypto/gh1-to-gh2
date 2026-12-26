"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { plateauEase, useJourneyScroll } from "./JourneyScrollContext";
import { updatePointerSheen } from "@/lib/gh2-search-client";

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

// Fixed deterministic internal execution sequence on a GH2 parameter pin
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
  "11. Expression (Shout-aware)",
  "12. Meta Data (Strong / Weak)",
  "13. Type-Specific (Curve / Vec / Bool)",
];

const GH1_CHAIN = ["Clean Tree", "Remove Empty", "Reverse", "Simplify", "Graft"];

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
  const { registerBeat, subscribeScroll } = useJourneyScroll();

  const [activeMods, setActiveMods] = useState<Set<ModifierKey>>(
    () => new Set<ModifierKey>(["nulls", "empty", "reverse", "simplify", "graft"])
  );
  const [typeTab, setTypeTab] = useState<"curve" | "vector" | "boolean">("curve");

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

  return (
    <section
      ref={(el) => registerBeat("ch1-modifiers", el)}
      aria-labelledby="beat-modifiers-heading"
      className="relative h-[180vh]"
    >
      <div className="sticky top-0 flex min-h-screen flex-col justify-center px-6 py-20 md:px-12 bg-transparent">
        <div
          onPointerMove={updatePointerSheen}
          className="liquid-glass-panel liquid-glass-sheen mx-auto w-full max-w-6xl p-6 md:p-8 space-y-7"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#141517]/12 pb-5">
            <div className="space-y-2 max-w-2xl">
              <div className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#059669]">
                CHAPTER 01.3 · INLINE PIN ARCHITECTURE
              </div>
              <h2
                id="beat-modifiers-heading"
                className="text-3xl md:text-5xl font-semibold tracking-[-0.035em] text-[#141517]"
              >
                The 13 Built-In Pin Modifiers
              </h2>
              <p className="text-sm md:text-base leading-relaxed text-[#52555C]">
                Utility nodes like <code className="font-mono text-xs text-[#D97706]">Clean Tree</code>,{" "}
                <code className="font-mono text-xs text-[#D97706]">Reverse</code>, and{" "}
                <code className="font-mono text-xs text-[#D97706]">Simplify</code> dissolve into
                circular pips directly on any pin — executing in a{" "}
                <strong className="text-[#141517]">fixed internal order</strong> (`Remove Nulls`
                before `Remove Empty`, `Trim` before `Graft`).
              </p>
            </div>
            <span ref={collapseLabelRef} className="tabular-mono text-[11px] text-[#52555C]">
              Collapse 0%
            </span>
          </div>

          {/* Scrubbed 5-Node Dissolution -> Single GH2 Pin */}
          <div className="overflow-x-auto">
            <svg
              viewBox="0 0 760 112"
              className="w-full min-w-[540px] max-w-4xl select-none"
              aria-label="5 GH1 utility nodes collapsing into inline GH2 pin modifier pips"
            >
              {/* Collapsing GH1 Chain */}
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
                    fill="rgba(244,243,238,0.75)"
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

              {/* GH2 Capsule with circular modifier pips */}
              <g transform="translate(556, 12)">
                <rect
                  x="0"
                  y="0"
                  width="192"
                  height="84"
                  rx="14"
                  fill="rgba(244,243,238,0.82)"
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
                  GH2 Target Component
                </text>
                <text x="16" y="53" fontSize="11" fontFamily="var(--font-mono)" fontWeight="600" fill="#141517">
                  Pt
                </text>
                {/* Active modifier pips beside pin */}
                <g ref={pipsGroupRef} opacity={0.35}>
                  {Array.from(activeMods)
                    .slice(0, 6)
                    .map((m, i) => (
                      <circle
                        key={m}
                        cx={42 + i * 13}
                        cy={49}
                        r={4.2}
                        fill={i % 2 === 0 ? "#059669" : "#10B981"}
                      />
                    ))}
                </g>
                <text x="16" y="72" fontSize="9.5" fontFamily="var(--font-mono)" fill="#059669">
                  {activeMods.size} active pips · fixed order
                </text>
              </g>
            </svg>
          </div>

          {/* Interactive Fixed Order Grid + Live Output */}
          <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-start">
            <div className="space-y-3">
              <div className="tabular-mono text-[11px] uppercase tracking-[0.12em] text-[#52555C]">
                Click Pips To Test Execution Sequence (1 → 13)
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {PIN_PIPELINE.map((mod) => {
                  const on = activeMods.has(mod.key);
                  return (
                    <button
                      key={mod.key}
                      type="button"
                      onClick={() => toggleMod(mod.key)}
                      title={mod.note}
                      className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition-colors ${
                        on
                          ? "border-[#059669] bg-[#059669]/12 text-[#141517]"
                          : "border-[#141517]/12 bg-white/30 text-[#52555C] hover:border-[#141517]/30"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="tabular-mono text-[10px] font-semibold text-[#059669]">
                          #{mod.order}
                        </span>
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            on ? "bg-[#059669]" : "border border-[#8A8D96]"
                          }`}
                        />
                      </div>
                      <span className="mt-1 text-xs font-semibold">{mod.label}</span>
                      <span className="mt-0.5 text-[10px] text-[#52555C]">{mod.note}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {EXTRA_BUILT_IN_SLOTS.map((slot) => (
                  <span
                    key={slot}
                    className="tabular-mono rounded-full border border-[#141517]/10 bg-white/35 px-2.5 py-0.5 text-[10px] text-[#52555C]"
                  >
                    {slot}
                  </span>
                ))}
              </div>
            </div>

            {/* Right: Live Twig Result + Type-Specific Modifiers */}
            <div className="space-y-5 border-l border-[#141517]/15 pl-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="tabular-mono text-[11px] uppercase tracking-[0.12em] text-[#059669]">
                    Live Pin Output Preview
                  </span>
                  <span className="tabular-mono text-[10px] text-[#52555C]">
                    Input: &#123;0;0;1..3&#125; w/ nulls
                  </span>
                </div>
                <div className="rounded-xl border border-[#141517]/12 bg-white/35 p-3 font-mono text-xs space-y-1">
                  {resultTree.map((b) => (
                    <div key={b.path} className="flex justify-between gap-2">
                      <span className="text-[#059669]">{b.path}</span>
                      <span className="text-[#141517]">
                        [{b.items.map((x) => (x === null ? "null" : x)).join(", ")}]
                      </span>
                    </div>
                  ))}
                  {resultTree.length === 0 && (
                    <div className="text-[#52555C]">Empty Tree (all empty twigs removed)</div>
                  )}
                </div>
              </div>

              {/* Type-Specific Modifiers */}
              <div className="border-t border-[#141517]/12 pt-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="tabular-mono text-[11px] uppercase tracking-[0.1em] text-[#52555C]">
                    Type-Specific Pin Modifiers
                  </span>
                  <div className="inline-flex rounded-full border border-[#141517]/15 bg-white/40 p-0.5 font-mono text-[10px]">
                    {(["curve", "vector", "boolean"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTypeTab(t)}
                        className={`rounded-full px-2 py-0.5 capitalize ${
                          typeTab === t ? "bg-[#141517] text-[#F4F3EE]" : "text-[#52555C]"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-[#52555C]">
                  {typeTab === "curve" && (
                    <>
                      <strong className="text-[#141517]">Normalise</strong> (0–1),{" "}
                      <strong className="text-[#141517]">Length</strong> (arc-length domain), or{" "}
                      <strong className="text-[#141517]">Natural</strong> NURBS domain directly on
                      any Curve pin — replacing GH1&apos;s Reparameterize toggle.
                    </>
                  )}
                  {typeTab === "vector" && (
                    <>
                      <strong className="text-[#141517]">Unitise</strong> scales every incoming
                      vector to unit length inline on the pin — eliminating scattered{" "}
                      <code className="font-mono text-[#D97706]">Unit Vector</code> nodes.
                    </>
                  )}
                  {typeTab === "boolean" && (
                    <>
                      <strong className="text-[#141517]">NullToFalse</strong> and{" "}
                      <strong className="text-[#141517]">NullToTrue</strong> coerce missing Pear
                      flags right on the Boolean pin before evaluation.
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
