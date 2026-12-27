"use client";

import React from "react";
import { Radio, X } from "lucide-react";
import { DISPLAY_RULE_PRESETS } from "@/lib/display-rules";
import {
  arePinTypesCompatible,
  GH2_COMPONENT_SPECS,
  sortPinModifiers,
  type GH2Node,
  type GH2NodeConfig,
  type GH2PinDef,
  type NodeEvalResult,
  type PinDataType,
} from "@/lib/gh2-graph-engine";
import { GH2ComponentIcon } from "./GH2ComponentIcons";

interface GH2NodeCapsuleProps {
  node: GH2Node;
  result: NodeEvalResult | undefined;
  selected: boolean;
  zoom: number;
  isWirelessActive?: boolean;
  customMetaKeys?: string[];
  pendingWireSource: {
    nodeId: string;
    pinId: string;
    type: PinDataType;
  } | null;
  hoveredTargetKey: string | null;
  onSelect: () => void;
  onStartDrag: (e: React.PointerEvent<HTMLDivElement>) => void;
  onUpdateConfig: (patch: Partial<GH2NodeConfig>) => void;
  onDelete: () => void;
  onStartWireFromPin: (
    pin: GH2PinDef,
    e: React.PointerEvent<HTMLButtonElement>
  ) => void;
  onCompleteWireAtPin: (pin: GH2PinDef) => void;
  onOpenPinPopover: (
    pin: GH2PinDef,
    e: React.MouseEvent<HTMLButtonElement>
  ) => void;
}

const STANDARD_META_KEYS = [
  "Building.Floor",
  "Solar.Kw",
  "Solar.Radiation",
  "Physics.Material",
  "Building.Zone",
];

