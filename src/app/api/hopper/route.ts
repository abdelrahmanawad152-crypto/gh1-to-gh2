import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import MiniSearch from "minisearch";
import { GoogleGenAI } from "@google/genai";

interface DocRecord {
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

interface RosettaRecord {
  id: string;
  category: string;
  gh1: string;
  gh2: string;
  equation: string;
  why: string;
  docCategory?: "topic" | "spec" | "term";
  docQuery?: string;
}

interface HistoryMessage {
  role: "user" | "assistant";
  content: string;
}

interface SandboxNodeContext {
  id?: string;
  label?: string;
  kind?: string;
  detail?: string;
}

interface PinModifierContext {
  nodeLabel?: string;
  pin?: string;
  modifiers?: string[];
}

interface HopperWorkspaceContextPayload {
  currentPath?: string;
  currentChapter?: string;
  currentTopic?: string;
  activeBeat?: string | null;
  sandboxNodes?: SandboxNodeContext[];
  activePinModifiers?: PinModifierContext[];
  activeDisplayRule?: string | null;
  docCategory?: string | null;
  docSlug?: string | null;
}

const HELIUM_MODEL = "gemini-helium" as const;
const FLASH_LITE_MODEL = "gemini-3.5-flash-lite" as const;
type SupportedHopperModel = typeof HELIUM_MODEL | typeof FLASH_LITE_MODEL;

const PRIMARY_MODEL: SupportedHopperModel =
  process.env.GEMINI_MODEL?.trim() === FLASH_LITE_MODEL
    ? FLASH_LITE_MODEL
    : HELIUM_MODEL;
const FALLBACK_MODEL: SupportedHopperModel = FLASH_LITE_MODEL;

// ---------------------------------------------------------------------------
// Lightweight abuse safeguards (per serverless instance, in-memory only)
// ---------------------------------------------------------------------------
const MAX_QUESTION_CHARS = 1_200;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const RATE_LIMIT_MAX_TRACKED_IPS = 5_000;
const rateLimitBuckets = new Map<string, number[]>();

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

function pruneRateLimitBuckets(windowStart: number) {
  for (const [ip, stamps] of rateLimitBuckets) {
    if (stamps.length === 0 || stamps[stamps.length - 1] <= windowStart) {
      rateLimitBuckets.delete(ip);
    }
  }
  // Hard cap: evict oldest-inserted entries if still oversized.
  while (rateLimitBuckets.size > RATE_LIMIT_MAX_TRACKED_IPS) {
    const oldest = rateLimitBuckets.keys().next().value;
    if (oldest === undefined) break;
    rateLimitBuckets.delete(oldest);
  }
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const recent = (rateLimitBuckets.get(ip) ?? []).filter((t) => t > windowStart);

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitBuckets.set(ip, recent);
    const retryAfterSec = Math.max(
      1,
      Math.ceil((recent[0] + RATE_LIMIT_WINDOW_MS - now) / 1000)
    );
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  rateLimitBuckets.set(ip, recent);
  if (rateLimitBuckets.size > RATE_LIMIT_MAX_TRACKED_IPS) {
    pruneRateLimitBuckets(windowStart);
  }
  return { allowed: true, retryAfterSec: 0 };
}

const STOP_WORDS = new Set([
  "what",
  "why",
  "how",
  "does",
  "do",
  "did",
  "is",
  "are",
  "was",
  "were",
  "the",
  "and",
  "for",
  "in",
  "to",
  "of",
  "on",
  "with",
  "my",
  "me",
  "a",
  "an",
  "this",
  "that",
  "can",
  "you",
  "show",
  "give",
  "matter",
]);

const GH1_QUERY_EXPANSIONS: Array<{ triggers: string[]; expansion: string }> = [
  {
    triggers: ["clean tree", "cull nulls"],
    expansion: "Data Modifiers Remove Nulls Remove Empty Clean Tree",
  },
  {
    triggers: ["anemone", "hoopsnake", "loop", "loops", "looping"],
    expansion: "Loop Cluster Loop Repeats Loop Repeat Pin Loop Break",
  },
  {
    triggers: ["custom preview", "elefront", "human", "bake attributes", "baking"],
    expansion: "Viewport Display Display Rules Display.Colour Meta Data",
  },
  {
    triggers: ["userdictionary", "user dictionary", "curve carrier", "attributes"],
    expansion: "Meta Data Pick Pears Word.Casing Assign Meta Data",
  },
  {
    triggers: ["reparameterize", "reparameterise"],
    expansion: "Curve Normalise Length Natural Data Modifiers",
  },
  {
    triggers: ["hidden wire", "relay", "telepathy"],
    expansion: "Shout Listen Split Wire",
  },
  {
    triggers: ["graft", "flatten", "simplify", "data tree", "branch", "branches"],
    expansion: "Twig Pear Site Data Modifiers",
  },
  {
    triggers: ["unit vector"],
    expansion: "Unitise Vector Data Modifiers",
  },
  {
    triggers: ["kangaroo 2d", "kangaroo", "sketch"],
    expansion: "Constraint Systems Constraint Geometry Constraint Rules",
  },
  {
    triggers: ["panel", "//"],
    expansion: "Panel Value Text Input",
  },
  {
    triggers: ["c#", "csharp", "python", "runscript", "pick pears", "pick pear"],
    expansion:
      "Script-Mode SDK-Mode Pick Pears Threading C# Script Python 3 Script Meta Data Pear",
  },
];

let cachedDocsMap: Map<string, DocRecord> | null = null;
let cachedSearch: MiniSearch | null = null;
let cachedRosetta: RosettaRecord[] = [];

function ensureIndexLoaded() {
  if (cachedSearch && cachedDocsMap) return;

  const docsPath = path.join(process.cwd(), "data", "gh2-docs.json");
  const rosettaPath = path.join(process.cwd(), "data", "rosetta-stone-seed.json");

  cachedDocsMap = new Map();
  const docsRaw = fs.existsSync(docsPath)
    ? (JSON.parse(fs.readFileSync(docsPath, "utf8")) as { docs?: DocRecord[] })
    : { docs: [] };

  cachedRosetta = fs.existsSync(rosettaPath)
    ? (JSON.parse(fs.readFileSync(rosettaPath, "utf8")) as RosettaRecord[])
    : [];

  const ms = new MiniSearch({
    fields: ["title", "headingsText", "summary", "body", "category"],
    storeFields: ["id", "title", "category", "slug", "url", "summary"],
    searchOptions: {
      boost: { title: 4.5, headingsText: 2.5, summary: 2.0, body: 1 },
      fuzzy: 0.2,
      prefix: true,
    },
  });

  const indexable = (docsRaw.docs ?? []).map((d) => {
    cachedDocsMap!.set(d.id, d);
    return {
      id: d.id,
      category: d.category,
      slug: d.slug,
      title: d.title,
      url: d.url,
      summary: d.summary,
      headingsText: (d.headings ?? []).join(" "),
      body: (d.body ?? "").slice(0, 9000),
    };
  });

  ms.addAll(indexable);
  cachedSearch = ms;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesTrigger(lowerQuery: string, trigger: string): boolean {
  if (trigger === "//" || trigger === "c#" || trigger.includes(" ")) {
    return lowerQuery.includes(trigger);
  }
  const regex = new RegExp(`\\b${escapeRegex(trigger)}\\b`, "i");
  return regex.test(lowerQuery);
}

function expandGh1Query(rawQuery: string): {
  expandedQuery: string;
  matchedExpansions: string[];
} {
  const lower = rawQuery.toLowerCase();
  const matchedExpansions: string[] = [];

  for (const rule of GH1_QUERY_EXPANSIONS) {
    if (rule.triggers.some((t) => matchesTrigger(lower, t))) {
      matchedExpansions.push(rule.expansion);
    }
  }

  const expandedQuery =
    matchedExpansions.length > 0
      ? `${rawQuery} ${matchedExpansions.join(" ")}`
      : rawQuery;

  return { expandedQuery, matchedExpansions };
}

function tokenizeQuery(query: string): string[] {
  return query
    .toLowerCase()
    .replace(/[?!.,'"()[\]{}]/g, " ")
    .split(/\s+/)
    .filter((t) => (t.length >= 2 || t === "#") && !STOP_WORDS.has(t));
}

function sanitizeHistory(rawHistory: unknown): HistoryMessage[] {
  if (!Array.isArray(rawHistory)) return [];
  const cleaned: HistoryMessage[] = [];
  for (const item of rawHistory) {
    if (!item || typeof item !== "object") continue;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if ((role === "user" || role === "assistant") && typeof content === "string") {
      const trimmed = content.trim();
      if (trimmed) {
        cleaned.push({ role, content: trimmed.slice(0, 2400) });
      }
    }
  }
  return cleaned.slice(-8);
}

function findMatchingRosetta(
  question: string,
  questionTokens: string[],
  expandedTokens: string[]
): RosettaRecord[] {
  const q = question.toLowerCase().trim();
  const extraTokens = expandedTokens.filter((t) => !questionTokens.includes(t));

  return cachedRosetta
    .map((r) => {
      const hay = `${r.category} ${r.gh1} ${r.gh2} ${r.equation} ${r.why}`.toLowerCase();
      let score = 0;
      if (r.gh1.toLowerCase().includes(q) || r.gh2.toLowerCase().includes(q)) score += 8;
      if (hay.includes(q)) score += 4;
      for (const tok of questionTokens) {
        if (hay.includes(tok)) score += tok === "#" ? 6 : 2;
      }
      for (const tok of extraTokens) {
        if (hay.includes(tok)) score += 1;
      }
      return { r, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.r);
}

function extractRelevantExcerpt(
  doc: DocRecord,
  tokens: string[],
  maxChars: number
): string {
  const body = doc.body ?? "";
  if (doc.category !== "topic" || body.length <= maxChars) {
    return body.slice(0, maxChars);
  }

  const introBudget = Math.min(950, Math.floor(maxChars * 0.36));
  const intro = body.slice(0, introBudget);
  const rest = body.slice(introBudget);

  const paragraphs = rest
    .split(/\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length === 0) {
    return body.slice(0, maxChars);
  }

  const scored = paragraphs.map((p, index) => {
    const lower = p.toLowerCase();
    let score = 0;
    for (const tok of tokens) {
      if (lower.includes(tok)) score += 2;
    }
    if (/->|#|\|/.test(p)) score += 1.5;
    if (/\b(hide|show|tint|stroke|dashes|assign|create meta|extract|harvest)\b/i.test(p)) {
      score += 1;
    }
    return { index, text: p, score };
  });

  const topParagraphs = scored
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, 12)
    .sort((a, b) => a.index - b.index);

  const chunks = [intro];
  let totalLen = intro.length;

  for (const para of topParagraphs) {
    if (totalLen + para.text.length + 2 > maxChars) break;
    chunks.push(para.text);
    totalLen += para.text.length + 2;
  }

  return chunks.join("\n");
}

function retrieveGroundedDocs(
  question: string,
  expandedQuery: string,
  rosettaHits: RosettaRecord[],
  context: HopperWorkspaceContextPayload
): DocRecord[] {
  const merged = new Map<string, DocRecord>();
  const addDoc = (doc: DocRecord | undefined) => {
    if (doc && !merged.has(doc.id)) {
      merged.set(doc.id, doc);
    }
  };

  if (context.docCategory && context.docSlug) {
    const pinnedId = `${context.docCategory.toLowerCase()}:${context.docSlug.toLowerCase()}`;
    addDoc(cachedDocsMap?.get(pinnedId));
  }

  const originalTokens = tokenizeQuery(question);
  const originalSearchQuery =
    originalTokens.length > 0 ? originalTokens.join(" ") : question;

  const expandedTokens = tokenizeQuery(expandedQuery);
  const expandedSearchQuery =
    expandedTokens.length > 0 ? expandedTokens.join(" ") : expandedQuery;

  const lowerQ = `${question} ${expandedQuery}`.toLowerCase();
  if (/\b(c#|csharp|runscript|pick pears|pick pear|userdictionary)\b/i.test(lowerQ) || lowerQ.includes("c#")) {
    addDoc(cachedDocsMap?.get("spec:0000000009d748c4819a63d618da60c8"));
  }
  if (/\b(python|ironpython)\b/i.test(lowerQ)) {
    addDoc(cachedDocsMap?.get("spec:0000000033f74221970635b3266bbc0c"));
  }

  for (const hit of cachedSearch!.search(originalSearchQuery).slice(0, 3)) {
    addDoc(cachedDocsMap?.get(String(hit.id)));
  }

  for (const r of rosettaHits) {
    if (!r.docQuery) continue;
    const rqHits = cachedSearch!.search(r.docQuery).slice(0, 5);
    const prioritized = r.docCategory
      ? [
          ...rqHits.filter((h) => String(h.category) === r.docCategory),
          ...rqHits.filter((h) => String(h.category) !== r.docCategory),
        ]
      : rqHits;
    for (const hit of prioritized.slice(0, 2)) {
      addDoc(cachedDocsMap?.get(String(hit.id)));
    }
  }

  for (const hit of cachedSearch!.search(expandedSearchQuery).slice(0, 8)) {
    addDoc(cachedDocsMap?.get(String(hit.id)));
  }

  return Array.from(merged.values()).slice(0, 8);
}

function formatWorkspaceContext(ctx: HopperWorkspaceContextPayload): string {
  const lines: string[] = [];

  if (ctx.currentPath) lines.push(`Route: ${ctx.currentPath}`);
  if (ctx.currentChapter) lines.push(`Chapter / View: ${ctx.currentChapter}`);
  if (ctx.currentTopic && ctx.currentTopic !== ctx.currentChapter) {
    lines.push(`Topic: ${ctx.currentTopic}`);
  }
  if (ctx.activeBeat) lines.push(`Active Beat: ${ctx.activeBeat}`);
  if (ctx.docCategory && ctx.docSlug) {
    lines.push(`Open Doc Page: /docs/${ctx.docCategory}/${ctx.docSlug}`);
  }

  if (Array.isArray(ctx.sandboxNodes) && ctx.sandboxNodes.length > 0) {
    const nodeText = ctx.sandboxNodes
      .slice(0, 16)
      .map((n) => `${n.label || n.kind || "Node"}${n.detail ? ` (${n.detail})` : ""}`)
      .join(", ");
    lines.push(`Sandbox Nodes (${ctx.sandboxNodes.length}): ${nodeText}`);
  }

  if (Array.isArray(ctx.activePinModifiers) && ctx.activePinModifiers.length > 0) {
    const modText = ctx.activePinModifiers
      .map((m) => `${m.nodeLabel ?? "Node"}.${m.pin ?? "pin"}: [${(m.modifiers ?? []).join(" -> ")}]`)
      .join("; ");
    lines.push(`Active Pin Modifiers: ${modText}`);
  }

  if (ctx.activeDisplayRule) {
    lines.push(`Active Display Rule:\n${ctx.activeDisplayRule}`);
  }

  return lines.length > 0 ? lines.join("\n") : "No active sandbox or doc filter.";
}

function buildScriptingSupplement(
  query: string,
  rosettaHits: RosettaRecord[]
): string | null {
  const lower = query.toLowerCase();
  const hasScriptIntent =
    /\b(c#|csharp|python|runscript|pick pear|pick pears|userdictionary|user dictionary|script-mode|sdk-mode)\b/i.test(
      lower
    ) ||
    lower.includes("c#") ||
    rosettaHits.some((r) => ["rosetta-03", "rosetta-26", "rosetta-27", "rosetta-28"].includes(r.id));

  if (!hasScriptIntent) return null;

  return `[GH2 SCRIPTING & PICK PEARS REFERENCE (Rosetta + Chapter 3)]
- GH1 habit: C# / Python RunScript only, single UI thread (manual Parallel.For), UserDictionary stripped on Point3d/double so Curve-carrier workarounds were required.
- GH2 move:
  1. Script-Mode (top-to-bottom statements) vs SDK-Mode (full class with breakpoints).
  2. Selectable script threading modes: One (sequential), Many (worker threads), or UI (Rhino UI thread).
  3. Pick Pears toggle on script input pins exposes the full Pear<T> wrapper directly in C# and Python 3 (value + Meta dictionary) instead of raw unwrapped geometry.
  4. C# Script-Mode Pick Pears pattern (with Meta.Get / WithMeta):
     var floor = brepPear.Meta.Get<int>("Building.Floor");
     var moved = brepPear.Value.DuplicateBrep();
     moved.Translate(0, 0, floor * 0.45);
     Out = moved.WithMeta("Building.Floor", floor + 1);
  5. C# SDK-Mode Pick Pears pattern:
     [Threading(ExecutionMode.Many)]
     // inside SolveInstance(IPearAccess da):
     var pear = da.GetPear<Brep>(0); // read Value + Meta directly
  6. Python 3 Script-Mode Pick Pears pattern:
     floor = brep_pear.meta['Building.Floor']
     geo = brep_pear.value.Duplicate()
     out_pear = Pear(geo, meta={**brep_pear.meta, 'Building.Floor': floor + 1})`;
}

function shouldFallbackFromHelium(err: unknown): boolean {
  const raw = err instanceof Error ? `${err.name} ${err.message}` : String(err ?? "");
  if (/API_KEY_INVALID|invalid api key|401\b/i.test(raw)) {
    return false;
  }
  return (
    /\b(429|408|500|502|503|504|403|404)\b/i.test(raw) ||
    /RESOURCE_EXHAUSTED|DEADLINE_EXCEEDED|UNAVAILABLE|INTERNAL/i.test(raw) ||
    /rate[\s_-]?limit|quota|too many requests|timeout|timed out|abort|etimedout|overloaded|fetch failed/i.test(
      raw
    )
  );
}

function formatGeminiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? "Unknown Gemini error");
  try {
    const jsonStart = raw.indexOf("{");
    if (jsonStart >= 0) {
      const parsed = JSON.parse(raw.slice(jsonStart)) as {
        error?: { code?: number; message?: string; status?: string };
      };
      if (parsed.error?.message) {
        const code = parsed.error.code ? `${parsed.error.code} ` : "";
        return `Gemini API ${code}(${parsed.error.status ?? "ERROR"}): ${parsed.error.message}`;
      }
    }
  } catch {
    // Ignore parse failures and fall back to concise string
  }
  return raw.length > 220 ? `${raw.slice(0, 217)}...` : raw;
}

function buildLocalGroundedReply(
  question: string,
  rosettaHits: RosettaRecord[],
  sources: DocRecord[],
  totalDocs: number
): string {
  const topRosetta = rosettaHits[0];
  const topDoc = sources[0];

  if (topRosetta) {
    return `**${topRosetta.equation}**\n\n- **Your GH1 habit:** ${topRosetta.gh1}\n- **The GH2 move:** **${topRosetta.gh2}** — ${topRosetta.why}${
      topDoc ? `\n\nFrom official **${topDoc.title}** (${topDoc.category}): ${topDoc.summary}` : ""
    }`;
  }

  if (topDoc) {
    return `From the official Rhino 9.4 **${topDoc.title}** (${topDoc.category}) documentation:\n\n${topDoc.summary}\n\n${topDoc.body.slice(0, 460).trim()}...`;
  }

  return `I searched all ${totalDocs.toLocaleString("en-US")} official GH2 docs and didn't find an exact match for "${question}". Try asking about **Meta Data**, **#**, **Pin Modifiers**, **Display Rules**, **Constraint Systems**, **Shout**, or any GH1 node name.`;
}

export async function GET() {
  ensureIndexLoaded();
  return NextResponse.json({
    status: "ready",
    docsIndexed: cachedDocsMap?.size ?? 0,
    rosettaEntries: cachedRosetta.length,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    model: PRIMARY_MODEL,
    fallbackModel: FALLBACK_MODEL,
    availableModels: [HELIUM_MODEL, FLASH_LITE_MODEL],
  });
}

export async function POST(req: NextRequest) {
  const rate = checkRateLimit(getClientIp(req));
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: "Too many requests",
        mode: "local-grounded",
        model: null,
        answer: `🍐 Whoa, you're out-pacing my solver! I can take up to **${RATE_LIMIT_MAX_REQUESTS} questions per minute**. Give me about **${rate.retryAfterSec}s** to recompute, then fire away — the Docs and Rosetta Stone pages stay fully available in the meantime.`,
        iconEquation: "🍐 Recomputing…",
        citations: [],
        geminiError: null,
      },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  try {
    ensureIndexLoaded();
    const body = (await req.json()) as {
      question?: unknown;
      model?: unknown;
      preferredModel?: unknown;
      history?: unknown;
      context?: HopperWorkspaceContextPayload;
    };

    const requestedRaw =
      typeof body.model === "string"
        ? body.model.trim()
        : typeof body.preferredModel === "string"
        ? body.preferredModel.trim()
        : "";
    const requestedModel: SupportedHopperModel =
      requestedRaw === FLASH_LITE_MODEL || requestedRaw === "flash-lite"
        ? FLASH_LITE_MODEL
        : requestedRaw === HELIUM_MODEL || requestedRaw === "helium"
        ? HELIUM_MODEL
        : PRIMARY_MODEL;

    const question = typeof body.question === "string" ? body.question.trim() : "";
    if (!question) {
      return NextResponse.json({ error: "Missing question" }, { status: 400 });
    }
    if (question.length > MAX_QUESTION_CHARS) {
      return NextResponse.json(
        {
          error: "Question too long",
          mode: "local-grounded",
          model: null,
          answer: `🍐 That's a big data tree! Your question is **${question.length.toLocaleString("en-US")} characters** — I can handle up to **${MAX_QUESTION_CHARS.toLocaleString("en-US")}**. Try trimming it down to the core GH1 habit or GH2 concept you're stuck on, and I'll dig in.`,
          iconEquation: "🍐 Trim the tree",
          citations: [],
          geminiError: null,
        },
        { status: 413 }
      );
    }

    const sanitizedHistory = sanitizeHistory(body.history);
    const contextPayload: HopperWorkspaceContextPayload =
      body.context && typeof body.context === "object" ? body.context : {};

    // Incorporate recent user turn context for short follow-up retrieval
    const isShortFollowUp =
      question.split(/\s+/).length < 9 ||
      /\b(that|it|this|those|example|more|elaborate|why didn't|why does|show me)\b/i.test(
        question
      );
    const lastUserHistory = [...sanitizedHistory]
      .reverse()
      .find((m) => m.role === "user")?.content;

    const retrievalSeed =
      isShortFollowUp && lastUserHistory
        ? `${question} ${lastUserHistory.slice(0, 160)}`
        : question;

    const { expandedQuery } = expandGh1Query(retrievalSeed);
    const questionTokens = tokenizeQuery(question);
    const expandedTokens = tokenizeQuery(expandedQuery);

    const rosettaHits = findMatchingRosetta(
      question,
      questionTokens,
      expandedTokens
    );
    const sources = retrieveGroundedDocs(
      question,
      expandedQuery,
      rosettaHits,
      contextPayload
    );

    const citations = sources.slice(0, 5).map((s) => ({
      title: s.title,
      category: s.category,
      slug: s.slug,
      internalHref: `/docs/${s.category}/${s.slug}`,
      officialUrl: s.url,
    }));

    const iconEquation =
      rosettaHits[0]?.equation ||
      (sources[0] ? `📖 ${sources[0].title}` : "🍐 Ask GH2");

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json({
        mode: "local-grounded",
        model: null,
        answer: buildLocalGroundedReply(
          question,
          rosettaHits,
          sources,
          cachedDocsMap?.size ?? 0
        ),
        iconEquation,
        citations,
        geminiError: null,
      });
    }

    const scriptingSupplement = buildScriptingSupplement(retrievalSeed, rosettaHits);
    const contextChunks = [
      ...rosettaHits.map(
        (r) =>
          `[ROSETTA ${r.id}] Category: ${r.category} | GH1: ${r.gh1} -> GH2: ${r.gh2} (${r.equation}) — ${r.why}`
      ),
      ...(scriptingSupplement ? [scriptingSupplement] : []),
      ...sources.map((s) => {
        const excerpt = extractRelevantExcerpt(
          s,
          expandedTokens,
          s.category === "topic" ? 2600 : 1200
        );
        const codeHint =
          s.codeBlocks && s.codeBlocks.length > 0
            ? `\nCode/Syntax Tokens: ${s.codeBlocks.slice(0, 12).join(", ")}`
            : "";
        return `[OFFICIAL ${s.category.toUpperCase()}: ${s.title}] (${s.url})${codeHint}\n${excerpt}`;
      }),
    ].join("\n\n---\n\n");

    const workspaceContextText = formatWorkspaceContext(contextPayload);

    const systemInstruction = `You are Hopper, a sharp, peer-to-peer computational design mentor helping experienced Grasshopper 1 users transition to Grasshopper 2 (Rhino 9.4).

Communication & Teaching Rules:
1. Speak peer-to-peer to an experienced GH1 power user — zero beginner CAD fluff, no generic intros.
2. Contrast **"Your GH1 habit → The GH2 move"** clearly whenever mapping a legacy GH1 pattern, plugin, or workaround to GH2.
3. Include exact **Display Rule syntax** (e.g., \`Hide *\`, \`Show Floor >= 4\`, \`Tint Distance -> Matter from 0 to 10\`, \`Stroke Custom -> x*15\`) or short **C# / Python \`Pick Pears\`** fenced code blocks whenever relevant to the question.
4. Use the \`LIVE WORKSPACE CONTEXT\` to tailor guidance to what is literally on the user's screen (active chapter/beat, sandbox nodes, active pin modifiers, Display Rule text, or open doc page) when helpful.
5. Grounding constraint: Answer strictly from the provided Official Rhino 9.4 GH2 docs, Rosetta Stone entries, scripting reference, and prior conversation turns. Never invent GH2 component names, pins, or undocumented syntax; if something isn't in the provided context, say so clearly.
6. Multi-turn memory: Remember earlier turns in the conversation and answer follow-ups directly without repeating already-covered explanations.
7. Formatting: Use clean Markdown — **bold** lead-ins, inline \`code\`, short fenced code blocks (\`\`\`csharp, \`\`\`python, \`\`\`text), and crisp bullets. Keep replies tight and high-signal.`;

    const steps = [
      ...sanitizedHistory.map((m) => ({
        type: m.role === "user" ? ("user_input" as const) : ("model_output" as const),
        content: [{ type: "text" as const, text: m.content }],
      })),
      {
        type: "user_input" as const,
        content: [
          {
            type: "text" as const,
            text: `LIVE WORKSPACE CONTEXT:\n${workspaceContextText}\n\nGROUNDED GH2 CONTEXT (Top ${rosettaHits.length} Rosetta + Top ${sources.length} Official Docs):\n${contextChunks || "No direct chunks matched."}\n\nUSER QUESTION:\n${question}`,
          },
        ],
      },
    ];

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { timeout: 20_000 },
    });

    const modelsToTry: SupportedHopperModel[] =
      requestedModel === HELIUM_MODEL
        ? [HELIUM_MODEL, FALLBACK_MODEL]
        : [FLASH_LITE_MODEL];

    let lastGeminiError: string | null = null;
    for (const model of modelsToTry) {
      try {
        const interaction = await ai.interactions.create({
          model,
          system_instruction: systemInstruction,
          store: false,
          generation_config: {
            thinking_level: model === HELIUM_MODEL ? "low" : "minimal",
          },
          input: steps,
        });

        const answer = interaction.output_text?.trim();
        if (answer) {
          return NextResponse.json({
            mode: "gemini-rag",
            model,
            fallbackUsed: model !== requestedModel,
            answer,
            iconEquation,
            citations,
            geminiError: null,
          });
        }
        lastGeminiError = `Gemini model ${model} returned an empty response.`;
      } catch (err) {
        lastGeminiError = formatGeminiError(err);
        console.warn(`[Hopper API] Model ${model} failed:`, lastGeminiError);
        if (model === HELIUM_MODEL && !shouldFallbackFromHelium(err)) {
          break;
        }
      }
    }

    return NextResponse.json({
      mode: "local-grounded",
      model: null,
      answer: buildLocalGroundedReply(
        question,
        rosettaHits,
        sources,
        cachedDocsMap?.size ?? 0
      ),
      iconEquation,
      citations,
      geminiError: lastGeminiError ?? "Gemini synthesis failed.",
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
