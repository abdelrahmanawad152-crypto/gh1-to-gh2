"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowUpRight, BookOpen, Search, Sparkles, X } from "lucide-react";
import {
  searchGh2Client,
  type RosettaEntry,
  type SearchDocItem,
} from "@/lib/gh2-search-client";

interface SpotlightModalProps {
  open: boolean;
  onClose: () => void;
}

export function SpotlightModal({ open, onClose }: SpotlightModalProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [rosettaHits, setRosettaHits] = useState<RosettaEntry[]>([]);
  const [docHits, setDocHits] = useState<SearchDocItem[]>([]);
  const [totalDocs, setTotalDocs] = useState(2031);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const totalResults = rosettaHits.length + docHits.length;

  const activateItem = useCallback(
    (idx: number) => {
      if (idx < rosettaHits.length) {
        const r = rosettaHits[idx];
        if (!r) return;
        window.dispatchEvent(
          new CustomEvent("gh2:ask-hopper", {
            detail: {
              question: `Explain ${r.gh1} -> ${r.gh2}`,
              contextLabel: `Rosetta · ${r.category}`,
            },
          })
        );
        onClose();
        return;
      }

      const doc = docHits[idx - rosettaHits.length];
      if (!doc) return;
      router.push(`/docs/${doc.category}/${doc.slug}`);
      onClose();
    },
    [docHits, onClose, rosettaHits, router]
  );

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 20);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => (totalResults > 0 ? (prev + 1) % totalResults : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) =>
          totalResults > 0 ? (prev - 1 + totalResults) % totalResults : 0
        );
      } else if (e.key === "Enter" && totalResults > 0) {
        e.preventDefault();
        activateItem(Math.min(activeIndex, totalResults - 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activateItem, activeIndex, onClose, open, totalResults]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const t0 = performance.now();
        const res = await searchGh2Client(query, 8, 5);
        const elapsed = Number((performance.now() - t0).toFixed(1));
        if (!active) return;
        setRosettaHits(res.rosettaHits);
        setDocHits(res.docHits);
        setTotalDocs(res.totalDocs);
        setLatencyMs(elapsed);
        setActiveIndex(0);
      } finally {
        if (active) setLoading(false);
      }
    }, 8);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [open, query]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rosetta and Grasshopper 2 Documentation Spotlight"
      data-lenis-prevent
      className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-16 pb-4 sm:px-4 sm:pt-20 sm:pb-8 bg-[#141517]/20 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="liquid-glass-drawer w-full max-w-2xl">
        <div className="liquid-glass-drawer-inner bg-white/88 border border-[#141517]/10 overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#141517]/10 focus-within:ring-1 focus-within:ring-[#059669]/40">
            <Search className="h-4 w-4 shrink-0 text-[#047857]" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search GH1 nodes, Meta Data, #, Pin Modifiers, Display Rules..."
              className="w-full bg-transparent text-base sm:text-sm text-[#141517] placeholder:text-[#52555C] focus:outline-none focus-visible:outline-none"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close search spotlight"
              className="inline-flex h-8 w-8 sm:h-7 sm:w-7 items-center justify-center rounded-full text-[#52555C] hover:bg-[#141517]/8 hover:text-[#141517]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div
            data-lenis-prevent
            className="max-h-[60dvh] overflow-y-auto overscroll-contain p-3 space-y-4"
          >
            <div className="flex items-center justify-between px-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[#52555C]">
              <span>
                {loading
                  ? "Searching..."
                  : `${rosettaHits.length} Rosetta · ${docHits.length} Docs`}
                {latencyMs !== null && !loading && (
                  <span className="ml-2 text-[#059669]">({latencyMs} ms)</span>
                )}
              </span>
              <span className="tabular-mono">
                {totalDocs.toLocaleString("en-US")} Official GH2 Pages
              </span>
            </div>

            {rosettaHits.length > 0 && (
              <div className="space-y-1.5">
                <div className="px-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#059669]">
                  Rosetta Mappings (GH1 → GH2 · Ask Hopper)
                </div>
                {rosettaHits.map((r, idx) => {
                  const selected = activeIndex === idx;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => activateItem(idx)}
                      className={`w-full text-left rounded-2xl border px-3 py-2.5 transition-colors ${
                        selected
                          ? "border-[#059669]/40 bg-white/80"
                          : "border-transparent hover:border-[#059669]/25 hover:bg-white/60"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#141517]">
                          <span className="text-[#D97706]">{r.gh1}</span>
                          <span className="mx-1.5 text-[#8A8D96]">→</span>
                          <span className="text-[#059669]">{r.gh2}</span>
                        </span>
                        <span className="tabular-mono rounded-full bg-[#059669]/10 px-2 py-0.5 text-[10px] text-[#059669]">
                          {r.equation}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#52555C]">{r.why}</p>
                    </button>
                  );
                })}
              </div>
            )}

            {docHits.length > 0 && (
              <div className="space-y-1.5">
                <div className="px-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#52555C]">
                  Official Rhino 9.4 Documentation
                </div>
                {docHits.map((doc, idx) => {
                  const combinedIdx = rosettaHits.length + idx;
                  const selected = activeIndex === combinedIdx;
                  return (
                    <div
                      key={doc.id}
                      onMouseEnter={() => setActiveIndex(combinedIdx)}
                      className={`flex items-start justify-between gap-3 rounded-2xl border px-3 py-2.5 transition-colors ${
                        selected
                          ? "border-[#059669]/40 bg-white/80"
                          : "border-transparent hover:border-[#141517]/12 hover:bg-white/60"
                      }`}
                    >
                      <Link
                        href={`/docs/${doc.category}/${doc.slug}`}
                        onClick={onClose}
                        className="min-w-0 flex-1 space-y-1"
                      >
                        <div className="flex items-center gap-2">
                          <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
                          <span className="truncate text-sm font-medium text-[#141517]">
                            {doc.title}
                          </span>
                          <span className="tabular-mono rounded-full border border-[#141517]/10 px-2 py-0.5 text-[10px] uppercase text-[#52555C]">
                            {doc.category}
                          </span>
                        </div>
                        <p className="line-clamp-2 text-xs leading-relaxed text-[#52555C]">
                          {doc.summary}
                        </p>
                      </Link>
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open ${doc.title} on rhino3d.com`}
                        className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#8A8D96] hover:bg-[#141517]/8 hover:text-[#059669]"
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </a>
                    </div>
                  );
                })}
              </div>
            )}

            {!loading && rosettaHits.length === 0 && docHits.length === 0 && (
              <div className="flex flex-col items-center justify-center py-10 text-center text-xs text-[#52555C]">
                <Sparkles className="mb-2 h-5 w-5 text-[#059669]" />
                No direct matches for &ldquo;{query}&rdquo;. Try <code className="mx-1 font-mono">Pear</code>,{" "}
                <code className="mx-1 font-mono">Shout</code>, or <code className="mx-1 font-mono">Graft</code>.
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#141517]/8 bg-white/55 px-4 py-2.5 font-mono text-[10.5px] text-[#52555C]">
            <span>↑↓ Navigate · Enter Open · Esc Close</span>
            <div className="flex items-center gap-3">
              <Link href="/rosetta" onClick={onClose} className="inline-flex items-center gap-1 text-[#059669] hover:underline">
                <span>All Rosetta</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
              <Link href="/docs" onClick={onClose} className="inline-flex items-center gap-1 text-[#141517] hover:text-[#059669] hover:underline">
                <span>All 2,031 Docs</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
