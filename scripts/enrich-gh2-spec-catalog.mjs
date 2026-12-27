#!/usr/bin/env node
/**
 * Enriches all 1,431 `spec` items inside public/data/gh2-search-index.json
 * with exact Grasshopper 2 Ribbon Tab (`tab`), Subcategory (`sub`),
 * and parsed Input/Output parameters (`ins`, `outs`) from data/gh2-docs.json.
 */

import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const docsPath = path.join(root, "data", "gh2-docs.json");
const indexPath = path.join(root, "public", "data", "gh2-search-index.json");

const docsData = JSON.parse(fs.readFileSync(docsPath, "utf8"));
const indexData = JSON.parse(fs.readFileSync(indexPath, "utf8"));

const fullSpecOrder = new Map();
const fullById = new Map();

let specSeq = 0;
for (const doc of docsData.docs) {
  fullById.set(doc.id, doc);
  if (doc.category === "spec") {
    fullSpecOrder.set(doc.id, specSeq);
    specSeq += 1;
  }
}

function cleanPinDesc(raw) {
  const collapsed = String(raw || "").replace(/\s+/g, " ").trim();
  if (!collapsed) return "";
  const firstSent = collapsed.match(/^(.{12,}?[.!?])(?:\s|$)/);
  const candidate = firstSent ? firstSent[1] : collapsed;
  if (candidate.length <= 96) return candidate;
  return candidate.slice(0, 93).trimEnd() + "...";
}

