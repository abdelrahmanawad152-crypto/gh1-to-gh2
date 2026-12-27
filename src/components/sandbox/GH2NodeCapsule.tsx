"use client";

import React from "react";
import { BookOpen, HelpCircle, Radio, X } from "lucide-react";
import { DISPLAY_RULE_PRESETS } from "@/lib/display-rules";
import {
  arePinTypesCompatible,
  getNodeSpec,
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
  onOpenDocHelp: () => void;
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
  "Axis.Normal#",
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
  onOpenDocHelp,
  onDelete,
  onStartWireFromPin,
  onCompleteWireAtPin,
  onOpenPinPopover,
}: GH2NodeCapsuleProps) {
  const spec = getNodeSpec(node);
  const isOfficialSpec = node.kind === "official-spec";
  const zoomDetailVisible = zoom >= 1.25;
  const hasWarning = Boolean(result?.warning);
  const allAppliedMods = sortPinModifiers(result?.appliedModifiers ?? []);

  const metaKeyChoices = Array.from(
    new Set([...STANDARD_META_KEYS, ...customMetaKeys.filter(Boolean)])
  );

  const renderPinModifierDots = (pin: GH2PinDef) => {
    const modKey = `${pin.dir}:${pin.id}`;
    const mods = sortPinModifiers(node.pinModifiers[modKey] ?? []);
    const typeMods = node.pinTypeModifiers?.[modKey] ?? [];
    const metaOv = node.pinMetaOverrides?.[modKey];
    const hasMeta = Boolean(metaOv && metaOv.mode !== "none" && metaOv.key.trim());

    if (mods.length > 0 || typeMods.length > 0 || hasMeta) {
      return (
        <span className="inline-flex items-center gap-[3px] rounded-full bg-[#141517]/5 px-1 py-[2px]">
          {mods.map((m) => (
            <span
              key={m.id}
              className="h-[6px] w-[6px] rounded-full shadow-[0_0_0_0.5px_rgba(20,21,23,0.2)]"
              style={{ backgroundColor: m.color }}
              title={`${m.order}. ${m.label}`}
            />
          ))}
          {typeMods.map((tm) => (
            <span
              key={tm}
              className="h-[6px] w-[6px] rounded-full bg-[#0284C7] shadow-[0_0_0_0.5px_rgba(20,21,23,0.2)]"
              title={`Type Modifier: ${tm}`}
            />
          ))}
          {hasMeta && (
            <span
              className="h-[6px] w-[6px] rounded-full bg-[#D97706] shadow-[0_0_0_0.5px_rgba(20,21,23,0.2)]"
              title={`Meta Override (${metaOv?.mode}): ${metaOv?.key}`}
            />
          )}
        </span>
      );
    }

    return (
      <span
        className="h-[6px] w-[6px] rounded-full border border-[#8A8D96]/70 transition-colors group-hover/pin:border-[#059669] group-hover/pin:bg-[#059669]/20"
        title="Click or right-click to configure pin modifiers"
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
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onOpenPinPopover(pin, e);
          }}
          onClick={(e) => {
            e.stopPropagation();
            onOpenPinPopover(pin, e);
          }}
          title={`Input ${pin.label}${pin.description ? `: ${pin.description}` : ""} — click/right-click for pin modifiers`}
          className={`relative after:content-[''] after:absolute after:-inset-2.5 lg:after:-inset-1 -ml-[15px] h-3.5 w-3.5 shrink-0 rounded-full border-[1.5px] transition-transform ${
            isSnapHovered
              ? "scale-125 border-[#059669] bg-[#10B981] shadow-[0_0_0_3px_rgba(16,185,129,0.28)]"
              : canAcceptWire
              ? "animate-pulse border-[#059669] bg-[#059669]/35"
              : "border-[#2C3038] bg-white shadow-2xs hover:scale-115 hover:border-[#059669] hover:bg-[#059669]"
          }`}
        />
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onOpenPinPopover(pin, e);
          }}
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
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onOpenPinPopover(pin, e);
          }}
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
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onOpenPinPopover(pin, e);
          }}
          onClick={(e) => {
            if (e.detail === 0) {
              e.stopPropagation();
              onOpenPinPopover(pin, e);
            }
          }}
          title={`Drag from ${pin.label}${pin.description ? `: ${pin.description}` : ""} to wire · Click/right-click for pin modifiers`}
          className="relative after:content-[''] after:absolute after:-inset-2.5 lg:after:-inset-1 -mr-[15px] h-3.5 w-3.5 shrink-0 cursor-crosshair rounded-full border-[1.5px] border-[#047857] bg-[#059669] shadow-2xs transition-transform hover:scale-125"
        />
      </div>
    );
  };

  // Authentic GH2 White-Pearl Capsule with crisp 1.25px dark-slate outline
  const wrapperClass = `group absolute z-20 rounded-[18px] border-[1.25px] bg-white shadow-[0_6px_20px_-10px_rgba(20,21,23,0.16),0_1px_2px_rgba(20,21,23,0.06)] transition-shadow ${
    selected
      ? "border-[#059669] ring-2 ring-[#059669]/25 shadow-[0_10px_26px_-8px_rgba(5,150,105,0.24)]"
      : hasWarning
      ? "border-[#D97706]"
      : "border-[#2C3038]/75 hover:border-[#141517]"
  }`;

  const renderCapsuleControls = () => (
    <div className="absolute right-1.5 top-1.5 z-10 flex items-center gap-0.5">
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
          onOpenDocHelp();
        }}
        aria-label={`Help documentation for ${node.label || spec.name}`}
        title="Open official Rhino 9.4 GH2 documentation (?)"
        className={`rounded-full p-0.5 text-[#52555C] transition-opacity hover:bg-[#059669]/12 hover:text-[#047857] ${
          selected || isOfficialSpec
            ? "opacity-100"
            : "opacity-0 group-hover:opacity-100 focus:opacity-100"
        }`}
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        aria-label={`Remove ${node.label || spec.name}`}
        className="rounded-full p-0.5 text-[#8A8D96] opacity-0 transition-opacity hover:bg-[#141517]/8 hover:text-[#DC2626] group-hover:opacity-100 focus:opacity-100"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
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
        {renderCapsuleControls()}
        <div
          onPointerDown={(e) => {
            onSelect();
            onStartDrag(e);
          }}
          className="flex cursor-move items-center justify-between gap-1.5 rounded-t-[16px] border-b border-[#141517]/8 bg-[#FAF9F5] px-2.5 py-1.5 pr-9"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border border-[#141517]/10 bg-white">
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

  // 2. Dedicated GH2 Value / Text Input Capsule
  if (node.kind === "value" || node.kind === "text-input") {
    const outPin = spec.outputs[0];
    const txt =
      node.config.textValue ??
      (node.kind === "text-input" ? "Timber.Cedar" : "Pavilion.A");
    const isNum =
      node.kind === "value" && txt.trim() !== "" && !Number.isNaN(Number(txt));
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
        {renderCapsuleControls()}
        <div
          onPointerDown={(e) => {
            onSelect();
            onStartDrag(e);
          }}
          className="flex cursor-move items-center justify-between gap-1.5 rounded-t-[16px] border-b border-[#141517]/8 bg-[#FAF9F5] px-2.5 py-1.5 pr-9"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border border-[#141517]/10 bg-white">
              <GH2ComponentIcon kind={node.kind} className="h-3.5 w-3.5" />
            </span>
            <span className="truncate font-mono text-[10px] font-semibold text-[#141517]">
              {node.label}
            </span>
          </div>
          <span className="tabular-mono rounded bg-[#EAE8E1] px-1.5 py-0.5 font-mono text-[8.5px] font-semibold text-[#52555C]">
            {node.kind === "text-input" ? "Text" : isNum ? "Num" : "Val"}
          </span>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-2">
          <input
            value={txt}
            onPointerDown={(e) => e.stopPropagation()}
            onChange={(e) => onUpdateConfig({ textValue: e.target.value })}
            aria-label={`${spec.name} input`}
            className="min-w-0 flex-1 rounded-lg border border-[#141517]/14 bg-[#FAF9F5] px-2 py-1 font-mono text-[10px] text-[#141517] focus:border-[#059669] focus:bg-white focus:outline-none"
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
        {renderCapsuleControls()}
        <div
          onPointerDown={(e) => {
            onSelect();
            onStartDrag(e);
          }}
          className="flex cursor-move items-center justify-between gap-2 rounded-t-[16px] border-b border-[#D97706]/25 bg-[#FEF3C7]/65 px-2.5 py-1.5 pr-9"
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

  // 4. Authentic 3-Zone White-Pearl GH2 Component Capsule
  const hasInlineTray =
    node.kind === "math-expression" ||
    node.kind === "construct-series" ||
    node.kind === "construct-vector" ||
    node.kind === "base-profile" ||
    node.kind === "louver-mesh" ||
    node.kind === "rotate-twist" ||
    node.kind === "scale-taper" ||
    node.kind === "looping-cluster" ||
    node.kind === "assign-meta" ||
    node.kind === "extract-meta" ||
    node.kind === "dot-from-meta" ||
    node.kind === "dispatch-meta" ||
    node.kind === "shout" ||
    node.kind === "listen" ||
    node.kind === "display-rule" ||
    isOfficialSpec;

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
      {renderCapsuleControls()}

      {/* 3-Zone Horizontal Body: Left Inputs | Center Vector Icon Tile | Right Outputs */}
      <div className="flex items-stretch justify-between px-2 py-2.5 gap-1">
        {/* Left Input Pin Rail */}
        <div className="flex flex-col justify-center space-y-1 min-w-[42px]">
          {spec.inputs.map(renderInputPin)}
        </div>

        {/* Center Core (Drag Handle + Centered GH2 Icon Tile) */}
        <div
          onPointerDown={(e) => {
            onSelect();
            onStartDrag(e);
          }}
          className="flex flex-1 min-w-0 cursor-move flex-col items-center justify-center border-x border-[#141517]/8 px-2 py-0.5 text-center"
        >
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#2C3038]/18 bg-[#FAF9F5] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_6px_-2px_rgba(20,21,23,0.1)]">
            <GH2ComponentIcon
              kind={node.kind}
              tab={spec.category}
              className="h-5 w-5"
            />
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

          {!isOfficialSpec && zoomDetailVisible && (
            <span className="mt-1 tabular-mono rounded-full bg-[#059669]/12 px-1.5 py-0.5 font-mono text-[8.5px] font-semibold text-[#047857]">
              {result && result.pearCount > 0
                ? `${result.pearCount}P · ${result.twigCount}T`
                : result?.warning
                ? "Unwired"
                : "Live"}
            </span>
          )}
        </div>

        {/* Right Output Pin Rail */}
        <div className="flex flex-col justify-center space-y-1 min-w-[42px]">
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
        <div className="border-t border-[#141517]/8 bg-[#FAF9F5]/75 rounded-b-[16px] px-2.5 py-2 space-y-1.5">
          {isOfficialSpec && (
            <div className="flex items-center justify-between gap-1.5">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect();
                  onOpenDocHelp();
                }}
                className="inline-flex items-center gap-1 rounded-full border border-[#2C3038]/20 bg-white px-2 py-0.5 font-mono text-[9px] font-semibold text-[#52555C] hover:border-[#059669] hover:text-[#047857] transition-colors"
              >
                <BookOpen className="h-2.5 w-2.5 text-[#059669]" />
                <span>Spec Reference</span>
              </button>
              <span className="tabular-mono truncate font-mono text-[8.5px] text-[#8A8D96]">
                {node.specMeta?.sub ?? "GH2 Spec"}
              </span>
            </div>
          )}

          {node.kind === "math-expression" && (
            <div className="space-y-1">
              <input
                value={node.config.expression ?? "x * 6 + y"}
                onPointerDown={(e) => e.stopPropagation()}
                onChange={(e) => onUpdateConfig({ expression: e.target.value })}
                aria-label="Math Expression formula"
                className="w-full rounded-md border border-[#141517]/14 bg-white px-2 py-1 font-mono text-[10px] text-[#141517] focus:border-[#059669] focus:outline-none"
              />
              {result?.scalarPreview && (
                <div className="tabular-mono truncate font-mono text-[9.5px] text-[#059669]">
                  {result.scalarPreview}
                </div>
              )}
            </div>
          )}

          {node.kind === "construct-series" && (
            <div className="space-y-1">
              <div className="grid grid-cols-3 gap-1 font-mono text-[9.5px]">
                <input
                  type="number"
                  value={node.config.seriesStart ?? 1}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    onUpdateConfig({ seriesStart: Number(e.target.value) })
                  }
                  aria-label="Series start"
                  title="Start (S)"
                  className="rounded border border-[#141517]/14 bg-white px-1.5 py-0.5 text-[#141517]"
                />
                <input
                  type="number"
                  value={node.config.seriesStep ?? 2}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    onUpdateConfig({ seriesStep: Number(e.target.value) })
                  }
                  aria-label="Series step"
                  title="Step (N)"
                  className="rounded border border-[#141517]/14 bg-white px-1.5 py-0.5 text-[#141517]"
                />
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={node.config.seriesCount ?? 6}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    onUpdateConfig({ seriesCount: Number(e.target.value) })
                  }
                  aria-label="Series count"
                  title="Count (C)"
                  className="rounded border border-[#141517]/14 bg-white px-1.5 py-0.5 text-[#141517]"
                />
              </div>
              {result?.scalarPreview && (
                <div className="tabular-mono truncate font-mono text-[9px] text-[#047857]">
                  Twig: {result.scalarPreview}
                </div>
              )}
            </div>
          )}

          {node.kind === "construct-vector" && (
            <div className="space-y-1">
              <div className="grid grid-cols-3 gap-1 font-mono text-[9.5px]">
                <input
                  type="number"
                  step={0.1}
                  value={node.config.vecX ?? 0.6}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    onUpdateConfig({ vecX: Number(e.target.value) })
                  }
                  aria-label="Vector X"
                  className="rounded border border-[#141517]/14 bg-white px-1.5 py-0.5 text-[#141517]"
                />
                <input
                  type="number"
                  step={0.1}
                  value={node.config.vecY ?? 0.2}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    onUpdateConfig({ vecY: Number(e.target.value) })
                  }
                  aria-label="Vector Y"
                  className="rounded border border-[#141517]/14 bg-white px-1.5 py-0.5 text-[#141517]"
                />
                <input
                  type="number"
                  step={0.1}
                  value={node.config.vecZ ?? 0.8}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    onUpdateConfig({ vecZ: Number(e.target.value) })
                  }
                  aria-label="Vector Z"
                  className="rounded border border-[#141517]/14 bg-white px-1.5 py-0.5 text-[#141517]"
                />
              </div>
              {result?.scalarPreview && (
                <div className="tabular-mono truncate font-mono text-[9px] text-[#047857]">
                  V: {result.scalarPreview}
                </div>
              )}
            </div>
          )}

          {node.kind === "base-profile" && (
            <div className="space-y-1">
              <div className="grid grid-cols-2 gap-1 font-mono text-[9.5px]">
                <input
                  type="number"
                  step={0.4}
                  min={6}
                  max={18}
                  value={node.config.profileWidth ?? 11.2}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    onUpdateConfig({ profileWidth: Number(e.target.value) })
                  }
                  aria-label="Profile width"
                  className="rounded border border-[#141517]/14 bg-white px-1.5 py-0.5 text-[#141517]"
                />
                <input
                  type="number"
                  step={0.4}
                  min={5}
                  max={16}
                  value={node.config.profileDepth ?? 8.4}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    onUpdateConfig({ profileDepth: Number(e.target.value) })
                  }
                  aria-label="Profile depth"
                  className="rounded border border-[#141517]/14 bg-white px-1.5 py-0.5 text-[#141517]"
                />
              </div>
              {result?.scalarPreview && (
                <div className="tabular-mono font-mono text-[9px] text-[#047857]">
                  {result.scalarPreview}
                </div>
              )}
            </div>
          )}

          {node.kind === "louver-mesh" && (
            <div className="space-y-1">
              <div className="grid grid-cols-2 gap-1 font-mono text-[9.5px]">
                <input
                  type="number"
                  min={4}
                  max={28}
                  value={node.config.louverCount ?? 18}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    onUpdateConfig({ louverCount: Number(e.target.value) })
                  }
                  aria-label="Louver count"
                  className="rounded border border-[#141517]/14 bg-white px-1.5 py-0.5 text-[#141517]"
                />
                <input
                  type="number"
                  step={0.1}
                  min={0.6}
                  max={1.8}
                  value={node.config.louverScale ?? 1.15}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    onUpdateConfig({ louverScale: Number(e.target.value) })
                  }
                  aria-label="Louver blade scale"
                  className="rounded border border-[#141517]/14 bg-white px-1.5 py-0.5 text-[#141517]"
                />
              </div>
              {result?.scalarPreview && (
                <div className="tabular-mono font-mono text-[9px] text-[#047857]">
                  {result.scalarPreview}
                </div>
              )}
            </div>
          )}

          {node.kind === "rotate-twist" && (
            <div className="space-y-1">
              <div className="flex items-center justify-between font-mono text-[9.5px]">
                <span className="text-[#52555C]">Angle Δ</span>
                <span className="font-semibold text-[#047857]">
                  {node.config.angleDeg ?? 24}°
                </span>
              </div>
              <input
                type="range"
                min={-60}
                max={60}
                step={2}
                value={node.config.angleDeg ?? 24}
                onPointerDown={(e) => e.stopPropagation()}
                onChange={(e) =>
                  onUpdateConfig({ angleDeg: Number(e.target.value) })
                }
                aria-label="Rotate / Twist angle"
                className="w-full accent-[#059669]"
              />
            </div>
          )}

          {node.kind === "scale-taper" && (
            <div className="space-y-1">
              <div className="flex items-center justify-between font-mono text-[9.5px]">
                <span className="text-[#52555C]">Scale Factor</span>
                <span className="font-semibold text-[#047857]">
                  ×{(node.config.scaleFactor ?? 1.12).toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.65}
                max={1.4}
                step={0.02}
                value={node.config.scaleFactor ?? 1.12}
                onPointerDown={(e) => e.stopPropagation()}
                onChange={(e) =>
                  onUpdateConfig({ scaleFactor: Number(e.target.value) })
                }
                aria-label="Scale / Taper factor"
                className="w-full accent-[#059669]"
              />
            </div>
          )}

          {node.kind === "looping-cluster" && (
            <div className="space-y-1">
              <div className="flex items-center justify-between font-mono text-[9.5px]">
                <span className="text-[#52555C]">Loop Repeats</span>
                <span className="font-semibold text-[#047857]">
                  {node.config.loopRepeats ?? 3}×
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={6}
                step={1}
                value={node.config.loopRepeats ?? 3}
                onPointerDown={(e) => e.stopPropagation()}
                onChange={(e) =>
                  onUpdateConfig({ loopRepeats: Number(e.target.value) })
                }
                aria-label="Looping Cluster repeats"
                className="w-full accent-[#059669]"
              />
            </div>
          )}

          {node.kind === "assign-meta" && (
            <>
              <div className="grid grid-cols-2 gap-1">
                <input
                  value={node.config.metaKey ?? "Building.Zone"}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) => onUpdateConfig({ metaKey: e.target.value })}
                  placeholder="Word.Casing or #"
                  aria-label="Assign Meta key"
                  className="rounded-md border border-[#141517]/14 bg-white px-1.5 py-1 font-mono text-[9.5px] text-[#141517] focus:border-[#059669] focus:outline-none"
                />
                <input
                  value={node.config.metaVal ?? "Pavilion.A"}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) => onUpdateConfig({ metaVal: e.target.value })}
                  placeholder="Value or [x,y,z]"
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
                          metaKey: "Axis.Normal#",
                          metaVal: "[0.7, 0.2, 0.7]",
                        })
                      }
                      className="rounded-full border border-[#141517]/12 bg-white px-1.5 py-0.5 font-mono text-[8.5px] text-[#52555C] hover:border-[#059669] hover:text-[#047857]"
                    >
                      Axis.Normal#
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
