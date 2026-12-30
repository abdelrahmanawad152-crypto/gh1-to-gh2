"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  type BloatKey,
  type DisplayRuleMode,
  type PavilionScene,
} from "@/v2/engine/pavilionScene";
import { Spring, clamp, isReducedMotion, lerp } from "@/v2/engine/spring";
import {
  VISUAL_HABITS,
  matchLocalHabit,
  type VisualHabit,
} from "@/v2/data/habits";
import { SHIFTS_DATA } from "@/v2/data/shifts/shiftsData";

export interface WorkbenchActProps {
  sceneRef: React.RefObject<PavilionScene | null>;
  mobileSim: boolean;
  initialMode?: 0 | 1;
  onModeChange?: (mode: 0 | 1) => void;
  onJumpToAct2Shift: (shiftIndex: number) => void;
}

interface BloatMetaItem {
  targetHost: "spine" | "twist" | "rotate" | "loft";
  targetPort: string;
  eyebrow: string;
  text: string;
}

const BLOAT_ORDER: BloatKey[] = [
  "clean",
  "reverse",
  "graft",
  "radians",
  "anemone",
  "spaghetti",
  "material",
  "preview",
];

const BLOAT_META: Record<BloatKey, BloatMetaItem> = {
  clean: {
    targetHost: "loft",
    targetPort: "p-loft-ribs",
    eyebrow: "PIN MODIFIERS",
    text: "Clean Tree is now an inline Ø pip on the Loft Pavilion Ribs pin. All 3 null rib faults cleared.",
  },
  reverse: {
    targetHost: "loft",
    targetPort: "p-loft-ribs",
    eyebrow: "PIN MODIFIERS",
    text: "Reverse moved onto the Ribs pin as pip ⇄. The 36 ribs flipped in one wave with zero extra wires.",
  },
  graft: {
    targetHost: "loft",
    targetPort: "p-loft-ribs",
    eyebrow: "PIN MODIFIERS",
    text: "Graft snapped onto the Ribs pin as pip ↑. Modifiers always run in one fixed internal order.",
  },
  radians: {
    targetHost: "rotate",
    targetPort: "p-rot-ang",
    eyebrow: "NATIVE ANGLES",
    text: "Radians is gone. Rotate Rib now reads native ∠ degrees directly from the Twist slider.",
  },
  anemone: {
    targetHost: "spine",
    targetPort: "p-spine-out",
    eyebrow: "NATIVE LOOPS",
    text: "Anemone collapsed into a native Loop ×36 Cluster on Spine Curve. No external plugin is needed.",
  },
  spaghetti: {
    targetHost: "loft",
    targetPort: "p-loft-ribs",
    eyebrow: "SHOUT & LISTEN",
    text: "The long crossing wire snapped into wireless Shout [Spine] and Listen [Spine] channels.",
  },
  material: {
    targetHost: "loft",
    targetPort: "p-loft-ribs",
    eyebrow: "PEARS & METADATA",
    text: "Material List bound directly into Pear Metadata. Every 3rd rib material mismatch is resolved.",
  },
  preview: {
    targetHost: "loft",
    targetPort: "p-loft-out",
    eyebrow: "DISPLAY RULES",
    text: "Custom Preview became a live Display Rule on Loft Pavilion. Click Travertine, Torsion, or Daylight.",
  },
};

type DraggableBloatKey = Exclude<BloatKey, "spaghetti">;

const DRAGGABLE_BLOAT_KEYS: DraggableBloatKey[] = [
  "anemone",
  "radians",
  "clean",
  "reverse",
  "graft",
  "material",
  "preview",
];

type HostKey = "spine" | "twist" | "rotate" | "loft";

interface HopperCitation {
  title: string;
  category: string;
  slug: string;
  internalHref: string;
  officialUrl: string;
}

interface HopperInlineResult {
  question: string;
  answer: string;
  mode: "gemini-rag" | "local-grounded" | "local-fallback";
  model: string | null;
  iconEquation: string;
  citations: HopperCitation[];
  note?: string;
}

interface InlineHistoryTurn {
  role: "user" | "assistant";
  content: string;
}

function createInitialCleaned(): Record<BloatKey, boolean> {
  return {
    clean: false,
    reverse: false,
    graft: false,
    radians: false,
    anemone: false,
    spaghetti: false,
    material: false,
    preview: false,
  };
}

function pCenter(id: string, rect: DOMRect): { x: number; y: number } | null {
  const el = document.getElementById(id);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return {
    x: r.left + r.width * 0.5 - rect.left,
    y: r.top + r.height * 0.5 - rect.top,
  };
}

function bezier(
  a: { x: number; y: number } | null,
  b: { x: number; y: number } | null
): string {
  if (!a || !b) return "";
  const dx = Math.max(24, Math.abs(b.x - a.x) * 0.45);
  return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} C ${(a.x + dx).toFixed(1)} ${a.y.toFixed(1)}, ${(b.x - dx).toFixed(1)} ${b.y.toFixed(1)}, ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

