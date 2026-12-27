"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  DEFAULT_PAVILION_PARAMS,
  DISPLAY_RULE_PRESETS,
  type PavilionParams,
} from "@/lib/display-rules";
import type {
  EdgeHighlightMode,
  RhinoViewportHandle,
  ShadingMode,
} from "@/components/viewport/RhinoDaylightViewport";

export type BeatId =
  | "ch0-hero"
  | "ch1-pears"
  | "ch1-meta"
  | "ch1-modifiers"
  | "ch1-wireless"
  | "ch2-optics"
  | "ch3-interface"
  | "ch4-bridge"
  | "ch5-sandbox";

export type HopperScrollMode = "iconography" | "tutor-hints";

export type BeatProgressMap = Record<BeatId, number>;

export interface ScrollMetricsSnapshot {
  scrollY: number;
  scrollProgress: number;
  beatProgress: BeatProgressMap;
  activeBeat: BeatId;
}

export type ScrollSubscriber = (snapshot: ScrollMetricsSnapshot) => void;

export interface Chapter2SceneState {
  twistDeg: number;
  displayRules: string;
  edgeHighlight: EdgeHighlightMode;
}

export interface Chapter5SceneState {
  params: PavilionParams;
  displayRules: string;
  shadingMode: ShadingMode;
  wheelZoomEnabled: boolean;
  viewportPaused?: boolean;
}

const INITIAL_PROGRESS: BeatProgressMap = {
  "ch0-hero": 0,
  "ch1-pears": 0,
  "ch1-meta": 0,
  "ch1-modifiers": 0,
  "ch1-wireless": 0,
  "ch2-optics": 0,
  "ch3-interface": 0,
  "ch4-bridge": 0,
  "ch5-sandbox": 0,
};

const BEAT_ORDER: BeatId[] = [
  "ch0-hero",
  "ch1-pears",
  "ch1-meta",
  "ch1-modifiers",
  "ch1-wireless",
  "ch2-optics",
  "ch3-interface",
  "ch4-bridge",
  "ch5-sandbox",
];

export function beatToChapter(beat: BeatId): 0 | 1 | 2 | 3 | 4 | 5 {
  if (beat === "ch0-hero") return 0;
  if (beat.startsWith("ch1-")) return 1;
  if (beat === "ch2-optics") return 2;
  if (beat === "ch3-interface") return 3;
  if (beat === "ch4-bridge") return 4;
  return 5;
}

export const BEAT_META: Record<
  BeatId,
  {
    code: string;
    label: string;
    microTag: string;
    tutorHint: string;
    suggestedQuestions: string[];
  }
