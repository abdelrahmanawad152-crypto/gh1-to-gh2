"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  Blocks,
  Compass,
  EyeOff,
  GitFork,
  Hand,
  Layers,
  Palette,
  Radio,
  ScanEye,
  Sparkles,
  Wand2,
} from "lucide-react";
import { clamp01, smoothstep, useJourneyScroll, type BeatId } from "./JourneyScrollContext";
import { updatePointerSheen } from "@/lib/gh2-search-client";
import { useMediaQuery } from "@/lib/use-media-query";

const GH1_PROMISE_ITEMS = [
  { label: "Parallel Trees", Icon: GitFork },
  { label: "Utility Nodes", Icon: Blocks },
  { label: "Hidden Wires", Icon: EyeOff },
  { label: "Custom Preview", Icon: Palette },
] as const;

const FOUR_ACTS: {
  code: string;
  label: string;
  target: BeatId;
  kind: "unlearn" | "optics" | "ui" | "sandbox";
}[] = [
  { code: "01", label: "Unlearn", target: "ch1-pears", kind: "unlearn" },
  { code: "02", label: "3D Optics", target: "ch2-optics", kind: "optics" },
  { code: "03", label: "New UI", target: "ch3-interface", kind: "ui" },
  { code: "04", label: "Live Sandbox", target: "ch5-sandbox", kind: "sandbox" },
];

const BOOP_REACTIONS = [
  "Careful, I'm freshly blown glass!",
  "Pear core charged!",
] as const;

function PearGlyph({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
      <path
        d="M 10 2.8 C 11.7 2.8, 12.8 4.8, 13.5 7.2 C 14.4 10.4, 15.2 12.2, 14.3 14.7 C 13.5 16.8, 11.9 17.6, 10 17.6 C 8.1 17.6, 6.5 16.8, 5.7 14.7 C 4.8 12.2, 5.6 10.4, 6.5 7.2 C 7.2 4.8, 8.3 2.8, 10 2.8 Z"
        fill="currentColor"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <circle cx="8.8" cy="12" r="1.1" fill="currentColor" />
    </svg>
  );
}

