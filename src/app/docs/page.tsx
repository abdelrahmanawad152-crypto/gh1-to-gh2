import { getDocsSummary } from "@/lib/gh2-docs-server";
import { DocsBrowserClient } from "@/components/docs/DocsBrowserClient";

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
