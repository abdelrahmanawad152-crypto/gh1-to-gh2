import fs from "node:fs";
import path from "node:path";

export interface DocRecord {
  id: string;
  category: "topic" | "spec" | "term";
  slug: string;
  title: string;
  url: string;
  summary: string;
  headings: string[];
  codeBlocks?: string[];
  body: string;
}

export interface RosettaRecord {
  id: string;
  category: string;
  gh1: string;
  gh2: string;
  equation: string;
  why: string;
  docId?: string;
  docCategory?: "topic" | "spec" | "term";
  docQuery?: string;
}

export interface RetrievedDoc {
  doc: DocRecord;
  score: number;
  excerpt: string;
}

export interface HopperRetrievalResult {
  docs: RetrievedDoc[];
  rosetta: RosettaRecord[];
  detectedIdiom: string | null;
  normalizedQuery: string;
  totalDocs: number;
  totalRosetta: number;
}

const BM25_K1 = 1.5;
const BM25_B = 0.75;
const FIELD_WEIGHTS = {
  title: 5.0,
  slugHeadings: 3.0,
  summary: 2.0,
  body: 1.0,
} as const;
const MAX_INDEXED_BODY_CHARS = 9_000;
const EXCERPT_MAX_CHARS = 700;

const EXPLICIT_TYPO_MAP: Record<string, string> = {
  them: "then",
  extraxt: "extract",
  extact: "extract",
  smalest: "smallest",
  bigest: "biggest",
};

const DOMAIN_VOCABULARY: readonly string[] = [
  "extract",
  "sort",
  "reverse",
  "flatten",
  "graft",
  "simplify",
  "bounds",
  "extremes",
  "minimum",
  "maximum",
  "cull",
  "nulls",
  "empty",
  "anemone",
  "radians",
  "degrees",
  "preview",
  "display",
  "metadata",
  "pear",
  "twig",
  "site",
  "modifier",
  "shout",
  "listen",
  "constraint",
  "async",
  "bake",
  "remap",
  "domain",
  "largest",
  "smallest",
  "biggest",
  "lowest",
  "highest",
];

const DOMAIN_VOCAB_SET = new Set<string>(DOMAIN_VOCABULARY);

const PROTECTED_ENGLISH_WORDS = new Set<string>([
  "about",
  "start",
  "short",
  "round",
  "found",
  "count",
  "white",
  "write",
  "great",
  "sheet",
  "shift",
  "exact",
  "extra",
  "lower",
  "higher",
  "every",
  "third",
  "panel",
  "color",
  "colors",
  "breps",
  "curve",
  "curves",
  "point",
  "points",
  "faces",
  "layer",
  "layers",
  "attach",
  "attached",
  "values",
  "value",
  "length",
  "number",
  "numbers",
  "using",
  "their",
  "there",
  "where",
  "which",
  "these",
  "those",
  "would",
  "could",
  "should",
  "after",
  "before",
  "other",
  "items",
  "first",
  "order",
]);

const BODY_STOP_WORDS = new Set<string>([
  "i",
  "use",
  "then",
  "them",
  "again",
  "to",
  "the",
  "a",
  "an",
  "for",
  "of",
  "in",
  "on",
  "my",
  "or",
  "and",
  "with",
  "from",
  "get",
  "want",
  "need",
  "values",
  "value",
  "usually",
  "list",
  "item",
  "component",
  "node",
  "nodes",
  "how",
  "what",
  "why",
  "do",
  "does",
  "did",
  "is",
  "are",
  "was",
  "were",
  "can",
  "when",
  "if",
  "not",
  "just",
  "me",
  "you",
  "that",
  "this",
  "it",
  "they",
  "by",
  "as",
  "at",
  "be",
  "have",
  "has",
  "so",
  "up",
  "out",
  "into",
  "about",
  "all",
  "every",
  "any",
  "some",
  "there",
  "here",
  "which",
  "who",
  "will",
  "would",
  "could",
  "should",
]);

interface IdiomRule {
  test: (normalizedQuery: string) => boolean;
  expansion: string;
  hint: string;
}

