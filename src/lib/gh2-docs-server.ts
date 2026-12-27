import fs from "node:fs";
import path from "node:path";
import { enrichTopicRecord, type TopicAtlasItem } from "./gh2-topic-atlas";

export type DocCategory = "topic" | "spec" | "term";

export interface FullDocRecord {
  id: string;
  category: DocCategory;
  slug: string;
  title: string;
  url: string;
  summary: string;
  headings: string[];
  codeBlocks: string[];
  body: string;
}

export interface DocsDataset {
  generatedAt: string;
  sourceBase: string;
  counts: {
    topic: number;
    spec: number;
    term: number;
  };
  total: number;
  docs: FullDocRecord[];
}

export interface RosettaSeedRecord {
  id: string;
  category: string;
  gh1: string;
  gh2: string;
  equation: string;
  why: string;
  docId?: string;
  docCategory?: DocCategory;
  docQuery?: string;
  keywords?: string;
}

export interface EnrichedRosettaRecord extends RosettaSeedRecord {
  docHref: string;
  docTitle: string;
  officialUrl: string | null;
}

interface SearchIndexEntry {
  id: string;
  category: DocCategory;
  slug: string;
  title: string;
  url: string;
  summary: string;
  headings?: string;
  snippet?: string;
}

let cachedDataset: DocsDataset | null = null;
let cachedDocsByKey: Map<string, FullDocRecord> | null = null;
let cachedRosetta: EnrichedRosettaRecord[] | null = null;

function ensureLoaded() {
  if (cachedDataset && cachedDocsByKey) return;

  const docsPath = path.join(process.cwd(), "data", "gh2-docs.json");
  if (!fs.existsSync(docsPath)) {
    cachedDataset = {
      generatedAt: "",
      sourceBase: "https://www.rhino3d.com/docs/grasshopper2/",
      counts: { topic: 0, spec: 0, term: 0 },
      total: 0,
      docs: [],
    };
    cachedDocsByKey = new Map();
    return;
  }

  const parsed = JSON.parse(fs.readFileSync(docsPath, "utf8")) as DocsDataset;
  cachedDataset = parsed;
  cachedDocsByKey = new Map();
  for (const doc of parsed.docs) {
    cachedDocsByKey.set(`${doc.category}:${doc.slug}`, doc);
  }
}

export function normalizeCategory(raw: string): DocCategory | null {
  const lower = raw.trim().toLowerCase();
  if (lower === "topic" || lower === "topics") return "topic";
  if (lower === "spec" || lower === "specs") return "spec";
  if (lower === "term" || lower === "terms") return "term";
  return null;
}

export function getDocsSummary() {
  ensureLoaded();
  const ds = cachedDataset!;
  return {
    generatedAt: ds.generatedAt,
    sourceBase: ds.sourceBase,
    counts: ds.counts,
    total: ds.total,
    initialItems: ds.docs.slice(0, 48).map((d) => ({
      id: d.id,
      category: d.category,
      slug: d.slug,
      title: d.title,
      url: d.url,
      summary: d.summary,
      headings: d.headings.join(" "),
      snippet: d.body.slice(0, 420),
    })),
  };
}

export function getDocByCategoryAndSlug(rawCategory: string, rawSlug: string) {
  ensureLoaded();
  const category = normalizeCategory(rawCategory);
  if (!category) return null;

  const slug = rawSlug.toLowerCase();
  const doc = cachedDocsByKey!.get(`${category}:${slug}`);
  if (!doc) return null;

  const sameCategory = cachedDataset!.docs.filter((d) => d.category === category);
  const idx = sameCategory.findIndex((d) => d.slug === slug);
  const prevDoc = idx > 0 ? sameCategory[idx - 1] : null;
  const nextDoc = idx >= 0 && idx < sameCategory.length - 1 ? sameCategory[idx + 1] : null;

  const words = doc.title
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4);

  const relatedDocs = cachedDataset!.docs
    .filter((d) => d.id !== doc.id)
    .map((d) => {
      const titleLower = d.title.toLowerCase();
      let score = d.category === doc.category ? 1 : 0;
      for (const w of words) {
        if (titleLower.includes(w)) score += 3;
      }
      return { doc: d, score };
    })
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((x) => ({
      id: x.doc.id,
      category: x.doc.category,
      slug: x.doc.slug,
      title: x.doc.title,
    }));

  return {
    doc,
    prevDoc: prevDoc
      ? { category: prevDoc.category, slug: prevDoc.slug, title: prevDoc.title }
      : null,
    nextDoc: nextDoc
      ? { category: nextDoc.category, slug: nextDoc.slug, title: nextDoc.title }
      : null,
    relatedDocs,
  };
}

