"use client";

import React from "react";

interface ConceptEquationPillProps {
  gh1: string;
  gh2: string;
  gh1Icon?: React.ReactNode;
  gh2Icon?: React.ReactNode;
  compact?: boolean;
}

export function ConceptEquationPill({
  gh1,
  gh2,
  gh1Icon,
  gh2Icon,
  compact = false,
}: ConceptEquationPillProps) {
  return (
    <div
      className={`inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-full border border-[#141517]/12 bg-white/70 font-mono ${
        compact ? "px-2.5 py-0.5 text-[10px]" : "px-3 py-1 text-[11px]"
      }`}
    >
      <span className="inline-flex items-center gap-1 font-semibold text-[#B45309]">
        <span className="rounded bg-[#D97706]/15 px-1 py-0.5 text-[9px] uppercase tracking-wider text-[#D97706]">
          GH1
        </span>
        {gh1Icon && (
          <span className="inline-flex items-center text-[#D97706]" aria-hidden="true">
            {gh1Icon}
          </span>
        )}
        <span>{gh1}</span>
      </span>

      <span className="font-bold text-[#141517]" aria-hidden="true">
        →
      </span>

      <span className="inline-flex items-center gap-1 font-semibold text-[#047857]">
        <span className="rounded bg-[#059669]/15 px-1 py-0.5 text-[9px] uppercase tracking-wider text-[#059669]">
          GH2
        </span>
        {gh2Icon && (
          <span className="inline-flex items-center text-[#059669]" aria-hidden="true">
            {gh2Icon}
          </span>
        )}
        <span>{gh2}</span>
      </span>
    </div>
  );
}

interface AskHopperChipProps {
  question: string;
  label?: string;
  onAsk: (question: string) => void;
  compact?: boolean;
}

export function AskHopperChip({
  question,
  label = "Ask Hopper",
  onAsk,
  compact = false,
}: AskHopperChipProps) {
  return (
    <button
      type="button"
      onClick={() => onAsk(question)}
      title={question}
      className={`inline-flex items-center gap-1.5 rounded-full border border-[#059669]/25 bg-white/75 font-medium text-[#141517] transition-colors hover:border-[#059669] hover:text-[#047857] ${
        compact ? "px-2.5 py-0.5 text-[10px]" : "px-3 py-1 text-[11px]"
      }`}
    >
      <span
        aria-hidden="true"
        className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#059669]/14 font-mono text-[10px] font-bold text-[#047857]"
      >
        ?
      </span>
      <span>{label}</span>
    </button>
  );
}

interface ConceptHeaderProps {
  icon: React.ReactNode;
  tag: string;
  title: React.ReactNode;
  titleId?: string;
  subtitle: string;
  equation: {
    gh1: string;
    gh2: string;
    gh1Icon?: React.ReactNode;
    gh2Icon?: React.ReactNode;
  };
  askQuestion: string;
  onAsk: (question: string) => void;
  rightSlot?: React.ReactNode;
  size?: "lg" | "md" | "sm";
}

export function ConceptHeader({
  icon,
  tag,
  title,
  titleId,
  subtitle,
  equation,
  askQuestion,
  onAsk,
  rightSlot,
  size = "md",
}: ConceptHeaderProps) {
  const headingClass =
    size === "lg"
      ? "text-[clamp(1.5rem,4.5vw,2.35rem)] font-semibold leading-[1.12] tracking-[-0.03em] text-[#141517]"
      : size === "sm"
      ? "text-[clamp(1.05rem,2.5vw,1.25rem)] font-semibold leading-[1.2] tracking-[-0.025em] text-[#141517]"
      : "text-[clamp(1.25rem,3.2vw,1.65rem)] font-semibold leading-[1.18] tracking-[-0.025em] text-[#141517]";

  return (
    <div className="space-y-2.5 border-b border-[#141517]/10 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#059669]">
          <span className="inline-flex items-center" aria-hidden="true">
            {icon}
          </span>
          <span>{tag}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {rightSlot}
          <AskHopperChip
            question={askQuestion}
            onAsk={onAsk}
            compact={size === "sm"}
          />
        </div>
      </div>

      <h2 id={titleId} className={headingClass}>
        {title}
      </h2>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
        <p className="text-xs sm:text-sm leading-snug text-[#52555C]">
          {subtitle}
        </p>
        <ConceptEquationPill
          gh1={equation.gh1}
          gh2={equation.gh2}
          gh1Icon={equation.gh1Icon}
          gh2Icon={equation.gh2Icon}
          compact={size === "sm"}
        />
      </div>
    </div>
  );
}
