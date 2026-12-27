"use client";

import { loadSearchBundle, type SearchDocItem } from "./gh2-search-client";
import {
  GH2_COMPONENT_SPECS,
  GH2_RIBBON_TAB_LIST,
  type GH2PinDef,
  type GH2RibbonTab,
  type LiveGH2NodeKind,
  type OfficialSpecNodeMeta,
  type PinDataType,
} from "./gh2-graph-engine";

export interface OfficialGH2SpecItem extends OfficialSpecNodeMeta {
  acronym: string;
  searchHaystack: string;
  pinSignature: string;
}

export interface FuzzyComponentMatch {
  key: string;
  tier: "live" | "official-spec";
  liveKind?: LiveGH2NodeKind;
  officialSpec?: OfficialGH2SpecItem;
  title: string;
  tab: GH2RibbonTab;
  sub: string;
  description: string;
  pinSignature: string;
  score: number;
}

export interface LiveDocReference {
  category: "spec" | "topic";
  slug: string;
  title: string;
  summary: string;
}

export const LIVE_KIND_TO_OFFICIAL_DOC: Record<LiveGH2NodeKind, LiveDocReference> = {
  "number-slider": {
    category: "spec",
    slug: "00000000984c4141ab953491434e7569",
    title: "Slider",
    summary: "Number slider driving continuous numeric inputs across the GH2 graph.",
  },
  value: {
    category: "spec",
    slug: "000000008d8a4ec9b94fc4d355341bd6",
    title: "Value",
    summary: "Define one or more strongly-typed values using text.",
  },
  "text-input": {
    category: "spec",
    slug: "00000000c56542c0a45a1d697b475f74",
    title: "Text Input",
    summary: "Dedicated input object for textual values, cleanly separated from Panel.",
  },
  panel: {
    category: "spec",
    slug: "000000001b2e45d0b808a7806c466338",
    title: "Panel",
    summary: "Read-only data inspector showing structure, values, and Pear metadata.",
  },
  "math-expression": {
    category: "spec",
    slug: "00000000f1034832a7e84a187fcbd067",
    title: "Evaluate Expression",
    summary: "Evaluate mathematical expressions against input variables.",
  },
  "construct-series": {
    category: "spec",
    slug: "0000000006b142528a12f9d56f03b469",
    title: "Range From Steps",
    summary: "Create a numeric sequence starting from a base value with fixed steps.",
  },
  "construct-vector": {
    category: "spec",
    slug: "00000000c5ea463a858d80bb00893bae",
    title: "Vector",
    summary: "Three-dimensional direction and magnitude vector primitive.",
  },
  "base-profile": {
    category: "spec",
    slug: "0000000074c14d72a0b15676775ba6b4",
    title: "Rectangle",
    summary: "Planar closed curve boundary driving parametric footprint generation.",
  },
  "tower-gen": {
    category: "topic",
    slug: "metadata",
    title: "Meta Data",
    summary: "Synthesizes Pear<Brep> pavilion slabs and louvers with built-in Word.Casing metadata.",
  },
  "louver-mesh": {
    category: "spec",
    slug: "0000000004ad4cdbad3c3f8963964fa0",
    title: "Mesh",
    summary: "Discrete polygonal facade mesh element and louver array driver.",
  },
  "rotate-twist": {
    category: "spec",
    slug: "0000000013ff4ddbbe4184d081ca953e",
    title: "Rotate About Axis",
    summary: "Rotate geometry and auto-transform #-suffixed metadata vectors around an axis.",
  },
  "scale-taper": {
    category: "spec",
    slug: "000000001dc4420e97e992781ac1e277",
    title: "Scale 3D",
    summary: "Scale geometry uniformly and transform #-suffixed metadata vectors.",
  },
  "assign-meta": {
    category: "spec",
    slug: "00000000fc4b4837a2d32ce76be2d19c",
    title: "Assign Meta Data",
    summary: "Attach Word.Casing and #-transformable metadata directly onto every Pear.",
  },
  "extract-meta": {
    category: "spec",
    slug: "00000000ee5a41c59b73cd05fc86f7be",
    title: "Extract Meta Data",
    summary: "Promote Pear metadata values into primary data streams for downstream math.",
  },
  "dispatch-meta": {
    category: "spec",
    slug: "00000000409b4b90a4c5f6392416e4bb",
    title: "Dispatch Meta Data",
    summary: "Filter geometry streams directly by attached Pear metadata without parallel list drift.",
  },
  "display-rule": {
    category: "topic",
    slug: "displayrulesyntax",
    title: "Display Rule Syntax",
    summary: "Ordered line-by-line Hide / Show / Tint / Stroke rules evaluated against Pear metadata.",
  },
  "dot-from-meta": {
    category: "spec",
    slug: "0000000048904be798c9f16375dc41be",
    title: "Dot From Meta",
    summary: "Render live 3D Rhino annotation dots pulled directly off each Pear's metadata.",
  },
  shout: {
    category: "spec",
    slug: "000000000f714e419379bbc5c94e3bfb",
    title: "Shout",
    summary: "Broadcast Pears wirelessly by channel name to matching Listen receivers.",
  },
  listen: {
    category: "spec",
    slug: "00000000040048a695da69f309009e06",
    title: "Listen",
    summary: "Collect data emitted wirelessly by a matching Shout broadcaster.",
  },
  "looping-cluster": {
    category: "topic",
    slug: "looprepeatpin",
    title: "Loop Repeat Pin",
    summary: "Native feedback iteration inside clusters using Loop Repeats and Loop Break.",
  },
};

