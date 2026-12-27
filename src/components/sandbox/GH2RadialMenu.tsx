"use client";

import React from "react";
import {
  BookOpen,
  Eye,
  EyeOff,
  Ghost,
  Maximize2,
  RotateCcw,
  ScanEye,
  Search,
  X,
} from "lucide-react";

interface GH2RadialMenuProps {
  screenX: number;
  screenY: number;
  containerWidth?: number;
  containerHeight?: number;
  previewDisabled: boolean;
  ghostOverlay: boolean;
  scopeActive?: boolean;
  onZoomExtents: () => void;
  onTogglePreview: () => void;
  onToggleGhost: () => void;
  onResetGraph: () => void;
  onTogglePearScope: () => void;
  onOpenDocs: () => void;
  onOpenSearch: () => void;
  onClose: () => void;
}

export function GH2RadialMenu({
  screenX,
  screenY,
  containerWidth = 640,
  containerHeight = 480,
  previewDisabled,
  ghostOverlay,
  scopeActive = true,
  onZoomExtents,
  onTogglePreview,
  onToggleGhost,
  onResetGraph,
  onTogglePearScope,
  onOpenDocs,
  onOpenSearch,
  onClose,
}: GH2RadialMenuProps) {
  const menuSize = 264;
  const half = menuSize * 0.5;
  const clampedCenterX = Math.max(half + 12, Math.min(screenX, containerWidth - half - 12));
  const clampedCenterY = Math.max(half + 12, Math.min(screenY, containerHeight - half - 12));

  const actions = [
    {
      id: "zoom-extents",
      label: "Zoom Extents",
      angleDeg: -90,
      icon: Maximize2,
      active: false,
      onClick: onZoomExtents,
    },
    {
      id: "toggle-preview",
      label: previewDisabled ? "Enable Preview" : "Disable Preview",
      angleDeg: -30,
      icon: previewDisabled ? Eye : EyeOff,
      active: previewDisabled,
      onClick: onTogglePreview,
    },
    {
      id: "ghost-overlay",
      label: "GH1 Ghost Overlay",
      angleDeg: 30,
      icon: Ghost,
      active: ghostOverlay,
      onClick: onToggleGhost,
    },
    {
      id: "reset-graph",
      label: "Reset Graph",
      angleDeg: 90,
      icon: RotateCcw,
      active: false,
      onClick: onResetGraph,
    },
    {
      id: "pear-scope",
      label: "Toggle Pear Scope",
      angleDeg: 150,
      icon: ScanEye,
      active: scopeActive,
      onClick: onTogglePearScope,
    },
    {
      id: "open-docs",
      label: "Open ? Docs",
      angleDeg: 210,
      icon: BookOpen,
      active: false,
      onClick: onOpenDocs,
    },
  ];

  const radius = 92;

  return (
    <div
      role="dialog"
      data-gh2-overlay
      data-lenis-prevent
      aria-label="Grasshopper 2 Radial Menu"
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      style={{
        left: `${Math.round(clampedCenterX - half)}px`,
        top: `${Math.round(clampedCenterY - half)}px`,
        width: `${menuSize}px`,
        height: `${menuSize}px`,
      }}
      className="absolute z-50 select-none"
    >
      {/* Subtle Concentric Radial Ring */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-4 rounded-full border border-[#2C3038]/18 bg-[#FAF9F5]/88 shadow-[0_18px_40px_-14px_rgba(20,21,23,0.28)] backdrop-blur-md"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[68px] rounded-full border border-[#059669]/25 bg-white/80"
      />

      {/* Center Hub: Quick Search + Close */}
      <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1">
        <button
          type="button"
          onClick={() => {
            onOpenSearch();
          }}
          title="Search all 1,431 GH2 components"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border-[1.25px] border-[#059669] bg-white text-[#047857] shadow-sm hover:bg-[#059669] hover:text-white transition-colors"
        >
          <Search className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close radial menu"
          className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#141517]/8 text-[#52555C] hover:bg-[#141517]/15 hover:text-[#141517]"
        >
          <X className="h-3 w-3" />
        </button>
      </div>

      {/* 6 Radial Action Wedges */}
      {actions.map((act) => {
        const rad = (act.angleDeg * Math.PI) / 180;
        const cx = half + Math.cos(rad) * radius;
        const cy = half + Math.sin(rad) * radius;
        const Icon = act.icon;

        return (
          <button
            key={act.id}
            type="button"
            onClick={() => {
              act.onClick();
              onClose();
            }}
            style={{
              left: `${Math.round(cx)}px`,
              top: `${Math.round(cy)}px`,
            }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 rounded-2xl border px-2.5 py-1.5 text-center shadow-sm transition-transform hover:scale-105 ${
              act.active
                ? "border-[#059669] bg-[#059669] text-white"
                : "border-[#2C3038]/25 bg-white text-[#141517] hover:border-[#059669] hover:text-[#047857]"
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span className="whitespace-nowrap font-mono text-[9.5px] font-semibold leading-tight">
              {act.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