const GH1_IDIOM_RULES: readonly IdiomRule[] = [
  {
    test: (q) =>
      /\b(sort|order)\b/.test(q) &&
      (/\b(list item|first|last|biggest|largest|lowest|smallest|highest|min|max|extract)\b/.test(
        q
      ) ||
        /(?:^|[\s(])(?:-?1|0)(?=$|[\s),.;])/.test(q)),
    expansion:
      "Bounds Extremes Minimum Maximum Sort List Reverse Pin Modifiers Pears",
    hint: "GH1 Sort + List Item (0/-1) min/max workflow — distinguish raw number extremes vs keeping geometry paired via Sort keys or Pears",
  },
  {
    test: (q) =>
      /\b(clean tree|cull nulls|remove nulls|empty branch|empty branches)\b/.test(
        q
      ) ||
      (/\bcull\b/.test(q) && /\b(null|nulls|empty)\b/.test(q)),
    expansion: "Pin Modifiers Remove Nulls Remove Empty Data Modifiers",
    hint: "GH1 Clean Tree / Cull Nulls workflow — use GH2 Pin Modifiers (Remove Nulls, Remove Empty) on input pins",
  },
  {
    test: (q) =>
      /\b(parallel tree|parallel trees|userdictionary|user dictionary|bake layer|bake layers|attributes|panel colors?|attached to breps?|keep colors?)\b/.test(
        q
      ) ||
      (/\b(colou?r|colou?rs)\b/.test(q) &&
        /\b(attach|attached|keep|cull|brep|breps|face|faces|bake)\b/.test(q)),
    expansion: "Pear Twig Site Meta Data Display.Colour Bake",
    hint: "GH1 Parallel Trees / Attributes workflow — attach metadata directly to each Pear with Assign Meta Data so attributes survive culling and sorting",
  },
  {
    test: (q) =>
      /\b(custom preview|colou?r swatch|elefront|human|display rules?)\b/.test(
        q
      ),
    expansion: "Viewport Display Display Rules Meta Data",
    hint: "GH1 Custom Preview / EleFront / Human display workflow — use GH2 Viewport Display and Display Rules driven by Meta Data",
  },
  {
    test: (q) => /\b(anemone|hoopsnake|recursion|loop|loops|looping)\b/.test(q),
    expansion: "Loop Cluster Loop Repeats",
    hint: "GH1 Anemone / HoopSnake loop workflow — use GH2 native Loop Cluster, Loop Repeats, and Loop Break",
  },
  {
    test: (q) => /\b(hidden wire|hidden wires|relay|relays|telepathy)\b/.test(q),
    expansion: "Shout Listen Split Wire",
    hint: "GH1 Hidden Wire / Relay / Telepathy workflow — use GH2 Shout and Listen or Split Wire",
  },
  {
    test: (q) => /\b(reparameterize|reparameterise)\b/.test(q),
    expansion: "Curve Normalise Length Data Modifiers",
    hint: "GH1 Reparameterize workflow — use GH2 Curve Normalise Length or Pin Modifiers",
  },
  {
    test: (q) => /\b(unit vector|unitize|unitise)\b/.test(q),
    expansion: "Unitise Vector Data Modifiers",
    hint: "GH1 Unit Vector workflow — use GH2 Unitise Vector",
  },
  {
    test: (q) => /\b(radians|degrees)\b/.test(q),
    expansion: "Angle Native Units",
    hint: "GH1 Radians / Degrees angle conversion — GH2 supports native Angle units",
  },
  {
    test: (q) => /\b(kangaroo|sketch|slider limits?)\b/.test(q),
    expansion: "Constraint Systems",
    hint: "GH1 Kangaroo 2D / Sketch workflow — use GH2 native Constraint Systems",
  },
  {
    test: (q) => /\bgh1\b|\b\.?ghdata\b|\binterop\b/.test(q),
    expansion: "GH1 Interop ghdata",
    hint: "GH1 Legacy Interop workflow — bridge data via .ghdata and GH1 Interop components",
  },
];

interface FieldPostingStats {
  tf: Map<string, number>;
  length: number;
}

interface IndexedDoc {
  doc: DocRecord;
  titleLower: string;
  titleHasSignalToken: boolean;
  fields: {
    title: FieldPostingStats;
    slugHeadings: FieldPostingStats;
    summary: FieldPostingStats;
    body: FieldPostingStats;
  };
}

interface CorpusIndex {
  docs: IndexedDoc[];
  docsMap: Map<string, DocRecord>;
  rosetta: RosettaRecord[];
  df: {
    title: Map<string, number>;
    slugHeadings: Map<string, number>;
    summary: Map<string, number>;
    body: Map<string, number>;
  };
  avgLen: {
    title: number;
    slugHeadings: number;
    summary: number;
    body: number;
  };
}

