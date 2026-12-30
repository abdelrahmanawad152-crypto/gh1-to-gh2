import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import {
  getRetrievalStats,
  retrieveHopperContext,
  type HopperRetrievalResult,
} from "@/lib/hopper-retrieval";
import { matchHopperVideo, type MatchedVideo } from "@/v2/data/videos";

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
  intent?: "freeform" | "pill-explain";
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

interface HopperCitation {
  title: string;
  category: "topic" | "spec" | "term";
  slug: string;
  internalHref: string;
  officialUrl: string;
}

interface HopperSuccessPayload {
  mode: "gemini-rag" | "local-grounded";
  model: SupportedHopperModel | null;
  fallbackUsed: boolean;
  cached: boolean;
  answer: string;
  followUps: string[];
  iconEquation: string;
  citations: HopperCitation[];
  matchedVideo: MatchedVideo | null;
  detectedIdiom: string | null;
  geminiError: string | null;
}

interface CachedHopperEntry {
  expiresAt: number;
  payload: Omit<HopperSuccessPayload, "cached">;
}

const HELIUM_MODEL = "gemini-helium" as const;
const FLASH_LITE_MODEL = "gemini-3.5-flash-lite" as const;
type SupportedHopperModel = typeof HELIUM_MODEL | typeof FLASH_LITE_MODEL;

const PRIMARY_MODEL: SupportedHopperModel =
  process.env.GEMINI_MODEL?.trim() === HELIUM_MODEL
    ? HELIUM_MODEL
    : FLASH_LITE_MODEL;
const FALLBACK_MODEL: SupportedHopperModel =
  PRIMARY_MODEL === FLASH_LITE_MODEL ? HELIUM_MODEL : FLASH_LITE_MODEL;

// ---------------------------------------------------------------------------
// Lightweight abuse safeguards & response cache (in-memory per instance)
// ---------------------------------------------------------------------------
const MAX_QUESTION_CHARS = 1_200;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const RATE_LIMIT_MAX_TRACKED_IPS = 5_000;
const rateLimitBuckets = new Map<string, number[]>();

const CACHE_MAX_ENTRIES = 100;
const CACHE_TTL_MS = 15 * 60_000;
const responseCache = new Map<string, CachedHopperEntry>();

const FOLLOWUPS_OPEN_TAG = "<<<FOLLOWUPS>>>";
const FOLLOWUPS_CLOSE_TAG = "<<<END_FOLLOWUPS>>>";
const STREAM_HOLDBACK_CHARS = FOLLOWUPS_OPEN_TAG.length - 1;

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

function pruneExpiredCacheEntries(now: number) {
  for (const [key, entry] of responseCache) {
    if (entry.expiresAt <= now) {
      responseCache.delete(key);
    }
  }
}

function getCachedResponse(key: string): CachedHopperEntry["payload"] | null {
  const now = Date.now();
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= now) {
    responseCache.delete(key);
    return null;
  }
  // Refresh insertion order for LRU eviction.
  responseCache.delete(key);
  responseCache.set(key, entry);
  return entry.payload;
}

