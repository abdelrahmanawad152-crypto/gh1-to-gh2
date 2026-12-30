"use client";

import React, { useEffect, useRef, useState } from "react";
import type { MatchedVideo } from "@/v2/data/videos";

export interface HopperCitation {
  title: string;
  category: string;
  slug: string;
  internalHref: string;
  officialUrl: string;
}

export interface HopperTurn {
  id: string;
  question: string;
  answer: string;
  isStreaming: boolean;
  mode: "gemini-rag" | "local-grounded" | "local-fallback";
  model: string | null;
  cached: boolean;
  citations: HopperCitation[];
  followUps: string[];
  matchedVideo: MatchedVideo | null;
  detectedIdiom: string | null;
  note?: string;
}

export interface HopperThreadProps {
  turns: HopperTurn[];
  isStreaming: boolean;
  followupInput: string;
  onFollowupInputChange: (val: string) => void;
  onSubmitQuestion: (question: string) => void;
  onSelectFollowUp: (question: string) => void;
  onStopStreaming: () => void;
  onResetThread: () => void;
}

function renderCodeAndMathSegments(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\$[A-Za-z0-9_]+\$)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="font-v2-mono text-[11px] px-1 py-0.5 bg-[#0B0C0E]/80 border-b border-[#10B981]/40 text-[#10B981]"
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
          className="font-v2-mono text-[11px] px-1 py-0.5 bg-[#0B0C0E]/80 border-b border-[#10B981]/40 text-[#10B981]"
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

function HopperFormattedAnswer({
  answer,
  isStreaming,
}: {
  answer: string;
  isStreaming: boolean;
}) {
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
    <div className="space-y-1.5 text-[12.5px] font-v2-sans font-light leading-[1.62] text-[#F6F2EA]/90">
      {blocks.map((block, idx) => {
        const isLast = idx === blocks.length - 1;
        const cursor =
          isStreaming && isLast ? (
            <span
              aria-hidden="true"
              className="inline-block w-1.5 h-3.5 ml-1 align-middle bg-[#10B981] animate-pulse"
            />
          ) : null;

        if (block.type === "code") {
          return (
            <pre
              key={idx}
              className="my-1.5 border-l border-emerald-500/40 pl-3 py-1.5 bg-[#07080A]/60 font-v2-mono text-[11px] leading-[1.55] text-[#10B981] overflow-x-auto select-text"
            >
              <code>{block.text}</code>
              {cursor}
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
              {cursor}
            </div>
          );
        }
        if (block.type === "bullet") {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-[#10B981] font-v2-mono text-[10px] mt-0.5 shrink-0">
                {block.marker}
              </span>
              <span>
                {renderInlineMarkdownSegments(block.text)}
                {cursor}
              </span>
            </div>
          );
        }
        return (
          <p key={idx}>
            {renderInlineMarkdownSegments(block.text)}
            {cursor}
          </p>
        );
      })}
    </div>
  );
}

