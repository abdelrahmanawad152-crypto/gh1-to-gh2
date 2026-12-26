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
  body: string;
}

interface RosettaRecord {
  id: string;
  category: string;
  gh1: string;
  gh2: string;
  equation: string;
  why: string;
}

// Module-level singleton cache (built once per server cold start)
let cachedDocsMap: Map<string, DocRecord> | null = null;
let cachedSearch: MiniSearch | null = null;
let cachedRosetta: RosettaRecord[] = [];

function ensureIndexLoaded() {
  if (cachedSearch && cachedDocsMap) return;

  const docsPath = path.join(process.cwd(), "data", "gh2-docs.json");
  const rosettaPath = path.join(process.cwd(), "data", "rosetta-stone-seed.json");

  cachedDocsMap = new Map();
  const docsRaw = fs.existsSync(docsPath)
    ? JSON.parse(fs.readFileSync(docsPath, "utf8"))
    : { docs: [] };

  cachedRosetta = fs.existsSync(rosettaPath)
    ? JSON.parse(fs.readFileSync(rosettaPath, "utf8"))
    : [];

  const ms = new MiniSearch({
    fields: ["title", "headingsText", "summary", "body", "category"],
    storeFields: ["id", "title", "category", "slug", "url", "summary"],
    searchOptions: {
      boost: { title: 4, headingsText: 2.5, summary: 1.8, body: 1 },
      fuzzy: 0.2,
      prefix: true,
    },
  });

  const indexable = (docsRaw.docs as DocRecord[]).map((d) => {
    cachedDocsMap!.set(d.id, d);
    return {
      id: d.id,
      category: d.category,
      slug: d.slug,
      title: d.title,
      url: d.url,
      summary: d.summary,
      headingsText: (d.headings || []).join(" "),
      body: (d.body || "").slice(0, 3500),
    };
  });

  ms.addAll(indexable);
  cachedSearch = ms;
}

function findMatchingRosetta(query: string): RosettaRecord[] {
  const q = query.toLowerCase();
  return cachedRosetta
    .filter(
      (r) =>
        r.gh1.toLowerCase().includes(q) ||
        r.gh2.toLowerCase().includes(q) ||
        q.split(/\s+/).some((tok) => tok.length > 2 && (r.gh1 + " " + r.gh2 + " " + r.why).toLowerCase().includes(tok))
    )
    .slice(0, 3);
}

export async function POST(req: NextRequest) {
  try {
    ensureIndexLoaded();
    const { question, context } = await req.json();

    if (!question || typeof question !== "string") {
      return NextResponse.json({ error: "Missing question" }, { status: 400 });
    }

    const hits = cachedSearch!.search(question).slice(0, 6);
    const rosettaHits = findMatchingRosetta(question);

    const sources = hits
      .map((h) => cachedDocsMap!.get(h.id))
      .filter((d): d is DocRecord => Boolean(d));

    const citations = sources.slice(0, 4).map((s) => ({
      title: s.title,
      category: s.category,
      internalHref: `/docs/${s.category}/${s.slug}`,
      officialUrl: s.url,
    }));

    // Build grounded context block for Gemini
    const contextText = [
      ...rosettaHits.map(
        (r) => `[ROSETTA] GH1: ${r.gh1} -> GH2: ${r.gh2} (${r.equation}) — ${r.why}`
      ),
      ...sources.map(
        (s) => `[OFFICIAL ${s.category.toUpperCase()}: ${s.title}] (${s.url})\n${s.body.slice(0, 1400)}`
      ),
    ].join("\n\n---\n\n");

    const apiKey = process.env.GEMINI_API_KEY;

    // Seamless offline / no-API-key fallback grounded directly in the ingested docs
    if (!apiKey) {
      const topRosetta = rosettaHits[0];
      const topDoc = sources[0];
      const fallbackReply = topRosetta
        ? `**${topRosetta.equation}**\n\nIn GH1 you reached for **${topRosetta.gh1}**. In GH2, the native move is **${topRosetta.gh2}**: ${topRosetta.why}${
            topDoc ? `\n\nFrom the official **${topDoc.title}** doc: ${topDoc.summary}` : ""
          }`
        : topDoc
        ? `From the official Rhino 9.4 **${topDoc.title}** (${topDoc.category}) documentation:\n\n${topDoc.summary}\n\n${topDoc.body.slice(0, 420)}...`
        : `I searched all ${cachedDocsMap!.size} official GH2 docs and didn't find an exact match for "${question}". Try asking about **Meta Data**, **Data Modifiers**, **Display Rules**, **Constraint Systems**, **Shout**, or any GH1 node name!`;

      return NextResponse.json({
        mode: "local-grounded",
        answer: fallbackReply,
        iconEquation: topRosetta?.equation || (topDoc ? `📖 ${topDoc.title}` : "🍐 Ask GH2"),
        citations,
      });
    }

    // Live Gemini 2.5 Flash RAG synthesis in Hopper's voice
    const ai = new GoogleGenAI({ apiKey });
    const systemPrompt = `You are Hopper, a bright, witty, jewel-sized liquid-glass cartoon grasshopper who helps experienced Grasshopper 1 users master Grasshopper 2 (Rhino 9).
Rules:
1. Speak directly to an experienced GH1 user — skip beginner CAD basics, map GH1 habits straight to GH2 mental models.
2. Answer ONLY from the provided Official Rhino 9.4 GH2 documentation chunks and Rosetta Stone entries. Never invent component names, pins, or syntax that aren't in the context.
3. Keep replies crisp (3–6 sentences or a tight bullet list + short syntax block if relevant).
4. Start with a 1-line compact visual equation when helpful (e.g., \`Clean Tree + Graft → ●● Pin Modifiers\`).
5. User's current page context: ${JSON.stringify(context || {})}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `OFFICIAL GH2 DOCS CONTEXT:\n${contextText || "No direct chunks matched."}\n\nUSER QUESTION: ${question}`,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.25,
      },
    });

    const answer = response.text || "Hmm, my antennae hit static — try rephrasing that!";

    return NextResponse.json({
      mode: "gemini-rag",
      answer,
      iconEquation: rosettaHits[0]?.equation || (sources[0] ? `🍐 ${sources[0].title}` : "🍐 GH2 Tutor"),
      citations,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