function cleanDocTitle(raw: string): string {
  return raw.replace(/([a-z])(n\.|v\.|adj\.|adv\.)$/, "$1").trim();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function loadSearchIndexItems(): SearchIndexEntry[] {
  const indexPath = path.join(process.cwd(), "public", "data", "gh2-search-index.json");
  if (!fs.existsSync(indexPath)) return [];
  const parsed = JSON.parse(fs.readFileSync(indexPath, "utf8")) as {
    items?: SearchIndexEntry[];
  };
  return Array.isArray(parsed.items) ? parsed.items : [];
}

export function getRosettaWithDocLinks(): EnrichedRosettaRecord[] {
  ensureLoaded();
  if (cachedRosetta) return cachedRosetta;

  const publicRosettaPath = path.join(
    process.cwd(),
    "public",
    "data",
    "rosetta-stone.json"
  );
  const seedPath = path.join(process.cwd(), "data", "rosetta-stone-seed.json");
  const sourcePath = fs.existsSync(publicRosettaPath) ? publicRosettaPath : seedPath;

  if (!fs.existsSync(sourcePath)) {
    cachedRosetta = [];
    return cachedRosetta;
  }

  const raw = JSON.parse(fs.readFileSync(sourcePath, "utf8")) as RosettaSeedRecord[];
  const searchItems = loadSearchIndexItems();
  const docs = cachedDataset!.docs;

  const pool: SearchIndexEntry[] =
    searchItems.length > 0
      ? searchItems
      : docs.map((d) => ({
          id: d.id,
          category: d.category,
          slug: d.slug,
          title: d.title,
          url: d.url,
          summary: d.summary,
          headings: d.headings.join(" "),
          snippet: d.body.slice(0, 420),
        }));

  const poolById = new Map<string, SearchIndexEntry>();
  for (const item of pool) {
    poolById.set(item.id, item);
  }

  const hasLiveDoc = (item: SearchIndexEntry | undefined): item is SearchIndexEntry => {
    if (!item) return false;
    if (cachedDocsByKey!.size === 0) return true;
    return cachedDocsByKey!.has(`${item.category}:${item.slug.toLowerCase()}`);
  };

  const defaultFallback =
    (hasLiveDoc(poolById.get("topic:metadata")) ? poolById.get("topic:metadata") : undefined) ??
    pool.find((item) => hasLiveDoc(item)) ??
    null;

  cachedRosetta = raw.map((entry) => {
    let best: SearchIndexEntry | null = null;

    if (entry.docId) {
      const pinned = poolById.get(entry.docId);
      if (hasLiveDoc(pinned)) {
        best = pinned;
      }
    }

    if (!best) {
      const q = (entry.docQuery ?? entry.gh2).trim().toLowerCase();
      const preferredCat = entry.docCategory;
      const wordRe = q ? new RegExp(`\\b${escapeRegExp(q)}\\b`, "i") : null;

      const scored = pool
        .filter((item) => hasLiveDoc(item))
        .map((item) => {
          const cleanTitle = cleanDocTitle(item.title).toLowerCase();
          let score = 0;
          if (preferredCat && item.category === preferredCat) score += 5;
          if (cleanTitle === q || item.title.toLowerCase() === q) score += 30;
          else if (wordRe && wordRe.test(cleanTitle)) score += 16;
          else if (item.headings && wordRe && wordRe.test(item.headings)) score += 8;
          else if (
            (item.summary && item.summary.toLowerCase().includes(q)) ||
            (item.snippet && item.snippet.toLowerCase().includes(q))
          ) {
            score += 4;
          }
          return { item, score };
        })
        .filter((x) => x.score > 5)
        .sort((a, b) => b.score - a.score);

      best = scored[0]?.item ?? defaultFallback;
    }

    return {
      ...entry,
      docHref: best ? `/docs/${best.category}/${best.slug}` : "/docs",
      docTitle: best ? cleanDocTitle(best.title) : "GH2 Documentation",
      officialUrl: best ? best.url : null,
    };
  });

  return cachedRosetta;
}

export function getAllTopicAtlasItems(): TopicAtlasItem[] {
  ensureLoaded();
  return cachedDataset!.docs
    .filter((d) => d.category === "topic")
    .map((d) =>
      enrichTopicRecord({
        slug: d.slug,
        title: d.title,
        summary: d.summary,
        url: d.url,
      })
    );
}
