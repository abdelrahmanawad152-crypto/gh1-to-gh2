"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Box,
  Brackets,
  CheckCircle2,
  Circle,
  CircleDot,
  Clock,
  Code2,
  Compass,
  Eye,
  Globe,
  Grid3x3,
  Hash,
  Layers,
  Lock,
  Move,
  Network,
  Package,
  Palette,
  PenTool,
  Repeat,
  Ruler,
  Shapes,
  Sigma,
  Sliders,
  Sparkles,
  Spline,
  Sun,
  Tag,
  Target,
  ToggleLeft,
  Wind,
  X,
} from "lucide-react";
import {
  TOPIC_ATLAS_CATEGORIES,
  type TopicAtlasCategoryId,
  type TopicAtlasItem,
} from "@/lib/gh2-topic-atlas";
import { updatePointerSheen } from "@/lib/gh2-search-client";
import { useJourneyScroll } from "./JourneyScrollContext";
import {
  AskHopperChip,
  ConceptEquationPill,
  ConceptHeader,
} from "./ConceptVisualPrimitives";

function renderAtlasIcon(iconKey: string, className = "h-3.5 w-3.5") {
  switch (iconKey) {
    case "package":
      return <Package className={className} />;
    case "sliders":
      return <Sliders className={className} />;
    case "eye":
      return <Eye className={className} />;
    case "compass":
      return <Compass className={className} />;
    case "book":
      return <BookOpen className={className} />;
    case "cpu":
      return <Network className={className} />;
    case "tag":
      return <Tag className={className} />;
    case "hash":
      return <Hash className={className} />;
    case "toggle":
      return <ToggleLeft className={className} />;
    case "sigma":
      return <Sigma className={className} />;
    case "brackets":
      return <Brackets className={className} />;
    case "sparkles":
      return <Sparkles className={className} />;
    case "clock":
      return <Clock className={className} />;
    case "activity":
      return <Activity className={className} />;
    case "target":
      return <Target className={className} />;
    case "ruler":
      return <Ruler className={className} />;
    case "move":
      return <Move className={className} />;
    case "arrow":
      return <ArrowUpRight className={className} />;
    case "dot":
      return <CircleDot className={className} />;
    case "wind":
      return <Wind className={className} />;
    case "code":
      return <Code2 className={className} />;
    case "palette":
      return <Palette className={className} />;
    case "sun":
      return <Sun className={className} />;
    case "pentool":
      return <PenTool className={className} />;
    case "check":
      return <CheckCircle2 className={className} />;
    case "lock":
      return <Lock className={className} />;
    case "alert":
      return <AlertTriangle className={className} />;
    case "shapes":
      return <Shapes className={className} />;
    case "box":
      return <Box className={className} />;
    case "circle":
      return <Circle className={className} />;
    case "spline":
      return <Spline className={className} />;
    case "grid":
      return <Grid3x3 className={className} />;
    case "layers":
      return <Layers className={className} />;
    case "globe":
      return <Globe className={className} />;
    case "network":
      return <Network className={className} />;
    case "repeat":
      return <Repeat className={className} />;
    default:
      return <Shapes className={className} />;
  }
}

function compactSummaryLine(raw: string): string {
  const firstSentence = raw.split(/(?<=[.!?])\s+/)[0] ?? raw;
  const words = firstSentence.trim().split(/\s+/);
  if (words.length <= 16) return firstSentence.trim();
  return `${words.slice(0, 15).join(" ")}…`;
}

