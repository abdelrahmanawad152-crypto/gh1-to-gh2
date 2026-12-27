"use client";

import React, { useEffect, useRef, useState } from "react";

export type HopperMood = "idle" | "crouch" | "leap" | "boop" | "nap";

interface HopperSpriteProps {
  mood: HopperMood;
  velocityRef: React.RefObject<{ vx: number; vy: number }>;
  hovered: boolean;
}

interface VerletNode {
  x: number;
  y: number;
  oldX: number;
  oldY: number;
}

function createAntennaChain(baseX: number, baseY: number, dirX: number): VerletNode[] {
  return Array.from({ length: 5 }, (_, i) => {
    const x = baseX + dirX * i * 3.2;
    const y = baseY - i * 4.4;
    return { x, y, oldX: x, oldY: y };
  });
}

function stepChain(
  nodes: VerletNode[],
  anchorX: number,
  anchorY: number,
  dirX: number,
  vx: number,
  vy: number,
  time: number,
  phase: number
) {
  const segLen = 4.9;
  const damping = 0.84;

  nodes[0].x = anchorX;
  nodes[0].y = anchorY;
  nodes[0].oldX = anchorX;
  nodes[0].oldY = anchorY;

  for (let i = 1; i < nodes.length; i++) {
    const n = nodes[i];
    const velX = (n.x - n.oldX) * damping;
    const velY = (n.y - n.oldY) * damping;
    n.oldX = n.x;
    n.oldY = n.y;

    const breeze = Math.sin(time * 0.0032 + phase + i * 0.6) * 0.16;
    const springUp = -0.58;
    const springOut = dirX * 0.24;

    n.x += velX + springOut + breeze - vx * 0.045;
    n.y += velY + springUp - vy * 0.045;
  }

  for (let iter = 0; iter < 4; iter++) {
    nodes[0].x = anchorX;
    nodes[0].y = anchorY;
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i];
      const b = nodes[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      const diff = (dist - segLen) / dist;
      if (i === 0) {
        b.x -= dx * diff;
        b.y -= dy * diff;
      } else {
        a.x += dx * diff * 0.5;
        a.y += dy * diff * 0.5;
        b.x -= dx * diff * 0.5;
        b.y -= dy * diff * 0.5;
      }
    }
  }
}

function chainToSvgPath(nodes: VerletNode[]): string {
  if (nodes.length < 2) return "";
  let d = `M ${nodes[0].x.toFixed(2)} ${nodes[0].y.toFixed(2)}`;
  for (let i = 1; i < nodes.length - 1; i++) {
    const mx = ((nodes[i].x + nodes[i + 1].x) * 0.5).toFixed(2);
    const my = ((nodes[i].y + nodes[i + 1].y) * 0.5).toFixed(2);
    d += ` Q ${nodes[i].x.toFixed(2)} ${nodes[i].y.toFixed(2)} ${mx} ${my}`;
  }
  const last = nodes[nodes.length - 1];
  d += ` T ${last.x.toFixed(2)} ${last.y.toFixed(2)}`;
  return d;
}

