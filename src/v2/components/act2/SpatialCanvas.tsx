"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  type Act2PavilionConfig,
  type DisplayRuleMode,
  type PavilionScene,
} from "@/v2/engine/pavilionScene";
import { Spring, clamp, isReducedMotion, lerp } from "@/v2/engine/spring";
import { SHIFTS_DATA } from "@/v2/data/shifts/shiftsData";
import { ShiftSpecSheet } from "./ShiftSpecSheet";

export interface SpatialCanvasProps {
  sceneRef: React.RefObject<PavilionScene | null>;
  shellRef: React.RefObject<HTMLDivElement | null>;
  mobileSim: boolean;
  initialShift?: number;
  initialStep?: number;
  onStageChange?: (shiftIndex: number, stepIndex: number) => void;
  onEnterAct3: () => void;
}

type S2ModKey = "removeNulls" | "reverse" | "cullOdd" | "simplify" | "graft";

interface Point2D {
  x: number;
  y: number;
}

interface NudgeState {
  x: Spring;
  y: Spring;
}

function elasticBezier(a: Point2D | null, b: Point2D | null, vel = 0): string {
  if (!a || !b) return "";
  const dx = Math.max(24, Math.abs(b.x - a.x) * 0.45);
  const flexY = clamp(vel * 8.5, -24, 24);
  return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} C ${(a.x + dx).toFixed(1)} ${(a.y + flexY).toFixed(1)}, ${(b.x - dx).toFixed(1)} ${(b.y - flexY).toFixed(1)}, ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

function sampleCubic(
  a: Point2D | null,
  b: Point2D | null,
  t: number,
  vel = 0
): Point2D {
  if (!a || !b) return { x: 0, y: 0 };
  const dx = Math.max(24, Math.abs(b.x - a.x) * 0.45);
  const flexY = clamp(vel * 8.5, -24, 24);
  const c1x = a.x + dx;
  const c1y = a.y + flexY;
  const c2x = b.x - dx;
  const c2y = b.y - flexY;
  const mt = 1 - t;
  return {
    x:
      mt * mt * mt * a.x +
      3 * mt * mt * t * c1x +
      3 * mt * t * t * c2x +
      t * t * t * b.x,
    y:
      mt * mt * mt * a.y +
      3 * mt * mt * t * c1y +
      3 * mt * t * t * c2y +
      t * t * t * b.y,
  };
}

function getPortInPane(portId: string, paneRect: DOMRect): Point2D | null {
  const el = document.getElementById(portId);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return {
    x: r.left + r.width * 0.5 - paneRect.left,
    y: r.top + r.height * 0.5 - paneRect.top,
  };
}

type SvgSlotMap = Record<string, SVGElement>;
const svgSlotCache = new WeakMap<SVGSVGElement, SvgSlotMap>();

function getSvgSlots(svg: SVGSVGElement): SvgSlotMap {
  let map = svgSlotCache.get(svg);
  if (!map) {
    map = {};
    const nodes = svg.querySelectorAll<SVGElement>("[data-slot]");
    nodes.forEach((el) => {
      const key = el.dataset.slot;
      if (key) map![key] = el;
    });
    svgSlotCache.set(svg, map);
  }
  return map;
}

function setAttr(el: SVGElement | undefined, name: string, value: string): void {
  if (!el) return;
  if (el.getAttribute(name) !== value) {
    el.setAttribute(name, value);
  }
}

function setSvgVisible(el: SVGElement | undefined, show: boolean): void {
  if (!el) return;
  const next = show ? "" : "none";
  if (el.style.display !== next) {
    el.style.display = next;
  }
}

const DISPLAY_SYNTAX: Record<DisplayRuleMode, string> = {
  travertine: 'Zone == "Bridge" -> Material: Travertine',
  torsion: "Tint Torsion# -> Emerald to Champagne (0..65°)",
  daylight: "Tint Daylight -> Steel to Amber (42..94%)",
};

const ZOOMABLE_PIN_EXTRAS = ["Tolerance", "Layer", "Material"];

