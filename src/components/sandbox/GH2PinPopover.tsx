"use client";

import React from "react";
import { X } from "lucide-react";
import {
  PIN_MODIFIER_ORDER,
  sortPinModifiers,
  type PinModifierId,
} from "@/lib/gh2-graph-engine";

interface GH2PinPopoverProps {
  nodeLabel: string;
  pinLabel: string;
  pinDir: "in" | "out";
  activeMods: PinModifierId[];
  pearCount: number;
  twigCount: number;
  anchorX: number;
  anchorY: number;
  containerWidth?: number;
  containerHeight?: number;
  onToggleModifier: (mod: PinModifierId) => void;
  onClose: () => void;
}

export function GH2PinPopover({
  nodeLabel,
  pinLabel,
  pinDir,
  activeMods,
  pearCount,
  twigCount,
  anchorX,
  anchorY,
  containerWidth = 640,
  containerHeight = 480,
  onToggleModifier,
  onClose,
}: GH2PinPopoverProps) {
  const ordered = sortPinModifiers(activeMods);
  const popW = Math.min(292, Math.max(240, containerWidth - 24));
  const maxX = Math.max(12, containerWidth - popW - 12);
  const maxY = Math.max(12, containerHeight - 310);

  return (
    <div
      role="dialog"
      data-gh2-overlay
      data-lenis-prevent
      aria-label={`Pin Inspector for ${nodeLabel} ${pinLabel}`}
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      style={{
        left: `${Math.max(12, Math.min(anchorX, maxX))}px`,
        top: `${Math.max(12, Math.min(anchorY, maxY))}px`,
        width: `${popW}px`,
      }}
      className="absolute z-40 rounded-2xl border border-[#141517]/18 bg-[#FAF9F5]/98 p-3.5 shadow-2xl backdrop-blur-md space-y-3"
    >
      <div className="flex items-start justify-between gap-2 border-b border-[#141517]/10 pb-2">
        <div>
          <div className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#059669]">
            GH2 Pin Inspector · {pinDir === "in" ? "Input" : "Output"}
          </div>
          <div className="text-xs font-semibold text-[#141517]">
            {nodeLabel} → <span className="font-mono">{pinLabel}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close pin inspector"
          className="rounded-full p-1 text-[#52555C] hover:bg-[#141517]/8 hover:text-[#141517]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Toggleable Pin Modifier Pills */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between font-mono text-[10px] text-[#52555C]">
          <span>Toggle Modifiers</span>
          <span>
            {pearCount} Pears · {twigCount} Twigs
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {PIN_MODIFIER_ORDER.map((mod) => {
            const on = activeMods.includes(mod.id);
            return (
              <button
                key={mod.id}
                type="button"
                title={mod.hint}
                onClick={() => onToggleModifier(mod.id)}
                className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left font-mono text-[10.5px] transition-colors ${
                  on
                    ? "border-[#059669] bg-[#059669]/12 font-semibold text-[#141517]"
                    : "border-[#141517]/12 bg-white text-[#52555C] hover:border-[#141517]/30"
                }`}
              >
                <span className="truncate">{mod.label}</span>
                <span
                  className="ml-1.5 h-2.5 w-2.5 shrink-0 rounded-full border"
                  style={{
                    backgroundColor: on ? mod.color : "transparent",
                    borderColor: on ? mod.color : "#8A8D96",
                  }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Fixed Internal Execution Order */}
      <div className="rounded-xl border border-[#141517]/10 bg-white/85 px-2.5 py-2 space-y-1">
        <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#52555C]">
          Fixed Internal Execution Order
        </div>
        {ordered.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1 font-mono text-[10px] text-[#141517]">
            {ordered.map((m, idx) => (
              <React.Fragment key={m.id}>
                <span className="inline-flex items-center gap-1 rounded bg-[#EAE8E1] px-1.5 py-0.5">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: m.color }}
                  />
                  <span>
                    {m.order}.{m.shortTag}
                  </span>
                </span>
                {idx < ordered.length - 1 && (
                  <span className="text-[#8A8D96]">→</span>
                )}
              </React.Fragment>
            ))}
          </div>
        ) : (
          <div className="font-mono text-[10px] text-[#8A8D96]">
            Pass-through (no modifiers active)
          </div>
        )}
      </div>
    </div>
  );
}
