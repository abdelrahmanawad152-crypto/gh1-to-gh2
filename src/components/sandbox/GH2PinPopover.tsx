"use client";

import React from "react";
import { Scissors, X } from "lucide-react";
import {
  PIN_MODIFIER_ORDER,
  sortPinModifiers,
  TYPE_MODIFIERS_BY_DOMAIN,
  type PinMetaOverrideConfig,
  type PinModifierId,
  type TypeModifierDomain,
  type WireDisplayMode,
} from "@/lib/gh2-graph-engine";

interface GH2PinPopoverProps {
  nodeLabel: string;
  pinLabel: string;
  pinDir: "in" | "out";
  domain: TypeModifierDomain;
  activeMods: PinModifierId[];
  activeTypeMods: string[];
  metaOverride: PinMetaOverrideConfig;
  wireDisplay: WireDisplayMode;
  hasWiredConnection: boolean;
  pearCount: number;
  twigCount: number;
  anchorX: number;
  anchorY: number;
  containerWidth?: number;
  containerHeight?: number;
  onToggleModifier: (mod: PinModifierId) => void;
  onToggleTypeModifier: (typeModId: string) => void;
  onUpdateMetaOverride: (patch: Partial<PinMetaOverrideConfig>) => void;
  onChangeWireDisplay: (mode: WireDisplayMode) => void;
  onSplitToShout?: () => void;
  onClose: () => void;
}