function setCachedResponse(
  key: string,
  payload: Omit<HopperSuccessPayload, "cached">
) {
  const now = Date.now();
  pruneExpiredCacheEntries(now);
  while (responseCache.size >= CACHE_MAX_ENTRIES) {
    const oldest = responseCache.keys().next().value;
    if (oldest === undefined) break;
    responseCache.delete(oldest);
  }
  responseCache.set(key, {
    expiresAt: now + CACHE_TTL_MS,
    payload,
  });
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

function formatWorkspaceContext(
  ctx: HopperWorkspaceContextPayload,
  intent: "freeform" | "pill-explain"
): string {
  const lines: string[] = [];

  if (ctx.currentPath) lines.push(`Route: ${ctx.currentPath}`);
  if (ctx.currentChapter) lines.push(`Chapter / View: ${ctx.currentChapter}`);
  if (
    intent === "pill-explain" &&
    ctx.currentTopic &&
    ctx.currentTopic !== ctx.currentChapter
  ) {
    lines.push(`Selected Pill Topic: ${ctx.currentTopic}`);
  }
  if (ctx.activeBeat) lines.push(`Active Beat: ${ctx.activeBeat}`);
  if (intent === "pill-explain" && ctx.docCategory && ctx.docSlug) {
    lines.push(`Open Doc Page: /docs/${ctx.docCategory}/${ctx.docSlug}`);
  }

  if (Array.isArray(ctx.sandboxNodes) && ctx.sandboxNodes.length > 0) {
    const nodeText = ctx.sandboxNodes
      .slice(0, 16)
      .map(
        (n) => `${n.label || n.kind || "Node"}${n.detail ? ` (${n.detail})` : ""}`
      )
      .join(", ");
    lines.push(`Sandbox Nodes (${ctx.sandboxNodes.length}): ${nodeText}`);
  }

  if (Array.isArray(ctx.activePinModifiers) && ctx.activePinModifiers.length > 0) {
    const modText = ctx.activePinModifiers
      .map(
        (m) =>
          `${m.nodeLabel ?? "Node"}.${m.pin ?? "pin"}: [${(
            m.modifiers ?? []
          ).join(" -> ")}]`
      )
      .join("; ");
    lines.push(`Active Pin Modifiers: ${modText}`);
  }

  if (ctx.activeDisplayRule) {
    lines.push(`Active Display Rule:\n${ctx.activeDisplayRule}`);
  }

  return lines.length > 0 ? lines.join("\n") : "No active workspace filter.";
}

function buildScriptingSupplement(
  query: string,
  retrieval: HopperRetrievalResult
): string | null {
  const lower = query.toLowerCase();
  const hasExplicitScriptIntent =
    /\b(c#|csharp|python|runscript|pick pear|pick pears|userdictionary|user dictionary|script-mode|sdk-mode)\b/i.test(
      lower
    ) ||
    lower.includes("c#") ||
    retrieval.rosetta.some((r) =>
      ["rosetta-03", "rosetta-26", "rosetta-27", "rosetta-28"].includes(r.id)
    );

  if (!hasExplicitScriptIntent) return null;

  return `[GH2 SCRIPTING & PICK PEARS REFERENCE (Rosetta + Chapter 3)]
- Script-Mode (top-to-bottom statements) vs SDK-Mode (full class with breakpoints).
- Selectable script threading modes: One (sequential), Many (worker threads), or UI (Rhino UI thread).
- Pick Pears toggle on script input pins exposes the full Pear<T> wrapper directly in C# and Python 3 (value + Meta dictionary) instead of raw unwrapped geometry.`;
}

function shouldFallbackModel(err: unknown): boolean {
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

function buildFallbackFollowUps(retrieval: HopperRetrievalResult): string[] {
  const idiom = retrieval.detectedIdiom?.toLowerCase() ?? "";
  if (idiom.includes("sort + list item")) {
    return [
      "How do I keep geometry paired with its sorted values using Sort or Pears?",
      "When should I use Numeric Bounds instead of Minimum or Maximum?",
      "How does the Reverse pin modifier replace the GH1 Reverse List component?",
    ];
  }
  if (idiom.includes("parallel trees") || idiom.includes("attributes")) {
    return [
      "How do I extract attached Meta Data back out after culling?",
      "How does Assign Display Colour read a metadata key or Display Rule?",
      "Do transformable Meta Data keys with # update when I move geometry?",
    ];
  }
  if (idiom.includes("clean tree") || idiom.includes("cull nulls")) {
    return [
      "Which input pin modifiers remove nulls and empty twigs together?",
      "How do I convert null Booleans to False or True on a pin?",
      "What happens to Pear metadata when a null item passes through?",
    ];
  }

  const topTitle = retrieval.docs[0]?.doc.title;
  const secondTitle = retrieval.docs[1]?.doc.title;
  const candidates: string[] = [];

  if (topTitle) {
    candidates.push(`Which input or output pins matter most on ${topTitle}?`);
  }
  if (secondTitle) {
    candidates.push(`How does ${secondTitle} connect to this GH2 workflow?`);
  }
  candidates.push(
    "How do Pear metadata and pin modifiers simplify this pattern in GH2?"
  );

  return candidates.slice(0, 3);
}

function parseAnswerAndFollowUps(
  rawText: string,
  retrieval: HopperRetrievalResult
): { answer: string; followUps: string[] } {
  const startIdx = rawText.indexOf(FOLLOWUPS_OPEN_TAG);
  let cleanAnswer = rawText;
  let parsedFollowUps: string[] = [];

  if (startIdx >= 0) {
    cleanAnswer = rawText.slice(0, startIdx).trim();
    const afterOpen = rawText.slice(startIdx + FOLLOWUPS_OPEN_TAG.length);
    const endIdx = afterOpen.indexOf(FOLLOWUPS_CLOSE_TAG);
    const jsonBlock = (
      endIdx >= 0 ? afterOpen.slice(0, endIdx) : afterOpen
    ).trim();

    try {
      const parsed = JSON.parse(jsonBlock) as unknown;
      if (Array.isArray(parsed)) {
        parsedFollowUps = parsed
          .filter((item): item is string => typeof item === "string")
          .map((item) => item.trim())
          .filter((item) => item.length > 0)
          .slice(0, 3);
      }
    } catch {
      // Fallback to default follow-ups below when model output omits valid JSON.
    }
  } else {
    cleanAnswer = rawText.trim();
  }

  if (parsedFollowUps.length < 2) {
    const defaults = buildFallbackFollowUps(retrieval);
    for (const item of defaults) {
      if (parsedFollowUps.length >= 3) break;
      if (!parsedFollowUps.includes(item)) {
        parsedFollowUps.push(item);
      }
    }
  }

  return { answer: cleanAnswer, followUps: parsedFollowUps };
}

function buildLocalGroundedReply(
  question: string,
  retrieval: HopperRetrievalResult
): { answer: string; followUps: string[] } {
  const topRosetta = retrieval.rosetta[0];
  const topDoc = retrieval.docs[0];
  const secondDoc = retrieval.docs[1];
  const followUps = buildFallbackFollowUps(retrieval);

  if (retrieval.detectedIdiom?.toLowerCase().includes("sort + list item")) {
    const docNames = retrieval.docs
      .slice(0, 4)
      .map((item) => `**${item.doc.title}**`)
      .join(", ");
    return {
      answer: [
        `**GH1 Pattern:** You sort a list and pick index \`0\` or \`-1\` with List Item to extract the lowest or largest value.`,
        `**GH2 Move:** Split the task between raw numbers and paired geometry:`,
        `- **Raw numbers:** Use **Numeric Bounds** (returns the min-max domain directly) or **Minimum** and **Maximum** without sorting first. For curves, **Curve Extremes**, **Curve Minimum**, and **Curve Maximum** compute extremes directly.`,
        `- **Keep geometry paired:** Use **Sort** (or **Sort By Number** with a **Sorting Key**) to sort your geometry alongside its numeric keys, or attach values with **Assign Meta Data** on each **Pear** so geometry and values stay coupled. Use the **Reverse** pin modifier on an input or output pin to flip order without adding a separate node.`,
        docNames ? `Grounded Rhino 9.4 references: ${docNames}.` : "",
      ]
        .filter(Boolean)
        .join("\n\n"),
      followUps,
    };
  }

  if (topRosetta) {
    return {
      answer: [
        `**GH1 Pattern:** ${topRosetta.gh1}.`,
        `**GH2 Move:** Use **${topRosetta.gh2}** (${topRosetta.equation}). ${topRosetta.why}`,
        topDoc
          ? `Reference **${topDoc.doc.title}** (${topDoc.doc.category}): ${topDoc.doc.summary}`
          : "",
      ]
        .filter(Boolean)
        .join("\n\n"),
      followUps,
    };
  }

  if (topDoc) {
    return {
      answer: [
        `**GH1 Pattern:** You want a Grasshopper 2 equivalent for: "${question}".`,
        `**GH2 Move:** Use **${topDoc.doc.title}** (${topDoc.doc.category})${
          secondDoc ? ` together with **${secondDoc.doc.title}**` : ""
        }. ${topDoc.doc.summary}`,
        topDoc.excerpt,
      ]
        .filter(Boolean)
        .join("\n\n"),
      followUps,
    };
  }

  return {
    answer: `**GH1 Pattern:** You asked about "${question}".\n\n**GH2 Move:** No direct match appears in the ${retrieval.totalDocs.toLocaleString(
      "en-US"
    )} indexed Rhino 9.4 docs. Ask about **Meta Data**, **Pin Modifiers**, **Numeric Bounds**, **Sort**, **Display Rules**, **Constraint Systems**, or **Shout** and **Listen**.`,
    followUps,
  };
}

function buildSystemInstruction(): string {
  return `You are Hopper, a technical Grasshopper 2 (Rhino 9.4) mentor helping experienced Grasshopper 1 users transition to Grasshopper 2.

Writing & Style Rules (Strict ASD-STE100):
1. Use active voice and simple present tense only.
2. Use zero contractions (write "do not", "is not", "it is", never "don't", "isn't", "it's").
3. Use zero marketing fluff, filler openings, or conversational apologies.
4. Provide visual Grasshopper node and pin-modifier workflows only. Do NOT suggest C# or Python scripts unless the user explicitly asks for scripting.
5. Ground every GH2 component name and pin modifier strictly in the retrieved Rhino 9.4 docs and Rosetta entries below. Never invent component names, pins, or syntax.

Response Structure (Understanding Loop):
- **GH1 Pattern:** Write 1 crisp sentence confirming the user's exact GH1 workflow.
- **GH2 Move:** Give the exact grounded GH2 equivalent. Whenever the workflow involves sorting, filtering, or extracting values, explicitly distinguish **raw numbers** (for example, \`Numeric Bounds\`, \`Curve Extremes\`, \`Minimum\`, \`Maximum\`) from **keeping geometry paired with its values** (using \`Sort\` keys or \`Pears\` with \`Meta Data\`, plus inline \`Reverse\` pin modifiers).
- End every response with a single-line delimiter block (never omit it):
<<<FOLLOWUPS>>>["Specific follow-up 1?","Specific follow-up 2?","Specific follow-up 3?"]<<<END_FOLLOWUPS>>>
containing 2 to 3 concrete, high-value follow-up questions that advance the user's understanding loop.`;
}

function formatSseEvent(event: string, data: unknown): Uint8Array {
  const encoder = new TextEncoder();
  return encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function splitHoldbackBuffer(
  pending: string
): { emit: string; keep: string; foundFollowUpsTag: boolean } {
  const tagIdx = pending.indexOf(FOLLOWUPS_OPEN_TAG);
  if (tagIdx >= 0) {
    return {
      emit: pending.slice(0, tagIdx),
      keep: "",
      foundFollowUpsTag: true,
    };
  }
  if (pending.length <= STREAM_HOLDBACK_CHARS) {
    return { emit: "", keep: pending, foundFollowUpsTag: false };
  }
  const splitAt = pending.length - STREAM_HOLDBACK_CHARS;
  return {
    emit: pending.slice(0, splitAt),
    keep: pending.slice(splitAt),
    foundFollowUpsTag: false,
  };
}

export async function GET() {
  const stats = getRetrievalStats();
  return NextResponse.json({
    ok: true,
    status: "ready",
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    model: PRIMARY_MODEL,
    fallbackModel: FALLBACK_MODEL,
    availableModels: [FLASH_LITE_MODEL, HELIUM_MODEL],
    docsIndexed: stats.docsIndexed,
    rosettaEntries: stats.rosettaEntries,
    streamingSupported: true,
    cacheEntries: responseCache.size,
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
        fallbackUsed: false,
        cached: false,
        answer: `Rate limit reached (${RATE_LIMIT_MAX_REQUESTS} requests per minute). Wait ${rate.retryAfterSec}s and send your question again.`,
        followUps: [],
        iconEquation: "🍐 Recomputing…",
        citations: [],
        matchedVideo: null,
        detectedIdiom: null,
        geminiError: null,
      },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  try {
    const body = (await req.json()) as {
      question?: unknown;
      model?: unknown;
      preferredModel?: unknown;
      history?: unknown;
      stream?: unknown;
      context?: HopperWorkspaceContextPayload;
    };

    const requestedRaw =
      typeof body.model === "string"
        ? body.model.trim()
        : typeof body.preferredModel === "string"
        ? body.preferredModel.trim()
        : "";
    const requestedModel: SupportedHopperModel =
      requestedRaw === HELIUM_MODEL || requestedRaw === "helium"
        ? HELIUM_MODEL
        : requestedRaw === FLASH_LITE_MODEL || requestedRaw === "flash-lite"
        ? FLASH_LITE_MODEL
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
          fallbackUsed: false,
          cached: false,
          answer: `Your question has ${question.length.toLocaleString(
            "en-US"
          )} characters. Trim it to ${MAX_QUESTION_CHARS.toLocaleString(
            "en-US"
          )} characters or fewer.`,
          followUps: [],
          iconEquation: "🍐 Trim the tree",
          citations: [],
          matchedVideo: null,
          detectedIdiom: null,
          geminiError: null,
        },
        { status: 413 }
      );
    }

    const wantsStream =
      body.stream === true ||
      Boolean(req.headers.get("accept")?.includes("text/event-stream"));

    const sanitizedHistory = sanitizeHistory(body.history);
    const contextPayload: HopperWorkspaceContextPayload =
      body.context && typeof body.context === "object" ? body.context : {};
    const intent: "freeform" | "pill-explain" =
      contextPayload.intent === "pill-explain" ? "pill-explain" : "freeform";

    const isShortFollowUp =
      question.split(/\s+/).length < 9 ||
      /\b(that|it|this|those|example|more|elaborate|why|show me|what if)\b/i.test(
        question
      );
    const lastUserHistory = [...sanitizedHistory]
      .reverse()
      .find((m) => m.role === "user")?.content;

    const baseRetrievalSeed =
      isShortFollowUp && lastUserHistory
        ? `${question} ${lastUserHistory.slice(0, 160)}`
        : question;

    const retrievalSeed =
      intent === "pill-explain" && contextPayload.currentTopic
        ? `${baseRetrievalSeed} ${contextPayload.currentTopic}`
        : baseRetrievalSeed;

    const pinnedDocId =
      intent === "pill-explain" &&
      contextPayload.docCategory &&
      contextPayload.docSlug
        ? `${contextPayload.docCategory.toLowerCase()}:${contextPayload.docSlug.toLowerCase()}`
        : null;

    const retrieval = retrieveHopperContext(retrievalSeed, {
      pinnedDocId,
      maxDocs: 8,
      maxRosetta: 4,
    });

    const cacheKey = `${retrieval.normalizedQuery}::${intent}::${
      intent === "pill-explain" ? contextPayload.currentTopic ?? "" : ""
    }`;

    if (sanitizedHistory.length === 0) {
      const cachedPayload = getCachedResponse(cacheKey);
      if (cachedPayload) {
        const hit: HopperSuccessPayload = { ...cachedPayload, cached: true };
        if (wantsStream) {
          const stream = new ReadableStream<Uint8Array>({
            start(controller) {
              controller.enqueue(
                formatSseEvent("meta", {
                  mode: hit.mode,
                  model: hit.model,
                  cached: true,
                  citations: hit.citations,
                  matchedVideo: hit.matchedVideo,
                  detectedIdiom: hit.detectedIdiom,
                })
              );
              controller.enqueue(formatSseEvent("delta", { text: hit.answer }));
              controller.enqueue(
                formatSseEvent("done", {
                  answer: hit.answer,
                  followUps: hit.followUps,
                  citations: hit.citations,
                  matchedVideo: hit.matchedVideo,
                  mode: hit.mode,
                  model: hit.model,
                  cached: true,
                  geminiError: hit.geminiError,
                })
              );
              controller.close();
            },
          });
          return new Response(stream, {
            headers: {
              "Content-Type": "text/event-stream; charset=utf-8",
              "Cache-Control": "no-cache, no-transform",
              Connection: "keep-alive",
            },
          });
        }
        return NextResponse.json(hit);
      }
    }

    const citations: HopperCitation[] = retrieval.docs.slice(0, 5).map(({ doc }) => ({
      title: doc.title,
      category: doc.category,
      slug: doc.slug,
      internalHref: `/docs/${doc.category}/${doc.slug}`,
      officialUrl: doc.url,
    }));

    const matchedVideo = matchHopperVideo(
      retrieval.normalizedQuery,
      retrieval.docs.map((item) => item.doc.slug)
    );

    const iconEquation =
      retrieval.rosetta[0]?.equation ||
      (retrieval.docs[0] ? `📖 ${retrieval.docs[0].doc.title}` : "🍐 Ask GH2");

    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      const local = buildLocalGroundedReply(question, retrieval);
      const payload: Omit<HopperSuccessPayload, "cached"> = {
        mode: "local-grounded",
        model: null,
        fallbackUsed: false,
        answer: local.answer,
        followUps: local.followUps,
        iconEquation,
        citations,
        matchedVideo,
        detectedIdiom: retrieval.detectedIdiom,
        geminiError: null,
      };
      if (sanitizedHistory.length === 0) {
        setCachedResponse(cacheKey, payload);
      }
      if (wantsStream) {
        const stream = new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(
              formatSseEvent("meta", {
                mode: payload.mode,
                model: payload.model,
                cached: false,
                citations: payload.citations,
                matchedVideo: payload.matchedVideo,
                detectedIdiom: payload.detectedIdiom,
              })
            );
            controller.enqueue(formatSseEvent("delta", { text: payload.answer }));
            controller.enqueue(
              formatSseEvent("done", {
                answer: payload.answer,
                followUps: payload.followUps,
                citations: payload.citations,
                matchedVideo: payload.matchedVideo,
                mode: payload.mode,
                model: payload.model,
                cached: false,
                geminiError: null,
              })
            );
            controller.close();
          },
        });
        return new Response(stream, {
          headers: {
            "Content-Type": "text/event-stream; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
            Connection: "keep-alive",
          },
        });
      }
      return NextResponse.json({ ...payload, cached: false });
    }

    const scriptingSupplement = buildScriptingSupplement(question, retrieval);
    const contextChunks = [
      ...(retrieval.detectedIdiom
        ? [`[DETECTED GH1 IDIOM]\n${retrieval.detectedIdiom}`]
        : []),
      ...retrieval.rosetta.map(
        (r) =>
          `[ROSETTA ${r.id}] Category: ${r.category} | GH1: ${r.gh1} -> GH2: ${r.gh2} (${r.equation}) — ${r.why}`
      ),
      ...(scriptingSupplement ? [scriptingSupplement] : []),
      ...retrieval.docs.map(({ doc, excerpt }) => {
        const codeHint =
          doc.codeBlocks && doc.codeBlocks.length > 0
            ? `\nCode/Syntax Tokens: ${doc.codeBlocks.slice(0, 12).join(", ")}`
            : "";
        return `[OFFICIAL ${doc.category.toUpperCase()}: ${doc.title}] (${doc.url})${codeHint}\n${excerpt}`;
      }),
    ].join("\n\n---\n\n");

    const workspaceContextText = formatWorkspaceContext(contextPayload, intent);
    const systemInstruction = buildSystemInstruction();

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
            text: `LIVE WORKSPACE CONTEXT:\n${workspaceContextText}\n\nGROUNDED GH2 CONTEXT (Top ${retrieval.rosetta.length} Rosetta + Top ${retrieval.docs.length} Official Docs):\n${
              contextChunks || "No direct chunks matched."
            }\n\nUSER QUESTION:\n${question}`,
          },
        ],
      },
    ];

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { timeout: 25_000 },
    });

    const modelsToTry: SupportedHopperModel[] =
      requestedModel === FLASH_LITE_MODEL
        ? [FLASH_LITE_MODEL, HELIUM_MODEL]
        : [HELIUM_MODEL, FLASH_LITE_MODEL];

    if (wantsStream) {
      const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
          let lastGeminiError: string | null = null;
          let succeeded = false;

          for (const model of modelsToTry) {
            let metaSent = false;
            let rawAccumulated = "";
            let pending = "";
            let followUpsStarted = false;

            try {
              const interactionStream = await ai.interactions.create({
                model,
                system_instruction: systemInstruction,
                store: false,
                stream: true,
                generation_config: {
                  thinking_level: model === HELIUM_MODEL ? "low" : "minimal",
                },
                input: steps,
              });

              const ensureMetaSent = () => {
                if (metaSent) return;
                controller.enqueue(
                  formatSseEvent("meta", {
                    mode: "gemini-rag",
                    model,
                    cached: false,
                    citations,
                    matchedVideo,
                    detectedIdiom: retrieval.detectedIdiom,
                  })
                );
                metaSent = true;
              };

              for await (const evt of interactionStream) {
                if (evt.event_type === "error") {
                  throw new Error(
                    evt.error?.message || `Gemini stream error on ${model}`
                  );
                }
                if (
                  evt.event_type === "step.delta" &&
                  evt.delta.type === "text" &&
                  evt.delta.text
                ) {
                  const chunk = evt.delta.text;
                  rawAccumulated += chunk;

                  if (!followUpsStarted) {
                    pending += chunk;
                    const split = splitHoldbackBuffer(pending);
                    if (split.emit) {
                      ensureMetaSent();
                      controller.enqueue(
                        formatSseEvent("delta", {
                          text: split.foundFollowUpsTag
                            ? split.emit.replace(/\s+$/, "")
                            : split.emit,
                        })
                      );
                    }
                    pending = split.keep;
                    followUpsStarted = split.foundFollowUpsTag;
                  }
                }
              }

              if (!followUpsStarted && pending) {
                const tagIdx = pending.indexOf(FOLLOWUPS_OPEN_TAG);
                const tail =
                  tagIdx >= 0
                    ? pending.slice(0, tagIdx).replace(/\s+$/, "")
                    : pending;
                if (tail.length > 0) {
                  ensureMetaSent();
                  controller.enqueue(formatSseEvent("delta", { text: tail }));
                }
              }

              if (!rawAccumulated.trim()) {
                throw new Error(`Gemini model ${model} returned an empty stream.`);
              }

              ensureMetaSent();

              const parsed = parseAnswerAndFollowUps(rawAccumulated, retrieval);
              const payload: Omit<HopperSuccessPayload, "cached"> = {
                mode: "gemini-rag",
                model,
                fallbackUsed: model !== requestedModel,
                answer: parsed.answer,
                followUps: parsed.followUps,
                iconEquation,
                citations,
                matchedVideo,
                detectedIdiom: retrieval.detectedIdiom,
                geminiError: null,
              };

              if (sanitizedHistory.length === 0) {
                setCachedResponse(cacheKey, payload);
              }

              controller.enqueue(
                formatSseEvent("done", {
                  answer: payload.answer,
                  followUps: payload.followUps,
                  citations: payload.citations,
                  matchedVideo: payload.matchedVideo,
                  mode: payload.mode,
                  model: payload.model,
                  cached: false,
                  geminiError: null,
                })
              );
              succeeded = true;
              break;
            } catch (err) {
              lastGeminiError = formatGeminiError(err);
              console.warn(`[Hopper API SSE] Model ${model} failed:`, lastGeminiError);
              if (metaSent && rawAccumulated.length > 0) {
                break;
              }
              if (!shouldFallbackModel(err)) {
                break;
              }
            }
          }

          if (!succeeded) {
            const local = buildLocalGroundedReply(question, retrieval);
            controller.enqueue(
              formatSseEvent("meta", {
                mode: "local-grounded",
                model: null,
                cached: false,
                citations,
                matchedVideo,
                detectedIdiom: retrieval.detectedIdiom,
              })
            );
            controller.enqueue(formatSseEvent("delta", { text: local.answer }));
            controller.enqueue(
              formatSseEvent("done", {
                answer: local.answer,
                followUps: local.followUps,
                citations,
                matchedVideo,
                mode: "local-grounded",
                model: null,
                cached: false,
                geminiError: lastGeminiError ?? "Gemini streaming failed.",
              })
            );
          }

          controller.close();
        },
      });

      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
        },
      });
    }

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

        const rawOutput = interaction.output_text?.trim();
        if (rawOutput) {
          const parsed = parseAnswerAndFollowUps(rawOutput, retrieval);
          const payload: Omit<HopperSuccessPayload, "cached"> = {
            mode: "gemini-rag",
            model,
            fallbackUsed: model !== requestedModel,
            answer: parsed.answer,
            followUps: parsed.followUps,
            iconEquation,
            citations,
            matchedVideo,
            detectedIdiom: retrieval.detectedIdiom,
            geminiError: null,
          };

          if (sanitizedHistory.length === 0) {
            setCachedResponse(cacheKey, payload);
          }

          return NextResponse.json({ ...payload, cached: false });
        }
        lastGeminiError = `Gemini model ${model} returned an empty response.`;
      } catch (err) {
        lastGeminiError = formatGeminiError(err);
        console.warn(`[Hopper API] Model ${model} failed:`, lastGeminiError);
        if (!shouldFallbackModel(err)) {
          break;
        }
      }
    }

    const local = buildLocalGroundedReply(question, retrieval);
    return NextResponse.json({
      mode: "local-grounded",
      model: null,
      fallbackUsed: false,
      cached: false,
      answer: local.answer,
      followUps: local.followUps,
      iconEquation,
      citations,
      matchedVideo,
      detectedIdiom: retrieval.detectedIdiom,
      geminiError: lastGeminiError ?? "Gemini synthesis failed.",
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
