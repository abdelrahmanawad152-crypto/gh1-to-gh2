import type { Metadata } from "next";
import { getDocsSummary } from "@/lib/gh2-docs-server";
import { DocsBrowserClient } from "@/components/docs/DocsBrowserClient";

export const metadata: Metadata = {
  title: "Official Rhino 9.4 GH2 Docs Archive",
  description:
    "Search and browse all 2,031 official Rhino 9.4 Grasshopper 2 topics, component specifications, and glossary terms locally with instant MiniSearch and Hopper AI citations.",
  alternates: {
    canonical: "/docs",
  },
};

export default function DocsPage() {
  const summary = getDocsSummary();
  return (
    <DocsBrowserClient
      counts={summary.counts}
      total={summary.total}
      generatedAt={summary.generatedAt}
      initialItems={summary.initialItems}
    />
  );
}