export function GH2PinPopover({
  nodeLabel,
  pinLabel,
  pinDir,
  domain,
  activeMods,
  activeTypeMods,
  metaOverride,
  wireDisplay,
  hasWiredConnection,
  pearCount,
  twigCount,
  anchorX,
  anchorY,
  containerWidth = 640,
  containerHeight = 480,
  onToggleModifier,
  onToggleTypeModifier,
  onUpdateMetaOverride,
  onChangeWireDisplay,
  onSplitToShout,
  onClose,
}: GH2PinPopoverProps) {
  const ordered = sortPinModifiers(activeMods);
  const typeModifiers = TYPE_MODIFIERS_BY_DOMAIN[domain] ?? [];
  const popW = Math.min(324, Math.max(254, containerWidth - 24));
  const maxX = Math.max(12, containerWidth - popW - 12);
  const maxH = Math.max(240, containerHeight - 24);
  const maxY = Math.max(12, containerHeight - Math.min(430, maxH));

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
        maxHeight: `${maxH}px`,
      }}
      className="absolute z-40 overflow-y-auto overscroll-contain rounded-2xl border-[1.25px] border-[#2C3038]/25 bg-[#FAF9F5]/98 p-3.5 shadow-2xl backdrop-blur-md space-y-3"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-[#141517]/10 pb-2">
        <div className="min-w-0">
          <div className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#059669]">
            GH2 Pin Inspector · {pinDir === "in" ? "Input" : "Output"}
          </div>
          <div className="truncate text-xs font-semibold text-[#141517]">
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

      {/* 1. 13 Standard Modifiers */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between font-mono text-[9.5px] text-[#52555C]">
          <span>13 Standard Modifiers</span>
          <span>
            {pearCount} Pears · {twigCount} Twigs
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1">
          {PIN_MODIFIER_ORDER.map((mod) => {
            const on = activeMods.includes(mod.id);
            return (
              <button
                key={mod.id}
                type="button"
                title={mod.hint}
                onClick={() => onToggleModifier(mod.id)}
                className={`flex items-center justify-between rounded-lg border px-2 py-1 text-left font-mono text-[10px] transition-colors ${
                  on
                    ? "border-[#059669] bg-[#059669]/12 font-semibold text-[#141517]"
                    : "border-[#141517]/12 bg-white text-[#52555C] hover:border-[#141517]/30"
                }`}
              >
                <span className="truncate">
                  {mod.order}. {mod.label}
                </span>
                <span
                  className="ml-1 h-2 w-2 shrink-0 rounded-full border"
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

      {/* Fixed Internal Execution Order Strip */}
      <div className="rounded-xl border border-[#141517]/10 bg-white/90 px-2.5 py-1.5 space-y-1">
        <div className="font-mono text-[9px] uppercase tracking-wider text-[#52555C]">
          Fixed Internal Execution Order
        </div>
        {ordered.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1 font-mono text-[9.5px] text-[#141517]">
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
          <div className="font-mono text-[9.5px] text-[#8A8D96]">
            Pass-through (click any modifier above)
          </div>
        )}
      </div>

      {/* 2. Type-Specific Modifiers */}
      {typeModifiers.length > 0 && (
        <div className="space-y-1.5 border-t border-[#141517]/10 pt-2">
          <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#52555C]">
            Type-Specific ({domain})
          </div>
          <div className="flex flex-wrap gap-1">
            {typeModifiers.map((tm) => {
              const on = activeTypeMods.includes(tm.id);
              return (
                <button
                  key={tm.id}
                  type="button"
                  title={tm.hint}
                  onClick={() => onToggleTypeModifier(tm.id)}
                  className={`rounded-full border px-2.5 py-1 font-mono text-[10px] font-medium transition-colors ${
                    on
                      ? "border-[#059669] bg-[#059669] text-white"
                      : "border-[#141517]/14 bg-white text-[#52555C] hover:border-[#059669] hover:text-[#141517]"
                  }`}
                >
                  {tm.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Meta Data Override (Strong | Weak) */}
      <div className="space-y-1.5 border-t border-[#141517]/10 pt-2">
        <div className="flex items-center justify-between font-mono text-[9.5px]">
          <span className="uppercase tracking-wider text-[#52555C]">
            Meta Data Override
          </span>
          <div className="inline-flex rounded-full border border-[#141517]/12 bg-white p-0.5">
            {(["none", "strong", "weak"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onUpdateMetaOverride({ mode })}
                className={`rounded-full px-2 py-0.5 font-mono text-[9px] font-semibold capitalize transition-colors ${
                  metaOverride.mode === mode
                    ? mode === "none"
                      ? "bg-[#141517] text-white"
                      : "bg-[#059669] text-white"
                    : "text-[#52555C] hover:text-[#141517]"
                }`}
              >
                {mode === "none" ? "Off" : mode}
              </button>
            ))}
          </div>
        </div>

        {metaOverride.mode !== "none" && (
          <div className="grid grid-cols-2 gap-1.5">
            <input
              value={metaOverride.key}
              onChange={(e) => onUpdateMetaOverride({ key: e.target.value })}
              placeholder="Word.Casing"
              aria-label="Pin meta override key"
              className="rounded-lg border border-[#141517]/14 bg-white px-2 py-1 font-mono text-[10px] text-[#141517] focus:border-[#059669] focus:outline-none"
            />
            <input
              value={metaOverride.value}
              onChange={(e) => onUpdateMetaOverride({ value: e.target.value })}
              placeholder="Value"
              aria-label="Pin meta override value"
              className="rounded-lg border border-[#141517]/14 bg-white px-2 py-1 font-mono text-[10px] text-[#047857] focus:border-[#059669] focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* 4. Wire Display & Split to Shout/Listen */}
      <div className="space-y-1.5 border-t border-[#141517]/10 pt-2">
        <div className="flex items-center justify-between font-mono text-[9.5px]">
          <span className="uppercase tracking-wider text-[#52555C]">
            Wire Display
          </span>
          <div className="inline-flex rounded-full border border-[#141517]/12 bg-white p-0.5">
            {(["default", "faint", "hidden"] as WireDisplayMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onChangeWireDisplay(mode)}
                className={`rounded-full px-2 py-0.5 font-mono text-[9px] font-semibold capitalize transition-colors ${
                  wireDisplay === mode
                    ? "bg-[#141517] text-white"
                    : "text-[#52555C] hover:text-[#141517]"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {hasWiredConnection && onSplitToShout && (
          <button
            type="button"
            onClick={onSplitToShout}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#059669]/35 bg-[#059669]/10 py-1.5 font-mono text-[10px] font-semibold text-[#047857] hover:bg-[#059669] hover:text-white transition-colors"
          >
            <Scissors className="h-3 w-3" />
            <span>Split Wire → Shout / Listen</span>
          </button>
        )}
      </div>
    </div>
  );
}