const VALID_TABS = new Set<string>(GH2_RIBBON_TAB_LIST);

function normalizeTab(rawTab: string | undefined): GH2RibbonTab {
  if (rawTab && VALID_TABS.has(rawTab)) {
    return rawTab as GH2RibbonTab;
  }
  return "Params";
}

function inferTypeFromDescription(code: string, desc: string): PinDataType {
  const hay = `${code} ${desc}`.toLowerCase();
  if (/\b(curve|crv|arc|line|circle|rectangle|polyline)\b/.test(hay)) return "curve";
  if (/\b(mesh|ms|facet)\b/.test(hay)) return "mesh";
  if (/\b(vector|vc|normal|axis)\b/.test(hay)) return "vector";
  if (/\b(number|integer|radius|angle|length|count|tolerance|factor|step)\b/.test(hay)) {
    return "any";
  }
  return "any";
}

function buildPinsFromPairs(
  pairs: [string, string][] | undefined,
  dir: "in" | "out",
  fallbackCode: string,
  fallbackDesc: string
): GH2PinDef[] {
  if (!pairs || pairs.length === 0) {
    return [
      {
        id: `${dir}-${fallbackCode.toLowerCase()}`,
        label: fallbackCode,
        type: "any",
        dir,
        description: fallbackDesc,
      },
    ];
  }

  const usedIds = new Set<string>();
  return pairs.map(([code, desc], idx) => {
    let baseId = `${dir}-${code.replace(/[^a-zA-Z0-9_-]/g, "").toLowerCase() || idx}`;
    if (usedIds.has(baseId)) {
      baseId = `${baseId}-${idx}`;
    }
    usedIds.add(baseId);
    return {
      id: baseId,
      label: code,
      type: inferTypeFromDescription(code, desc),
      dir,
      description: desc,
    };
  });
}