export function HopperThread({
  turns,
  isStreaming,
  followupInput,
  onFollowupInputChange,
  onSubmitQuestion,
  onSelectFollowUp,
  onStopStreaming,
  onResetThread,
}: HopperThreadProps) {
  const [copiedTurnId, setCopiedTurnId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyTurn = (turn: HopperTurn) => {
    if (!turn.answer) return;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(turn.answer);
    }
    setCopiedTurnId(turn.id);
    if (copyTimerRef.current !== null) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedTurnId(null);
      copyTimerRef.current = null;
    }, 1800);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = followupInput.trim();
    if (!q || isStreaming) return;
    onSubmitQuestion(q);
  };

  return (
    <div className="space-y-4">
      {turns.length > 0 && (
        <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
          <div className="font-v2-mono text-[9px] uppercase tracking-[0.14em] text-[#D8C7A8]">
            HOPPER · UNDERSTANDING LOOP · {turns.length}{" "}
            {turns.length === 1 ? "TURN" : "TURNS"}
          </div>
          <button
            type="button"
            onClick={onResetThread}
            className="font-v2-mono text-[9px] uppercase tracking-[0.12em] text-[#8F96A3] hover:text-[#F6F2EA] cursor-pointer"
          >
            Reset thread
          </button>
        </div>
      )}

      {turns.length > 0 && (
        <div className="space-y-5" aria-live="polite">
          {turns.map((turn, idx) => {
            const isLatestTurn = idx === turns.length - 1;
            const statusParts: string[] = [
              turn.mode === "gemini-rag"
                ? "GH2 · LIVE DOCS"
                : turn.mode === "local-grounded"
                  ? "GH2 · LOCAL DOCS"
                  : "OFFLINE MATCH",
            ];
            if (turn.cached) statusParts.push("CACHED");
            if (turn.isStreaming) statusParts.push("STREAMING");

            return (
              <div
                key={turn.id}
                className={idx > 0 ? "pt-4 border-t border-white/10" : ""}
              >
                {/* User Turn */}
                <div className="border-l border-amber-500/50 pl-3.5">
                  <div className="font-v2-mono text-[8.5px] uppercase tracking-[0.14em] text-[#F59E0B] mb-1">
                    YOU · GH1 WORKFLOW
                  </div>
                  <p className="font-v2-sans text-[13px] font-normal leading-[1.55] text-[#F6F2EA]">
                    {turn.question}
                  </p>
                </div>

                {/* Hopper Turn */}
                <div className="border-l border-emerald-500/60 pl-3.5 mt-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-v2-mono text-[8.5px] uppercase tracking-[0.14em] text-[#10B981]">
                        {statusParts.join(" · ")}
                      </span>
                      {turn.note && (
                        <span className="font-v2-mono text-[8.5px] text-[#8F96A3]">
                          · {turn.note}
                        </span>
                      )}
                    </div>
                    {!turn.isStreaming && turn.answer && (
                      <button
                        type="button"
                        onClick={() => handleCopyTurn(turn)}
                        aria-label="Copy Hopper response"
                        className="font-v2-mono text-[9px] uppercase tracking-[0.12em] text-[#8F96A3] hover:text-[#10B981] cursor-pointer"
                      >
                        {copiedTurnId === turn.id ? "Copied" : "Copy"}
                      </button>
                    )}
                  </div>

                  {turn.isStreaming && !turn.answer && (
                    <div className="flex items-center gap-2 font-v2-mono text-[10px] text-[#10B981] tracking-[0.06em] animate-pulse">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                      <span>Reading Rhino 9.4 documentation…</span>
                    </div>
                  )}

                  {turn.answer && (
                    <HopperFormattedAnswer
                      answer={turn.answer}
                      isStreaming={turn.isStreaming}
                    />
                  )}

                  {turn.matchedVideo !== null && (
                    <div className="border-t border-white/10 pt-2.5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-v2-mono text-[8.5px] uppercase tracking-[0.14em] text-[#D8C7A8]">
                          VIDEO WALKTHROUGH
                        </span>
                        <span className="font-v2-mono text-[9px] text-[#8F96A3]">
                          {turn.matchedVideo.title} · {turn.matchedVideo.duration}
                        </span>
                      </div>
                      <iframe
                        src={turn.matchedVideo.embedUrl}
                        title={turn.matchedVideo.title}
                        className="aspect-video w-full border-0 bg-[#050608]"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        loading="lazy"
                      />
                    </div>
                  )}

                  {turn.citations.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1">
                      <span className="font-v2-mono text-[8.5px] uppercase tracking-[0.12em] text-[#8A8F9C]">
                        SOURCES:
                      </span>
                      {turn.citations.map((c) => (
                        <a
                          key={`${c.category}:${c.slug}`}
                          href={c.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-v2-mono text-[9.5px] border-b border-white/15 hover:border-[#10B981] text-[#D8C7A8] hover:text-[#10B981] pb-0.5 transition-colors"
                        >
                          {c.title} ↗
                        </a>
                      ))}
                    </div>
                  )}

                  {isLatestTurn &&
                    !turn.isStreaming &&
                    turn.followUps.length > 0 && (
                      <div className="pt-2.5 border-t border-white/10 space-y-1.5">
                        <div className="font-v2-mono text-[8.5px] uppercase tracking-[0.14em] text-[#D8C7A8]">
                          CONTINUE THIS LOOP
                        </div>
                        <div className="space-y-1.5">
                          {turn.followUps.map((q, fIdx) => (
                            <button
                              key={`${turn.id}-fu-${fIdx}`}
                              type="button"
                              onClick={() => onSelectFollowUp(q)}
                              className="block w-full text-left border-l border-white/15 hover:border-[#10B981] pl-2.5 py-0.5 font-v2-sans text-[12px] font-light text-[#F6F2EA]/80 hover:text-[#10B981] transition-colors cursor-pointer"
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom Hairline Underline Follow-Up Input */}
      <form
        onSubmit={handleFormSubmit}
        className="flex items-center gap-2 border-b border-white/15 focus-within:border-[#10B981]/70 pb-1.5 pt-2"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] shrink-0" />
        <input
          type="text"
          value={followupInput}
          onChange={(e) => onFollowupInputChange(e.target.value)}
          autoComplete="off"
          aria-label="Ask a follow-up question or describe another GH1 workflow"
          placeholder="Ask a follow-up question or describe another GH1 workflow..."
          className="flex-1 min-w-0 bg-transparent text-[12.5px] text-[#F6F2EA] placeholder:text-[#8A8F9C] focus:outline-none"
        />
        {isStreaming ? (
          <button
            type="button"
            onClick={onStopStreaming}
            className="font-v2-mono text-[10px] uppercase tracking-[0.1em] text-[#F59E0B] hover:text-[#F6F2EA] cursor-pointer"
          >
            Stop
          </button>
        ) : (
          <button
            type="submit"
            disabled={!followupInput.trim()}
            className="font-v2-mono text-[10px] uppercase tracking-[0.1em] text-[#D8C7A8] hover:text-[#10B981] disabled:opacity-40 cursor-pointer"
          >
            Ask →
          </button>
        )}
      </form>
    </div>
  );
}
