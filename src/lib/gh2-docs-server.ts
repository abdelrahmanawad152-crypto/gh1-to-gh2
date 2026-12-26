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
  docCategory?: DocCategory;
  docQuery?: string;
}

export interface EnrichedRosettaRecord extends RosettaSeedRecord {
  docHref: string | null;
  docTitle: string | null;
  officialUrl: string | null;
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

export function getRosettaWithDocLinks(): EnrichedRosettaRecord[] {
  ensureLoaded();
  if (cachedRosetta) return cachedRosetta;

  const seedPath = path.join(process.cwd(), "data", "rosetta-stone-seed.json");
  if (!fs.existsSync(seedPath)) {
    cachedRosetta = [];
    return cachedRosetta;
  }

  const raw = JSON.parse(fs.readFileSync(seedPath, "utf8")) as RosettaSeedRecord[];
  const docs = cachedDataset!.docs;

  cachedRosetta = raw.map((entry) => {
    const q = (entry.docQuery ?? entry.gh2).toLowerCase();
    const preferredCat = entry.docCategory;

    const scored = docs
      .map((d) => {
        const title = d.title.toLowerCase();
        let score = 0;
        if (preferredCat && d.category === preferredCat) score += 4;
        if (title === q) score += 20;
        else if (title.includes(q)) score += 10;
        else if (d.summary.toLowerCase().includes(q)) score += 3;
        return { doc: d, score };
      })
      .filter((x) => x.score > 4)
      .sort((a, b) => b.score - a.score);

    const best = scored[0]?.doc ?? null;
    return {
      ...entry,
      docHref: best ? `/docs/${best.category}/${best.slug}` : null,
      docTitle: best ? best.title : null,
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