> = {
  "ch0-hero": {
    code: "00",
    label: "Landing & Hopper",
    microTag: "Meet Hopper",
    tutorHint: "Scroll past the perch to watch Hopper leap into Chapter 1.",
    suggestedQuestions: [
      "What is a Pear in Grasshopper 2?",
      "Why do GH1 parallel trees break?",
      "How does GH2 handle Clean Tree?",
    ],
  },
  "ch1-pears": {
    code: "01.1",
    label: "Pears, Twigs & Sites",
    microTag: "Atomic Pears",
    tutorHint: "Each Pear wraps Value + Meta Data + Null Flag at Site {path}[index].",
    suggestedQuestions: [
      "Explain Pear, Twig, and Site in GH2",
      "What replaced UserDictionary hacks?",
      "How does Dispatch Meta Data work?",
    ],
  },
  "ch1-meta": {
    code: "01.2",
    label: "Meta Data & #",
    microTag: "# Transformable",
    tutorHint: "Append # to keys so geometric transforms update attached vectors/planes.",
    suggestedQuestions: [
      "Why does # at the end of a meta key matter?",
      "How do Strong vs Weak Meta Data Modifiers differ?",
      "How do I do math on metadata values?",
    ],
  },
  "ch1-modifiers": {
    code: "01.3",
    label: "13 Pin Modifiers",
    microTag: "Fixed Pin Order",
    tutorHint: "Pin modifiers run in strict order: Remove Nulls before Empty, Trim before Graft.",
    suggestedQuestions: [
      "What are the 13 built-in Pin Modifiers?",
      "What replaces Reparameterize and Unit Vector?",
      "What order do Pin Modifiers execute in?",
    ],
  },
  "ch1-wireless": {
    code: "01.4",
    label: "Shout & Native Loops",
    microTag: "Wireless & Loops",
    tutorHint: "Split wires into global Shout → Listen channels or use Loop Repeats clusters.",
    suggestedQuestions: [
      "How do Shout and Listen work in GH2?",
      "How do native Looping Clusters replace Anemone?",
      "Can Pin Modifiers read Shout objects?",
    ],
  },
  "ch2-optics": {
    code: "02",
    label: "3D Optics & Rules",
    microTag: "3D Optics & Rules",
    tutorHint: "Drag the crystal Optical Pear Scope across slabs or louvers to inspect live Pear meta.",
    suggestedQuestions: [
      "How do Display Rules work in GH2?",
      "Explain Viewport Display Override hierarchy",
      "What is a Constraint System?",
    ],
  },
  "ch3-interface": {
    code: "03",
    label: "New GH2 Interface",
    microTag: "GH2 Interface",
    tutorHint: "Zoom closer for controls, split Panel/Value/Text Input, and toggle Pick Pears in code.",
    suggestedQuestions: [
      "How do Panel, Value, and Text Input differ?",
      "Explain Script-Mode vs SDK-Mode and Pick Pears",
      "How do GH1 and GH2 work side-by-side in Rhino 9?",
    ],
  },
  "ch4-bridge": {
    code: "04",
    label: "Split-Screen Bridge",
    microTag: "50/50 Bridge",
    tutorHint: "11 legacy GH1 nodes condense cleanly into 4 native GH2 capsules.",
    suggestedQuestions: [
      "Why does GH2 need far fewer nodes than GH1?",
      "How does Shout replace hidden relays?",
      "How does Display Rules replace Custom Preview?",
    ],
  },
  "ch5-sandbox": {
    code: "05",
    label: "Full GH2 Sandbox",
    microTag: "GH2 Sandbox",
    tutorHint: "Snip wires into Shout, toggle Pin Modifier pips, and complete the 3 Refactor Missions.",
    suggestedQuestions: [
      "How do Pin Modifiers order Clean, Reverse, and Graft?",
      "What Display Rule syntax hides floors below 4?",
      "How does .ghdata bridge GH1 and GH2 in Rhino 9?",
    ],
  },
};

