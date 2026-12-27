import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { JourneyClient, type JourneyDocStats } from "@/components/journey/JourneyClient";
import { getAllTopicAtlasItems } from "@/lib/gh2-docs-server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "GH1 → GH2 · The Rhino 9 Grasshopper 2 Companion",
  },
  description:
    "A tactile 5-minute unlearning journey for experienced Grasshopper 1 users moving to Rhino 9 Grasshopper 2: atomic Pears, # meta keys, 13 Pin Modifiers, 3D Display Rules, and live sandbox.",
  alternates: {
    canonical: "/",
  },
};

function loadStats(): JourneyDocStats {
  const docsPath = path.join(process.cwd(), "data", "gh2-docs.json");
  const rosettaPath = path.join(process.cwd(), "public", "data", "rosetta-stone.json");

  let topics = 0;
  let specs = 0;
  let terms = 0;
  let total = 0;
  let rosetta = 0;

  if (fs.existsSync(docsPath)) {
    const parsed = JSON.parse(fs.readFileSync(docsPath, "utf8")) as {
      counts?: { topic?: number; spec?: number; term?: number };
      total?: number;
    };
    topics = parsed.counts?.topic ?? 0;
    specs = parsed.counts?.spec ?? 0;
    terms = parsed.counts?.term ?? 0;
    total = parsed.total ?? 0;
  }

  if (fs.existsSync(rosettaPath)) {
    const parsedRosetta = JSON.parse(fs.readFileSync(rosettaPath, "utf8")) as unknown[];
    rosetta = Array.isArray(parsedRosetta) ? parsedRosetta.length : 0;
  }

  return { topics, specs, terms, total, rosetta };
}

export default function HomePage() {
  const stats = loadStats();
  const topics = getAllTopicAtlasItems();
  return <JourneyClient stats={stats} topics={topics} />;
}