export function GH2NodeCapsule({
  node,
  result,
  selected,
  zoom,
  isWirelessActive = false,
  customMetaKeys = [],
  pendingWireSource,
  hoveredTargetKey,
  onSelect,
  onStartDrag,
  onUpdateConfig,
  onDelete,
  onStartWireFromPin,
  onCompleteWireAtPin,
  onOpenPinPopover,
}: GH2NodeCapsuleProps) {
  const spec = GH2_COMPONENT_SPECS[node.kind];
  const zoomDetailVisible = zoom >= 1.25;
  const hasWarning = Boolean(result?.warning);
  const allAppliedMods = sortPinModifiers(result?.appliedModifiers ?? []);

  const metaKeyChoices = Array.from(
    new Set([...STANDARD_META_KEYS, ...customMetaKeys.filter(Boolean)])
  );

  const renderPinModifierDots = (pin: GH2PinDef) => {
    const modKey = `${pin.dir}:${pin.id}`;
    const mods = sortPinModifiers(node.pinModifiers[modKey] ?? []);
    if (mods.length > 0) {
      return (
        <span className="inline-flex items-center gap-[3px] rounded-full bg-[#141517]/5 px-1 py-[2px]">
          {mods.map((m) => (
            <span
              key={m.id}
              className="h-[6px] w-[6px] rounded-full shadow-[0_0_0_0.5px_rgba(20,21,23,0.18)]"
              style={{ backgroundColor: m.color }}
              title={`${m.order}. ${m.label}`}
            />
          ))}
        </span>
      );
    }
    return (
      <span
        className="h-[6px] w-[6px] rounded-full border border-[#8A8D96]/65 transition-colors group-hover/pin:border-[#059669] group-hover/pin:bg-[#059669]/20"
        title="Click to configure pin modifiers"
      />
    );
  };

  const renderInputPin = (pin: GH2PinDef) => {
    const modKey = `${pin.dir}:${pin.id}`;
    const socketKey = `${node.id}:in:${pin.id}`;
    const canAcceptWire =
      pendingWireSource !== null &&
      pendingWireSource.nodeId !== node.id &&
      arePinTypesCompatible(pendingWireSource.type, pin.type);
    const isSnapHovered = hoveredTargetKey === socketKey;

    return (
      <div
        key={modKey}
        className="group/pin relative flex items-center gap-1 min-h-[22px]"
      >
        <button
          type="button"
          data-pin-socket={socketKey}
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => {
            if (pendingWireSource) {
              e.stopPropagation();
              onCompleteWireAtPin(pin);
            }
          }}
          onClick={(e) => {
            e.stopPropagation();
            onOpenPinPopover(pin, e);
          }}
          title={`Input ${pin.label} (${pin.type}) — click for pin modifiers`}
          className={`relative after:content-[''] after:absolute after:-inset-2.5 lg:after:-inset-1 -ml-[15px] h-3 w-3 shrink-0 rounded-full border-2 transition-transform ${
            isSnapHovered
              ? "scale-125 border-[#059669] bg-[#10B981] shadow-[0_0_0_3px_rgba(16,185,129,0.28)]"
              : canAcceptWire
              ? "animate-pulse border-[#059669] bg-[#059669]/35"
              : "border-white bg-[#2C3038] shadow-2xs hover:scale-115 hover:bg-[#059669]"
          }`}
        />
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onOpenPinPopover(pin, e);
          }}
          title={`Inspect ${pin.label} pin modifiers`}
          className="flex items-center gap-1 rounded px-1 py-0.5 font-mono text-[9.5px] font-medium text-[#141517] hover:bg-[#141517]/6"
        >
          {renderPinModifierDots(pin)}
          <span className="truncate">{pin.label}</span>
        </button>
      </div>
    );
  };

  const renderOutputPin = (pin: GH2PinDef) => {
    const modKey = `${pin.dir}:${pin.id}`;
    const socketKey = `${node.id}:out:${pin.id}`;

    return (
      <div
        key={modKey}
        className="group/pin relative flex items-center justify-end gap-1 min-h-[22px]"
      >
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onOpenPinPopover(pin, e);
          }}
          title={`Inspect ${pin.label} pin modifiers`}
          className="flex items-center gap-1 rounded px-1 py-0.5 font-mono text-[9.5px] font-medium text-[#141517] hover:bg-[#141517]/6"
        >
          <span className="truncate">{pin.label}</span>
          {renderPinModifierDots(pin)}
        </button>
        <button
          type="button"
          data-pin-socket={socketKey}
          onPointerDown={(e) => {
            e.stopPropagation();
            onStartWireFromPin(pin, e);
          }}
          onClick={(e) => {
            if (e.detail === 0) {
              e.stopPropagation();
              onOpenPinPopover(pin, e);
            }
          }}
          title={`Drag from ${pin.label} (${pin.type}) to wire · Click for pin modifiers`}
          className="relative after:content-[''] after:absolute after:-inset-2.5 lg:after:-inset-1 -mr-[15px] h-3 w-3 shrink-0 cursor-crosshair rounded-full border-2 border-white bg-[#059669] shadow-2xs transition-transform hover:scale-125"
        />
      </div>
    );
  };

  const wrapperClass = `group absolute z-20 rounded-[18px] border bg-gradient-to-b from-white to-[#FAF9F5] shadow-[0_6px_18px_-8px_rgba(20,21,23,0.14),0_1px_2px_rgba(20,21,23,0.06)] transition-shadow ${
    selected
      ? "border-[#059669] ring-2 ring-[#059669]/25 shadow-[0_10px_24px_-8px_rgba(5,150,105,0.22)]"
      : hasWarning
      ? "border-[#D97706]/75"
      : "border-[#141517]/18 hover:border-[#141517]/32"
  }`;

  const renderDeleteButton = () => (
    <button
      type="button"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onDelete();
      }}
      aria-label={`Remove ${node.label || spec.name}`}
      className="absolute right-1.5 top-1.5 z-10 rounded-full p-0.5 text-[#8A8D96] opacity-0 transition-opacity hover:bg-[#141517]/8 hover:text-[#DC2626] group-hover:opacity-100 focus:opacity-100"
    >
      <X className="h-3 w-3" />
    </button>
  );

  // 1. Dedicated GH2 Number Slider Capsule
  if (node.kind === "number-slider") {
    const outPin = spec.outputs[0];
    return (
      <div
        data-gh2-node={node.id}
        style={{ left: node.x, top: node.y, width: spec.defaultWidth }}
        onPointerDown={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onDoubleClick={(e) => e.stopPropagation()}
        className={wrapperClass}
      >
        {renderDeleteButton()}
        <div
          onPointerDown={(e) => {
            onSelect();
            onStartDrag(e);
          }}
          className="flex cursor-move items-center justify-between gap-1.5 rounded-t-[17px] border-b border-[#141517]/8 bg-white/80 px-2.5 py-1.5 pr-6"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border border-[#141517]/10 bg-[#FAF9F5]">
              <GH2ComponentIcon kind="number-slider" className="h-3.5 w-3.5" />
            </span>
            <span className="truncate font-mono text-[10px] font-semibold text-[#141517]">
              {node.label}
            </span>
          </div>
          <span className="tabular-mono font-mono text-[10.5px] font-semibold text-[#047857]">
            {node.config.value ?? 8}
            {node.config.unit ?? ""}
          </span>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-2">
          <div className="flex-1 space-y-1">
            <input
              type="range"
              min={node.config.min ?? 0}
              max={node.config.max ?? 100}
              step={node.config.step ?? 1}
              value={node.config.value ?? 8}
              onPointerDown={(e) => e.stopPropagation()}
              onChange={(e) =>
                onUpdateConfig({ value: Number(e.target.value) })
              }
              aria-label={`${node.label} slider`}
              className="w-full accent-[#059669] cursor-pointer"
            />
            {zoomDetailVisible && (
              <div className="flex items-center justify-between gap-1 font-mono text-[9px]">
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    const step = node.config.step ?? 1;
                    const min = node.config.min ?? 0;
                    const next = Math.max(
                      min,
                      Number(((node.config.value ?? 8) - step).toFixed(2))
                    );
                    onUpdateConfig({ value: next });
                  }}
                  aria-label={`Decrease ${node.label}`}
                  className="rounded border border-[#141517]/14 bg-white px-1.5 py-0.5 text-[#141517] hover:border-[#059669]"
                >
                  −
                </button>
                <span className="text-[#8A8D96]">
                  [{node.config.min ?? 0}..{node.config.max ?? 100}]
                </span>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    const step = node.config.step ?? 1;
                    const max = node.config.max ?? 100;
                    const next = Math.min(
                      max,
                      Number(((node.config.value ?? 8) + step).toFixed(2))
                    );
                    onUpdateConfig({ value: next });
                  }}
                  aria-label={`Increase ${node.label}`}
                  className="rounded border border-[#141517]/14 bg-white px-1.5 py-0.5 text-[#141517] hover:border-[#059669]"
                >
                  +
                </button>
              </div>
            )}
          </div>
          {outPin && <div className="shrink-0 pl-1">{renderOutputPin(outPin)}</div>}
        </div>
      </div>
    );
  }

  // 2. Dedicated GH2 Value Literal Capsule
  if (node.kind === "value") {
    const outPin = spec.outputs[0];
    const txt = node.config.textValue ?? "Pavilion.A";
    const isNum = txt.trim() !== "" && !Number.isNaN(Number(txt));
    return (
      <div
        data-gh2-node={node.id}
        style={{ left: node.x, top: node.y, width: spec.defaultWidth }}
        onPointerDown={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onDoubleClick={(e) => e.stopPropagation()}
        className={wrapperClass}
      >
        {renderDeleteButton()}
        <div
          onPointerDown={(e) => {
            onSelect();
            onStartDrag(e);
          }}
          className="flex cursor-move items-center justify-between gap-1.5 rounded-t-[17px] border-b border-[#141517]/8 bg-white/80 px-2.5 py-1.5 pr-6"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border border-[#141517]/10 bg-[#FAF9F5]">
              <GH2ComponentIcon kind="value" className="h-3.5 w-3.5" />
            </span>
            <span className="truncate font-mono text-[10px] font-semibold text-[#141517]">
              {node.label}
            </span>
          </div>
          <span className="tabular-mono rounded bg-[#EAE8E1] px-1.5 py-0.5 font-mono text-[8.5px] font-semibold text-[#52555C]">
            {isNum ? "Num" : "Txt"}
          </span>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-2">
          <input
            value={txt}
            onPointerDown={(e) => e.stopPropagation()}
            onChange={(e) => onUpdateConfig({ textValue: e.target.value })}
            aria-label="Typed Value literal"
            className="min-w-0 flex-1 rounded-lg border border-[#141517]/14 bg-white px-2 py-1 font-mono text-[10px] text-[#141517] focus:border-[#059669] focus:outline-none"
          />
          {outPin && <div className="shrink-0">{renderOutputPin(outPin)}</div>}
        </div>
      </div>
    );
  }

  // 3. Dedicated GH2 Panel Capsule
  if (node.kind === "panel") {
    const inPin = spec.inputs[0];
    const outPin = spec.outputs[0];
    return (
      <div
        data-gh2-node={node.id}
        style={{ left: node.x, top: node.y, width: spec.defaultWidth }}
        onPointerDown={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onDoubleClick={(e) => e.stopPropagation()}
        className={wrapperClass}
      >
        {renderDeleteButton()}
        <div
          onPointerDown={(e) => {
            onSelect();
            onStartDrag(e);
          }}
          className="flex cursor-move items-center justify-between gap-2 rounded-t-[17px] border-b border-[#D97706]/25 bg-[#FEF3C7]/65 px-2.5 py-1.5 pr-6"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border border-[#D97706]/25 bg-white">
              <GH2ComponentIcon kind="panel" className="h-3.5 w-3.5" />
            </span>
            <span className="truncate font-mono text-[10px] font-semibold text-[#141517]">
              {node.label}
            </span>
          </div>
          {zoomDetailVisible && result && (
            <span className="tabular-mono rounded bg-white/80 px-1.5 py-0.5 text-[8.5px] font-semibold text-[#B45309]">
              {result.pearCount}P · {result.twigCount}T
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-1 px-2 py-1 border-b border-[#141517]/6">
          <div>{inPin && renderInputPin(inPin)}</div>
          <div>{outPin && renderOutputPin(outPin)}</div>
        </div>

        <div
          data-lenis-prevent
          className="m-2 rounded-lg border border-[#D97706]/25 bg-[#FEF3C7]/40 px-2 py-1.5 font-mono text-[9.5px] text-[#141517] max-h-[86px] overflow-y-auto"
        >
          {result?.samplePears.length ? (
            result.samplePears.slice(0, 5).map((p, i) => (
              <div key={i} className="truncate">
                <span className="text-[#047857]">{p.site}</span>{" "}
                <span>{p.pear ? p.pear.name : "null"}</span>
              </div>
            ))
          ) : (
            <div className="whitespace-pre-line">
              {result?.scalarPreview ?? result?.warning ?? "Empty"}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 4. Authentic 3-Zone GH2 Component Capsule
  const hasInlineTray =
    node.kind === "assign-meta" ||
    node.kind === "extract-meta" ||
    node.kind === "dot-from-meta" ||
    node.kind === "dispatch-meta" ||
    node.kind === "shout" ||
    node.kind === "listen" ||
    node.kind === "display-rule";

  return (
    <div
      data-gh2-node={node.id}
      style={{ left: node.x, top: node.y, width: spec.defaultWidth }}
      onPointerDown={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onDoubleClick={(e) => e.stopPropagation()}
      className={wrapperClass}
    >
      {renderDeleteButton()}

      {/* 3-Zone Horizontal Body: Input Pin Rail | Center Vector Icon Badge | Output Pin Rail */}
      <div className="flex items-stretch justify-between px-2 py-2.5 gap-1">
        {/* Left Input Pin Rail */}
        <div className="flex flex-col justify-center space-y-1 min-w-[44px]">
          {spec.inputs.map(renderInputPin)}
        </div>

        {/* Center Core (Drag Handle + Centered GH2 Icon Badge) */}
        <div
          onPointerDown={(e) => {
            onSelect();
            onStartDrag(e);
          }}
          className="flex flex-1 min-w-0 cursor-move flex-col items-center justify-center border-x border-[#141517]/8 px-2 py-0.5 text-center"
        >
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#141517]/10 bg-white shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_6px_-2px_rgba(20,21,23,0.1)]">
            <GH2ComponentIcon kind={node.kind} className="h-5 w-5" />
            {node.kind === "shout" && (
              <span
                data-wireless-out={node.id}
                className={`absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border border-white ${
                  isWirelessActive
                    ? "bg-[#10B981] shadow-[0_0_8px_#10B981] animate-pulse"
                    : "bg-[#8A8D96]"
                }`}
              />
            )}
            {node.kind === "listen" && (
              <span
                data-wireless-in={node.id}
                className={`absolute -left-1 -top-1 h-2.5 w-2.5 rounded-full border border-white ${
                  isWirelessActive
                    ? "bg-[#10B981] shadow-[0_0_8px_#10B981] animate-pulse"
                    : "bg-[#8A8D96]"
                }`}
              />
            )}
          </div>

          <span className="mt-1.5 w-full leading-[1.18] break-words font-mono text-[10px] font-semibold tracking-tight text-[#141517]">
            {node.label || spec.name}
          </span>

          {zoomDetailVisible && (
            <span className="mt-1 tabular-mono rounded-full bg-[#059669]/12 px-1.5 py-0.5 font-mono text-[8.5px] font-semibold text-[#047857]">
              {result && result.pearCount > 0
                ? `${result.pearCount}P · ${result.twigCount}T`
                : result?.warning
                ? "Unwired"
                : "Ready"}
            </span>
          )}
        </div>

        {/* Right Output Pin Rail */}
        <div className="flex flex-col justify-center space-y-1 min-w-[44px]">
          {spec.outputs.map(renderOutputPin)}
        </div>
      </div>

      {/* Zoomable UI Pin Modifier Execution Summary */}
      {zoomDetailVisible && allAppliedMods.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-1 border-t border-[#141517]/8 bg-[#EAE8E1]/45 px-2 py-1 font-mono text-[8.5px] text-[#52555C]">
          {allAppliedMods.map((m, idx) => (
            <React.Fragment key={m.id}>
              <span className="inline-flex items-center gap-0.5 rounded bg-white px-1 py-[1px] text-[#141517]">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: m.color }}
                />
                <span>
                  {m.order}.{m.shortTag}
                </span>
              </span>
              {idx < allAppliedMods.length - 1 && (
                <span className="text-[#8A8D96]">→</span>
              )}
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Hairline-Separated Bottom Interactive Tray */}
      {hasInlineTray && (
        <div className="border-t border-[#141517]/8 px-2.5 py-2 space-y-1.5">
          {node.kind === "assign-meta" && (
            <>
              <div className="grid grid-cols-2 gap-1">
                <input
                  value={node.config.metaKey ?? "Building.Zone"}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) => onUpdateConfig({ metaKey: e.target.value })}
                  placeholder="Key"
                  aria-label="Assign Meta key"
                  className="rounded-md border border-[#141517]/14 bg-white px-1.5 py-1 font-mono text-[9.5px] text-[#141517] focus:border-[#059669] focus:outline-none"
                />
                <input
                  value={node.config.metaVal ?? "Pavilion.A"}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) => onUpdateConfig({ metaVal: e.target.value })}
                  placeholder="Value"
                  aria-label="Assign Meta value"
                  className="rounded-md border border-[#141517]/14 bg-white px-1.5 py-1 font-mono text-[9.5px] text-[#047857] focus:border-[#059669] focus:outline-none"
                />
              </div>

              {zoomDetailVisible && (
                <div className="space-y-1 pt-0.5">
                  <div className="flex items-center justify-between font-mono text-[9px]">
                    <span className="text-[#52555C]">Override</span>
                    <div className="inline-flex rounded-full border border-[#141517]/12 bg-white p-0.5">
                      {(["strong", "weak"] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={() => onUpdateConfig({ overrideMode: mode })}
                          className={`rounded-full px-2 py-0.5 capitalize transition-colors ${
                            (node.config.overrideMode ?? "strong") === mode
                              ? "bg-[#059669] text-white"
                              : "text-[#52555C] hover:text-[#141517]"
                          }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() =>
                        onUpdateConfig({
                          metaKey: "Display.Colour",
                          metaVal: "Emerald",
                        })
                      }
                      className="rounded-full border border-[#141517]/12 bg-white px-1.5 py-0.5 font-mono text-[8.5px] text-[#52555C] hover:border-[#059669] hover:text-[#047857]"
                    >
                      Display.Colour
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() =>
                        onUpdateConfig({
                          metaKey: "Building.Zone",
                          metaVal: "Pavilion.A",
                        })
                      }
                      className="rounded-full border border-[#141517]/12 bg-white px-1.5 py-0.5 font-mono text-[8.5px] text-[#52555C] hover:border-[#059669] hover:text-[#047857]"
                    >
                      Building.Zone
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {(node.kind === "extract-meta" || node.kind === "dot-from-meta") && (
            <div className="space-y-1">
              <select
                value={
                  node.config.inspectKey ??
                  (node.kind === "dot-from-meta" ? "Building.Floor" : "Solar.Kw")
                }
                onPointerDown={(e) => e.stopPropagation()}
                onChange={(e) => onUpdateConfig({ inspectKey: e.target.value })}
                aria-label={`${spec.name} key`}
                className="w-full rounded-md border border-[#141517]/14 bg-white px-2 py-1 font-mono text-[10px] text-[#141517] focus:border-[#059669] focus:outline-none"
              >
                {metaKeyChoices.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
              {result?.scalarPreview && (
                <div className="truncate font-mono text-[9.5px] text-[#059669]">
                  {result.scalarPreview}
                </div>
              )}
            </div>
          )}

          {node.kind === "dispatch-meta" && (
            <select
              value={node.config.dispatchPreset ?? "high-solar"}
              onPointerDown={(e) => e.stopPropagation()}
              onChange={(e) =>
                onUpdateConfig({
                  dispatchPreset: e.target.value as GH2NodeConfig["dispatchPreset"],
                })
              }
              aria-label="Dispatch Meta condition"
              className="w-full rounded-md border border-[#141517]/14 bg-white px-2 py-1 font-mono text-[10px] text-[#141517] focus:border-[#059669] focus:outline-none"
            >
              <option value="high-solar">Solar.Radiation ≥ 60</option>
              <option value="low-solar">Solar.Radiation &lt; 60</option>
              <option value="upper-floors">Building.Floor ≥ 4</option>
              <option value="lower-floors">Building.Floor &lt; 4</option>
            </select>
          )}

          {(node.kind === "shout" || node.kind === "listen") && (
            <div
              className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 ${
                isWirelessActive
                  ? "border-[#059669]/45 bg-[#059669]/8"
                  : "border-[#141517]/14 bg-white"
              }`}
            >
              <Radio
                className={`h-3 w-3 shrink-0 ${
                  isWirelessActive ? "text-[#059669] animate-pulse" : "text-[#8A8D96]"
                }`}
              />
              <input
                value={node.config.channel ?? "Solar.Field"}
                onPointerDown={(e) => e.stopPropagation()}
                onChange={(e) => onUpdateConfig({ channel: e.target.value })}
                aria-label="Wireless channel name"
                className="w-full bg-transparent font-mono text-[10px] font-medium text-[#141517] focus:outline-none"
              />
            </div>
          )}

          {node.kind === "display-rule" && (
            <div className="space-y-1.5">
              <div className="flex flex-wrap gap-1">
                {DISPLAY_RULE_PRESETS.slice(0, zoomDetailVisible ? 5 : 4).map(
                  (preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => onUpdateConfig({ ruleText: preset.rules })}
                      className="rounded-full border border-[#141517]/12 bg-white px-1.5 py-0.5 font-mono text-[9px] text-[#52555C] hover:border-[#059669] hover:text-[#059669]"
                    >
                      {preset.shortTag}
                    </button>
                  )
                )}
              </div>
              <textarea
                rows={zoomDetailVisible ? 4 : 3}
                value={node.config.ruleText ?? DISPLAY_RULE_PRESETS[0].rules}
                onPointerDown={(e) => e.stopPropagation()}
                onChange={(e) => onUpdateConfig({ ruleText: e.target.value })}
                spellCheck={false}
                data-lenis-prevent
                aria-label="Sandbox Display Rule Editor"
                className="w-full rounded-lg border border-[#141517]/14 bg-white p-1.5 font-mono text-[10px] leading-relaxed text-[#141517] focus:border-[#059669] focus:outline-none"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
