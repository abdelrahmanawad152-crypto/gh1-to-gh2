"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, Search, Sparkles } from "lucide-react";
import type MiniSearch from "minisearch";
import {
  loadSearchBundle,
  type SearchDocItem,
} from "@/lib/gh2-search-client";

interface DocsBrowserClientProps {
  counts: {
    topic: number;
    spec: number;
    term: number;
  };
  total: number;
  generatedAt: string;
  initialItems: SearchDocItem[];
}

const PAGE_SIZE = 48;

export function DocsBrowserClient({
  counts,
  total,
  generatedAt,
  initialItems,
}: DocsBrowserClientProps) {
  const [allItems, setAllItems] = useState<SearchDocItem[] | null>(null);
  const docsByIdRef = useRef<Map<string, SearchDocItem> | null>(null);
  const miniSearchRef = useRef<MiniSearch<SearchDocItem> | null>(null);

  const [category, setCategory] = useState<"all" | "topic" | "spec" | "term">("all");
  const [query, setQuery] = useState("");
  const [searchMatches, setSearchMatches] = useState<SearchDocItem[] | null>(null);
  const [searchTimeMs, setSearchTimeMs] = useState<number | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    void loadSearchBundle().then((bundle) => {
      if (!active) return;
      docsByIdRef.current = bundle.docsById;
      miniSearchRef.current = bundle.miniSearch;
      setAllItems(Array.from(bundle.docsById.values()));
    });
    return () => {
      active = false;
    };
  }, []);

  const handleQueryChange = (nextQuery: string) => {
    setQuery(nextQuery);
    setPage(1);

    const trimmed = nextQuery.trim();
    if (!trimmed) {
      setSearchMatches(null);
      setSearchTimeMs(null);
      return;
    }

    const ms = miniSearchRef.current;
    const map = docsByIdRef.current;
    if (ms && map) {
      const t0 = performance.now();
      const hits = ms.search(trimmed);
      const dt = Number((performance.now() - t0).toFixed(2));
      setSearchMatches(
        hits
          .map((h) => map.get(String(h.id)))
          .filter((d): d is SearchDocItem => Boolean(d))
      );
      setSearchTimeMs(dt);
    } else {
      const qLower = trimmed.toLowerCase();
      const source = allItems ?? initialItems;
      setSearchMatches(
        source.filter(
          (d) =>
            d.title.toLowerCase().includes(qLower) ||
            d.summary.toLowerCase().includes(qLower)
        )
      );
      setSearchTimeMs(null);
    }
  };

  const filtered = useMemo(() => {
    const base = searchMatches ?? allItems ?? initialItems;
    if (category === "all") return base;
    return base.filter((d) => d.category === category);
  }, [allItems, category, initialItems, searchMatches]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <main id="main-content" className="drafting-plane min-h-screen overflow-x-clip px-4 sm:px-6 pt-20 md:pt-24 pb-24 md:pb-28 md:px-12">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#141517]/12 pb-8">
          <div className="max-w-3xl space-y-2.5">
            <span className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#059669]">
              OFFICIAL RHINO 9.4 GRASSHOPPER 2 DOCUMENTATION
            </span>
            <h1 className="text-[clamp(2rem,6vw,3.75rem)] font-semibold tracking-[-0.035em] text-[#141517]">
              GH2 Docs Archive
            </h1>
            <p className="text-sm md:text-base leading-relaxed text-[#52555C]">
              Every ingested McNeel Topic, Component Spec, and Glossary Term — indexed locally for
              instant MiniSearch lookup and deep Hopper tutoring.
            </p>
          </div>
          <div className="tabular-mono text-xs text-[#52555C]">
            <div>{total.toLocaleString("en-US")} Pages Indexed</div>
            {generatedAt && (
              <div className="text-[10.5px] text-[#52555C]">
                Crawled {new Date(generatedAt).toLocaleDateString("en-US")}
              </div>
            )}
          </div>
        </header>

        {/* Search + Category Tabs */}
        <section aria-label="Filter documentation" className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 md:gap-4">
            <div className="relative w-full md:max-w-lg">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#059669]" />
              <input
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder="Search all 2,031 topics, specs, and terms (e.g., Meta Data, Shout, Isovist)..."
                className="w-full rounded-full border border-[#141517]/15 bg-white/85 py-2.5 pl-10 pr-4 text-base sm:text-sm text-[#141517] placeholder:text-[#52555C] focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/25 focus:outline-none"
              />
            </div>

            <div className="tabular-mono flex min-h-[24px] items-center gap-3 text-xs text-[#52555C]">
              <span>
                {filtered.length.toLocaleString("en-US")} match
                {filtered.length === 1 ? "" : "es"}
              </span>
              {query.trim() && searchTimeMs !== null && (
                <span className="rounded-full bg-[#059669]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#059669]">
                  {searchTimeMs} ms
                </span>
              )}
              {!allItems && (
                <span className="text-[10.5px] text-[#52555C]">Loading full index...</span>
              )}
            </div>
          </div>

          <div
            data-lenis-prevent
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap"
          >
            {(
              [
                { id: "all", label: "All Docs", count: total },
                { id: "topic", label: "Topics", count: counts.topic },
                { id: "spec", label: "Specs", count: counts.spec },
                { id: "term", label: "Terms", count: counts.term },
              ] as const
            ).map((tab) => {
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setCategory(tab.id);
                    setPage(1);
                  }}
                  className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "border-[#141517] bg-[#141517] text-[#F4F3EE]"
                      : "border-[#141517]/15 bg-[#F4F3EE] text-[#52555C] hover:border-[#059669] hover:text-[#141517]"
                  }`}
                >
                  {tab.label}{" "}
                  <span className="tabular-mono opacity-75">
                    ({tab.count.toLocaleString("en-US")})
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Hairline Architectural Index List */}
        <div className="divide-y divide-[#141517]/10 border-y border-[#141517]/14 bg-[#F4F3EE]">
          {pageItems.map((doc) => (
            <article
              key={doc.id}
              className="flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-[#EAE8E1]/40 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`tabular-mono rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      doc.category === "topic"
                        ? "bg-[#059669]/12 text-[#047857]"
                        : doc.category === "spec"
                        ? "bg-[#141517]/8 text-[#141517]"
                        : "bg-[#D97706]/12 text-[#B45309]"
                    }`}
                  >
                    {doc.category}
                  </span>
                  <Link
                    href={`/docs/${doc.category}/${doc.slug}`}
                    className="inline-flex min-w-0 max-w-full items-center gap-1.5 text-base font-semibold tracking-tight text-[#141517] hover:text-[#059669] break-words"
                  >
                    <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
                    <span className="break-words">{doc.title}</span>
                  </Link>
                </div>
                <p className="line-clamp-2 break-words text-xs leading-relaxed text-[#52555C]">
                  {doc.summary}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent("gh2:ask-hopper", {
                        detail: {
                          question: `Explain ${doc.title} in Grasshopper 2`,
                          contextLabel: `${doc.category}: ${doc.title}`,
                        },
                      })
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-[#059669]/25 bg-[#059669]/8 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[#047857] hover:bg-[#059669] hover:text-white transition-colors"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>Ask Hopper</span>
                </button>
                <a
                  href={doc.url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open official Rhino 9.4 documentation for ${doc.title}`}
                  className="inline-flex items-center gap-1 rounded-full border border-[#141517]/14 px-2.5 py-1 font-mono text-[10.5px] text-[#52555C] hover:border-[#141517] hover:text-[#141517]"
                >
                  <span>rhino3d</span>
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              </div>
            </article>
          ))}

          {pageItems.length === 0 && (
            <div className="py-12 text-center text-sm text-[#52555C]">
              No documentation pages match &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-full border border-[#141517]/15 px-3.5 py-1.5 font-mono text-xs disabled:opacity-40 hover:border-[#059669]"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </button>

            <span className="tabular-mono text-xs text-[#52555C]">
              Page {safePage} of {totalPages}
            </span>

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-full border border-[#141517]/15 px-3.5 py-1.5 font-mono text-xs disabled:opacity-40 hover:border-[#059669]"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
