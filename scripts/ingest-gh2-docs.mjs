#!/usr/bin/env node
/**
 * Official Rhino 9.4 Grasshopper 2 Documentation Ingestion Pipeline
 * ------------------------------------------------------------------
 * Crawls the 3 official McNeel GH2 documentation indexes:
 *   - https://www.rhino3d.com/docs/grasshopper2/topics/index.html
 *   - https://www.rhino3d.com/docs/grasshopper2/specs/index.html
 *   - https://www.rhino3d.com/docs/grasshopper2/terms/index.html
 *
 * Outputs:
 *   - data/gh2-docs.json              (Full structured records for Hopper RAG & /docs pages)
 *   - public/data/gh2-search-index.json (Lightweight index for instant client-side ⌘K MiniSearch)
 *
 * Usage:
 *   node scripts/ingest-gh2-docs.mjs
 *   node scripts/ingest-gh2-docs.mjs --limit=50   (optional fast test mode)
 */

import fs from "node:fs/promises";
import path from "node:path";
import * as cheerio from "cheerio";

const SOURCES = [
  {
    category: "topic",
    indexUrl: "https://www.rhino3d.com/docs/grasshopper2/topics/index.html",
    prefix: "https://www.rhino3d.com/docs/grasshopper2/topics/",
  },
  {
    category: "spec",
    indexUrl: "https://www.rhino3d.com/docs/grasshopper2/specs/index.html",
    prefix: "https://www.rhino3d.com/docs/grasshopper2/specs/",
  },
  {
    category: "term",
    indexUrl: "https://www.rhino3d.com/docs/grasshopper2/terms/index.html",
    prefix: "https://www.rhino3d.com/docs/grasshopper2/terms/",
  },
];

const CONCURRENCY = 8;
const RETRIES = 3;
const DELAY_MS = 40;

