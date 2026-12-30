"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  OFFICIAL_PIN_MODIFIERS,
  type ShiftDefinition,
} from "@/v2/data/shifts/shiftsData";
import { Spring, clamp } from "@/v2/engine/spring";

interface DocRecordPayload {
  id: string;
  category: "topic" | "spec" | "term";
  slug: string;
  title: string;
  url: string;
  summary: string;
  headings: string[];
  body: string;
}

interface RosettaPayload {
  id: string;
  category: string;
  gh1: string;
  gh2: string;
  equation: string;
  why: string;
}

interface ShiftDocsResponse {
  shiftId: number;
  shiftKey: string;
  query: string;
  counts: {
    topics: number;
    rosetta: number;
    terms: number;
    specs: number;
  };
  topics: DocRecordPayload[];
  rosetta: RosettaPayload[];
  terms: DocRecordPayload[];
  specs: DocRecordPayload[];
}

type SheetTab = "topics" | "rosetta" | "terms" | "specs";

export interface ShiftSpecSheetProps {
  open: boolean;
  shift: ShiftDefinition;
  onClose: () => void;
  returnFocusRef?: React.RefObject<HTMLButtonElement | null>;
}

// Client-side per-shift cache (persists across open/close within session)
const shiftDocsCache = new Map<number, ShiftDocsResponse>();