function PinPipsGlyph({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
      <circle cx="6" cy="10" r="3" fill="currentColor" />
      <circle cx="14" cy="10" r="3" fill="currentColor" fillOpacity="0.72" />
      <path
        d="M 9.4 10 L 10.6 10"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ActBadgeIcon({ kind }: { kind: (typeof FOUR_ACTS)[number]["kind"] }) {
  if (kind === "unlearn") return <PearGlyph className="h-4 w-4 text-[#059669]" />;
  if (kind === "optics") return <ScanEye className="h-4 w-4 text-[#059669]" />;
  if (kind === "ui") return <Layers className="h-4 w-4 text-[#059669]" />;
  return <Compass className="h-4 w-4 text-[#059669]" />;
}

export function Chapter0Hero({ totalDocs }: { totalDocs: number }) {
  const {
    registerBeat,
    welcomePerchRef,
    hopperScrollMode,
    setHopperScrollMode,
    setHopperNapping,
    openAskHopper,
    scrollToTarget,
    subscribeScroll,
    hasDepartedHero,
  } = useJourneyScroll();

  const [boopReaction, setBoopReaction] = useState<string | null>(null);
  const [trickFlipped, setTrickFlipped] = useState(false);
  const isMobile = useMediaQuery("(max-width: 767px)");
  const isMobileRef = useRef(isMobile);

  useEffect(() => {
    isMobileRef.current = isMobile;
  }, [isMobile]);

  const boopCountRef = useRef(0);
  const boopClearTimerRef = useRef<number>(0);
  const trickTimersRef = useRef<number[]>([]);

  // Direct-DOM SVG refs for zero-rerender Beat 0A spaghetti -> GH2 untangle morph
  const hoverTargetRef = useRef(0);
  const scrollUntangleRef = useRef(0);
  const currentUntangleRef = useRef(0);
  const untangleRafRef = useRef<number>(0);

  const haloArcLeftRef = useRef<SVGPathElement | null>(null);
  const haloArcRightRef = useRef<SVGPathElement | null>(null);
  const wire1Ref = useRef<SVGPathElement | null>(null);
  const wire2Ref = useRef<SVGPathElement | null>(null);
  const wire3Ref = useRef<SVGPathElement | null>(null);
  const wire4Ref = useRef<SVGPathElement | null>(null);
  const node0Ref = useRef<SVGGElement | null>(null);
  const node1Ref = useRef<SVGGElement | null>(null);
  const node2Ref = useRef<SVGGElement | null>(null);
  const gh1Node0Ref = useRef<SVGGElement | null>(null);
  const gh1Node1Ref = useRef<SVGGElement | null>(null);
  const gh1Node2Ref = useRef<SVGGElement | null>(null);
  const gh2Node0Ref = useRef<SVGGElement | null>(null);
  const gh2Node1Ref = useRef<SVGGElement | null>(null);
  const gh2Node2Ref = useRef<SVGGElement | null>(null);
  const stateLabelRef = useRef<SVGTextElement | null>(null);

  const applyUntangleSvg = useCallback((rawT: number) => {
    const t = clamp01(rawT);
    const inv = 1 - t;

    const y0 = 32 + 30 * t;
    const y1 = 88 - 26 * t;
    const y2 = 38 + 24 * t;

    if (node0Ref.current) node0Ref.current.setAttribute("transform", `translate(130, ${y0.toFixed(1)})`);
    if (node1Ref.current) node1Ref.current.setAttribute("transform", `translate(390, ${y1.toFixed(1)})`);
    if (node2Ref.current) node2Ref.current.setAttribute("transform", `translate(650, ${y2.toFixed(1)})`);

    const gh1Alpha = clamp01(1 - t * 1.35);
    const gh2Alpha = clamp01((t - 0.16) * 1.25);

    [gh1Node0Ref, gh1Node1Ref, gh1Node2Ref].forEach((r) => {
      r.current?.setAttribute("opacity", gh1Alpha.toFixed(3));
      r.current?.setAttribute("pointer-events", gh1Alpha > 0.1 ? "auto" : "none");
    });
    [gh2Node0Ref, gh2Node1Ref, gh2Node2Ref].forEach((r) => {
      r.current?.setAttribute("opacity", gh2Alpha.toFixed(3));
      r.current?.setAttribute("pointer-events", gh2Alpha > 0.1 ? "auto" : "none");
    });

    const wireStroke = t > 0.45 ? "#059669" : "#D97706";
    const wireOpacity = 0.48 + 0.34 * t;

    if (wire1Ref.current) {
      wire1Ref.current.setAttribute(
        "d",
        `M 206 ${y0.toFixed(1)} C 248 ${(y0 - 44 * inv).toFixed(1)}, 276 ${(y1 + 42 * inv).toFixed(1)}, 314 ${y1.toFixed(1)}`
      );
      wire1Ref.current.setAttribute("stroke", wireStroke);
      wire1Ref.current.setAttribute("stroke-opacity", wireOpacity.toFixed(2));
    }

    if (wire2Ref.current) {
      const startY = y0 - 6 * inv;
      const c1Y = 6 * inv + 62 * t;
      const c2Y = 114 * inv + 62 * t;
      wire2Ref.current.setAttribute(
        "d",
        `M 206 ${startY.toFixed(1)} C 324 ${c1Y.toFixed(1)}, 456 ${c2Y.toFixed(1)}, 574 ${y2.toFixed(1)}`
      );
      wire2Ref.current.setAttribute("stroke", wireStroke);
      wire2Ref.current.setAttribute("stroke-opacity", (0.36 + 0.34 * t).toFixed(2));
    }

    if (wire3Ref.current) {
      wire3Ref.current.setAttribute(
        "d",
        `M 466 ${y1.toFixed(1)} C 510 ${(y1 + 38 * inv).toFixed(1)}, 532 ${(y2 - 40 * inv).toFixed(1)}, 574 ${y2.toFixed(1)}`
      );
      wire3Ref.current.setAttribute("stroke", wireStroke);
      wire3Ref.current.setAttribute("stroke-opacity", wireOpacity.toFixed(2));
    }

    if (wire4Ref.current) {
      wire4Ref.current.setAttribute(
        "d",
        `M 650 ${(y2 + 18).toFixed(1)} C 650 120, 130 120, 130 ${(y0 + 18).toFixed(1)}`
      );
      wire4Ref.current.setAttribute("opacity", (0.35 * inv).toFixed(3));
    }

    if (haloArcLeftRef.current) {
      haloArcLeftRef.current.setAttribute("stroke", t > 0.45 ? "#059669" : "#D97706");
      haloArcLeftRef.current.setAttribute(
        "d",
        `M 36 ${(18 + 44 * t).toFixed(1)} C ${(14 + 34 * t).toFixed(1)} 62, ${(16 + 32 * t).toFixed(1)} ${(104 - 42 * t).toFixed(1)}, 54 62`
      );
    }

    if (haloArcRightRef.current) {
      haloArcRightRef.current.setAttribute("stroke", t > 0.45 ? "#059669" : "#D97706");
      haloArcRightRef.current.setAttribute(
        "d",
        `M 744 ${(18 + 44 * t).toFixed(1)} C ${(766 - 34 * t).toFixed(1)} 62, ${(764 - 32 * t).toFixed(1)} ${(104 - 42 * t).toFixed(1)}, 726 62`
      );
    }

    if (stateLabelRef.current) {
      const promptVerb = isMobileRef.current ? "TAP" : "HOVER";
      stateLabelRef.current.textContent =
        t > 0.5
          ? "GH2 · ATOMIC PARADIGM"
          : `GH1 · WIRE CLUSTER (${promptVerb} OR SCROLL TO UNTANGLE)`;
      stateLabelRef.current.setAttribute("fill", t > 0.5 ? "#047857" : "#B45309");
    }
  }, []);

  const scheduleUntangleUpdate = useCallback(() => {
    if (untangleRafRef.current) return;

    const step = () => {
      const target = Math.max(hoverTargetRef.current, scrollUntangleRef.current);
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (reduced) {
        currentUntangleRef.current = target;
        applyUntangleSvg(target);
        untangleRafRef.current = 0;
        return;
      }

      const diff = target - currentUntangleRef.current;
      if (Math.abs(diff) < 0.004) {
        currentUntangleRef.current = target;
        applyUntangleSvg(target);
        untangleRafRef.current = 0;
        return;
      }

      currentUntangleRef.current += diff * 0.14;
      applyUntangleSvg(currentUntangleRef.current);
      untangleRafRef.current = window.requestAnimationFrame(step);
    };

    untangleRafRef.current = window.requestAnimationFrame(step);
  }, [applyUntangleSvg]);

  useEffect(() => {
    applyUntangleSvg(currentUntangleRef.current);
  }, [applyUntangleSvg, isMobile]);

  useEffect(() => {
    applyUntangleSvg(0);
    const unsub = subscribeScroll((snap) => {
      scrollUntangleRef.current = smoothstep(14, 240, snap.scrollY);
      scheduleUntangleUpdate();
    });
    return () => {
      unsub();
      if (untangleRafRef.current) {
        window.cancelAnimationFrame(untangleRafRef.current);
        untangleRafRef.current = 0;
      }
      if (boopClearTimerRef.current) {
        window.clearTimeout(boopClearTimerRef.current);
      }
      trickTimersRef.current.forEach((id) => window.clearTimeout(id));
      trickTimersRef.current = [];
    };
  }, [applyUntangleSvg, scheduleUntangleUpdate, subscribeScroll]);

  const handleHeroHover = (active: boolean) => {
    hoverTargetRef.current = active ? 1 : 0;
    scheduleUntangleUpdate();
  };

  const handleBoopHopper = () => {
    const idx = boopCountRef.current % BOOP_REACTIONS.length;
    boopCountRef.current += 1;
    setBoopReaction(BOOP_REACTIONS[idx]);

    if (boopClearTimerRef.current) {
      window.clearTimeout(boopClearTimerRef.current);
    }
    boopClearTimerRef.current = window.setTimeout(() => {
      setBoopReaction(null);
    }, 3200);

    window.dispatchEvent(
      new CustomEvent("gh2:hopper-perch-action", { detail: { action: "boop" } })
    );
  };

  const handleQuickTrick = () => {
    trickTimersRef.current.forEach((id) => window.clearTimeout(id));
    trickTimersRef.current = [];

    window.dispatchEvent(
      new CustomEvent("gh2:hopper-perch-action", { detail: { action: "trick" } })
    );

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      setTrickFlipped((prev) => !prev);
      return;
    }

    if (!trickFlipped) {
      setTrickFlipped(true);
      return;
    }

    setTrickFlipped(false);
    const t = window.setTimeout(() => {
      setTrickFlipped(true);
    }, 180);
    trickTimersRef.current.push(t);
  };

  const handleLetsGo = () => {
    setHopperNapping(false);
    scrollToTarget("ch1-pears");
  };

  const formattedDocs = (totalDocs > 0 ? totalDocs : 2031).toLocaleString("en-US");

  return (
    <section
      ref={(el) => registerBeat("ch0-hero", el)}
      aria-labelledby="hero-heading"
      className="relative bg-transparent"
    >
      {/* BEAT 0A — THE OPENING HOOK */}
      <div
        id="beat-0a-hook"
        className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 sm:px-6 pt-20 md:pt-24 pb-12 md:pb-16 md:px-12"
      >
        {/* Soft borderless radial daylight backdrop scrim behind Beat 0A */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto h-[600px] w-full max-w-5xl -translate-y-1/2 bg-[radial-gradient(ellipse_at_center,rgba(244,243,238,0.96)_0%,rgba(244,243,238,0.82)_54%,rgba(244,243,238,0)_82%)] md:bg-[radial-gradient(ellipse_at_center,rgba(244,243,238,0.92)_0%,rgba(244,243,238,0.72)_52%,rgba(244,243,238,0)_80%)]"
        />

        {/* Delicate architectural drafting arcs flanking the open hero */}
        <svg
          viewBox="0 0 1100 320"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto w-full max-w-6xl -translate-y-1/2 opacity-40"
        >
          <path
            d="M 48 250 C 90 95, 220 42, 340 72"
            fill="none"
            stroke="#D97706"
            strokeWidth="1"
            strokeDasharray="4 5"
          />
          <path
            d="M 1052 70 C 1010 225, 880 278, 760 248"
            fill="none"
            stroke="#059669"
            strokeWidth="1"
            strokeDasharray="4 5"
          />
          <circle cx="96" cy="148" r="3.5" fill="none" stroke="#D97706" strokeWidth="1.2" />
          <circle cx="1004" cy="172" r="3.5" fill="none" stroke="#059669" strokeWidth="1.2" />
        </svg>

        <div
          onMouseEnter={() => handleHeroHover(true)}
          onMouseLeave={() => handleHeroHover(false)}
          onFocusCapture={() => handleHeroHover(true)}
          onBlurCapture={() => handleHeroHover(false)}
          className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center text-center space-y-6"
        >
          {/* Eyebrow Pill (Liquid Glass) */}
          <span
            onPointerMove={updatePointerSheen}
            className="liquid-glass-pill liquid-glass-sheen tabular-mono inline-flex items-center gap-2 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#141517]"
          >
            <span className="h-2 w-2 rounded-full bg-[#059669]" />
            <span>RHINO 9.4 · GRASSHOPPER 2</span>
          </span>

          {/* Monumental Display Headline */}
          <h1
            id="hero-heading"
            className="text-[clamp(2rem,6vw,4.55rem)] font-semibold leading-[1.03] tracking-[-0.038em] text-[#141517]"
          >
            <span className="block">{"You mastered Grasshopper\u00A01."}</span>
            <span className="mt-1 block bg-gradient-to-r from-[#047857] via-[#059669] to-[#10B981] bg-clip-text text-transparent">
              Then Rhino 9 changed the rules.
            </span>
          </h1>

          {/* Single Crisp Sub-line (12 words) */}
          <p className="max-w-xl text-base sm:text-lg font-medium leading-snug text-[#52555C]">
            Not a manual. A tactile 5-minute unlearning journey for experienced GH1 minds.
          </p>

          {/* Animated Open-Air Architectural SVG Backdrop: Amber Spaghetti -> 3 Emerald Primitives */}
          <div className="aspect-[780/136] w-full max-w-3xl pt-1">
            <svg
              viewBox="0 -8 780 136"
              width={780}
              height={136}
              className="h-auto w-full max-w-full select-none"
              aria-label="Animated GH1 wire spaghetti cluster untangling into three clean GH2 primitives"
            >
              <text
                ref={stateLabelRef}
                x="390"
                y="116"
                textAnchor="middle"
                fontSize="9"
                fontFamily="var(--font-mono)"
                fontWeight="600"
                letterSpacing="0.14em"
                fill="#B45309"
              >
                {isMobile
                  ? "GH1 · WIRE CLUSTER (TAP OR SCROLL TO UNTANGLE)"
                  : "GH1 · WIRE CLUSTER (HOVER OR SCROLL TO UNTANGLE)"}
              </text>

              {/* Flanking subtle arcs */}
              <path
                ref={haloArcLeftRef}
                d="M 36 18 C 14 62, 16 104, 54 62"
                fill="none"
                stroke="#D97706"
                strokeOpacity="0.35"
                strokeWidth="1.2"
                strokeDasharray="3 3"
              />
              <path
                ref={haloArcRightRef}
                d="M 744 18 C 766 62, 764 104, 726 62"
                fill="none"
                stroke="#D97706"
                strokeOpacity="0.35"
                strokeWidth="1.2"
                strokeDasharray="3 3"
              />

              {/* Spaghetti feedback loop (fades out as t -> 1) */}
              <path
                ref={wire4Ref}
                d="M 650 56 C 650 120, 130 120, 130 50"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.25"
                strokeDasharray="4 4"
                opacity="0.35"
              />

              {/* Interwoven -> laminar flow wires */}
              <path
                ref={wire2Ref}
                d="M 206 26 C 324 6, 456 114, 574 38"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.4"
                strokeDasharray="5 4"
                strokeOpacity="0.36"
              />
              <path
                ref={wire1Ref}
                d="M 206 32 C 248 -12, 276 130, 314 88"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeOpacity="0.52"
              />
              <path
                ref={wire3Ref}
                d="M 466 88 C 510 126, 532 -2, 574 38"
                fill="none"
                stroke="#D97706"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeOpacity="0.52"
              />

              {/* Node 0: Clean Tree -> Atomic Pears */}
              <g ref={node0Ref} transform="translate(130, 32)">
                <g ref={gh1Node0Ref} opacity="1">
                  <rect
                    x="-76"
                    y="-19"
                    width="152"
                    height="38"
                    rx="11"
                    fill="rgba(244,243,238,0.82)"
                    stroke="#D97706"
                    strokeWidth="1.55"
                    strokeDasharray="4 3"
                  />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fontSize="11"
                    fontFamily="var(--font-mono)"
                    fontWeight="600"
                    fill="#92400E"
                  >
                    Clean Tree
                  </text>
                </g>
                <g ref={gh2Node0Ref} opacity="0" pointerEvents="none">
                  <rect
                    x="-76"
                    y="-19"
                    width="152"
                    height="38"
                    rx="19"
                    fill="rgba(244,243,238,0.82)"
                    stroke="#059669"
                    strokeWidth="1.6"
                  />
                  <path
                    d="M -52 -9 C -49.5 -9, -48 -5.5, -47 -2 C -46 2, -47.8 8.5, -52 8.5 C -56.2 8.5, -58 2, -57 -2 C -56 -5.5, -54.5 -9, -52 -9 Z"
                    fill="#059669"
                    fillOpacity="0.24"
                    stroke="#059669"
                    strokeWidth="1.35"
                  />
                  <text
                    x="10"
                    y="4"
                    textAnchor="middle"
                    fontSize="11"
                    fontFamily="var(--font-mono)"
                    fontWeight="600"
                    fill="#047857"
                  >
                    Atomic Pears
                  </text>
                </g>
              </g>

              {/* Node 1: Graft -> Pin Pips */}
              <g ref={node1Ref} transform="translate(390, 88)">
                <g ref={gh1Node1Ref} opacity="1">
                  <rect
                    x="-76"
                    y="-19"
                    width="152"
                    height="38"
                    rx="11"
                    fill="rgba(244,243,238,0.82)"
                    stroke="#D97706"
                    strokeWidth="1.55"
                    strokeDasharray="4 3"
                  />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fontSize="11"
                    fontFamily="var(--font-mono)"
                    fontWeight="600"
                    fill="#92400E"
                  >
                    Graft
                  </text>
                </g>
                <g ref={gh2Node1Ref} opacity="0" pointerEvents="none">
                  <rect
                    x="-76"
                    y="-19"
                    width="152"
                    height="38"
                    rx="19"
                    fill="rgba(244,243,238,0.82)"
                    stroke="#059669"
                    strokeWidth="1.6"
                  />
                  <circle cx="-48" cy="0" r="4" fill="#059669" />
                  <circle cx="-36" cy="0" r="4" fill="#10B981" />
                  <text
                    x="14"
                    y="4"
                    textAnchor="middle"
                    fontSize="11"
                    fontFamily="var(--font-mono)"
                    fontWeight="600"
                    fill="#047857"
                  >
                    Pin Pips
                  </text>
                </g>
              </g>

              {/* Node 2: Custom Preview -> Display Rules */}
              <g ref={node2Ref} transform="translate(650, 38)">
                <g ref={gh1Node2Ref} opacity="1">
                  <rect
                    x="-76"
                    y="-19"
                    width="152"
                    height="38"
                    rx="11"
                    fill="rgba(244,243,238,0.82)"
                    stroke="#D97706"
                    strokeWidth="1.55"
                    strokeDasharray="4 3"
                  />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fontSize="11"
                    fontFamily="var(--font-mono)"
                    fontWeight="600"
                    fill="#92400E"
                  >
                    Custom Preview
                  </text>
                </g>
                <g ref={gh2Node2Ref} opacity="0" pointerEvents="none">
                  <rect
                    x="-76"
                    y="-19"
                    width="152"
                    height="38"
                    rx="19"
                    fill="rgba(244,243,238,0.82)"
                    stroke="#059669"
                    strokeWidth="1.6"
                  />
                  <polygon
                    points="-49,-8 -40,0 -49,8 -58,0"
                    fill="#059669"
                    fillOpacity="0.24"
                    stroke="#059669"
                    strokeWidth="1.4"
                  />
                  <text
                    x="14"
                    y="4"
                    textAnchor="middle"
                    fontSize="11"
                    fontFamily="var(--font-mono)"
                    fontWeight="600"
                    fill="#047857"
                  >
                    Display Rules
                  </text>
                </g>
              </g>
            </svg>
          </div>

          {/* Primary + Secondary CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => scrollToTarget("#beat-0c-perch")}
              className="inline-flex items-center gap-2 rounded-full bg-[#141517] px-5 py-2.5 text-sm font-semibold text-[#F4F3EE] shadow-md transition-transform hover:-translate-y-0.5 hover:bg-[#047857]"
            >
              <span>Meet Your Guide ↓</span>
            </button>
            <button
              type="button"
              onClick={() => scrollToTarget("#sandbox-portal")}
              onPointerMove={updatePointerSheen}
              className="liquid-glass-pill liquid-glass-sheen inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#141517] hover:text-[#047857]"
            >
              <span>Skip to Sandbox →</span>
            </button>
          </div>
        </div>
      </div>

      {/* BEAT 0B — THE PROMISE */}
      <div
        id="beat-0b-promise"
        className="relative flex min-h-0 md:min-h-[86vh] items-center justify-center px-4 sm:px-6 py-10 md:py-20 md:px-12"
      >
        <div
          onPointerMove={updatePointerSheen}
          className="liquid-glass-panel liquid-glass-sheen mx-auto w-full max-w-4xl p-4 sm:p-6 md:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="tabular-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#059669]">
              00.B · THE PROMISE
            </span>
            <span className="tabular-mono rounded-full border border-[#141517]/10 bg-white/35 px-3 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-[#52555C]">
              VISUAL SHIFT
            </span>
          </div>

          {/* Visual Narrative Equation in Icons (Zero Prose) */}
          <div className="grid gap-4 lg:grid-cols-[1fr_auto_1fr] lg:items-center">
            {/* Left: Amber GH1 */}
            <div className="space-y-2">
              <div className="tabular-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#B45309]">
                GH1 Habits
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 lg:grid-cols-1">
                {GH1_PROMISE_ITEMS.map(({ label, Icon }) => (
                  <div
                    key={label}
                    className="flex items-center gap-2.5 rounded-2xl border border-[#D97706]/25 bg-[#D97706]/[0.07] px-3.5 py-2.5"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#D97706]/15 text-[#B45309]">
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#141517]">
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Center Animated Morph Beam (11 nodes -> 3) */}
            <div className="relative flex flex-col items-center justify-center py-2 lg:px-2">
              {/* Desktop convergence SVG */}
              <svg
                viewBox="0 0 156 176"
                className="hidden h-[176px] w-[156px] lg:block"
                aria-hidden="true"
              >
                {[22, 66, 110, 154].map((y, idx) => (
                  <g key={y}>
                    <path
                      d={`M 4 ${y} C 42 ${y}, 46 88, 78 88`}
                      fill="none"
                      stroke="#D97706"
                      strokeWidth="1.6"
                      strokeDasharray="5 5"
                      className="animate-wireless-flow"
                      style={{ animationDelay: `${idx * 120}ms` }}
                    />
                    <path
                      d={`M 78 88 C 110 88, 114 ${y}, 152 ${y}`}
                      fill="none"
                      stroke="#059669"
                      strokeWidth="1.8"
                      strokeDasharray="6 4"
                      className="animate-wireless-flow"
                      style={{ animationDelay: `${idx * 120}ms` }}
                    />
                  </g>
                ))}
                <circle
                  cx="78"
                  cy="88"
                  r="14"
                  fill="rgba(5,150,105,0.14)"
                  stroke="#059669"
                  strokeWidth="1.5"
                />
              </svg>

              {/* Compact mobile/tablet flow SVG */}
              <svg
                viewBox="0 0 220 32"
                className="h-8 w-52 lg:hidden"
                aria-hidden="true"
              >
                <path
                  d="M 8 16 L 106 16"
                  stroke="#D97706"
                  strokeWidth="1.8"
                  strokeDasharray="5 5"
                  className="animate-wireless-flow"
                />
                <path
                  d="M 114 16 L 212 16"
                  stroke="#059669"
                  strokeWidth="2"
                  strokeDasharray="6 4"
                  className="animate-wireless-flow"
                />
                <circle cx="110" cy="16" r="6" fill="#059669" fillOpacity="0.22" stroke="#059669" strokeWidth="1.4" />
              </svg>

              <span className="tabular-mono relative z-10 -mt-2 lg:mt-0 lg:absolute rounded-full border border-[#059669]/35 bg-[#141517] px-3 py-1 text-[11px] font-semibold text-[#F4F3EE] shadow-md">
                11 nodes → 3
              </span>
            </div>

            {/* Right: Emerald GH2 */}
            <div className="space-y-2">
              <div className="tabular-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#047857]">
                GH2 Primitives
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 lg:grid-cols-1">
                <div className="flex items-center gap-2.5 rounded-2xl border border-[#059669]/28 bg-[#059669]/[0.08] px-3.5 py-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#059669]/15 text-[#047857]">
                    <PearGlyph className="h-4 w-4" />
                  </span>
                  <span className="font-mono text-xs font-semibold text-[#141517]">
                    Atomic Pears
                  </span>
                </div>

                <div className="flex items-center gap-2.5 rounded-2xl border border-[#059669]/28 bg-[#059669]/[0.08] px-3.5 py-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#059669]/15 text-[#047857]">
                    <PinPipsGlyph className="h-4 w-4" />
                  </span>
                  <span className="font-mono text-xs font-semibold text-[#141517]">
                    Pin Pips
                  </span>
                </div>

                <div className="flex items-center gap-2.5 rounded-2xl border border-[#059669]/28 bg-[#059669]/[0.08] px-3.5 py-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#059669]/15 text-[#047857]">
                    <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-xs font-semibold text-[#141517]">
                    Shout / Listen
                  </span>
                </div>

                <div className="flex items-center gap-2.5 rounded-2xl border border-[#059669]/28 bg-[#059669]/[0.08] px-3.5 py-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#059669]/15 text-[#047857]">
                    <ScanEye className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-xs font-semibold text-[#141517]">
                    Display Rules
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Horizontal 4-Act Visual Journey Map */}
          <div className="border-t border-[#141517]/10 pt-5 space-y-3">
            <div className="tabular-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#52555C]">
              4-Act Visual Journey Map
            </div>
            <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
              {FOUR_ACTS.map((act, idx) => (
                <button
                  key={act.code}
                  type="button"
                  onClick={() => scrollToTarget(act.target)}
                  className="group relative flex items-center justify-between gap-2 rounded-2xl border border-[#141517]/10 bg-white/30 px-3.5 py-3 text-left transition-colors hover:border-[#059669]/45 hover:bg-white/55"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/65 border border-white/80">
                      <ActBadgeIcon kind={act.kind} />
                    </span>
                    <div className="min-w-0">
                      <div className="tabular-mono text-[10px] font-semibold text-[#059669]">
                        {act.code}
                      </div>
                      <div className="truncate text-xs sm:text-sm font-semibold tracking-tight text-[#141517] group-hover:text-[#047857]">
                        {act.label}
                      </div>
                    </div>
                  </div>
                  {idx < FOUR_ACTS.length - 1 ? (
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#52555C] transition-transform group-hover:translate-x-0.5 group-hover:text-[#059669]" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* BEAT 0C — BEFRIENDING HOPPER (INTERACTIVE HANDSHAKE PERCH) */}
      <div
        id="beat-0c-perch"
        className="relative flex min-h-0 md:min-h-[92vh] items-center justify-center px-4 sm:px-6 py-10 pb-16 md:py-20 md:pb-28 md:px-12"
      >
        <div
          onPointerMove={updatePointerSheen}
          className="liquid-glass-perch liquid-glass-sheen liquid-glass-refract-ring mx-auto w-full max-w-2xl"
        >
          <div className="liquid-glass-perch-inner border border-white/75 bg-[var(--lg-bg-elevated)] p-4 sm:p-7 space-y-5">
            {/* Top: Crystal Pedestal + Hopper Intro */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                {/* Physical Anchor Pedestal where Hopper rests before scroll departure */}
                <div
                  ref={welcomePerchRef}
                  aria-label="Hopper welcome perch pedestal"
                  className="relative flex h-[72px] w-[80px] shrink-0 flex-col items-center justify-end rounded-[20px] border border-white/85 bg-white/55 shadow-inner"
                >
                  <svg
                    viewBox="0 0 36 36"
                    className="mb-1 h-9 w-9 md:hidden"
                    aria-hidden="true"
                  >
                    <path
                      d="M 18 5.5 C 21.2 5.5, 23.4 9, 24.7 13.4 C 26.4 19, 27.9 22.3, 26.3 26.8 C 24.8 30.6, 21.7 32.2, 18 32.2 C 14.3 32.2, 11.2 30.6, 9.7 26.8 C 8.1 22.3, 9.6 19, 11.3 13.4 C 12.6 9, 14.8 5.5, 18 5.5 Z"
                      fill="#059669"
                      fillOpacity="0.22"
                      stroke="#059669"
                      strokeWidth="1.8"
                    />
                    <circle cx="15.2" cy="20.2" r="1.6" fill="#047857" />
                    <circle cx="20.8" cy="20.2" r="1.6" fill="#047857" />
                  </svg>
                  <div className="mb-2 h-1.5 w-11 rounded-full bg-[#059669]/25" />
                  {hasDepartedHero && (
                    <span className="tabular-mono absolute inset-0 hidden md:flex items-center justify-center text-[9.5px] font-medium text-[#52555C]">
                      on canvas
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#059669]">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      <span>Meet Hopper · Liquid Glass Guide</span>
                    </span>
                    <div aria-live="polite">
                      {boopReaction && (
                        <span className="inline-flex items-center rounded-full border border-[#059669]/35 bg-[#059669]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#047857] shadow-xs">
                          {boopReaction}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-sm sm:text-base font-medium leading-snug text-[#141517]">
                    &ldquo;Hi, I&apos;m Hopper — {formattedDocs} official Rhino 9.4 docs packed
                    into liquid glass. I&apos;ll jump along beside you.&rdquo;
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive 1-Second GH1->GH2 Trick Flip Card */}
            <div style={{ perspective: "900px" }} className="relative h-[88px] sm:h-[78px] w-full">
              <div
                style={{
                  transformStyle: "preserve-3d",
                  transform: trickFlipped ? "rotateX(180deg)" : "rotateX(0deg)",
                }}
                className="hopper-flip-inner relative h-full w-full"
              >
                {/* Front Face: Amber GH1 */}
                <div
                  style={{ backfaceVisibility: "hidden" }}
                  className="absolute inset-0 flex items-center justify-between gap-2 sm:gap-3 rounded-2xl border border-[#D97706]/30 bg-white/45 px-3 sm:px-4"
                >
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <span className="rounded bg-[#D97706]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#B45309]">
                      GH1
                    </span>
                    <span className="rounded-lg border border-[#D97706]/35 bg-[#D97706]/10 px-2 sm:px-2.5 py-1 font-mono text-[11px] sm:text-xs font-semibold text-[#B45309]">
                      Clean Tree
                    </span>
                    <span className="font-mono text-[11px] sm:text-xs font-bold text-[#52555C]">+</span>
                    <span className="rounded-lg border border-[#D97706]/35 bg-[#D97706]/10 px-2 sm:px-2.5 py-1 font-mono text-[11px] sm:text-xs font-semibold text-[#B45309]">
                      Graft
                    </span>
                  </div>
                  <span className="tabular-mono hidden sm:inline text-[10.5px] text-[#52555C]">
                    Click Quick Trick ↻
                  </span>
                </div>

                {/* Back Face: Emerald GH2 */}
                <div
                  style={{
                    backfaceVisibility: "hidden",
                    transform: "rotateX(180deg)",
                  }}
                  className="absolute inset-0 flex items-center justify-between gap-2 sm:gap-3 rounded-2xl border border-[#059669]/40 bg-[#059669]/[0.12] px-3 sm:px-4"
                >
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <span className="rounded bg-[#059669]/20 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#047857]">
                      GH2
                    </span>
                    <span className="font-mono text-[11px] sm:text-xs font-semibold text-[#141517]">
                      Clean Tree + Graft →{" "}
                      <span className="text-[#047857]">●● Pin Modifiers</span>
                    </span>
                  </div>
                  <div className="hidden sm:flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/75 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#047857]">
                      <span className="h-2 w-2 rounded-full bg-[#059669]" />
                      Clean
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/75 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#047857]">
                      <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                      Graft
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Three Tactile 1-Click Friendship Buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleBoopHopper}
                className="inline-flex items-center gap-2 rounded-full border border-[#059669]/30 bg-white/65 px-4 py-2 text-xs font-semibold text-[#141517] transition-all hover:-translate-y-0.5 hover:border-[#059669] hover:text-[#047857]"
              >
                <Hand className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                <span>Boop Hopper</span>
              </button>

              <button
                type="button"
                onClick={handleQuickTrick}
                className="inline-flex items-center gap-2 rounded-full border border-[#141517]/15 bg-white/65 px-4 py-2 text-xs font-semibold text-[#141517] transition-all hover:-translate-y-0.5 hover:border-[#059669] hover:text-[#047857]"
              >
                <Wand2 className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                <span>Quick Trick</span>
              </button>

              <button
                type="button"
                onClick={handleLetsGo}
                aria-label="Let's Go ↓"
                className="inline-flex w-full sm:w-auto sm:ml-auto items-center justify-center gap-2 rounded-full bg-[#141517] px-5 py-2 text-xs font-semibold text-[#F4F3EE] shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#047857]"
              >
                <span>Let&apos;s Go</span>
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Compact Scroll Mode Toggle Pill */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#141517]/10 pt-3.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#52555C]">
                  Scroll Mode:
                </span>
                <div
                  role="group"
                  aria-label="Hopper scroll mode"
                  className="inline-flex items-center rounded-full border border-[#141517]/12 bg-white/65 p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => setHopperScrollMode("iconography")}
                    aria-pressed={hopperScrollMode === "iconography"}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                      hopperScrollMode === "iconography"
                        ? "bg-[#047857] text-white"
                        : "text-[#52555C] hover:text-[#141517]"
                    }`}
                  >
                    Iconography
                  </button>
                  <button
                    type="button"
                    onClick={() => setHopperScrollMode("tutor-hints")}
                    aria-pressed={hopperScrollMode === "tutor-hints"}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                      hopperScrollMode === "tutor-hints"
                        ? "bg-[#141517] text-[#F4F3EE]"
                        : "text-[#52555C] hover:text-[#141517]"
                    }`}
                  >
                    Ask Anytime
                  </button>
                </div>
              </div>

              {hopperScrollMode === "tutor-hints" && (
                <button
                  type="button"
                  onClick={() => openAskHopper()}
                  className="inline-flex items-center gap-1 rounded-full border border-[#059669]/30 bg-[#059669]/10 px-3 py-1 font-mono text-[10.5px] font-semibold text-[#047857] hover:bg-[#059669]/18"
                >
                  <span>Ask now ↗</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
