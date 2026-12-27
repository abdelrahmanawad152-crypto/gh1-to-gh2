"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  LayoutGrid,
  RotateCcw,
  Search,
  Sparkles,
  Table2,
  X,
} from "lucide-react";
import type { EnrichedRosettaRecord } from "@/lib/gh2-docs-server";
import { useMediaQuery } from "@/lib/use-media-query";

const CANONICAL_CATEGORIES = [
  "All",
  "Data Architecture",
  "Pin Modifiers",
  "Display & Baking",
  "Graph Flow",
  "Interface & UX",
  "Scripting",
  "Solver & Rhino 9",
] as const;

const MASTERED_STORAGE_KEY = "gh2-rosetta-mastered-v1";
const EMPTY_MASTERED: readonly string[] = [];
const masteredListeners = new Set<() => void>();

let cachedRawMastered: string | null = null;
let cachedParsedMastered: readonly string[] = EMPTY_MASTERED;

function subscribeMastered(callback: () => void) {
  masteredListeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === MASTERED_STORAGE_KEY || e.key === null) {
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    masteredListeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getMasteredSnapshot(): readonly string[] {
  if (typeof window === "undefined") return EMPTY_MASTERED;
  try {
    const raw = window.localStorage.getItem(MASTERED_STORAGE_KEY);
    if (raw === cachedRawMastered) {
      return cachedParsedMastered;
    }
    cachedRawMastered = raw;
    if (!raw) {
      cachedParsedMastered = EMPTY_MASTERED;
      return cachedParsedMastered;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      cachedParsedMastered = EMPTY_MASTERED;
      return cachedParsedMastered;
    }
    const normalized = parsed.filter((v): v is string => typeof v === "string");
    cachedParsedMastered = normalized.length > 0 ? normalized : EMPTY_MASTERED;
    return cachedParsedMastered;
  } catch {
    return EMPTY_MASTERED;
  }
}

function getServerMasteredSnapshot(): readonly string[] {
  return EMPTY_MASTERED;
}

function writeMasteredIds(nextIds: string[]) {
  const serialized = JSON.stringify(nextIds);
  cachedRawMastered = serialized;
  cachedParsedMastered = nextIds.length > 0 ? nextIds : EMPTY_MASTERED;
  try {
    window.localStorage.setItem(MASTERED_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage failures in restricted contexts
  }
  masteredListeners.forEach((fn) => fn());
}

function renderEquationTokens(equation: string): React.ReactNode {
  const parts = equation.split(/(→|⇄|⇢|●●●|●|\||#)/g);
  return parts.map((part, i) => {
    if (
      part === "→" ||
      part === "⇄" ||
      part === "⇢" ||
      part === "●" ||
      part === "●●●" ||
      part === "|" ||
      part === "#"
    ) {
      return (
        <span key={i} className="text-[#059669]">
          {part}
        </span>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function formatEntryNumber(id: string, fallbackIndex: number): string {
  const match = id.match(/(\d+)$/);
  if (match) return match[1].padStart(2, "0");
  return String(fallbackIndex + 1).padStart(2, "0");
}

export function RosettaMatrixClient({
  entries,
}: {
  entries: EnrichedRosettaRecord[];
}) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [unlearnedOnly, setUnlearnedOnly] = useState(false);
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const isNarrowMobile = useMediaQuery("(max-width: 639px)");

  const masteredIds = useSyncExternalStore(
    subscribeMastered,
    getMasteredSnapshot,
    getServerMasteredSnapshot
  );

  const validEntryIds = useMemo(
    () => new Set(entries.map((e) => e.id)),
    [entries]
  );

  const masteredSet = useMemo(() => {
    const next = new Set<string>();
    for (const id of masteredIds) {
      if (validEntryIds.has(id)) next.add(id);
    }
    return next;
  }, [masteredIds, validEntryIds]);

  const masteredCount = masteredSet.size;
  const totalCount = entries.length;
  const progressPct =
    totalCount > 0 ? Math.round((masteredCount / totalCount) * 100) : 0;

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of entries) {
      counts.set(e.category, (counts.get(e.category) ?? 0) + 1);
    }

    const orderedNames: string[] = [...CANONICAL_CATEGORIES];
    for (const name of counts.keys()) {
      if (!orderedNames.includes(name)) {
        orderedNames.push(name);
      }
    }

    return orderedNames
      .filter((name) => name === "All" || (counts.get(name) ?? 0) > 0)
      .map((name) => ({
        name,
        count: name === "All" ? entries.length : counts.get(name) ?? 0,
      }));
  }, [entries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (selectedCategory !== "All" && e.category !== selectedCategory) {
        return false;
      }
      if (unlearnedOnly && masteredSet.has(e.id)) {
        return false;
      }
      if (!q) return true;
      const hay =
        `${e.category} ${e.gh1} ${e.gh2} ${e.equation} ${e.why} ${e.keywords ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [entries, masteredSet, query, selectedCategory, unlearnedOnly]);

  const toggleMastered = (id: string) => {
    const next = new Set(masteredSet);
    const willAdd = !next.has(id);
    if (willAdd) {
      next.add(id);
    } else {
      next.delete(id);
    }
    writeMasteredIds(Array.from(next));

    if (willAdd && totalCount > 0 && next.size === totalCount) {
      window.dispatchEvent(
        new CustomEvent("gh2:hopper-cheer", {
          detail: { message: `All ${totalCount} GH1 Habits Mastered! 🍐` },
        })
      );
    }
  };

  const resetProgress = () => {
    writeMasteredIds([]);
  };

  const clearFilters = () => {
    setQuery("");
    setSelectedCategory("All");
    setUnlearnedOnly(false);
  };

  const askHopper = (entry: EnrichedRosettaRecord) => {
    window.dispatchEvent(
      new CustomEvent("gh2:ask-hopper", {
        detail: {
          question: `Explain the shift from ${entry.gh1} to ${entry.gh2} with a practical example.`,
          contextLabel: `Rosetta · ${entry.category}`,
        },
      })
    );
  };

  return (
    <main
      id="main-content"
      className="min-h-screen overflow-x-clip bg-[#F4F3EE] px-4 sm:px-6 md:px-10 lg:px-12 pt-20 md:pt-24 pb-24 md:pb-28"
    >
      <div className="mx-auto max-w-6xl space-y-6 md:space-y-7">
        {/* 1. Editorial Header + Progress Tracker */}
        <header className="flex flex-col gap-5 border-b border-[rgba(20,21,23,0.08)] pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="tabular-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#059669]">
              GH1 → GH2 TRANSLATION STUDIO · RHINO 9.4
            </div>
            <h1 className="text-[clamp(1.85rem,4.5vw,2.95rem)] font-semibold leading-[1.08] tracking-[-0.035em] text-[#141517]">
              The GH1 → GH2 Rosetta Stone
            </h1>
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#52555C]">
              {entries.length} core mental-model shifts for experienced Grasshopper 1 users
            </p>
          </div>

          <div
            aria-label="Translation mastery progress"
            className="w-full shrink-0 rounded-2xl border border-[rgba(20,21,23,0.08)] bg-[#FAF9F5] px-4 py-3 lg:w-[330px]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#141517]">
                Unlearned / Mastered
              </span>
              <div className="flex items-center gap-2">
                <span className="tabular-mono text-xs font-semibold text-[#047857]">
                  {masteredCount} / {totalCount}
                  <span className="ml-1.5 text-[10.5px] font-normal text-[#52555C]">
                    ({progressPct}%)
                  </span>
                </span>
                {masteredCount > 0 && (
                  <button
                    type="button"
                    onClick={resetProgress}
                    title="Reset mastered progress"
                    aria-label="Reset mastered progress"
                    className="inline-flex items-center gap-1 rounded-full border border-[rgba(20,21,23,0.1)] px-2 py-0.5 font-mono text-[10px] font-medium text-[#52555C] hover:border-[#141517]/25 hover:text-[#141517] transition-colors"
                  >
                    <RotateCcw className="h-2.5 w-2.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>

            <div
              role="progressbar"
              aria-label="Mastered GH1 to GH2 shifts"
              aria-valuenow={masteredCount}
              aria-valuemin={0}
              aria-valuemax={totalCount}
              className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#141517]/[0.08]"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#059669] to-[#10B981] transition-[width] duration-300 ease-out"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </header>

        {/* 2. Sticky Liquid Glass Control Bar (Plane 2) */}
        <section
          aria-label="Rosetta Studio Controls"
          className="sticky top-[60px] z-30"
        >
          <div className="liquid-glass-panel rounded-[22px] p-2.5 sm:p-3 space-y-2.5">
            {/* Row 1: Search Input + Result Count + Unlearned Toggle + View Switcher */}
            <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
              <div className="relative flex-1 min-w-0">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#059669]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Filter Rosetta Stone shifts"
                  placeholder={
                    isNarrowMobile
                      ? "Search GH1 habits..."
                      : "Search GH1 habits (Clean Tree, Anemone...)"
                  }
                  className="w-full truncate rounded-full border border-[rgba(20,21,23,0.1)] bg-[#FAF9F5]/90 py-2 pl-9 pr-28 text-base sm:text-[13.5px] text-[#141517] placeholder:text-[#8A8D96] focus:border-[#059669] focus:bg-white focus:ring-2 focus:ring-[#059669]/25 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
                />
                <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
                  {query.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      aria-label="Clear search filter"
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[#52555C] hover:bg-[#141517]/10 hover:text-[#141517]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <span
                    aria-live="polite"
                    className="tabular-mono rounded-full bg-[#141517]/[0.06] px-2 py-0.5 text-[11px] font-medium text-[#52555C]"
                  >
                    {filtered.length} / {totalCount}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 shrink-0 lg:justify-end">
                <button
                  type="button"
                  onClick={() => setUnlearnedOnly((prev) => !prev)}
                  aria-pressed={unlearnedOnly}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    unlearnedOnly
                      ? "border-[#059669]/40 bg-[#059669]/12 text-[#047857]"
                      : "border-[rgba(20,21,23,0.1)] bg-[#FAF9F5]/85 text-[#52555C] hover:border-[rgba(20,21,23,0.2)] hover:text-[#141517]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${
                      unlearnedOnly ? "bg-[#059669]" : "bg-[#8A8D96]/60"
                    }`}
                  />
                  <span>Unlearned Only</span>
                </button>

                <div
                  role="group"
                  aria-label="Translation layout view"
                  className="inline-flex items-center rounded-full border border-[rgba(20,21,23,0.1)] bg-[#EAE8E1]/75 p-0.5 text-xs font-medium"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode("cards")}
                    aria-pressed={viewMode === "cards"}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition-colors whitespace-nowrap ${
                      viewMode === "cards"
                        ? "bg-[#141517] text-[#F4F3EE] shadow-xs"
                        : "text-[#52555C] hover:text-[#141517]"
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span>Cards</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("table")}
                    aria-pressed={viewMode === "table"}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition-colors whitespace-nowrap ${
                      viewMode === "table"
                        ? "bg-[#141517] text-[#F4F3EE] shadow-xs"
                        : "text-[#52555C] hover:text-[#141517]"
                    }`}
                  >
                    <Table2 className="h-3.5 w-3.5" />
                    <span>Compact Table</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Row 2: Horizontal Scrollable Category Filter Pills */}
            <div
              data-lenis-prevent
              role="group"
              aria-label="Category filters"
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5"
            >
              {categories.map((cat) => {
                const active = selectedCategory === cat.name;
                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => setSelectedCategory(cat.name)}
                    aria-pressed={active}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? "border-[#141517] bg-[#141517] text-[#F4F3EE]"
                        : "border-[rgba(20,21,23,0.09)] bg-[#FAF9F5]/85 text-[#52555C] hover:border-[#059669]/40 hover:text-[#141517]"
                    }`}
                  >
                    <span>{cat.name}</span>
                    <span
                      className={`tabular-mono text-[10.5px] ${
                        active ? "text-[#F4F3EE]/75" : "text-[#8A8D96]"
                      }`}
                    >
                      {cat.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. Results: Empty State / Visual Card View / Compact Matrix View */}
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[20px] border border-[rgba(20,21,23,0.08)] bg-[#FAF9F5] px-6 py-14 text-center">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#059669]/10 text-[#059669]">
              {unlearnedOnly && masteredCount === totalCount && !query.trim() ? (
                <Check className="h-5 w-5" />
              ) : (
                <Search className="h-5 w-5" />
              )}
            </div>
            <h2 className="mt-3 text-base font-semibold tracking-tight text-[#141517]">
              {unlearnedOnly && masteredCount === totalCount && !query.trim()
                ? "Every shift in this view is mastered"
                : "No matching GH1 → GH2 shifts"}
            </h2>
            <p className="mt-1 max-w-md text-xs sm:text-sm leading-relaxed text-[#52555C]">
              {unlearnedOnly && masteredCount === totalCount && !query.trim()
                ? "You have checked off all shifts here. Switch off Unlearned Only to review your full reference."
                : "Try another GH1 node, plugin name, or clear your active filters."}
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[rgba(20,21,23,0.14)] bg-[#F4F3EE] px-4 py-1.5 text-xs font-semibold text-[#141517] hover:border-[#059669] hover:text-[#047857] transition-colors"
            >
              <span>Reset filters</span>
            </button>
          </div>
        ) : viewMode === "cards" ? (
          <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2">
            {filtered.map((entry, idx) => {
              const isMastered = masteredSet.has(entry.id);
              const entryNum = formatEntryNumber(entry.id, idx);

              return (
                <article
                  key={entry.id}
                  className={`flex min-w-0 flex-col justify-between rounded-[20px] border bg-[#FAF9F5] p-5 sm:p-6 transition-[border-color,box-shadow] duration-200 ${
                    isMastered
                      ? "border-[#059669]/30 shadow-[0_6px_22px_-16px_rgba(5,150,105,0.22)]"
                      : "border-[rgba(20,21,23,0.08)] hover:border-[rgba(20,21,23,0.18)] hover:shadow-[0_10px_28px_-18px_rgba(20,21,23,0.14)]"
                  }`}
                >
                  <div className="min-w-0">
                    {/* Top Strip: Category Micro-Tag + Interactive Mastered Checkmark Pill */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="tabular-mono truncate text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#52555C]">
                        {entryNum} · {entry.category}
                      </span>

                      <button
                        type="button"
                        onClick={() => toggleMastered(entry.id)}
                        aria-pressed={isMastered}
                        aria-label={
                          isMastered
                            ? `Unmark ${entry.gh2} as mastered`
                            : `Mark ${entry.gh2} as mastered`
                        }
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          isMastered
                            ? "border-[#059669]/30 bg-[#059669]/12 text-[#047857]"
                            : "border-[rgba(20,21,23,0.1)] bg-[#F4F3EE]/80 text-[#52555C] hover:border-[#059669]/40 hover:text-[#141517]"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border ${
                            isMastered
                              ? "border-[#059669] bg-[#059669] text-white"
                              : "border-[rgba(20,21,23,0.22)] bg-white"
                          }`}
                        >
                          {isMastered && <Check className="h-2.5 w-2.5 stroke-[2.75]" />}
                        </span>
                        <span>Mastered</span>
                      </button>
                    </div>

                    {/* Core Visual Shift Header */}
                    <div className="mt-3.5 grid grid-cols-1 items-stretch gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
                      <div className="min-w-0 rounded-xl border border-[#D97706]/25 bg-[#D97706]/[0.06] px-3 py-2.5">
                        <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#D97706]">
                          GH1 Habit
                        </div>
                        <div className="mt-0.5 text-[13px] font-medium leading-snug text-[#92400E] line-through decoration-[#D97706]/45 decoration-1 break-words">
                          {entry.gh1}
                        </div>
                      </div>

                      <div
                        aria-hidden="true"
                        className="hidden items-center justify-center text-[#8A8D96] sm:flex"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </div>

                      <div className="min-w-0 rounded-xl border border-[#059669]/28 bg-[#059669]/[0.08] px-3 py-2.5">
                        <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#059669]">
                          GH2 Native Move
                        </div>
                        <h2 className="mt-0.5 text-[13.5px] font-semibold leading-snug text-[#065F46] break-words">
                          {entry.gh2}
                        </h2>
                      </div>
                    </div>

                    {/* Centerpiece: Monospace Visual Equation Bar */}
                    <div className="mt-3.5 rounded-xl border border-[rgba(20,21,23,0.08)] border-l-[3px] border-l-[#059669] bg-[#F4F3EE] px-3.5 py-2.5 font-mono text-[12px] sm:text-[12.5px] font-semibold leading-relaxed text-[#141517] break-words">
                      {renderEquationTokens(entry.equation)}
                    </div>

                    {/* Crisp "Why It Changed" Explanation */}
                    <p className="mt-3.5 text-[13.5px] leading-[1.6] text-[#4A4D55]">
                      {entry.why}
                    </p>
                  </div>

                  {/* Clean Footer Actions */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[rgba(20,21,23,0.07)] pt-3.5">
                    <Link
                      href={entry.docHref}
                      title={`Official GH2 Doc: ${entry.docTitle}`}
                      aria-label={`Read official doc: ${entry.docTitle}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141517] hover:text-[#059669] transition-colors"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-[#059669]" />
                      <span>Read Official Doc</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#059669]" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => askHopper(entry)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#059669]/25 bg-[#059669]/[0.08] px-3 py-1.5 text-xs font-semibold text-[#047857] hover:bg-[#059669] hover:text-white transition-colors"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Ask Hopper</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          /* Compact Matrix View */
          <div className="overflow-hidden rounded-[20px] border border-[rgba(20,21,23,0.08)] bg-[#FAF9F5] divide-y divide-[rgba(20,21,23,0.07)]">
            <div className="hidden lg:grid lg:grid-cols-[34px_142px_minmax(0,1fr)_minmax(0,1.08fr)_minmax(0,0.95fr)_24px] items-center gap-3.5 bg-[#F4F3EE]/85 px-4 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#52555C]">
              <span className="text-center">Done</span>
              <span>Category</span>
              <span>GH1 Habit</span>
              <span>GH2 Native Move</span>
              <span>Equation</span>
              <span className="sr-only">Expand</span>
            </div>

            {filtered.map((entry, idx) => {
              const isMastered = masteredSet.has(entry.id);
              const isExpanded = expandedId === entry.id;
              const entryNum = formatEntryNumber(entry.id, idx);

              return (
                <div
                  key={entry.id}
                  className={isMastered ? "bg-[#059669]/[0.02]" : undefined}
                >
                  <div className="flex items-start gap-3 px-3.5 sm:px-4 py-3 transition-colors hover:bg-[#F4F3EE]/70 lg:items-center">
                    <button
                      type="button"
                      onClick={() => toggleMastered(entry.id)}
                      aria-pressed={isMastered}
                      aria-label={
                        isMastered
                          ? `Unmark ${entry.gh2} as mastered`
                          : `Mark ${entry.gh2} as mastered`
                      }
                      className={`mt-0.5 lg:mt-0 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        isMastered
                          ? "border-[#059669] bg-[#059669] text-white"
                          : "border-[rgba(20,21,23,0.2)] bg-white text-transparent hover:border-[#059669]"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[2.6]" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId((prev) =>
                          prev === entry.id ? null : entry.id
                        )
                      }
                      aria-expanded={isExpanded}
                      className="flex-1 min-w-0 text-left"
                    >
                      {/* Desktop Aligned Matrix Row */}
                      <div className="hidden lg:grid lg:grid-cols-[142px_minmax(0,1fr)_minmax(0,1.08fr)_minmax(0,0.95fr)_24px] items-center gap-3.5">
                        <span className="tabular-mono truncate text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#52555C]">
                          {entryNum} · {entry.category}
                        </span>

                        <span className="min-w-0 truncate text-[13px] font-medium text-[#92400E] line-through decoration-[#D97706]/45">
                          {entry.gh1}
                        </span>

                        <span className="min-w-0 truncate text-[13.5px] font-semibold text-[#065F46]">
                          {entry.gh2}
                        </span>

                        <span className="min-w-0 truncate rounded-lg border border-[rgba(20,21,23,0.08)] bg-[#F4F3EE] px-2.5 py-1 font-mono text-[11.5px] font-medium text-[#141517]">
                          {renderEquationTokens(entry.equation)}
                        </span>

                        <ChevronDown
                          className={`h-4 w-4 justify-self-end text-[#52555C] transition-transform duration-200 ${
                            isExpanded ? "rotate-180 text-[#059669]" : ""
                          }`}
                        />
                      </div>

                      {/* Mobile & Tablet Scannable Stacked Row (< 1024px) */}
                      <div className="space-y-1.5 lg:hidden">
                        <div className="flex items-center justify-between gap-2">
                          <span className="tabular-mono truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-[#52555C]">
                            {entryNum} · {entry.category}
                          </span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-[#52555C] transition-transform duration-200 ${
                              isExpanded ? "rotate-180 text-[#059669]" : ""
                            }`}
                          />
                        </div>

                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[13px] leading-snug">
                          <span className="font-medium text-[#92400E] line-through decoration-[#D97706]/45 break-words">
                            {entry.gh1}
                          </span>
                          <span className="text-[#8A8D96]" aria-hidden="true">
                            →
                          </span>
                          <span className="font-semibold text-[#065F46] break-words">
                            {entry.gh2}
                          </span>
                        </div>

                        <div className="inline-block max-w-full rounded-lg border border-[rgba(20,21,23,0.08)] bg-[#F4F3EE] px-2.5 py-1 font-mono text-[11px] font-medium text-[#141517] break-words">
                          {renderEquationTokens(entry.equation)}
                        </div>
                      </div>
                    </button>
                  </div>

                  {/* Instant Expand-on-Click Drawer */}
                  {isExpanded && (
                    <div className="border-t border-[rgba(20,21,23,0.06)] bg-[#F4F3EE]/60 px-4 py-3.5 pl-12 sm:pl-14 space-y-3">
                      <p className="max-w-3xl text-[13.5px] leading-[1.6] text-[#4A4D55]">
                        {entry.why}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
                        <div className="flex flex-wrap items-center gap-3">
                          <Link
                            href={entry.docHref}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141517] hover:text-[#059669] transition-colors"
                          >
                            <BookOpen className="h-3.5 w-3.5 text-[#059669]" />
                            <span>Read Official Doc</span>
                            <ArrowRight className="h-3.5 w-3.5 text-[#059669]" />
                          </Link>

                          <span className="tabular-mono text-[11px] text-[#52555C]">
                            Ref: {entry.docTitle}
                          </span>

                          {entry.officialUrl && (
                            <a
                              href={entry.officialUrl}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`Open ${entry.docTitle} on rhino3d.com`}
                              className="inline-flex items-center gap-0.5 font-mono text-[11px] text-[#52555C] hover:text-[#059669]"
                            >
                              <span>rhino3d</span>
                              <ArrowUpRight className="h-3 w-3" />
                            </a>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => askHopper(entry)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#059669]/25 bg-[#059669]/[0.08] px-3 py-1.5 text-xs font-semibold text-[#047857] hover:bg-[#059669] hover:text-white transition-colors"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>Ask Hopper</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