export function ShiftSpecSheet({
  open,
  shift,
  onClose,
  returnFocusRef,
}: ShiftSpecSheetProps) {
  const [prevShiftId, setPrevShiftId] = useState(shift.id);
  const [prevOpen, setPrevOpen] = useState(open);
  const [animatingOut, setAnimatingOut] = useState(false);
  const [activeTab, setActiveTab] = useState<SheetTab>("topics");
  const [query, setQuery] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [data, setData] = useState<ShiftDocsResponse | null>(() =>
    shiftDocsCache.get(shift.id) ?? null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  if (prevShiftId !== shift.id) {
    setPrevShiftId(shift.id);
    setQuery("");
    setExpandedIds({});
    setActiveTab("topics");
    setData(shiftDocsCache.get(shift.id) ?? null);
    setError(null);
  }

  if (prevOpen !== open) {
    setPrevOpen(open);
    if (!open) {
      setAnimatingOut(true);
    }
  }

  const rendered = open || animatingOut;

  const panelRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const wasOpenRef = useRef(open);
  const slideSpringRef = useRef<Spring>(new Spring(open ? 1 : 0, 190, 24));
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Focus input on open and restore focus to trigger button on close
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      const id = window.setTimeout(() => {
        inputRef.current?.focus({ preventScroll: true });
      }, 45);
      wasOpenRef.current = true;
      return () => window.clearTimeout(id);
    }
    if (!open && wasOpenRef.current) {
      wasOpenRef.current = false;
      returnFocusRef?.current?.focus({ preventScroll: true });
    }
    return undefined;
  }, [open, returnFocusRef]);

  // Second-order damped Spring slide animation (0 = closed off-screen, 1 = open)
  useEffect(() => {
    const spring = slideSpringRef.current;
    spring.target = open ? 1 : 0;

    let rafId = 0;
    let lastNow = 0;

    const applyTransform = (pos: number) => {
      const p = clamp(pos, 0, 1.04);
      const tx = (1 - p) * 100;
      if (panelRef.current) {
        panelRef.current.style.transform = `translate3d(${tx.toFixed(2)}%, 0, 0)`;
      }
      if (backdropRef.current) {
        backdropRef.current.style.opacity = (clamp(p, 0, 1) * 0.56).toFixed(3);
      }
    };

    applyTransform(spring.pos);

    const tick = (now: number) => {
      if (!lastNow) lastNow = now;
      const dt = Math.min(0.033, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;

      spring.step(dt);
      applyTransform(spring.pos);

      if (spring.isSettled(0.001, 0.002)) {
        spring.snap(spring.target);
        applyTransform(spring.pos);
        if (!open) {
          setAnimatingOut(false);
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [open]);

  // Escape key closes sheet cleanly
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [open]);

  // On-demand fetch from server-side /api/v2/docs?shift=...
  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    const controller = new AbortController();

    const timer = window.setTimeout(
      async () => {
        if (!trimmed) {
          const cached = shiftDocsCache.get(shift.id);
          if (cached) {
            setData(cached);
            setLoading(false);
            setError(null);
            return;
          }
        }

        setLoading(true);
        setError(null);
        try {
          const url = trimmed
            ? `/api/v2/docs?shift=${shift.id}&q=${encodeURIComponent(trimmed)}`
            : `/api/v2/docs?shift=${shift.id}`;
          const res = await fetch(url, { signal: controller.signal });
          if (!res.ok) {
            throw new Error(`Docs API returned ${res.status}`);
          }
          const payload = (await res.json()) as ShiftDocsResponse;
          if (!trimmed) {
            shiftDocsCache.set(shift.id, payload);
          }
          setData(payload);
        } catch (err) {
          if (err instanceof Error && err.name === "AbortError") return;
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load official documentation."
          );
        } finally {
          if (!controller.signal.aborted) {
            setLoading(false);
          }
        }
      },
      trimmed ? 180 : 0
    );

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, shift.id, query, retryCount]);

  if (!rendered) return null;

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const counts = data?.counts ?? {
    topics: shift.docTopicCount,
    rosetta: 0,
    terms: 0,
    specs: 0,
  };
  const trimmedQuery = query.trim();
  const totalMatches =
    counts.topics + counts.rosetta + counts.terms + counts.specs;

  return (
    <div
      className="absolute inset-0 z-50 flex justify-end"
      onWheel={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key !== "Escape") {
          e.stopPropagation();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`${shift.tabLabel} Official Documentation`}
    >
      {/* Frosted Obsidian Backdrop */}
      <div
        ref={backdropRef}
        onClick={onClose}
        className="absolute inset-0 bg-[#040507] cursor-pointer"
        style={{ opacity: 0 }}
      />

      {/* Spring-Driven Slide-In Spec Sheet */}
      <aside
        ref={panelRef}
        className="v2-spec-sheet relative z-10 h-full w-full max-w-[540px] flex flex-col"
        style={{ transform: "translate3d(100%, 0, 0)" }}
      >
        {/* Sheet Header */}
        <div className="px-6 pt-5 pb-4 border-b border-white/[0.09] shrink-0">
          <div className="flex items-start justify-between gap-4 mb-3">
            <div>
              <div className="font-v2-mono text-[9.5px] uppercase tracking-[0.18em] text-[#10B981] mb-1">
                OFFICIAL RHINO 9.4 REFERENCE · {shift.tabLabel}
              </div>
              <h2 className="font-v2-display text-[19px] font-semibold uppercase tracking-[0.06em] text-[#F6F2EA]">
                {shift.shortTitle}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close documentation sheet"
              className="font-v2-mono text-[10px] uppercase tracking-[0.12em] px-2.5 py-1 border border-white/[0.14] hover:border-[#D8C7A8] text-[#A1A1AA] hover:text-[#F6F2EA] cursor-pointer"
            >
              Esc · Close
            </button>
          </div>

          {/* Inline Filter Input */}
          <div className="flex items-center gap-2 border-b border-white/[0.14] focus-within:border-[#10B981]/70 pb-1.5 mb-2">
            <span aria-hidden="true" className="font-v2-mono text-[10px] text-[#8E8E98]">
              /
            </span>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter shift docs..."
              aria-label="Filter official shift documentation"
              className="w-full bg-transparent font-v2-mono text-[11px] text-[#F6F2EA] placeholder:text-[#8E8E98] focus:outline-none"
            />
            {loading && data && (
              <span className="font-v2-mono text-[9px] uppercase tracking-[0.08em] text-[#10B981] shrink-0">
                Filtering...
              </span>
            )}
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear filter"
                className="font-v2-mono text-[9.5px] text-[#A1A1AA] hover:text-[#F6F2EA] cursor-pointer shrink-0"
              >
                Clear
              </button>
            )}
          </div>

          {trimmedQuery && data && (
            <div
              aria-live="polite"
              className="font-v2-mono text-[9px] text-[#8E8E98] mb-2 tabular-nums"
            >
              {totalMatches} {totalMatches === 1 ? "match" : "matches"} for &ldquo;
              {trimmedQuery}&rdquo;
            </div>
          )}

          {/* Quiet Hairline Tabs */}
          <div
            role="tablist"
            aria-label="Documentation Categories"
            className="flex items-center gap-5 overflow-x-auto v2-no-scrollbar font-v2-mono text-[9.5px] tracking-[0.12em] uppercase"
          >
            {(
              [
                ["topics", `TOPICS (${counts.topics})`],
                ["rosetta", `ROSETTA PAIRS (${counts.rosetta})`],
                ["terms", `GLOSSARY (${counts.terms})`],
                ["specs", `COMPONENTS (${counts.specs})`],
              ] as const
            ).map(([tabKey, label]) => {
              const active = activeTab === tabKey;
              return (
                <button
                  key={tabKey}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tabKey)}
                  className={`pb-2 border-b whitespace-nowrap cursor-pointer tabular-nums ${
                    active
                      ? "border-[#10B981] text-[#F6F2EA]"
                      : "border-transparent text-[#8E8E98] hover:text-[#D8C7A8]"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Sheet Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {error && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 font-v2-mono text-[11px] text-[#EF4444] border-l-2 border-[#EF4444] pl-3 py-1"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setRetryCount((c) => c + 1)}
                className="px-2 py-0.5 border border-[#EF4444]/45 hover:border-[#F6F2EA] text-[#F6F2EA] text-[9.5px] uppercase tracking-[0.1em] cursor-pointer shrink-0"
              >
                Retry ↻
              </button>
            </div>
          )}

          {loading && !data && (
            <div className="space-y-4 py-2" aria-label="Loading documentation">
              <div className="font-v2-mono text-[10px] uppercase tracking-[0.12em] text-[#8E8E98]">
                Loading Rhino 9.4 documentation...
              </div>
              {[0, 1, 2].map((row) => (
                <div
                  key={row}
                  className="border-b border-white/[0.07] pb-4 space-y-2 animate-pulse"
                >
                  <div className="h-3 w-44 bg-white/[0.08]" />
                  <div className="h-2.5 w-full bg-white/[0.05]" />
                  <div className="h-2.5 w-3/4 bg-white/[0.04]" />
                </div>
              ))}
            </div>
          )}

          {/* Shift 02 Special Reference: All 13 Official GH2 Pin Modifiers */}
          {shift.id === 2 && activeTab === "topics" && !query.trim() && (
            <div className="pb-4 border-b border-white/[0.1]">
              <div className="font-v2-mono text-[9.5px] uppercase tracking-[0.16em] text-[#D8C7A8] mb-2.5">
                ALL 13 OFFICIAL GH2 PIN MODIFIERS · FIXED EXECUTION ORDER
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.1] font-v2-mono text-[8.5px] uppercase tracking-[0.12em] text-[#71717A]">
                      <th className="py-1.5 pr-2">#</th>
                      <th className="py-1.5 pr-2">Pin</th>
                      <th className="py-1.5 pr-2">Modifier</th>
                      <th className="py-1.5 pr-2">Stage</th>
                      <th className="py-1.5">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] text-[11.5px]">
                    {OFFICIAL_PIN_MODIFIERS.map((mod) => (
                      <tr key={mod.order}>
                        <td className="py-1.5 pr-2 font-v2-mono text-[9.5px] text-[#71717A] tabular-nums">
                          {String(mod.order).padStart(2, "0")}
                        </td>
                        <td className="py-1.5 pr-2 font-v2-mono text-[10.5px] text-[#10B981]">
                          {mod.symbol}
                        </td>
                        <td className="py-1.5 pr-2 font-v2-sans font-medium text-[#F6F2EA] whitespace-nowrap">
                          {mod.name}
                        </td>
                        <td className="py-1.5 pr-2 font-v2-mono text-[8.5px] uppercase text-[#D8C7A8]">
                          {mod.stage}
                        </td>
                        <td className="py-1.5 font-v2-sans font-light text-[#A1A1AA] leading-[1.45]">
                          {mod.effect}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TOPICS TAB */}
          {data && activeTab === "topics" && (
            <div className="divide-y divide-white/[0.08]">
              {data.topics.length === 0 ? (
                <div className="font-v2-mono text-[11px] text-[#8E8E98] py-4 space-y-2">
                  <p>
                    {trimmedQuery && totalMatches === 0
                      ? `0 matches found for “${trimmedQuery}” across all 2,031 docs.`
                      : "No official topics matched this filter."}
                  </p>
                  {trimmedQuery && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      className="font-v2-mono text-[9.5px] uppercase tracking-[0.1em] text-[#D8C7A8] hover:text-[#10B981] cursor-pointer"
                    >
                      Clear filter
                    </button>
                  )}
                </div>
              ) : (
                data.topics.map((doc) => {
                  const isOpen = Boolean(expandedIds[doc.id]);
                  return (
                    <article key={doc.id} className="py-3.5 first:pt-0">
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => toggleExpand(doc.id)}
                          className="text-left flex-1 cursor-pointer group"
                        >
                          <div className="font-v2-sans text-[13.5px] font-medium text-[#F6F2EA] group-hover:text-[#10B981]">
                            {doc.title}
                          </div>
                          {!isOpen && (
                            <p className="font-v2-sans text-[12px] font-light text-[#A1A1AA] leading-[1.55] mt-1 line-clamp-2">
                              {doc.summary}
                            </p>
                          )}
                        </button>
                        <div className="flex items-center gap-2 shrink-0 pt-0.5">
                          <a
                            href={doc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-v2-mono text-[9px] uppercase tracking-[0.1em] text-[#D8C7A8] hover:text-[#10B981] whitespace-nowrap"
                          >
                            Official Docs ↗
                          </a>
                        </div>
                      </div>
                      {isOpen && (
                        <div className="mt-2.5 pl-3 border-l border-[#10B981]/35 space-y-2">
                          {doc.headings.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {doc.headings.slice(0, 8).map((h) => (
                                <span
                                  key={h}
                                  className="font-v2-mono text-[8.5px] px-1.5 py-0.5 border border-white/[0.1] text-[#D8C7A8]"
                                >
                                  {h}
                                </span>
                              ))}
                            </div>
                          )}
                          <p className="font-v2-sans text-[12.5px] font-light text-[#F6F2EA]/85 leading-[1.65] whitespace-pre-line">
                            {doc.body}
                          </p>
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          )}

          {/* ROSETTA PAIRS TAB */}
          {data && activeTab === "rosetta" && (
            <div className="divide-y divide-white/[0.08]">
              {data.rosetta.length === 0 ? (
                <div className="font-v2-mono text-[11px] text-[#8E8E98] py-4 space-y-2">
                  <p>
                    {trimmedQuery && totalMatches === 0
                      ? `0 matches found for “${trimmedQuery}” across all 2,031 docs.`
                      : "No Rosetta Stone pairs matched this filter."}
                  </p>
                  {trimmedQuery && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      className="font-v2-mono text-[9.5px] uppercase tracking-[0.1em] text-[#D8C7A8] hover:text-[#10B981] cursor-pointer"
                    >
                      Clear filter
                    </button>
                  )}
                </div>
              ) : (
                data.rosetta.map((r) => (
                  <article key={r.id} className="py-3.5 first:pt-0 space-y-1.5">
                    <div className="font-v2-mono text-[10px] text-[#D8C7A8] tracking-[0.06em]">
                      {r.equation}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[12px]">
                      <div>
                        <span className="font-v2-mono text-[8.5px] uppercase tracking-[0.12em] text-[#F59E0B] block">
                          GH1 HABIT
                        </span>
                        <span className="text-[#A1A1AA]">{r.gh1}</span>
                      </div>
                      <div>
                        <span className="font-v2-mono text-[8.5px] uppercase tracking-[0.12em] text-[#10B981] block">
                          GH2 MOVE
                        </span>
                        <span className="text-[#F6F2EA] font-medium">
                          {r.gh2}
                        </span>
                      </div>
                    </div>
                    <p className="font-v2-sans text-[12px] font-light text-[#F6F2EA]/75 leading-[1.55]">
                      {r.why}
                    </p>
                  </article>
                ))
              )}
            </div>
          )}

          {/* GLOSSARY TAB */}
          {data && activeTab === "terms" && (
            <div className="divide-y divide-white/[0.08]">
              {data.terms.length === 0 ? (
                <div className="font-v2-mono text-[11px] text-[#8E8E98] py-4 space-y-2">
                  <p>
                    {trimmedQuery && totalMatches === 0
                      ? `0 matches found for “${trimmedQuery}” across all 2,031 docs.`
                      : "No glossary terms matched this filter."}
                  </p>
                  {trimmedQuery && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      className="font-v2-mono text-[9.5px] uppercase tracking-[0.1em] text-[#D8C7A8] hover:text-[#10B981] cursor-pointer"
                    >
                      Clear filter
                    </button>
                  )}
                </div>
              ) : (
                data.terms.map((term) => (
                  <article key={term.id} className="py-3 first:pt-0">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-v2-sans text-[13px] font-medium text-[#F6F2EA]">
                        {term.title}
                      </h3>
                      <a
                        href={term.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-v2-mono text-[9px] uppercase tracking-[0.1em] text-[#D8C7A8] hover:text-[#10B981] shrink-0"
                      >
                        Official Docs ↗
                      </a>
                    </div>
                    <p className="font-v2-sans text-[12px] font-light text-[#A1A1AA] leading-[1.55] mt-1">
                      {term.body || term.summary}
                    </p>
                  </article>
                ))
              )}
            </div>
          )}

          {/* COMPONENTS TAB */}
          {data && activeTab === "specs" && (
            <div className="divide-y divide-white/[0.08]">
              {data.specs.length === 0 ? (
                <div className="font-v2-mono text-[11px] text-[#8E8E98] py-4 space-y-2">
                  <p>
                    {trimmedQuery && totalMatches === 0
                      ? `0 matches found for “${trimmedQuery}” across all 2,031 docs.`
                      : "No component specs matched this filter."}
                  </p>
                  {trimmedQuery && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      className="font-v2-mono text-[9.5px] uppercase tracking-[0.1em] text-[#D8C7A8] hover:text-[#10B981] cursor-pointer"
                    >
                      Clear filter
                    </button>
                  )}
                </div>
              ) : (
                data.specs.map((spec) => (
                  <article key={spec.id} className="py-3 first:pt-0">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-v2-mono text-[12px] font-medium text-[#10B981]">
                        {spec.title}
                      </h3>
                      <a
                        href={spec.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-v2-mono text-[9px] uppercase tracking-[0.1em] text-[#D8C7A8] hover:text-[#10B981] shrink-0"
                      >
                        Official Docs ↗
                      </a>
                    </div>
                    <p className="font-v2-sans text-[12px] font-light text-[#A1A1AA] leading-[1.55] mt-1">
                      {spec.summary}
                    </p>
                  </article>
                ))
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