function cleanSpecSummary(raw: string): string {
  return raw
    .replace(/⚠️\s*This content is auto-generated\.\s*/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

function toOfficialSpecItem(doc: SearchDocItem): OfficialGH2SpecItem {
  const tab = normalizeTab(doc.tab);
  const sub = doc.sub || "General";
  const summary = cleanSpecSummary(doc.summary || doc.snippet || doc.title);
  const hasAnyParsed =
    (doc.ins && doc.ins.length > 0) || (doc.outs && doc.outs.length > 0);

  const inputs: GH2PinDef[] = hasAnyParsed
    ? doc.ins && doc.ins.length > 0
      ? buildPinsFromPairs(doc.ins, "in", "In", "Input data")
      : []
    : [{ id: "in-in", label: "In", type: "any", dir: "in", description: "Generic pass-through input" }];

  const outputs: GH2PinDef[] = hasAnyParsed
    ? doc.outs && doc.outs.length > 0
      ? buildPinsFromPairs(doc.outs, "out", "Out", "Output data")
      : [{ id: "out-out", label: "Out", type: "any", dir: "out", description: "Pass-through output" }]
    : [{ id: "out-out", label: "Out", type: "any", dir: "out", description: "Generic pass-through output" }];

  const inSig = inputs.map((p) => p.label).join(", ");
  const outSig = outputs.map((p) => p.label).join(", ");
  const pinSignature = `${inSig || "—"} → ${outSig || "—"}`;

  const words = doc.title.split(/[^a-zA-Z0-9]+/).filter(Boolean);
  const acronym = words.map((w) => w[0]?.toLowerCase() ?? "").join("");

  return {
    docId: doc.id,
    slug: doc.slug,
    title: doc.title,
    tab,
    sub,
    summary,
    url: doc.url,
    inputs,
    outputs,
    acronym,
    pinSignature,
    searchHaystack: `${doc.title} ${tab} ${sub} ${summary}`.toLowerCase(),
  };
}

let catalogPromise: Promise<OfficialGH2SpecItem[]> | null = null;

export async function loadOfficialSpecCatalog(): Promise<OfficialGH2SpecItem[]> {
  if (!catalogPromise) {
    catalogPromise = loadSearchBundle().then((bundle) =>
      bundle.items
        .filter((it) => it.category === "spec")
        .map(toOfficialSpecItem)
    );
  }
  return catalogPromise;
}

const LIVE_KEYWORDS: Record<LiveGH2NodeKind, string> = {
  "number-slider": "range scalar param float int floors twist taper louvers slider",
  value: "literal text constant string number input value",
  "text-input": "text string label prompt input // panel",
  panel: "inspector read list stream log output panel",
  "math-expression": "evaluate formula math equation expression x y sin cos",
  "construct-series": "series range sequence step start count list twig",
  "construct-vector": "vector xyz normal axis direction unitise #",
  "base-profile": "curve rectangle profile footprint width depth aspect",
  "tower-gen": "pavilion geometry brep facade slabs louvers tower surface",
  "louver-mesh": "mesh louver facade density blade scale",
  "rotate-twist": "rotate twist transform angle # metadata",
  "scale-taper": "scale taper resize transform factor # metadata",
  "assign-meta": "tag metadata strong weak override key value # assign",
  "extract-meta": "harvest extract read metadata key",
  "dispatch-meta": "filter split branch route solar floor dispatch cull",
  "display-rule": "tint hide show stroke wipe shader gradient color display rule",
  "dot-from-meta": "label annotation tag 3d rhino dot text meta",
  shout: "wireless broadcast emit signal channel global shout",
  listen: "wireless subscribe receive signal channel global listen",
  "looping-cluster": "loop cluster repeat iterate anemone recursion feedback",
};

function subsequenceBonus(query: string, target: string): number {
  let qi = 0;
  for (let ti = 0; ti < target.length && qi < query.length; ti++) {
    if (target[ti] === query[qi]) qi += 1;
  }
  return qi === query.length ? 22 : 0;
}

function scoreTitleMatch(
  q: string,
  tokens: string[],
  titleLower: string,
  acronym: string,
  haystack: string
): number {
  if (titleLower === q) return 260;
  if (titleLower.startsWith(q)) return 200;
  if (acronym === q) return 185;
  if (acronym.startsWith(q) && q.length >= 2) return 155;

  const idx = titleLower.indexOf(q);
  if (idx >= 0) {
    const atWordBoundary = idx === 0 || /[\s·.-]/.test(titleLower[idx - 1]);
    return atWordBoundary ? 165 : 120;
  }

  let tokenScore = 0;
  let allTokensInTitle = true;
  let allTokensInHay = true;

  for (const tok of tokens) {
    if (titleLower.includes(tok)) {
      tokenScore += titleLower.startsWith(tok) ? 45 : 32;
    } else {
      allTokensInTitle = false;
      if (haystack.includes(tok)) {
        tokenScore += 14;
      } else {
        allTokensInHay = false;
      }
    }
  }

  if (allTokensInTitle && tokens.length > 0) return 130 + tokenScore;
  if (allTokensInHay && tokens.length > 0) return 60 + tokenScore;

  if (q.length >= 3) {
    const subScore = subsequenceBonus(q, titleLower);
    if (subScore > 0) return subScore;
  }

  return 0;
}

export function fuzzySearchAllComponents(
  rawQuery: string,
  officialSpecs: OfficialGH2SpecItem[],
  options?: {
    limit?: number;
    tierFilter?: "all" | "live" | "official-spec";
  }
): {
  results: FuzzyComponentMatch[];
  elapsedMs: number;
  liveCount: number;
  officialCount: number;
} {
  const t0 = typeof performance !== "undefined" ? performance.now() : 0;
  const limit = options?.limit ?? 64;
  const tierFilter = options?.tierFilter ?? "all";
  const q = rawQuery.trim().toLowerCase();
  const tokens = q.split(/\s+/).filter(Boolean);

  const liveSpecs = Object.values(GH2_COMPONENT_SPECS);
  const matches: FuzzyComponentMatch[] = [];

  if (tierFilter !== "official-spec") {
    for (const spec of liveSpecs) {
      const liveKind = spec.kind as LiveGH2NodeKind;
      const titleLower = spec.name.toLowerCase();
      const acronym = spec.name
        .split(/[^a-zA-Z0-9]+/)
        .filter(Boolean)
        .map((w) => w[0]?.toLowerCase() ?? "")
        .join("");
      const haystack = `${titleLower} ${spec.category.toLowerCase()} ${spec.description.toLowerCase()} ${LIVE_KEYWORDS[liveKind]}`;

      const rawScore = !q
        ? 1000
        : scoreTitleMatch(q, tokens, titleLower, acronym, haystack);
      if (rawScore <= 0) continue;

      const inSig = spec.inputs.map((p) => p.label).join(", ");
      const outSig = spec.outputs.map((p) => p.label).join(", ");

      matches.push({
        key: `live:${liveKind}`,
        tier: "live",
        liveKind,
        title: spec.name,
        tab: spec.category,
        sub: "Live 3D Engine",
        description: spec.description,
        pinSignature: `${inSig || "—"} → ${outSig || "—"}`,
        score: rawScore + 35,
      });
    }
  }

  if (tierFilter !== "live") {
    for (const spec of officialSpecs) {
      const titleLower = spec.title.toLowerCase();
      const rawScore = !q
        ? 100
        : scoreTitleMatch(q, tokens, titleLower, spec.acronym, spec.searchHaystack);
      if (rawScore <= 0) continue;

      matches.push({
        key: `spec:${spec.docId}`,
        tier: "official-spec",
        officialSpec: spec,
        title: spec.title,
        tab: spec.tab,
        sub: spec.sub,
        description: spec.summary,
        pinSignature: spec.pinSignature,
        score: rawScore,
      });
    }
  }

  matches.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));

  const t1 = typeof performance !== "undefined" ? performance.now() : 0;
  return {
    results: matches.slice(0, limit),
    elapsedMs: Number(Math.max(0.1, t1 - t0).toFixed(2)),
    liveCount: liveSpecs.length,
    officialCount: officialSpecs.length,
  };
}
