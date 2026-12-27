"use client";

import React from "react";
import { ChevronDown, ChevronUp, HelpCircle, Layers, X } from "lucide-react";
import {
  formatPearEntry,
  getNodeSpec,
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
  onOpenDocHelp: () => void;
  onClose: () => void;
}

export function GH2InspectorStrip({
  node,
  result,
  collapsed,
  onToggleCollapse,
  onOpenDocHelp,
  onClose,
}: GH2InspectorStripProps) {
  if (!node) return null;

  const spec = getNodeSpec(node);
  const isOfficialSpec = node.kind === "official-spec";
  const orderedMods = sortPinModifiers(result?.appliedModifiers ?? []);
  const nullCount = result?.twigs
    ? result.twigs.reduce(
        (sum, twig) => sum + twig.items.filter((it) => it.pear === null).length,
        0
      )
    : result?.samplePears.filter((entry) => entry.pear === null).length ?? 0;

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
            <GH2ComponentIcon
              kind={node.kind}
              tab={spec.category}
              className="h-3.5 w-3.5"
            />
          </div>
          <div className="min-w-0 flex flex-wrap items-center gap-2">
            <span className="truncate text-xs font-semibold text-[#141517]">
              {node.label || spec.name}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold ${
                isOfficialSpec
                  ? "border border-[#2C3038]/18 bg-white text-[#52555C]"
                  : "bg-[#059669]/12 text-[#047857]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isOfficialSpec ? "bg-[#52555C]" : "bg-[#059669]"
                }`}
              />
              <span>
                {isOfficialSpec ? "Official GH2 Spec Capsule" : "Live 3D Engine"}
              </span>
            </span>
            <span className="tabular-mono rounded-full bg-[#141517]/6 px-2 py-0.5 text-[9.5px] font-semibold text-[#52555C]">
              {result?.pearCount ?? 0} Pears · {result?.twigCount ?? 0} Twigs
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {orderedMods.length > 0 && (
            <span className="hidden sm:inline-flex items-center gap-1 font-mono text-[9.5px] text-[#52555C]">
              <Layers className="h-3 w-3 text-[#059669]" />
              {orderedMods
                .map((m) =>
                  m.id === "remove-nulls" ? `${nullCount} Nulls` : m.shortTag
                )
                .join(" → ")}
            </span>
          )}
          <button
            type="button"
            onClick={onOpenDocHelp}
            aria-label="Open component official documentation"
            className="inline-flex items-center gap-1 rounded-full border border-[#141517]/14 bg-white px-2 py-0.5 font-mono text-[9.5px] font-semibold text-[#141517] hover:border-[#059669] hover:text-[#047857]"
          >
            <HelpCircle className="h-3 w-3 text-[#059669]" />
            <span>? Doc</span>
          </button>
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
