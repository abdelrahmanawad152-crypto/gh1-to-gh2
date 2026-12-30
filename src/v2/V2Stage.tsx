"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import "@/v2/v2-stage.css";
import { OpeningAct } from "@/v2/components/act1/OpeningAct";
import { SpatialCanvas } from "@/v2/components/act2/SpatialCanvas";
import { WorkbenchAct } from "@/v2/components/act3/WorkbenchAct";
import { SHIFTS_DATA } from "@/v2/data/shifts/shiftsData";
import { PavilionScene, V2Act } from "@/v2/engine/pavilionScene";
import { clamp } from "@/v2/engine/spring";

export function V2Stage() {
  const [activeAct, setActiveAct] = useState<V2Act>(1);
  const [act2Stage, setAct2Stage] = useState<{ shift: number; step: number }>({
    shift: 0,
    step: 0,
  });
  const [act3Mode, setAct3Mode] = useState<0 | 1>(0);
  const [mobileSim, setMobileSim] = useState(false);
  const [customRenderMode, setCustomRenderMode] = useState(false);
  const [act1PastThreshold, setAct1PastThreshold] = useState(false);
  const [webglLost, setWebglLost] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [playInitialCurtain, setPlayInitialCurtain] = useState(true);

  const shellRef = useRef<HTMLDivElement>(null);
  const viewportWrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const filmGrainRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sceneRef = useRef<PavilionScene | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const act2StageRef = useRef(act2Stage);
  const act3ModeRef = useRef(act3Mode);

  const topBarSolid = activeAct !== 1 || act1PastThreshold;

  useEffect(() => {
    act2StageRef.current = act2Stage;
  }, [act2Stage]);

  useEffect(() => {
    act3ModeRef.current = act3Mode;
  }, [act3Mode]);

  const syncUrlQuery = useCallback(
    (act: V2Act, shiftIdx: number, stepIdx: number, modeIdx: 0 | 1) => {
      if (typeof window === "undefined") return;
      const base = window.location.pathname;
      let nextUrl = base;
      if (act === 2) {
        nextUrl = `${base}?act=2&shift=${shiftIdx + 1}&step=${stepIdx + 1}`;
      } else if (act === 3) {
        nextUrl = `${base}?act=3&mode=${modeIdx}`;
      }
      if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
        window.history.replaceState(null, "", nextUrl);
      }
    },
    []
  );

  // Restore deep-linked stage on initial mount without hydration mismatch
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled || typeof window === "undefined") return;
      const params = new URLSearchParams(window.location.search);
      const rawAct = params.get("act");
      const rawShift = Number(params.get("shift") ?? "1");
      const rawStep = Number(params.get("step") ?? "1");
      const rawMode = Number(params.get("mode") ?? "0");

      const parsedShift = Number.isFinite(rawShift)
        ? clamp(Math.round(rawShift) - 1, 0, SHIFTS_DATA.length - 1)
        : 0;
      const parsedStep = Number.isFinite(rawStep)
        ? clamp(Math.round(rawStep) - 1, 0, 2)
        : 0;
      const parsedMode: 0 | 1 = rawMode === 1 ? 1 : 0;

      if (rawAct === "2") {
        act2StageRef.current = { shift: parsedShift, step: parsedStep };
        setAct2Stage({ shift: parsedShift, step: parsedStep });
        setPlayInitialCurtain(false);
        setActiveAct(2);
      } else if (rawAct === "3") {
        act3ModeRef.current = parsedMode;
        setAct3Mode(parsedMode);
        setPlayInitialCurtain(false);
        setActiveAct(3);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
      toastTimerRef.current = null;
    }, 2400);
  }, []);

  // Mount single persistent Three.js 0.188.0 PavilionScene across all 3 Acts
  useEffect(() => {
    const canvas = canvasRef.current;
    const shell = shellRef.current;
    if (!canvas || !shell) return;

    const pavilion = new PavilionScene(canvas, {
      onContextLostChange: setWebglLost,
    });
    sceneRef.current = pavilion;

    const handleResize = () => pavilion.resize();
    window.addEventListener("resize", handleResize);

    const resizeObserver = new ResizeObserver(() => {
      pavilion.resize();
    });
    resizeObserver.observe(shell);

    return () => {
      window.removeEventListener("resize", handleResize);
      resizeObserver.disconnect();
      pavilion.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Synchronize persistent 3D engine atmosphere & camera on Act change
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    scene.setAct(activeAct, {
      act2Camera: SHIFTS_DATA[act2StageRef.current.shift]?.camera,
      act3SubMode: act3ModeRef.current === 1 ? "translator" : "refactor",
    });

    if (shellRef.current) {
      shellRef.current.scrollLeft = 0;
      shellRef.current.scrollTop = 0;
    }

    if (activeAct !== 1) {
      if (viewportWrapRef.current) {
        viewportWrapRef.current.style.filter = "none";
        viewportWrapRef.current.style.transform = "none";
        viewportWrapRef.current.style.opacity = "1";
      }
      if (filmGrainRef.current) {
        filmGrainRef.current.style.opacity =
          activeAct === 3 ? "0.028" : "0.025";
      }
    } else if (filmGrainRef.current) {
      filmGrainRef.current.style.opacity = "0.036";
    }
  }, [activeAct]);

  // Subtle pointer parallax in Acts 2 & 3 (Act 1 handles pointer inside OpeningAct)
  useEffect(() => {
    if (activeAct === 1) return;
    const onPointerMove = (e: PointerEvent) => {
      const shell = shellRef.current;
      if (!shell) return;
      const rect = shell.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = Math.max(
        -1,
        Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1)
      );
      const ny = Math.max(
        -1,
        Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1)
      );
      sceneRef.current?.setPointerNDC(nx, ny);
    };
    window.addEventListener("pointermove", onPointerMove);
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, [activeAct]);

  // Sync Mobile 390px simulator frame on body & .v2-stage
  useEffect(() => {
    document.body.classList.toggle("v2-mobile-sim", mobileSim);
    const shellEl = shellRef.current;
    const stageEl = shellEl?.closest(".v2-stage");
    if (stageEl) {
      stageEl.classList.toggle("v2-mobile-sim", mobileSim);
    }
    const onTransitionEnd = (e: TransitionEvent) => {
      if (e.propertyName === "width" || e.propertyName === "height") {
        sceneRef.current?.resize();
      }
    };
    shellEl?.addEventListener("transitionend", onTransitionEnd);
    const timer = window.setTimeout(() => {
      sceneRef.current?.resize();
    }, 440);
    return () => {
      shellEl?.removeEventListener("transitionend", onTransitionEnd);
      window.clearTimeout(timer);
    };
  }, [mobileSim]);

  // Cleanup body class & toast timer on unmount
  useEffect(() => {
    return () => {
      document.body.classList.remove("v2-mobile-sim");
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleLoadRenderFile = useCallback(
    async (file: File) => {
      const scene = sceneRef.current;
      if (!scene) return;
      try {
        const name = await scene.loadCustomRender(file);
        setCustomRenderMode(true);
        showToast(`Loaded ${name} onto 18 louver strips.`);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Select a PNG, JPG, or WebP image.";
        showToast(message);
      }
    },
    [showToast]
  );

  const handleReset3D = useCallback(() => {
    sceneRef.current?.resetTo3DPavilion();
    setCustomRenderMode(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    showToast("Restored 3D Twisted Ribbon Pavilion.");
  }, [showToast]);

  const handleAct1Progress = useCallback((p: number) => {
    setAct1PastThreshold((prev) => {
      const next = p > 0.7;
      return prev === next ? prev : next;
    });
  }, []);

  const handleCurtainPlayed = useCallback(() => {
    setPlayInitialCurtain(false);
  }, []);

  const switchAct = useCallback(
    (nextAct: V2Act) => {
      if (nextAct === activeAct) {
        if (nextAct === 1) {
          setAct1PastThreshold(false);
          syncUrlQuery(1, 0, 0, 0);
        }
        return;
      }
      if (nextAct === 1) {
        setAct1PastThreshold(false);
        syncUrlQuery(1, 0, 0, 0);
      } else if (nextAct === 2) {
        const nextStage = { shift: 0, step: 0 };
        act2StageRef.current = nextStage;
        setAct2Stage(nextStage);
        syncUrlQuery(2, 0, 0, act3ModeRef.current);
      } else {
        syncUrlQuery(
          3,
          act2StageRef.current.shift,
          act2StageRef.current.step,
          act3ModeRef.current
        );
      }
      setActiveAct(nextAct);
    },
    [activeAct, syncUrlQuery]
  );

  const handleJumpToAct2Shift = useCallback(
    (shiftIdx: number) => {
      const clamped = clamp(shiftIdx, 0, SHIFTS_DATA.length - 1);
      const nextStage = { shift: clamped, step: 0 };
      act2StageRef.current = nextStage;
      setAct2Stage(nextStage);
      setActiveAct(2);
      syncUrlQuery(2, clamped, 0, act3ModeRef.current);
    },
    [syncUrlQuery]
  );

  const handleAct2StageChange = useCallback(
    (shiftIdx: number, stepIdx: number) => {
      const nextStage = { shift: shiftIdx, step: stepIdx };
      act2StageRef.current = nextStage;
      setAct2Stage(nextStage);
      syncUrlQuery(2, shiftIdx, stepIdx, act3ModeRef.current);
    },
    [syncUrlQuery]
  );

  const handleAct3ModeChange = useCallback(
    (nextMode: 0 | 1) => {
      act3ModeRef.current = nextMode;
      setAct3Mode(nextMode);
      syncUrlQuery(
        3,
        act2StageRef.current.shift,
        act2StageRef.current.step,
        nextMode
      );
    },
    [syncUrlQuery]
  );

  return (
    <div id="v2-shell" ref={shellRef}>
      {/* =================================================================
          1. SINGLE PERSISTENT THREE.JS 0.188.0 VIEWPORT (ALL 3 ACTS)
         ================================================================= */}
      <div
        id="viewport-wrap"
        ref={viewportWrapRef}
        className={activeAct !== 1 ? "is-sharp" : undefined}
      >
        <canvas id="canvas-3d" ref={canvasRef} />
      </div>

      {/* Atmospheric Edge/Bottom Contrast Scrim for Acts 2 & 3 (Zero 3D Blur) */}
      <div
        id="scrim-layer"
        style={{ opacity: activeAct === 1 ? 0 : 1 }}
      />

      {/* Persistent 35mm Film Grain (0.036 Act 1, 0.025 Acts 2-3) */}
      <div
        id="film-grain"
        ref={filmGrainRef}
        className={activeAct !== 1 ? "is-studio" : undefined}
      />

      {/* =================================================================
          2. QUIET 52PX TOP HUD (PERSISTENT ACROSS ALL 3 ACTS)
         ================================================================= */}
      <header
        id="v2-top-bar"
        className={`absolute top-0 left-0 right-0 z-40 h-[52px] px-4 sm:px-8 flex items-center justify-between border-b ${
          topBarSolid
            ? "border-white/[0.08] bg-[#07080A]/78 backdrop-blur-md"
            : "border-transparent bg-transparent"
        }`}
      >
        {/* Left: GH1 — GH2 Wordmark (Returns to Act 1) */}
        <button
          type="button"
          onClick={() => switchAct(1)}
          aria-label="GH1 to GH2 — Return to Opening Act"
          className="flex items-center gap-2 text-left cursor-pointer whitespace-nowrap shrink-0"
        >
          <span className="font-v2-display text-[13px] font-semibold tracking-[0.14em] uppercase text-[#F6F2EA] whitespace-nowrap">
            GH1 <span className="text-[#D8C7A8] mx-0.5">—</span> GH2
          </span>
        </button>

        {/* Center: 3-Act Navigation */}
        <nav
          role="tablist"
          className="desktop-only flex items-center gap-5 font-v2-mono text-[10px] tracking-[0.16em] uppercase whitespace-nowrap shrink-0"
          aria-label="V2 Acts"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeAct === 1}
            onClick={() => switchAct(1)}
            className={`cursor-pointer ${
              activeAct === 1
                ? "text-[#F6F2EA]"
                : "text-[#8E8E98] hover:text-[#F6F2EA]"
            }`}
          >
            01 OPENING
          </button>
          <span aria-hidden="true" className="text-white/15">
            /
          </span>
          <button
            type="button"
            role="tab"
            aria-selected={activeAct === 2}
            onClick={() => switchAct(2)}
            className={`cursor-pointer ${
              activeAct === 2
                ? "text-[#10B981]"
                : "text-[#8E8E98] hover:text-[#F6F2EA]"
            }`}
          >
            02 CANVAS
          </button>
          <span aria-hidden="true" className="text-white/15">
            /
          </span>
          <button
            type="button"
            role="tab"
            aria-selected={activeAct === 3}
            onClick={() => switchAct(3)}
            className={`cursor-pointer ${
              activeAct === 3
                ? "text-[#10B981]"
                : "text-[#8E8E98] hover:text-[#F6F2EA]"
            }`}
          >
            03 WORKBENCH
          </button>
        </nav>

        {/* Compact 3-Act Navigation for Mobile & 390px Simulator */}
        <nav
          role="tablist"
          className="mobile-only items-center gap-1.5 font-v2-mono text-[9.5px] tracking-[0.12em] uppercase whitespace-nowrap shrink-0"
          aria-label="V2 Acts"
        >
          <button
            type="button"
            role="tab"
            aria-label="01 Opening"
            aria-selected={activeAct === 1}
            onClick={() => switchAct(1)}
            className={`px-1 py-0.5 cursor-pointer ${
              activeAct === 1 ? "text-[#F6F2EA]" : "text-[#8E8E98]"
            }`}
          >
            01
          </button>
          <span aria-hidden="true" className="text-white/15">
            /
          </span>
          <button
            type="button"
            role="tab"
            aria-label="02 Canvas"
            aria-selected={activeAct === 2}
            onClick={() => switchAct(2)}
            className={`px-1 py-0.5 cursor-pointer ${
              activeAct === 2 ? "text-[#10B981]" : "text-[#8E8E98]"
            }`}
          >
            02
          </button>
          <span aria-hidden="true" className="text-white/15">
            /
          </span>
          <button
            type="button"
            role="tab"
            aria-label="03 Workbench"
            aria-selected={activeAct === 3}
            onClick={() => switchAct(3)}
            className={`px-1 py-0.5 cursor-pointer ${
              activeAct === 3 ? "text-[#10B981]" : "text-[#8E8E98]"
            }`}
          >
            03
          </button>
        </nav>

        {/* Right: Load Render (Act 1 only) + Mobile 390px Toggle */}
        <div className="flex items-center gap-2 font-v2-mono text-[10px] whitespace-nowrap shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void handleLoadRenderFile(file);
            }}
          />

          {activeAct === 1 && customRenderMode && (
            <button
              type="button"
              onClick={handleReset3D}
              className="h-7 px-2.5 border border-[#10B981]/45 text-[#10B981] hover:bg-[#10B981]/10 cursor-pointer whitespace-nowrap shrink-0"
            >
              Reset 3D
            </button>
          )}

          {activeAct === 1 && !mobileSim && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`${
                customRenderMode ? "desktop-only " : ""
              }h-7 px-2.5 border border-white/[0.12] hover:border-white/[0.28] bg-[#050608]/40 backdrop-blur-sm text-[#A1A1AA] hover:text-[#F6F2EA] cursor-pointer whitespace-nowrap shrink-0`}
              title="Load a PNG, JPG, or WebP Rhino 9 render (or drag and drop)"
            >
              Load Render
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileSim((prev) => !prev)}
            className={`hidden md:inline-flex items-center h-7 px-2.5 border bg-[#050608]/40 backdrop-blur-sm cursor-pointer whitespace-nowrap shrink-0 ${
              mobileSim
                ? "border-[#10B981]/50 text-[#10B981]"
                : "border-white/[0.12] hover:border-white/[0.28] text-[#A1A1AA] hover:text-[#F6F2EA]"
            }`}
          >
            {mobileSim ? "Exit 390px" : "Mobile 390px"}
          </button>
        </div>
      </header>

      {/* =================================================================
          3. ACT 1 — CINEMATIC TWILIGHT OPENING & 36-RIB UNFOLD
         ================================================================= */}
      {activeAct === 1 && (
        <OpeningAct
          sceneRef={sceneRef}
          shellRef={shellRef}
          viewportWrapRef={viewportWrapRef}
          filmGrainRef={filmGrainRef}
          mobileSim={mobileSim}
          playInitialCurtain={playInitialCurtain}
          onCurtainPlayed={handleCurtainPlayed}
          onEnterAct2={() => switchAct(2)}
          onLoadRenderFile={(file) => void handleLoadRenderFile(file)}
          onProgressChange={handleAct1Progress}
        />
      )}

      {/* =================================================================
          4. ACT 2 — 8-SHIFT FLUID SPRING SPATIAL DYNAMO CANVAS
         ================================================================= */}
      {activeAct === 2 && (
        <SpatialCanvas
          sceneRef={sceneRef}
          shellRef={shellRef}
          mobileSim={mobileSim}
          initialShift={act2Stage.shift}
          initialStep={act2Stage.step}
          onStageChange={handleAct2StageChange}
          onEnterAct3={() => switchAct(3)}
        />
      )}

      {/* =================================================================
          5. ACT 3 — LIVE REFACTOR, HABIT TRANSLATOR & REAL HOPPER RAG
         ================================================================= */}
      {activeAct === 3 && (
        <WorkbenchAct
          sceneRef={sceneRef}
          mobileSim={mobileSim}
          initialMode={act3Mode}
          onModeChange={handleAct3ModeChange}
          onJumpToAct2Shift={handleJumpToAct2Shift}
        />
      )}

      {/* WebGL Context Loss Notice */}
      {webglLost && (
        <div
          role="alert"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 border border-[#F59E0B]/45 bg-[#07080A]/92 backdrop-blur-md font-v2-mono text-[10.5px] text-[#F6F2EA] pointer-events-none"
        >
          3D viewport context paused — recovering WebGL surface...
        </div>
      )}

      {/* Subtle Status Toast */}
      {toastMsg && (
        <div
          id="toast"
          role="status"
          aria-live="polite"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-[6px] border border-white/[0.1] bg-[#121417] font-v2-mono text-[11px] text-[#F6F2EA] pointer-events-none"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
