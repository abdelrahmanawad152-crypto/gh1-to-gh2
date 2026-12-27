"use client";

import React from "react";
import { ChevronDown, ChevronUp, Layers, X } from "lucide-react";
import {
  formatPearEntry,
  GH2_COMPONENT_SPECS,
  sortPinModifiers,
  type GH2Node,
  type NodeEvalResult,
} from "@/lib/gh2-graph-engine";
import { GH2ComponentIcon } from "./GH2ComponentIcons";

interface GH2InspectorStripProps {
  node: GH2Node | null;
  result: NodeEvalResult | undefined;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onClose: () => void;
}

export function GH2InspectorStrip({
  node,
  result,
  collapsed,
  onToggleCollapse,
  onClose,
}: GH2InspectorStripProps) {
  if (!node) return null;

  const spec = GH2_COMPONENT_SPECS[node.kind];
  const orderedMods = sortPinModifiers(result?.appliedModifiers ?? []);

  return (
    <aside
      aria-label="GH2 Live Output Pear Inspector"
      data-lenis-prevent
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      className="relative z-30 shrink-0 border-t border-[#141517]/14 bg-[#FAF9F5]/95 backdrop-blur-md"
    >
      {/* Strip Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 pr-4 lg:pr-[320px]">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#141517]/12 bg-white text-[#141517]">
            <GH2ComponentIcon kind={node.kind} className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-xs font-semibold text-[#141517]">
                {node.label || spec.name}
              </span>
              <span className="tabular-mono rounded-full bg-[#059669]/12 px-2 py-0.5 text-[9.5px] font-semibold text-[#047857]">
                {result?.pearCount ?? 0} Pears · {result?.twigCount ?? 0} Twigs
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {orderedMods.length > 0 && (
            <span className="hidden sm:inline-flex items-center gap-1 font-mono text-[9.5px] text-[#52555C]">
              <Layers className="h-3 w-3 text-[#059669]" />
              {orderedMods.map((m) => m.shortTag).join(" → ")}
            </span>
          )}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand inspector strip" : "Collapse inspector strip"}
            className="rounded-md p-1 text-[#52555C] hover:bg-[#141517]/8 hover:text-[#141517]"
          >
            {collapsed ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector strip"
            className="rounded-md p-1 text-[#52555C] hover:bg-[#141517]/8 hover:text-[#141517]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Live Output Pears Stream */}
      {!collapsed && (
        <div
          data-lenis-prevent
          className="max-h-[124px] overflow-y-auto border-t border-[#141517]/8 bg-white/75 px-3.5 py-2 pr-4 lg:pr-[320px] font-mono text-[10.5px] leading-relaxed"
        >
          {result?.warning ? (
            <div className="text-[#B45309]">⚠ {result.warning}</div>
          ) : result && result.samplePears.length > 0 ? (
            <div className="space-y-0.5">
              {result.samplePears.map((entry, idx) => (
                <div
                  key={`${entry.site}-${idx}`}
                  className="truncate text-[#141517]"
                  title={formatPearEntry(entry.site, entry.pear)}
                >
                  <span className="text-[#059669]">{entry.site}</span>{" "}
                  <span className="text-[#52555C]">
                    {formatPearEntry(entry.site, entry.pear)
                      .replace(entry.site, "")
                      .trimStart()}
                  </span>
                </div>
              ))}
            </div>
          ) : result?.scalarPreview ? (
            <div className="text-[#141517]">Output: {result.scalarPreview}</div>
          ) : (
            <div className="text-[#52555C]">No live Pears emitted yet.</div>
          )}
        </div>
      )}
    </aside>
  );
}
