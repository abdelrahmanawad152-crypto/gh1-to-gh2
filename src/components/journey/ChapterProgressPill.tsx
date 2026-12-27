"use client";

import React, { useEffect, useRef } from "react";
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

const TABLET_CHAPTERS: {
  code: string;
  target: BeatId;
  match: (beat: BeatId) => boolean;
}[] = [
  { code: "00", target: "ch0-hero", match: (b) => b === "ch0-hero" },
  { code: "01", target: "ch1-pears", match: (b) => b.startsWith("ch1-") },
  { code: "02", target: "ch2-optics", match: (b) => b === "ch2-optics" },
  { code: "03", target: "ch3-interface", match: (b) => b === "ch3-interface" },
  { code: "04", target: "ch4-bridge", match: (b) => b === "ch4-bridge" },
  { code: "05", target: "ch5-sandbox", match: (b) => b === "ch5-sandbox" },
];

export function ChapterProgressPill() {
  const { activeBeat, scrollToTarget, subscribeScroll } = useJourneyScroll();

  const hairlineRef = useRef<HTMLDivElement | null>(null);
  const tabletPctRef = useRef<HTMLSpanElement | null>(null);
  const desktopPctRef = useRef<HTMLSpanElement | null>(null);
  const lastPctRef = useRef<number>(-1);

  useEffect(() => {
    return subscribeScroll((snap) => {
      if (hairlineRef.current) {
        hairlineRef.current.style.transform = `scaleX(${snap.scrollProgress.toFixed(4)})`;
      }
      const pct = Math.round(snap.scrollProgress * 100);
      if (pct === lastPctRef.current) return;
      lastPctRef.current = pct;
      const text = `${pct}%`;
      if (tabletPctRef.current) tabletPctRef.current.textContent = text;
      if (desktopPctRef.current) desktopPctRef.current.textContent = text;
    });
  }, [subscribeScroll]);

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

      {/* Tablet & Desktop Floating Progress Pill (>= 768px) */}
      <aside
        aria-label="Chapter scroll progress"
        className="fixed bottom-5 left-6 z-40 hidden md:block"
      >
        {/* Tablet compact 6-chapter switcher (md .. xl) */}
        <div
          onPointerMove={updatePointerSheen}
          className="flex xl:hidden liquid-glass-pill liquid-glass-sheen items-center gap-1 p-1"
        >
          {TABLET_CHAPTERS.map((ch) => {
            const isActive = ch.match(activeBeat);
            return (
              <button
                key={ch.code}
                type="button"
                onClick={() => scrollToTarget(ch.target)}
                title={BEAT_META[ch.target].label}
                className={`tabular-mono rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  isActive
                    ? "bg-[#047857] text-white shadow-xs"
                    : "text-[#52555C] hover:text-[#141517]"
                }`}
              >
                {ch.code}
              </button>
            );
          })}
          <span
            ref={tabletPctRef}
            className="tabular-mono pl-1 pr-2.5 text-[11px] text-[#52555C]"
          >
            0%
          </span>
        </div>

        {/* Desktop full 9-beat switcher (xl+) */}
        <div
          onPointerMove={updatePointerSheen}
          className="hidden xl:flex liquid-glass-pill liquid-glass-sheen items-center gap-1 p-1"
        >
          {FULL_BEATS.map((beat) => {
            const isActive = activeBeat === beat.id;
            return (
              <button
                key={beat.id}
                type="button"
                onClick={() => scrollToTarget(beat.id)}
                title={BEAT_META[beat.id].label}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium tracking-tight transition-colors ${
                  isActive
                    ? "bg-[#047857] text-white shadow-xs"
                    : "text-[#52555C] hover:text-[#141517]"
                }`}
              >
                {beat.full}
              </button>
            );
          })}
          <span
            ref={desktopPctRef}
            className="tabular-mono pl-1.5 pr-2.5 text-[11px] text-[#52555C]"
          >
            0%
          </span>
        </div>
      </aside>
    </>
  );
}
