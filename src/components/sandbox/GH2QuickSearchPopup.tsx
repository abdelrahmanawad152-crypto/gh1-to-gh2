"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import {
  GH2_COMPONENT_SPECS,
  type GH2NodeKind,
} from "@/lib/gh2-graph-engine";
import { GH2ComponentIcon } from "./GH2ComponentIcons";

const ALL_KINDS = Object.keys(GH2_COMPONENT_SPECS) as GH2NodeKind[];

const KEYWORD_ALIASES: Record<GH2NodeKind, string> = {
  "number-slider": "range scalar param float int floors twist taper louvers",
  value: "literal text constant string number input",
  panel: "inspector read list stream log output",
  "tower-gen": "pavilion geometry brep facade slabs louvers",
  "assign-meta": "tag metadata strong weak override key value #",
  "extract-meta": "harvest read metadata key",
  "dispatch-meta": "filter split branch route solar floor",
  "display-rule": "tint hide show stroke wipe shader gradient color",
  "dot-from-meta": "label annotation tag 3d rhino dot text",
  shout: "wireless broadcast emit signal channel global",
  listen: "wireless subscribe receive signal channel global",
};

interface GH2QuickSearchPopupProps {
  screenX: number;
  screenY: number;
  containerWidth?: number;
  containerHeight?: number;
  onSelectKind: (kind: GH2NodeKind) => void;
  onClose: () => void;
}

export function GH2QuickSearchPopup({
  screenX,
  screenY,
  containerWidth = 640,
  containerHeight = 480,
  onSelectKind,
  onClose,
}: GH2QuickSearchPopupProps) {
  const [query, setQuery] = useState("");
  const [highlightIdx, setHighlightIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ALL_KINDS.map((k) => GH2_COMPONENT_SPECS[k]);
    return ALL_KINDS.map((k) => GH2_COMPONENT_SPECS[k]).filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        KEYWORD_ALIASES[s.kind].includes(q)
    );
  }, [query]);

  const safeIdx = Math.min(highlightIdx, Math.max(0, matches.length - 1));
  const popupW = Math.min(308, Math.max(240, containerWidth - 24));
  const maxX = Math.max(12, containerWidth - popupW - 12);
  const maxY = Math.max(12, containerHeight - 310);

  return (
    <div
      role="dialog"
      data-gh2-overlay
      data-lenis-prevent
      aria-label="GH2 Quick-Search Component Popup"
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      style={{
        left: `${Math.max(12, Math.min(screenX, maxX))}px`,
        top: `${Math.max(12, Math.min(screenY, maxY))}px`,
        width: `${popupW}px`,
      }}
      className="absolute z-50 overflow-hidden rounded-2xl border border-[#141517]/20 bg-[#FAF9F5]/98 shadow-2xl backdrop-blur-md"
    >
      <div className="flex items-center gap-2 border-b border-[#141517]/10 bg-white px-3 py-2">
        <Search className="h-3.5 w-3.5 text-[#059669]" />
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
              setHighlightIdx((i) => Math.min(matches.length - 1, i + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setHighlightIdx((i) => Math.max(0, i - 1));
            } else if (e.key === "Enter") {
              e.preventDefault();
              if (matches[safeIdx]) onSelectKind(matches[safeIdx].kind);
            } else if (e.key === "Escape") {
              e.preventDefault();
              onClose();
            }
          }}
          placeholder="Spawn GH2 component (Slider, Meta, Dot...)"
          className="w-full bg-transparent text-xs text-[#141517] placeholder:text-[#8A8D96] focus:outline-none"
        />
      </div>

      <div
        data-lenis-prevent
        className="max-h-[248px] divide-y divide-[#141517]/8 overflow-y-auto overscroll-contain"
      >
        {matches.map((spec, idx) => {
          const active = idx === safeIdx;
          return (
            <button
              key={spec.kind}
              type="button"
              onClick={() => onSelectKind(spec.kind)}
              onMouseEnter={() => setHighlightIdx(idx)}
              className={`flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors ${
                active ? "bg-[#059669]/12" : "hover:bg-white/80"
              }`}
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#141517]/12 bg-white text-[#141517]">
                <GH2ComponentIcon kind={spec.kind} className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-[#141517]">
                    {spec.name}
                  </span>
                  <span className="tabular-mono rounded bg-[#EAE8E1] px-1.5 py-0.5 text-[9px] text-[#52555C]">
                    {spec.category}
                  </span>
                </div>
                <div className="truncate text-[10px] text-[#52555C]">
                  {spec.description}
                </div>
              </div>
            </button>
          );
        })}

        {matches.length === 0 && (
          <div className="px-3 py-4 text-center text-xs text-[#52555C]">
            No components match &ldquo;{query}&rdquo;
          </div>
        )}
      </div>
    </div>
  );
}
