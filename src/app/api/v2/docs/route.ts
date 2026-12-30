import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

export interface V2DocItem {
  id: string;
  category: "topic" | "spec" | "term";
  slug: string;
  title: string;
  url: string;
  summary: string;
  headings: string[];
  body: string;
}

export interface V2RosettaItem {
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

interface ShiftMappingConfig {
  shiftId: number;
  key: string;
  topicSlugs: string[];
  rosettaIds: string[];
  termKeywords: RegExp;
  specKeywords: RegExp;
}

const SHIFT_MAPPINGS: Record<number, ShiftMappingConfig> = {
  1: {
    shiftId: 1,
    key: "pears",
    topicSlugs: [
      "metadata",
      "xmetanameconversions",
      "topologicalfaults",
      "xpoint2conversions",
      "xpoint3conversions",
      "xpointnconversions",
      "xplaneconversions",
      "xcurveconversions",
      "xbrepconversions",
      "xmeshconversions",
      "xsubdconversions",
      "xsurfaceconversions",
    ],
    rosettaIds: [
      "rosetta-01",
      "rosetta-02",
      "rosetta-03",
      "rosetta-04",
      "rosetta-05",
      "rosetta-06",
      "rosetta-07",
    ],
    termKeywords:
      /\b(pear|twig|site|tree|meta\s?data|null|twigonometry|path|branch|bake|index|data\s?tree)\b/i,
    specKeywords:
      /\b(meta\s?data|pear|twig|site|dispatch meta|dot from meta|assign meta|extract meta|harvest meta|bake|null)\b/i,
  },
  2: {
    shiftId: 2,
    key: "pins",
    topicSlugs: [
      "xbooleanconversions",
      "xlineconversions",
      "xpolylineconversions",
      "xarcconversions",
      "xcircleconversions",
      "xcurvelocusconversions",
      "xsurfacelocusconversions",
      "xregionconversions",
    ],
    rosettaIds: [
      "rosetta-08",
      "rosetta-09",
      "rosetta-10",
      "rosetta-11",
      "rosetta-12",
      "rosetta-13",
    ],
    termKeywords:
      /\b(parameter|pin|modifier|flatten|graft|simplify|reverse|cull|clean|domain|unit\s?vector|normalize|normalise|sort|jitter|distinct|trim|shift|floating-parameter)\b/i,
    specKeywords:
      /\b(clean|remove null|remove empty|reverse|cull|simplify|flatten|graft|trim tree|sort|jitter|distinct|shift|unitise|normalise|reparameteri)/i,
  },
  3: {
    shiftId: 3,
    key: "types",
    topicSlugs: [
      "xangleconversions",
      "xcolourconversions",
      "xcolourrgbconversions",
      "xdurationconversions",
      "xunitsystemconversions",
      "unitsystempin",
      "absolutetolerancepin",
      "angulartolerancepin",
      "relativetolerancepin",
      "binwidthpin",
      "xnumberconversions",
      "xintegerconversions",
      "xcomplexnumberconversions",
      "xintervalconversions",
      "xfunctionconversions",
      "xfieldconversions",
      "xcdistributionconversions",
      "xddistributionconversions",
      "xrandomconversions",
      "xvectorconversions",
      "xtransformationconversions",
      "xgraphconversions",
      "xboxconversions",
      "xcageconversions",
      "xrectangleconversions",
      "xsphereconversions",
      "xtriangleconversions",
      "xtubeconversions",
    ],
    rosettaIds: ["rosetta-24", "rosetta-31", "rosetta-32"],
    termKeywords:
      /\b(angle|colour|color|duration|unit|tolerance|field|scalar\s?field|vector\s?field|noise\s?field|clipping\s?field|operator\s?field|distribution|function|complex|interval|vector|radian|degree|math)\b/i,
    specKeywords:
      /\b(angle|radian|degree|field|vector field|scalar field|distribution|univariate|colour|color|duration|unit system|tolerance|graph|isovist|physics)\b/i,
  },
  4: {
    shiftId: 4,
    key: "globals",
    topicSlugs: ["looprepeatpin"],
    rosettaIds: ["rosetta-18", "rosetta-19"],
    termKeywords:
      /\b(shout|listen|global|loop|for-loop|for-each-loop|while-loop|recursion|cluster|relay|wire|iteration|file)\b/i,
    specKeywords:
      /\b(shout|listen|loop\s?iteration|loop\s?break|loop\s?repeat|loop|cluster|read\s?file|import|3dm|global)\b/i,
  },
  5: {
    shiftId: 5,
    key: "display",
    topicSlugs: [
      "viewportdisplay",
      "displayrulesyntax",
      "displaygradientpin",
      "sceneseasonpin",
      "scenestylepin",
      "xgradientconversions",
      "xtextdotconversions",
    ],
    rosettaIds: ["rosetta-14", "rosetta-15", "rosetta-16", "rosetta-17"],
    termKeywords:
      /\b(display|viewport|preview|material|gradient|colour|color|stroke|dash|tint|shader|render|lighting|swatch|edge)\b/i,
    specKeywords:
      /\b(display|preview|gradient|swatch|material|colour|color|stroke|tint|light|mesh\s?colour|dot|tag)\b/i,
  },
  6: {
    shiftId: 6,
    key: "async",
    topicSlugs: ["runtimecomplexity"],
    rosettaIds: ["rosetta-25"],
    termKeywords:
      /\b(asynchronous|multithreading|thread|parallel|immutable|immutability|complexity|algorithm|runtime|solver|cancel|performance|profiler|cache)\b/i,
    specKeywords:
      /\b(profiler|stopwatch|timer|clock|benchmark|inspect|analyse|analyze|check|status|diagnostic|complexity)\b/i,
  },
  7: {
    shiftId: 7,
    key: "constraints",
    topicSlugs: [
      "constraintsystems",
      "constraintgeometry",
      "constraintrules",
      "constraintinputs",
      "constraintoutputs",
      "degreesoffreedom",
    ],
    rosettaIds: ["rosetta-20"],
    termKeywords:
      /\b(constraint|freedom|dof|tangent|coincident|concentric|collinear|parallel|perpendicular|sketch|bend|arc|anchor|guide|fixed)\b/i,
    specKeywords:
      /\b(constraint|sketch|coincident|tangent|concentric|collinear|parallel|perpendicular|angle constraint|length constraint|fixed point)\b/i,
  },
  8: {
    shiftId: 8,
    key: "interop",
    topicSlugs: [
      "linguisticculturepin",
      "xlanguageconversions",
      "xtextconversions",
    ],
    rosettaIds: [
      "rosetta-21",
      "rosetta-22",
      "rosetta-23",
      "rosetta-29",
      "rosetta-30",
    ],
    termKeywords:
      /\b(canvas|glossary|gha|ghz|ghdata|widget|panel|zoom|document|interface|ui|plugin|legacy|help|example|compatibility|slider|input)\b/i,
    specKeywords:
      /\b(ghdata|panel|text input|value|slider|toggle|button|import|export|read|write|rhino|document|file|serialize)\b/i,
  },
};

const SCRIPTING_EXCLUDE_RE = /\b(c#|csharp|python|ironpython|runscript|sdk-mode|script-mode)\b/i;

let cachedDocs: V2DocItem[] | null = null;
let cachedDocsBySlug: Map<string, V2DocItem> | null = null;
let cachedRosetta: V2RosettaItem[] | null = null;

function loadDataOnce(): {
  docs: V2DocItem[];
  topicsBySlug: Map<string, V2DocItem>;
  rosetta: V2RosettaItem[];
} {
  if (cachedDocs && cachedDocsBySlug && cachedRosetta) {
    return {
      docs: cachedDocs,
      topicsBySlug: cachedDocsBySlug,
      rosetta: cachedRosetta,
    };
  }

  const docsPath = path.join(process.cwd(), "data", "gh2-docs.json");
  const rosettaPath = path.join(
    process.cwd(),
    "data",
    "rosetta-stone-seed.json"
  );

  const docsRaw = fs.existsSync(docsPath)
    ? (JSON.parse(fs.readFileSync(docsPath, "utf8")) as { docs?: V2DocItem[] })
    : { docs: [] };

  const rosettaRaw = fs.existsSync(rosettaPath)
    ? (JSON.parse(fs.readFileSync(rosettaPath, "utf8")) as V2RosettaItem[])
    : [];

  cachedDocs = (docsRaw.docs ?? []).filter(
    (d) => !SCRIPTING_EXCLUDE_RE.test(d.title)
  );
  cachedDocsBySlug = new Map<string, V2DocItem>();
  for (const d of cachedDocs) {
    if (d.category === "topic") {
      cachedDocsBySlug.set(d.slug.toLowerCase(), d);
    }
  }
  cachedRosetta = rosettaRaw.filter((r) => r.category !== "Scripting");

  return {
    docs: cachedDocs,
    topicsBySlug: cachedDocsBySlug,
    rosetta: cachedRosetta,
  };
}

function serializeDoc(d: V2DocItem, bodyLimit = 2200) {
  return {
    id: d.id,
    category: d.category,
    slug: d.slug,
    title: d.title,
    url: d.url,
    summary: d.summary,
    headings: d.headings ?? [],
    body: (d.body ?? "").slice(0, bodyLimit),
  };
}

export async function GET(req: NextRequest) {
  try {
    const { docs, topicsBySlug, rosetta } = loadDataOnce();
    const { searchParams } = new URL(req.url);

    // Optional summary mode returning exact topic/rosetta counts for all 8 shifts
    if (searchParams.get("summary") === "1") {
      const summary = Object.values(SHIFT_MAPPINGS).map((cfg) => ({
        shiftId: cfg.shiftId,
        key: cfg.key,
        topicCount: cfg.topicSlugs.filter((s) => topicsBySlug.has(s)).length,
        rosettaCount: cfg.rosettaIds.filter((id) =>
          rosetta.some((r) => r.id === id)
        ).length,
      }));
      return NextResponse.json({ totalDocs: docs.length, shifts: summary });
    }

    const shiftParam = Number(searchParams.get("shift") ?? "1");
    const shiftId =
      Number.isInteger(shiftParam) && shiftParam >= 1 && shiftParam <= 8
        ? shiftParam
        : 1;
    const query = (searchParams.get("q") ?? "").trim().toLowerCase();

    const cfg = SHIFT_MAPPINGS[shiftId];

    // 1. Shift-curated items
    const shiftTopics = cfg.topicSlugs
      .map((slug) => topicsBySlug.get(slug))
      .filter((d): d is V2DocItem => Boolean(d));

    const shiftRosetta = cfg.rosettaIds
      .map((id) => rosetta.find((r) => r.id === id))
      .filter((r): r is V2RosettaItem => Boolean(r));

    const shiftTerms = docs
      .filter(
        (d) =>
          d.category === "term" &&
          (cfg.termKeywords.test(d.title) ||
            cfg.termKeywords.test(d.slug) ||
            cfg.termKeywords.test(d.summary))
      )
      .slice(0, 32);

    const shiftSpecs = docs
      .filter(
        (d) =>
          d.category === "spec" &&
          (cfg.specKeywords.test(d.title) || cfg.specKeywords.test(d.summary))
      )
      .slice(0, 24);

    // 2. If search query ?q= is provided, search across the shift first, then all 2,031 docs
    if (query.length > 0) {
      const tokens = query.split(/\s+/).filter((t) => t.length >= 2);
      const matchesQuery = (text: string) => {
        const lower = text.toLowerCase();
        if (lower.includes(query)) return true;
        return tokens.length > 0 && tokens.every((t) => lower.includes(t));
      };

      const scoreDoc = (d: V2DocItem, inShift: boolean) => {
        let score = inShift ? 10 : 0;
        const t = d.title.toLowerCase();
        const s = d.summary.toLowerCase();
        if (t === query) score += 20;
        else if (t.includes(query)) score += 12;
        if (s.includes(query)) score += 5;
        if (d.category === "topic") score += 4;
        return score;
      };

      const shiftTopicSet = new Set(cfg.topicSlugs);
      const matchedDocs = docs
        .filter((d) =>
          matchesQuery(
            `${d.title} ${d.slug} ${d.summary} ${(d.headings ?? []).join(" ")} ${d.body.slice(0, 1400)}`
          )
        )
        .sort(
          (a, b) =>
            scoreDoc(b, shiftTopicSet.has(b.slug)) -
            scoreDoc(a, shiftTopicSet.has(a.slug))
        );

      const qTopics = matchedDocs
        .filter((d) => d.category === "topic")
        .slice(0, 20)
        .map((d) => serializeDoc(d, 2600));
      const qTerms = matchedDocs
        .filter((d) => d.category === "term")
        .slice(0, 24)
        .map((d) => serializeDoc(d, 1200));
      const qSpecs = matchedDocs
        .filter((d) => d.category === "spec")
        .slice(0, 32)
        .map((d) => serializeDoc(d, 1200));
      const qRosetta = rosetta.filter((r) =>
        matchesQuery(`${r.gh1} ${r.gh2} ${r.equation} ${r.why} ${r.category}`)
      );

      return NextResponse.json({
        shiftId,
        shiftKey: cfg.key,
        query,
        counts: {
          topics: qTopics.length,
          rosetta: qRosetta.length,
          terms: qTerms.length,
          specs: qSpecs.length,
        },
        topics: qTopics,
        rosetta: qRosetta,
        terms: qTerms,
        specs: qSpecs,
      });
    }

    return NextResponse.json({
      shiftId,
      shiftKey: cfg.key,
      query: "",
      counts: {
        topics: shiftTopics.length,
        rosetta: shiftRosetta.length,
        terms: shiftTerms.length,
        specs: shiftSpecs.length,
      },
      topics: shiftTopics.map((d) => serializeDoc(d, 2600)),
      rosetta: shiftRosetta,
      terms: shiftTerms.map((d) => serializeDoc(d, 1200)),
      specs: shiftSpecs.map((d) => serializeDoc(d, 1200)),
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to load GH2 docs";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