function parseSpecPins(body) {
  const lines = String(body || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let mode = null;
  const ins = [];
  const outs = [];

  for (const line of lines) {
    if (/^Input parameters:?$/i.test(line)) {
      mode = "in";
      continue;
    }
    if (/^Output parameters:?$/i.test(line)) {
      mode = "out";
      continue;
    }
    if (!mode) continue;

    const match = line.match(/^([^\s→]{1,8})\s*→\s*(.+)$/);
    if (!match) continue;

    const code = match[1].trim();
    const desc = cleanPinDesc(match[2]);
    if (!code || /^\d+$/.test(code) || /^(true|false)$/i.test(code)) {
      continue;
    }

    const target = mode === "in" ? ins : outs;
    if (!target.some(([existing]) => existing === code)) {
      target.push([code, desc]);
    }
  }

  return { ins: ins.slice(0, 8), outs: outs.slice(0, 8) };
}

function classifySpec(idx, title, summary) {
  const t = title.toLowerCase();
  const s = (summary || "").toLowerCase();

  // 1. Flow (Wireless, Looping, Routing & Constraints)
  if (/^(shout|listen|relay|jump)$/i.test(title)) {
    return { tab: "Flow", sub: "Wireless" };
  }
  if (/^(loop repeat|loop break|loop iteration|timer|data recorder)$/i.test(title)) {
    return { tab: "Flow", sub: "Looping" };
  }
  if (
    /^(constraint system|constraint equations|cherry picker|select stream)$/i.test(title) ||
    /^(gate|stream)\b/i.test(t)
  ) {
    return { tab: "Flow", sub: "Routing & Constraints" };
  }

  // 2. Meta (Assign, Harvest, Inspect)
  if (
    (idx >= 265 && idx <= 305) ||
    /\bmeta\b/i.test(t) ||
    /^assign (display|physics|rhino)·/i.test(t) ||
    /^display·colour from gradient$/i.test(t)
  ) {
    if (
      /^(assign|create meta|bulk assign|dispatch meta)/i.test(t) ||
      t === "display properties" ||
      t === "display·colour from gradient"
    ) {
      return { tab: "Meta", sub: "Assign" };
    }
    if (
      /^(extract|harvest|merge meta|explode meta|siphon|remove meta|meta from|meta name)/i.test(
        t
      )
    ) {
      return { tab: "Meta", sub: "Harvest" };
    }
    return { tab: "Meta", sub: "Inspect" };
  }

  // 3. Intersect / Region / Isovist block (469..546) distributed accurately
  if (idx >= 469 && idx <= 546) {
    if (idx >= 539 || t.startsWith("isovist")) {
      return { tab: "Vector", sub: "Point, Grid & Isovist" };
    }
    if (
      idx === 481 ||
      (idx >= 482 && idx <= 487) ||
      idx === 498 ||
      (idx >= 500 && idx <= 505) ||
      t.includes("mesh")
    ) {
      return { tab: "Mesh", sub: "Boolean & Intersect" };
    }
    if (
      t.includes("curve") ||
      t.includes("arc") ||
      t.includes("line") ||
      t.includes("region") ||
      idx === 489 ||
      idx === 499 ||
      (idx >= 506 && idx <= 538)
    ) {
      return { tab: "Curve", sub: "Intersect & Region" };
    }
    return { tab: "Surface", sub: "Intersect" };
  }

  // 4. Curve (0..213)
  if (idx >= 0 && idx <= 213) {
    if (idx <= 43) return { tab: "Curve", sub: "Analysis" };
    if (idx <= 87) return { tab: "Curve", sub: "Primitive" };
    if (idx <= 114) return { tab: "Curve", sub: "Division" };
    if (idx <= 175) return { tab: "Curve", sub: "Freeform" };
    return { tab: "Curve", sub: "Polygon" };
  }

  // 5. Sets (214..264, 306..370, 372, 1132..1168)
  if (idx >= 214 && idx <= 264) {
    return idx <= 238
      ? { tab: "Sets", sub: "Sequence & Cull" }
      : { tab: "Sets", sub: "List" };
  }
  if ((idx >= 306 && idx <= 370) || idx === 372) {
    if (idx <= 339) return { tab: "Sets", sub: "Order & Sets" };
    return { tab: "Sets", sub: "Tree" };
  }
  if (idx >= 1132 && idx <= 1168 && idx !== 1133) {
    return { tab: "Sets", sub: "Text" };
  }

  // 6. Display (371, 373..468)
  if (idx === 371 || (idx >= 373 && idx <= 468)) {
    if (idx <= 388) return { tab: "Display", sub: "Graphs & Scene" };
    if (idx <= 434) return { tab: "Display", sub: "Colour & Gradient" };
    if (idx <= 460) return { tab: "Display", sub: "Viewport & Sun" };
    return { tab: "Display", sub: "Annotation & Dots" };
  }

  // 7. Maths (547..746, plus 1305..1330 Interval math)
  if ((idx >= 547 && idx <= 746) || (idx >= 1305 && idx <= 1330)) {
    if (idx >= 644 && idx <= 650) {
      return { tab: "Maths", sub: "Script & Expr" };
    }
    if (idx >= 547 && idx <= 595) {
      return { tab: "Maths", sub: "Functions & Complex" };
    }
    if (idx >= 596 && idx <= 665) {
      return { tab: "Maths", sub: "Operators & Range" };
    }
    if (idx >= 666 && idx <= 730) {
      return { tab: "Maths", sub: "Distributions" };
    }
    return { tab: "Maths", sub: "Trig & Domain" };
  }

  // 8. Mesh (747..865)
  if (idx >= 747 && idx <= 865) {
    if (idx <= 771) return { tab: "Mesh", sub: "Construct" };
    if (idx <= 799) return { tab: "Mesh", sub: "Mesh.Graph" };
    if (idx <= 828) return { tab: "Mesh", sub: "Modify" };
    return { tab: "Mesh", sub: "Primitive & Topology" };
  }

  // 9. Params (866..972)
  if (idx >= 866 && idx <= 972) {
    if (
      (idx >= 902 && idx <= 923 && idx !== 905) ||
      /^(slider|value|text input|panel|toggle|button|value list)$/i.test(title) ||
      /(picker|editor|sampler|swatch|mapper|numberline|protractor)/i.test(t)
    ) {
      return { tab: "Params", sub: "Input" };
    }
    if ((idx >= 877 && idx <= 901) || idx === 905) {
      return { tab: "Params", sub: "Geometry" };
    }
    if ((idx >= 866 && idx <= 876) || (idx >= 924 && idx <= 933)) {
      return { tab: "Params", sub: "Primitive" };
    }
    return { tab: "Params", sub: "Util & Rhino IO" };
  }

  // 10. Surface (973..1133)
  if (idx >= 973 && idx <= 1133) {
    if ((idx >= 973 && idx <= 989) || (idx >= 1060 && idx <= 1105)) {
      return { tab: "Surface", sub: "Primitive & Box" };
    }
    if ((idx >= 990 && idx <= 1018) || idx >= 1120) {
      return { tab: "Surface", sub: "Analysis" };
    }
    return { tab: "Surface", sub: "Freeform & SubD" };
  }

  // 11. Transform (1169..1257)
  if (idx >= 1169 && idx <= 1257) {
    if (idx === 1169 || idx === 1170 || (idx >= 1190 && idx <= 1224)) {
      return { tab: "Transform", sub: "Morph & Deform" };
    }
    return { tab: "Transform", sub: "Affine & Euclidean" };
  }

  // 12. Vector (1258..1430)
  if (idx >= 1258) {
    if (idx <= 1304 || s.includes("vector field") || t.includes("field")) {
      return { tab: "Vector", sub: "Field" };
    }
    if (idx >= 1331 && idx <= 1360) {
      return { tab: "Vector", sub: "Plane" };
    }
    if (idx >= 1361 && idx <= 1415) {
      return { tab: "Vector", sub: "Point, Grid & Isovist" };
    }
    return { tab: "Vector", sub: "Vector" };
  }

  return { tab: "Params", sub: "Util & Rhino IO" };
}

let enrichedSpecs = 0;
let withParsedPins = 0;
const tabCounts = {};

indexData.items = indexData.items.map((item) => {
  if (item.category !== "spec") return item;

  const fullDoc = fullById.get(item.id);
  const specIdx = fullSpecOrder.get(item.id) ?? 0;
  const { tab, sub } = classifySpec(specIdx, item.title, item.summary);
  const { ins, outs } = parseSpecPins(fullDoc?.body ?? item.snippet ?? "");

  enrichedSpecs += 1;
  if (ins.length > 0 || outs.length > 0) withParsedPins += 1;
  tabCounts[tab] = (tabCounts[tab] || 0) + 1;

  return {
    ...item,
    tab,
    sub,
    ins,
    outs,
  };
});

fs.writeFileSync(indexPath, JSON.stringify(indexData), "utf8");

console.log(`Enriched ${enrichedSpecs} official GH2 specs (${withParsedPins} with parsed pins).`);
console.log("Tab breakdown:", tabCounts);
