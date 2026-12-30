"use client";

import React, { useEffect, useRef, useState } from "react";
import { PavilionScene } from "@/v2/engine/pavilionScene";
import { Spring, clamp, lerp, smootherstep } from "@/v2/engine/spring";

export interface OpeningActProps {
  sceneRef: React.RefObject<PavilionScene | null>;
  shellRef: React.RefObject<HTMLDivElement | null>;
  viewportWrapRef: React.RefObject<HTMLDivElement | null>;
  filmGrainRef: React.RefObject<HTMLDivElement | null>;
  mobileSim: boolean;
  playInitialCurtain: boolean;
  onCurtainPlayed: () => void;
  onEnterAct2: () => void;
  onLoadRenderFile: (file: File) => void;
  onProgressChange?: (p: number) => void;
}

export function OpeningAct({
  sceneRef,
  shellRef,
  viewportWrapRef,
  filmGrainRef,
  mobileSim,
  playInitialCurtain,
  onCurtainPlayed,
  onEnterAct2,
  onLoadRenderFile,
  onProgressChange,
}: OpeningActProps) {
  const [curtainRevealed, setCurtainRevealed] = useState(!playInitialCurtain);
  const [uiRevealed, setUiRevealed] = useState(false);
  const [dropActive, setDropActive] = useState(false);

  // Direct DOM refs driven at 60/120Hz without React re-renders
  const vignetteRef = useRef<HTMLDivElement>(null);
  const flareRef = useRef<HTMLDivElement>(null);
  const letterTopRef = useRef<HTMLDivElement>(null);
  const letterBotRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLElement>(null);
  const scrubberHitRef = useRef<HTMLDivElement>(null);
  const scrubberFillRef = useRef<HTMLDivElement>(null);
  const scrubberReadoutRef = useRef<HTMLSpanElement>(null);

  // Shared second-order damped Spring for unfold progress [0..1]
  const unfoldSpringRef = useRef<Spring>(new Spring(0, 56, 15));
  const handedOffRef = useRef(false);
  const mobileSimRef = useRef(mobileSim);
  const onEnterAct2Ref = useRef(onEnterAct2);
  const onLoadRenderFileRef = useRef(onLoadRenderFile);
  const onProgressChangeRef = useRef(onProgressChange);

  useEffect(() => {
    mobileSimRef.current = mobileSim;
  }, [mobileSim]);

  useEffect(() => {
    onEnterAct2Ref.current = onEnterAct2;
  }, [onEnterAct2]);

  useEffect(() => {
    onLoadRenderFileRef.current = onLoadRenderFile;
  }, [onLoadRenderFile]);

  useEffect(() => {
    onProgressChangeRef.current = onProgressChange;
  }, [onProgressChange]);

  // Trigger 1.1s opening black curtain fade-up & masked headline line-clip reveal
  useEffect(() => {
    let raf2 = 0;
    let curtainDoneTimer = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        if (playInitialCurtain) {
          setCurtainRevealed(true);
          curtainDoneTimer = window.setTimeout(() => {
            onCurtainPlayed();
          }, 1150);
        }
        setUiRevealed(true);
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
      if (curtainDoneTimer) window.clearTimeout(curtainDoneTimer);
    };
  }, [playInitialCurtain, onCurtainPlayed]);

  // Spring-driven unfold choreography + optical rack-focus handoff + inputs
  useEffect(() => {
    const vpWrapEl = viewportWrapRef.current;
    const spring = unfoldSpringRef.current;
    spring.snap(0);
    handedOffRef.current = false;
    sceneRef.current?.setUnfoldProgress(0);

    const scrubber = { active: false };
    const gesture = {
      active: false,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastTime: 0,
      isHoriz: null as boolean | null,
      velP: 0,
    };

    const applyVisuals = (rawP: number) => {
      const p = clamp(rawP, 0, 1);
      sceneRef.current?.setUnfoldProgress(p);
      onProgressChangeRef.current?.(p);

      // Phase A — Editorial lower-left exit (p: 0.00 -> 0.35)
      const exitP = smootherstep(0.0, 0.35, p);
      if (copyRef.current) {
        copyRef.current.style.opacity = (1 - exitP).toFixed(3);
        copyRef.current.style.transform = `translate3d(0, ${(-26 * exitP).toFixed(2)}px, 0)`;
        copyRef.current.style.filter =
          exitP > 0.01 ? `blur(${(exitP * 4).toFixed(2)}px)` : "none";
      }
      if (layerRef.current) {
        layerRef.current.style.pointerEvents = exitP < 0.85 ? "auto" : "none";
      }

      // Retract 28px desktop anamorphic letterbox bars (p: 0.0 -> 0.45)
      const barU = smootherstep(0.0, 0.45, p);
      if (letterTopRef.current) {
        letterTopRef.current.style.transform = `translate3d(0, ${(-28 * barU).toFixed(2)}px, 0)`;
      }
      if (letterBotRef.current) {
        letterBotRef.current.style.transform = `translate3d(0, ${(28 * barU).toFixed(2)}px, 0)`;
      }

      // Fade horizon flare, vignette & ease film grain from 0.036 -> 0.025
      if (flareRef.current) {
        flareRef.current.style.opacity = (
          1 - smootherstep(0.0, 0.45, p)
        ).toFixed(3);
      }
      if (vignetteRef.current) {
        vignetteRef.current.style.opacity = (
          1 - smootherstep(0.45, 0.96, p)
        ).toFixed(3);
      }
      if (filmGrainRef.current) {
        const grainOp = lerp(0.036, 0.025, smootherstep(0.25, 0.95, p));
        filmGrainRef.current.style.opacity = grainOp.toFixed(4);
      }

      // Optical Rack-Focus Bell Curve:
      // Peaks smoothly mid-transition (p ≈ 0.55, ~16px blur) and pulls cleanly
      // back to 0px razor-sharp focus as p -> 1.0 before Act 2 handoff.
      const blurRise = smootherstep(0.16, 0.55, p);
      const blurPull = 1 - smootherstep(0.55, 0.96, p);
      const blurBell = blurRise * blurPull;
      const blurPx = blurBell * 16;
      const scaleVal = 1 + blurBell * 0.045;
      const vpOpacity = 1 - blurBell * 0.22;

      const vpWrap = vpWrapEl;
      if (vpWrap) {
        vpWrap.style.filter =
          blurPx > 0.05 ? `blur(${blurPx.toFixed(2)}px)` : "none";
        vpWrap.style.transform =
          Math.abs(scaleVal - 1) > 0.0005
            ? `scale(${scaleVal.toFixed(4)})`
            : "none";
        vpWrap.style.opacity = vpOpacity.toFixed(3);
      }

      // Bottom 2px interactive scrubber rail
      if (scrubberFillRef.current) {
        scrubberFillRef.current.style.width = `${(p * 100).toFixed(2)}%`;
      }
      if (scrubberReadoutRef.current) {
        scrubberReadoutRef.current.textContent = p.toFixed(2);
      }
      if (scrubberHitRef.current) {
        scrubberHitRef.current.setAttribute(
          "aria-valuenow",
          String(Math.round(p * 100))
        );
      }
    };

    applyVisuals(0);

    // Frame-rate independent Spring loop synced to PavilionScene
    let rafId = 0;
    let lastNow = 0;
    const onVisibilityChange = () => {
      lastNow = 0;
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (!lastNow) lastNow = now;
      const dt = Math.min(0.033, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;

      if (!scrubber.active && !gesture.active) {
        spring.step(dt);
        if (spring.pos < 0) {
          spring.pos = 0;
          spring.vel = 0;
        } else if (spring.pos > 1) {
          spring.pos = 1;
          spring.vel = 0;
        }
      }

      applyVisuals(spring.pos);

      // Clean optical handoff into Act 2 once rack-focus returns to 0px sharp
      if (
        !handedOffRef.current &&
        !scrubber.active &&
        !gesture.active &&
        spring.target >= 0.98 &&
        spring.pos >= 0.965
      ) {
        handedOffRef.current = true;
        onEnterAct2Ref.current();
      }
    };
    rafId = requestAnimationFrame(tick);

    // Input 1: Wheel / trackpad (vertical or horizontal)
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const dominant =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      spring.target = clamp(spring.target + dominant * 0.00085, 0, 1);
    };

    // Input 2: Keyboard ArrowRight / ArrowLeft
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        spring.target = e.repeat ? clamp(spring.target + 0.08, 0, 1) : 1;
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        spring.target = e.repeat ? clamp(spring.target - 0.08, 0, 1) : 0;
      }
    };

    // Input 3: Bottom 2px Scrubber Drag
    const scrubberEl = scrubberHitRef.current;
    const onScrubberDown = (e: PointerEvent) => {
      const shell = shellRef.current;
      if (!shell) return;
      scrubber.active = true;
      scrubberEl?.classList.add("scrubbing");
      const rect = shell.getBoundingClientRect();
      const ratio = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      spring.snap(ratio);
      e.stopPropagation();
    };

    // Input 4: Mobile / Mobile 390px Sim 1:1 Horizontal Swipe-Left
    const shellEl = shellRef.current;
    const onShellDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, header, #scrubber-hit, input")) return;
      const isSwipeAllowed =
        e.pointerType === "touch" ||
        mobileSimRef.current ||
        window.innerWidth < 768;
      if (!isSwipeAllowed) return;
      gesture.active = true;
      gesture.startX = e.clientX;
      gesture.startY = e.clientY;
      gesture.lastX = e.clientX;
      gesture.lastTime = performance.now();
      gesture.isHoriz = null;
      gesture.velP = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      const shell = shellRef.current;
      if (!shell) return;
      const rect = shell.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nx = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
        const ny = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
        sceneRef.current?.setPointerNDC(nx, ny);
      }

      if (scrubber.active && rect.width > 0) {
        const ratio = clamp((e.clientX - rect.left) / rect.width, 0, 1);
        spring.snap(ratio);
        return;
      }

      if (gesture.active) {
        const dxTotal = e.clientX - gesture.startX;
        const dyTotal = e.clientY - gesture.startY;
        if (
          gesture.isHoriz === null &&
          (Math.abs(dxTotal) > 5 || Math.abs(dyTotal) > 5)
        ) {
          gesture.isHoriz = Math.abs(dxTotal) >= Math.abs(dyTotal);
        }
        if (gesture.isHoriz) {
          const now = performance.now();
          const dtMs = Math.max(8, now - gesture.lastTime);
          const dx = e.clientX - gesture.lastX;
          const sens = 1 / Math.max(210, rect.width * 0.65);
          const deltaP = -dx * sens;
          const nextP = clamp(spring.pos + deltaP, 0, 1);
          spring.snap(nextP);
          gesture.velP = (deltaP / dtMs) * 16;
          gesture.lastX = e.clientX;
          gesture.lastTime = now;
        }
      }
    };

    const onPointerUp = () => {
      if (scrubber.active) {
        scrubber.active = false;
        scrubberEl?.classList.remove("scrubbing");
        if (spring.pos >= 0.94 && !handedOffRef.current) {
          spring.target = 1;
        }
      }
      if (gesture.active) {
        gesture.active = false;
        if (gesture.isHoriz) {
          const projected = clamp(spring.pos + gesture.velP * 7.5, 0, 1);
          spring.target = projected >= 0.85 ? 1 : projected;
        }
        gesture.velP = 0;
      }
    };

    // Input 5: Drag-and-Drop Custom Rhino 9 Render onto 18 Louver Strips
    let dragDepth = 0;
    const hasFileDrag = (e: DragEvent) =>
      Boolean(e.dataTransfer?.types?.includes("Files"));
    const onDragEnter = (e: DragEvent) => {
      if (!hasFileDrag(e)) return;
      e.preventDefault();
      dragDepth++;
      setDropActive(true);
    };
    const onDragOver = (e: DragEvent) => {
      if (!hasFileDrag(e)) return;
      e.preventDefault();
    };
    const onDragLeave = (e: DragEvent) => {
      if (!hasFileDrag(e)) return;
      dragDepth--;
      if (dragDepth <= 0) {
        dragDepth = 0;
        setDropActive(false);
      }
    };
    const onDrop = (e: DragEvent) => {
      if (!hasFileDrag(e)) return;
      e.preventDefault();
      dragDepth = 0;
      setDropActive(false);
      const file = e.dataTransfer?.files?.[0];
      if (file) onLoadRenderFileRef.current(file);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    scrubberEl?.addEventListener("pointerdown", onScrubberDown);
    shellEl?.addEventListener("pointerdown", onShellDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      scrubberEl?.removeEventListener("pointerdown", onScrubberDown);
      shellEl?.removeEventListener("pointerdown", onShellDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);

      // Guarantee ZERO residual CSS blur or transform when handing off to Act 2
      if (vpWrapEl) {
        vpWrapEl.style.filter = "none";
        vpWrapEl.style.transform = "none";
        vpWrapEl.style.opacity = "1";
      }
    };
  }, [filmGrainRef, sceneRef, shellRef, viewportWrapRef]);

  const handleEnterCanvas = () => {
    unfoldSpringRef.current.target = 1;
  };

  return (
    <>
      {/* 1.1s Opening Black Curtain Fade-Up */}
      {playInitialCurtain && (
        <div
          id="opening-curtain"
          className={curtainRevealed ? "revealed" : undefined}
        />
      )}

      {/* 28px Desktop Anamorphic Letterbox Bars (retract p: 0 -> 0.45) */}
      <div id="letterbox-top" ref={letterTopRef} className="letterbox-bar" />
      <div
        id="letterbox-bottom"
        ref={letterBotRef}
        className="letterbox-bar"
      />

      {/* Cinematic Vignette & Warm Horizon Flare */}
      <div id="cinematic-vignette" ref={vignetteRef} />
      <div id="horizon-flare" ref={flareRef} />

      {/* Lower-Left Unboxed Editorial Typography (Zero Boxes/Cards) */}
      <section
        id="act1-layer"
        ref={layerRef}
        className="absolute inset-0 z-10 pointer-events-none flex items-end pb-14 sm:pb-20 px-6 sm:px-12 lg:px-16"
      >
        <div
          id="act1-copy"
          ref={copyRef}
          className={`pointer-events-auto max-w-[960px] will-change-transform ${uiRevealed ? "revealed-ui" : ""}`}
        >
          <div className="line-mask mb-4">
            <div className="line-reveal font-v2-mono text-[10px] uppercase tracking-[0.26em] text-[#C9BCA4] flex items-center gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]/85 inline-block" />
              <span>RHINO 9 &nbsp;·&nbsp; GRASSHOPPER TRANSITION</span>
            </div>
          </div>

          <h1 id="hero-title" className="hero-display-title mb-6">
            <span className="line-mask pb-1">
              <span className="line-reveal line-reveal-delay-1">
                Grasshopper 1
              </span>
            </span>
            <span className="line-mask pb-1.5">
              <span className="line-reveal line-reveal-delay-2">
                <span className="title-connector">—</span>
                Grasshopper 2
              </span>
            </span>
          </h1>

          <div className="line-mask mb-8">
            <p className="line-reveal line-reveal-delay-3 font-v2-sans text-[15px] font-light leading-[1.62] text-[#B9B5AC] max-w-[42ch]">
              Move your existing GH1 workflows into the new Rhino 9 graph, one
              habit at a time.
            </p>
          </div>

          <div className="line-mask">
            <div className="line-reveal line-reveal-delay-4 flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={handleEnterCanvas}
                className="btn-hairline-cta font-v2-sans text-[14px] font-normal tracking-[0.01em]"
              >
                <span>Enter the canvas</span>
                <span className="cta-arrow font-v2-mono text-[#D8C7A8]">→</span>
              </button>

              <span className="desktop-only font-v2-mono text-[10.5px] text-[#8E8E98] tracking-[0.04em]">
                Scroll, drag rail, or press →
              </span>

              <span className="mobile-only hidden font-v2-mono text-[10.5px] text-[#A1A1AA] items-center gap-1.5">
                <span className="swipe-nudge text-[#10B981]">←</span>
                <span>Swipe left</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom 2px Interactive Scrubber Rail (0.00 -> 1.00) */}
      <div
        id="scrubber-hit"
        ref={scrubberHitRef}
        role="slider"
        aria-label="Opening pavilion unfold progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        title="Drag to scrub unfold and rack-focus"
      >
        <span id="scrubber-readout" ref={scrubberReadoutRef}>
          0.00
        </span>
        <div id="scrubber-rail">
          <div id="scrubber-fill" ref={scrubberFillRef} />
        </div>
      </div>

      {/* Drag-and-Drop Custom Render Overlay */}
      {dropActive && (
        <div
          id="drop-overlay"
          className="fixed inset-0 z-50 bg-[#050608]/85 backdrop-blur-md flex items-center justify-center pointer-events-none"
        >
          <div className="px-6 py-4 rounded-[6px] border border-[#10B981]/50 bg-[#121417] text-center">
            <div className="font-v2-mono text-[11px] uppercase tracking-[0.12em] text-[#10B981] mb-1">
              Drop Rhino 9 Render
            </div>
            <div className="font-v2-sans text-[13px] text-[#A1A1AA]">
              Maps onto 18 articulated 3D louver strips
            </div>
          </div>
        </div>
      )}
    </>
  );
}
