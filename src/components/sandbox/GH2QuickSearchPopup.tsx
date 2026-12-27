"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import type { LiveGH2NodeKind } from "@/lib/gh2-graph-engine";
import {
  fuzzySearchAllComponents,
  type FuzzyComponentMatch,
  type OfficialGH2SpecItem,
} from "@/lib/gh2-spec-catalog";
import { GH2ComponentIcon } from "./GH2ComponentIcons";

interface GH2QuickSearchPopupProps {
  screenX: number;
  screenY: number;
  containerWidth?: number;
  containerHeight?: number;
  officialSpecs: OfficialGH2SpecItem[];
  onSelectLiveKind: (kind: LiveGH2NodeKind, numericPreset?: number) => void;
  onSelectOfficialSpec: (spec: OfficialGH2SpecItem) => void;
  onClose: () => void;
}

export function GH2QuickSearchPopup({
  screenX,
  screenY,
  containerWidth = 640,
  containerHeight = 480,
  officialSpecs,
  onSelectLiveKind,
  onSelectOfficialSpec,
  onClose,
}: GH2QuickSearchPopupProps) {
  const [query, setQuery] = useState("");
  const [tierFilter, setTierFilter] = useState<"all" | "live" | "official-spec">(
    "all"
  );
  const [highlightIdx, setHighlightIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const numericLiteral = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return !Number.isNaN(n) && /^-?\d+(?:\.\d+)?$/.test(trimmed) ? n : null;
  }, [query]);

  const searchResult = useMemo(
    () =>
      fuzzySearchAllComponents(query, officialSpecs, {
        limit: 55,
        tierFilter,
      }),
    [officialSpecs, query, tierFilter]
  );

  const matches = searchResult.results;
  const totalSelectable = matches.length + (numericLiteral !== null ? 1 : 0);
  const safeIdx = Math.min(highlightIdx, Math.max(0, totalSelectable - 1));

  const popupW = Math.min(368, Math.max(264, containerWidth - 24));
  const maxX = Math.max(12, containerWidth - popupW - 12);
  const maxY = Math.max(12, containerHeight - 365);

  const activateAt = (idx: number) => {
    if (numericLiteral !== null && idx === 0) {
      onSelectLiveKind("number-slider", numericLiteral);
      return;
    }
    const offsetIdx = numericLiteral !== null ? idx - 1 : idx;
    const chosen: FuzzyComponentMatch | undefined = matches[offsetIdx];
    if (!chosen) return;
    if (chosen.tier === "live" && chosen.liveKind) {
      onSelectLiveKind(chosen.liveKind);
    } else if (chosen.officialSpec) {
      onSelectOfficialSpec(chosen.officialSpec);
    }
  };

  return (
    <div
      role="dialog"
      data-gh2-overlay
      data-lenis-prevent
      aria-label="GH2 Fuzzy Component Search Popup"
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      style={{
        left: `${Math.max(12, Math.min(screenX, maxX))}px`,
        top: `${Math.max(12, Math.min(screenY, maxY))}px`,
        width: `${popupW}px`,
      }}
      className="absolute z-50 overflow-hidden rounded-2xl border-[1.25px] border-[#2C3038]/28 bg-[#FAF9F5]/98 shadow-2xl backdrop-blur-md"
    >
      {/* Search Header */}
      <div className="flex items-center gap-2 border-b border-[#141517]/10 bg-white px-3 py-2.5">
        <Search className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setHighlightIdx(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setHighlightIdx((i) => Math.min(totalSelectable - 1, i + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setHighlightIdx((i) => Math.max(0, i - 1));
            } else if (e.key === "Enter" && totalSelectable > 0) {
              e.preventDefault();
              activateAt(safeIdx);
            } else if (e.key === "Escape") {
              e.preventDefault();
              onClose();
            }
          }}
          placeholder={`Search 20 Live + ${officialSpecs.length.toLocaleString(
            "en-US"
          )} GH2 Specs (e.g. Clean Tree, Isovist)...`}
          className="w-full bg-transparent text-base sm:text-xs text-[#141517] placeholder:text-[#8A8D96] focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear quick search"
            className="rounded-full p-0.5 text-[#52555C] hover:bg-[#141517]/8"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Tier Filter + Latency Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-[#141517]/8 bg-[#F4F3EE]/85 px-3 py-1.5">
        <div className="flex items-center gap-1">
          {(
            [
              { id: "all", label: "All" },
              { id: "live", label: `Live (${searchResult.liveCount})` },
              {
                id: "official-spec",
                label: `Specs (${officialSpecs.length.toLocaleString("en-US")})`,
              },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setTierFilter(f.id);
                setHighlightIdx(0);
              }}
              className={`rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold transition-colors ${
                tierFilter === f.id
                  ? "bg-[#141517] text-[#F4F3EE]"
                  : "text-[#52555C] hover:text-[#141517]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <span className="tabular-mono font-mono text-[9.5px] font-medium text-[#059669]">
          {searchResult.elapsedMs} ms
        </span>
      </div>

      {/* Results List */}
      <div
        data-lenis-prevent
        className="max-h-[268px] divide-y divide-[#141517]/8 overflow-y-auto overscroll-contain"
      >
        {numericLiteral !== null && (
          <button
            type="button"
            onClick={() => activateAt(0)}
            onMouseEnter={() => setHighlightIdx(0)}
            className={`flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors ${
              safeIdx === 0 ? "bg-[#059669]/12" : "hover:bg-white/85"
            }`}
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#059669]/35 bg-white text-[#059669]">
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#141517]">
                  Create Slider = {numericLiteral}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#059669]/12 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#047857]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
                  Live
                </span>
              </div>
              <div className="text-[10px] text-[#52555C]">
                Instant numeric slider initialized to {numericLiteral}
              </div>
            </div>
          </button>
        )}

        {matches.map((item, idx) => {
          const combinedIdx = numericLiteral !== null ? idx + 1 : idx;
          const active = combinedIdx === safeIdx;
          const isLive = item.tier === "live";

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => activateAt(combinedIdx)}
              onMouseEnter={() => setHighlightIdx(combinedIdx)}
              className={`flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors ${
                active ? "bg-[#059669]/12" : "hover:bg-white/85"
              }`}
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#2C3038]/18 bg-white text-[#141517]">
                <GH2ComponentIcon
                  kind={isLive && item.liveKind ? item.liveKind : "official-spec"}
                  tab={item.tab}
                  className="h-4 w-4"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="truncate text-xs font-semibold text-[#141517]">
                    {item.title}
                  </span>
                  <div className="flex shrink-0 items-center gap-1">
                    {isLive ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#059669]/12 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#047857]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
                        Live
                      </span>
                    ) : (
                      <span className="rounded bg-[#EAE8E1] px-1.5 py-0.5 font-mono text-[9px] font-medium text-[#52555C]">
                        Spec
                      </span>
                    )}
                    <span className="tabular-mono rounded border border-[#141517]/10 bg-white px-1.5 py-0.5 font-mono text-[9px] text-[#52555C]">
                      {item.tab}
                    </span>
                  </div>
                </div>
                <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px] text-[#52555C]">
                  <span className="truncate">{item.description}</span>
                  <span className="tabular-mono shrink-0 font-mono text-[9px] text-[#8A8D96]">
                    {item.pinSignature}
                  </span>
                </div>
              </div>
            </button>
          );
        })}

        {totalSelectable === 0 && (
          <div className="px-3 py-5 text-center text-xs text-[#52555C]">
            No components match &ldquo;{query}&rdquo;
          </div>
        )}
      </div>
    </div>
  );
}
