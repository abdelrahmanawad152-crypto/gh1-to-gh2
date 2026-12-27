"use client";

import type React from "react";
import MiniSearch from "minisearch";

export interface RosettaEntry {
  id: string;
  category: string;
  gh1: string;
  gh2: string;
  equation: string;
  why: string;
  docId?: string;
  docCategory?: string;
  docQuery?: string;
  keywords?: string;
}

export interface SearchDocItem {
  id: string;
  category: "topic" | "spec" | "term";
  slug: string;
  title: string;
  url: string;
  summary: string;
  headings: string;
  snippet: string;
  tab?: string;
  sub?: string;
  ins?: [string, string][];
  outs?: [string, string][];
}

interface SearchBundle {
  rosetta: RosettaEntry[];
  items: SearchDocItem[];
  docsById: Map<string, SearchDocItem>;
  miniSearch: MiniSearch<SearchDocItem>;
  totalDocs: number;
}

let bundlePromise: Promise<SearchBundle> | null = null;

export async function loadSearchBundle(): Promise<SearchBundle> {
  if (!bundlePromise) {
    bundlePromise = (async () => {
      const [rosettaRes, indexRes] = await Promise.all([
        fetch("/data/rosetta-stone.json"),
        fetch("/data/gh2-search-index.json"),
      ]);

      const rosetta: RosettaEntry[] = rosettaRes.ok ? await rosettaRes.json() : [];
      const indexPayload: { total?: number; items?: SearchDocItem[] } = indexRes.ok
        ? await indexRes.json()
        : { total: 0, items: [] };

      const items = indexPayload.items ?? [];
      const docsById = new Map<string, SearchDocItem>();

      const miniSearch = new MiniSearch<SearchDocItem>({
        fields: ["title", "headings", "summary", "snippet", "category"],
        storeFields: ["id", "category", "slug", "title", "url", "summary"],
        searchOptions: {
          boost: { title: 4, headings: 2.5, summary: 1.8, snippet: 1 },
          fuzzy: 0.2,
          prefix: true,
        },
      });

      for (const item of items) {
        docsById.set(item.id, item);
      }
      miniSearch.addAll(items);

      return {
        rosetta,
        items,
        docsById,
        miniSearch,
        totalDocs: indexPayload.total ?? items.length,
      };
    })();
  }
  return bundlePromise;
}

export async function searchGh2Client(
  rawQuery: string,
  docLimit = 8,
  rosettaLimit = 5
): Promise<{
  rosettaHits: RosettaEntry[];
  docHits: SearchDocItem[];
  totalDocs: number;
}> {
  const bundle = await loadSearchBundle();
  const q = rawQuery.trim().toLowerCase();

  if (!q) {
    return {
      rosettaHits: bundle.rosetta.slice(0, rosettaLimit),
      docHits: [],
      totalDocs: bundle.totalDocs,
    };
  }

  const stopWords = new Set([
    "what",
    "why",
    "how",
    "does",
    "do",
    "is",
    "are",
    "the",
    "and",
    "for",
    "in",
    "to",
    "of",
    "on",
    "matter",
  ]);
  const tokens = q
    .replace(/[?!.,'"]/g, " ")
    .split(/\s+/)
    .filter((t) => (t.length >= 2 || t === "#") && !stopWords.has(t));
  const rosettaScored = bundle.rosetta
    .map((entry) => {
      const hay = `${entry.category} ${entry.gh1} ${entry.gh2} ${entry.equation} ${entry.why} ${entry.keywords ?? ""}`.toLowerCase();
      let score = 0;
      if (entry.gh1.toLowerCase().includes(q) || entry.gh2.toLowerCase().includes(q)) score += 6;
      if (hay.includes(q)) score += 3;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += tok === "#" ? 4 : 1;
      }
      return { entry, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, rosettaLimit)
    .map((x) => x.entry);

  const searchTerms = tokens.length > 0 ? tokens.join(" ") : rawQuery;
  let rawHits = bundle.miniSearch.search(searchTerms).slice(0, docLimit);
  if (rawHits.length === 0 && rosettaScored[0]?.docQuery) {
    rawHits = bundle.miniSearch.search(rosettaScored[0].docQuery).slice(0, docLimit);
  }
  const docHits = rawHits
    .map((h) => bundle.docsById.get(String(h.id)))
    .filter((d): d is SearchDocItem => Boolean(d));

  return {
    rosettaHits: rosettaScored,
    docHits,
    totalDocs: bundle.totalDocs,
  };
}

export function updatePointerSheen(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse") return;
  const rect = e.currentTarget.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
  const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
  e.currentTarget.style.setProperty("--sheen-x", `${x.toFixed(1)}%`);
  e.currentTarget.style.setProperty("--sheen-y", `${y.toFixed(1)}%`);
}
