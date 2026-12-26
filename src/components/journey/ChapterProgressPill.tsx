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
  const currentMeta = BEAT_META[activeBeat];

  const mobilePctRef = useRef<HTMLSpanElement | null>(null);
  const tabletPctRef = useRef<HTMLSpanElement | null>(null);
  const desktopPctRef = useRef<HTMLSpanElement | null>(null);
  const lastPctRef = useRef<number>(-1);

  useEffect(() => {
    return subscribeScroll((snap) => {
      const pct = Math.round(snap.scrollProgress * 100);
      if (pct === lastPctRef.current) return;
      lastPctRef.current = pct;
      const text = `${pct}%`;
      if (mobilePctRef.current) mobilePctRef.current.textContent = text;
      if (tabletPctRef.current) tabletPctRef.current.textContent = text;
      if (desktopPctRef.current) desktopPctRef.current.textContent = text;
    });
  }, [subscribeScroll]);

  return (
    <aside
      aria-label="Chapter scroll progress"
      className="fixed bottom-4 left-3 z-40 sm:bottom-5 sm:left-6"
    >
      {/* Mobile compact pill (< sm) */}
      <div
        onPointerMove={updatePointerSheen}
        className="sm:hidden liquid-glass-pill liquid-glass-sheen liquid-glass-refract-ring flex h-9 items-center gap-2 px-3"
      >
        <span className="h-2 w-2 rounded-full bg-[#047857]" />
        <span className="tabular-mono text-[11px] font-semibold text-[#141517]">
          {currentMeta.code}
        </span>
        <span ref={mobilePctRef} className="tabular-mono text-[11px] text-[#52555C]">
          0%
        </span>
      </div>

      {/* Tablet compact 6-chapter switcher (sm .. xl) */}
      <div
        onPointerMove={updatePointerSheen}
        className="hidden sm:flex xl:hidden liquid-glass-pill liquid-glass-sheen liquid-glass-refract-ring items-center gap-1 p-1"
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
        className="hidden xl:flex liquid-glass-pill liquid-glass-sheen liquid-glass-refract-ring items-center gap-1 p-1"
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
  );
}
