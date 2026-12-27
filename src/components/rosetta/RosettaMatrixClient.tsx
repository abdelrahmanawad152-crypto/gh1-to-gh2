"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BookOpen, LayoutGrid, Search, Sparkles, Table2 } from "lucide-react";
import type { EnrichedRosettaRecord } from "@/lib/gh2-docs-server";

export function RosettaMatrixClient({
  entries,
}: {
  entries: EnrichedRosettaRecord[];
}) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of entries) {
      counts.set(e.category, (counts.get(e.category) ?? 0) + 1);
    }
    return [
      { name: "All", count: entries.length },
      ...Array.from(counts.entries()).map(([name, count]) => ({ name, count })),
    ];
  }, [entries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (selectedCategory !== "All" && e.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const hay = `${e.category} ${e.gh1} ${e.gh2} ${e.equation} ${e.why}`.toLowerCase();
      return hay.includes(q);
    });
  }, [entries, query, selectedCategory]);

  const askHopper = (entry: EnrichedRosettaRecord) => {
    window.dispatchEvent(
      new CustomEvent("gh2:ask-hopper", {
        detail: {
          question: `Explain ${entry.gh1} -> ${entry.gh2} in Grasshopper 2`,
          contextLabel: `Rosetta · ${entry.category}`,
        },
      })
    );
  };

  return (
    <main id="main-content" className="drafting-plane min-h-screen px-4 sm:px-6 pt-20 md:pt-28 pb-24 md:pb-28 md:px-12">
      <div className="mx-auto max-w-6xl space-y-8 md:space-y-10">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-6 border-b border-[#141517]/12 pb-8">
          <div className="max-w-3xl space-y-3">
            <span className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#059669]">
              GH1 → GH2 TRANSLATION MATRIX · {entries.length} CURATED PATTERNS
            </span>
            <h1 className="text-[clamp(2rem,6vw,3.75rem)] font-semibold tracking-[-0.035em] text-[#141517]">
              The Rosetta Stone
            </h1>
            <p className="text-sm md:text-base leading-relaxed text-[#52555C]">
              Direct mental-model translations for experienced Grasshopper 1 users — pairing
              iconography equations with deep links into the 2,031 official Rhino 9.4 GH2 docs.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-[#141517]/15 bg-[#EAE8E1]/60 p-1 font-mono text-[11px]">
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 ${
                viewMode === "cards"
                  ? "bg-[#141517] text-[#F4F3EE]"
                  : "text-[#52555C] hover:text-[#141517]"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Equation Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 ${
                viewMode === "table"
                  ? "bg-[#141517] text-[#F4F3EE]"
                  : "text-[#52555C] hover:text-[#141517]"
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              <span>Matrix Table</span>
            </button>
          </div>
        </header>

        {/* Search + Category Filter Strip */}
        <section aria-label="Filter Rosetta mappings" className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 md:gap-4">
            <div className="relative w-full md:max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#059669]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter GH1 nodes, Pin Modifiers, Display Rules, Shout..."
                className="w-full rounded-full border border-[#141517]/15 bg-white/80 py-2.5 pl-10 pr-4 text-base sm:text-sm text-[#141517] placeholder:text-[#52555C] focus:border-[#059669] focus:outline-none"
              />
            </div>
            <span className="tabular-mono text-xs text-[#52555C]">
              Showing {filtered.length} of {entries.length} entries
            </span>
          </div>

          <div
            data-lenis-prevent
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap"
          >
            {categories.map((cat) => {
              const active = selectedCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "border-[#047857] bg-[#047857] text-white"
                      : "border-[#141517]/14 bg-[#F4F3EE] text-[#52555C] hover:border-[#059669]/40 hover:text-[#141517]"
                  }`}
                >
                  {cat.name}{" "}
                  <span className="tabular-mono opacity-75">({cat.count})</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Results */}
        {viewMode === "cards" ? (
          <div className="grid gap-5 md:grid-cols-2">
            {filtered.map((entry) => (
              <article
                key={entry.id}
                className="flex min-w-0 flex-col justify-between border border-[#141517]/14 bg-[#F4F3EE] p-4 sm:p-5 transition-colors hover:border-[#059669]/50 break-words"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="tabular-mono text-[10px] uppercase tracking-[0.12em] text-[#52555C]">
                      {entry.category}
                    </span>
                    <span className="tabular-mono rounded-full bg-[#059669]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#047857]">
                      {entry.equation}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="text-xs font-medium text-[#B45309]">
                      GH1: {entry.gh1}
                    </div>
                    <h2 className="text-lg font-semibold tracking-tight text-[#059669]">
                      GH2: {entry.gh2}
                    </h2>
                  </div>

                  <p className="text-sm leading-relaxed text-[#52555C]">{entry.why}</p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#141517]/10 pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {entry.docHref && (
                      <Link
                        href={entry.docHref}
                        className="inline-flex items-center gap-1 rounded-full border border-[#141517]/15 px-3 py-1 font-mono text-[10.5px] font-medium text-[#141517] hover:border-[#059669] hover:text-[#059669]"
                      >
                        <BookOpen className="h-3 w-3 text-[#059669]" />
                        <span>{entry.docTitle ?? "Official Doc"}</span>
                      </Link>
                    )}
                    {entry.officialUrl && (
                      <a
                        href={entry.officialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-0.5 font-mono text-[10.5px] text-[#52555C] hover:text-[#059669]"
                      >
                        <span>Rhino3D</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => askHopper(entry)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#059669]/10 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[#047857] hover:bg-[#059669] hover:text-white transition-colors"
                  >
                    <Sparkles className="h-3 w-3" />
                    <span>Ask Hopper</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div
            data-lenis-prevent
            className="max-w-full overflow-x-auto rounded-xl border border-[#141517]/14 bg-[#F4F3EE]"
          >
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#141517]/15 bg-[#EAE8E1]/60 font-mono text-[10px] uppercase tracking-[0.12em] text-[#52555C]">
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">GH1 Muscle Memory</th>
                  <th className="px-4 py-3">GH2 Native Paradigm</th>
                  <th className="px-4 py-3">Equation</th>
                  <th className="px-4 py-3 text-right">Refs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141517]/10">
                {filtered.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#EAE8E1]/35">
                    <td className="px-4 py-3 font-mono text-[11px] text-[#52555C] whitespace-nowrap">
                      {entry.category}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#B45309]">{entry.gh1}</td>
                    <td className="px-4 py-3 font-semibold text-[#059669]">{entry.gh2}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#141517] whitespace-nowrap">
                      {entry.equation}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                      {entry.docHref && (
                        <Link
                          href={entry.docHref}
                          className="font-mono text-[11px] text-[#059669] hover:underline"
                        >
                          Doc
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => askHopper(entry)}
                        className="font-mono text-[11px] text-[#141517] hover:text-[#059669]"
                      >
                        Ask
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