let cachedIndex: CorpusIndex | null = null;

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j += 1) {
    prev[j] = j;
  }

  for (let i = 1; i <= m; i += 1) {
    curr[0] = i;
    const chA = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j += 1) {
      const cost = chA === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }

  return prev[n];
}

function normalizeToken(token: string): string {
  const lower = token.toLowerCase();
  const explicit = EXPLICIT_TYPO_MAP[lower];
  if (explicit) return explicit;

  if (
    lower.length < 5 ||
    DOMAIN_VOCAB_SET.has(lower) ||
    PROTECTED_ENGLISH_WORDS.has(lower)
  ) {
    return lower;
  }

  const maxDist = lower.length >= 6 ? 2 : 1;
  let bestWord: string | null = null;
  let bestDist = Number.POSITIVE_INFINITY;
  let bestLenDelta = Number.POSITIVE_INFINITY;

  for (const candidate of DOMAIN_VOCABULARY) {
    const lenDelta = Math.abs(lower.length - candidate.length);
    const allowedDist =
      lower.length === 5 && lower[0] === candidate[0] ? 2 : maxDist;
    if (lenDelta > allowedDist) continue;

    const dist = levenshtein(lower, candidate);
    if (dist > allowedDist) continue;

    if (
      dist < bestDist ||
      (dist === bestDist && lenDelta < bestLenDelta)
    ) {
      bestWord = candidate;
      bestDist = dist;
      bestLenDelta = lenDelta;
    }
  }

  return bestWord ?? lower;
}

export function normalizeHopperQuery(rawQuery: string): string {
  return rawQuery
    .trim()
    .toLowerCase()
    .replace(/[a-z]+/g, (word) => normalizeToken(word))
    .replace(/\s+/g, " ");
}

function tokenizeText(text: string): string[] {
  const matches = text.toLowerCase().match(/[a-z0-9]+|#/g);
  return matches ?? [];
}

function buildFieldPosting(tokens: string[]): FieldPostingStats {
  const tf = new Map<string, number>();
  for (const token of tokens) {
    tf.set(token, (tf.get(token) ?? 0) + 1);
  }
  return { tf, length: tokens.length };
}

function ensureCorpusLoaded(): CorpusIndex {
  if (cachedIndex) return cachedIndex;

  const docsPath = path.join(process.cwd(), "data", "gh2-docs.json");
  const rosettaPath = path.join(process.cwd(), "data", "rosetta-stone-seed.json");

  const docsRaw = fs.existsSync(docsPath)
    ? (JSON.parse(fs.readFileSync(docsPath, "utf8")) as { docs?: DocRecord[] })
    : { docs: [] };

  const rosetta = fs.existsSync(rosettaPath)
    ? (JSON.parse(fs.readFileSync(rosettaPath, "utf8")) as RosettaRecord[])
    : [];

  const docsMap = new Map<string, DocRecord>();
  const indexedDocs: IndexedDoc[] = [];

  const df = {
    title: new Map<string, number>(),
    slugHeadings: new Map<string, number>(),
    summary: new Map<string, number>(),
    body: new Map<string, number>(),
  };

  let totalTitleLen = 0;
  let totalSlugHeadingsLen = 0;
  let totalSummaryLen = 0;
  let totalBodyLen = 0;

  for (const doc of docsRaw.docs ?? []) {
    docsMap.set(doc.id, doc);

    const titleTokens = tokenizeText(doc.title ?? "");
    const slugHeadingsTokens = tokenizeText(
      `${doc.slug ?? ""} ${(doc.headings ?? []).join(" ")}`
    );
    const summaryTokens = tokenizeText(doc.summary ?? "");
    const bodyTokens = tokenizeText((doc.body ?? "").slice(0, MAX_INDEXED_BODY_CHARS));

    const titleStats = buildFieldPosting(titleTokens);
    const slugHeadingsStats = buildFieldPosting(slugHeadingsTokens);
    const summaryStats = buildFieldPosting(summaryTokens);
    const bodyStats = buildFieldPosting(bodyTokens);

    totalTitleLen += titleStats.length;
    totalSlugHeadingsLen += slugHeadingsStats.length;
    totalSummaryLen += summaryStats.length;
    totalBodyLen += bodyStats.length;

    for (const term of titleStats.tf.keys()) {
      df.title.set(term, (df.title.get(term) ?? 0) + 1);
    }
    for (const term of slugHeadingsStats.tf.keys()) {
      df.slugHeadings.set(term, (df.slugHeadings.get(term) ?? 0) + 1);
    }
    for (const term of summaryStats.tf.keys()) {
      df.summary.set(term, (df.summary.get(term) ?? 0) + 1);
    }
    for (const term of bodyStats.tf.keys()) {
      df.body.set(term, (df.body.get(term) ?? 0) + 1);
    }

    const titleHasSignalToken = titleTokens.some(
      (t) => !BODY_STOP_WORDS.has(t) && (t.length >= 2 || t === "#")
    );

    indexedDocs.push({
      doc,
      titleLower: (doc.title ?? "").toLowerCase(),
      titleHasSignalToken,
      fields: {
        title: titleStats,
        slugHeadings: slugHeadingsStats,
        summary: summaryStats,
        body: bodyStats,
      },
    });
  }

  const count = Math.max(1, indexedDocs.length);
  cachedIndex = {
    docs: indexedDocs,
    docsMap,
    rosetta,
    df,
    avgLen: {
      title: Math.max(1, totalTitleLen / count),
      slugHeadings: Math.max(1, totalSlugHeadingsLen / count),
      summary: Math.max(1, totalSummaryLen / count),
      body: Math.max(1, totalBodyLen / count),
    },
  };

  return cachedIndex;
}

export function getRetrievalStats(): {
  docsIndexed: number;
  rosettaEntries: number;
} {
  const index = ensureCorpusLoaded();
  return {
    docsIndexed: index.docs.length,
    rosettaEntries: index.rosetta.length,
  };
}

function detectGh1Idioms(normalizedQuery: string): {
  expansions: string[];
  detectedIdiom: string | null;
} {
  const expansions: string[] = [];
  const hints: string[] = [];

  for (const rule of GH1_IDIOM_RULES) {
    if (rule.test(normalizedQuery)) {
      expansions.push(rule.expansion);
      hints.push(rule.hint);
    }
  }

  return {
    expansions,
    detectedIdiom: hints.length > 0 ? hints[0] : null,
  };
}

function filterSearchTokens(tokens: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const tok of tokens) {
    if ((tok.length >= 2 || tok === "#") && !BODY_STOP_WORDS.has(tok) && !seen.has(tok)) {
      seen.add(tok);
      result.push(tok);
    }
  }
  return result;
}

