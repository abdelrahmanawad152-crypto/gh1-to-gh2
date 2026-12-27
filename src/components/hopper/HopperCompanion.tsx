"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { HelpCircle, Moon } from "lucide-react";
import {
  BEAT_META,
  useOptionalJourneyScroll,
  type BeatId,
} from "@/components/journey/JourneyScrollContext";
import { updatePointerSheen } from "@/lib/gh2-search-client";
import { useMediaQuery } from "@/lib/use-media-query";
import { HopperSprite, type HopperMood } from "./HopperSprite";
import {
  HopperSplashCanvas,
  type HopperSplashHandle,
} from "./HopperSplashCanvas";
import { HopperAskDrawer } from "./HopperAskDrawer";

function BeatIconographySvg({ beat }: { beat: BeatId }) {
  switch (beat) {
    case "ch1-pears":
      return (
        <svg viewBox="0 0 88 26" className="h-[22px] w-[76px] shrink-0" aria-hidden="true">
          <rect x="2" y="4" width="16" height="7" rx="2" fill="none" stroke="#D97706" strokeWidth="1.4" />
          <rect x="2" y="15" width="16" height="7" rx="2" fill="none" stroke="#D97706" strokeWidth="1.4" />
          <path d="M 22 13 L 38 13 M 34 9.5 L 38.5 13 L 34 16.5" fill="none" stroke="#2C3038" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 52 5 C 55 5, 57 8, 58 11.5 C 59.5 16, 57 21.5, 52 21.5 C 47 21.5, 44.5 16, 46 11.5 C 47 8, 49 5, 52 5 Z" fill="#059669" fillOpacity="0.22" stroke="#059669" strokeWidth="1.5" />
          <text x="64" y="16" fontSize="9.5" fontFamily="var(--font-mono)" fill="#141517">
            {"{0}"}
          </text>
        </svg>
      );
    case "ch1-meta":
      return (
        <svg viewBox="0 0 84 26" className="h-[22px] w-[72px] shrink-0" aria-hidden="true">
          <rect x="2" y="4" width="22" height="18" rx="5" fill="#059669" fillOpacity="0.14" stroke="#059669" strokeWidth="1.3" />
          <text x="13" y="16.5" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="var(--font-mono)" fill="#059669">
            #
          </text>
          <path d="M 29 13 L 43 13 M 39.5 9.5 L 43.5 13 L 39.5 16.5" fill="none" stroke="#2C3038" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="53" y1="20" x2="72" y2="7" stroke="#059669" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="53" cy="20" r="2.2" fill="#141517" />
          <path d="M 67 6.5 L 73 6.5 L 71 12" fill="none" stroke="#059669" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "ch1-modifiers":
      return (
        <svg viewBox="0 0 88 26" className="h-[22px] w-[76px] shrink-0" aria-hidden="true">
          <rect x="2" y="7" width="8" height="12" rx="2" fill="none" stroke="#D97706" strokeWidth="1.3" />
          <rect x="13" y="7" width="8" height="12" rx="2" fill="none" stroke="#D97706" strokeWidth="1.3" />
          <rect x="24" y="7" width="8" height="12" rx="2" fill="none" stroke="#D97706" strokeWidth="1.3" />
          <path d="M 36 13 L 49 13 M 45.5 9.5 L 49.5 13 L 45.5 16.5" fill="none" stroke="#2C3038" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="57" cy="13" r="3" fill="#059669" />
          <circle cx="65" cy="13" r="3" fill="#10B981" />
          <circle cx="73" cy="13" r="3" fill="#047857" />
          <rect x="78" y="8" width="7" height="10" rx="2" fill="none" stroke="#141517" strokeWidth="1.4" />
        </svg>
      );
    case "ch1-wireless":
      return (
        <svg viewBox="0 0 88 26" className="h-[22px] w-[76px] shrink-0" aria-hidden="true">
          <circle cx="13" cy="13" r="4" fill="#059669" />
          <path d="M 20 8 A 7 7 0 0 1 20 18 M 24 5.5 A 11 11 0 0 1 24 20.5" fill="none" stroke="#059669" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M 32 13 L 44 13" stroke="#059669" strokeWidth="1.3" strokeDasharray="2.5 2.5" />
          <circle cx="50" cy="13" r="4" fill="none" stroke="#141517" strokeWidth="1.5" />
          <path d="M 65 8 A 6.5 6.5 0 1 1 62 18" fill="none" stroke="#059669" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M 60 15.5 L 61.5 19 L 65.5 17.5" fill="none" stroke="#059669" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "ch2-optics":
      return (
        <svg viewBox="0 0 88 26" className="h-[22px] w-[76px] shrink-0" aria-hidden="true">
          <circle cx="15" cy="13" r="8.5" fill="#059669" fillOpacity="0.14" stroke="#059669" strokeWidth="1.5" />
          <path d="M 15 8 L 15 18 M 10 13 L 20 13" stroke="#059669" strokeWidth="1.2" />
          <path d="M 29 13 L 43 13 M 39.5 9.5 L 43.5 13 L 39.5 16.5" fill="none" stroke="#2C3038" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="49" y="6" width="10" height="14" rx="2.5" fill="#059669" />
          <rect x="61" y="6" width="10" height="14" rx="2.5" fill="#D97706" />
          <rect x="73" y="6" width="10" height="14" rx="2.5" fill="#DC2626" />
        </svg>
      );
    case "ch3-interface":
      return (
        <svg viewBox="0 0 88 26" className="h-[22px] w-[76px] shrink-0" aria-hidden="true">
          <rect x="2" y="5" width="32" height="16" rx="5" fill="#EAE8E1" stroke="#141517" strokeWidth="1.4" />
          <circle cx="10" cy="13" r="2.6" fill="#059669" />
          <circle cx="17" cy="13" r="2.6" fill="#10B981" />
          <line x1="23" y1="13" x2="29" y2="13" stroke="#141517" strokeWidth="1.3" />
          <path d="M 40 13 L 52 13 M 48.5 9.5 L 52.5 13 L 48.5 16.5" fill="none" stroke="#2C3038" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="67" cy="13" r="8.5" fill="#059669" fillOpacity="0.16" stroke="#059669" strokeWidth="1.4" />
          <text x="67" y="16.5" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="var(--font-mono)" fill="#059669">
            ?
          </text>
        </svg>
      );
    case "ch4-bridge":
    case "ch5-sandbox":
      return (
        <svg viewBox="0 0 88 26" className="h-[22px] w-[76px] shrink-0" aria-hidden="true">
          <rect x="2" y="5" width="22" height="16" rx="4" fill="#EAE8E1" stroke="#141517" strokeWidth="1.3" />
          <line x1="30" y1="4" x2="30" y2="22" stroke="#059669" strokeWidth="1.5" strokeDasharray="2 2" />
          <rect x="37" y="5" width="16" height="7" rx="2.5" fill="#059669" fillOpacity="0.25" stroke="#059669" strokeWidth="1.2" />
          <rect x="37" y="14" width="16" height="7" rx="2.5" fill="#059669" fillOpacity="0.25" stroke="#059669" strokeWidth="1.2" />
          <path d="M 55 9 C 61 9, 61 17, 67 17" fill="none" stroke="#2C3038" strokeWidth="1.3" />
          <rect x="68" y="8" width="17" height="12" rx="3" fill="#141517" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 74 26" className="h-[22px] w-[64px] shrink-0" aria-hidden="true">
          <rect x="2" y="6" width="18" height="14" rx="4" fill="none" stroke="#D97706" strokeWidth="1.4" />
          <text x="11" y="16" textAnchor="middle" fontSize="8.5" fontFamily="var(--font-mono)" fill="#D97706">
            GH1
          </text>
          <path d="M 24 13 L 38 13 M 34.5 9.5 L 38.5 13 L 34.5 16.5" fill="none" stroke="#2C3038" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 50 5 C 53 5, 55 8, 56 11.5 C 57.5 16, 55 21.5, 50 21.5 C 45 21.5, 42.5 16, 44 11.5 C 45 8, 47 5, 50 5 Z" fill="#059669" fillOpacity="0.22" stroke="#059669" strokeWidth="1.5" />
          <text x="64" y="16" fontSize="8.5" fontFamily="var(--font-mono)" fill="#059669">
            2
          </text>
        </svg>
      );
  }
}

type PointSource = { x: number; y: number } | (() => { x: number; y: number });

function resolvePoint(src: PointSource): { x: number; y: number } {
  return typeof src === "function" ? src() : src;
}

export function HopperCompanion({ standalone = false }: { standalone?: boolean }) {
  const journey = useOptionalJourneyScroll();
  const pathname = usePathname();
  const isMobile = useMediaQuery("(max-width: 767px)");
  const isMobileRef = useRef(isMobile);
  useEffect(() => {
    isMobileRef.current = isMobile;
  }, [isMobile]);

  const [standaloneNap, setStandaloneNap] = useState(false);
  const [standaloneDrawerOpen, setStandaloneDrawerOpen] = useState(false);
  const [standalonePending, setStandalonePending] = useState<string | null>(null);
  const [standaloneContextLabel, setStandaloneContextLabel] = useState("GH2 Reference");

  const activeBeat: BeatId = journey
    ? journey.activeBeat
    : pathname.startsWith("/sandbox")
    ? "ch5-sandbox"
    : "ch0-hero";
  const isHomeRoute = pathname === "/";
  const drawerOpen = journey ? journey.askDrawerOpen : standaloneDrawerOpen;
  const hasDepartedHero = journey ? journey.hasDepartedHero : true;
  const hopperScrollMode = journey ? journey.hopperScrollMode : "iconography";
  const hopperNapping = journey ? journey.hopperNapping : standaloneNap;

  const setHopperNapping = journey ? journey.setHopperNapping : setStandaloneNap;
  const openAskHopper = useCallback(
    (q?: string) => {
      if (journey) {
        journey.openAskHopper(q);
      } else {
        setStandaloneNap(false);
        setStandaloneDrawerOpen(true);
        if (q) setStandalonePending(q);
      }
    },
    [journey]
  );

  const toggleAskHopper = useCallback(() => {
    if (journey) {
      journey.toggleAskHopper();
    } else {
      setStandaloneNap(false);
      setStandaloneDrawerOpen((prev) => !prev);
    }
  }, [journey]);

  const splashRef = useRef<HopperSplashHandle | null>(null);
  const spriteBoxRef = useRef<HTMLDivElement | null>(null);
  const velocityRef = useRef<{ vx: number; vy: number }>({ vx: 0, vy: 0 });
  const prevDepartedRef = useRef<boolean>(standalone);
  const prevBeatRef = useRef<BeatId>(activeBeat);
  const posRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastElRef = useRef<HTMLDivElement | null>(null);
  const lastAppliedRef = useRef<{
    x: number;
    y: number;
    offPointer: boolean;
    offVisual: boolean;
    init: boolean;
  }>({ x: 0, y: 0, offPointer: false, offVisual: false, init: false });
  const flightRafRef = useRef<number>(0);
  const moodResetTimerRef = useRef<number>(0);

  const [mood, setMood] = useState<HopperMood>("idle");
  const [hovered, setHovered] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);

  const getDockOrigin = useCallback(() => {
    if (typeof window === "undefined") return { x: 24, y: 24 };
    return {
      x: window.innerWidth - 76,
      y: window.innerHeight - 72,
    };
  }, []);

  const getWelcomePerchEl = journey?.getWelcomePerchEl;
  const getPerchOrigin = useCallback(() => {
    const perch = getWelcomePerchEl?.();
    if (!perch) return getDockOrigin();
    const rect = perch.getBoundingClientRect();
    return {
      x: rect.left + rect.width * 0.5 - 26,
      y: rect.top + rect.height * 0.5 - 28,
    };
  }, [getDockOrigin, getWelcomePerchEl]);

  const applySpritePosition = useCallback((x: number, y: number) => {
    posRef.current = { x, y };
    const el = spriteBoxRef.current;
    if (!el) return;

    const elChanged = lastElRef.current !== el;
    if (elChanged) {
      lastElRef.current = el;
    }

    const last = lastAppliedRef.current;
    const posMoved =
      !last.init ||
      elChanged ||
      Math.abs(x - last.x) >= 0.25 ||
      Math.abs(y - last.y) >= 0.25;

    if (posMoved) {
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      last.x = x;
      last.y = y;
    }

    if (typeof window !== "undefined") {
      const offPointer = y > window.innerHeight + 32 || y < -72;
      const offVisual = y > window.innerHeight + 64 || y < -96;
      if (!last.init || elChanged || offPointer !== last.offPointer) {
        el.style.pointerEvents = offPointer ? "none" : "auto";
        last.offPointer = offPointer;
      }
      if (!last.init || elChanged || offVisual !== last.offVisual) {
        el.style.opacity = offVisual ? "0" : "1";
        last.offVisual = offVisual;
      }
    }

    last.init = true;
  }, []);

  const runParabolicFlight = useCallback(
    (
      fromSource: PointSource,
      toSource: PointSource,
      arcHeight: number,
      splashOnLand: boolean,
      landingMood: HopperMood = "idle"
    ) => {
      if (flightRafRef.current) {
        window.cancelAnimationFrame(flightRafRef.current);
      }
      if (moodResetTimerRef.current) {
        window.clearTimeout(moodResetTimerRef.current);
        moodResetTimerRef.current = 0;
      }

      const reduced =
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) {
        const end = resolvePoint(toSource);
        applySpritePosition(end.x, end.y);
        velocityRef.current = { vx: 0, vy: 0 };
        flightRafRef.current = window.requestAnimationFrame(() => {
          flightRafRef.current = 0;
          setMood(landingMood);
          if (landingMood === "boop") {
            moodResetTimerRef.current = window.setTimeout(() => setMood("idle"), 650);
          }
        });
        return;
      }

      const crouchMs = 120;
      const leapMs = 460;
      const startTime = performance.now();
      let takeoffOrigin = resolvePoint(fromSource);
      let lastX = takeoffOrigin.x;
      let lastY = takeoffOrigin.y;
      let crouchStarted = false;
      let leaped = false;

      const step = (now: number) => {
        const elapsed = now - startTime;

        if (elapsed < crouchMs) {
          if (!crouchStarted) {
            crouchStarted = true;
            setMood("crouch");
          }
          const curFrom = resolvePoint(fromSource);
          applySpritePosition(curFrom.x, curFrom.y);
          velocityRef.current = { vx: 0, vy: 2.5 };
          flightRafRef.current = window.requestAnimationFrame(step);
          return;
        }

        if (!leaped) {
          leaped = true;
          takeoffOrigin = resolvePoint(fromSource);
          lastX = takeoffOrigin.x;
          lastY = takeoffOrigin.y;
          setMood("leap");
          splashRef.current?.triggerSplash(
            takeoffOrigin.x + 26,
            takeoffOrigin.y + 44,
            "leap"
          );
        }

        const curTo = resolvePoint(toSource);
        const t = Math.min(1, (elapsed - crouchMs) / leapMs);
        const eased = 1 - Math.pow(1 - t, 3);
        const x = takeoffOrigin.x + (curTo.x - takeoffOrigin.x) * eased;
        const linearY = takeoffOrigin.y + (curTo.y - takeoffOrigin.y) * eased;
        const arcOffset = Math.sin(t * Math.PI) * arcHeight;
        const y = linearY - arcOffset;

        velocityRef.current = { vx: (x - lastX) * 0.8, vy: (y - lastY) * 0.8 };
        lastX = x;
        lastY = y;
        applySpritePosition(x, y);

        if (t < 1) {
          flightRafRef.current = window.requestAnimationFrame(step);
        } else {
          velocityRef.current = { vx: 0, vy: 0 };
          setMood(landingMood);
          flightRafRef.current = 0;
          if (splashOnLand) {
            splashRef.current?.triggerSplash(curTo.x + 26, curTo.y + 44, "land");
          }
          if (landingMood === "boop") {
            moodResetTimerRef.current = window.setTimeout(() => setMood("idle"), 650);
          }
        }
      };

      flightRafRef.current = window.requestAnimationFrame(step);
    },
    [applySpritePosition]
  );

  // Listen for global ask-hopper (standalone routes), hopper-cheer, and perch actions
  useEffect(() => {
    const onStandaloneAsk = (e: Event) => {
      if (journey) return;
      const custom = e as CustomEvent<{ question?: string; contextLabel?: string }>;
      if (custom.detail?.contextLabel) {
        setStandaloneContextLabel(custom.detail.contextLabel);
      }
      openAskHopper(custom.detail?.question);
    };

    const onCheer = (e: Event) => {
      const custom = e as CustomEvent<{ message?: string }>;
      setHopperNapping(false);
      setToastText(custom.detail?.message ?? "Mission Cleared! 🍐");
      window.setTimeout(() => setToastText(null), 2200);
      if (isMobileRef.current) return;
      setMood("boop");
      const getActiveOrigin = () => (hasDepartedHero ? getDockOrigin() : getPerchOrigin());
      const target = getActiveOrigin();
      splashRef.current?.triggerSplash(target.x + 26, target.y + 44, "boop");
      runParabolicFlight(getActiveOrigin, getActiveOrigin, 46, true, "boop");
    };

    const onPerchAction = (e: Event) => {
      if (isMobileRef.current) return;
      const custom = e as CustomEvent<{ action?: "boop" | "trick" }>;
      const action = custom.detail?.action;
      if (!action) return;
      setHopperNapping(false);
      const getActiveOrigin = () => (hasDepartedHero ? getDockOrigin() : getPerchOrigin());
      const p = getActiveOrigin();
      if (action === "boop") {
        splashRef.current?.triggerSplash(p.x + 26, p.y + 44, "boop");
        runParabolicFlight(getActiveOrigin, getActiveOrigin, 44, true, "boop");
      } else if (action === "trick") {
        runParabolicFlight(getActiveOrigin, getActiveOrigin, 24, true, "boop");
      }
    };

    window.addEventListener("gh2:ask-hopper", onStandaloneAsk);
    window.addEventListener("gh2:hopper-cheer", onCheer);
    window.addEventListener("gh2:hopper-perch-action", onPerchAction);
    return () => {
      window.removeEventListener("gh2:ask-hopper", onStandaloneAsk);
      window.removeEventListener("gh2:hopper-cheer", onCheer);
      window.removeEventListener("gh2:hopper-perch-action", onPerchAction);
    };
  }, [
    getDockOrigin,
    getPerchOrigin,
    hasDepartedHero,
    journey,
    openAskHopper,
    runParabolicFlight,
    setHopperNapping,
  ]);

  // Synchronize perch/dock placement and trigger parabolic leap on departure
  useEffect(() => {
    if (isMobile || hopperNapping) {
      if (flightRafRef.current) {
        window.cancelAnimationFrame(flightRafRef.current);
        flightRafRef.current = 0;
      }
      return;
    }

    const prevDeparted = prevDepartedRef.current;
    prevDepartedRef.current = hasDepartedHero;

    if (prevDeparted !== hasDepartedHero) {
      if (hasDepartedHero) {
        runParabolicFlight(getPerchOrigin, getDockOrigin, 118, true);
      } else {
        runParabolicFlight(getDockOrigin, getPerchOrigin, 118, true);
      }
      return;
    }

    if (!flightRafRef.current) {
      const target = hasDepartedHero ? getDockOrigin() : getPerchOrigin();
      applySpritePosition(target.x, target.y);
    }
  }, [
    applySpritePosition,
    getDockOrigin,
    getPerchOrigin,
    hasDepartedHero,
    hopperNapping,
    isMobile,
    runParabolicFlight,
  ]);

  const subscribeScroll = journey?.subscribeScroll;

  useEffect(() => {
    if (isMobile) return;
    const syncPos = () => {
      if (flightRafRef.current || hopperNapping) return;
      const target = hasDepartedHero ? getDockOrigin() : getPerchOrigin();
      applySpritePosition(target.x, target.y);
    };

    syncPos();
    const unsubScroll =
      !hasDepartedHero && subscribeScroll ? subscribeScroll(syncPos) : undefined;
    if (!hasDepartedHero && !subscribeScroll) {
      window.addEventListener("scroll", syncPos, { passive: true });
    }
    window.addEventListener("resize", syncPos, { passive: true });
    return () => {
      unsubScroll?.();
      if (!hasDepartedHero && !subscribeScroll) {
        window.removeEventListener("scroll", syncPos);
      }
      window.removeEventListener("resize", syncPos);
    };
  }, [
    applySpritePosition,
    getDockOrigin,
    getPerchOrigin,
    hasDepartedHero,
    hopperNapping,
    isMobile,
    subscribeScroll,
  ]);

  useEffect(() => {
    const prev = prevBeatRef.current;
    prevBeatRef.current = activeBeat;
    if (isMobile || !journey || !hasDepartedHero || hopperNapping || prev === activeBeat) return;
    if (flightRafRef.current) return;

    const dock = getDockOrigin();
    runParabolicFlight(dock, dock, 28, true);
  }, [activeBeat, getDockOrigin, hasDepartedHero, hopperNapping, isMobile, journey, runParabolicFlight]);

  useEffect(() => {
    return () => {
      if (flightRafRef.current) {
        window.cancelAnimationFrame(flightRafRef.current);
      }
      if (moodResetTimerRef.current) {
        window.clearTimeout(moodResetTimerRef.current);
      }
    };
  }, []);

  const handleBoop = () => {
    const current = posRef.current;
    setMood("boop");
    setToastText("Boop! 🍐");
    splashRef.current?.triggerSplash(current.x + 26, current.y + 44, "boop");
    window.setTimeout(() => setMood("idle"), 620);
    window.setTimeout(() => setToastText(null), 1100);
  };

  const beatMeta = BEAT_META[activeBeat];
  const standaloneTag = pathname.startsWith("/sandbox")
    ? "GH2 Sandbox"
    : pathname.startsWith("/rosetta")
    ? "Rosetta Matrix"
    : pathname.startsWith("/docs")
    ? "GH2 Docs"
    : "GH2 Companion";

  const mobileDockButton = (
    <div className="fixed bottom-4 right-4 z-40 md:hidden">
      {toastText && (
        <div className="tabular-mono pointer-events-none absolute -top-9 right-0 whitespace-nowrap rounded-full bg-[#059669] px-2.5 py-0.5 text-[10px] font-semibold text-white shadow-sm">
          {toastText}
        </div>
      )}
      <button
        type="button"
        onClick={toggleAskHopper}
        aria-label="Ask Hopper — open Grasshopper 2 AI tutor"
        className="flex h-12 w-12 items-center justify-center rounded-full border border-white/80 bg-gradient-to-br from-[#10B981] via-[#059669] to-[#047857] text-white shadow-[0_12px_28px_-6px_rgba(5,150,105,0.55),inset_1px_1px_0_rgba(255,255,255,0.65)] active:scale-95 transition-transform"
      >
        <svg viewBox="0 0 28 28" className="h-6 w-6" aria-hidden="true">
          <path
            d="M 14 4.2 C 16.4 4.2, 18 6.8, 19 10 C 20.3 14.3, 21.4 16.8, 20.2 20.3 C 19.1 23.2, 16.8 24.4, 14 24.4 C 11.2 24.4, 8.9 23.2, 7.8 20.3 C 6.6 16.8, 7.7 14.3, 9 10 C 10 6.8, 11.6 4.2, 14 4.2 Z"
            fill="rgba(255,255,255,0.24)"
            stroke="#FFFFFF"
            strokeWidth="1.8"
          />
          <circle cx="11.6" cy="15.4" r="1.4" fill="#FFFFFF" />
          <circle cx="16.4" cy="15.4" r="1.4" fill="#FFFFFF" />
          <path
            d="M 11.4 6.2 Q 9.5 3.6 7.8 3.1 M 16.6 6.2 Q 18.5 3.6 20.2 3.1"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  );

  if (hopperNapping) {
    return (
      <>
        <div className="hidden md:block">
          <HopperSplashCanvas ref={splashRef} />
          <div className="fixed bottom-5 right-6 z-40">
            <button
              type="button"
              onClick={() => setHopperNapping(false)}
              onPointerMove={updatePointerSheen}
              className="liquid-glass-pill liquid-glass-sheen flex h-9 items-center gap-2 px-3.5 text-xs font-medium text-[#52555C] hover:text-[#141517]"
            >
              <Moon className="h-3.5 w-3.5 text-[#059669]" />
              <span>Zzz · Wake Hopper</span>
            </button>
          </div>
        </div>
        <HopperAskDrawer
          standaloneOpen={standaloneDrawerOpen}
          onStandaloneClose={() => setStandaloneDrawerOpen(false)}
          standalonePendingQuestion={standalonePending}
          onClearStandalonePending={() => setStandalonePending(null)}
          standaloneContextLabel={standaloneContextLabel}
        />
        {mobileDockButton}
      </>
    );
  }

  return (
    <>
      <HopperAskDrawer
        standaloneOpen={standaloneDrawerOpen}
        onStandaloneClose={() => setStandaloneDrawerOpen(false)}
        standalonePendingQuestion={standalonePending}
        onClearStandalonePending={() => setStandalonePending(null)}
        standaloneContextLabel={standaloneContextLabel}
      />

      {mobileDockButton}

      <div className="hidden md:block">
        <HopperSplashCanvas ref={splashRef} />

        {hasDepartedHero && !drawerOpen && (
          <div className="group/pill fixed bottom-5 right-24 z-40 flex flex-col items-end gap-2">
            {hopperScrollMode === "tutor-hints" && journey && (
              <button
                type="button"
                onClick={() => openAskHopper(beatMeta.suggestedQuestions[0])}
                onPointerMove={updatePointerSheen}
                title={beatMeta.tutorHint}
                className="liquid-glass-pill liquid-glass-sheen flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium text-[#141517] max-w-[290px] hover:text-[#047857]"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#059669]/15 font-mono text-[10px] font-bold text-[#047857]"
                >
                  ?
                </span>
                <span className="truncate">
                  Ask: {beatMeta.suggestedQuestions[0]}
                </span>
              </button>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setHopperNapping(true)}
                title="Let Hopper nap (Zzz)"
                aria-label="Toggle Hopper nap mode"
                onPointerMove={updatePointerSheen}
                className={`liquid-glass-pill liquid-glass-sheen flex h-8 items-center gap-1 font-mono text-[10px] font-medium text-[#52555C] hover:text-[#141517] transition-all duration-200 ${
                  isHomeRoute
                    ? "px-2.5"
                    : "max-w-0 overflow-hidden px-0 opacity-0 pointer-events-none group-hover/pill:max-w-[56px] group-hover/pill:px-2.5 group-hover/pill:opacity-100 group-hover/pill:pointer-events-auto group-focus-within/pill:max-w-[56px] group-focus-within/pill:px-2.5 group-focus-within/pill:opacity-100 group-focus-within/pill:pointer-events-auto"
                }`}
              >
                <span>Zzz</span>
              </button>

              <div
                onPointerMove={updatePointerSheen}
                className={`liquid-glass-pill liquid-glass-sheen flex h-[42px] items-center transition-all duration-200 ${
                  isHomeRoute ? "gap-2 pl-2.5 pr-1.5" : "gap-0 px-1.5 group-hover/pill:gap-2 group-hover/pill:pl-2.5 group-hover/pill:pr-1.5 group-focus-within/pill:gap-2 group-focus-within/pill:pl-2.5 group-focus-within/pill:pr-1.5"
                }`}
              >
                <div
                  className={`flex items-center gap-2 overflow-hidden transition-[max-width,opacity] duration-200 ease-out ${
                    isHomeRoute
                      ? "max-w-[260px] opacity-100"
                      : "max-w-0 opacity-0 group-hover/pill:max-w-[260px] group-hover/pill:opacity-100 group-focus-within/pill:max-w-[260px] group-focus-within/pill:opacity-100"
                  }`}
                >
                  <BeatIconographySvg beat={activeBeat} />
                  <span className="whitespace-nowrap text-xs font-semibold tracking-tight text-[#141517]">
                    {journey ? beatMeta.microTag : standaloneTag}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openAskHopper()}
                  aria-label="Ask Hopper about this section"
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#059669]/12 text-[#059669] hover:bg-[#059669] hover:text-white transition-colors"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Physical Blown-Emerald Hopper Character */}
        <div
          ref={spriteBoxRef}
          className="fixed left-0 top-0 z-40"
          style={{ willChange: "transform" }}
        >
          {toastText && (
            <div className="tabular-mono pointer-events-none absolute -top-7 right-0 whitespace-nowrap rounded-full bg-[#059669] px-2.5 py-0.5 text-[10px] font-semibold text-white shadow-sm">
              {toastText}
            </div>
          )}
          <button
            type="button"
            onClick={toggleAskHopper}
            onDoubleClick={(e) => {
              e.preventDefault();
              handleBoop();
            }}
            onMouseEnter={() => {
              setHovered(true);
              const c = posRef.current;
              splashRef.current?.triggerSplash(c.x + 26, c.y + 44, "leap");
            }}
            onMouseLeave={() => setHovered(false)}
            aria-label="Hopper — click to ask Grasshopper 2 tutor, double-click to boop"
            className="group relative flex h-[48px] w-[52px] cursor-pointer items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
          >
            <HopperSprite mood={mood} velocityRef={velocityRef} hovered={hovered} />
          </button>
        </div>
      </div>
    </>
  );
}