export function SpatialCanvas({
  sceneRef,
  shellRef,
  mobileSim,
  initialShift = 0,
  initialStep = 0,
  onStageChange,
  onEnterAct3,
}: SpatialCanvasProps) {
  const startShift = clamp(initialShift, 0, SHIFTS_DATA.length - 1);
  const startStep = clamp(initialStep, 0, 2);

  // Core Act 2 Navigation State (8 Shifts × 3 Steps)
  const [shift, setShift] = useState(startShift);
  const [steps, setSteps] = useState<number[]>(() => {
    const arr = [0, 0, 0, 0, 0, 0, 0, 0];
    arr[startShift] = startStep;
    return arr;
  });
  const [orbitMode, setOrbitMode] = useState(false);
  const [specSheetOpen, setSpecSheetOpen] = useState(false);

  // Per-Shift Interactive States
  const [s1Culled, setS1Culled] = useState(false);
  const [s1BakeOn, setS1BakeOn] = useState(false);

  const [s2Ghost, setS2Ghost] = useState(false);
  const [s2Mods, setS2Mods] = useState<Record<S2ModKey, boolean>>({
    removeNulls: true,
    reverse: false,
    cullOdd: false,
    simplify: true,
    graft: false,
  });

  const [twistAngle, setTwistAngle] = useState(90);
  const [fieldWave, setFieldWave] = useState(false);

  const [s4PullWires, setS4PullWires] = useState(false);
  const [s4AnemWarn, setS4AnemWarn] = useState(false);
  const [ribCount, setRibCount] = useState(36);

  const [displayRule, setDisplayRule] = useState<DisplayRuleMode>("travertine");

  const [s6Gh1Blocking, setS6Gh1Blocking] = useState(false);
  const [s6Gh1Pct, setS6Gh1Pct] = useState(0);
  const [s6Cores, setS6Cores] = useState<number[]>([
    100, 100, 100, 100, 100, 100, 100, 100,
  ]);
  const [s6Status, setS6Status] = useState("Ready · Non-blocking");

  const [lockBasePortals, setLockBasePortals] = useState(true);
  const [clampTorsion, setClampTorsion] = useState(true);

  const [s8SyncedCount, setS8SyncedCount] = useState(0);
  const [s8ExtraPins, setS8ExtraPins] = useState(1);

  // DOM Refs for 60/120Hz Spring-Driven Transforms
  const dragLayerRef = useRef<HTMLDivElement>(null);
  const trackViewportRef = useRef<HTMLDivElement>(null);
  const graphTrackRef = useRef<HTMLDivElement>(null);
  const stepPillRef = useRef<HTMLDivElement>(null);
  const tabNavRef = useRef<HTMLElement>(null);
  const tabBarRef = useRef<HTMLDivElement>(null);
  const pearScopeRef = useRef<HTMLDivElement>(null);
  const drafting3dRef = useRef<SVGSVGElement>(null);
  const fixedOrderRef = useRef<HTMLDivElement>(null);
  const inspectDocsBtnRef = useRef<HTMLButtonElement>(null);
  const onStageChangeRef = useRef(onStageChange);

  useEffect(() => {
    onStageChangeRef.current = onStageChange;
  }, [onStageChange]);

  // Second-Order Damped Springs (Never CSS Easing)
  const panSpringRef = useRef(new Spring(startShift, 130, 19));
  const pillSpringRef = useRef(new Spring(startStep, 260, 24));
  const tabBarXSpringRef = useRef(new Spring(0, 210, 23));
  const tabBarWSpringRef = useRef(new Spring(68, 210, 23));
  const mergeSpringsRef = useRef<Spring[]>(
    Array.from(
      { length: 8 },
      (_, idx) =>
        new Spring(idx === startShift && startStep >= 1 ? 1 : 0, 130, 18.5)
    )
  );
  const pipSpringsRef = useRef<Spring[]>(
    Array.from(
      { length: 5 },
      () => new Spring(startShift === 1 && startStep >= 1 ? 1 : 0, 260, 18)
    )
  );
  const scopeXSpringRef = useRef(new Spring(0, 160, 20));
  const scopeYSpringRef = useRef(new Spring(0, 160, 20));
  const nudgeSpringsRef = useRef<Map<string, NudgeState>>(new Map());

  // Mutable live refs read inside RAF loop without re-binding listeners
  const stateRef = useRef({
    shift: startShift,
    steps: (() => {
      const arr = [0, 0, 0, 0, 0, 0, 0, 0];
      arr[startShift] = startStep;
      return arr;
    })(),
    orbitMode: false,
    specSheetOpen: false,
    s1Culled: false,
    s1BakeOn: false,
    s2Mods: {
      removeNulls: true,
      reverse: false,
      cullOdd: false,
      simplify: true,
      graft: false,
    },
    twistAngle: 90,
    fieldWave: false,
    s4PullWires: false,
    ribCount: 36,
    displayRule: "travertine" as DisplayRuleMode,
    lockBasePortals: true,
    clampTorsion: true,
    hoveredRibIdx: -1,
  });

  const timersRef = useRef<{
    loop: number | null;
    async: number | null;
    gh1: number | null;
    pipTimers: number[];
  }>({ loop: null, async: null, gh1: null, pipTimers: [] });

  // Keep live stateRef synced
  useEffect(() => {
    stateRef.current = {
      ...stateRef.current,
      shift,
      steps,
      orbitMode,
      specSheetOpen,
      s1Culled,
      s1BakeOn,
      s2Mods,
      twistAngle,
      fieldWave,
      s4PullWires,
      ribCount,
      displayRule,
      lockBasePortals,
      clampTorsion,
    };
  }, [
    shift,
    steps,
    orbitMode,
    specSheetOpen,
    s1Culled,
    s1BakeOn,
    s2Mods,
    twistAngle,
    fieldWave,
    s4PullWires,
    ribCount,
    displayRule,
    lockBasePortals,
    clampTorsion,
  ]);

  const getNudge = useCallback((id: string): NudgeState => {
    let entry = nudgeSpringsRef.current.get(id);
    if (!entry) {
      entry = {
        x: new Spring(0, 240, 18),
        y: new Spring(0, 240, 18),
      };
      nudgeSpringsRef.current.set(id, entry);
    }
    return entry;
  }, []);

  const buildPavilionConfig = useCallback(
    (
      overrides?: Partial<Act2PavilionConfig>,
      waveMode?: Act2PavilionConfig["waveMode"]
    ): Act2PavilionConfig => {
      const s = stateRef.current;
      return {
        shiftIndex: overrides?.shiftIndex ?? s.shift,
        stepIndex: overrides?.stepIndex ?? s.steps[overrides?.shiftIndex ?? s.shift],
        ribCount: overrides?.ribCount ?? s.ribCount,
        twistAngle: overrides?.twistAngle ?? s.twistAngle,
        s1Culled: overrides?.s1Culled ?? s.s1Culled,
        s1BakeOn: overrides?.s1BakeOn ?? s.s1BakeOn,
        s2Mods: overrides?.s2Mods ?? s.s2Mods,
        fieldWave: overrides?.fieldWave ?? s.fieldWave,
        displayRule: overrides?.displayRule ?? s.displayRule,
        hoveredRibIdx: overrides?.hoveredRibIdx ?? s.hoveredRibIdx,
        lockBasePortals: overrides?.lockBasePortals ?? s.lockBasePortals,
        clampTorsion: overrides?.clampTorsion ?? s.clampTorsion,
        waveMode,
      };
    },
    []
  );

  // Sync top shift underline spring target + scroll active tab inside nav only
  const syncTabBarTarget = useCallback((targetShift: number) => {
    const nav = tabNavRef.current;
    if (!nav) return;
    const btn = nav.querySelector<HTMLButtonElement>(
      `[data-stab="${targetShift}"]`
    );
    if (!btn) return;
    tabBarXSpringRef.current.target = btn.offsetLeft;
    tabBarWSpringRef.current.target = btn.offsetWidth;
    const targetLeft = btn.offsetLeft - (nav.clientWidth - btn.offsetWidth) * 0.5;
    nav.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: isReducedMotion() ? "auto" : "smooth",
    });
  }, []);

  const selectShift = useCallback(
    (idx: number) => {
      const clamped = clamp(idx, 0, SHIFTS_DATA.length - 1);
      setShift(clamped);
      stateRef.current.shift = clamped;
      panSpringRef.current.target = clamped;

      const curStep = stateRef.current.steps[clamped];
      pillSpringRef.current.target = curStep;
      onStageChangeRef.current?.(clamped, curStep);

      const preset = SHIFTS_DATA[clamped].camera;
      sceneRef.current?.setAct2Camera(preset, panSpringRef.current.vel);

      syncTabBarTarget(clamped);
      sceneRef.current?.applyAct2PavilionState(
        buildPavilionConfig(
          { shiftIndex: clamped, stepIndex: curStep },
          clamped === 4 ? "displaySweep" : "default"
        )
      );
    },
    [buildPavilionConfig, sceneRef, syncTabBarTarget]
  );

  const selectStep = useCallback(
    (stepIdx: number) => {
      const sh = stateRef.current.shift;
      const clampedStep = clamp(stepIdx, 0, 2);
      const nextSteps = [...stateRef.current.steps];
      nextSteps[sh] = clampedStep;
      stateRef.current.steps = nextSteps;
      setSteps(nextSteps);

      pillSpringRef.current.target = clampedStep;
      mergeSpringsRef.current[sh].target = clampedStep >= 1 ? 1.0 : 0.0;
      onStageChangeRef.current?.(sh, clampedStep);

      // Shift 02 staggered Pin Modifier pip bloom
      if (sh === 1) {
        timersRef.current.pipTimers.forEach((id) => clearTimeout(id));
        timersRef.current.pipTimers = [];
        const wantPip = clampedStep >= 1 ? 1.0 : 0.0;
        pipSpringsRef.current.forEach((sp, i) => {
          const id = window.setTimeout(
            () => {
              sp.target = wantPip;
            },
            wantPip > 0 ? i * 45 : 0
          );
          timersRef.current.pipTimers.push(id);
        });
        if (clampedStep !== 2) {
          setS2Ghost(false);
        }
      }

      sceneRef.current?.applyAct2PavilionState(
        buildPavilionConfig(
          { shiftIndex: sh, stepIndex: clampedStep },
          sh === 4 ? "displaySweep" : "default"
        )
      );
    },
    [buildPavilionConfig, sceneRef]
  );

  // Sync PavilionScene whenever interactive node controls change
  useEffect(() => {
    sceneRef.current?.applyAct2PavilionState(
      buildPavilionConfig(undefined, shift === 4 ? "displaySweep" : "default")
    );
  }, [
    buildPavilionConfig,
    clampTorsion,
    displayRule,
    fieldWave,
    lockBasePortals,
    ribCount,
    s1BakeOn,
    s1Culled,
    s2Mods,
    sceneRef,
    shift,
    twistAngle,
  ]);

  // Initial mount camera, tab underline & cleanup
  useEffect(() => {
    const timers = timersRef.current;
    const scene = sceneRef.current;
    const initialDef = SHIFTS_DATA[startShift] ?? SHIFTS_DATA[0];
    scene?.setAct2Camera(initialDef.camera, 0);
    scene?.applyAct2PavilionState(
      buildPavilionConfig(
        { shiftIndex: startShift, stepIndex: startStep },
        startShift === 4 ? "displaySweep" : "default"
      )
    );
    const raf = requestAnimationFrame(() => syncTabBarTarget(startShift));

    return () => {
      cancelAnimationFrame(raf);
      if (timers.loop !== null) clearInterval(timers.loop);
      if (timers.async !== null) clearInterval(timers.async);
      if (timers.gh1 !== null) clearTimeout(timers.gh1);
      timers.pipTimers.forEach((id) => clearTimeout(id));
      scene?.setOrbitEnabled(false);
    };
  }, [buildPavilionConfig, sceneRef, startShift, startStep, syncTabBarTarget]);

  // Re-sync tab underline on mobileSim, shell transition, or viewport resize
  useEffect(() => {
    const shellEl = shellRef.current;
    const trackEl = trackViewportRef.current;
    const onResize = () => syncTabBarTarget(stateRef.current.shift);
    const onTransitionEnd = (e: TransitionEvent) => {
      if (e.propertyName === "width" || e.propertyName === "height") {
        onResize();
      }
    };
    const ro = trackEl ? new ResizeObserver(onResize) : null;
    if (trackEl && ro) ro.observe(trackEl);
    shellEl?.addEventListener("transitionend", onTransitionEnd);
    const id = window.setTimeout(onResize, 440);
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(id);
      ro?.disconnect();
      shellEl?.removeEventListener("transitionend", onTransitionEnd);
      window.removeEventListener("resize", onResize);
    };
  }, [mobileSim, shellRef, syncTabBarTarget]);

  /* =========================================================================
     INTERACTIVE NODE HANDLERS (ALL STOP PROPAGATION)
     ========================================================================= */

  const handleNodeSheen = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${(e.clientX - r.left).toFixed(1)}px`);
    el.style.setProperty("--my", `${(e.clientY - r.top).toFixed(1)}px`);
  };

  const startNodeNudge = (
    nudgeId: string,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    e.stopPropagation();
    const sp = getNudge(nudgeId);
    const sx = e.clientX;
    const sy = e.clientY;
    const onMove = (me: PointerEvent) => {
      sp.x.target = clamp((me.clientX - sx) * 0.65, -48, 48);
      sp.y.target = clamp((me.clientY - sy) * 0.65, -36, 36);
    };
    const onUp = () => {
      sp.x.target = 0;
      sp.y.target = 0;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const toggleS2Mod = (key: S2ModKey, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setS2Mods((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (key === "simplify" || key === "graft") {
        sceneRef.current?.triggerDatumPulse();
      }
      return next;
    });
  };

  const highlightPip = (index: number, on: boolean) => {
    const el = document.querySelector(`[data-pip="${index}"]`);
    if (el) el.classList.toggle("pip-highlight", on);
  };

  const runNativeLoop = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (timersRef.current.loop !== null) {
      clearInterval(timersRef.current.loop);
    }
    let current = 20;
    setRibCount(current);
    timersRef.current.loop = window.setInterval(() => {
      if (current >= 52) {
        if (timersRef.current.loop !== null) {
          clearInterval(timersRef.current.loop);
          timersRef.current.loop = null;
        }
        return;
      }
      current += 2;
      setRibCount(current);
    }, 95);
  };

  const resetLoop36 = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (timersRef.current.loop !== null) {
      clearInterval(timersRef.current.loop);
      timersRef.current.loop = null;
    }
    setRibCount(36);
  };

  const simulateGH1Solve = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (s6Gh1Blocking) return;
    setS6Gh1Blocking(true);
    setS6Gh1Pct(0);
    const started = performance.now();
    const tickPct = () => {
      const elapsed = performance.now() - started;
      const pct = Math.min(100, (elapsed / 1200) * 100);
      setS6Gh1Pct(pct);
      if (pct < 100) {
        timersRef.current.gh1 = window.setTimeout(tickPct, 40);
      } else {
        timersRef.current.gh1 = window.setTimeout(() => {
          setS6Gh1Blocking(false);
          setS6Gh1Pct(0);
        }, 120);
      }
    };
    timersRef.current.gh1 = window.setTimeout(tickPct, 30);
  };

  const runAsyncSolve = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (timersRef.current.async !== null) {
      clearInterval(timersRef.current.async);
    }
    const vals = [6, 12, 2, 10, 14, 5, 4, 16];
    setS6Cores([...vals]);
    setS6Status("Solving 8 cores in parallel...");
    timersRef.current.async = window.setInterval(() => {
      let done = true;
      for (let i = 0; i < 8; i++) {
        if (vals[i] < 100) {
          vals[i] = Math.min(100, vals[i] + 10 + Math.random() * 14);
          done = false;
        }
      }
      setS6Cores([...vals]);
      if (done) {
        if (timersRef.current.async !== null) {
          clearInterval(timersRef.current.async);
          timersRef.current.async = null;
        }
        setS6Status("Solved · 1.1 ms");
      }
    }, 65);
  };

  const cancelAsyncSolve = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (timersRef.current.async !== null) {
      clearInterval(timersRef.current.async);
      timersRef.current.async = null;
    }
    setS6Status("Cancelled by user");
  };

  const handleSyncGhdata = (e: React.MouseEvent) => {
    e.stopPropagation();
    setS8SyncedCount((c) => c + 1);
    sceneRef.current?.triggerGhdataSyncWave();
  };

  const toggleOrbit = () => {
    setOrbitMode((prev) => {
      const next = !prev;
      sceneRef.current?.setOrbitEnabled(next);
      return next;
    });
  };

  /* =========================================================================
     1:1 SCRUB, RUBBER-BAND, FLICK, TRACKPAD WHEEL, KEYBOARD & RAYCAST INPUTS
     ========================================================================= */
  useEffect(() => {
    const dragLayer = dragLayerRef.current;
    if (!dragLayer) return;

    let dragging = false;
    let dragStartX = 0;
    let dragStartPan = 0;
    let lastDragX = 0;
    let lastDragT = 0;
    let dragVel = 0;

    let orbitDragging = false;
    let oLastX = 0;
    let oLastY = 0;

    let wheelAccum = 0;
    let lastShiftWheelAt = 0;
    let lastWheelAt = 0;
    let lastWheelAbs = 0;
    let lastWheelDir = 0;

    const onLayerPointerDown = (e: PointerEvent) => {
      if (stateRef.current.specSheetOpen) return;
      if (stateRef.current.orbitMode) {
        orbitDragging = true;
        oLastX = e.clientX;
        oLastY = e.clientY;
        dragLayer.setPointerCapture(e.pointerId);
        return;
      }
      dragging = true;
      dragStartX = e.clientX;
      lastDragX = e.clientX;
      lastDragT = performance.now();
      dragStartPan = panSpringRef.current.pos;
      dragVel = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      const shell = shellRef.current;
      if (!shell) return;
      const rect = shell.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      scopeXSpringRef.current.target = clamp(
        e.clientX - rect.left + 16,
        12,
        Math.max(16, rect.width - 280)
      );
      scopeYSpringRef.current.target = clamp(
        e.clientY - rect.top - 28,
        96,
        Math.max(100, rect.height - 64)
      );

      if (orbitDragging) {
        sceneRef.current?.addOrbitDelta(
          -(e.clientX - oLastX) * 0.007,
          -(e.clientY - oLastY) * 0.005
        );
        oLastX = e.clientX;
        oLastY = e.clientY;
        return;
      }

      if (dragging) {
        const now = performance.now();
        const dtMs = Math.max(8, now - lastDragT);
        const dx = e.clientX - dragStartX;
        let raw = dragStartPan - dx / Math.max(220, rect.width * 0.72);
        // Rubber-band overscroll resistance past 0 and 7
        if (raw < 0) raw = raw * 0.28;
        if (raw > 7) raw = 7 + (raw - 7) * 0.28;
        panSpringRef.current.target = raw;
        dragVel = -(e.clientX - lastDragX) / dtMs;
        lastDragX = e.clientX;
        lastDragT = now;
        return;
      }

      // Live Pear Scope Raycast on Shift 06 Step 3 (and disabled when Spec Sheet open)
      const scopeEl = pearScopeRef.current;
      const s = stateRef.current;
      if (
        !s.specSheetOpen &&
        s.shift === 5 &&
        s.steps[5] === 2 &&
        scopeEl &&
        sceneRef.current
      ) {
        const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        const hit = sceneRef.current.raycastRib(ndcX, ndcY);
        const newIdx = hit ? hit.ribIdx : -1;
        if (newIdx !== s.hoveredRibIdx) {
          s.hoveredRibIdx = newIdx;
          sceneRef.current.applyAct2PavilionState(
            buildPavilionConfig({ hoveredRibIdx: newIdx }, "instantHover")
          );
          if (hit) {
            scopeEl.textContent = `SITE ${hit.site} · ZONE: ${hit.zone} · TORSION#: ${hit.torsionDeg}° · MAT: ${hit.material}`;
          }
        }
        scopeEl.style.opacity = hit ? "1" : "0";
      } else if (scopeEl) {
        if (s.hoveredRibIdx !== -1) {
          s.hoveredRibIdx = -1;
          sceneRef.current?.applyAct2PavilionState(
            buildPavilionConfig({ hoveredRibIdx: -1 }, "instantHover")
          );
        }
        scopeEl.style.opacity = "0";
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (orbitDragging) {
        orbitDragging = false;
        if (dragLayer.hasPointerCapture?.(e.pointerId)) {
          try {
            dragLayer.releasePointerCapture(e.pointerId);
          } catch {
            // Ignore already released capture
          }
        }
      }
      if (dragging) {
        dragging = false;
        let nextShift = Math.round(panSpringRef.current.target);
        if (dragVel > 0.35) nextShift = Math.min(7, stateRef.current.shift + 1);
        else if (dragVel < -0.35)
          nextShift = Math.max(0, stateRef.current.shift - 1);
        selectShift(nextShift);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (stateRef.current.specSheetOpen) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("nav, .v2-spec-sheet, input, textarea")) return;
      const dx =
        Math.abs(e.deltaX) > Math.abs(e.deltaY)
          ? e.deltaX
          : e.shiftKey
            ? e.deltaY
            : 0;
      if (Math.abs(dx) < 2) return;

      const now = performance.now();
      const absDx = Math.abs(dx);
      const dir = Math.sign(dx);
      const gap = now - lastWheelAt;
      const sameGestureTail =
        gap < 160 && dir === lastWheelDir && absDx <= lastWheelAbs * 1.35;

      lastWheelAt = now;
      lastWheelAbs = absDx;
      lastWheelDir = dir;

      if (now - lastShiftWheelAt < 460) {
        return;
      }
      if (now - lastShiftWheelAt < 900 && sameGestureTail) {
        return;
      }

      wheelAccum += dx;
      if (Math.abs(wheelAccum) > 65) {
        selectShift(stateRef.current.shift + (wheelAccum > 0 ? 1 : -1));
        wheelAccum = 0;
        lastShiftWheelAt = now;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (stateRef.current.specSheetOpen) return;
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        selectShift(stateRef.current.shift + 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        selectShift(stateRef.current.shift - 1);
      } else if (e.key === "1") {
        selectStep(0);
      } else if (e.key === "2") {
        selectStep(1);
      } else if (e.key === "3") {
        selectStep(2);
      } else if (e.code === "Space") {
        e.preventDefault();
        selectStep((stateRef.current.steps[stateRef.current.shift] + 1) % 3);
      }
    };

    dragLayer.addEventListener("pointerdown", onLayerPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKeyDown);

    return () => {
      dragLayer.removeEventListener("pointerdown", onLayerPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [buildPavilionConfig, sceneRef, selectShift, selectStep, shellRef]);

  /* =========================================================================
     60/120HZ SPRING PHYSICS, NODE LAYOUT, ELASTIC WIRES & 3D DRAFTING LEADERS
     ========================================================================= */
  useEffect(() => {
    let rafId = 0;
    let lastNow = 0;
    let beadPhase = 0;
    const onVisibilityChange = () => {
      lastNow = 0;
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    const placeNode = (
      id: string,
      x: number,
      y: number,
      sc: number,
      op: number | null,
      panVel: number,
      depth = 1.0
    ) => {
      const el = document.getElementById(id);
      if (!el) return;
      const nudgeId = el.dataset.nudge;
      const nudge = nudgeId ? nudgeSpringsRef.current.get(nudgeId) : undefined;
      const nx = nudge ? nudge.x.pos : 0;
      const ny = nudge ? nudge.y.pos : 0;

      const lagX = clamp(-panVel * 22 * depth, -42, 42);
      const tilt = clamp(-panVel * 0.65 * depth, -1.8, 1.8);

      el.style.left = `${(x + nx + lagX).toFixed(1)}px`;
      el.style.top = `${(y + ny).toFixed(1)}px`;
      el.style.transform = `scale(${sc.toFixed(3)}) rotateZ(${tilt.toFixed(2)}deg)`;
      if (op !== null) {
        el.style.opacity = op.toFixed(3);
        el.style.pointerEvents = op > 0.25 ? "auto" : "none";
      }
    };

    const layoutVisiblePanes = (panPos: number, panVel: number) => {
      const vp = trackViewportRef.current;
      if (!vp) return;
      const W = vp.clientWidth;
      const H = vp.clientHeight;
      if (W === 0 || H === 0) return;

      const compact = W < 560;
      const sc = compact
        ? clamp(Math.min(W / 650, H / 380), 0.46, 0.6)
        : Math.min(1, W / 1040, H / 440);
      const gW = compact ? W - 24 : Math.min(840, W - 160);
      const lx = (W - gW) * 0.5;
      const rx = lx + gW;
      const ty = H * (compact ? 0.08 : H < 460 ? 0.08 : 0.14);

      const ms = mergeSpringsRef.current;
      const s = stateRef.current;

      // --- PANE 0: SHIFT 01 (PEARS) ---
      if (Math.abs(0 - panPos) < 1.35) {
        const p0 = document.getElementById("pane-0");
        const w0 = document.getElementById("wire-0") as SVGSVGElement | null;
        if (p0 && w0) {
          const p0R = p0.getBoundingClientRect();
          const m = clamp(ms[0].pos, 0, 1);
          placeNode("s1-ribs", lerp(lx, lx + 28 * sc, m), lerp(ty, ty + 52 * sc, m), sc, Math.max(0, 1 - m * 1.4), panVel, 1.0);
          placeNode("s1-mats", lerp(lx, lx + 28 * sc, m), lerp(ty + 84 * sc, ty + 52 * sc, m), sc, Math.max(0, 1 - m * 1.4), panVel, 1.15);
          placeNode("s1-torsion", lerp(lx, lx + 28 * sc, m), lerp(ty + 168 * sc, ty + 52 * sc, m), sc, Math.max(0, 1 - m * 1.4), panVel, 0.9);
          placeNode("s1-pear", lx + 20 * sc, ty + 52 * sc, sc * lerp(0.84, 1.0, m), clamp((m - 0.15) / 0.85, 0, 1), panVel, 1.05);
          placeNode("s1-target", rx - 196 * sc, ty + 50 * sc, sc, 1, panVel, 0.95);

          setAttr(w0, "viewBox", `0 0 ${W} ${H}`);
          const slots = getSvgSlots(w0);
          const showGh1 = m < 0.65;
          setSvgVisible(slots["gh1-0"], showGh1);
          setSvgVisible(slots["gh1-1"], showGh1);
          setSvgVisible(slots["gh1-2"], showGh1);
          setSvgVisible(slots["gh1-bead"], showGh1);
          setSvgVisible(slots["gh2-glow"], !showGh1);
          setSvgVisible(slots["gh2-wire"], !showGh1);
          setSvgVisible(slots["gh2-bead"], !showGh1);

          if (showGh1) {
            const aR = getPortInPane("p-s1-r", p0R), bR = getPortInPane("p-s1-tr", p0R);
            const aM = getPortInPane("p-s1-m", p0R), bM = getPortInPane("p-s1-tm", p0R);
            const aT = getPortInPane("p-s1-t", p0R), bT = getPortInPane("p-s1-tt", p0R);
            const colM = s.s1Culled ? "#EF4444" : "#F59E0B";
            const op = Math.max(0, 1 - m * 1.5).toFixed(2);
            const pb = sampleCubic(aR, bR, beadPhase, panVel);
            setAttr(slots["gh1-0"], "d", elasticBezier(aR, bR, panVel));
            setAttr(slots["gh1-0"], "stroke-opacity", op);
            setAttr(slots["gh1-1"], "d", elasticBezier(aM, bM, panVel));
            setAttr(slots["gh1-1"], "stroke", colM);
            setAttr(slots["gh1-1"], "stroke-opacity", op);
            setAttr(slots["gh1-2"], "d", elasticBezier(aT, bT, panVel));
            setAttr(slots["gh1-2"], "stroke-opacity", op);
            setAttr(slots["gh1-bead"], "cx", pb.x.toFixed(1));
            setAttr(slots["gh1-bead"], "cy", pb.y.toFixed(1));
            setAttr(slots["gh1-bead"], "opacity", op);
          } else {
            const a = getPortInPane("p-s1-po", p0R), b = getPortInPane("p-s1-tr", p0R);
            const d = elasticBezier(a, b, panVel);
            const pb = sampleCubic(a, b, beadPhase, panVel);
            setAttr(slots["gh2-glow"], "d", d);
            setAttr(slots["gh2-wire"], "d", d);
            setAttr(slots["gh2-bead"], "cx", pb.x.toFixed(1));
            setAttr(slots["gh2-bead"], "cy", pb.y.toFixed(1));
          }
        }
      }

      // --- PANE 1: SHIFT 02 (PINS + DRAFTING BRACKET & FIXED ORDER STRIP) ---
      if (Math.abs(1 - panPos) < 1.35) {
        const p1 = document.getElementById("pane-1");
        const w1 = document.getElementById("wire-1") as SVGSVGElement | null;
        const d1 = document.getElementById("draft-1") as SVGSVGElement | null;
        if (p1 && w1 && d1) {
          const p1R = p1.getBoundingClientRect();
          const m = clamp(ms[1].pos, 0, 1);
          const tX = rx - 208 * sc;
          const ribsY = compact ? ty + 14 : ty + 28 * sc;
          const targetY = compact ? ty + 14 : ty + 34 * sc;
          placeNode("s2-ribs", lx, ribsY, sc, 1, panVel, 1.0);
          placeNode("s2-target", tX, targetY, sc, 1, panVel, 0.96);

          const uSc = compact ? sc * 0.9 : sc * 0.92;
          const midStart = lx + 140 * sc;
          const midEnd = tX - 108 * sc;
          let uMinX = Infinity;
          let uMaxX = -Infinity;
          let uMaxY = -Infinity;

          for (let i = 0; i < 5; i++) {
            const bx = compact
              ? lerp(lx + 4, rx - 100 * uSc - 4, i / 4)
              : lerp(midStart, midEnd, i / 4);
            const by = compact
              ? ty + (i % 2 === 0 ? 114 : 158) * (sc / 0.6)
              : ty + (i % 2 === 0 ? 4 : 74) * sc;

            // Ghost outline aligns directly behind utility capsule (same coords, scale & depth)
            placeNode(`g2-u${i}`, bx, by, uSc, null, panVel, 1.0);
            uMinX = Math.min(uMinX, bx);
            uMaxX = Math.max(uMaxX, bx + 100 * uSc);
            uMaxY = Math.max(uMaxY, by + 53 * uSc);

            const lm = clamp((m - i * 0.04) / 0.78, 0, 1);
            const cx = lerp(bx, tX - 12 * sc, lm);
            const cy =
              lerp(by, targetY + 36 * sc, lm) -
              Math.sin(lm * Math.PI) * 28 * sc;
            placeNode(
              `s2-u${i}`,
              cx,
              cy,
              lerp(uSc, 0.14, lm),
              Math.max(0, 1 - lm * 1.25),
              panVel,
              1.0
            );
          }

          const collar = document.getElementById("s2-pip-collar");
          if (collar) {
            collar.style.opacity = clamp((m - 0.32) / 0.68, 0, 1).toFixed(3);
            collar.style.pointerEvents = m > 0.55 ? "auto" : "none";
          }
          pipSpringsRef.current.forEach((sp, i) => {
            const el = document.querySelector<HTMLElement>(`[data-pip="${i}"]`);
            if (el) el.style.transform = `scale(${Math.max(0.01, sp.pos).toFixed(3)})`;
          });

          setAttr(w1, "viewBox", `0 0 ${W} ${H}`);
          setAttr(d1, "viewBox", `0 0 ${W} ${H}`);
          const w1Slots = getSvgSlots(w1);
          const d1Slots = getSvgSlots(d1);

          const gh1A = Math.max(0, 1 - m * 1.2);
          const gh2A = clamp((m - 0.12) / 0.88, 0, 1);
          const pRO = getPortInPane("p-s2-ro", p1R);
          const pTI = getPortInPane("p-s2-ti", p1R);

          const showW1Gh1 = gh1A > 0.02;
          const gh1Pairs: Array<[Point2D | null, Point2D | null]> = [
            [pRO, getPortInPane("p-s2-ui0", p1R)],
            [getPortInPane("p-s2-uo0", p1R), getPortInPane("p-s2-ui1", p1R)],
            [getPortInPane("p-s2-uo1", p1R), getPortInPane("p-s2-ui2", p1R)],
            [getPortInPane("p-s2-uo2", p1R), getPortInPane("p-s2-ui3", p1R)],
            [getPortInPane("p-s2-uo3", p1R), getPortInPane("p-s2-ui4", p1R)],
            [getPortInPane("p-s2-uo4", p1R), pTI],
          ];
          const gh1OpStr = (gh1A * 0.82).toFixed(3);
          for (let i = 0; i < 6; i++) {
            const slot = w1Slots[`gh1-${i}`];
            setSvgVisible(slot, showW1Gh1);
            if (showW1Gh1) {
              setAttr(slot, "d", elasticBezier(gh1Pairs[i][0], gh1Pairs[i][1], panVel));
              setAttr(slot, "stroke-opacity", gh1OpStr);
            }
          }

          const showW1Gh2 = gh2A > 0.02;
          setSvgVisible(w1Slots["gh2-glow"], showW1Gh2);
          setSvgVisible(w1Slots["gh2-wire"], showW1Gh2);
          setSvgVisible(w1Slots["gh2-bead"], showW1Gh2);
          if (showW1Gh2) {
            const d = elasticBezier(pRO, pTI, panVel);
            const pb = sampleCubic(pRO, pTI, beadPhase, panVel);
            setAttr(w1Slots["gh2-glow"], "d", d);
            setAttr(w1Slots["gh2-glow"], "stroke-opacity", (gh2A * 0.16).toFixed(3));
            setAttr(w1Slots["gh2-wire"], "d", d);
            setAttr(w1Slots["gh2-wire"], "stroke-opacity", gh2A.toFixed(3));
            setAttr(w1Slots["gh2-bead"], "cx", pb.x.toFixed(1));
            setAttr(w1Slots["gh2-bead"], "cy", pb.y.toFixed(1));
            setAttr(w1Slots["gh2-bead"], "opacity", gh2A.toFixed(2));
          }

          // Architectural 1px Drafting Brackets & Unboxed Inline Fixed-Order Strip
          const seqStrip = fixedOrderRef.current;
          const showBracket =
            s.steps[1] === 0 && gh1A > 0.45 && Number.isFinite(uMinX);
          const showLeader = s.steps[1] === 1 && gh2A > 0.5 && Boolean(pTI);

          setSvgVisible(d1Slots["bracket-path"], showBracket);
          setSvgVisible(d1Slots["bracket-text"], showBracket);
          setSvgVisible(d1Slots["leader-line"], showLeader);
          setSvgVisible(d1Slots["leader-dot"], showLeader);

          if (showBracket) {
            const yBr = Math.min(H - 22, uMaxY + 12);
            const midX = (uMinX + uMaxX) * 0.5;
            setAttr(
              d1Slots["bracket-path"],
              "d",
              `M ${uMinX.toFixed(1)} ${(yBr - 6).toFixed(1)} L ${uMinX.toFixed(1)} ${yBr.toFixed(1)} L ${uMaxX.toFixed(1)} ${yBr.toFixed(1)} L ${uMaxX.toFixed(1)} ${(yBr - 6).toFixed(1)}`
            );
            setAttr(d1Slots["bracket-text"], "x", midX.toFixed(1));
            setAttr(d1Slots["bracket-text"], "y", (yBr + 13).toFixed(1));
            if (seqStrip) {
              seqStrip.style.opacity = "0";
              seqStrip.style.pointerEvents = "none";
            }
          } else if (showLeader && pTI) {
            const lx1 = pTI.x;
            const ly1 = pTI.y - 10;
            const lx2 = lx1 - (compact ? 12 : 20);
            const ly2 = Math.max(14, ly1 - (compact ? 22 : 36));
            setAttr(
              d1Slots["leader-line"],
              "points",
              `${lx1.toFixed(1)},${ly1.toFixed(1)} ${lx2.toFixed(1)},${ly2.toFixed(1)} ${(lx2 - (compact ? 8 : 14)).toFixed(1)},${ly2.toFixed(1)}`
            );
            setAttr(d1Slots["leader-dot"], "cx", lx1.toFixed(1));
            setAttr(d1Slots["leader-dot"], "cy", ly1.toFixed(1));
            if (seqStrip) {
              seqStrip.style.fontSize = compact ? "8px" : "9.5px";
              const stripW = seqStrip.offsetWidth || (compact ? 186 : 240);
              const stripLeft = clamp(
                compact ? lx : lx2 - stripW - 22,
                12,
                Math.max(12, W - stripW - 12)
              );
              const stripTop = compact
                ? 8
                : Math.max(6, ly2 - 7);
              seqStrip.style.left = `${stripLeft.toFixed(1)}px`;
              seqStrip.style.top = `${stripTop.toFixed(1)}px`;
              seqStrip.style.opacity = "1";
              seqStrip.style.pointerEvents = "auto";
            }
          } else if (seqStrip) {
            seqStrip.style.opacity = "0";
            seqStrip.style.pointerEvents = "none";
          }
        }
      }

      // --- PANE 2: SHIFT 03 (TYPES & MATH) ---
      if (Math.abs(2 - panPos) < 1.35) {
        const p2 = document.getElementById("pane-2");
        const w2 = document.getElementById("wire-2") as SVGSVGElement | null;
        if (p2 && w2) {
          const p2R = p2.getBoundingClientRect();
          const m = clamp(ms[2].pos, 0, 1);
          const tX = rx - 202 * sc;
          placeNode("s3-twist", lx, ty + 20 * sc, sc, 1, panVel, 1.0);
          placeNode("s3-rad", lerp(lx + gW * 0.34, tX - 10 * sc, m), lerp(ty + 14 * sc, ty + 52 * sc, m), lerp(sc, 0.16, m), Math.max(0, 1 - m * 1.3), panVel, 1.12);
          placeNode("s3-expr", lerp(lx + gW * 0.34, lx + 20 * sc, m), lerp(ty + 114 * sc, ty + 122 * sc, m), lerp(sc, 0.18, m), Math.max(0, 1 - m * 1.3), panVel, 0.94);
          placeNode("s3-field", lx, ty + 124 * sc, sc * lerp(0.84, 1.0, m), clamp((m - 0.14) / 0.86, 0, 1), panVel, 1.08);
          placeNode("s3-target", tX, ty + 48 * sc, sc, 1, panVel, 0.95);

          setAttr(w2, "viewBox", `0 0 ${W} ${H}`);
          const slots = getSvgSlots(w2);
          const pTO = getPortInPane("p-s3-to", p2R), pTI = getPortInPane("p-s3-ti", p2R);
          const pFI = getPortInPane("p-s3-fi", p2R);
          const showGh1 = m < 0.55;
          setSvgVisible(slots["gh1-0"], showGh1);
          setSvgVisible(slots["gh1-1"], showGh1);
          setSvgVisible(slots["gh1-2"], showGh1);
          setSvgVisible(slots["gh2-glow"], !showGh1);
          setSvgVisible(slots["gh2-0"], !showGh1);
          setSvgVisible(slots["gh2-1"], !showGh1);
          setSvgVisible(slots["gh2-b0"], !showGh1);
          setSvgVisible(slots["gh2-b1"], !showGh1);

          if (showGh1) {
            const op = Math.max(0, 1 - m * 1.5).toFixed(2);
            setAttr(slots["gh1-0"], "d", elasticBezier(pTO, getPortInPane("p-s3-ri", p2R), panVel));
            setAttr(slots["gh1-0"], "stroke-opacity", op);
            setAttr(slots["gh1-1"], "d", elasticBezier(getPortInPane("p-s3-ro", p2R), pTI, panVel));
            setAttr(slots["gh1-1"], "stroke-opacity", op);
            setAttr(slots["gh1-2"], "d", elasticBezier(getPortInPane("p-s3-eo", p2R), pFI, panVel));
            setAttr(slots["gh1-2"], "stroke-opacity", op);
          } else {
            const pFO = getPortInPane("p-s3-fo", p2R);
            const dTop = elasticBezier(pTO, pTI, panVel);
            const dBot = elasticBezier(pFO, pFI, panVel);
            const pb1 = sampleCubic(pTO, pTI, beadPhase, panVel);
            const pb2 = sampleCubic(pFO, pFI, (beadPhase + 0.45) % 1, panVel);
            setAttr(slots["gh2-glow"], "d", dTop);
            setAttr(slots["gh2-0"], "d", dTop);
            setAttr(slots["gh2-1"], "d", dBot);
            setAttr(slots["gh2-b0"], "cx", pb1.x.toFixed(1));
            setAttr(slots["gh2-b0"], "cy", pb1.y.toFixed(1));
            setAttr(slots["gh2-b1"], "cx", pb2.x.toFixed(1));
            setAttr(slots["gh2-b1"], "cy", pb2.y.toFixed(1));
          }
        }
      }

      // --- PANE 3: SHIFT 04 (GLOBALS & LOOPS) ---
      if (Math.abs(3 - panPos) < 1.35) {
        const p3 = document.getElementById("pane-3");
        const w3 = document.getElementById("wire-3") as SVGSVGElement | null;
        if (p3 && w3) {
          const p3R = p3.getBoundingClientRect();
          const m = clamp(ms[3].pos, 0, 1);
          placeNode("s4-gh1-src", lx, ty + 24 * sc, sc, Math.max(0, 1 - m * 1.4), panVel, 1.0);
          placeNode("s4-anem", rx - 180 * sc, ty + 24 * sc, sc, Math.max(0, 1 - m * 1.4), panVel, 1.12);
          placeNode("s4-shout", lx, compact ? ty + 14 : ty + 48 * sc, sc, clamp((m - 0.1) / 0.9, 0, 1), panVel, 0.98);
          placeNode(
            "s4-listen",
            compact ? (W - 176 * sc) * 0.5 : lx + gW * 0.34,
            compact ? ty + 104 * (sc / 0.6) : ty + 48 * sc,
            sc,
            clamp((m - 0.1) / 0.9, 0, 1),
            panVel,
            1.08
          );
          placeNode("s4-cluster", rx - 206 * sc, compact ? ty + 14 : ty + 32 * sc, sc, clamp((m - 0.1) / 0.9, 0, 1), panVel, 0.95);

          setAttr(w3, "viewBox", `0 0 ${W} ${H}`);
          const slots = getSvgSlots(w3);
          const showGh1 = m < 0.5;
          setSvgVisible(slots["gh1-main"], showGh1);
          setSvgVisible(slots["gh2-wire"], !showGh1);
          setSvgVisible(slots["gh2-bead"], !showGh1);

          if (showGh1) {
            setSvgVisible(slots["gh2-arc"], false);
            const a = getPortInPane("p-s4-ao", p3R), sI = getPortInPane("p-s4-si", p3R), sO = getPortInPane("p-s4-so", p3R);
            const col = s.s4PullWires ? "#EF4444" : "#F59E0B";
            const tangle = s.s4PullWires ? 38 : 0;
            setAttr(slots["gh1-main"], "d", elasticBezier(a, sI, panVel + tangle * 0.12));
            setAttr(slots["gh1-main"], "stroke", col);
            setAttr(slots["gh1-main"], "stroke-width", s.s4PullWires ? "2.4" : "1.6");

            const showBack = Boolean(sO && sI);
            setSvgVisible(slots["gh1-back"], showBack);
            if (sO && sI) {
              setAttr(
                slots["gh1-back"],
                "d",
                `M ${sO.x.toFixed(1)} ${sO.y.toFixed(1)} C ${(sO.x + 55).toFixed(1)} ${(sO.y + 88).toFixed(1)}, ${(sI.x - 55).toFixed(1)} ${(sI.y + 88).toFixed(1)}, ${sI.x.toFixed(1)} ${sI.y.toFixed(1)}`
              );
              setAttr(slots["gh1-back"], "stroke", col);
            }
          } else {
            setSvgVisible(slots["gh1-back"], false);
            const shO = getPortInPane("p-s4-sho", p3R), lsI = getPortInPane("p-s4-lsi", p3R);
            const lsO = getPortInPane("p-s4-lso", p3R), clI = getPortInPane("p-s4-cli", p3R);
            const showArc = Boolean(shO && lsI);
            setSvgVisible(slots["gh2-arc"], showArc);
            if (shO && lsI) {
              setAttr(
                slots["gh2-arc"],
                "d",
                `M ${shO.x.toFixed(1)} ${shO.y.toFixed(1)} Q ${((shO.x + lsI.x) / 2).toFixed(1)} ${(Math.min(shO.y, lsI.y) - 36).toFixed(1)} ${lsI.x.toFixed(1)} ${lsI.y.toFixed(1)}`
              );
            }
            const pb = sampleCubic(lsO, clI, beadPhase, panVel);
            setAttr(slots["gh2-wire"], "d", elasticBezier(lsO, clI, panVel));
            setAttr(slots["gh2-bead"], "cx", pb.x.toFixed(1));
            setAttr(slots["gh2-bead"], "cy", pb.y.toFixed(1));
          }
        }
      }

      // --- PANE 4: SHIFT 05 (DISPLAY RULES) ---
      if (Math.abs(4 - panPos) < 1.35) {
        const p4 = document.getElementById("pane-4");
        const w4 = document.getElementById("wire-4") as SVGSVGElement | null;
        if (p4 && w4) {
          const p4R = p4.getBoundingClientRect();
          const m = clamp(ms[4].pos, 0, 1);
          placeNode("s5-swatch", lx + (compact ? 4 : 34 * sc), ty + 48 * sc, sc, Math.max(0, 1 - m * 1.4), panVel, 1.05);
          placeNode("s5-prev", rx - 216 * sc, ty + 40 * sc, sc, Math.max(0, 1 - m * 1.4), panVel, 0.96);
          placeNode("s5-rule", (W - 274 * sc) * 0.5, ty + 28 * sc, sc * lerp(0.86, 1.0, m), clamp((m - 0.12) / 0.88, 0, 1), panVel, 1.0);

          setAttr(w4, "viewBox", `0 0 ${W} ${H}`);
          const slots = getSvgSlots(w4);
          const showGh1 = m < 0.5;
          setSvgVisible(slots["gh1-0"], showGh1);
          if (showGh1) {
            const a = getPortInPane("p-s5-so", p4R), b = getPortInPane("p-s5-pi", p4R);
            setAttr(slots["gh1-0"], "d", elasticBezier(a, b, panVel));
          }
        }
      }

      // --- PANE 5: SHIFT 06 (ASYNC SOLVE & PEAR SCOPE) ---
      if (Math.abs(5 - panPos) < 1.35) {
        const m = clamp(ms[5].pos, 0, 1);
        placeNode("s6-gh1", (W - 236 * sc) * 0.5, ty + 38 * sc, sc, Math.max(0, 1 - m * 1.4), panVel, 1.02);
        placeNode("s6-async", (W - 272 * sc) * 0.5, ty + 24 * sc, sc * lerp(0.86, 1.0, m), clamp((m - 0.12) / 0.88, 0, 1), panVel, 0.98);
      }

      // --- PANE 6: SHIFT 07 (CONSTRAINTS) ---
      if (Math.abs(6 - panPos) < 1.35) {
        const p6 = document.getElementById("pane-6");
        const w6 = document.getElementById("wire-6") as SVGSVGElement | null;
        if (p6 && w6) {
          const p6R = p6.getBoundingClientRect();
          const m = clamp(ms[6].pos, 0, 1);
          placeNode("s7-slider", lx + (compact ? 4 : 24 * sc), ty + 44 * sc, sc, Math.max(0, 1 - m * 1.4), panVel, 1.04);
          placeNode("s7-retrim", rx - 216 * sc, ty + 40 * sc, sc, Math.max(0, 1 - m * 1.4), panVel, 0.96);
          placeNode("s7-solver", (W - 274 * sc) * 0.5, ty + 26 * sc, sc * lerp(0.86, 1.0, m), clamp((m - 0.12) / 0.88, 0, 1), panVel, 1.0);

          setAttr(w6, "viewBox", `0 0 ${W} ${H}`);
          const slots = getSvgSlots(w6);
          const showGh1 = m < 0.5;
          setSvgVisible(slots["gh1-0"], showGh1);
          if (showGh1) {
            const a = getPortInPane("p-s7-so", p6R), b = getPortInPane("p-s7-ri", p6R);
            setAttr(slots["gh1-0"], "d", elasticBezier(a, b, panVel));
          }
        }
      }

      // --- PANE 7: SHIFT 08 (.GHDATA INTEROP & ZOOMABLE UI) ---
      if (Math.abs(7 - panPos) < 1.35) {
        const p7 = document.getElementById("pane-7");
        const w7 = document.getElementById("wire-7") as SVGSVGElement | null;
        if (p7 && w7) {
          const p7R = p7.getBoundingClientRect();
          const m = clamp(ms[7].pos, 0, 1);
          placeNode("s8-gh1", (W - 232 * sc) * 0.5, ty + 40 * sc, sc, Math.max(0, 1 - m * 1.4), panVel, 1.0);
          placeNode("s8-legacy", lx, compact ? ty + 14 : ty + 46 * sc, sc, clamp((m - 0.1) / 0.9, 0, 1), panVel, 0.96);
          placeNode(
            "s8-bridge",
            compact ? (W - 184 * sc) * 0.5 : lx + gW * 0.34,
            compact ? ty + 106 * (sc / 0.6) : ty + 34 * sc,
            sc,
            clamp((m - 0.1) / 0.9, 0, 1),
            panVel,
            1.06
          );
          placeNode("s8-native", rx - 210 * sc, compact ? ty + 14 : ty + 28 * sc, sc, clamp((m - 0.1) / 0.9, 0, 1), panVel, 0.98);

          setAttr(w7, "viewBox", `0 0 ${W} ${H}`);
          const slots = getSvgSlots(w7);
          const showGh2 = m >= 0.45;
          setSvgVisible(slots["gh2-wire"], showGh2);
          setSvgVisible(slots["gh2-bead"], showGh2);
          if (showGh2) {
            const a1 = getPortInPane("p-s8-lo", p7R), b1 = getPortInPane("p-s8-bi", p7R);
            const a2 = getPortInPane("p-s8-bo", p7R), b2 = getPortInPane("p-s8-ni", p7R);
            const showArc = Boolean(a1 && b1);
            setSvgVisible(slots["gh2-arc"], showArc);
            if (a1 && b1) {
              setAttr(
                slots["gh2-arc"],
                "d",
                `M ${a1.x.toFixed(1)} ${a1.y.toFixed(1)} Q ${((a1.x + b1.x) / 2).toFixed(1)} ${(Math.min(a1.y, b1.y) - 34).toFixed(1)} ${b1.x.toFixed(1)} ${b1.y.toFixed(1)}`
              );
            }
            const pb = sampleCubic(a2, b2, beadPhase, panVel);
            setAttr(slots["gh2-wire"], "d", elasticBezier(a2, b2, panVel));
            setAttr(slots["gh2-bead"], "cx", pb.x.toFixed(1));
            setAttr(slots["gh2-bead"], "cy", pb.y.toFixed(1));
          } else {
            setSvgVisible(slots["gh2-arc"], false);
          }
        }
      }
    };

    const update3DLeaders = () => {
      const svg = drafting3dRef.current;
      const shell = shellRef.current;
      const scene = sceneRef.current;
      if (!svg || !shell || !scene) return;
      const W = shell.clientWidth;
      const H = shell.clientHeight;
      if (W === 0 || H === 0) return;
      setAttr(svg, "viewBox", `0 0 ${W} ${H}`);

      const slots = getSvgSlots(svg);
      const s = stateRef.current;
      const sh = s.shift;
      const st = s.steps[sh];

      let targetCallout: {
        ribIdx: number;
        color: string;
        label: string;
        yOff: number;
        preferDown: boolean;
      } | null = null;

      if (sh === 0 && st === 0 && s.s1Culled) {
        targetCallout = {
          ribIdx: 9,
          color: "#EF4444",
          label: "RIB 09 · MATERIAL MISMATCH",
          yOff: 1.25,
          preferDown: false,
        };
      } else if (sh === 1 && !s.s2Mods.removeNulls) {
        targetCallout = {
          ribIdx: 11,
          color: "#EF4444",
          label: "RIB 11 · NULL BREAKS LOFT",
          yOff: 1.25,
          preferDown: false,
        };
      } else if (sh === 6 && st >= 1 && s.lockBasePortals) {
        targetCallout = {
          ribIdx: 1,
          color: "#10B981",
          label: "BASE PORTAL · DOF LOCKED",
          yOff: -0.6,
          preferDown: true,
        };
      } else if (
        sh === 6 &&
        (st === 0 || (!s.lockBasePortals && !s.clampTorsion))
      ) {
        targetCallout = {
          ribIdx: 18,
          color: "#EF4444",
          label: "CENTER SPAN · OVER-TWISTED",
          yOff: -0.8,
          preferDown: true,
        };
      }

      const pt = targetCallout
        ? scene.projectRibToScreen(targetCallout.ribIdx, targetCallout.yOff)
        : null;
      const show = Boolean(targetCallout && pt && pt.visible);

      setSvgVisible(slots["dot"], show);
      setSvgVisible(slots["line"], show);
      setSvgVisible(slots["label"], show);

      if (show && targetCallout && pt) {
        const labelW = targetCallout.label.length * 6.3 + 24;
        const dir = pt.x > W * 0.54 ? -1 : 1;
        const rawTx = pt.x + dir * 32;
        const tx =
          dir > 0
            ? clamp(rawTx, 20, Math.max(20, W - labelW - 18))
            : clamp(rawTx, labelW + 18, Math.max(labelW + 18, W - 20));
        const minTy = 102;
        const maxTy = Math.max(minTy + 20, H - (W <= 640 ? 276 : 216));
        const ty = targetCallout.preferDown
          ? clamp(pt.y + 40, Math.min(310, maxTy - 10), maxTy)
          : clamp(pt.y - 30, minTy, maxTy);
        const anchor = dir > 0 ? "start" : "end";

        setAttr(slots["dot"], "cx", pt.x.toFixed(1));
        setAttr(slots["dot"], "cy", pt.y.toFixed(1));
        setAttr(slots["dot"], "fill", targetCallout.color);
        setAttr(
          slots["line"],
          "points",
          `${pt.x.toFixed(1)},${pt.y.toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)} ${(tx + dir * 14).toFixed(1)},${ty.toFixed(1)}`
        );
        setAttr(slots["line"], "stroke", targetCallout.color);
        setAttr(slots["label"], "x", (tx + dir * 18).toFixed(1));
        setAttr(slots["label"], "y", (ty + 3).toFixed(1));
        setAttr(slots["label"], "text-anchor", anchor);
        setAttr(slots["label"], "fill", targetCallout.color);
        if (slots["label"] && slots["label"].textContent !== targetCallout.label) {
          slots["label"].textContent = targetCallout.label;
        }
      }
    };

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (!lastNow) lastNow = now;
      const dt = Math.min(0.033, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;
      beadPhase = isReducedMotion() ? 0.5 : (beadPhase + dt * 0.42) % 1;

      const panPos = panSpringRef.current.step(dt);
      const panVel = panSpringRef.current.vel;
      const pillPos = pillSpringRef.current.step(dt);
      const pillVel = pillSpringRef.current.vel;
      const tabX = tabBarXSpringRef.current.step(dt);
      const tabW = tabBarWSpringRef.current.step(dt);
      const scopeX = scopeXSpringRef.current.step(dt);
      const scopeY = scopeYSpringRef.current.step(dt);

      mergeSpringsRef.current.forEach((sp) => sp.step(dt));
      pipSpringsRef.current.forEach((sp) => sp.step(dt));
      nudgeSpringsRef.current.forEach((n) => {
        n.x.step(dt);
        n.y.step(dt);
      });

      // Continuous 800%-wide horizontal track pan + dynamic FOV pull
      if (graphTrackRef.current) {
        graphTrackRef.current.style.transform = `translate3d(${(-panPos * 12.5).toFixed(4)}%, 0, 0)`;
      }
      const curPreset = SHIFTS_DATA[stateRef.current.shift].camera;
      sceneRef.current?.setDynamicFovTarget(
        (curPreset.fov ?? 38) + Math.min(3.5, Math.abs(panVel) * 1.4)
      );

      // Velocity-stretching 3-Step Pill
      if (stepPillRef.current) {
        const stretch = 1 + Math.min(0.16, Math.abs(pillVel) * 0.032);
        stepPillRef.current.style.transform = `translate3d(${(pillPos * 100).toFixed(2)}%, 0, 0) scaleX(${stretch.toFixed(3)})`;
      }

      // Top 8-Shift Emerald Underline Spring
      if (tabBarRef.current) {
        tabBarRef.current.style.transform = `translate3d(${tabX.toFixed(1)}px, 0, 0)`;
        tabBarRef.current.style.width = `${Math.max(24, tabW).toFixed(1)}px`;
      }

      // Spring-Lagged Pear Scope Readout
      if (pearScopeRef.current) {
        pearScopeRef.current.style.transform = `translate3d(${scopeX.toFixed(1)}px, ${scopeY.toFixed(1)}px, 0)`;
      }

      layoutVisiblePanes(panPos, panVel);
      update3DLeaders();
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [sceneRef, shellRef]);

  /* =========================================================================
     DERIVED RENDER VALUES
     ========================================================================= */
  const activeShiftDef = SHIFTS_DATA[shift];
  const activeStep = steps[shift];
  const activeCopy = activeShiftDef.steps[activeStep];

  const s1GH2 = steps[0] >= 1;
  const s1Cnt = s1Culled ? "[24]" : "[36]";
  const s2GH2 = steps[1] >= 1;
  const s2ValidCnt = s2Mods.cullOdd ? 17 : s2Mods.removeNulls ? 33 : 36;
  const s2TreeStr = s2Mods.graft
    ? s2Mods.simplify
      ? "{0;i}[1]"
      : "{0;0;i}[1]"
    : s2Mods.simplify
      ? `{0}[${s2ValidCnt}]`
      : `{0;0}[${s2ValidCnt}]`;
  const s3GH2 = steps[2] >= 1;
  const twistRadStr = ((twistAngle * Math.PI) / 180).toFixed(2);
  const s7Solved = lockBasePortals && clampTorsion;
  const s7Dof = (lockBasePortals ? 0 : 2) + (clampTorsion ? 0 : 2);

  return (
    <>
      {/* Empty-Space Drag & Orbit Interaction Layer */}
      <div
        id="act2-drag-layer"
        ref={dragLayerRef}
        className={orbitMode ? "orbit-on" : undefined}
        aria-label="Drag to pan shifts or orbit 3D pavilion"
      />

      {/* Global 3D-Projected Architectural Drafting Leaders */}
      <svg id="drafting-3d-svg" ref={drafting3dRef}>
        <circle data-slot="dot" r="3.5" style={{ display: "none" }} />
        <polyline
          data-slot="line"
          fill="none"
          strokeWidth="1.2"
          style={{ display: "none" }}
        />
        <text
          data-slot="label"
          fontFamily="JetBrains Mono, monospace"
          fontSize="9.5"
          fontWeight="500"
          letterSpacing="0.8"
          style={{ display: "none" }}
        />
      </svg>

      {/* Spring-Lagged Pear Scope Readout (Shift 06 Step 3) */}
      <div id="pear-scope" ref={pearScopeRef}>
        SITE {"{0;0}[14]"} · ZONE: BRIDGE · TORSION#: 45° · MAT: TIMBER
      </div>

      {/* =================================================================
          QUIET 8-SHIFT SUB-BAR (DIRECTLY BELOW 52PX TOP HUD)
         ================================================================= */}
      <div className="absolute top-[52px] left-0 right-0 z-30 h-[40px] px-4 sm:px-8 flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#07080A]/65 backdrop-blur-md">
        <nav
          ref={tabNavRef}
          role="tablist"
          className="relative flex-1 min-w-0 pr-3 flex items-center h-full gap-3.5 md:gap-4 lg:gap-6 overflow-x-auto v2-no-scrollbar font-v2-mono text-[9.5px] tracking-[0.12em] uppercase"
          aria-label="8 Grasshopper Shifts"
        >
          {SHIFTS_DATA.map((sd) => {
            const active = sd.index === shift;
            return (
              <button
                key={sd.key}
                type="button"
                role="tab"
                aria-selected={active}
                data-stab={sd.index}
                onClick={() => selectShift(sd.index)}
                className={`h-full flex items-center whitespace-nowrap cursor-pointer ${
                  active
                    ? "text-[#F6F2EA]"
                    : "text-[#8E8E98] hover:text-[#F6F2EA]"
                }`}
              >
                {sd.tabLabel}
              </button>
            );
          })}
          <div id="tab-spring-bar" ref={tabBarRef} aria-hidden="true" />
        </nav>

        <button
          type="button"
          onClick={toggleOrbit}
          aria-pressed={orbitMode}
          className={`shrink-0 h-6 px-2.5 rounded-[2px] border font-v2-mono text-[9px] uppercase tracking-[0.08em] cursor-pointer ${
            orbitMode
              ? "border-[#10B981] text-[#10B981] bg-[#10B981]/10"
              : "border-white/[0.14] hover:border-white/[0.34] text-[#A1A1AA] hover:text-[#F6F2EA]"
          }`}
        >
          {orbitMode ? "Orbit On" : "Orbit 3D"}
        </button>
      </div>

      {/* =================================================================
          CONTINUOUS 800%-WIDE SPRING-DRIVEN SPATIAL TRACK (8 SHIFTS)
         ================================================================= */}
      <div id="track-viewport" ref={trackViewportRef}>
        <div id="graph-track" ref={graphTrackRef}>
          {/* =============================================================
              PANE 0: SHIFT 01 · PEARS (METADATA & TREES)
             ============================================================= */}
          <div id="pane-0" className="shift-pane">
            <svg id="wire-0" className="pane-wire-svg">
              <path data-slot="gh1-0" fill="none" stroke="#F59E0B" strokeWidth="1.6" />
              <path data-slot="gh1-1" fill="none" stroke="#F59E0B" strokeWidth="1.6" />
              <path data-slot="gh1-2" fill="none" stroke="#F59E0B" strokeWidth="1.6" />
              <circle data-slot="gh1-bead" r="2.8" fill="#F59E0B" />
              <path
                data-slot="gh2-glow"
                fill="none"
                stroke="#10B981"
                strokeWidth="4.5"
                strokeOpacity="0.18"
              />
              <path data-slot="gh2-wire" fill="none" stroke="#10B981" strokeWidth="1.8" />
              <circle data-slot="gh2-bead" r="3.2" fill="#10B981" />
            </svg>

            <div
              id="s1-ribs"
              className="dyn-node gh1 w-[158px]"
              data-nudge="s1-ribs"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-2.5 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s1-ribs", e)}
              >
                <span className="text-[10.5px] font-medium">Ribs[]</span>
                <span className="font-v2-mono text-[8.5px] text-[#F59E0B] tabular-nums">
                  {s1Cnt}
                </span>
              </div>
              <div className="p-2 space-y-1.5 relative">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setS1Culled((c) => !c);
                  }}
                  className={`node-btn ${s1Culled && !s1GH2 ? "on-fault" : ""}`}
                >
                  Remove Every 3rd Rib
                </button>
                {s1Culled && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setS1Culled(false);
                    }}
                    className="node-btn"
                  >
                    Reset
                  </button>
                )}
                <span id="p-s1-r" className="port r amber" />
              </div>
            </div>

            <div
              id="s1-mats"
              className="dyn-node gh1 w-[158px]"
              data-nudge="s1-mats"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-2.5 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s1-mats", e)}
              >
                <span className="text-[10.5px] font-medium">Materials[]</span>
                <span className="font-v2-mono text-[8.5px] text-[#F59E0B] tabular-nums">
                  [36]
                </span>
              </div>
              <div className="px-2.5 py-2 font-v2-mono text-[9px] text-[#9CA3AF] relative">
                Timber / Stone / Glass
                <span id="p-s1-m" className="port r amber" />
              </div>
            </div>

            <div
              id="s1-torsion"
              className="dyn-node gh1 w-[158px]"
              data-nudge="s1-torsion"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-2.5 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s1-torsion", e)}
              >
                <span className="text-[10.5px] font-medium">Torsion[]</span>
                <span className="font-v2-mono text-[8.5px] text-[#F59E0B] tabular-nums">
                  [36]
                </span>
              </div>
              <div className="px-2.5 py-2 font-v2-mono text-[9px] text-[#9CA3AF] relative">
                Zone &amp; Angle Keys
                <span id="p-s1-t" className="port r amber" />
              </div>
            </div>

            <div
              id="s1-pear"
              className="dyn-node gh2 w-[224px]"
              data-nudge="s1-pear"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-2.5 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s1-pear", e)}
              >
                <span className="text-[10.5px] font-semibold">Pear Ribs</span>
                <span className="font-v2-mono text-[8.5px] text-[#10B981] tabular-nums">
                  {s1Cnt}
                </span>
              </div>
              <div className="p-2.5 space-y-2 relative">
                <div className="flex flex-wrap gap-1 font-v2-mono text-[8px]">
                  <span className="px-1.5 py-0.5 rounded-[2px] border border-[#10B981]/40 bg-[#10B981]/15 text-[#10B981]">
                    Value
                  </span>
                  <span className="px-1.5 py-0.5 rounded-[2px] border border-[#10B981]/40 bg-[#10B981]/15 text-[#10B981]">
                    Null
                  </span>
                  <span className="px-1.5 py-0.5 rounded-[2px] border border-[#D8C7A8]/40 bg-[#D8C7A8]/10 text-[#D8C7A8]">
                    Meta: Zone / Mat / Torsion#
                  </span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setS1Culled((c) => !c);
                  }}
                  className={`node-btn ${s1Culled && s1GH2 ? "on-emerald" : ""}`}
                >
                  Remove Every 3rd Rib
                </button>
                <span id="p-s1-po" className="port r emerald" />
              </div>
            </div>

            <div
              id="s1-target"
              className={`dyn-node w-[196px] ${s1GH2 ? "gh2" : "gh1"}`}
              data-nudge="s1-target"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-2.5 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s1-target", e)}
              >
                <span className="text-[11px] font-semibold">
                  {steps[0] === 2 ? "Bake Output" : "Loft Ribs"}
                </span>
                <span
                  className={`font-v2-mono text-[8.5px] ${s1GH2 ? "text-[#10B981]" : "text-[#F59E0B]"}`}
                >
                  {s1GH2 ? "GH2" : "GH1"}
                </span>
              </div>
              <div className="py-2 space-y-2 font-v2-mono text-[9.5px] text-[#9CA3AF]">
                <div className="px-3 relative flex justify-between">
                  <span
                    id="p-s1-tr"
                    className={`port l ${s1GH2 ? "emerald" : "amber"}`}
                  />
                  <span>Geo</span>
                  <span
                    className={
                      !s1GH2 && s1Culled
                        ? "text-[#EF4444] font-medium"
                        : s1GH2
                          ? "text-[#10B981]"
                          : "text-[#D8C7A8]"
                    }
                  >
                    {!s1GH2 && s1Culled ? "DESYNC" : s1GH2 ? "LOCKED" : "OK"}
                  </span>
                </div>
                {!s1GH2 && (
                  <>
                    <div className="px-3 relative">
                      <span id="p-s1-tm" className="port l amber" />
                      <span>Mat</span>
                    </div>
                    <div className="px-3 relative">
                      <span id="p-s1-tt" className="port l amber" />
                      <span>Torsion</span>
                    </div>
                  </>
                )}
                {steps[0] === 2 && (
                  <div className="px-2.5 pt-1.5 border-t border-white/[0.08] space-y-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setS1BakeOn((b) => !b);
                      }}
                      className={`node-btn ${s1BakeOn ? "on-emerald" : ""}`}
                    >
                      Bake to Rhino
                    </button>
                    {s1BakeOn && (
                      <div className="font-v2-mono text-[8px] text-[#10B981]">
                        Layer: Bridge / Timber
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* =============================================================
              PANE 1: SHIFT 02 · PINS (INLINE MODIFIERS & FIXED ORDER)
             ============================================================= */}
          <div id="pane-1" className="shift-pane">
            <svg id="wire-1" className="pane-wire-svg">
              <path data-slot="gh1-0" fill="none" stroke="#F59E0B" strokeWidth="1.5" />
              <path data-slot="gh1-1" fill="none" stroke="#F59E0B" strokeWidth="1.5" />
              <path data-slot="gh1-2" fill="none" stroke="#F59E0B" strokeWidth="1.5" />
              <path data-slot="gh1-3" fill="none" stroke="#F59E0B" strokeWidth="1.5" />
              <path data-slot="gh1-4" fill="none" stroke="#F59E0B" strokeWidth="1.5" />
              <path data-slot="gh1-5" fill="none" stroke="#F59E0B" strokeWidth="1.5" />
              <path data-slot="gh2-glow" fill="none" stroke="#10B981" strokeWidth="4.2" />
              <path data-slot="gh2-wire" fill="none" stroke="#10B981" strokeWidth="1.8" />
              <circle data-slot="gh2-bead" r="3.0" fill="#10B981" />
            </svg>
            <svg id="draft-1" className="pane-drafting-svg">
              <path
                data-slot="bracket-path"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="1"
                strokeOpacity="0.58"
              />
              <text
                data-slot="bracket-text"
                textAnchor="middle"
                fill="#F59E0B"
                fillOpacity="0.9"
                fontFamily="JetBrains Mono, monospace"
                fontSize="9"
                letterSpacing="1.1"
              >
                5 EXTRA NODES · 1 INPUT
              </text>
              <polyline
                data-slot="leader-line"
                fill="none"
                stroke="#10B981"
                strokeWidth="1"
                strokeOpacity="0.68"
              />
              <circle data-slot="leader-dot" r="2.5" fill="#10B981" />
            </svg>

            {/* Unboxed Inline Fixed-Order Drafting Strip (Step 2) */}
            <div
              ref={fixedOrderRef}
              className="absolute z-20 flex items-center gap-1.5 font-v2-mono text-[9.5px] tracking-[0.06em] whitespace-nowrap opacity-0 pointer-events-none"
            >
              <span className="text-[#10B981]/85 uppercase mr-0.5">
                FIXED ORDER:
              </span>
              {(
                [
                  ["removeNulls", "1 Ø", "Remove Nulls", 0],
                  ["reverse", "2 ⇄", "Reverse", 1],
                  ["cullOdd", "3 ÷", "Cull Odd", 2],
                  ["simplify", "4 S", "Simplify", 3],
                  ["graft", "5 ↑", "Graft", 4],
                ] as const
              ).map(([k, lbl, name, idx], arrIdx) => (
                <React.Fragment key={k}>
                  {arrIdx > 0 && <span aria-hidden="true" className="text-[#8E8E98]">·</span>}
                  <button
                    type="button"
                    aria-label={`Toggle ${name} Pin Modifier`}
                    aria-pressed={s2Mods[k]}
                    onClick={(e) => toggleS2Mod(k, e)}
                    onMouseEnter={() => highlightPip(idx, true)}
                    onMouseLeave={() => highlightPip(idx, false)}
                    className={`cursor-pointer ${
                      s2Mods[k]
                        ? "text-[#10B981]"
                        : "text-[#9CA3AF] hover:text-[#F6F2EA]"
                    }`}
                  >
                    {lbl}
                  </button>
                </React.Fragment>
              ))}
            </div>

            {/* GH1 Ghost Silhouettes (Step 3 Compare GH1 Ghost) */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ opacity: s2Ghost ? 1 : 0 }}
            >
              {[
                ["g2-u0", "Clean Tree"],
                ["g2-u1", "Reverse"],
                ["g2-u2", "Cull Pattern"],
                ["g2-u3", "Simplify"],
                ["g2-u4", "Graft"],
              ].map(([id, name]) => (
                <div
                  key={id}
                  id={id}
                  className="gh1-ghost w-[100px] flex items-center justify-center font-v2-mono text-[8px] text-[#F59E0B]/65"
                >
                  {name}
                </div>
              ))}
            </div>

            <div
              id="s2-ribs"
              className="dyn-node w-[126px]"
              data-nudge="s2-ribs"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-2.5 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s2-ribs", e)}
              >
                <span className="text-[10.5px] font-medium">Ribs</span>
                <span className="font-v2-mono text-[8px] text-[#D8C7A8]">
                  CRV
                </span>
              </div>
              <div className="px-2.5 py-2 font-v2-mono text-[9px] text-[#9CA3AF] relative">
                36 (3 null)
                <span
                  id="p-s2-ro"
                  className={`port r ${s2GH2 ? "emerald" : "amber"}`}
                />
              </div>
            </div>

            {(
              [
                ["removeNulls", "Clean Tree", "01", "Ø Nulls", 0],
                ["reverse", "Reverse", "02", "⇄ Order", 1],
                ["cullOdd", "Cull Pattern", "03", "÷ Odd", 2],
                ["simplify", "Simplify", "04", "S Path", 3],
                ["graft", "Graft", "05", "↑ Branch", 4],
              ] as const
            ).map(([key, title, num, sub, idx]) => (
              <button
                key={key}
                type="button"
                id={`s2-u${idx}`}
                onClick={(e) => toggleS2Mod(key, e)}
                onPointerMove={handleNodeSheen}
                className={`dyn-node gh1 w-[100px] text-left cursor-pointer ${
                  s2Mods[key] ? "" : "bypassed"
                }`}
              >
                <div className="node-head px-2 py-1 flex justify-between">
                  <span className="text-[9.5px] font-medium truncate">
                    {title}
                  </span>
                  <span className="font-v2-mono text-[7.5px] text-[#F59E0B]">
                    {num}
                  </span>
                </div>
                <div className="px-2 py-1.5 font-v2-mono text-[8.5px] text-[#9CA3AF] relative">
                  <span id={`p-s2-ui${idx}`} className="port l amber" />
                  {sub}
                  <span id={`p-s2-uo${idx}`} className="port r amber" />
                </div>
              </button>
            ))}

            <div
              id="s2-target"
              className={`dyn-node w-[208px] ${s2GH2 ? "gh2" : ""}`}
              data-nudge="s2-target"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-2.5 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s2-target", e)}
              >
                <span className="text-[11px] font-semibold">Loft</span>
                <span className="font-v2-mono text-[8.5px] text-[#D8C7A8] tabular-nums">
                  {s2TreeStr}
                </span>
              </div>
              <div className="py-2 space-y-2">
                <div className="px-3 flex justify-between font-v2-mono text-[9.5px] relative">
                  <span
                    id="p-s2-ti"
                    className={`port l ${s2GH2 ? "emerald" : "amber"}`}
                  />
                  <span>Ribs</span>
                  <span
                    className={`tabular-nums ${
                      !s2Mods.removeNulls
                        ? "text-[#EF4444]"
                        : "text-[#D8C7A8]"
                    }`}
                  >
                    {!s2Mods.removeNulls
                      ? "3 Null Faults"
                      : `${s2ValidCnt} Ribs`}
                  </span>
                </div>
                <div
                  id="s2-pip-collar"
                  className="mx-2.5 px-1.5 py-1 rounded-[4px] border border-[#10B981]/35 bg-[#10B981]/[0.08] flex justify-between gap-1 opacity-0 pointer-events-none"
                >
                  {(
                    [
                      ["removeNulls", "Ø", "1. Remove Nulls", 0],
                      ["reverse", "⇄", "2. Reverse", 1],
                      ["cullOdd", "÷", "3. Cull Odd", 2],
                      ["simplify", "S", "4. Simplify", 3],
                      ["graft", "↑", "5. Graft", 4],
                    ] as const
                  ).map(([key, sym, tip, idx]) => (
                    <button
                      key={key}
                      type="button"
                      data-pip={idx}
                      title={tip}
                      aria-label={tip}
                      aria-pressed={s2Mods[key]}
                      onClick={(e) => toggleS2Mod(key, e)}
                      className={`pin-pip ${s2Mods[key] ? "active" : ""}`}
                    >
                      {sym}
                    </button>
                  ))}
                </div>
                {steps[1] === 2 && (
                  <div className="px-2.5 pt-1 border-t border-white/[0.08]">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setS2Ghost((g) => !g);
                      }}
                      className={`node-btn ${s2Ghost ? "on-amber" : ""}`}
                    >
                      Compare GH1 Ghost
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* =============================================================
              PANE 2: SHIFT 03 · TYPES & MATH (NATIVE ANGLES & VECTOR FIELDS)
             ============================================================= */}
          <div id="pane-2" className="shift-pane">
            <svg id="wire-2" className="pane-wire-svg">
              <path data-slot="gh1-0" fill="none" stroke="#F59E0B" strokeWidth="1.6" />
              <path data-slot="gh1-1" fill="none" stroke="#F59E0B" strokeWidth="1.6" />
              <path data-slot="gh1-2" fill="none" stroke="#F59E0B" strokeWidth="1.6" />
              <path
                data-slot="gh2-glow"
                fill="none"
                stroke="#10B981"
                strokeWidth="4"
                strokeOpacity="0.16"
              />
              <path data-slot="gh2-0" fill="none" stroke="#10B981" strokeWidth="1.8" />
              <path data-slot="gh2-1" fill="none" stroke="#10B981" strokeWidth="1.8" />
              <circle data-slot="gh2-b0" r="3" fill="#10B981" />
              <circle data-slot="gh2-b1" r="2.8" fill="#10B981" />
            </svg>

            <div
              id="s3-twist"
              className={`dyn-node w-[156px] ${s3GH2 ? "gh2" : "gh1"}`}
              data-nudge="s3-twist"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-2.5 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s3-twist", e)}
              >
                <span className="text-[10.5px] font-medium">Twist Slider</span>
                <span
                  className={`font-v2-mono text-[8px] ${s3GH2 ? "text-[#10B981]" : "text-[#F59E0B]"}`}
                >
                  {s3GH2 ? "∠ ANG" : "DEG"}
                </span>
              </div>
              <div className="px-2.5 py-2 space-y-1.5 relative">
                <div className="flex justify-between font-v2-mono text-[9.5px] tabular-nums">
                  <span className="text-[#8E8E98]">Angle</span>
                  <span
                    className={`font-medium ${s3GH2 ? "text-[#10B981]" : "text-[#F59E0B]"}`}
                  >
                    {twistAngle}°
                  </span>
                </div>
                <input
                  type="range"
                  min={30}
                  max={135}
                  value={twistAngle}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) => setTwistAngle(Number(e.target.value))}
                  className={`dyn-slider ${s3GH2 ? "emerald" : ""}`}
                  aria-label="Pavilion Twist Angle"
                />
                <span
                  id="p-s3-to"
                  className={`port r ${s3GH2 ? "emerald" : "amber"}`}
                />
              </div>
            </div>

            <div
              id="s3-rad"
              className="dyn-node gh1 w-[122px]"
              onPointerMove={handleNodeSheen}
            >
              <div className="node-head px-2 py-1 flex justify-between">
                <span className="text-[9.5px] font-medium">Radians</span>
                <span className="font-v2-mono text-[7.5px] text-[#F59E0B]">
                  RAD
                </span>
              </div>
              <div className="px-2 py-1.5 font-v2-mono text-[9px] text-[#F59E0B] tabular-nums relative">
                <span id="p-s3-ri" className="port l amber" />
                {twistRadStr} rad
                <span id="p-s3-ro" className="port r amber" />
              </div>
            </div>

            <div
              id="s3-expr"
              className="dyn-node gh1 w-[132px]"
              onPointerMove={handleNodeSheen}
            >
              <div className="node-head px-2 py-1 flex justify-between">
                <span className="text-[9.5px] font-medium">Expression f(x)</span>
                <span className="font-v2-mono text-[7.5px] text-[#F59E0B]">
                  RAW
                </span>
              </div>
              <div className="px-2 py-1.5 font-v2-mono text-[8.5px] text-[#9CA3AF] relative">
                sin(u·3π) · 0.55
                <span id="p-s3-eo" className="port r amber" />
              </div>
            </div>

            <div
              id="s3-field"
              className="dyn-node gh2 w-[178px]"
              data-nudge="s3-field"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-2.5 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s3-field", e)}
              >
                <span className="text-[10.5px] font-semibold">Vector Field</span>
                <span className="font-v2-mono text-[8px] text-[#10B981]">
                  FIELD
                </span>
              </div>
              <div className="p-2 relative">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFieldWave((w) => !w);
                  }}
                  className={`node-btn ${fieldWave ? "on-emerald" : ""}`}
                >
                  {fieldWave ? "Field Wave Active" : "Apply Field Wave"}
                </button>
                <span id="p-s3-fo" className="port r emerald" />
              </div>
            </div>

            <div
              id="s3-target"
              className={`dyn-node w-[202px] ${s3GH2 ? "gh2" : "gh1"}`}
              data-nudge="s3-target"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-2.5 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s3-target", e)}
              >
                <span className="text-[11px] font-semibold">Ribbon Twist</span>
                <span
                  className={`font-v2-mono text-[8px] ${s3GH2 ? "text-[#10B981]" : "text-[#F59E0B]"}`}
                >
                  {s3GH2 ? "UNIT-SAFE" : "FLOAT"}
                </span>
              </div>
              <div className="py-2 space-y-2 font-v2-mono text-[9.5px]">
                <div className="px-3 flex justify-between items-center relative">
                  <span
                    id="p-s3-ti"
                    className={`port l ${s3GH2 ? "emerald" : "amber"}`}
                  />
                  <span className="flex items-center gap-1.5">
                    Angle
                    <span
                      className={
                        s3GH2
                          ? "text-[8px] px-1 py-0.5 rounded-[2px] border border-[#10B981]/50 bg-[#10B981]/15 text-[#10B981]"
                          : "text-[8px] px-1 py-0.5 rounded-[2px] border border-white/10 text-[#8E8E98]"
                      }
                    >
                      {s3GH2 ? "∠ Angle" : "Rad"}
                    </span>
                  </span>
                  <span className="text-[#D8C7A8] tabular-nums">
                    {s3GH2 ? `${twistAngle}°` : `${twistRadStr} rad`}
                  </span>
                </div>
                <div className="px-3 flex justify-between items-center relative text-[#9CA3AF]">
                  <span
                    id="p-s3-fi"
                    className={`port l ${s3GH2 ? "emerald" : "amber"}`}
                  />
                  <span>Field</span>
                  <span className={fieldWave ? "text-[#10B981]" : "text-[#8E8E98]"}>
                    {fieldWave ? "SIN WAVE" : "IDLE"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* =============================================================
              PANE 3: SHIFT 04 · GLOBALS (SHOUT, LISTEN & NATIVE LOOPS)
             ============================================================= */}
          <div id="pane-3" className="shift-pane">
            <svg id="wire-3" className="pane-wire-svg">
              <path data-slot="gh1-main" fill="none" />
              <path data-slot="gh1-back" fill="none" strokeWidth="1.5" strokeDasharray="5 4" />
              <path
                data-slot="gh2-arc"
                fill="none"
                stroke="#10B981"
                strokeWidth="1.8"
                className="wireless-arc"
              />
              <path data-slot="gh2-wire" fill="none" stroke="#10B981" strokeWidth="1.8" />
              <circle data-slot="gh2-bead" r="2.8" fill="#10B981" />
            </svg>

            <div
              id="s4-gh1-src"
              className="dyn-node gh1 w-[148px]"
              data-nudge="s4-gh1-src"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-2.5 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s4-gh1-src", e)}
              >
                <span className="text-[10.5px] font-medium">PlinthFrame</span>
                <span className="font-v2-mono text-[8px] text-[#F59E0B]">
                  RELAY
                </span>
              </div>
              <div className="p-2 relative">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setS4PullWires((p) => !p);
                  }}
                  className={`node-btn ${s4PullWires ? "on-amber" : ""}`}
                >
                  Pull Wires
                </button>
                <span id="p-s4-ao" className="port r amber" />
              </div>
            </div>

            <div
              id="s4-anem"
              className="dyn-node gh1 w-[176px]"
              data-nudge="s4-anem"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-2.5 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s4-anem", e)}
              >
                <span className="text-[10.5px] font-medium">Anemone Loop</span>
                <span className="font-v2-mono text-[7.5px] text-[#EF4444]">
                  PLUGIN
                </span>
              </div>
              <div className="p-2 space-y-1.5 relative">
                <span id="p-s4-si" className="port l amber" />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setS4AnemWarn(true);
                  }}
                  className="node-btn"
                >
                  Step Rib Loop
                </button>
                {s4AnemWarn && (
                  <div className="font-v2-mono text-[8px] text-[#EF4444]">
                    Plugin required · Blocks file
                  </div>
                )}
                <span id="p-s4-so" className="port r amber" />
              </div>
            </div>

            <div
              id="s4-shout"
              className="dyn-node gh2 w-[160px]"
              data-nudge="s4-shout"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-2.5 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s4-shout", e)}
              >
                <span className="text-[10.5px] font-semibold">Shout</span>
                <span className="font-v2-mono text-[8px] text-[#10B981]">
                  GLOBAL
                </span>
              </div>
              <div className="px-2.5 py-2 font-v2-mono text-[9.5px] text-[#10B981] relative">
                PlinthFrame
                <span id="p-s4-sho" className="port r emerald" />
              </div>
            </div>

            <div
              id="s4-listen"
              className="dyn-node gh2 w-[176px]"
              data-nudge="s4-listen"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-2.5 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s4-listen", e)}
              >
                <span className="text-[10.5px] font-semibold">Listen</span>
                <span className="font-v2-mono text-[8px] text-[#10B981]">
                  .3dm / .txt
                </span>
              </div>
              <div className="px-2.5 py-2 font-v2-mono text-[9px] space-y-0.5 relative">
                <span id="p-s4-lsi" className="port l emerald" />
                <div className="text-[#10B981]">PlinthFrame</div>
                <div className="text-[#8E8E98] text-[8px]">Source: Site.3dm</div>
                <span id="p-s4-lso" className="port r emerald" />
              </div>
            </div>

            <div
              id="s4-cluster"
              className="dyn-node gh2 w-[206px]"
              data-nudge="s4-cluster"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-2.5 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s4-cluster", e)}
              >
                <span className="text-[10.5px] font-semibold">
                  Loop Cluster
                </span>
                <span className="font-v2-mono text-[8px] text-[#10B981]">
                  NATIVE
                </span>
              </div>
              <div className="p-2.5 space-y-1.5 relative">
                <span id="p-s4-cli" className="port l emerald" />
                <button
                  type="button"
                  onClick={runNativeLoop}
                  className="node-btn on-emerald"
                >
                  Run Loop (20 → 52)
                </button>
                <button
                  type="button"
                  onClick={resetLoop36}
                  className="node-btn"
                >
                  Reset to 36
                </button>
                <div className="flex justify-between font-v2-mono text-[9px] text-[#9CA3AF] tabular-nums pt-0.5">
                  <span>Active Ribs</span>
                  <span className="text-[#F6F2EA] font-medium">{ribCount}</span>
                </div>
              </div>
            </div>
          </div>

          {/* =============================================================
              PANE 4: SHIFT 05 · DISPLAY RULES
             ============================================================= */}
          <div id="pane-4" className="shift-pane">
            <svg id="wire-4" className="pane-wire-svg">
              <path data-slot="gh1-0" fill="none" stroke="#F59E0B" strokeWidth="1.6" />
            </svg>

            <div
              id="s5-swatch"
              className="dyn-node gh1 w-[150px]"
              data-nudge="s5-swatch"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-2.5 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s5-swatch", e)}
              >
                <span className="text-[10.5px] font-medium">Colour Swatch</span>
                <span className="font-v2-mono text-[8px] text-[#F59E0B]">
                  RGB
                </span>
              </div>
              <div className="px-2.5 py-2 font-v2-mono text-[9px] text-[#9CA3AF] relative">
                Static Override
                <span id="p-s5-so" className="port r amber" />
              </div>
            </div>

            <div
              id="s5-prev"
              className="dyn-node gh1 w-[206px]"
              data-nudge="s5-prev"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-2.5 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s5-prev", e)}
              >
                <span className="text-[10.5px] font-semibold">
                  Custom Preview
                </span>
                <span className="font-v2-mono text-[8px] text-[#F59E0B]">
                  DEAD-END
                </span>
              </div>
              <div className="px-3 py-2 font-v2-mono text-[9px] text-[#9CA3AF] relative">
                <span id="p-s5-pi" className="port l amber" />
                Detached preview geometry
              </div>
            </div>

            <div
              id="s5-rule"
              className="dyn-node gh2 w-[274px]"
              data-nudge="s5-rule"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-3 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s5-rule", e)}
              >
                <span className="text-[11px] font-semibold">Display Rule</span>
                <span className="font-v2-mono text-[8.5px] text-[#10B981]">
                  META STACK
                </span>
              </div>
              <div className="p-3 space-y-2.5">
                <div className="grid grid-cols-3 gap-1.5">
                  {(["travertine", "torsion", "daylight"] as const).map(
                    (rule) => (
                      <button
                        key={rule}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDisplayRule(rule);
                        }}
                        className={`node-btn ${displayRule === rule ? "on-emerald" : ""}`}
                      >
                        {rule}
                      </button>
                    )
                  )}
                </div>
                <div className="px-2 py-1.5 rounded-[3px] border border-white/[0.08] bg-[#07080A]/70 font-v2-mono text-[8.5px] text-[#D8C7A8] truncate">
                  {DISPLAY_SYNTAX[displayRule]}
                </div>
              </div>
            </div>
          </div>

          {/* =============================================================
              PANE 5: SHIFT 06 · ASYNC SOLVE & PEAR SCOPE
             ============================================================= */}
          <div id="pane-5" className="shift-pane">
            <svg id="wire-5" className="pane-wire-svg" />

            <div
              id="s6-gh1"
              className="dyn-node gh1 w-[236px]"
              data-nudge="s6-gh1"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-3 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s6-gh1", e)}
              >
                <span className="text-[10.5px] font-semibold">GH1 Solver</span>
                <span className="font-v2-mono text-[8px] text-[#F59E0B]">
                  1 THREAD
                </span>
              </div>
              <div className="p-3 space-y-2">
                <button
                  type="button"
                  disabled={s6Gh1Blocking}
                  onClick={simulateGH1Solve}
                  className="node-btn on-amber disabled:opacity-60"
                >
                  Simulate GH1 Solve (1.2s)
                </button>
                {s6Gh1Blocking && (
                  <div className="space-y-1">
                    <div className="w-full h-1 bg-white/[0.1]">
                      <div
                        className="h-full bg-[#F59E0B]"
                        style={{ width: `${s6Gh1Pct.toFixed(1)}%` }}
                      />
                    </div>
                    <div className="font-v2-mono text-[8px] text-[#EF4444] uppercase">
                      BLOCKED · UI FREEZE
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div
              id="s6-async"
              className="dyn-node gh2 w-[272px]"
              data-nudge="s6-async"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-3 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s6-async", e)}
              >
                <span className="text-[11px] font-semibold">Async Solve</span>
                <span className="font-v2-mono text-[8.5px] text-[#10B981]">
                  8 CORES · PARALLEL
                </span>
              </div>
              <div className="p-3 space-y-2.5">
                <div className="grid grid-cols-8 gap-1">
                  {s6Cores.map((val, ci) => (
                    <div
                      key={ci}
                      className="h-1.5 bg-white/[0.1] overflow-hidden"
                    >
                      <div
                        className="h-full bg-[#10B981]"
                        style={{ width: `${val.toFixed(0)}%` }}
                      />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={runAsyncSolve}
                    className="node-btn on-emerald"
                  >
                    Run Async Solve
                  </button>
                  <button
                    type="button"
                    onClick={cancelAsyncSolve}
                    className="node-btn"
                  >
                    Cancel
                  </button>
                </div>
                <div className="font-v2-mono text-[8.5px] text-[#9CA3AF] text-center">
                  {steps[5] === 2
                    ? "Pear Scope Active · Hover any 3D rib"
                    : s6Status}
                </div>
              </div>
            </div>
          </div>

          {/* =============================================================
              PANE 6: SHIFT 07 · CONSTRAINTS (DOF SOLVER)
             ============================================================= */}
          <div id="pane-6" className="shift-pane">
            <svg id="wire-6" className="pane-wire-svg">
              <path data-slot="gh1-0" fill="none" stroke="#EF4444" strokeWidth="1.7" />
            </svg>

            <div
              id="s7-slider"
              className="dyn-node gh1 w-[166px]"
              data-nudge="s7-slider"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-2.5 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s7-slider", e)}
              >
                <span className="text-[10.5px] font-medium">Manual Slider</span>
                <span className="font-v2-mono text-[8px] text-[#EF4444]">
                  135°
                </span>
              </div>
              <div className="px-2.5 py-2 font-v2-mono text-[8.5px] text-[#EF4444] relative">
                Unconstrained Twist
                <span id="p-s7-so" className="port r amber" />
              </div>
            </div>

            <div
              id="s7-retrim"
              className="dyn-node gh1 w-[204px]"
              data-nudge="s7-retrim"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-2.5 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s7-retrim", e)}
              >
                <span className="text-[10.5px] font-semibold">Re-Trim Hack</span>
                <span className="font-v2-mono text-[8px] text-[#EF4444]">
                  FAULT
                </span>
              </div>
              <div className="px-3 py-2 font-v2-mono text-[8.5px] text-[#9CA3AF] relative">
                <span id="p-s7-ri" className="port l amber" />
                Portals lift off plinth
              </div>
            </div>

            <div
              id="s7-solver"
              className="dyn-node gh2 w-[274px]"
              data-nudge="s7-solver"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-3 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s7-solver", e)}
              >
                <span className="text-[11px] font-semibold">
                  Constraint System
                </span>
                <span
                  className={`font-v2-mono text-[8.5px] ${
                    s7Solved ? "text-[#10B981]" : "text-[#F59E0B]"
                  }`}
                >
                  {s7Solved ? "DOF: 0 (Solved)" : `DOF: ${s7Dof} (Free)`}
                </span>
              </div>
              <div className="p-3 space-y-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLockBasePortals((v) => !v);
                  }}
                  className={`node-btn ${lockBasePortals ? "on-emerald" : "on-fault"}`}
                >
                  {lockBasePortals
                    ? "Lock Base Portals · ON"
                    : "Lock Base Portals · OFF"}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setClampTorsion((v) => !v);
                  }}
                  className={`node-btn ${clampTorsion ? "on-emerald" : "on-fault"}`}
                >
                  {clampTorsion
                    ? "Clamp Torsion ≤ 72° · ON"
                    : "Clamp Torsion ≤ 72° · OFF"}
                </button>
                <div className="flex justify-between font-v2-mono text-[8.5px] text-[#9CA3AF] pt-0.5">
                  <span>Base Datum</span>
                  <span className={lockBasePortals ? "text-[#10B981]" : "text-[#EF4444]"}>
                    {lockBasePortals ? "FLAT ON PLINTH" : "LIFTED"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* =============================================================
              PANE 7: SHIFT 08 · .GHDATA INTEROP & ZOOMABLE UI
             ============================================================= */}
          <div id="pane-7" className="shift-pane">
            <svg id="wire-7" className="pane-wire-svg">
              <path
                data-slot="gh2-arc"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="1.6"
                className="wireless-arc"
              />
              <path data-slot="gh2-wire" fill="none" stroke="#10B981" strokeWidth="1.8" />
              <circle data-slot="gh2-bead" r="3" fill="#10B981" />
            </svg>

            <div
              id="s8-gh1"
              className="dyn-node gh1 w-[232px]"
              data-nudge="s8-gh1"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-3 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s8-gh1", e)}
              >
                <span className="text-[10.5px] font-semibold">
                  Legacy Site.gh
                </span>
                <span className="font-v2-mono text-[8px] text-[#F59E0B]">
                  GH1 ONLY
                </span>
              </div>
              <div className="px-3 py-2.5 font-v2-mono text-[8.5px] text-[#9CA3AF]">
                Incompatible SDK · Isolated file
              </div>
            </div>

            <div
              id="s8-legacy"
              className="dyn-node gh1 w-[156px]"
              data-nudge="s8-legacy"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-2.5 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s8-legacy", e)}
              >
                <span className="text-[10.5px] font-medium">GH1 Legacy</span>
                <span className="font-v2-mono text-[8px] text-[#F59E0B]">
                  .gh
                </span>
              </div>
              <div className="px-2.5 py-2 font-v2-mono text-[9px] text-[#9CA3AF] relative">
                Write .ghdata
                <span id="p-s8-lo" className="port r amber" />
              </div>
            </div>

            <div
              id="s8-bridge"
              className="dyn-node gh2 w-[184px]"
              data-nudge="s8-bridge"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-2.5 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s8-bridge", e)}
              >
                <span className="text-[10.5px] font-semibold">
                  .ghdata Bridge
                </span>
                <span className="font-v2-mono text-[8px] text-[#10B981]">
                  LIVE
                </span>
              </div>
              <div className="p-2 space-y-1.5 relative">
                <span id="p-s8-bi" className="port l amber" />
                <button
                  type="button"
                  onClick={handleSyncGhdata}
                  className="node-btn on-emerald"
                >
                  Sync .ghdata Bridge
                </button>
                <div className="font-v2-mono text-[8px] text-[#D8C7A8] text-center tabular-nums">
                  {s8SyncedCount > 0
                    ? `Synced #${s8SyncedCount} · 36 Ribs`
                    : "Side-by-side Rhino 9"}
                </div>
                <span id="p-s8-bo" className="port r emerald" />
              </div>
            </div>

            <div
              id="s8-native"
              className="dyn-node gh2 w-[210px]"
              data-nudge="s8-native"
              onPointerMove={handleNodeSheen}
            >
              <div
                className="node-head px-2.5 py-1.5 flex justify-between"
                onPointerDown={(e) => startNodeNudge("s8-native", e)}
              >
                <span className="text-[10.5px] font-semibold">GH2 Native</span>
                <span className="font-v2-mono text-[8px] text-[#10B981]">
                  ZOOMABLE UI
                </span>
              </div>
              <div className="py-2 px-3 space-y-1.5 font-v2-mono text-[9px] relative">
                <span id="p-s8-ni" className="port l emerald" />
                <div className="flex justify-between text-[#F6F2EA]">
                  <span>Ribs</span>
                  <span className="text-[#10B981]">.ghdata</span>
                </div>
                {ZOOMABLE_PIN_EXTRAS.slice(0, s8ExtraPins).map((pinName) => (
                  <div
                    key={pinName}
                    className="flex justify-between text-[#D8C7A8]"
                  >
                    <span>+ {pinName}</span>
                    <span className="text-[#8E8E98]">INLINE</span>
                  </div>
                ))}
                <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-white/[0.08]">
                  <button
                    type="button"
                    aria-label="Add inline pin"
                    disabled={s8ExtraPins >= ZOOMABLE_PIN_EXTRAS.length}
                    onClick={(e) => {
                      e.stopPropagation();
                      setS8ExtraPins((n) =>
                        Math.min(ZOOMABLE_PIN_EXTRAS.length, n + 1)
                      );
                    }}
                    className="node-btn disabled:opacity-40"
                  >
                    + Pin
                  </button>
                  <button
                    type="button"
                    aria-label="Remove inline pin"
                    disabled={s8ExtraPins <= 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      setS8ExtraPins((n) => Math.max(0, n - 1));
                    }}
                    className="node-btn disabled:opacity-40"
                  >
                    − Pin
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =================================================================
          IN-PLACE 3-STEP SWITCHER WITH VELOCITY-STRETCHING SPRING PILL
         ================================================================= */}
      <div id="step-switch-wrap">
        <div className="step-track" role="tablist" aria-label="Shift Step">
          <div
            id="step-spring-pill"
            ref={stepPillRef}
            className={activeStep >= 1 ? "is-gh2" : undefined}
          />
          {(
            [
              [0, "1 · WHY (GH1)"],
              [1, "2 · WHAT (GH2)"],
              [2, "3 · WORKFLOW"],
            ] as const
          ).map(([stIdx, label]) => (
            <button
              key={stIdx}
              type="button"
              role="tab"
              aria-selected={activeStep === stIdx}
              onClick={() => selectStep(stIdx)}
              className={`step-seg ${
                activeStep === stIdx
                  ? stIdx === 0
                    ? "active-gh1"
                    : "active-gh2"
                  : ""
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* =================================================================
          UNBOXED LOWER-LEFT EDITORIAL CAPTION + DOCS LINK + ACT 3 CTA
         ================================================================= */}
      <section
        id="reading-caption"
        aria-live="polite"
        aria-atomic="true"
      >
        <div key={`${shift}-${activeStep}`}>
          <div className="mask-line mb-1">
            <div
              className={`cap-rise-1 font-v2-mono text-[9.5px] tracking-[0.16em] uppercase ${
                activeStep === 0 ? "text-[#F59E0B]" : "text-[#10B981]"
              }`}
            >
              SHIFT 0{activeShiftDef.id} ·{" "}
              {activeStep === 0
                ? "1 · WHY (GH1)"
                : activeStep === 1
                  ? "2 · WHAT (GH2)"
                  : "3 · WORKFLOW"}
            </div>
          </div>
          <div className="mask-line mb-1.5">
            <h1 className="cap-rise-2 font-v2-display font-semibold uppercase tracking-[0.06em] text-[#F6F2EA] text-[20px] sm:text-[26px] leading-[1.08]">
              {activeCopy.title}
            </h1>
          </div>
          <div className="mask-line mb-2.5">
            <p className="cap-rise-3 font-v2-sans font-light text-[13px] leading-[1.52] text-[#F6F2EA]/85">
              {activeCopy.body}
            </p>
          </div>
          <div className="cap-rise-4 flex flex-wrap items-center gap-5">
            <button
              ref={inspectDocsBtnRef}
              type="button"
              onClick={() => setSpecSheetOpen(true)}
              className="font-v2-mono text-[10px] tracking-[0.1em] uppercase text-[#D8C7A8] hover:text-[#10B981] border-b border-[#D8C7A8]/35 hover:border-[#10B981] pb-0.5 cursor-pointer"
            >
              Inspect full docs ({activeShiftDef.docTopicCount}{" "}
              {activeShiftDef.docTopicCount === 1 ? "topic" : "topics"}) ↗
            </button>

            {shift === 7 && activeStep === 2 && (
              <button
                type="button"
                onClick={onEnterAct3}
                className="btn-hairline-cta font-v2-mono text-[10px] tracking-[0.1em] uppercase !py-0.5"
              >
                <span>Enter Act 3: Workbench</span>
                <span className="cta-arrow text-[#D8C7A8]">→</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* =================================================================
          UNBOXED LOWER-RIGHT MUSEUM METRICS (STEP 3 ONLY, DESKTOP)
         ================================================================= */}
      {activeCopy.metrics && (
        <div id="metric-strip" className="flex items-center gap-5">
          {activeCopy.metrics.map((m, idx) => (
            <React.Fragment key={m.label}>
              {idx > 0 && <div className="w-px h-7 bg-white/[0.16]" />}
              <div className="text-right">
                <div className="font-v2-display text-[16px] font-semibold tracking-[0.06em] text-[#F6F2EA] leading-none tabular-nums">
                  {m.value}
                </div>
                <div className="font-v2-mono text-[8.5px] tracking-[0.14em] uppercase text-[#A1A1AA] mt-1.5">
                  {m.label}
                </div>
              </div>
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Edge Chevron Arrows */}
      <button
        id="edge-prev"
        type="button"
        onClick={() => selectShift(shift - 1)}
        className={`edge-arrow ${shift === 0 ? "opacity-25 pointer-events-none" : ""}`}
        aria-label="Previous Shift"
      >
        ←
      </button>
      <button
        id="edge-next"
        type="button"
        onClick={() => selectShift(shift + 1)}
        className={`edge-arrow ${shift === 7 ? "opacity-25 pointer-events-none" : ""}`}
        aria-label="Next Shift"
      >
        →
      </button>

      {/* On-Demand Official GH2 Documentation Spec Sheet */}
      <ShiftSpecSheet
        open={specSheetOpen}
        shift={activeShiftDef}
        returnFocusRef={inspectDocsBtnRef}
        onClose={() => setSpecSheetOpen(false)}
      />
    </>
  );
}