function scoreFieldBm25(
  term: string,
  fieldStats: FieldPostingStats,
  dfMap: Map<string, number>,
  avgLen: number,
  totalDocs: number
): number {
  const tf = fieldStats.tf.get(term);
  if (!tf) return 0;
  const df = dfMap.get(term) ?? 0;
  const idf = Math.log(1 + (totalDocs - df + 0.5) / (df + 0.5));
  const norm =
    (tf * (BM25_K1 + 1)) /
    (tf + BM25_K1 * (1 - BM25_B + BM25_B * (fieldStats.length / avgLen)));
  return idf * norm;
}

function scoreRosettaEntries(
  index: CorpusIndex,
  normalizedQuery: string,
  userTokens: string[],
  expansionTokens: string[],
  maxRosetta: number
): RosettaRecord[] {
  const expansionOnly = expansionTokens.filter((t) => !userTokens.includes(t));

  return index.rosetta
    .map((entry) => {
      const hay = `${entry.category} ${entry.gh1} ${entry.gh2} ${entry.equation} ${entry.why} ${
        entry.docQuery ?? ""
      }`.toLowerCase();
      let score = 0;

      if (
        normalizedQuery.length >= 4 &&
        (entry.gh1.toLowerCase().includes(normalizedQuery) ||
          entry.gh2.toLowerCase().includes(normalizedQuery))
      ) {
        score += 8;
      }

      for (const tok of userTokens) {
        if (hay.includes(tok)) {
          score += tok === "#" ? 6 : 2.5;
        }
      }
      for (const tok of expansionOnly) {
        if (hay.includes(tok)) {
          score += 1.25;
        }
      }

      return { entry, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxRosetta)
    .map((item) => item.entry);
}

function buildTargetedExcerpt(
  doc: DocRecord,
  signalTokens: string[],
  maxChars: number
): string {
  const body = (doc.body ?? "").trim();
  if (!body) return doc.summary ?? "";
  if (body.length <= maxChars) return body;

  const lines = body
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length <= 1) {
    const lower = body.toLowerCase();
    let bestPos = 0;
    for (const tok of signalTokens) {
      const idx = lower.indexOf(tok);
      if (idx > 0) {
        bestPos = Math.max(0, idx - 120);
        break;
      }
    }
    const slice = body.slice(bestPos, bestPos + maxChars);
    return bestPos > 0 ? `...${slice}` : slice;
  }

  const scoredLines = lines.map((line, index) => {
    const lower = line.toLowerCase();
    let score = index === 0 ? 1.5 : 0;
    for (const tok of signalTokens) {
      if (lower.includes(tok)) score += 3;
    }
    if (/->|#|\|/.test(line)) score += 0.75;
    return { index, line, score };
  });

  const chosen = scoredLines
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, 6)
    .sort((a, b) => a.index - b.index);

  const parts: string[] = [];
  let len = 0;
  for (const item of chosen) {
    const nextLen = len + item.line.length + (parts.length > 0 ? 1 : 0);
    if (nextLen > maxChars) {
      if (parts.length === 0) {
        parts.push(item.line.slice(0, maxChars));
      }
      break;
    }
    parts.push(item.line);
    len = nextLen;
  }

  return parts.join("\n").slice(0, maxChars);
}

export function retrieveHopperContext(
  query: string,
  options?: {
    pinnedDocId?: string | null;
    maxDocs?: number;
    maxRosetta?: number;
  }
): HopperRetrievalResult {
  const index = ensureCorpusLoaded();
  const maxDocs = options?.maxDocs ?? 8;
  const maxRosetta = options?.maxRosetta ?? 4;
  const normalizedQuery = normalizeHopperQuery(query);

  const { expansions, detectedIdiom } = detectGh1Idioms(normalizedQuery);
  const userTokens = filterSearchTokens(tokenizeText(normalizedQuery));
  const expansionTokens = filterSearchTokens(tokenizeText(expansions.join(" ")));

  const queryWeights = new Map<string, number>();
  for (const tok of userTokens) {
    queryWeights.set(tok, 1.0);
  }
  for (const tok of expansionTokens) {
    if (!queryWeights.has(tok)) {
      queryWeights.set(tok, 0.65);
    }
  }

  const rosetta = scoreRosettaEntries(
    index,
    normalizedQuery,
    userTokens,
    expansionTokens,
    maxRosetta
  );

  const rosettaBoostDocIds = new Set<string>();
  for (const entry of rosetta) {
    if (entry.docId) {
      rosettaBoostDocIds.add(entry.docId);
    }
  }

  const totalDocs = index.docs.length;
  const scored: Array<{ doc: DocRecord; score: number }> = [];

  for (const item of index.docs) {
    let score = 0;

    for (const [term, qWeight] of queryWeights) {
      const titleScore = scoreFieldBm25(
        term,
        item.fields.title,
        index.df.title,
        index.avgLen.title,
        totalDocs
      );
      const slugHeadingsScore = scoreFieldBm25(
        term,
        item.fields.slugHeadings,
        index.df.slugHeadings,
        index.avgLen.slugHeadings,
        totalDocs
      );
      const summaryScore = scoreFieldBm25(
        term,
        item.fields.summary,
        index.df.summary,
        index.avgLen.summary,
        totalDocs
      );
      const bodyScore = scoreFieldBm25(
        term,
        item.fields.body,
        index.df.body,
        index.avgLen.body,
        totalDocs
      );

      score +=
        qWeight *
        (FIELD_WEIGHTS.title * titleScore +
          FIELD_WEIGHTS.slugHeadings * slugHeadingsScore +
          FIELD_WEIGHTS.summary * summaryScore +
          FIELD_WEIGHTS.body * bodyScore);
    }

    if (
      item.titleHasSignalToken &&
      item.titleLower.length >= 3 &&
      (normalizedQuery.includes(item.titleLower) ||
        expansions.some((exp) => exp.toLowerCase().includes(item.titleLower)))
    ) {
      score += 4.5;
    }

    if (rosettaBoostDocIds.has(item.doc.id) && score > 0) {
      score += 1.5;
    }

    if (options?.pinnedDocId && item.doc.id === options.pinnedDocId) {
      score += 100;
    }

    if (score > 0) {
      scored.push({ doc: item.doc, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  const signalTokens = Array.from(queryWeights.keys());
  const topDocs: RetrievedDoc[] = scored.slice(0, maxDocs).map((entry) => ({
    doc: entry.doc,
    score: Number(entry.score.toFixed(3)),
    excerpt: buildTargetedExcerpt(entry.doc, signalTokens, EXCERPT_MAX_CHARS),
  }));

  return {
    docs: topDocs,
    rosetta,
    detectedIdiom,
    normalizedQuery,
    totalDocs: index.docs.length,
    totalRosetta: index.rosetta.length,
  };
}
