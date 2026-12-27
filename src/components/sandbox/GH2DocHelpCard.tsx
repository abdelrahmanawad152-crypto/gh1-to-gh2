"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, Sparkles, X } from "lucide-react";
import {
  getNodeSpec,
  type GH2Node,
  type LiveGH2NodeKind,
} from "@/lib/gh2-graph-engine";
import { LIVE_KIND_TO_OFFICIAL_DOC } from "@/lib/gh2-spec-catalog";
import { GH2ComponentIcon } from "./GH2ComponentIcons";

interface GH2DocHelpCardProps {
  node: GH2Node | null;
  onClose: () => void;
}

export function GH2DocHelpCard({ node, onClose }: GH2DocHelpCardProps) {
  if (!node) {
    return (
      <div
        role="dialog"
        data-gh2-overlay
        data-lenis-prevent
        aria-label="Grasshopper 2 Interactive Help"
        onPointerDown={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
        className="absolute right-3 top-3 z-40 w-[min(360px,calc(100%-1.5rem))] rounded-2xl border-[1.25px] border-[#2C3038]/25 bg-white/98 p-4 shadow-2xl backdrop-blur-md space-y-3"
      >
        <div className="flex items-start justify-between gap-2 border-b border-[#141517]/10 pb-2.5">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#059669]">
              ? GH2 Interactive Docs
            </div>
            <h3 className="text-sm font-semibold text-[#141517]">
              Rhino 9.4 Grasshopper 2 Reference
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close documentation card"
            className="rounded-full p-1 text-[#52555C] hover:bg-[#141517]/8 hover:text-[#141517]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-[#52555C]">
          Select any component capsule and click <kbd className="font-mono font-semibold text-[#141517]">?</kbd> (or press <kbd className="font-mono font-semibold text-[#141517]">F1</kbd>) to inspect its official Rhino 9.4 pin specification, or double-click the canvas to spawn any of the 1,431 documented GH2 nodes.
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <Link
            href="/docs"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141517] hover:text-[#059669]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#059669]" />
            <span>Browse 2,031 Docs</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#059669]" />
          </Link>

          <button
            type="button"
            onClick={() => {
              window.dispatchEvent(
                new CustomEvent("gh2:ask-hopper", {
                  detail: {
                    question:
                      "Walk me through the core Grasshopper 2 workflow in this sandbox (Pears, Pin Modifiers, Display Rules, Shout/Listen).",
                    contextLabel: "Sandbox · ? Docs",
                  },
                })
              );
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#059669]/10 px-3 py-1.5 text-xs font-semibold text-[#047857] hover:bg-[#059669] hover:text-white transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Ask Hopper</span>
          </button>
        </div>
      </div>
    );
  }

  const spec = getNodeSpec(node);
  const isOfficialSpec = node.kind === "official-spec";
  const liveRef = !isOfficialSpec
    ? LIVE_KIND_TO_OFFICIAL_DOC[node.kind as LiveGH2NodeKind]
    : null;

  const docHref = isOfficialSpec
    ? `/docs/spec/${node.specMeta?.slug ?? ""}`
    : `/docs/${liveRef?.category ?? "topic"}/${liveRef?.slug ?? "metadata"}`;

  const officialUrl = isOfficialSpec
    ? node.specMeta?.url ?? null
    : liveRef
    ? `https://www.rhino3d.com/docs/grasshopper2/${
        liveRef.category === "spec" ? "specs" : "topics"
      }/${liveRef.slug}.html`
    : null;

  const title = isOfficialSpec
    ? node.specMeta?.title ?? node.label
    : node.label || spec.name;

  const subLabel = isOfficialSpec
    ? `${node.specMeta?.tab ?? spec.category} · ${node.specMeta?.sub ?? "Spec"}`
    : `${spec.category} · ${liveRef?.title ?? spec.name}`;

  const summary = isOfficialSpec
    ? node.specMeta?.summary || spec.description
    : liveRef?.summary || spec.description;

  const askPrompt = isOfficialSpec
    ? `Explain how the "${title}" component works in Rhino 9 Grasshopper 2 (${subLabel}), including its inputs/outputs and a practical example.`
    : `Explain how "${spec.name}" works in Grasshopper 2 with a practical example.`;

  return (
    <div
      role="dialog"
      data-gh2-overlay
      data-lenis-prevent
      aria-label={`Official GH2 Documentation for ${title}`}
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      className="absolute right-3 top-3 z-40 max-h-[calc(100%-24px)] w-[min(380px,calc(100%-1.5rem))] overflow-y-auto rounded-2xl border-[1.25px] border-[#2C3038]/25 bg-white/98 p-4 shadow-2xl backdrop-blur-md space-y-3"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-[#141517]/10 pb-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#2C3038]/20 bg-[#FAF9F5]">
            <GH2ComponentIcon
              kind={node.kind}
              tab={spec.category}
              className="h-5 w-5"
            />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold ${
                  isOfficialSpec
                    ? "border border-[#2C3038]/18 bg-[#F4F3EE] text-[#52555C]"
                    : "border border-[#059669]/30 bg-[#059669]/10 text-[#047857]"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isOfficialSpec ? "bg-[#52555C]" : "bg-[#059669]"
                  }`}
                />
                <span>
                  {isOfficialSpec ? "Official GH2 Spec Capsule" : "Live 3D Engine"}
                </span>
              </span>
              <span className="tabular-mono font-mono text-[9.5px] text-[#52555C]">
                {subLabel}
              </span>
            </div>
            <h3 className="mt-1 truncate text-sm font-semibold text-[#141517]">
              {title}
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close component documentation"
          className="shrink-0 rounded-full p-1 text-[#52555C] hover:bg-[#141517]/8 hover:text-[#141517]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Summary */}
      <p className="text-xs leading-relaxed text-[#4A4D55]">{summary}</p>

      {isOfficialSpec && (
        <div className="rounded-xl border border-[#2C3038]/12 bg-[#FAF9F5] px-2.5 py-2 font-mono text-[10px] leading-relaxed text-[#52555C]">
          Pass-through reference capsule: preserves wire continuity &amp; Pin Modifiers while exposing official Rhino 9.4 pin signatures.
        </div>
      )}

      {/* Inputs & Outputs Reference */}
      {(spec.inputs.length > 0 || spec.outputs.length > 0) && (
        <div className="grid grid-cols-1 gap-2 rounded-xl border border-[#141517]/10 bg-[#FAF9F5] p-2.5 text-[10.5px]">
          {spec.inputs.length > 0 && (
            <div className="space-y-1">
              <div className="font-mono text-[9px] font-semibold uppercase tracking-wider text-[#52555C]">
                Inputs ({spec.inputs.length})
              </div>
              {spec.inputs.map((pin) => (
                <div key={pin.id} className="flex items-start gap-1.5">
                  <span className="shrink-0 rounded bg-white px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#141517] border border-[#141517]/12">
                    {pin.label}
                  </span>
                  <span className="text-[#52555C] leading-snug">
                    {pin.description || pin.type}
                  </span>
                </div>
              ))}
            </div>
          )}

          {spec.outputs.length > 0 && (
            <div className="space-y-1 border-t border-[#141517]/8 pt-1.5">
              <div className="font-mono text-[9px] font-semibold uppercase tracking-wider text-[#059669]">
                Outputs ({spec.outputs.length})
              </div>
              {spec.outputs.map((pin) => (
                <div key={pin.id} className="flex items-start gap-1.5">
                  <span className="shrink-0 rounded bg-[#059669]/10 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#047857] border border-[#059669]/25">
                    {pin.label}
                  </span>
                  <span className="text-[#52555C] leading-snug">
                    {pin.description || pin.type}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#141517]/10 pt-2.5">
        <div className="flex items-center gap-2.5">
          <Link
            href={docHref}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#141517] hover:text-[#059669]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#059669]" />
            <span>Open Spec Doc</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#059669]" />
          </Link>

          {officialUrl && (
            <a
              href={officialUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-0.5 font-mono text-[10px] text-[#52555C] hover:text-[#059669]"
            >
              <span>rhino3d</span>
              <ArrowUpRight className="h-3 w-3" />
            </a>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            window.dispatchEvent(
              new CustomEvent("gh2:ask-hopper", {
                detail: {
                  question: askPrompt,
                  contextLabel: `Sandbox · ${title}`,
                },
              })
            );
          }}
          className="inline-flex items-center gap-1 rounded-full bg-[#059669]/12 px-3 py-1.5 text-xs font-semibold text-[#047857] hover:bg-[#059669] hover:text-white transition-colors"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Ask Hopper</span>
        </button>
      </div>
    </div>
  );
}
