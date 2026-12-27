import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { getDocByCategoryAndSlug } from "@/lib/gh2-docs-server";
import { DocAskHopperButton } from "@/components/docs/DocAskHopperButton";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; slug: string }>;
}): Promise<Metadata> {
  const { category, slug } = await params;
  const result = getDocByCategoryAndSlug(category, slug);

  if (!result) {
    return {
      title: "Documentation Page Not Found",
      description:
        "This Grasshopper 2 documentation entry was not found in the Rhino 9.4 index.",
    };
  }

  const { doc } = result;
  const cleanSummary = doc.summary.replace(/\s+/g, " ").trim().slice(0, 160);

  return {
    title: `${doc.title} (${doc.category.toUpperCase()})`,
    description:
      cleanSummary ||
      `Official Rhino 9.4 Grasshopper 2 ${doc.category} reference for ${doc.title}.`,
    alternates: {
      canonical: `/docs/${doc.category}/${doc.slug}`,
    },
  };
}

type BodyBlock =
  | { type: "paragraph"; text: string }
  | { type: "table"; rows: string[][] };

function groupBodyBlocks(body: string): BodyBlock[] {
  const lines = body
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const blocks: BodyBlock[] = [];
  let tableBuffer: string[][] = [];

  const flushTable = () => {
    if (tableBuffer.length > 0) {
      blocks.push({ type: "table", rows: tableBuffer });
      tableBuffer = [];
    }
  };

  for (const line of lines) {
    if (line.includes(" | ")) {
      tableBuffer.push(line.split(" | ").map((c) => c.trim()));
    } else {
      flushTable();
      blocks.push({ type: "paragraph", text: line });
    }
  }
  flushTable();

  return blocks;
}