function sampleCubic(
  a: { x: number; y: number } | null,
  b: { x: number; y: number } | null,
  t: number
): { x: number; y: number } {
  if (!a || !b) return { x: 0, y: 0 };
  const dx = Math.max(24, Math.abs(b.x - a.x) * 0.45);
  const c1x = a.x + dx;
  const c1y = a.y;
  const c2x = b.x - dx;
  const c2y = b.y;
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

function renderCodeAndMathSegments(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\$[A-Za-z0-9_]+\$)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="font-v2-mono text-[11px] px-1 py-0.5 rounded-[2px] border border-white/[0.1] bg-[#0B0C0E]/80 text-[#34D399]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("$") && part.endsWith("$") && part.length > 2) {
      return (
        <code key={idx} className="font-v2-mono text-[11px] text-[#D8C7A8]">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderInlineMarkdownSegments(text: string): React.ReactNode[] {
  const parts = text.split(
    /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*|\$[A-Za-z0-9_]+\$)/g
  );
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-medium text-[#F6F2EA]">
          {renderCodeAndMathSegments(part.slice(2, -2))}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="font-v2-mono text-[11px] px-1 py-0.5 rounded-[2px] border border-white/[0.1] bg-[#0B0C0E]/80 text-[#34D399]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (
      part.startsWith("*") &&
      part.endsWith("*") &&
      !part.startsWith("**") &&
      part.length > 2
    ) {
      return (
        <em key={idx} className="italic text-[#F6F2EA]/92">
          {renderCodeAndMathSegments(part.slice(1, -1))}
        </em>
      );
    }
    if (part.startsWith("$") && part.endsWith("$") && part.length > 2) {
      return (
        <code key={idx} className="font-v2-mono text-[11px] text-[#D8C7A8]">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function HopperFormattedAnswer({ answer }: { answer: string }) {
  type Block =
    | { type: "code"; lang: string; text: string }
    | { type: "heading"; text: string }
    | { type: "bullet"; marker: string; text: string }
    | { type: "paragraph"; text: string };

  const blocks: Block[] = [];
  const lines = answer.split(/\r?\n/);
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i++;
      continue;
    }
    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: "code", lang, text: codeLines.join("\n") });
      continue;
    }
    const headingMatch = trimmed.match(/^#{1,4}\s+(.*)$/);
    if (headingMatch) {
      blocks.push({ type: "heading", text: headingMatch[1] });
      i++;
      continue;
    }
    const bulletMatch = trimmed.match(/^(?:[-*]|\d+\.)\s+(.*)$/);
    if (bulletMatch) {
      const numMatch = trimmed.match(/^(\d+\.)\s+/);
      blocks.push({
        type: "bullet",
        marker: numMatch ? numMatch[1] : "·",
        text: bulletMatch[1],
      });
      i++;
      continue;
    }
    blocks.push({ type: "paragraph", text: trimmed });
    i++;
  }

  return (
    <div className="space-y-1.5 text-[12.5px] font-light leading-[1.6] text-[#F6F2EA]/88">
      {blocks.map((block, idx) => {
        if (block.type === "code") {
          return (
            <pre
              key={idx}
              className="my-1.5 px-3 py-2 rounded-[3px] border border-white/[0.1] bg-[#0B0C0E]/85 font-v2-mono text-[11px] leading-[1.55] text-[#34D399] overflow-x-auto select-text"
            >
              <code>{block.text}</code>
            </pre>
          );
        }
        if (block.type === "heading") {
          return (
            <div
              key={idx}
              className="font-v2-mono text-[10.5px] uppercase tracking-[0.12em] text-[#D8C7A8] pt-1"
            >
              {renderInlineMarkdownSegments(block.text)}
            </div>
          );
        }
        if (block.type === "bullet") {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-[#34D399] font-v2-mono text-[10px] mt-0.5 shrink-0">
                {block.marker}
              </span>
              <span>{renderInlineMarkdownSegments(block.text)}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineMarkdownSegments(block.text)}</p>;
      })}
    </div>
  );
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

function applyHabitMorphFrame(
  svg: SVGSVGElement,
  habit: VisualHabit,
  m: number
): void {
  const slots = getSvgSlots(svg);
  const cm = clamp(m, 0, 1);
  const gh1A = clamp(1 - cm * 1.35, 0, 1).toFixed(2);
  const gh2A = clamp((cm - 0.15) / 0.85, 0, 1).toFixed(2);

  if (habit.arch === "pin") {
    const hostX = 340;
    const hostY = 44;
    for (let i = 0; i < 3; i++) {
      const bx = lerp(70 + i * 82, hostX + 8, cm);
      const by = lerp(i === 1 ? 82 : 44, hostY + 26, cm);
      const sc = lerp(1, 0.25, cm);
      const box = slots[`pin-box-${i}`];
      setAttr(
        box,
        "transform",
        `translate(${bx.toFixed(1)},${by.toFixed(1)}) scale(${sc.toFixed(2)})`
      );
      setAttr(box, "opacity", gh1A);
    }
    setAttr(slots["pin-wire"], "stroke-opacity", gh2A);
    setAttr(
      slots["pin-host"],
      "transform",
      `translate(${lerp(360, 210, cm).toFixed(1)}, 42)`
    );
    setAttr(
      slots["pin-host-rect"],
      "stroke",
      cm > 0.5 ? "#34D399" : "#D8C7A8"
    );
    setAttr(slots["pin-pips"], "opacity", gh2A);
    return;
  }

  if (habit.arch === "wireless") {
    const isGh2 = cm > 0.5;
    const activeCol = isGh2 ? "#34D399" : "#E6A23C";
    setAttr(slots["wl-left-rect"], "stroke", activeCol);
    setAttr(slots["wl-right-rect"], "stroke", activeCol);
    setAttr(slots["wl-left-text"], "fill", activeCol);
    setAttr(slots["wl-right-text"], "fill", activeCol);
    const leftLabel = isGh2 ? "Shout / .ghdata" : habit.gh1Label;
    const rightLabel = isGh2 ? habit.gh2Label : "Target";
    if (
      slots["wl-left-text"] &&
      slots["wl-left-text"].textContent !== leftLabel
    ) {
      slots["wl-left-text"].textContent = leftLabel;
    }
    if (
      slots["wl-right-text"] &&
      slots["wl-right-text"].textContent !== rightLabel
    ) {
      slots["wl-right-text"].textContent = rightLabel;
    }
    setAttr(slots["wl-gh1"], "opacity", gh1A);
    setAttr(slots["wl-gh2"], "opacity", gh2A);
    return;
  }

  if (habit.arch === "pear") {
    const yTop = lerp(34, 62, cm);
    const yBot = lerp(96, 62, cm);
    setAttr(slots["pear-gh1"], "opacity", gh1A);
    setAttr(slots["pear-top-rect"], "y", yTop.toFixed(1));
    setAttr(slots["pear-top-text"], "y", (yTop + 21).toFixed(1));
    setAttr(slots["pear-bot-rect"], "y", yBot.toFixed(1));
    setAttr(slots["pear-bot-text"], "y", (yBot + 21).toFixed(1));
    setAttr(slots["pear-gh2"], "opacity", gh2A);
    return;
  }

  if (habit.arch === "constraint") {
    setAttr(
      slots["con-gh1"],
      "transform",
      `translate(${lerp(116, 200, cm).toFixed(1)}, 46)`
    );
    setAttr(slots["con-gh1"], "opacity", gh1A);
    setAttr(
      slots["con-gh2"],
      "transform",
      `translate(${lerp(300, 190, cm).toFixed(1)}, 42)`
    );
    setAttr(slots["con-gh2"], "opacity", gh2A);
    return;
  }

  if (habit.arch === "field") {
    setAttr(
      slots["fld-gh1"],
      "transform",
      `translate(${lerp(110, 195, cm).toFixed(1)}, 46)`
    );
    setAttr(slots["fld-gh1"], "opacity", gh1A);
    setAttr(
      slots["fld-gh2"],
      "transform",
      `translate(${lerp(296, 185, cm).toFixed(1)}, 42)`
    );
    setAttr(slots["fld-gh2"], "opacity", gh2A);
    return;
  }

  if (habit.arch === "zoom") {
    setAttr(
      slots["zm-gh1"],
      "transform",
      `translate(${lerp(118, 200, cm).toFixed(1)}, 46)`
    );
    setAttr(slots["zm-gh1"], "opacity", gh1A);
    setAttr(
      slots["zm-gh2"],
      "transform",
      `translate(${lerp(295, 190, cm).toFixed(1)}, 40)`
    );
    setAttr(slots["zm-gh2"], "opacity", gh2A);
    return;
  }

  setAttr(
    slots["def-gh1"],
    "transform",
    `translate(${lerp(130, 210, cm).toFixed(1)}, 46)`
  );
  setAttr(slots["def-gh1"], "opacity", gh1A);
  setAttr(
    slots["def-gh2"],
    "transform",
    `translate(${lerp(290, 195, cm).toFixed(1)}, 44)`
  );
  setAttr(slots["def-gh2"], "opacity", gh2A);
}

function HabitMorphGraphic({
  habit,
  svgRef,
}: {
  habit: VisualHabit;
  svgRef: React.RefObject<SVGSVGElement | null>;
}) {
  return (
    <svg
      ref={svgRef}
      viewBox="0 0 600 164"
      className="w-full h-full block overflow-visible"
      aria-label={`Diagram comparing ${habit.gh1Label} to ${habit.gh2Label}`}
    >
      {habit.arch === "pin" && (
        <>
          {(["Clean", "Reverse", "Graft"] as const).map((label, i) => (
            <g
              key={label}
              data-slot={`pin-box-${i}`}
              transform={`translate(${70 + i * 82}, ${i === 1 ? 82 : 44})`}
            >
              <rect
                width="68"
                height="36"
                rx="4"
                fill="rgba(14,16,20,0.88)"
                stroke="#E6A23C"
              />
              <text
                x="34"
                y="22"
                textAnchor="middle"
                fill="#E6A23C"
                fontFamily="JetBrains Mono, monospace"
                fontSize="9"
              >
                {label}
              </text>
            </g>
          ))}
          <path
            data-slot="pin-wire"
            d="M 110 82 C 200 82, 240 82, 340 82"
            fill="none"
            stroke="#34D399"
            strokeWidth="1.8"
          />
          <g data-slot="pin-host" transform="translate(210, 42)">
            <rect
              data-slot="pin-host-rect"
              width="180"
              height="76"
              rx="5"
              fill="rgba(14,16,20,0.88)"
              stroke="#34D399"
            />
            <text
              x="90"
              y="26"
              textAnchor="middle"
              fill="#F6F2EA"
              fontFamily="Inter, sans-serif"
              fontSize="11"
              fontWeight="500"
            >
              {habit.gh2Label}
            </text>
            <g data-slot="pin-pips">
              <circle
                cx="52"
                cy="52"
                r="10"
                fill="rgba(52,211,153,0.18)"
                stroke="#34D399"
              />
              <text
                x="52"
                y="55"
                textAnchor="middle"
                fill="#34D399"
                fontFamily="JetBrains Mono, monospace"
                fontSize="9.5"
              >
                Ø
              </text>
              <circle
                cx="90"
                cy="52"
                r="10"
                fill="rgba(52,211,153,0.18)"
                stroke="#34D399"
              />
              <text
                x="90"
                y="55"
                textAnchor="middle"
                fill="#34D399"
                fontFamily="JetBrains Mono, monospace"
                fontSize="9.5"
              >
                ⇄
              </text>
              <circle
                cx="128"
                cy="52"
                r="10"
                fill="rgba(52,211,153,0.18)"
                stroke="#34D399"
              />
              <text
                x="128"
                y="55"
                textAnchor="middle"
                fill="#34D399"
                fontFamily="JetBrains Mono, monospace"
                fontSize="9.5"
              >
                ↑
              </text>
            </g>
          </g>
        </>
      )}

      {habit.arch === "wireless" && (
        <>
          <g transform="translate(86, 56)">
            <rect
              data-slot="wl-left-rect"
              width="124"
              height="48"
              rx="4"
              fill="rgba(14,16,20,0.88)"
              stroke="#34D399"
            />
            <text
              data-slot="wl-left-text"
              x="62"
              y="28"
              textAnchor="middle"
              fill="#34D399"
              fontFamily="JetBrains Mono, monospace"
              fontSize="9.5"
            >
              Shout / .ghdata
            </text>
          </g>
          <g transform="translate(390, 56)">
            <rect
              data-slot="wl-right-rect"
              width="124"
              height="48"
              rx="4"
              fill="rgba(14,16,20,0.88)"
              stroke="#34D399"
            />
            <text
              data-slot="wl-right-text"
              x="62"
              y="28"
              textAnchor="middle"
              fill="#34D399"
              fontFamily="JetBrains Mono, monospace"
              fontSize="9.5"
            >
              {habit.gh2Label}
            </text>
          </g>
          <path
            data-slot="wl-gh1"
            d="M 210 80 C 268 150, 332 10, 390 80"
            fill="none"
            stroke="#E6A23C"
            strokeWidth="1.6"
            strokeDasharray="4 3"
          />
          <path
            data-slot="wl-gh2"
            d="M 210 80 Q 300 22 390 80"
            fill="none"
            stroke="#34D399"
            strokeWidth="1.8"
            className="wireless-arc"
          />
        </>
      )}

      {habit.arch === "pear" && (
        <>
          <g data-slot="pear-gh1">
            <rect
              data-slot="pear-top-rect"
              x="96"
              y="34"
              width="124"
              height="34"
              rx="4"
              fill="rgba(14,16,20,0.88)"
              stroke="#E6A23C"
            />
            <text
              data-slot="pear-top-text"
              x="158"
              y="55"
              textAnchor="middle"
              fill="#E6A23C"
              fontFamily="JetBrains Mono, monospace"
              fontSize="9"
            >
              Geo Tree [24]
            </text>
            <rect
              data-slot="pear-bot-rect"
              x="96"
              y="96"
              width="124"
              height="34"
              rx="4"
              fill="rgba(14,16,20,0.88)"
              stroke="#E05A47"
            />
            <text
              data-slot="pear-bot-text"
              x="158"
              y="117"
              textAnchor="middle"
              fill="#E05A47"
              fontFamily="JetBrains Mono, monospace"
              fontSize="9"
            >
              Mat Tree [36]
            </text>
          </g>
          <g data-slot="pear-gh2" transform="translate(200, 46)">
            <rect
              width="200"
              height="68"
              rx="5"
              fill="rgba(14,16,20,0.88)"
              stroke="#34D399"
            />
            <text
              x="100"
              y="28"
              textAnchor="middle"
              fill="#F6F2EA"
              fontFamily="Inter, sans-serif"
              fontSize="11"
              fontWeight="500"
            >
              {habit.gh2Label}
            </text>
            <text
              x="100"
              y="48"
              textAnchor="middle"
              fill="#34D399"
              fontFamily="JetBrains Mono, monospace"
              fontSize="9"
            >
              Geo + Layer + Material
            </text>
          </g>
        </>
      )}

      {habit.arch === "constraint" && (
        <>
          <g data-slot="con-gh1" transform="translate(200, 46)">
            <rect
              width="176"
              height="64"
              rx="5"
              fill="rgba(14,16,20,0.88)"
              stroke="#E05A47"
              strokeDasharray="4 3"
            />
            <text
              x="88"
              y="28"
              textAnchor="middle"
              fill="#E6A23C"
              fontFamily="JetBrains Mono, monospace"
              fontSize="10"
            >
              {habit.gh1Label}
            </text>
            <text
              x="88"
              y="47"
              textAnchor="middle"
              fill="#E05A47"
              fontFamily="JetBrains Mono, monospace"
              fontSize="8.5"
            >
              Free Drift · Over-Twist
            </text>
          </g>
          <g data-slot="con-gh2" transform="translate(190, 42)">
            <rect
              width="220"
              height="72"
              rx="5"
              fill="rgba(14,16,20,0.88)"
              stroke="#34D399"
            />
            <text
              x="110"
              y="30"
              textAnchor="middle"
              fill="#F6F2EA"
              fontFamily="Inter, sans-serif"
              fontSize="11"
              fontWeight="500"
            >
              {habit.gh2Label}
            </text>
            <text
              x="110"
              y="50"
              textAnchor="middle"
              fill="#34D399"
              fontFamily="JetBrains Mono, monospace"
              fontSize="9"
            >
              DOF: 0 · Base Locked · ≤ 72°
            </text>
          </g>
        </>
      )}

      {habit.arch === "field" && (
        <>
          <g data-slot="fld-gh1" transform="translate(195, 46)">
            <rect
              width="178"
              height="64"
              rx="5"
              fill="rgba(14,16,20,0.88)"
              stroke="#E6A23C"
            />
            <text
              x="89"
              y="29"
              textAnchor="middle"
              fill="#E6A23C"
              fontFamily="JetBrains Mono, monospace"
              fontSize="10"
            >
              {habit.gh1Label}
            </text>
            <text
              x="89"
              y="47"
              textAnchor="middle"
              fill="#8F96A3"
              fontFamily="JetBrains Mono, monospace"
              fontSize="8.5"
            >
              sin(u·3π) · Unitless
            </text>
          </g>
          <g data-slot="fld-gh2" transform="translate(185, 42)">
            <rect
              width="230"
              height="72"
              rx="5"
              fill="rgba(14,16,20,0.88)"
              stroke="#34D399"
            />
            <text
              x="115"
              y="29"
              textAnchor="middle"
              fill="#F6F2EA"
              fontFamily="Inter, sans-serif"
              fontSize="11"
              fontWeight="500"
            >
              {habit.gh2Label}
            </text>
            <path
              d="M 38 52 Q 76 38, 115 52 T 192 52"
              fill="none"
              stroke="#34D399"
              strokeWidth="1.5"
            />
          </g>
        </>
      )}

      {habit.arch === "zoom" && (
        <>
          <g data-slot="zm-gh1" transform="translate(200, 46)">
            <rect
              width="172"
              height="64"
              rx="5"
              fill="rgba(14,16,20,0.88)"
              stroke="#E6A23C"
            />
            <text
              x="86"
              y="29"
              textAnchor="middle"
              fill="#E6A23C"
              fontFamily="JetBrains Mono, monospace"
              fontSize="10"
            >
              {habit.gh1Label}
            </text>
            <text
              x="86"
              y="47"
              textAnchor="middle"
              fill="#8F96A3"
              fontFamily="JetBrains Mono, monospace"
              fontSize="8.5"
            >
              Nested Right-Click Menu
            </text>
          </g>
          <g data-slot="zm-gh2" transform="translate(190, 40)">
            <rect
              width="220"
              height="76"
              rx="5"
              fill="rgba(14,16,20,0.88)"
              stroke="#34D399"
            />
            <text
              x="110"
              y="26"
              textAnchor="middle"
              fill="#F6F2EA"
              fontFamily="Inter, sans-serif"
              fontSize="11"
              fontWeight="500"
            >
              {habit.gh2Label}
            </text>
            <rect
              x="64"
              y="40"
              width="38"
              height="20"
              rx="2"
              fill="rgba(52,211,153,0.16)"
              stroke="#34D399"
            />
            <text
              x="83"
              y="54"
              textAnchor="middle"
              fill="#34D399"
              fontFamily="JetBrains Mono, monospace"
              fontSize="9"
            >
              + Pin
            </text>
            <rect
              x="118"
              y="40"
              width="38"
              height="20"
              rx="2"
              fill="rgba(255,255,255,0.04)"
              stroke="rgba(255,255,255,0.2)"
            />
            <text
              x="137"
              y="54"
              textAnchor="middle"
              fill="#D8C7A8"
              fontFamily="JetBrains Mono, monospace"
              fontSize="9"
            >
              − Pin
            </text>
          </g>
        </>
      )}

      {habit.arch !== "pin" &&
        habit.arch !== "wireless" &&
        habit.arch !== "pear" &&
        habit.arch !== "constraint" &&
        habit.arch !== "field" &&
        habit.arch !== "zoom" && (
          <>
            <g data-slot="def-gh1" transform="translate(210, 46)">
              <rect
                width="166"
                height="64"
                rx="5"
                fill="rgba(14,16,20,0.88)"
                stroke="#E6A23C"
              />
              <text
                x="83"
                y="36"
                textAnchor="middle"
                fill="#E6A23C"
                fontFamily="JetBrains Mono, monospace"
                fontSize="10"
              >
                {habit.gh1Label}
              </text>
            </g>
            <g data-slot="def-gh2" transform="translate(195, 44)">
              <rect
                width="210"
                height="68"
                rx="5"
                fill="rgba(14,16,20,0.88)"
                stroke="#34D399"
              />
              <text
                x="105"
                y="38"
                textAnchor="middle"
                fill="#34D399"
                fontFamily="JetBrains Mono, monospace"
                fontSize="10.5"
              >
                {habit.gh2Label}
              </text>
            </g>
          </>
        )}
    </svg>
  );
}

export function WorkbenchAct({
  sceneRef,
  mobileSim,
  initialMode = 0,
  onModeChange,
  onJumpToAct2Shift,
}: WorkbenchActProps) {
  const startMode: 0 | 1 = initialMode === 1 ? 1 : 0;
  const [mode, setMode] = useState<0 | 1>(startMode);
  const [cleaned, setCleaned] = useState<Record<BloatKey, boolean>>(
    createInitialCleaned
  );
  const [lastCleanedKey, setLastCleanedKey] = useState<BloatKey | null>(null);
  const [twistAngle, setTwistAngle] = useState(90);
  const [shaderMode, setShaderMode] = useState<DisplayRuleMode>("travertine");

  // Mode 1: Habit Translator + Real Hopper RAG state
  const [selectedHabitIdx, setSelectedHabitIdx] = useState(0);
  const [habitQuery, setHabitQuery] = useState("");
  const [morphToggleTarget, setMorphToggleTarget] = useState<0 | 1>(1);
  const [hopperOpen, setHopperOpen] = useState(false);
  const [followupInput, setFollowupInput] = useState("");
  const [hopperLoading, setHopperLoading] = useState(false);
  const [hopperAnswer, setHopperAnswer] = useState<HopperInlineResult | null>(
    null
  );
  const [hopperHistory, setHopperHistory] = useState<InlineHistoryTurn[]>([]);
  const [copiedAnswer, setCopiedAnswer] = useState(false);
  const [customLocalFallback, setCustomLocalFallback] = useState<{
    why: string;
    how: string;
    tip: string;
  } | null>(null);

  // DOM refs
  const modeNavRef = useRef<HTMLElement>(null);
  const modeBarRef = useRef<HTMLDivElement>(null);
  const refactorStageRef = useRef<HTMLDivElement>(null);
  const refactorWireSvgRef = useRef<SVGSVGElement>(null);
  const snipBtnRef = useRef<HTMLButtonElement>(null);
  const habitMorphSvgRef = useRef<SVGSVGElement>(null);
  const habitInputRef = useRef<HTMLInputElement>(null);
  const onModeChangeRef = useRef(onModeChange);
  const mountedRef = useRef(true);
  const hopperReqIdRef = useRef(0);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    onModeChangeRef.current = onModeChange;
  }, [onModeChange]);

  // Second-order Damped Springs
  const modeBarXRef = useRef(new Spring(0, 220, 24));
  const modeBarWRef = useRef(new Spring(122, 220, 24));
  const habitMorphSpringRef = useRef(new Spring(1, 130, 18));
  const spaghettiRecoilRef = useRef(new Spring(0, 180, 16));

  const hostSpringsRef = useRef<
    Record<HostKey, { x: Spring; y: Spring; initialized: boolean }>
  >({
    spine: { x: new Spring(0, 140, 20), y: new Spring(0, 140, 20), initialized: false },
    twist: { x: new Spring(0, 140, 20), y: new Spring(0, 140, 20), initialized: false },
    rotate: { x: new Spring(0, 140, 20), y: new Spring(0, 140, 20), initialized: false },
    loft: { x: new Spring(0, 140, 20), y: new Spring(0, 140, 20), initialized: false },
  });

  const bloatSpringsRef = useRef<
    Record<
      DraggableBloatKey,
      { x: Spring; y: Spring; s: Spring; op: Spring; initialized: boolean }
    >
  >({
    anemone: { x: new Spring(0, 180, 20), y: new Spring(0, 180, 20), s: new Spring(1, 210, 20), op: new Spring(1, 180, 22), initialized: false },
    radians: { x: new Spring(0, 180, 20), y: new Spring(0, 180, 20), s: new Spring(1, 210, 20), op: new Spring(1, 180, 22), initialized: false },
    clean: { x: new Spring(0, 180, 20), y: new Spring(0, 180, 20), s: new Spring(1, 210, 20), op: new Spring(1, 180, 22), initialized: false },
    reverse: { x: new Spring(0, 180, 20), y: new Spring(0, 180, 20), s: new Spring(1, 210, 20), op: new Spring(1, 180, 22), initialized: false },
    graft: { x: new Spring(0, 180, 20), y: new Spring(0, 180, 20), s: new Spring(1, 210, 20), op: new Spring(1, 180, 22), initialized: false },
    material: { x: new Spring(0, 180, 20), y: new Spring(0, 180, 20), s: new Spring(1, 210, 20), op: new Spring(1, 180, 22), initialized: false },
    preview: { x: new Spring(0, 180, 20), y: new Spring(0, 180, 20), s: new Spring(1, 210, 20), op: new Spring(1, 180, 22), initialized: false },
  });

  // Live mutable refs for 60/120Hz RAF loop & async callbacks
  const stateRef = useRef({
    mode: startMode,
    cleaned: createInitialCleaned(),
    draggingKey: null as DraggableBloatKey | null,
    twistAngle: 90,
    shaderMode: "travertine" as DisplayRuleMode,
    selectedHabitIdx: 0,
  });

  const habitMorphTimerRef = useRef<number | null>(null);
  const hopperAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    stateRef.current.mode = mode;
    stateRef.current.cleaned = cleaned;
    stateRef.current.twistAngle = twistAngle;
    stateRef.current.shaderMode = shaderMode;
    stateRef.current.selectedHabitIdx = selectedHabitIdx;
  }, [cleaned, mode, selectedHabitIdx, shaderMode, twistAngle]);

  const cleanedCount = useMemo(
    () => BLOAT_ORDER.reduce((acc, k) => acc + (cleaned[k] ? 1 : 0), 0),
    [cleaned]
  );

  // Sync top mode spring underline target
  const syncModeBarTarget = useCallback((m: 0 | 1) => {
    const nav = modeNavRef.current;
    if (!nav) return;
    const btn = nav.querySelector<HTMLButtonElement>(`[data-mode="${m}"]`);
    if (!btn) return;
    modeBarXRef.current.target = btn.offsetLeft;
    modeBarWRef.current.target = btn.offsetWidth;
  }, []);

  const switchMode = useCallback(
    (nextMode: 0 | 1) => {
      setMode(nextMode);
      stateRef.current.mode = nextMode;
      onModeChangeRef.current?.(nextMode);
      syncModeBarTarget(nextMode);
      const allDone =
        BLOAT_ORDER.reduce(
          (acc, k) => acc + (stateRef.current.cleaned[k] ? 1 : 0),
          0
        ) === 8;
      sceneRef.current?.setAct3Mode(nextMode, allDone);
    },
    [sceneRef, syncModeBarTarget]
  );

  // Initialize PavilionScene into Act 3 Mode on mount & clean up on unmount
  useEffect(() => {
    mountedRef.current = true;
    const scene = sceneRef.current;
    const abortCtrl = hopperAbortRef;
    scene?.setAct3Mode(startMode, false);
    scene?.applyAct3RefactorState({
      cleaned: stateRef.current.cleaned,
      twistAngle: stateRef.current.twistAngle,
      shaderMode: stateRef.current.shaderMode,
      waveDelayMs: 12,
    });
    const raf = requestAnimationFrame(() => syncModeBarTarget(startMode));
    return () => {
      mountedRef.current = false;
      cancelAnimationFrame(raf);
      if (habitMorphTimerRef.current !== null) {
        clearTimeout(habitMorphTimerRef.current);
      }
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
      abortCtrl.current?.abort();
    };
  }, [sceneRef, startMode, syncModeBarTarget]);

  // Keep mode bar aligned on resize / mobileSim / container resize
  useEffect(() => {
    const stageEl = refactorStageRef.current;
    const onResize = () => syncModeBarTarget(stateRef.current.mode);
    const ro = stageEl ? new ResizeObserver(onResize) : null;
    if (stageEl && ro) ro.observe(stageEl);
    const t = window.setTimeout(onResize, 440);
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(t);
      ro?.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [mobileSim, syncModeBarTarget]);

  // '/' focuses Habit Translator input when in Mode 1 and not already typing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "/" && stateRef.current.mode === 1) {
        e.preventDefault();
        habitInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Compute responsive node coordinates for Mode 1 (transform-origin: top left)
  const computeRefactorAnchors = useCallback(
    (cleanedMap: Record<BloatKey, boolean>) => {
      const stage = refactorStageRef.current;
      const W = stage?.clientWidth || 960;
      const H = stage?.clientHeight || 440;
      const compact = W < 540;
      const medium = !compact && W < 920;
      const sc = compact
        ? clamp((W - 20) / 810, 0.44, 0.54)
        : Math.min(1, W / 1060, H / 480);
      const done = BLOAT_ORDER.reduce(
        (acc, k) => acc + (cleanedMap[k] ? 1 : 0),
        0
      );
      const allDone = done === 8;

      const gW = compact ? W - 24 : Math.min(920, W - 96);
      const lx = (W - gW) * 0.5;
      const rx = lx + gW;
      const midY = H * (compact ? 0.34 : 0.38);

      const hosts: Record<HostKey, { x: number; y: number; sc: number }> =
        allDone
          ? {
              spine: { x: lx, y: midY, sc },
              twist: { x: lx + gW * (compact ? 0.23 : 0.25), y: midY, sc },
              rotate: { x: lx + gW * (compact ? 0.47 : 0.51), y: midY, sc },
              loft: { x: rx - 212 * sc, y: midY - 14 * sc, sc },
            }
          : compact
            ? {
                spine: { x: lx, y: H * 0.16, sc },
                twist: { x: lx, y: H * 0.62, sc },
                rotate: { x: lx + gW * 0.34, y: H * 0.36, sc },
                loft: { x: rx - 212 * sc, y: H * 0.18, sc },
              }
            : {
                spine: { x: lx, y: H * 0.18, sc },
                twist: { x: lx, y: H * 0.62, sc },
                rotate: { x: lx + gW * 0.28, y: H * 0.36, sc },
                loft: {
                  x:
                    rx -
                    212 * sc -
                    (cleanedMap.preview ? 0 : (medium ? 122 : 128) * sc),
                  y: H * 0.3,
                  sc,
                },
              };

      const bloats: Record<
        DraggableBloatKey,
        { x: number; y: number; sc: number }
      > = compact
        ? {
            anemone: {
              x: hosts.spine.x + 12 * sc,
              y: Math.max(8, hosts.spine.y - 46),
              sc: sc * 0.94,
            },
            radians: {
              x: hosts.twist.x + 168 * sc,
              y: hosts.twist.y + 8,
              sc: sc * 0.94,
            },
            clean: {
              x: hosts.rotate.x + 172 * sc,
              y: Math.max(12, H * 0.06),
              sc: sc * 0.92,
            },
            reverse: {
              x: hosts.rotate.x + 172 * sc,
              y: H * 0.25,
              sc: sc * 0.92,
            },
            graft: {
              x: hosts.rotate.x + 172 * sc,
              y: H * 0.44,
              sc: sc * 0.92,
            },
            material: {
              x: hosts.rotate.x + 48 * sc,
              y: H * 0.72,
              sc: sc * 0.94,
            },
            preview: {
              x: rx - 126 * sc * 0.94,
              y: H * 0.56,
              sc: sc * 0.94,
            },
          }
        : {
            anemone: {
              x: hosts.spine.x + 18 * sc,
              y: Math.max(8, hosts.spine.y - 52 * sc),
              sc: sc * 0.94,
            },
            radians: {
              x: lerp(hosts.twist.x + 148 * sc, hosts.rotate.x - 106 * sc, 0.5),
              y: medium ? hosts.twist.y - 46 * sc : hosts.twist.y + 8 * sc,
              sc: sc * 0.94,
            },
            clean: {
              x: hosts.rotate.x + 164 * sc,
              y: H * 0.08,
              sc: sc * 0.92,
            },
            reverse: {
              x: lerp(hosts.rotate.x + 164 * sc, hosts.loft.x - 94 * sc, 0.48),
              y: H * 0.3,
              sc: sc * 0.92,
            },
            graft: {
              x: hosts.loft.x - 104 * sc,
              y: H * 0.54,
              sc: sc * 0.92,
            },
            material: {
              x: hosts.rotate.x + 36 * sc,
              y: H * 0.7,
              sc: sc * 0.94,
            },
            preview: {
              x: rx - 126 * sc * 0.94,
              y: hosts.loft.y + 18 * sc,
              sc: sc * 0.94,
            },
          };

      return { W, H, sc, hosts, bloats };
    },
    []
  );

  const spawnBurstAt = useCallback((x: number, y: number) => {
    const stage = refactorStageRef.current;
    if (!stage) return;
    const ring = document.createElement("div");
    ring.className = "burst-ring";
    ring.style.left = `${x.toFixed(1)}px`;
    ring.style.top = `${y.toFixed(1)}px`;
    stage.appendChild(ring);
    window.setTimeout(() => ring.remove(), 540);
  }, []);

  const absorbBloat = useCallback(
    (key: BloatKey) => {
      if (stateRef.current.cleaned[key]) return;
      const nextCleaned = { ...stateRef.current.cleaned, [key]: true };
      stateRef.current.cleaned = nextCleaned;
      setCleaned(nextCleaned);
      setLastCleanedKey(key);

      const meta = BLOAT_META[key];
      const stage = refactorStageRef.current;
      const stageRect = stage?.getBoundingClientRect();
      const targetEl = document.getElementById(meta.targetPort);
      let tx = (stageRect?.width ?? 600) * 0.5;
      let ty = (stageRect?.height ?? 360) * 0.4;
      if (targetEl && stageRect) {
        const tr = targetEl.getBoundingClientRect();
        tx = tr.left + tr.width * 0.5 - stageRect.left;
        ty = tr.top + tr.height * 0.5 - stageRect.top;
      }

      if (key === "spaghetti") {
        spaghettiRecoilRef.current.target = 1;
        spawnBurstAt(tx, ty);
      } else {
        const sp = bloatSpringsRef.current[key];
        const bEl = document.getElementById(`bloat-${key}`);
        const bw = bEl ? bEl.offsetWidth * 0.15 : 14;
        const bh = bEl ? bEl.offsetHeight * 0.15 : 8;
        sp.x.target = tx - bw * 0.5;
        sp.y.target = ty - bh * 0.5;
        sp.s.target = 0.15;
        sp.op.target = 0;
        spawnBurstAt(tx, ty);
      }

      const done = BLOAT_ORDER.reduce(
        (acc, k) => acc + (nextCleaned[k] ? 1 : 0),
        0
      );

      if (done === 8 && stateRef.current.mode === 0) {
        sceneRef.current?.setAct3Mode(0, true);
      }

      sceneRef.current?.applyAct3RefactorState({
        cleaned: nextCleaned,
        twistAngle: stateRef.current.twistAngle,
        shaderMode: stateRef.current.shaderMode,
        waveDelayMs: key === "reverse" ? 18 : 16,
      });
      sceneRef.current?.triggerAct3PulseWave(
        key === "clean" || key === "radians" || done === 8
      );
    },
    [sceneRef, spawnBurstAt]
  );

  const resetRefactor = useCallback(() => {
    const fresh = createInitialCleaned();
    stateRef.current.cleaned = fresh;
    stateRef.current.shaderMode = "travertine";
    setCleaned(fresh);
    setLastCleanedKey(null);
    setShaderMode("travertine");
    spaghettiRecoilRef.current.snap(0);

    DRAGGABLE_BLOAT_KEYS.forEach((k) => {
      bloatSpringsRef.current[k].s.target = 1;
      bloatSpringsRef.current[k].op.target = 1;
    });

    sceneRef.current?.setAct3Mode(0, false);
    sceneRef.current?.applyAct3RefactorState({
      cleaned: fresh,
      twistAngle: stateRef.current.twistAngle,
      shaderMode: "travertine",
      waveDelayMs: 10,
    });
  }, [sceneRef]);

  const handleTwistChange = useCallback(
    (val: number) => {
      stateRef.current.twistAngle = val;
      setTwistAngle(val);
      sceneRef.current?.applyAct3RefactorState({
        cleaned: stateRef.current.cleaned,
        twistAngle: val,
        shaderMode: stateRef.current.shaderMode,
        waveDelayMs: 6,
      });
    },
    [sceneRef]
  );

  const handleShaderChange = useCallback(
    (nextShader: DisplayRuleMode) => {
      stateRef.current.shaderMode = nextShader;
      setShaderMode(nextShader);
      sceneRef.current?.applyAct3RefactorState({
        cleaned: stateRef.current.cleaned,
        twistAngle: stateRef.current.twistAngle,
        shaderMode: nextShader,
        waveDelayMs: 14,
      });
    },
    [sceneRef]
  );

  const handleNodeSheen = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${(e.clientX - r.left).toFixed(1)}px`);
    el.style.setProperty("--my", `${(e.clientY - r.top).toFixed(1)}px`);
  };

  const handleBloatPointerDown = (
    key: DraggableBloatKey,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (stateRef.current.cleaned[key]) return;
    e.stopPropagation();

    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);

    const sp = bloatSpringsRef.current[key];
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = sp.x.pos;
    const origY = sp.y.pos;
    let moved = false;

    const stage = refactorStageRef.current;
    const stageRect = stage?.getBoundingClientRect();
    const targetPortEl = document.getElementById(BLOAT_META[key].targetPort);
    const bRect = el.getBoundingClientRect();
    const halfW = bRect.width * 0.5;
    const halfH = bRect.height * 0.5;
    const targetCenter =
      targetPortEl && stageRect
        ? {
            x:
              targetPortEl.getBoundingClientRect().left +
              targetPortEl.getBoundingClientRect().width * 0.5 -
              stageRect.left,
            y:
              targetPortEl.getBoundingClientRect().top +
              targetPortEl.getBoundingClientRect().height * 0.5 -
              stageRect.top,
          }
        : null;

    stateRef.current.draggingKey = key;
    el.classList.add("dragging");
    const targetHostEl = document.getElementById(
      `host-${BLOAT_META[key].targetHost}`
    );
    targetHostEl?.classList.add("target-pulse");

    const onMove = (me: PointerEvent) => {
      const dx = me.clientX - startX;
      const dy = me.clientY - startY;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) moved = true;
      let nextX = origX + dx;
      let nextY = origY + dy;

      if (targetCenter && !isReducedMotion()) {
        const cx = nextX + halfW;
        const cy = nextY + halfH;
        const dist = Math.hypot(cx - targetCenter.x, cy - targetCenter.y);
        if (dist < 95) {
          const pull = ((95 - dist) / 95) * 0.24;
          nextX = lerp(nextX, targetCenter.x - halfW, pull);
          nextY = lerp(nextY, targetCenter.y - halfH, pull);
        }
      }

      sp.x.target = nextX;
      sp.y.target = nextY;
    };

    const finishDrag = (ev: PointerEvent) => {
      el.classList.remove("dragging");
      targetHostEl?.classList.remove("target-pulse");
      stateRef.current.draggingKey = null;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", finishDrag);
      window.removeEventListener("pointercancel", finishDrag);

      if (el.hasPointerCapture?.(ev.pointerId)) {
        try {
          el.releasePointerCapture(ev.pointerId);
        } catch {
          // Ignore already released pointer capture
        }
      }

      if (ev.type !== "pointercancel") {
        if (!moved) {
          absorbBloat(key);
          return;
        }

        const tEl = document.getElementById(BLOAT_META[key].targetPort);
        if (tEl) {
          const tr = tEl.getBoundingClientRect();
          const br = el.getBoundingClientRect();
          const dist = Math.hypot(
            br.left + br.width * 0.5 - (tr.left + tr.width * 0.5),
            br.top + br.height * 0.5 - (tr.top + tr.height * 0.5)
          );
          if (dist < 130) {
            absorbBloat(key);
            return;
          }
        }
      }

      const { bloats } = computeRefactorAnchors(stateRef.current.cleaned);
      sp.x.target = bloats[key].x;
      sp.y.target = bloats[key].y;
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", finishDrag);
  };

  /* =========================================================================
     MODE 1: HABIT TRANSLATOR & REAL /api/hopper INTEGRATION
     ========================================================================= */
  const activeHabit = VISUAL_HABITS[selectedHabitIdx] ?? VISUAL_HABITS[0];

  const filteredHabits = useMemo(() => {
    const q = habitQuery.trim().toLowerCase();
    return VISUAL_HABITS.map((h, i) => ({ h, i })).filter(
      ({ h }) =>
        !q ||
        h.pill.toLowerCase().includes(q) ||
        h.gh1Label.toLowerCase().includes(q) ||
        h.gh2Label.toLowerCase().includes(q)
    );
  }, [habitQuery]);

  const selectHabit = useCallback((idx: number, autoMorph = true) => {
    const clamped = clamp(idx, 0, VISUAL_HABITS.length - 1);
    setSelectedHabitIdx(clamped);
    stateRef.current.selectedHabitIdx = clamped;
    setCustomLocalFallback(null);

    if (habitMorphTimerRef.current !== null) {
      clearTimeout(habitMorphTimerRef.current);
      habitMorphTimerRef.current = null;
    }

    if (autoMorph) {
      habitMorphSpringRef.current.snap(0);
      setMorphToggleTarget(0);
      habitMorphTimerRef.current = window.setTimeout(() => {
        habitMorphSpringRef.current.target = 1;
        setMorphToggleTarget(1);
        habitMorphTimerRef.current = null;
      }, 550);
    }
  }, []);

  const setMorphTarget = useCallback((t: 0 | 1) => {
    if (habitMorphTimerRef.current !== null) {
      clearTimeout(habitMorphTimerRef.current);
      habitMorphTimerRef.current = null;
    }
    habitMorphSpringRef.current.target = t;
    setMorphToggleTarget(t);
  }, []);

  const askHopperLive = useCallback(
    async (rawQuestion: string) => {
      const question = rawQuestion.trim();
      if (!question) return;

      hopperAbortRef.current?.abort();
      const controller = new AbortController();
      hopperAbortRef.current = controller;
      const reqId = ++hopperReqIdRef.current;

      const localMatch = matchLocalHabit(question);
      setCustomLocalFallback({
        why: localMatch.why,
        how: localMatch.how,
        tip: localMatch.tip,
      });
      setCopiedAnswer(false);
      setHopperLoading(true);
      setHopperOpen(true);

      const recentTurns = hopperHistory.slice(-6);
      const timeoutId = window.setTimeout(() => controller.abort("timeout"), 15000);
      try {
        const res = await fetch("/api/hopper", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            question,
            model: "flash-lite",
            history: recentTurns,
            context: {
              currentPath:
                typeof window !== "undefined" ? window.location.pathname : "/",
              currentChapter: "Act 3 — Habit Translator",
              currentTopic: activeHabit.pill,
              activeBeat: "habit-translator",
            },
          }),
        });
        window.clearTimeout(timeoutId);

        const payload = (await res.json()) as {
          mode?: "gemini-rag" | "local-grounded";
          model?: string | null;
          answer?: string;
          iconEquation?: string;
          citations?: HopperCitation[];
          error?: string;
        };

        if (!mountedRef.current || reqId !== hopperReqIdRef.current) return;

        if (!res.ok || !payload.answer) {
          throw new Error(payload.error || `Hopper returned ${res.status}`);
        }

        setHopperAnswer({
          question,
          answer: payload.answer,
          mode: payload.mode ?? "local-grounded",
          model: payload.model ?? null,
          iconEquation: payload.iconEquation || "🍐 GH2",
          citations: Array.isArray(payload.citations) ? payload.citations : [],
        });

        setHopperHistory((prev) => [
          ...prev.slice(-6),
          { role: "user", content: question },
          { role: "assistant", content: payload.answer! },
        ]);
      } catch (err) {
        window.clearTimeout(timeoutId);
        if (!mountedRef.current || reqId !== hopperReqIdRef.current) return;
        if (
          err instanceof Error &&
          err.name === "AbortError" &&
          controller.signal.reason !== "timeout"
        ) {
          return;
        }
        const fb = matchLocalHabit(question);
        setHopperAnswer({
          question,
          answer: `**GH1 habit vs GH2 move:** ${fb.why} ${fb.how}\n\n- **Studio tip:** ${fb.tip}`,
          mode: "local-fallback",
          model: null,
          iconEquation: fb.matchedHabit
            ? `🍐 ${fb.matchedHabit.gh2Label}`
            : "🍐 GH2 Habit Match",
          citations: [],
          note: "Using instant offline habit matcher (Hopper API unavailable).",
        });
      } finally {
        if (mountedRef.current && reqId === hopperReqIdRef.current) {
          setHopperLoading(false);
        }
      }
    },
    [activeHabit.pill, hopperHistory]
  );

  const handleCopyHopperAnswer = useCallback(() => {
    if (!hopperAnswer) return;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(hopperAnswer.answer);
    }
    setCopiedAnswer(true);
    if (copyTimerRef.current !== null) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedAnswer(false);
      copyTimerRef.current = null;
    }, 1800);
  }, [hopperAnswer]);

  const handleHabitInputKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const q = habitQuery.trim();
    if (!q) return;
    const ql = q.toLowerCase();
    const matchIdx = VISUAL_HABITS.findIndex(
      (h) =>
        h.pill.toLowerCase().includes(ql) ||
        h.gh1Label.toLowerCase().includes(ql) ||
        h.gh2Label.toLowerCase().includes(ql)
    );
    if (matchIdx >= 0) {
      selectHabit(matchIdx, true);
    } else {
      void askHopperLive(q);
    }
  };

  const handleHopperFollowupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = followupInput.trim();
    if (!q || hopperLoading) return;
    setFollowupInput("");
    void askHopperLive(q);
  };

  /* =========================================================================
     60/120HZ SPRING ANIMATION LOOP (HOST NODES, BLOATS, WIRES, MORPH SVG)
     ========================================================================= */
  useEffect(() => {
    let rafId = 0;
    let lastNow = 0;
    let flowPhase = 0;
    const onVisibilityChange = () => {
      lastNow = 0;
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    const drawRefactorWires = (W: number, H: number) => {
      const stage = refactorStageRef.current;
      const svg = refactorWireSvgRef.current;
      if (!stage || !svg) return;
      const sRect = stage.getBoundingClientRect();
      setAttr(svg, "viewBox", `0 0 ${W} ${H}`);

      const slots = getSvgSlots(svg);
      const c = stateRef.current.cleaned;
      const pSpine = pCenter("p-spine-out", sRect);
      const pTwist = pCenter("p-twist-out", sRect);
      const pRotGeo = pCenter("p-rot-geo", sRect);
      const pRotAng = pCenter("p-rot-ang", sRect);
      const pRotOut = pCenter("p-rot-out", sRect);
      const pLoftRibs = pCenter("p-loft-ribs", sRect);
      const pLoftOut = pCenter("p-loft-out", sRect);

      // 1. Spine -> Rotate Rib
      const showSpineRot = Boolean(pSpine && pRotGeo);
      setSvgVisible(slots["spine-rot"], showSpineRot);
      setSvgVisible(slots["spine-bead"], showSpineRot);
      if (pSpine && pRotGeo) {
        const col = c.anemone ? "#34D399" : "#E6A23C";
        const b = sampleCubic(pSpine, pRotGeo, flowPhase);
        setAttr(slots["spine-rot"], "d", bezier(pSpine, pRotGeo));
        setAttr(slots["spine-rot"], "stroke", col);
        setAttr(slots["spine-bead"], "cx", b.x.toFixed(1));
        setAttr(slots["spine-bead"], "cy", b.y.toFixed(1));
        setAttr(slots["spine-bead"], "fill", col);
      }

      // 2. Twist -> (Radians) -> Rotate Rib Angle
      const hasTwistRot = Boolean(pTwist && pRotAng);
      const showDirectTwist = hasTwistRot && c.radians;
      setSvgVisible(slots["twist-rot"], showDirectTwist);
      setSvgVisible(slots["twist-bead"], showDirectTwist);
      let showRadWires = false;
      if (pTwist && pRotAng) {
        if (c.radians) {
          const b = sampleCubic(pTwist, pRotAng, (flowPhase + 0.3) % 1);
          setAttr(slots["twist-rot"], "d", bezier(pTwist, pRotAng));
          setAttr(slots["twist-bead"], "cx", b.x.toFixed(1));
          setAttr(slots["twist-bead"], "cy", b.y.toFixed(1));
        } else {
          const rNode = document.getElementById("bloat-radians");
          if (rNode) {
            showRadWires = true;
            const rEl = rNode.getBoundingClientRect();
            const rIn = {
              x: rEl.left - sRect.left,
              y: rEl.top + rEl.height * 0.65 - sRect.top,
            };
            const rOut = {
              x: rEl.right - sRect.left,
              y: rEl.top + rEl.height * 0.65 - sRect.top,
            };
            setAttr(slots["twist-rad"], "d", bezier(pTwist, rIn));
            setAttr(slots["rad-rot"], "d", bezier(rOut, pRotAng));
          }
        }
      }
      setSvgVisible(slots["twist-rad"], showRadWires);
      setSvgVisible(slots["rad-rot"], showRadWires);

      // 3. Rotate Rib -> Loft Pavilion Ribs
      const showRotLoft = Boolean(pRotOut && pLoftRibs);
      setSvgVisible(slots["rot-loft"], showRotLoft);
      setSvgVisible(slots["rot-bead"], showRotLoft);
      if (pRotOut && pLoftRibs) {
        const allPinDone = c.clean && c.reverse && c.graft;
        const col = allPinDone ? "#34D399" : "#E6A23C";
        const b = sampleCubic(pRotOut, pLoftRibs, (flowPhase + 0.6) % 1);
        setAttr(slots["rot-loft"], "d", bezier(pRotOut, pLoftRibs));
        setAttr(slots["rot-loft"], "stroke", col);
        setAttr(slots["rot-loft"], "stroke-width", allPinDone ? "1.8" : "1.4");
        setAttr(slots["rot-bead"], "cx", b.x.toFixed(1));
        setAttr(slots["rot-bead"], "cy", b.y.toFixed(1));
        setAttr(slots["rot-bead"], "fill", col);
      }

      // 4. Spaghetti Long Wire OR Wireless Shout/Listen Arc
      const hasSpagEndpoints = Boolean(pSpine && pLoftRibs);
      setSvgVisible(slots["spag-wire"], hasSpagEndpoints && !c.spaghetti);
      setSvgVisible(slots["spag-arc"], hasSpagEndpoints && c.spaghetti);
      if (pSpine && pLoftRibs) {
        const midX = (pSpine.x + pLoftRibs.x) * 0.5;
        const arcY = Math.min(pSpine.y, pLoftRibs.y) - 54;
        if (!c.spaghetti) {
          setAttr(
            slots["spag-wire"],
            "d",
            `M ${pSpine.x.toFixed(1)} ${pSpine.y.toFixed(1)} C ${(pSpine.x + 70).toFixed(1)} ${(arcY - 26).toFixed(1)}, ${(pLoftRibs.x - 70).toFixed(1)} ${(arcY + 30).toFixed(1)}, ${pLoftRibs.x.toFixed(1)} ${pLoftRibs.y.toFixed(1)}`
          );
          if (snipBtnRef.current) {
            snipBtnRef.current.style.left = `${midX.toFixed(1)}px`;
            snipBtnRef.current.style.top = `${Math.max(18, arcY + 8).toFixed(1)}px`;
          }
        } else {
          setAttr(
            slots["spag-arc"],
            "d",
            `M ${pSpine.x.toFixed(1)} ${pSpine.y.toFixed(1)} Q ${midX.toFixed(1)} ${(arcY - 10).toFixed(1)} ${pLoftRibs.x.toFixed(1)} ${pLoftRibs.y.toFixed(1)}`
          );
        }
      }

      // 5. Material List -> Loft
      const mNode = !c.material && pLoftRibs ? document.getElementById("bloat-material") : null;
      setSvgVisible(slots["mat-loft"], Boolean(mNode));
      if (mNode && pLoftRibs) {
        const mEl = mNode.getBoundingClientRect();
        const mOut = {
          x: mEl.right - sRect.left,
          y: mEl.top + mEl.height * 0.6 - sRect.top,
        };
        setAttr(slots["mat-loft"], "d", bezier(mOut, pLoftRibs));
      }

      // 6. Loft -> Custom Preview
      const prNode = !c.preview && pLoftOut ? document.getElementById("bloat-preview") : null;
      setSvgVisible(slots["loft-prev"], Boolean(prNode));
      if (prNode && pLoftOut) {
        const prEl = prNode.getBoundingClientRect();
        const prIn = {
          x: prEl.left - sRect.left,
          y: prEl.top + prEl.height * 0.6 - sRect.top,
        };
        setAttr(slots["loft-prev"], "d", bezier(pLoftOut, prIn));
      }

      // 7. Dotted Emerald Magnetic Trajectory Line while dragging any amber node
      const dKey = stateRef.current.draggingKey;
      const bNode = dKey ? document.getElementById(`bloat-${dKey}`) : null;
      const tEl = dKey ? document.getElementById(BLOAT_META[dKey].targetPort) : null;
      const showDragLine = Boolean(bNode && tEl);
      setSvgVisible(slots["drag-line"], showDragLine);
      if (bNode && tEl) {
        const bEl = bNode.getBoundingClientRect();
        const tr = tEl.getBoundingClientRect();
        const bx = bEl.left + bEl.width * 0.5 - sRect.left;
        const by = bEl.top + bEl.height * 0.5 - sRect.top;
        const tx = tr.left + tr.width * 0.5 - sRect.left;
        const ty = tr.top + tr.height * 0.5 - sRect.top;
        setAttr(slots["drag-line"], "x1", bx.toFixed(1));
        setAttr(slots["drag-line"], "y1", by.toFixed(1));
        setAttr(slots["drag-line"], "x2", tx.toFixed(1));
        setAttr(slots["drag-line"], "y2", ty.toFixed(1));
      }
    };

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (!lastNow) lastNow = now;
      const dt = Math.min(0.033, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;
      flowPhase = isReducedMotion() ? 0.5 : (flowPhase + dt * 0.42) % 1;

      const barX = modeBarXRef.current.step(dt);
      const barW = modeBarWRef.current.step(dt);
      spaghettiRecoilRef.current.step(dt);
      if (modeBarRef.current) {
        modeBarRef.current.style.transform = `translate3d(${barX.toFixed(1)}px, 0, 0)`;
        modeBarRef.current.style.width = `${Math.max(40, barW).toFixed(1)}px`;
      }

      if (stateRef.current.mode === 0) {
        const { W, H, hosts, bloats } = computeRefactorAnchors(
          stateRef.current.cleaned
        );

        (["spine", "twist", "rotate", "loft"] as HostKey[]).forEach((k) => {
          const sp = hostSpringsRef.current[k];
          if (!sp.initialized) {
            sp.x.snap(hosts[k].x);
            sp.y.snap(hosts[k].y);
            sp.initialized = true;
          } else {
            sp.x.target = hosts[k].x;
            sp.y.target = hosts[k].y;
          }
          sp.x.step(dt);
          sp.y.step(dt);
          const el = document.getElementById(`host-${k}`);
          if (el) {
            el.style.left = `${sp.x.pos.toFixed(1)}px`;
            el.style.top = `${sp.y.pos.toFixed(1)}px`;
            el.style.transform = `scale(${hosts[k].sc.toFixed(3)})`;
          }
        });

        DRAGGABLE_BLOAT_KEYS.forEach((k) => {
          const sp = bloatSpringsRef.current[k];
          if (!sp.initialized) {
            sp.x.snap(bloats[k].x);
            sp.y.snap(bloats[k].y);
            sp.initialized = true;
          } else if (
            stateRef.current.draggingKey !== k &&
            !stateRef.current.cleaned[k]
          ) {
            sp.x.target = bloats[k].x;
            sp.y.target = bloats[k].y;
          }
          sp.x.step(dt);
          sp.y.step(dt);
          sp.s.step(dt);
          sp.op.step(dt);

          const el = document.getElementById(`bloat-${k}`);
          if (el) {
            const tilt =
              stateRef.current.draggingKey === k
                ? clamp(sp.x.vel * 0.005, -4, 4)
                : 0;
            const scVal = stateRef.current.cleaned[k]
              ? sp.s.pos
              : bloats[k].sc * sp.s.pos;
            el.style.left = `${sp.x.pos.toFixed(1)}px`;
            el.style.top = `${sp.y.pos.toFixed(1)}px`;
            el.style.transform = `scale(${Math.max(0.05, scVal).toFixed(3)}) rotateZ(${tilt.toFixed(2)}deg)`;
            el.style.opacity = clamp(sp.op.pos, 0, 1).toFixed(3);
            el.style.pointerEvents =
              sp.op.pos > 0.25 && !stateRef.current.cleaned[k]
                ? "auto"
                : "none";
          }
        });

        drawRefactorWires(W, H);
      } else {
        const m = habitMorphSpringRef.current.step(dt);
        if (habitMorphSvgRef.current) {
          const h =
            VISUAL_HABITS[stateRef.current.selectedHabitIdx] ??
            VISUAL_HABITS[0];
          applyHabitMorphFrame(habitMorphSvgRef.current, h, m);
        }
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [computeRefactorAnchors]);

  const remainingNodes = 12 - cleanedCount;
  const twistRadStr = ((twistAngle * Math.PI) / 180).toFixed(2);
  const allPinsClean = cleaned.clean && cleaned.reverse && cleaned.graft;
  const spineUpgraded = cleaned.anemone || cleaned.spaghetti;
  const loftUpgraded = allPinsClean || cleaned.preview;
  const lastMeta = lastCleanedKey ? BLOAT_META[lastCleanedKey] : null;
  const hopperCols = customLocalFallback ?? activeHabit;
  const activeShiftLabel = String(activeHabit.shiftIndex + 1).padStart(2, "0");
  const activeShiftTab = SHIFTS_DATA[activeHabit.shiftIndex]?.tabLabel ?? "";

  useEffect(() => {
    if (mode === 1 && habitMorphSvgRef.current) {
      applyHabitMorphFrame(
        habitMorphSvgRef.current,
        activeHabit,
        habitMorphSpringRef.current.pos
      );
    }
  }, [activeHabit, mode]);

  return (
    <>
      {/* Calm Twilight Mist Scrim (Mode 1 Habit Translator) */}
      <div
        id="mode2-mist"
        style={{ opacity: mode === 1 ? 1 : 0 }}
      />

      {/* =================================================================
          QUIET ACT 3 SUB-BAR (BELOW 52PX GLOBAL TOP HUD)
         ================================================================= */}
      <div
        id="act3-sub-bar"
        className="absolute top-[52px] left-0 right-0 z-30 h-[40px] px-4 sm:px-8 flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0B0C0E]/68 backdrop-blur-md"
      >
        <nav
          ref={modeNavRef}
          role="tablist"
          className="relative flex items-center h-full gap-5 sm:gap-7 font-v2-mono text-[9.5px] tracking-[0.12em] uppercase"
          aria-label="Act 3 Workbench Modes"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 0}
            data-mode={0}
            onClick={() => switchMode(0)}
            className={`h-full flex items-center whitespace-nowrap cursor-pointer ${
              mode === 0
                ? "text-[#F6F2EA]"
                : "text-[#8F96A3] hover:text-[#F6F2EA]"
            }`}
          >
            01 · LIVE REFACTOR
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 1}
            data-mode={1}
            onClick={() => switchMode(1)}
            className={`h-full flex items-center whitespace-nowrap cursor-pointer ${
              mode === 1
                ? "text-[#F6F2EA]"
                : "text-[#8F96A3] hover:text-[#F6F2EA]"
            }`}
          >
            02 · HABIT TRANSLATOR
          </button>
          <div id="act3-mode-bar" ref={modeBarRef} aria-hidden="true" />
        </nav>

        {mode === 0 && (
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <span
                id="act3-node-counter"
                aria-live="polite"
                className={`font-v2-display text-[12px] font-semibold tracking-[0.1em] uppercase tabular-nums whitespace-nowrap ${
                  cleanedCount === 8 ? "text-[#34D399]" : "text-[#E6A23C]"
                }`}
              >
                {cleanedCount === 8
                  ? "4 NODES · CLEAN"
                  : `${remainingNodes} NODES`}
              </span>
              <div className="desktop-only flex items-center gap-1" aria-hidden="true">
                {BLOAT_ORDER.map((k) => (
                  <span
                    key={k}
                    className={`w-1.5 h-1.5 rounded-full ${
                      cleaned[k] ? "bg-[#34D399]" : "bg-white/15"
                    }`}
                  />
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={resetRefactor}
              aria-label="Reset refactor workspace"
              className="btn-hair"
            >
              Reset
            </button>
          </div>
        )}
      </div>

      {/* =================================================================
          MODE 0: 01 · LIVE REFACTOR (12 GH1 NODES → 4 CLEAN GH2 NODES)
         ================================================================= */}
      <div
        className="absolute inset-0 z-[15] pointer-events-none"
        style={{
          opacity: mode === 0 ? 1 : 0,
          transition: "opacity 360ms ease",
        }}
      >
        <div id="refactor-stage" ref={refactorStageRef}>
          <svg id="refactor-wire-svg" ref={refactorWireSvgRef}>
            <path data-slot="spine-rot" fill="none" strokeWidth="1.6" strokeOpacity="0.85" />
            <circle data-slot="spine-bead" r="2.8" />
            <path data-slot="twist-rot" fill="none" stroke="#34D399" strokeWidth="1.8" />
            <circle data-slot="twist-bead" r="3" fill="#34D399" />
            <path data-slot="twist-rad" fill="none" stroke="#E6A23C" strokeWidth="1.5" strokeOpacity="0.8" />
            <path data-slot="rad-rot" fill="none" stroke="#E6A23C" strokeWidth="1.5" strokeOpacity="0.8" />
            <path data-slot="rot-loft" fill="none" strokeOpacity="0.85" />
            <circle data-slot="rot-bead" r="2.8" />
            <path
              data-slot="spag-wire"
              fill="none"
              stroke="#E6A23C"
              strokeWidth="1.6"
              strokeDasharray="6 4"
              strokeOpacity="0.82"
            />
            <path
              data-slot="spag-arc"
              fill="none"
              stroke="#34D399"
              strokeWidth="1.4"
              strokeOpacity="0.65"
              className="wireless-arc"
            />
            <path
              data-slot="mat-loft"
              fill="none"
              stroke="#E05A47"
              strokeWidth="1.4"
              strokeDasharray="4 3"
              strokeOpacity="0.75"
            />
            <path
              data-slot="loft-prev"
              fill="none"
              stroke="#E6A23C"
              strokeWidth="1.4"
              strokeOpacity="0.75"
            />
            <line
              data-slot="drag-line"
              stroke="#34D399"
              strokeWidth="1.5"
              strokeDasharray="4 4"
              strokeOpacity="0.85"
            />
          </svg>

          {/* Interactive Scissors Midpoint Tag on Spaghetti Wire */}
          {!cleaned.spaghetti && (
            <button
              id="spaghetti-snip-btn"
              ref={snipBtnRef}
              type="button"
              onClick={() => absorbBloat("spaghetti")}
              title="Click to sever long wire into Shout and Listen"
            >
              ✂ Long Wire
            </button>
          )}

          {/* 4 PERMANENT HOST NODES */}
          <div
            id="host-spine"
            onPointerMove={handleNodeSheen}
            className={`dyn-node host w-[144px] ${spineUpgraded ? "upgraded" : ""}`}
          >
            <div className="node-head px-2.5 py-1.5 flex items-center justify-between">
              <span className="text-[10.5px] font-medium text-[#F6F2EA]">
                Spine Curve
              </span>
              <span className="font-v2-mono text-[8px] text-[#D8C7A8]">CRV</span>
            </div>
            <div className="px-2.5 py-2 space-y-1.5 relative">
              {cleaned.anemone && (
                <div className="font-v2-mono text-[8.5px] px-1.5 py-0.5 rounded-[2px] border border-[#34D399]/50 bg-[#34D399]/15 text-[#34D399] inline-block mr-1">
                  Loop ×36
                </div>
              )}
              {cleaned.spaghetti && (
                <div className="font-v2-mono text-[8.5px] px-1.5 py-0.5 rounded-[2px] border border-[#34D399]/50 bg-[#34D399]/15 text-[#34D399] inline-block">
                  Shout [Spine]
                </div>
              )}
              <div className="font-v2-mono text-[8.5px] text-[#8F96A3]">
                36 Portal Ribs
              </div>
              <span
                id="p-spine-out"
                className={`port r ${cleaned.anemone ? "emerald" : "amber"}`}
              />
            </div>
          </div>

          <div
            id="host-twist"
            onPointerMove={handleNodeSheen}
            className={`dyn-node host w-[148px] ${cleaned.radians ? "upgraded" : ""}`}
          >
            <div className="node-head px-2.5 py-1.5 flex items-center justify-between">
              <span className="text-[10.5px] font-medium text-[#F6F2EA]">
                Twist <span className="tabular-nums">{twistAngle}°</span>
              </span>
              <span
                className={`font-v2-mono text-[8px] ${
                  cleaned.radians ? "text-[#34D399]" : "text-[#E6A23C]"
                }`}
              >
                {cleaned.radians ? "∠ ANG" : "DEG"}
              </span>
            </div>
            <div className="px-2.5 py-2 space-y-1.5 relative">
              <input
                type="range"
                min={30}
                max={135}
                value={twistAngle}
                onPointerDown={(e) => e.stopPropagation()}
                onChange={(e) => handleTwistChange(Number(e.target.value))}
                className={`dyn-slider ${cleaned.radians ? "emerald" : ""}`}
                aria-label="Twist Angle"
              />
              <div className="flex justify-between font-v2-mono text-[8px] text-[#8A8F9C] tabular-nums">
                <span>30°</span>
                <span>135°</span>
              </div>
              <span
                id="p-twist-out"
                className={`port r ${cleaned.radians ? "emerald" : "amber"}`}
              />
            </div>
          </div>

          <div
            id="host-rotate"
            onPointerMove={handleNodeSheen}
            className={`dyn-node host w-[154px] ${cleaned.radians ? "upgraded" : ""}`}
          >
            <div className="node-head px-2.5 py-1.5 flex items-center justify-between">
              <span className="text-[10.5px] font-medium text-[#F6F2EA]">
                Rotate Rib
              </span>
              <span className="font-v2-mono text-[8px] text-[#D8C7A8]">
                XFORM
              </span>
            </div>
            <div className="py-2 space-y-2 font-v2-mono text-[9px] text-[#8F96A3]">
              <div className="px-3 relative flex justify-between">
                <span id="p-rot-geo" className="port l amber" />
                <span>Ribs</span>
                <span
                  id="p-rot-out"
                  className={`port r ${allPinsClean ? "emerald" : "amber"}`}
                />
              </div>
              <div className="px-3 relative flex items-center justify-between">
                <span
                  id="p-rot-ang"
                  className={`port l ${cleaned.radians ? "emerald" : "amber"}`}
                />
                <span>Angle</span>
                <span
                  className={
                    cleaned.radians
                      ? "text-[8.5px] px-1.5 py-0.5 rounded-[2px] border border-[#34D399]/50 bg-[#34D399]/15 text-[#34D399] tabular-nums"
                      : "text-[8.5px] px-1.5 py-0.5 rounded-[2px] border border-white/10 text-[#8A8F9C] tabular-nums"
                  }
                >
                  {cleaned.radians ? `∠ ${twistAngle}°` : `${twistRadStr} rad`}
                </span>
              </div>
            </div>
          </div>

          <div
            id="host-loft"
            onPointerMove={handleNodeSheen}
            className={`dyn-node host w-[212px] ${loftUpgraded ? "upgraded" : ""}`}
          >
            <div className="node-head px-3 py-1.5 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#F6F2EA]">
                Loft Pavilion
              </span>
              <span
                className={`font-v2-mono text-[8px] ${
                  cleaned.clean ? "text-[#34D399]" : "text-[#E05A47]"
                }`}
              >
                {cleaned.clean ? "CLEAN" : "3 NULLS"}
              </span>
            </div>
            <div className="py-2 space-y-2">
              <div className="px-3 relative flex items-center justify-between font-v2-mono text-[9.5px]">
                <span
                  id="p-loft-ribs"
                  className={`port l ${allPinsClean ? "emerald" : "amber"}`}
                />
                <span className="text-[#F6F2EA]">Ribs</span>
                <div className="flex items-center gap-1">
                  {cleaned.clean && <span className="em-pip">Ø</span>}
                  {cleaned.reverse && <span className="em-pip">⇄</span>}
                  {cleaned.graft && <span className="em-pip">↑</span>}
                </div>
                <span id="p-loft-out" className="port r emerald" />
              </div>

              {(cleaned.spaghetti || cleaned.material) && (
                <div className="px-3 flex flex-wrap items-center gap-1">
                  {cleaned.spaghetti && (
                    <span className="font-v2-mono text-[8px] px-1.5 py-0.5 rounded-[2px] border border-[#34D399]/50 bg-[#34D399]/15 text-[#34D399]">
                      Listen [Spine]
                    </span>
                  )}
                  {cleaned.material && (
                    <span className="font-v2-mono text-[8px] px-1.5 py-0.5 rounded-[2px] border border-[#34D399]/50 bg-[#34D399]/15 text-[#34D399]">
                      Pear Metadata
                    </span>
                  )}
                </div>
              )}

              {cleaned.preview && (
                <div className="px-2.5 pt-1.5 border-t border-white/[0.08]">
                  <div className="font-v2-mono text-[8px] uppercase tracking-[0.1em] text-[#34D399] mb-1">
                    Display Rule
                  </div>
                  <div className="grid grid-cols-3 gap-1 font-v2-mono text-[8px] uppercase">
                    {(["travertine", "torsion", "daylight"] as const).map(
                      (sm) => (
                        <button
                          key={sm}
                          type="button"
                          onClick={() => handleShaderChange(sm)}
                          className={
                            shaderMode === sm
                              ? "py-1 rounded-[2px] border border-[#34D399] bg-[#34D399]/20 text-[#34D399] cursor-pointer"
                              : "py-1 rounded-[2px] border border-white/10 text-[#8F96A3] hover:text-[#F6F2EA] cursor-pointer"
                          }
                        >
                          {sm}
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 7 DRAGGABLE / CLICKABLE AMBER GH1 BLOAT NODES */}
          <div
            id="bloat-anemone"
            role="button"
            tabIndex={cleaned.anemone ? -1 : 0}
            aria-label="Clean Anemone into Spine Curve Loop Cluster"
            onPointerMove={handleNodeSheen}
            onPointerDown={(e) => handleBloatPointerDown("anemone", e)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                absorbBloat("anemone");
              }
            }}
            className="dyn-node bloat w-[112px]"
          >
            <div className="node-head px-2 py-1 flex justify-between">
              <span className="text-[9.5px] font-medium text-[#E6A23C]">
                Anemone
              </span>
              <span className="font-v2-mono text-[7.5px] text-[#E05A47]">
                PLUGIN
              </span>
            </div>
            <div className="px-2 py-1.5 font-v2-mono text-[8.5px] text-[#8F96A3] relative">
              Loop Wrapper
              <span className="port r amber" />
            </div>
          </div>

          <div
            id="bloat-radians"
            role="button"
            tabIndex={cleaned.radians ? -1 : 0}
            aria-label="Clean Radians converter into native Angle pin"
            onPointerMove={handleNodeSheen}
            onPointerDown={(e) => handleBloatPointerDown("radians", e)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                absorbBloat("radians");
              }
            }}
            className="dyn-node bloat w-[108px]"
          >
            <div className="node-head px-2 py-1 flex justify-between">
              <span className="text-[9.5px] font-medium text-[#E6A23C]">
                Radians
              </span>
              <span className="font-v2-mono text-[7.5px] text-[#E6A23C]">
                RAD
              </span>
            </div>
            <div className="px-2 py-1.5 font-v2-mono text-[8.5px] text-[#8F96A3] relative">
              <span className="port l amber" />
              Deg → Rad
              <span className="port r amber" />
            </div>
          </div>

          <div
            id="bloat-clean"
            role="button"
            tabIndex={cleaned.clean ? -1 : 0}
            aria-label="Clean Clean Tree into inline Ø Pin Modifier"
            onPointerMove={handleNodeSheen}
            onPointerDown={(e) => handleBloatPointerDown("clean", e)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                absorbBloat("clean");
              }
            }}
            className="dyn-node bloat w-[106px]"
          >
            <div className="node-head px-2 py-1 flex justify-between">
              <span className="text-[9.5px] font-medium text-[#E6A23C]">
                Clean Tree
              </span>
              <span className="font-v2-mono text-[7.5px] text-[#E6A23C]">
                Ø
              </span>
            </div>
            <div className="px-2 py-1.5 font-v2-mono text-[8.5px] text-[#8F96A3] relative">
              <span className="port l amber" />
              Drop Nulls
              <span className="port r amber" />
            </div>
          </div>

          <div
            id="bloat-reverse"
            role="button"
            tabIndex={cleaned.reverse ? -1 : 0}
            aria-label="Clean Reverse into inline ⇄ Pin Modifier"
            onPointerMove={handleNodeSheen}
            onPointerDown={(e) => handleBloatPointerDown("reverse", e)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                absorbBloat("reverse");
              }
            }}
            className="dyn-node bloat w-[100px]"
          >
            <div className="node-head px-2 py-1 flex justify-between">
              <span className="text-[9.5px] font-medium text-[#E6A23C]">
                Reverse
              </span>
              <span className="font-v2-mono text-[7.5px] text-[#E6A23C]">
                ⇄
              </span>
            </div>
            <div className="px-2 py-1.5 font-v2-mono text-[8.5px] text-[#8F96A3] relative">
              <span className="port l amber" />
              Flip List
              <span className="port r amber" />
            </div>
          </div>

          <div
            id="bloat-graft"
            role="button"
            tabIndex={cleaned.graft ? -1 : 0}
            aria-label="Clean Graft into inline ↑ Pin Modifier"
            onPointerMove={handleNodeSheen}
            onPointerDown={(e) => handleBloatPointerDown("graft", e)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                absorbBloat("graft");
              }
            }}
            className="dyn-node bloat w-[96px]"
          >
            <div className="node-head px-2 py-1 flex justify-between">
              <span className="text-[9.5px] font-medium text-[#E6A23C]">
                Graft
              </span>
              <span className="font-v2-mono text-[7.5px] text-[#E6A23C]">
                ↑
              </span>
            </div>
            <div className="px-2 py-1.5 font-v2-mono text-[8.5px] text-[#8F96A3] relative">
              <span className="port l amber" />
              Branch
              <span className="port r amber" />
            </div>
          </div>

          <div
            id="bloat-material"
            role="button"
            tabIndex={cleaned.material ? -1 : 0}
            aria-label="Clean Material List into Pear Metadata"
            onPointerMove={handleNodeSheen}
            onPointerDown={(e) => handleBloatPointerDown("material", e)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                absorbBloat("material");
              }
            }}
            className="dyn-node bloat w-[124px]"
          >
            <div className="node-head px-2 py-1 flex justify-between">
              <span className="text-[9.5px] font-medium text-[#E6A23C]">
                Material List
              </span>
              <span className="font-v2-mono text-[7.5px] text-[#E05A47]">
                DRIFT
              </span>
            </div>
            <div className="px-2 py-1.5 font-v2-mono text-[8.5px] text-[#8F96A3] relative">
              Parallel Tree
              <span className="port r amber" />
            </div>
          </div>

          <div
            id="bloat-preview"
            role="button"
            tabIndex={cleaned.preview ? -1 : 0}
            aria-label="Clean Custom Preview into Loft Display Rules"
            onPointerMove={handleNodeSheen}
            onPointerDown={(e) => handleBloatPointerDown("preview", e)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                absorbBloat("preview");
              }
            }}
            className="dyn-node bloat w-[126px]"
          >
            <div className="node-head px-2 py-1 flex justify-between">
              <span className="text-[9.5px] font-medium text-[#E6A23C]">
                Custom Preview
              </span>
              <span className="font-v2-mono text-[7.5px] text-[#E6A23C]">
                HACK
              </span>
            </div>
            <div className="px-2 py-1.5 font-v2-mono text-[8.5px] text-[#8F96A3] relative">
              <span className="port l amber" />
              Dead End
            </div>
          </div>
        </div>

        {/* Bottom-Left Unboxed Editorial Caption (Mode 0) */}
        <section id="refactor-caption" aria-live="polite">
          {cleanedCount === 8 ? (
            <>
              <div className="font-v2-mono text-[10px] tracking-[0.16em] uppercase text-[#34D399] mb-1.5">
                PAVILION MIGRATED · 8 OF 8 CLEANED
              </div>
              <h2 className="font-v2-display text-[20px] sm:text-[25px] font-semibold uppercase tracking-[0.07em] text-[#F6F2EA] leading-tight mb-2">
                PAVILION MIGRATED · 12 → 4 NODES
              </h2>
              <p className="font-v2-sans text-[13px] font-light text-[#F6F2EA]/85 leading-[1.52] mb-3">
                Eight GH1 workarounds collapsed into native Pin Modifiers, Pear
                metadata, Shout and Listen channels, and Display Rules.
              </p>
              <button
                type="button"
                onClick={() => switchMode(1)}
                className="btn-hair emerald h-8 px-3.5"
              >
                Open Habit Translator →
              </button>
            </>
          ) : (
            <>
              <div
                className={`font-v2-mono text-[10px] tracking-[0.16em] uppercase mb-1.5 ${
                  cleanedCount > 0 ? "text-[#34D399]" : "text-[#E6A23C]"
                }`}
              >
                {lastMeta
                  ? `${lastMeta.eyebrow} · ${cleanedCount} OF 8 CLEANED`
                  : "LIVE REFACTOR · 0 OF 8 CLEANED"}
              </div>
              <p className="font-v2-sans text-[13px] sm:text-[13.5px] font-light text-[#F6F2EA]/85 leading-[1.55] mb-3">
                {lastMeta
                  ? lastMeta.text
                  : "This 12-node GH1 script powers the pavilion behind it. Clean the 8 amber bloat elements to migrate to GH2."}
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    const next = BLOAT_ORDER.find((k) => !cleaned[k]);
                    if (next) absorbBloat(next);
                  }}
                  className="font-v2-mono text-[10px] uppercase tracking-[0.1em] text-[#D8C7A8] hover:text-[#34D399] cursor-pointer"
                >
                  Clean next step →
                </button>
                <span className="desktop-only font-v2-mono text-[9.5px] text-[#8A8F9C]">
                  Drag amber nodes into emerald pins, or click them.
                </span>
              </div>
            </>
          )}
        </section>
      </div>

      {/* =================================================================
          MODE 1: 02 · HABIT TRANSLATOR (THE MUSCLE-MEMORY SPOTLIGHT)
         ================================================================= */}
      <div
        id="mode2-layer"
        style={{
          opacity: mode === 1 ? 1 : 0,
          pointerEvents: mode === 1 ? "auto" : "none",
          transform: mode === 1 ? "translateY(0)" : "translateY(12px)",
          transition:
            "opacity 400ms cubic-bezier(0.22, 1, 0.36, 1), transform 400ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <div className="w-full max-w-[820px] mx-auto px-5 sm:px-8 pt-8 sm:pt-12 pb-16 flex flex-col items-center text-center">
          <div className="font-v2-mono text-[9.5px] tracking-[0.2em] uppercase text-[#D8C7A8] mb-2.5">
            MUSCLE-MEMORY TRANSLATOR · 18 VISUAL WORKFLOWS
          </div>
          <h1 className="font-v2-display text-[1.6rem] sm:text-[2.25rem] font-semibold uppercase tracking-[0.1em] text-[#F6F2EA] leading-tight mb-5">
            IN GH1, I USUALLY
          </h1>

          {/* Sculptural Underline-Only Habit Input */}
          <div className="relative w-full max-w-[620px] mb-5">
            <input
              id="habit-input"
              ref={habitInputRef}
              type="text"
              value={habitQuery}
              onChange={(e) => setHabitQuery(e.target.value)}
              onKeyDown={handleHabitInputKeyDown}
              autoComplete="off"
              aria-label="Search GH1 habits or ask Hopper"
              placeholder="remove nulls, loop with Anemone, lock constraints, bake to layers…"
              className="w-full py-2.5 pr-8 text-center text-[13.5px] sm:text-[17px] font-light text-ellipsis"
            />
            {habitQuery && (
              <button
                type="button"
                onClick={() => setHabitQuery("")}
                className="absolute right-1 top-1/2 -translate-y-1/2 text-[#8A8F9C] hover:text-[#F6F2EA] font-v2-mono text-[14px] px-1.5 cursor-pointer"
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          {/* 18 Quiet Hairline Habit Pills */}
          <div className="v2-habit-pills flex flex-wrap items-center justify-center gap-1.5 mb-7 max-w-[780px]">
            {filteredHabits.map(({ h, i }) => (
              <button
                key={h.id}
                type="button"
                aria-pressed={i === selectedHabitIdx}
                onClick={() => selectHabit(i, true)}
                className={`habit-pill ${i === selectedHabitIdx ? "active" : ""}`}
              >
                {h.pill}
              </button>
            ))}
          </div>

          {/* Centered In-Place Spring Morph Showcase */}
          <div className="w-full max-w-[660px] flex flex-col items-center">
            <div className="relative w-full h-[164px] mb-3.5 flex items-center justify-center">
              <HabitMorphGraphic
                key={activeHabit.id}
                habit={activeHabit}
                svgRef={habitMorphSvgRef}
              />
            </div>

            {/* Clean Hairline GH1 HABIT | GH2 WAY Toggle */}
            <div
              role="tablist"
              aria-label="Habit Comparison View"
              className="inline-flex border border-white/[0.12] rounded-[2px] overflow-hidden font-v2-mono text-[9.5px] uppercase tracking-[0.1em] mb-5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={morphToggleTarget === 0}
                onClick={() => setMorphTarget(0)}
                className={`px-3.5 py-1.5 cursor-pointer ${
                  morphToggleTarget === 0
                    ? "bg-[#E6A23C]/15 text-[#E6A23C]"
                    : "text-[#8F96A3] hover:text-[#F6F2EA]"
                }`}
              >
                GH1 HABIT
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={morphToggleTarget === 1}
                onClick={() => setMorphTarget(1)}
                className={`px-3.5 py-1.5 border-l border-white/[0.1] cursor-pointer ${
                  morphToggleTarget === 1
                    ? "bg-[#34D399]/15 text-[#34D399]"
                    : "text-[#8F96A3] hover:text-[#F6F2EA]"
                }`}
              >
                GH2 WAY
              </button>
            </div>

            {/* Two Crisp Unboxed ASD-STE100 Lines */}
            <div className="w-full max-w-[590px] text-left space-y-2 mb-5">
              <p className="font-v2-sans text-[13.5px] font-light leading-[1.58] text-[#F6F2EA]/90">
                <span className="font-v2-mono text-[10px] uppercase tracking-[0.12em] text-[#E6A23C] mr-2">
                  REPLACE:
                </span>
                <span>{activeHabit.replace}</span>
              </p>
              <p className="font-v2-sans text-[13.5px] font-light leading-[1.58] text-[#8F96A3]">
                <span className="font-v2-mono text-[10px] uppercase tracking-[0.12em] text-[#34D399] mr-2">
                  WORKFLOW:
                </span>
                <span>{activeHabit.workflow}</span>
              </p>
            </div>

            {/* Quiet Hairline Actions: Ask Hopper + See Live in Act 2 */}
            <div className="flex flex-wrap items-center justify-center gap-6 mb-4">
              <button
                type="button"
                onClick={() => setHopperOpen((prev) => !prev)}
                className="font-v2-mono text-[10px] uppercase tracking-[0.12em] text-[#D8C7A8] hover:text-[#34D399] cursor-pointer"
              >
                {hopperOpen ? "Hide Hopper ↑" : "Ask Hopper why →"}
              </button>

              <button
                type="button"
                onClick={() => onJumpToAct2Shift(activeHabit.shiftIndex)}
                className="font-v2-mono text-[10px] uppercase tracking-[0.12em] text-[#34D399] hover:text-[#F6F2EA] border-b border-[#34D399]/35 hover:border-[#34D399] pb-0.5 cursor-pointer"
                title={`Jump to ${activeShiftTab} in Act 2`}
              >
                See live in Act 2 (Shift {activeShiftLabel}) ↗
              </button>
            </div>

            {/* Inline Unboxed Hopper Expansion + Live POST /api/hopper RAG */}
            <div
              id="hopper-inline-wrap"
              className={`w-full max-w-[660px] text-left ${hopperOpen ? "open" : ""}`}
            >
              <div id="hopper-inline-inner">
                <div className="pt-4 pb-3 border-t border-white/[0.08] space-y-5">
                  <div
                    id="hopper-cols"
                    className="grid grid-cols-1 sm:grid-cols-3 gap-5"
                  >
                    <div className="border-t border-[#E6A23C]/45 pt-2.5">
                      <div className="font-v2-mono text-[8.5px] uppercase tracking-[0.14em] text-[#E6A23C] mb-1.5">
                        WHY GH1 NEEDED IT
                      </div>
                      <p className="text-[12.5px] font-light leading-[1.6] text-[#8F96A3]">
                        {hopperCols.why}
                      </p>
                    </div>
                    <div className="border-t border-[#34D399]/55 pt-2.5">
                      <div className="font-v2-mono text-[8.5px] uppercase tracking-[0.14em] text-[#34D399] mb-1.5">
                        HOW GH2 SOLVES IT
                      </div>
                      <p className="text-[12.5px] font-light leading-[1.6] text-[#F6F2EA]/90">
                        {hopperCols.how}
                      </p>
                    </div>
                    <div className="border-t border-[#D8C7A8]/45 pt-2.5">
                      <div className="font-v2-mono text-[8.5px] uppercase tracking-[0.14em] text-[#D8C7A8] mb-1.5">
                        STUDIO TIP
                      </div>
                      <p className="text-[12.5px] font-light leading-[1.6] text-[#F6F2EA]/80">
                        {hopperCols.tip}
                      </p>
                    </div>
                  </div>

                  {/* Single Hairline Follow-up Input (Wired to POST /api/hopper) */}
                  <form
                    onSubmit={handleHopperFollowupSubmit}
                    className="flex items-center gap-2 border-b border-white/[0.12] focus-within:border-[#34D399]/60 pb-1.5"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#34D399] shrink-0" />
                    <input
                      type="text"
                      value={followupInput}
                      onChange={(e) => setFollowupInput(e.target.value)}
                      autoComplete="off"
                      aria-label="Ask Hopper any visual GH1 to GH2 question"
                      placeholder="Ask Hopper any visual GH1 to GH2 question..."
                      className="flex-1 min-w-0 bg-transparent text-[12.5px] text-[#F6F2EA] placeholder:text-[#8A8F9C] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={hopperLoading}
                      className="font-v2-mono text-[10px] uppercase tracking-[0.1em] text-[#D8C7A8] hover:text-[#34D399] disabled:opacity-50 cursor-pointer"
                    >
                      {hopperLoading ? "Reading..." : "Ask →"}
                    </button>
                  </form>

                  {/* Loading Indicator */}
                  {hopperLoading && (
                    <div
                      aria-live="polite"
                      className="flex items-center gap-2 font-v2-mono text-[10px] text-[#34D399] tracking-[0.06em] animate-pulse"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
                      <span>Hopper is reading Rhino 9.4 docs…</span>
                    </div>
                  )}

                  {/* Unboxed Live /api/hopper Answer + Citations */}
                  {hopperAnswer && !hopperLoading && (
                    <div
                      aria-live="polite"
                      className="pt-2 space-y-3 border-t border-white/[0.06]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-v2-mono text-[9.5px] px-1.5 py-0.5 border border-[#34D399]/40 text-[#34D399]">
                            {hopperAnswer.iconEquation}
                          </span>
                          <span className="font-v2-mono text-[8.5px] uppercase tracking-[0.12em] text-[#D8C7A8]">
                            {hopperAnswer.mode === "gemini-rag"
                              ? "RAG · GEMINI"
                              : hopperAnswer.mode === "local-grounded"
                                ? "LOCAL GROUNDED"
                                : "LOCAL HABIT MATCHER"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {hopperAnswer.note && (
                            <span className="font-v2-mono text-[8.5px] text-[#8F96A3]">
                              {hopperAnswer.note}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={handleCopyHopperAnswer}
                            aria-label="Copy Hopper answer"
                            className="font-v2-mono text-[9px] uppercase tracking-[0.1em] px-2 py-0.5 border border-white/[0.12] hover:border-[#34D399] text-[#A1A1AA] hover:text-[#34D399] cursor-pointer"
                          >
                            {copiedAnswer ? "Copied" : "Copy"}
                          </button>
                        </div>
                      </div>

                      <HopperFormattedAnswer answer={hopperAnswer.answer} />

                      {hopperAnswer.citations.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <span className="font-v2-mono text-[8.5px] uppercase tracking-[0.12em] text-[#8A8F9C]">
                            SOURCES:
                          </span>
                          {hopperAnswer.citations.map((c) => (
                            <a
                              key={`${c.category}:${c.slug}`}
                              href={c.officialUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-v2-mono text-[9px] px-2 py-0.5 border border-white/[0.12] hover:border-[#34D399] text-[#D8C7A8] hover:text-[#34D399]"
                            >
                              {c.title} ↗
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