export function Chapter3TopicAtlas({ topics }: { topics: TopicAtlasItem[] }) {
  const { openAskHopper } = useJourneyScroll();
  const [activeCategory, setActiveCategory] = useState<
    TopicAtlasCategoryId | "all"
  >("data-meta");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  const countsByCategory = useMemo(() => {
    const map = new Map<TopicAtlasCategoryId, number>();
    for (const cat of TOPIC_ATLAS_CATEGORIES) {
      map.set(cat.id, 0);
    }
    for (const topic of topics) {
      map.set(topic.categoryId, (map.get(topic.categoryId) ?? 0) + 1);
    }
    return map;
  }, [topics]);

  const visibleTopics = useMemo(() => {
    if (activeCategory === "all") return topics;
    return topics.filter((t) => t.categoryId === activeCategory);
  }, [activeCategory, topics]);

  const selectedTopic = useMemo(
    () => topics.find((t) => t.slug === selectedSlug) ?? null,
    [selectedSlug, topics]
  );

  const selectedCatLabel = selectedTopic
    ? TOPIC_ATLAS_CATEGORIES.find((c) => c.id === selectedTopic.categoryId)
        ?.label ?? ""
    : "";

  return (
    <article
      id="gh2-topic-atlas"
      aria-labelledby="topic-atlas-heading"
      onPointerMove={updatePointerSheen}
      className="liquid-glass-panel liquid-glass-sheen p-4 sm:p-5 md:p-6 space-y-4"
    >
      <ConceptHeader
        icon={<Grid3x3 className="h-3.5 w-3.5" />}
        tag="Complete Topic Atlas"
        title={`All ${topics.length} Official GH2 Topics`}
        titleId="topic-atlas-heading"
        subtitle="Every Rhino 9.4 topic grouped into six visual filters with instant previews."
        equation={{
          gh1: "Scattered Forums",
          gh2: `${topics.length} Indexed Topics`,
        }}
        askQuestion="Give me a guided tour of the 66 official Grasshopper 2 topics in Rhino 9.4."
        onAsk={openAskHopper}
      />

      {/* 6 Icon-Led Visual Filter Pills + All Toggle */}
      <div
        role="tablist"
        aria-label="Filter GH2 topics by category"
        className="flex flex-wrap items-center gap-1.5"
      >
        {TOPIC_ATLAS_CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.id;
          const count = countsByCategory.get(cat.id) ?? 0;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setActiveCategory(cat.id);
                setSelectedSlug(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                isActive
                  ? "border-[#047857] bg-[#047857] text-white"
                  : "border-[#141517]/14 bg-white/60 text-[#141517] hover:border-[#059669]/45 hover:text-[#047857]"
              }`}
            >
              <span aria-hidden="true">{renderAtlasIcon(cat.iconKey, "h-3 w-3")}</span>
              <span>{cat.label}</span>
              <span
                className={`tabular-mono rounded-full px-1.5 py-0.2 text-[9.5px] ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-[#141517]/8 text-[#52555C]"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          role="tab"
          aria-selected={activeCategory === "all"}
          onClick={() => {
            setActiveCategory("all");
            setSelectedSlug(null);
          }}
          className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 font-mono text-[10.5px] font-semibold transition-colors ${
            activeCategory === "all"
              ? "border-[#141517] bg-[#141517] text-[#F4F3EE]"
              : "border-[#141517]/14 bg-white/50 text-[#52555C] hover:text-[#141517]"
          }`}
        >
          <span>All ({topics.length})</span>
        </button>
      </div>

      {/* Compact Inline Visual Preview Panel (shown when a tile is clicked) */}
      {selectedTopic && (
        <div
          role="region"
          aria-label={`Preview for ${selectedTopic.title}`}
          className="rounded-2xl border border-[#059669]/35 bg-white/80 p-4 space-y-2.5 shadow-xs"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-[#059669]/12 text-[#047857]">
                {renderAtlasIcon(selectedTopic.iconKey, "h-4 w-4")}
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-[#141517]">
                    {selectedTopic.title}
                  </h3>
                  <span className="tabular-mono rounded-full border border-[#059669]/25 bg-[#059669]/10 px-2 py-0.5 text-[9.5px] font-semibold text-[#047857]">
                    {selectedCatLabel}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedSlug(null)}
              aria-label="Close topic preview"
              className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[#52555C] hover:bg-[#141517]/10 hover:text-[#141517]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <p className="text-xs leading-snug text-[#52555C] line-clamp-2 sm:truncate">
            {compactSummaryLine(selectedTopic.summary)}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <ConceptEquationPill
              gh1={selectedTopic.equation.gh1}
              gh2={selectedTopic.equation.gh2}
              compact
            />

            <div className="flex max-w-full flex-wrap items-center gap-2">
              <Link
                href={`/docs/topic/${selectedTopic.slug}`}
                className="inline-flex max-w-full items-center gap-1 rounded-full bg-[#141517] px-3 py-1 font-mono text-[10.5px] font-semibold text-[#F4F3EE] hover:bg-[#059669] transition-colors"
              >
                <span className="truncate">/docs/topic/{selectedTopic.slug}</span>
                <ArrowRight className="h-3 w-3 shrink-0" />
              </Link>
              <AskHopperChip
                question={`Explain the Grasshopper 2 topic "${selectedTopic.title}" for an experienced GH1 user.`}
                onAsk={openAskHopper}
                compact
              />
            </div>
          </div>
        </div>
      )}

      {/* Ultra-Clean Liquid Glass Icon Tile Grid */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {visibleTopics.map((topic) => {
          const isSelected = selectedSlug === topic.slug;
          return (
            <button
              key={topic.slug}
              type="button"
              onClick={() =>
                setSelectedSlug((prev) => (prev === topic.slug ? null : topic.slug))
              }
              className={`group flex items-start gap-2.5 rounded-2xl border p-2.5 text-left transition-colors ${
                isSelected
                  ? "border-[#059669] bg-[#059669]/12 shadow-xs"
                  : "border-[#141517]/10 bg-white/45 hover:border-[#059669]/40 hover:bg-white/75"
              }`}
            >
              <span
                aria-hidden="true"
                className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                  isSelected
                    ? "bg-[#047857] text-white"
                    : "bg-[#059669]/12 text-[#047857] group-hover:bg-[#059669]/20"
                }`}
              >
                {renderAtlasIcon(topic.iconKey, "h-3.5 w-3.5")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11.5px] font-semibold tracking-tight text-[#141517]">
                  {topic.title}
                </span>
                <span className="block truncate font-mono text-[9.5px] text-[#52555C]">
                  {topic.shortTag}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </article>
  );
}
