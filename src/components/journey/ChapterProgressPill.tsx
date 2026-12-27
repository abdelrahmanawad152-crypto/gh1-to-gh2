"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronUp } from "lucide-react";
import { BEAT_META, useJourneyScroll, type BeatId } from "./JourneyScrollContext";
import { updatePointerSheen } from "@/lib/gh2-search-client";

const FULL_BEATS: { id: BeatId; full: string }[] = [
  { id: "ch0-hero", full: "00 Intro" },
  { id: "ch1-pears", full: "1.1 Pears" },
  { id: "ch1-meta", full: "1.2 Meta #" },
  { id: "ch1-modifiers", full: "1.3 Pins" },
  { id: "ch1-wireless", full: "1.4 Shout" },
  { id: "ch2-optics", full: "02 Optics" },
  { id: "ch3-interface", full: "03 UI" },
  { id: "ch4-bridge", full: "04 Bridge" },
  { id: "ch5-sandbox", full: "05 Sandbox" },
];

export function ChapterProgressPill() {
  const { activeBeat, scrollToTarget, subscribeScroll } = useJourneyScroll();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [hoverOpen, setHoverOpen] = useState(false);
  const containerRef = useRef<HTMLElement | null>(null);
  const hairlineRef = useRef<HTMLDivElement | null>(null);
  const compactPctRef = useRef<HTMLSpanElement | null>(null);
  const lastPctRef = useRef<number>(-1);

  const isMenuOpen = drawerOpen || hoverOpen;
  const activeBeatLabel =
    FULL_BEATS.find((b) => b.id === activeBeat)?.full ?? BEAT_META[activeBeat].code;

  useEffect(() => {
    return subscribeScroll((snap) => {
      if (hairlineRef.current) {
        hairlineRef.current.style.transform = `scaleX(${snap.scrollProgress.toFixed(4)})`;
      }
      const pct = Math.round(snap.scrollProgress * 100);
      if (pct === lastPctRef.current) return;
      lastPctRef.current = pct;
      if (compactPctRef.current) compactPctRef.current.textContent = `${pct}%`;
    });
  }, [subscribeScroll]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node | null)) {
        setDrawerOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
        setHoverOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen]);

  return (
    <>
      {/* Mobile Razor-Thin Top Progress Hairline (< 768px) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-14 z-40 h-[2px] bg-[#141517]/10 md:hidden"
      >
        <div
          ref={hairlineRef}
          style={{ transform: "scaleX(0)" }}
          className="h-full w-full origin-left bg-[#059669]"
        />
      </div>

      {/* Compact Tablet & Desktop Floating Progress Pill (>= 768px) */}
      <aside
        ref={containerRef}
        aria-label="Chapter scroll progress"
        onMouseEnter={() => setHoverOpen(true)}
        onMouseLeave={() => setHoverOpen(false)}
        className="fixed bottom-5 left-6 z-40 hidden md:block"
      >
        {/* Expandable Beat Jump Drawer */}
        {isMenuOpen && (
          <div className="absolute bottom-full left-0 pb-2">
            <nav
              aria-label="Jump to journey beat"
              onPointerMove={updatePointerSheen}
              className="liquid-glass-panel liquid-glass-sheen flex min-w-[168px] flex-col gap-0.5 rounded-[20px] p-1.5"
            >
              {FULL_BEATS.map((beat) => {
                const isActive = activeBeat === beat.id;
                return (
                  <button
                    key={beat.id}
                    type="button"
                    onClick={() => {
                      scrollToTarget(beat.id);
                      setDrawerOpen(false);
                      setHoverOpen(false);
                    }}
                    title={BEAT_META[beat.id].label}
                    className={`flex items-center justify-between gap-3 rounded-full px-3 py-1.5 text-left text-[11px] font-medium tracking-tight transition-colors whitespace-nowrap ${
                      isActive
                        ? "bg-[#047857] text-white shadow-xs"
                        : "text-[#52555C] hover:bg-[#141517]/6 hover:text-[#141517]"
                    }`}
                  >
                    <span>{beat.full}</span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-white/90"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        )}

        {/* Default Compact Pill: Active Beat + % + Chevron */}
        <button
          type="button"
          onClick={() => setDrawerOpen((prev) => !prev)}
          onPointerMove={updatePointerSheen}
          aria-expanded={isMenuOpen}
          aria-label="Toggle chapter progress beat switcher"
          className="liquid-glass-pill liquid-glass-sheen flex h-9 items-center gap-2 px-3 text-[11px] font-semibold text-[#141517] hover:text-[#047857] whitespace-nowrap"
        >
          <span
            aria-hidden="true"
            className="h-2 w-2 shrink-0 rounded-full bg-[#059669]"
          />
          <span>{activeBeatLabel}</span>
          <span
            ref={compactPctRef}
            className="tabular-mono border-l border-[#141517]/12 pl-2 text-[10.5px] font-medium text-[#52555C]"
          >
            0%
          </span>
          <ChevronUp
            aria-hidden="true"
            className={`h-3 w-3 text-[#52555C] transition-transform duration-150 ${
              isMenuOpen ? "rotate-180 text-[#059669]" : ""
            }`}
          />
        </button>
      </aside>
    </>
  );
}