export default async function DocDetailPage({
  params,
}: {
  params: Promise<{ category: string; slug: string }>;
}) {
  const { category, slug } = await params;
  const result = getDocByCategoryAndSlug(category, slug);

  if (!result) {
    notFound();
  }

  const { doc, prevDoc, nextDoc, relatedDocs } = result;
  const bodyBlocks = groupBodyBlocks(doc.body);

  return (
    <main id="main-content" className="drafting-plane min-h-screen overflow-x-clip px-4 sm:px-6 pt-20 md:pt-24 pb-24 md:pb-28 md:px-12">
      <div className="mx-auto max-w-4xl space-y-8 md:space-y-10">
        {/* Breadcrumb */}
        <nav
          aria-label="Documentation breadcrumb"
          className="flex min-w-0 flex-wrap items-center gap-2 font-mono text-xs text-[#52555C] break-words"
        >
          <Link href="/docs" className="transition-colors hover:text-[#059669]">
            Docs
          </Link>
          <span>/</span>
          <span className="uppercase text-[#059669]">{doc.category}</span>
          <span>/</span>
          <span className="min-w-0 break-words text-[#141517]">{doc.title}</span>
        </nav>

        {/* Header */}
        <header className="space-y-4 border-b border-[#141517]/12 pb-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="tabular-mono rounded-full border border-[#059669]/30 bg-[#059669]/10 px-3 py-0.5 text-[11px] font-semibold uppercase text-[#047857]">
              Official Rhino 9.4 {doc.category}
            </span>
            <a
              href={doc.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-mono text-xs text-[#52555C] hover:text-[#059669]"
            >
              <span>View on rhino3d.com</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <h1 className="text-[clamp(1.75rem,5.5vw,3rem)] font-semibold tracking-[-0.035em] text-[#141517] break-words">
            {doc.title}
          </h1>

          <p className="text-base leading-relaxed text-[#52555C] break-words">{doc.summary}</p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <DocAskHopperButton title={doc.title} category={doc.category} />
            <Link
              href="/docs"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#141517]/18 px-4 py-2 text-xs font-semibold text-[#141517] hover:border-[#059669] hover:text-[#059669]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All 2,031 Docs</span>
            </Link>
          </div>
        </header>

        {/* Section Headings Outline */}
        {doc.headings.length > 0 && (
          <aside className="rounded-xl border border-[#141517]/10 bg-white/55 p-3.5 md:rounded-none md:border-0 md:border-l-2 md:border-[#059669]/40 md:bg-transparent md:p-0 md:pl-4 space-y-1.5">
            <div className="tabular-mono text-[10px] uppercase tracking-[0.12em] text-[#52555C]">
              Sections on this page
            </div>
            <div className="flex flex-wrap gap-2">
              {doc.headings.map((h) => (
                <span
                  key={h}
                  className="rounded-full border border-[#141517]/12 bg-[#EAE8E1]/60 px-2.5 py-0.5 text-xs text-[#141517]"
                >
                  {h}
                </span>
              ))}
            </div>
          </aside>
        )}

        {/* Structured Documentation Content */}
        <article className="space-y-5">
          {bodyBlocks.map((block, idx) =>
            block.type === "paragraph" ? (
              <p
                key={idx}
                className="break-words text-sm md:text-[15px] leading-relaxed text-[#141517]/90"
              >
                {block.text}
              </p>
            ) : (
              <div
                key={idx}
                data-lenis-prevent
                className="max-w-full overflow-x-auto rounded-xl border border-[#141517]/14 bg-[#EAE8E1]/35"
              >
                <table className="w-full min-w-[440px] border-collapse text-left text-xs">
                  <tbody className="divide-y divide-[#141517]/10">
                    {block.rows.map((row, rIdx) => (
                      <tr
                        key={rIdx}
                        className={rIdx === 0 ? "bg-[#EAE8E1]/80 font-semibold" : ""}
                      >
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-3.5 py-2 text-[#141517]">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </article>

        {/* Extracted Code / Syntax Blocks */}
        {doc.codeBlocks.length > 0 && (
          <section className="space-y-3 border-t border-[#141517]/12 pt-6">
            <h2 className="tabular-mono text-xs uppercase tracking-[0.12em] text-[#52555C]">
              Syntax &amp; Code Tokens
            </h2>
            <div className="flex flex-wrap gap-2">
              {doc.codeBlocks.map((code) =>
                code.includes("\n") || code.length > 44 ? (
                  <pre
                    key={code}
                    data-lenis-prevent
                    className="w-full max-w-full overflow-x-auto rounded-xl border border-[#141517]/12 bg-[#141517] p-3 font-mono text-xs leading-relaxed text-[#F4F3EE]"
                  >
                    <code>{code}</code>
                  </pre>
                ) : (
                  <code
                    key={code}
                    className="max-w-full overflow-x-auto rounded-lg border border-[#141517]/12 bg-[#EAE8E1]/70 px-2.5 py-1 font-mono text-xs text-[#141517]"
                  >
                    {code}
                  </code>
                )
              )}
            </div>
          </section>
        )}

        {/* Related Pages */}
        {relatedDocs.length > 0 && (
          <section className="space-y-3 border-t border-[#141517]/12 pt-6">
            <h2 className="tabular-mono text-xs uppercase tracking-[0.12em] text-[#52555C]">
              Related GH2 Documentation
            </h2>
            <div className="flex flex-wrap gap-2">
              {relatedDocs.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/docs/${rel.category}/${rel.slug}`}
                  className="rounded-full border border-[#141517]/15 bg-white/75 px-3 py-1 text-xs font-medium text-[#141517] hover:border-[#059669] hover:text-[#059669]"
                >
                  {rel.title}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Prev / Next Navigation */}
        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[#141517]/12 pt-6">
          {prevDoc ? (
            <Link
              href={`/docs/${prevDoc.category}/${prevDoc.slug}`}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#52555C] transition-colors hover:text-[#059669]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{prevDoc.title}</span>
            </Link>
          ) : (
            <span />
          )}

          {nextDoc && (
            <Link
              href={`/docs/${nextDoc.category}/${nextDoc.slug}`}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#52555C] transition-colors hover:text-[#059669]"
            >
              <span>{nextDoc.title}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </footer>
      </div>
    </main>
  );
}