export function clamp01(val: number): number {
  return Math.max(0, Math.min(1, val));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Maps a raw 0..1 sticky runway scroll progress into a calm eased animation progress (0..1)
 * that completes around 56% scroll, leaving 56%..100% as an unhurried reading plateau.
 */
export function plateauEase(progress: number, start = 0.08, settle = 0.56): number {
  return smoothstep(start, settle, progress);
}

interface JourneyScrollContextValue {
  activeBeat: BeatId;
  hasDepartedHero: boolean;
  scrollMetricsRef: React.RefObject<ScrollMetricsSnapshot>;
  getScrollMetrics: () => ScrollMetricsSnapshot;
  subscribeScroll: (listener: ScrollSubscriber) => () => void;
  welcomePerchRef: React.RefObject<HTMLDivElement | null>;
  getWelcomePerchEl: () => HTMLDivElement | null;
  registerBeat: (id: BeatId, el: HTMLElement | null) => void;
  scrollToTarget: (target: string | BeatId) => void;
  hopperScrollMode: HopperScrollMode;
  setHopperScrollMode: (mode: HopperScrollMode) => void;
  hopperNapping: boolean;
  setHopperNapping: (napping: boolean) => void;
  askDrawerOpen: boolean;
  pendingQuestion: string | null;
  clearPendingQuestion: () => void;
  openAskHopper: (presetQuestion?: string) => void;
  closeAskHopper: () => void;
  toggleAskHopper: () => void;
  activeDisplayRule: string;
  setActiveDisplayRule: (ruleLabel: string) => void;
  sharedViewportRef: React.RefObject<RhinoViewportHandle | null>;
  ch2Scene: Chapter2SceneState;
  updateCh2Scene: (patch: Partial<Chapter2SceneState>) => void;
  ch5Scene: Chapter5SceneState;
  updateCh5Scene: (patch: Partial<Chapter5SceneState>) => void;
}

const JourneyScrollContext = createContext<JourneyScrollContextValue | null>(null);

export function JourneyScrollProvider({ children }: { children: React.ReactNode }) {
  // Discrete React state — updates ONLY when beat or departure threshold flips
  const [activeBeat, setActiveBeat] = useState<BeatId>("ch0-hero");
  const [hasDepartedHero, setHasDepartedHero] = useState(false);

  const [hopperScrollMode, setHopperScrollMode] = useState<HopperScrollMode>("iconography");
  const [hopperNapping, setHopperNapping] = useState(false);
  const [askDrawerOpen, setAskDrawerOpen] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const [activeDisplayRule, setActiveDisplayRule] = useState("Default Daylight");

  const [ch2Scene, setCh2Scene] = useState<Chapter2SceneState>({
    twistDeg: DEFAULT_PAVILION_PARAMS.twistDeg,
    displayRules: DISPLAY_RULE_PRESETS[0].rules,
    edgeHighlight: "all",
  });

  const [ch5Scene, setCh5Scene] = useState<Chapter5SceneState>({
    params: DEFAULT_PAVILION_PARAMS,
    displayRules: DISPLAY_RULE_PRESETS[0].rules,
    shadingMode: "shaded",
    wheelZoomEnabled: false,
    viewportPaused: false,
  });

  const activeBeatRef = useRef<BeatId>("ch0-hero");
  const hasDepartedRef = useRef(false);
  const departOverrideUntilRef = useRef<number>(0);
  const lastScrollPStrRef = useRef<string>("");

  // Continuous scroll telemetry in mutable ref (zero per-frame React re-renders)
  const scrollMetricsRef = useRef<ScrollMetricsSnapshot>({
    scrollY: 0,
    scrollProgress: 0,
    beatProgress: { ...INITIAL_PROGRESS },
    activeBeat: "ch0-hero",
  });
  const scrollSubscribersRef = useRef<Set<ScrollSubscriber>>(new Set());

  const welcomePerchRef = useRef<HTMLDivElement | null>(null);
  const getWelcomePerchEl = useCallback(() => welcomePerchRef.current, []);
  const beatElementsRef = useRef<Map<BeatId, HTMLElement>>(new Map());
  const sharedViewportRef = useRef<RhinoViewportHandle | null>(null);

  const getScrollMetrics = useCallback(() => scrollMetricsRef.current, []);

  const subscribeScroll = useCallback((listener: ScrollSubscriber) => {
    scrollSubscribersRef.current.add(listener);
    listener(scrollMetricsRef.current);
    return () => {
      scrollSubscribersRef.current.delete(listener);
    };
  }, []);

  const updateCh2Scene = useCallback((patch: Partial<Chapter2SceneState>) => {
    setCh2Scene((prev) => {
      const nextTwist = patch.twistDeg ?? prev.twistDeg;
      const nextRules = patch.displayRules ?? prev.displayRules;
      const nextEdge = patch.edgeHighlight ?? prev.edgeHighlight;
      if (
        nextTwist === prev.twistDeg &&
        nextRules === prev.displayRules &&
        nextEdge === prev.edgeHighlight
      ) {
        return prev;
      }
      return {
        twistDeg: nextTwist,
        displayRules: nextRules,
        edgeHighlight: nextEdge,
      };
    });
  }, []);

  const updateCh5Scene = useCallback((patch: Partial<Chapter5SceneState>) => {
    setCh5Scene((prev) => {
      const nextParams = patch.params ?? prev.params;
      const nextRules = patch.displayRules ?? prev.displayRules;
      const nextShading = patch.shadingMode ?? prev.shadingMode;
      const nextZoom = patch.wheelZoomEnabled ?? prev.wheelZoomEnabled;
      const nextPaused = patch.viewportPaused ?? prev.viewportPaused;
      const sameParams =
        JSON.stringify(nextParams) === JSON.stringify(prev.params);
      if (
        sameParams &&
        nextRules === prev.displayRules &&
        nextShading === prev.shadingMode &&
        nextZoom === prev.wheelZoomEnabled &&
        nextPaused === prev.viewportPaused
      ) {
        return prev;
      }
      return {
        params: nextParams,
        displayRules: nextRules,
        shadingMode: nextShading,
        wheelZoomEnabled: nextZoom,
        viewportPaused: nextPaused,
      };
    });
  }, []);

  const registerBeat = useCallback((id: BeatId, el: HTMLElement | null) => {
    if (el) {
      beatElementsRef.current.set(id, el);
    } else {
      beatElementsRef.current.delete(id);
    }
  }, []);

  const updateScrollMetrics = useCallback(() => {
    if (typeof window === "undefined") return;

    const y = window.scrollY || window.pageYOffset || 0;
    const vh = Math.max(1, window.innerHeight);
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - vh
    );
    const nextScrollProgress = clamp01(y / maxScroll);
    const triggerLine = vh * 0.42;
    const hysteresis = Math.round(Math.max(36, vh * 0.05));

    const rects = new Map<BeatId, DOMRect>();
    for (const id of BEAT_ORDER) {
      const el = beatElementsRef.current.get(id);
      if (el) {
        rects.set(id, el.getBoundingClientRect());
      }
    }

    const metrics = scrollMetricsRef.current;

    for (const id of BEAT_ORDER) {
      const el = beatElementsRef.current.get(id);
      const rect = rects.get(id);
      if (!el || !rect) continue;

      if (id === "ch0-hero") {
        metrics.beatProgress[id] = clamp01(y / Math.max(1, el.offsetHeight * 0.65));
      } else if (id === "ch1-pears" || id === "ch1-meta") {
        metrics.beatProgress[id] = clamp01(
          (vh * 0.85 - rect.top) / Math.max(1, rect.height + vh * 0.35)
        );
      } else if (id === "ch3-interface") {
        metrics.beatProgress[id] = clamp01(
          (vh * 0.65 - rect.top) / Math.max(1, rect.height)
        );
      } else if (id === "ch5-sandbox") {
        metrics.beatProgress[id] = clamp01(
          (vh - rect.top) / Math.max(1, rect.height)
        );
      } else if (window.innerWidth < 1024 || rect.height <= vh * 1.15) {
        metrics.beatProgress[id] = clamp01(
          (vh * 0.78 - rect.top) / Math.max(1, rect.height + vh * 0.25)
        );
      } else {
        const travel = Math.max(1, rect.height - vh);
        metrics.beatProgress[id] = clamp01(-rect.top / travel);
      }
    }

    let nextActive: BeatId = activeBeatRef.current;
    if (y <= 4) {
      nextActive = "ch0-hero";
    } else {
      let rawIdx = 0;
      for (let i = 0; i < BEAT_ORDER.length; i++) {
        const r = rects.get(BEAT_ORDER[i]);
        if (r && r.top <= triggerLine) {
          rawIdx = i;
        }
      }

      const prevIdxRaw = BEAT_ORDER.indexOf(activeBeatRef.current);
      const prevIdx = prevIdxRaw === -1 ? 0 : prevIdxRaw;

      if (rawIdx > prevIdx) {
        if (nextScrollProgress >= 0.995) {
          nextActive = BEAT_ORDER[rawIdx];
        } else {
          for (let i = rawIdx; i > prevIdx; i--) {
            const r = rects.get(BEAT_ORDER[i]);
            if (r && r.top <= triggerLine - hysteresis) {
              nextActive = BEAT_ORDER[i];
              break;
            }
          }
        }
      } else if (rawIdx < prevIdx) {
        const curRect = rects.get(activeBeatRef.current);
        if (!curRect || curRect.top >= triggerLine + hysteresis) {
          let retreated: BeatId = BEAT_ORDER[0];
          for (let i = prevIdx - 1; i >= 0; i--) {
            const r = rects.get(BEAT_ORDER[i]);
            if (r && r.top <= triggerLine + hysteresis) {
              retreated = BEAT_ORDER[i];
              break;
            }
          }
          nextActive = retreated;
        }
      }
    }

    metrics.scrollY = y;
    metrics.scrollProgress = nextScrollProgress;
    metrics.activeBeat = nextActive;

    const formattedP = nextScrollProgress.toFixed(5);
    if (formattedP !== lastScrollPStrRef.current) {
      lastScrollPStrRef.current = formattedP;
      document.documentElement.style.setProperty("--scroll-p", formattedP);
    }

    if (nextActive !== activeBeatRef.current) {
      activeBeatRef.current = nextActive;
      setActiveBeat(nextActive);
    }

    const now = typeof performance !== "undefined" ? performance.now() : 0;
    let nextDeparted: boolean;
    if (now < departOverrideUntilRef.current) {
      nextDeparted = true;
    } else {
      const ch0Rect = rects.get("ch0-hero");
      const perchEl = welcomePerchRef.current;
      const perchRect = perchEl ? perchEl.getBoundingClientRect() : null;
      if (!hasDepartedRef.current) {
        if (ch0Rect && perchRect) {
          nextDeparted = ch0Rect.bottom <= vh * 0.56 || perchRect.top <= 84;
        } else if (ch0Rect) {
          nextDeparted = ch0Rect.bottom <= vh * 0.56;
        } else {
          nextDeparted = y > 180;
        }
      } else {
        const shouldReturn = ch0Rect
          ? ch0Rect.bottom >= vh * 0.64 && (!perchRect || perchRect.top >= 120)
          : y < 140;
        nextDeparted = !shouldReturn;
      }
    }
    if (nextDeparted !== hasDepartedRef.current) {
      hasDepartedRef.current = nextDeparted;
      setHasDepartedHero(nextDeparted);
    }

    for (const listener of scrollSubscribersRef.current) {
      listener(metrics);
    }
  }, []);

  const scrollToTarget = useCallback((target: string | BeatId) => {
    if (typeof window === "undefined") return;

    const isCompact = window.innerWidth < 1024;
    const prefersReduced =
      Boolean(window.matchMedia) &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let offsetTop = 0;
    if (target === "#sandbox-portal" || target === "ch5-sandbox") {
      const beatEl =
        beatElementsRef.current.get("ch5-sandbox") ??
        document.querySelector<HTMLElement>("#sandbox-portal");
      if (!beatEl) return;
      offsetTop =
        beatEl.getBoundingClientRect().top +
        window.scrollY -
        (isCompact ? 56 : 0);
    } else if (target.startsWith("#")) {
      const el = document.querySelector<HTMLElement>(target);
      if (!el) return;
      offsetTop = el.getBoundingClientRect().top + window.scrollY - 64;
    } else {
      const beatEl = beatElementsRef.current.get(target as BeatId);
      if (!beatEl) return;
      if (target === "ch0-hero") {
        offsetTop = 0;
      } else if (
        isCompact ||
        target === "ch1-pears" ||
        target === "ch1-meta" ||
        target === "ch3-interface"
      ) {
        offsetTop =
          beatEl.getBoundingClientRect().top +
          window.scrollY -
          (isCompact ? 64 : 72);
      } else if (target === "ch2-optics") {
        const travel = Math.max(0, beatEl.offsetHeight - window.innerHeight);
        offsetTop = beatEl.getBoundingClientRect().top + window.scrollY + travel * 0.34;
      } else {
        const travel = Math.max(0, beatEl.offsetHeight - window.innerHeight);
        offsetTop = beatEl.getBoundingClientRect().top + window.scrollY + travel * 0.56;
      }
    }

    const staysInChapter0 = target === "ch0-hero" || target.startsWith("#beat-0");
    if (staysInChapter0) {
      departOverrideUntilRef.current = 0;
    } else {
      departOverrideUntilRef.current =
        (typeof performance !== "undefined" ? performance.now() : 0) + 1250;
      if (!hasDepartedRef.current) {
        hasDepartedRef.current = true;
        setHasDepartedHero(true);
      }
    }

    window.scrollTo({
      top: Math.max(0, offsetTop),
      behavior: prefersReduced ? "auto" : "smooth",
    });
  }, []);

  const openAskHopper = useCallback((presetQuestion?: string) => {
    setHopperNapping(false);
    setAskDrawerOpen(true);
    if (presetQuestion) {
      setPendingQuestion(presetQuestion);
    }
  }, []);

  const closeAskHopper = useCallback(() => {
    setAskDrawerOpen(false);
  }, []);

  const toggleAskHopper = useCallback(() => {
    setHopperNapping(false);
    setAskDrawerOpen((prev) => !prev);
  }, []);

  const clearPendingQuestion = useCallback(() => {
    setPendingQuestion(null);
  }, []);

  useEffect(() => {
    document.documentElement.classList.remove(
      "lenis",
      "lenis-smooth",
      "lenis-stopped",
      "lenis-scrolling"
    );

    let scrollRafId = 0;
    let resizeRafId = 0;

    const onScroll = () => {
      if (scrollRafId) return;
      scrollRafId = window.requestAnimationFrame(() => {
        scrollRafId = 0;
        updateScrollMetrics();
      });
    };
    const onResize = () => {
      if (resizeRafId) return;
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = 0;
        updateScrollMetrics();
      });
    };
    const onScrollToEvent = (e: Event) => {
      const custom = e as CustomEvent<{ target?: string }>;
      if (custom.detail?.target) {
        scrollToTarget(custom.detail.target);
      }
    };
    const onAskHopperEvent = (e: Event) => {
      const custom = e as CustomEvent<{ question?: string }>;
      openAskHopper(custom.detail?.question);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("gh2:scroll-to", onScrollToEvent);
    window.addEventListener("gh2:ask-hopper", onAskHopperEvent);

    const initFrame = window.requestAnimationFrame(updateScrollMetrics);

    return () => {
      window.cancelAnimationFrame(initFrame);
      if (scrollRafId) window.cancelAnimationFrame(scrollRafId);
      if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("gh2:scroll-to", onScrollToEvent);
      window.removeEventListener("gh2:ask-hopper", onAskHopperEvent);
      lastScrollPStrRef.current = "";
      document.documentElement.style.removeProperty("--scroll-p");
    };
  }, [openAskHopper, scrollToTarget, updateScrollMetrics]);

  const contextValue = useMemo<JourneyScrollContextValue>(
    () => ({
      activeBeat,
      hasDepartedHero,
      scrollMetricsRef,
      getScrollMetrics,
      subscribeScroll,
      welcomePerchRef,
      getWelcomePerchEl,
      registerBeat,
      scrollToTarget,
      hopperScrollMode,
      setHopperScrollMode,
      hopperNapping,
      setHopperNapping,
      askDrawerOpen,
      pendingQuestion,
      clearPendingQuestion,
      openAskHopper,
      closeAskHopper,
      toggleAskHopper,
      activeDisplayRule,
      setActiveDisplayRule,
      sharedViewportRef,
      ch2Scene,
      updateCh2Scene,
      ch5Scene,
      updateCh5Scene,
    }),
    [
      activeBeat,
      activeDisplayRule,
      askDrawerOpen,
      ch2Scene,
      ch5Scene,
      clearPendingQuestion,
      closeAskHopper,
      getScrollMetrics,
      getWelcomePerchEl,
      hasDepartedHero,
      hopperNapping,
      hopperScrollMode,
      openAskHopper,
      pendingQuestion,
      registerBeat,
      scrollToTarget,
      subscribeScroll,
      toggleAskHopper,
      updateCh2Scene,
      updateCh5Scene,
    ]
  );

  return (
    <JourneyScrollContext.Provider value={contextValue}>
      {children}
    </JourneyScrollContext.Provider>
  );
}

export function useOptionalJourneyScroll() {
  return useContext(JourneyScrollContext);
}

export function useJourneyScroll() {
  const ctx = useContext(JourneyScrollContext);
  if (!ctx) {
    throw new Error("useJourneyScroll must be used inside JourneyScrollProvider");
  }
  return ctx;
}