const limitArg = process.argv.find((a) => a.startsWith("--limit="));
const PER_CATEGORY_LIMIT = limitArg ? parseInt(limitArg.split("=")[1], 10) : Infinity;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchText(url, attempt = 1) {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "GH1-to-GH2-Docs-Indexer/1.0 (+educational companion)",
        Accept: "text/html,application/xhtml+xml",
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for ${url}`);
    }
    return await res.text();
  } catch (err) {
    if (attempt < RETRIES) {
      await sleep(300 * attempt);
      return fetchText(url, attempt + 1);
    }
    throw err;
  }
}

function cleanText(str) {
  return str
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function slugFromUrl(url, prefix) {
  return url
    .replace(prefix, "")
    .replace(/\.html?$/i, "")
    .replace(/[^a-zA-Z0-9/_-]/g, "-")
    .replace(/\/+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}

async function discoverLinks(source) {
  console.log(`\n[Index] Fetching ${source.indexUrl} ...`);
  const html = await fetchText(source.indexUrl);
  const $ = cheerio.load(html);
  const seen = new Set();
  const links = [];

  $("a[href]").each((_, el) => {
    const rawHref = $(el).attr("href");
    if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("javascript:")) {
      return;
    }
    let resolved;
    try {
      resolved = new URL(rawHref, source.indexUrl).toString().split("#")[0];
    } catch {
      return;
    }
    if (!resolved.startsWith(source.prefix)) return;
    if (resolved === source.indexUrl || resolved.endsWith("/index.html")) return;
    if (!resolved.endsWith(".html")) return;
    if (seen.has(resolved)) return;

    seen.add(resolved);
    links.push({
      url: resolved,
      linkText: cleanText($(el).text()),
    });
  });

  console.log(`[Index] Discovered ${links.length} ${source.category} pages.`);
  return links.slice(0, PER_CATEGORY_LIMIT);
}

function parseDocPage(html, url, category, prefix, fallbackTitle) {
  const $ = cheerio.load(html);

  // Remove non-content chrome
  $("script, style, nav, header, footer, noscript, .sidebar, .toc, .breadcrumb").remove();

  const root = $("main").length ? $("main") : $("article").length ? $("article") : $("body");

  const h1 = cleanText(root.find("h1").first().text());
  const docTitle = cleanText($("title").first().text()).replace(/\s*[-|–]\s*Grasshopper.*$/i, "");
  const title = h1 || fallbackTitle || docTitle || slugFromUrl(url, prefix);

  const headings = [];
  root.find("h2, h3").each((_, el) => {
    const t = cleanText($(el).text());
    if (t) headings.push(t);
  });

  const codeBlocks = [];
  root.find("pre, code").each((_, el) => {
    const t = cleanText($(el).text());
    if (t && t.length >= 6 && t.length <= 1200) {
      codeBlocks.push(t);
    }
  });

  // Extract structured paragraphs and list items
  const blocks = [];
  root.find("p, li, tr, pre").each((_, el) => {
    const tag = el.tagName?.toLowerCase();
    if (tag === "tr") {
      const cells = $(el)
        .find("th, td")
        .map((__, c) => cleanText($(c).text()))
        .get()
        .filter(Boolean);
      if (cells.length) blocks.push(cells.join(" | "));
    } else {
      const t = cleanText($(el).text());
      if (t) blocks.push(t);
    }
  });

  // Deduplicate adjacent identical strings
  const deduped = blocks.filter((b, i) => i === 0 || b !== blocks[i - 1]);
  const body = cleanText(deduped.join("\n"));
  const fallbackBody = cleanText(root.text());
  const finalBody = (body.length > 40 ? body : fallbackBody).slice(0, 14000);

  const firstMeaningfulLine =
    deduped.find((b) => b.length > 35 && b !== title) || finalBody.slice(0, 240);
  const summary =
    firstMeaningfulLine.length > 240
      ? firstMeaningfulLine.slice(0, 237).trimEnd() + "..."
      : firstMeaningfulLine;

  const slug = slugFromUrl(url, prefix);

  return {
    id: `${category}:${slug}`,
    category,
    slug,
    title,
    url,
    summary,
    headings: headings.slice(0, 20),
    codeBlocks: [...new Set(codeBlocks)].slice(0, 10),
    body: finalBody,
  };
}

async function runPool(items, worker, concurrency) {
  const results = [];
  let cursor = 0;
  let completed = 0;

  async function next() {
    while (cursor < items.length) {
      const idx = cursor++;
      const item = items[idx];
      try {
        const res = await worker(item, idx);
        if (res) results.push(res);
      } catch (err) {
        console.warn(`\n[Warn] Failed ${item.url}: ${err.message}`);
      }
      completed++;
      if (completed % 50 === 0 || completed === items.length) {
        process.stdout.write(`\r  Progress: ${completed}/${items.length}`);
      }
      await sleep(DELAY_MS);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => next()));
  process.stdout.write("\n");
  return results;
}

async function main() {
  const startedAt = Date.now();
  const allDocs = [];
  const counts = { topic: 0, spec: 0, term: 0 };

  for (const source of SOURCES) {
    const links = await discoverLinks(source);
    const docs = await runPool(
      links,
      async (link) => {
        const html = await fetchText(link.url);
        return parseDocPage(html, link.url, source.category, source.prefix, link.linkText);
      },
      CONCURRENCY
    );
    counts[source.category] = docs.length;
    allDocs.push(...docs);
  }

  await fs.mkdir(path.join(process.cwd(), "data"), { recursive: true });
  await fs.mkdir(path.join(process.cwd(), "public", "data"), { recursive: true });

  const fullOutput = {
    generatedAt: new Date().toISOString(),
    sourceBase: "https://www.rhino3d.com/docs/grasshopper2/",
    counts,
    total: allDocs.length,
    docs: allDocs,
  };

  // Full database for server-side /docs pages and Hopper RAG API
  await fs.writeFile(
    path.join(process.cwd(), "data", "gh2-docs.json"),
    JSON.stringify(fullOutput, null, 2),
    "utf8"
  );

  // Lean search payload for instant client-side ⌘K MiniSearch
  const searchPayload = {
    generatedAt: fullOutput.generatedAt,
    counts,
    total: allDocs.length,
    items: allDocs.map((d) => ({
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

  await fs.writeFile(
    path.join(process.cwd(), "public", "data", "gh2-search-index.json"),
    JSON.stringify(searchPayload),
    "utf8"
  );

  const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);
  console.log(`\nDone in ${elapsed}s!`);
  console.log(`  Topics: ${counts.topic}`);
  console.log(`  Specs:  ${counts.spec}`);
  console.log(`  Terms:  ${counts.term}`);
  console.log(`  Total:  ${allDocs.length}`);
  console.log(`  Saved -> data/gh2-docs.json & public/data/gh2-search-index.json`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
