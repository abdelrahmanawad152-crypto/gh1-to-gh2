"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Crosshair, Move } from "lucide-react";
import { solarRadiationToHex } from "@/lib/display-rules";
import { useMediaQuery } from "@/lib/use-media-query";
import type {
  PearHitResult,
  RhinoViewportHandle,
} from "./RhinoDaylightViewport";

interface OpticalPearScopeProps {
  viewportRef: React.RefObject<RhinoViewportHandle | null>;
  active?: boolean;
  initialPos?: { xPct: number; yPct: number };
  refreshKey?: string | number;
}

const LENS_SIZE = 144;
const COMPACT_LENS_SIZE = 96;
const MAGNIFICATION = 1.85;

export function OpticalPearScope({
  viewportRef,
  active = true,
  initialPos = { xPct: 0.64, yPct: 0.46 },
  refreshKey,
}: OpticalPearScopeProps) {
  const isMobileViewport = useMediaQuery("(max-width: 767px)");
  const isNarrowViewport = useMediaQuery("(max-width: 639px)");
  const [containerWidth, setContainerWidth] = useState(0);

  const isCompact = containerWidth > 0 ? containerWidth < 520 : isNarrowViewport;
  const lensSize = isCompact ? COMPACT_LENS_SIZE : LENS_SIZE;
  const lensSizeRef = useRef(lensSize);
  useEffect(() => {
    lensSizeRef.current = lensSize;
  }, [lensSize]);

  const scopeRootRef = useRef<HTMLDivElement | null>(null);
  const magCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingRef = useRef(false);
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    startXPct: number;
    startYPct: number;
  }>({ pointerX: 0, pointerY: 0, startXPct: initialPos.xPct, startYPct: initialPos.yPct });

  const [pos, setPos] = useState(initialPos);
  const [dragging, setDragging] = useState(false);
  const [hit, setHit] = useState<PearHitResult | null>(null);

  const posRef = useRef(pos);
  useEffect(() => {
    posRef.current = pos;
  }, [pos]);

  const sampleHitAtCurrentPos = useCallback(() => {
    const vp = viewportRef.current;
    const scopeRoot = scopeRootRef.current;
    if (!vp || !scopeRoot) return;
    const scopeRect = scopeRoot.getBoundingClientRect();
    if (scopeRect.width <= 0 || scopeRect.height <= 0) return;
    if (scopeRect.bottom <= 0 || scopeRect.top >= window.innerHeight) return;

    const clientX = scopeRect.left + posRef.current.xPct * scopeRect.width;
    const clientY = scopeRect.top + posRef.current.yPct * scopeRect.height;
    const result = vp.raycastAtClientPoint(clientX, clientY);
    setHit(result);
  }, [viewportRef]);

  // Re-raycast whenever rules/params/rise change
  useEffect(() => {
    if (!active) return;
    const t = window.setTimeout(sampleHitAtCurrentPos, 45);
    return () => window.clearTimeout(t);
  }, [active, refreshKey, pos, sampleHitAtCurrentPos]);

  // Live optical magnification canvas + throttled raycast while visible
  useEffect(() => {
    if (!active) return;
    const root = scopeRootRef.current;
    if (!root) return;

    let visible = true;
    let rafId = 0;
    let lastHitCheck = 0;

    const canRun = () => !document.hidden && visible;

    const renderLens = (now: number) => {
      if (!canRun()) {
        rafId = 0;
        return;
      }

      const vp = viewportRef.current;
      const magCanvas = magCanvasRef.current;
      if (!vp || !magCanvas) {
        rafId = window.requestAnimationFrame(renderLens);
        return;
      }

      const srcCanvas = vp.getCanvasElement();
      const vpRect = vp.getContainerRect();
      const scopeRect = root.getBoundingClientRect();
      if (
        !srcCanvas ||
        !vpRect ||
        vpRect.width <= 0 ||
        vpRect.height <= 0 ||
        scopeRect.width <= 0 ||
        scopeRect.height <= 0
      ) {
        rafId = window.requestAnimationFrame(renderLens);
        return;
      }

      const isMobile =
        window.innerWidth < 768 ||
        Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
      const dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      const curLensSize = lensSizeRef.current;
      const targetPx = Math.round(curLensSize * dpr);
      if (magCanvas.width !== targetPx || magCanvas.height !== targetPx) {
        magCanvas.width = targetPx;
        magCanvas.height = targetPx;
      }

      const ctx = magCanvas.getContext("2d");
      if (ctx) {
        const lensClientX = scopeRect.left + posRef.current.xPct * scopeRect.width;
        const lensClientY = scopeRect.top + posRef.current.yPct * scopeRect.height;
        const scaleX = srcCanvas.width / vpRect.width;
        const scaleY = srcCanvas.height / vpRect.height;
        const srcCenterX = (lensClientX - vpRect.left) * scaleX;
        const srcCenterY = (lensClientY - vpRect.top) * scaleY;
        const srcSampleW = (curLensSize / MAGNIFICATION) * scaleX;
        const srcSampleH = (curLensSize / MAGNIFICATION) * scaleY;

        ctx.save();
        ctx.clearRect(0, 0, targetPx, targetPx);
        ctx.beginPath();
        ctx.arc(targetPx / 2, targetPx / 2, targetPx / 2, 0, Math.PI * 2);
        ctx.clip();

        ctx.fillStyle = "#F4F3EE";
        ctx.fillRect(0, 0, targetPx, targetPx);

        try {
          ctx.drawImage(
            srcCanvas,
            srcCenterX - srcSampleW / 2,
            srcCenterY - srcSampleH / 2,
            srcSampleW,
            srcSampleH,
            0,
            0,
            targetPx,
            targetPx
          );
        } catch {
          // Ignore transient resize frame
        }

        // Subtle optical inner glass vignette
        const grad = ctx.createRadialGradient(
          targetPx * 0.35,
          targetPx * 0.3,
          targetPx * 0.1,
          targetPx * 0.5,
          targetPx * 0.5,
          targetPx * 0.52
        );
        grad.addColorStop(0, "rgba(255,255,255,0.22)");
        grad.addColorStop(0.7, "rgba(255,255,255,0)");
        grad.addColorStop(1, "rgba(5,150,105,0.12)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, targetPx, targetPx);
        ctx.restore();

        if (now - lastHitCheck > 140) {
          lastHitCheck = now;
          const result = vp.raycastAtClientPoint(lensClientX, lensClientY);
          setHit(result);
        }
      }

      if (canRun()) {
        rafId = window.requestAnimationFrame(renderLens);
      } else {
        rafId = 0;
      }
    };

    const syncLoop = () => {
      if (canRun()) {
        if (!rafId) rafId = window.requestAnimationFrame(renderLens);
      } else if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        syncLoop();
      },
      { threshold: 0.05 }
    );
    observer.observe(root);

    const ro = new ResizeObserver(() => {
      setContainerWidth(Math.round(root.clientWidth));
    });
    ro.observe(root);

    document.addEventListener("visibilitychange", syncLoop);
    syncLoop();

    return () => {
      document.removeEventListener("visibilitychange", syncLoop);
      if (rafId) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      ro.disconnect();
    };
  }, [active, viewportRef]);

  if (!active) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    draggingRef.current = true;
    setDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startXPct: pos.xPct,
      startYPct: pos.yPct,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    e.stopPropagation();
    const scopeRect = scopeRootRef.current?.getBoundingClientRect();
    if (!scopeRect || scopeRect.width <= 0 || scopeRect.height <= 0) return;

    const dxPct = (e.clientX - dragStartRef.current.pointerX) / scopeRect.width;
    const dyPct = (e.clientY - dragStartRef.current.pointerY) / scopeRect.height;
    const nextX = Math.max(0.14, Math.min(0.88, dragStartRef.current.startXPct + dxPct));
    const maxY = isCompact ? 0.62 : 0.82;
    const nextY = Math.max(0.18, Math.min(maxY, dragStartRef.current.startYPct + dyPct));

    setPos({ xPct: nextX, yPct: nextY });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    e.stopPropagation();
    draggingRef.current = false;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    sampleHitAtCurrentPos();
  };

  const flipReadoutLeft = pos.xPct > 0.68;

  return (
    <div
      ref={scopeRootRef}
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
    >
      <div
        style={{
          left: `${(pos.xPct * 100).toFixed(2)}%`,
          top: `${(Math.min(pos.yPct, isCompact ? 0.62 : 0.82) * 100).toFixed(2)}%`,
          transform: "translate(-50%, -50%)",
        }}
        className="pointer-events-auto absolute flex items-center"
      >
        {/* Crystal Liquid Glass Magnifying Lens */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ width: lensSize, height: lensSize, touchAction: "none" }}
          role="slider"
          aria-label="Draggable Optical Pear Scope lens"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pos.xPct * 100)}
          aria-valuetext={hit ? `${hit.pear.name} at ${hit.pear.site}` : "Empty viewport"}
          onKeyDown={(e) => {
            const step = 0.03;
            const maxY = isCompact ? 0.62 : 0.82;
            if (e.key === "ArrowLeft") {
              e.preventDefault();
              setPos((p) => ({ ...p, xPct: Math.max(0.14, p.xPct - step) }));
            } else if (e.key === "ArrowRight") {
              e.preventDefault();
              setPos((p) => ({ ...p, xPct: Math.min(0.88, p.xPct + step) }));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setPos((p) => ({ ...p, yPct: Math.max(0.18, p.yPct - step) }));
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              setPos((p) => ({ ...p, yPct: Math.min(maxY, p.yPct + step) }));
            } else if (e.key === " " || e.key === "Enter") {
              e.preventDefault();
              setPos(initialPos);
            }
          }}
          tabIndex={0}
          className={`relative rounded-full select-none transition-shadow ${
            dragging ? "cursor-grabbing shadow-2xl scale-[1.02]" : "cursor-grab shadow-xl"
          }`}
        >
          {/* Magnified Live WebGL Canvas */}
          <canvas
            ref={magCanvasRef}
            className="h-full w-full rounded-full"
          />

          {/* SVG Refractive Bevel Ring */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-1 rounded-full border-[2px] border-white/90 shadow-[inset_2px_2px_6px_rgba(255,255,255,0.9),0_12px_28px_rgba(20,21,23,0.18)]"
            style={!isMobileViewport ? { filter: "url(#liquid-glass-lens)" } : undefined}
          />

          {/* Top-left specular rim highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-1.5 rounded-full border-t border-l border-white/85"
          />

          {/* Center Precision Reticle */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative flex h-6 w-6 items-center justify-center rounded-full border border-[#059669]/75 bg-white/15">
              <Crosshair className="h-3.5 w-3.5 text-[#059669]" />
            </div>
          </div>

          {/* Drag Tag */}
          <div className="pointer-events-none absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#141517]/12 bg-white/88 px-2 py-0.5 text-[9.5px] sm:px-2.5 sm:text-[10px] font-medium text-[#141517] shadow-sm backdrop-blur-md flex items-center gap-1">
            <Move className="h-2.5 w-2.5 text-[#059669]" />
            <span>{isCompact ? "Pear Scope" : "Optical Pear Scope"}</span>
          </div>
        </div>

        {/* Desktop Side Raycaster Pear Metadata Readout */}
        {!isCompact && (
          <div
            className={`pointer-events-none absolute top-1/2 -translate-y-1/2 w-[252px] ${
              flipReadoutLeft ? "right-[158px]" : "left-[158px]"
            }`}
          >
            <div className="liquid-glass-drawer">
              <div className="liquid-glass-drawer-inner bg-white/75 border border-[#141517]/10 px-3.5 py-3 space-y-2">
                {hit ? (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="tabular-mono rounded-full bg-[#059669]/12 px-2 py-0.5 text-[10px] font-semibold text-[#059669]">
                        {hit.pear.valueType}
                      </span>
                      <span className="tabular-mono text-[11px] font-semibold text-[#141517]">
                        Site {hit.pear.site}
                      </span>
                    </div>

                    <div className="text-xs font-semibold tracking-tight text-[#141517]">
                      {hit.pear.name}
                    </div>

                    <div className="divide-y divide-[#141517]/8 border-t border-[#141517]/10 pt-1 font-mono text-[10.5px]">
                      <div className="flex items-center justify-between py-1">
                        <span className="text-[#52555C]">Building.Floor</span>
                        <span className="tabular-mono font-semibold text-[#141517]">
                          {hit.pear.meta["Building.Floor"]}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-1">
                        <span className="text-[#52555C]">Solar.Radiation</span>
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#141517]">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{
                              backgroundColor: solarRadiationToHex(
                                hit.pear.meta["Solar.Radiation"]
                              ),
                            }}
                          />
                          {hit.pear.meta["Solar.Radiation"]} kWh
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-1">
                        <span className="text-[#52555C]">Physics.Material</span>
                        <span className="text-[#141517]">
                          {hit.pear.meta["Physics.Material"]}
                        </span>
                      </div>
                      {Object.entries(hit.pear.meta)
                        .filter(
                          ([k, v]) =>
                            v !== undefined &&
                            ![
                              "Building.Floor",
                              "Solar.Radiation",
                              "Solar.Kw",
                              "Physics.Material",
                              "Axis.Normal#",
                              "Display.Colour",
                              "Display.Stroke",
                            ].includes(k)
                        )
                        .slice(0, 3)
                        .map(([k, v]) => (
                          <div key={k} className="flex items-center justify-between py-1">
                            <span className="text-[#047857] font-medium truncate pr-2">
                              {k}
                            </span>
                            <span className="tabular-mono text-[#141517] truncate">
                              {Array.isArray(v) ? `[${v.join(",")}]` : String(v)}
                            </span>
                          </div>
                        ))}
                      <div className="pt-1.5 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[#059669] font-semibold">
                            Axis.Normal#
                          </span>
                          <span className="rounded-full bg-[#059669] px-1.5 py-0.5 text-[9px] font-semibold text-white">
                            # Transformable
                          </span>
                        </div>
                        <div className="tabular-mono text-[10px] text-[#141517]">
                          ({hit.pear.meta["Axis.Normal#"].join(", ")})
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="space-y-1 py-1">
                    <div className="tabular-mono text-[10px] uppercase tracking-[0.1em] text-[#059669]">
                      THREE.Raycaster Ready
                    </div>
                    <p className="text-[11px] leading-relaxed text-[#52555C]">
                      Drag the crystal lens across any limestone slab or cedar louver to inspect live{" "}
                      <code className="font-mono text-[#141517]">Pear&lt;Brep&gt;</code> metadata.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Compact / Mobile Bottom-Docked Raycaster Readout */}
      {isCompact && (
        <div className="pointer-events-none absolute bottom-3 left-3 right-[72px] md:right-3 z-10">
          <div className="rounded-2xl border border-[#141517]/12 bg-[#FAF9F5]/94 px-3 py-2 shadow-lg">
            {hit ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[11px] font-semibold text-[#141517]">
                    {hit.pear.name}
                  </span>
                  <span className="tabular-mono shrink-0 rounded-full bg-[#059669]/12 px-2 py-0.5 text-[9.5px] font-semibold text-[#047857]">
                    {hit.pear.site}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 border-t border-[#141517]/8 pt-1.5 font-mono text-[10px]">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[#52555C]">Floor</span>
                    <span className="font-semibold text-[#141517]">
                      {hit.pear.meta["Building.Floor"]}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[#52555C]">Solar</span>
                    <span className="font-semibold text-[#141517]">
                      {hit.pear.meta["Solar.Radiation"]} kWh
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[#52555C]">Mat</span>
                    <span className="truncate text-[#141517]">
                      {hit.pear.meta["Physics.Material"]}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[#059669]">Normal#</span>
                    <span className="truncate text-[#141517]">
                      ({hit.pear.meta["Axis.Normal#"].join(",")})
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[#52555C]">
                <span className="font-semibold text-[#047857]">Raycaster Ready</span>
                <span>Drag lens over slabs or louvers</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