export function HopperSprite({ mood, velocityRef, hovered }: HopperSpriteProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const leftAntennaRef = useRef<SVGPathElement | null>(null);
  const rightAntennaRef = useRef<SVGPathElement | null>(null);
  const leftTipRef = useRef<SVGCircleElement | null>(null);
  const rightTipRef = useRef<SVGCircleElement | null>(null);
  const leftPupilRef = useRef<SVGCircleElement | null>(null);
  const rightPupilRef = useRef<SVGCircleElement | null>(null);

  const [blinking, setBlinking] = useState(false);

  // Natural eye blink timer
  useEffect(() => {
    if (mood === "nap") return;
    let timeoutId = 0;
    let resetId = 0;

    const scheduleBlink = () => {
      const delay = 2700 + Math.random() * 2600;
      timeoutId = window.setTimeout(() => {
        setBlinking(true);
        resetId = window.setTimeout(() => {
          setBlinking(false);
          scheduleBlink();
        }, 130);
      }, delay);
    };

    scheduleBlink();
    return () => {
      window.clearTimeout(timeoutId);
      window.clearTimeout(resetId);
    };
  }, [mood]);

  // Cursor-tracking pupils (direct DOM transforms for zero re-render overhead)
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.68;
      const cy = rect.top + rect.height * 0.42;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const maxOffset = 2.1;
      const scale = Math.min(maxOffset, dist * 0.014) / dist;
      const ox = (dx * scale).toFixed(2);
      const oy = (dy * scale).toFixed(2);

      if (leftPupilRef.current) {
        leftPupilRef.current.setAttribute("transform", `translate(${ox}, ${oy})`);
      }
      if (rightPupilRef.current) {
        rightPupilRef.current.setAttribute("transform", `translate(${ox}, ${oy})`);
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, []);

  // Verlet spring whip-antennae simulation
  useEffect(() => {
    const leftChain = createAntennaChain(46, 20, -0.35);
    const rightChain = createAntennaChain(53, 19, 0.45);

    const drawStatic = () => {
      if (leftAntennaRef.current) leftAntennaRef.current.setAttribute("d", chainToSvgPath(leftChain));
      if (rightAntennaRef.current) rightAntennaRef.current.setAttribute("d", chainToSvgPath(rightChain));
      if (leftTipRef.current) {
        leftTipRef.current.setAttribute("cx", leftChain[4].x.toFixed(2));
        leftTipRef.current.setAttribute("cy", leftChain[4].y.toFixed(2));
      }
      if (rightTipRef.current) {
        rightTipRef.current.setAttribute("cx", rightChain[4].x.toFixed(2));
        rightTipRef.current.setAttribute("cy", rightChain[4].y.toFixed(2));
      }
    };

    drawStatic();

    const reducedQuery =
      typeof window !== "undefined" && window.matchMedia
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    if (reducedQuery?.matches || mood === "nap") return;

    let rafId = 0;
    const tick = (time: number) => {
      if (document.hidden || reducedQuery?.matches) {
        rafId = 0;
        return;
      }
      const vel = velocityRef.current ?? { vx: 0, vy: 0 };
      const crouchDrop = mood === "crouch" ? 3 : 0;

      stepChain(leftChain, 46, 20 + crouchDrop, -0.42, vel.vx, vel.vy, time, 0);
      stepChain(rightChain, 53, 19 + crouchDrop, 0.48, vel.vx, vel.vy, time, 1.4);
      drawStatic();

      rafId = window.requestAnimationFrame(tick);
    };

    const syncLoop = () => {
      if (document.hidden || reducedQuery?.matches) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    document.addEventListener("visibilitychange", syncLoop);
    reducedQuery?.addEventListener("change", syncLoop);
    syncLoop();
    return () => {
      document.removeEventListener("visibilitychange", syncLoop);
      reducedQuery?.removeEventListener("change", syncLoop);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [mood, velocityRef]);

  const bodyTransform =
    mood === "crouch"
      ? "translate(0 3.5) scale(1.06 0.88)"
      : mood === "leap"
      ? "translate(0 -1) rotate(-10 36 42) scale(0.95 1.05)"
      : mood === "boop"
      ? "translate(0 -2) scale(1.05 0.96)"
      : hovered
      ? "translate(0 -1.5)"
      : "";

  return (
    <div className="relative h-[48px] w-[52px] select-none overflow-visible">
      <svg
        ref={svgRef}
        viewBox="0 0 72 68"
        width={68}
        height={64}
        className="pointer-events-none absolute -left-2 -top-3 overflow-visible"
        style={{ filter: "drop-shadow(0 3px 3px rgba(5, 150, 105, 0.22))" }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="hopper-glass-shell" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#A7F3D0" stopOpacity="0.88" />
            <stop offset="48%" stopColor="#10B981" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#047857" stopOpacity="0.88" />
          </linearGradient>

          <radialGradient id="hopper-pear-core" cx="42%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#ECFDF5" />
            <stop offset="45%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#059669" />
          </radialGradient>

          <linearGradient id="hopper-wing-glass" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#34D399" stopOpacity="0.28" />
          </linearGradient>
        </defs>

        {/* Verlet spring whip-antennae */}
        <path
          ref={leftAntennaRef}
          d="M 46 20 Q 43 11 39 5"
          fill="none"
          stroke="#059669"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          ref={rightAntennaRef}
          d="M 53 19 Q 57 10 61 4"
          fill="none"
          stroke="#059669"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle ref={leftTipRef} cx="39" cy="5" r="1.9" fill="#10B981" stroke="#FFFFFF" strokeWidth="0.8" />
        <circle ref={rightTipRef} cx="61" cy="4" r="1.9" fill="#10B981" stroke="#FFFFFF" strokeWidth="0.8" />

        <g
          transform={bodyTransform}
          style={{
            transformOrigin: "36px 52px",
            transition: "transform 160ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {/* Soft ground contact shadow */}
          <ellipse cx="36" cy="60.5" rx="19" ry="3.2" fill="#141517" opacity="0.12" />

          {/* Back bent hind spring leg */}
          <path
            d="M 27 45 L 17 31 L 12 56 L 20 57"
            fill="none"
            stroke="#047857"
            strokeWidth="3.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.72"
          />

          {/* Main blown-emerald glass abdomen & thorax capsule */}
          <path
            d="M 14 45 C 14 37, 24 33, 38 33 C 51 33, 59 38, 59 44 C 59 51, 49 55, 34 55 C 21 55, 14 51, 14 45 Z"
            fill="url(#hopper-glass-shell)"
            stroke="rgba(255,255,255,0.82)"
            strokeWidth="1.35"
          />

          {/* Subsurface glowing Pear core inside torso */}
          <g className="animate-pear-pulse">
            <path
              d="M 33.5 39.2 C 35.6 39.2, 37.3 41.2, 38.2 43.8 C 39.2 46.7, 37.6 50.2, 33.5 50.2 C 29.4 50.2, 27.8 46.7, 28.8 43.8 C 29.7 41.2, 31.4 39.2, 33.5 39.2 Z"
              fill="url(#hopper-pear-core)"
              opacity="0.92"
            />
            <circle cx="32.2" cy="43.5" r="1.3" fill="#FFFFFF" opacity="0.78" />
          </g>

          {/* Translucent folded forewing with shimmer */}
          <path
            d="M 28 36 C 21 35, 14 40, 12 46 C 21 47, 33 44, 39 38 C 36 36, 32 36, 28 36 Z"
            fill="url(#hopper-wing-glass)"
            stroke="rgba(255,255,255,0.75)"
            strokeWidth="1"
            className={hovered || mood === "leap" ? "animate-wing-shimmer" : ""}
          />

          {/* Front & middle glass legs */}
          <path
            d="M 42 52 L 40 59 M 50 51 L 52 59"
            stroke="#047857"
            strokeWidth="2.4"
            strokeLinecap="round"
          />

          {/* Foreground bent spring hind leg */}
          <path
            d="M 33 45 L 22 27 L 16 57 L 25 58"
            fill="none"
            stroke="#059669"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 32 43 L 22 28 L 17 55"
            fill="none"
            stroke="rgba(255,255,255,0.7)"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Blown-glass head */}
          <circle
            cx="50"
            cy="28"
            r="10.5"
            fill="url(#hopper-glass-shell)"
            stroke="rgba(255,255,255,0.85)"
            strokeWidth="1.35"
          />

          {/* Directional top-left specular rim on head */}
          <path
            d="M 42.5 24.5 A 8.5 8.5 0 0 1 52.5 19.5"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.82"
          />

          {/* Eyes */}
          {mood === "nap" || blinking ? (
            <g stroke="#141517" strokeWidth="1.7" strokeLinecap="round" fill="none">
              <path d="M 43.2 27.6 Q 46 29.6 48.8 27.6" />
              <path d="M 51.6 27.6 Q 54.4 29.6 57.2 27.6" />
            </g>
          ) : mood === "boop" ? (
            <g stroke="#141517" strokeWidth="1.9" strokeLinecap="round" fill="none">
              <path d="M 43.2 28.5 Q 46 24.5 48.8 28.5" />
              <path d="M 51.6 28.5 Q 54.4 24.5 57.2 28.5" />
            </g>
          ) : (
            <g>
              <circle cx="46" cy="27.2" r="3.6" fill="#FFFFFF" stroke="#047857" strokeWidth="0.7" />
              <circle cx="54.4" cy="27.2" r="3.6" fill="#FFFFFF" stroke="#047857" strokeWidth="0.7" />
              <g ref={leftPupilRef}>
                <circle cx="46" cy="27.2" r="1.7" fill="#141517" />
                <circle cx="45.3" cy="26.4" r="0.65" fill="#FFFFFF" />
              </g>
              <g ref={rightPupilRef}>
                <circle cx="54.4" cy="27.2" r="1.7" fill="#141517" />
                <circle cx="53.7" cy="26.4" r="0.65" fill="#FFFFFF" />
              </g>
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}
