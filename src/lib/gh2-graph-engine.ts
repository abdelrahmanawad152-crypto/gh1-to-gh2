import {
  DEFAULT_PAVILION_PARAMS,
  DISPLAY_RULE_PRESETS,
  evaluateDisplayRules,
  type PavilionParams,
  type PearUserData,
} from "./display-rules";

export type PinDataType = "number" | "text" | "pear" | "any";

export type PinModifierId =
  | "remove-nulls"
  | "remove-empty"
  | "flatten"
  | "graft"
  | "reverse"
  | "sort"
  | "cull-odd";

export interface PinModifierSpec {
  id: PinModifierId;
  order: number;
  label: string;
  shortTag: string;
  color: string;
  hint: string;
}

export const PIN_MODIFIER_ORDER: PinModifierSpec[] = [
  {
    id: "remove-nulls",
    order: 1,
    label: "Remove Nulls",
    shortTag: "Null",
    color: "#059669",
    hint: "Strips null Pears before Remove Empty checks",
  },
  {
    id: "remove-empty",
    order: 2,
    label: "Remove Empty",
    shortTag: "Empty",
    color: "#10B981",
    hint: "Drops empty {} twigs after Null removal",
  },
  {
    id: "flatten",
    order: 3,
    label: "Flatten",
    shortTag: "Flat",
    color: "#0284C7",
    hint: "Collapses all twigs into single branch {0}",
  },
  {
    id: "graft",
    order: 4,
    label: "Graft",
    shortTag: "Graft",
    color: "#7C3AED",
    hint: "Promotes each Pear into its own {path;i}[0] twig",
  },
  {
    id: "reverse",
    order: 5,
    label: "Reverse",
    shortTag: "Rev",
    color: "#D97706",
    hint: "Inverts Pear order & pavilion louver/twist chirality",
  },
  {
    id: "sort",
    order: 6,
    label: "Sort",
    shortTag: "Sort",
    color: "#EA580C",
    hint: "Orders Pears deterministically by Solar.Kw",
  },
  {
    id: "cull-odd",
    order: 7,
    label: "Cull Odd",
    shortTag: "Odd",
    color: "#DC2626",
    hint: "Removes every odd-indexed louver Pear in each twig",
  },
];

export type GH2RibbonTab = "Params" | "Transform" | "Meta" | "Display" | "Flow";

export type GH2NodeKind =
  | "number-slider"
  | "value"
  | "panel"
  | "tower-gen"
  | "assign-meta"
  | "extract-meta"
  | "dispatch-meta"
  | "display-rule"
  | "dot-from-meta"
  | "shout"
  | "listen";

export interface GH2PinDef {
  id: string;
  label: string;
  type: PinDataType;
  dir: "in" | "out";
}

export interface GH2ComponentSpec {
  kind: GH2NodeKind;
  name: string;
  category: GH2RibbonTab;
  description: string;
  inputs: GH2PinDef[];
  outputs: GH2PinDef[];
  defaultWidth: number;
}

export const GH2_COMPONENT_SPECS: Record<GH2NodeKind, GH2ComponentSpec> = {
  "number-slider": {
    kind: "number-slider",
    name: "Number Slider",
    category: "Params",
    description: "Numeric range driver for pavilion parameters",
    inputs: [],
    outputs: [{ id: "num", label: "N", type: "number", dir: "out" }],
    defaultWidth: 174,
  },
  value: {
    kind: "value",
    name: "Value",
    category: "Params",
    description: "Strongly-typed persistent numeric or text literal",
    inputs: [],
    outputs: [{ id: "val", label: "V", type: "any", dir: "out" }],
    defaultWidth: 184,
  },
  panel: {
    kind: "panel",
    name: "Panel",
    category: "Params",
    description: "Read-only Pear & twig inspector stream",
    inputs: [{ id: "data", label: "In", type: "any", dir: "in" }],
    outputs: [{ id: "out", label: "Out", type: "any", dir: "out" }],
    defaultWidth: 224,
  },
  "tower-gen": {
    kind: "tower-gen",
    name: "Tower Generator",
    category: "Transform",
    description: "Synthesizes parametric limestone slabs & cedar louvers",
    inputs: [
      { id: "floors", label: "Floors", type: "number", dir: "in" },
      { id: "twist", label: "Twist°", type: "number", dir: "in" },
      { id: "taper", label: "Taper", type: "number", dir: "in" },
      { id: "louvers", label: "Louvers", type: "number", dir: "in" },
    ],
    outputs: [{ id: "geo", label: "Pears", type: "pear", dir: "out" }],
    defaultWidth: 216,
  },
  "assign-meta": {
    kind: "assign-meta",
    name: "Assign Meta",
    category: "Meta",
    description: "Attaches Word.Casing metadata onto atomic Pears",
    inputs: [
      { id: "geo", label: "Pears", type: "pear", dir: "in" },
      { id: "key", label: "Key", type: "text", dir: "in" },
      { id: "val", label: "Val", type: "any", dir: "in" },
    ],
    outputs: [{ id: "pears", label: "Pears", type: "pear", dir: "out" }],
    defaultWidth: 216,
  },
  "extract-meta": {
    kind: "extract-meta",
    name: "Extract Meta",
    category: "Meta",
    description: "Harvests values for a metadata key out of Pears",
    inputs: [{ id: "pears", label: "Pears", type: "pear", dir: "in" }],
    outputs: [
      { id: "vals", label: "Vals", type: "any", dir: "out" },
      { id: "pears", label: "Pears", type: "pear", dir: "out" },
    ],
    defaultWidth: 216,
  },
  "dispatch-meta": {
    kind: "dispatch-meta",
    name: "Dispatch Meta",
    category: "Meta",
    description: "Routes Pears into Match (A) vs Rest (B) streams by rule",
    inputs: [{ id: "pears", label: "Pears", type: "pear", dir: "in" }],
    outputs: [
      { id: "match", label: "Match", type: "pear", dir: "out" },
      { id: "rest", label: "Rest", type: "pear", dir: "out" },
    ],
    defaultWidth: 222,
  },
  "display-rule": {
    kind: "display-rule",
    name: "Display Rule",
    category: "Display",
    description: "Live top-to-bottom Tint / Hide / Show / Stroke shader",
    inputs: [
      { id: "pears", label: "Pears", type: "pear", dir: "in" },
      { id: "rule", label: "Rule", type: "text", dir: "in" },
    ],
    outputs: [{ id: "out", label: "Viewport", type: "pear", dir: "out" }],
    defaultWidth: 242,
  },
  "dot-from-meta": {
    kind: "dot-from-meta",
    name: "Dot From Meta",
    category: "Display",
    description: "Draws live 3D Rhino annotation dots from Pear Meta",
    inputs: [{ id: "pears", label: "Pears", type: "pear", dir: "in" }],
    outputs: [{ id: "dots", label: "Dots", type: "pear", dir: "out" }],
    defaultWidth: 218,
  },
  shout: {
    kind: "shout",
    name: "Shout",
    category: "Flow",
    description: "Broadcasts Pears globally without physical wires",
    inputs: [{ id: "in", label: "Data", type: "any", dir: "in" }],
    outputs: [{ id: "ch", label: "Signal", type: "any", dir: "out" }],
    defaultWidth: 194,
  },
  listen: {
    kind: "listen",
    name: "Listen",
    category: "Flow",
    description: "Receives wireless Shout stream by channel name",
    inputs: [],
    outputs: [{ id: "out", label: "Data", type: "any", dir: "out" }],
    defaultWidth: 194,
  },
};

export const GH2_RIBBON_TABS: { tab: GH2RibbonTab; kinds: GH2NodeKind[] }[] = [
  { tab: "Params", kinds: ["number-slider", "value", "panel"] },
  { tab: "Transform", kinds: ["tower-gen"] },
  { tab: "Meta", kinds: ["assign-meta", "extract-meta", "dispatch-meta"] },
  { tab: "Display", kinds: ["display-rule", "dot-from-meta"] },
  { tab: "Flow", kinds: ["shout", "listen"] },
];

export interface GH2NodeConfig {
  // Number Slider
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  // Value
  textValue?: string;
  // Assign Meta
  metaKey?: string;
  metaVal?: string;
  overrideMode?: "strong" | "weak";
  // Extract / Dot
  inspectKey?: string;
  // Dispatch Meta
  dispatchPreset?: "high-solar" | "low-solar" | "upper-floors" | "lower-floors";
  // Display Rule
  ruleText?: string;
  // Shout / Listen
  channel?: string;
}

export interface GH2Node {
  id: string;
  kind: GH2NodeKind;
  label: string;
  x: number;
  y: number;
  config: GH2NodeConfig;
  pinModifiers: Record<string, PinModifierId[]>;
}

export interface GH2Wire {
  id: string;
  fromNodeId: string;
  fromPinId: string;
  toNodeId: string;
  toPinId: string;
}

export interface PearTwigItem {
  pear: PearUserData | null;
}

export interface PearTwig {
  path: string;
  items: PearTwigItem[];
}

export interface WirelessLink {
  shoutNodeId: string;
  listenNodeId: string;
  channel: string;
  active: boolean;
}

export interface NodeEvalResult {
  nodeId: string;
  outputs: Record<string, unknown>;
  outputTwigCounts: Record<string, number>;
  twigs: PearTwig[];
  pearCount: number;
  twigCount: number;
  samplePears: { site: string; pear: PearUserData | null }[];
  scalarPreview?: string;
  warning?: string;
  appliedModifiers: PinModifierId[];
}

export interface GraphSolveResult {
  nodeResults: Record<string, NodeEvalResult>;
  wirelessLinks: WirelessLink[];
  viewportScene: {
    params: PavilionParams;
    displayRules: string;
  };
  solveTimeMs: number;
  hasCycle: boolean;
  missionState: {
    m1PinModifiers: boolean;
    m2DisplayRule: boolean;
    m3WirelessShout: boolean;
  };
}

export function arePinTypesCompatible(
  fromType: PinDataType,
  toType: PinDataType
): boolean {
  if (fromType === "any" || toType === "any") return true;
  if (fromType === toType) return true;
  if (fromType === "number" && toType === "text") return true;
  return false;
}

export function sortPinModifiers(mods: PinModifierId[]): PinModifierSpec[] {
  const set = new Set(mods);
  return PIN_MODIFIER_ORDER.filter((m) => set.has(m.id));
}

export function createInitialGH2Graph(): { nodes: GH2Node[]; wires: GH2Wire[] } {
  const nodes: GH2Node[] = [
    {
      id: "n-floors",
      kind: "number-slider",
      label: "Floors",
      x: 16,
      y: 16,
      config: { value: DEFAULT_PAVILION_PARAMS.floors, min: 4, max: 13, step: 1, unit: "" },
      pinModifiers: {},
    },
    {
      id: "n-twist",
      kind: "number-slider",
      label: "Twist",
      x: 16,
      y: 106,
      config: { value: DEFAULT_PAVILION_PARAMS.twistDeg, min: 0, max: 110, step: 1, unit: "°" },
      pinModifiers: {},
    },
    {
      id: "n-taper",
      kind: "number-slider",
      label: "Taper",
      x: 16,
      y: 196,
      config: { value: DEFAULT_PAVILION_PARAMS.taper, min: 0.55, max: 1.05, step: 0.01, unit: "" },
      pinModifiers: {},
    },
    {
      id: "n-louvers",
      kind: "number-slider",
      label: "Louvers",
      x: 16,
      y: 286,
      config: { value: DEFAULT_PAVILION_PARAMS.louversPerFloor, min: 6, max: 26, step: 1, unit: "" },
      pinModifiers: {},
    },
    {
      id: "n-tower",
      kind: "tower-gen",
      label: "Tower Generator",
      x: 222,
      y: 84,
      config: {},
      pinModifiers: {},
    },
    {
      id: "n-meta",
      kind: "assign-meta",
      label: "Assign Meta",
      x: 472,
      y: 74,
      config: {
        metaKey: "Building.Zone",
        metaVal: "Pavilion.A",
        overrideMode: "strong",
      },
      pinModifiers: {
        "in:geo": ["remove-nulls"],
      },
    },
    {
      id: "n-rules",
      kind: "display-rule",
      label: "Display Rule",
      x: 724,
      y: 66,
      config: {
        ruleText: DISPLAY_RULE_PRESETS[0].rules,
      },
      pinModifiers: {},
    },
  ];

  const wires: GH2Wire[] = [
    { id: "w-1", fromNodeId: "n-floors", fromPinId: "num", toNodeId: "n-tower", toPinId: "floors" },
    { id: "w-2", fromNodeId: "n-twist", fromPinId: "num", toNodeId: "n-tower", toPinId: "twist" },
    { id: "w-3", fromNodeId: "n-taper", fromPinId: "num", toNodeId: "n-tower", toPinId: "taper" },
    { id: "w-4", fromNodeId: "n-louvers", fromPinId: "num", toNodeId: "n-tower", toPinId: "louvers" },
    { id: "w-5", fromNodeId: "n-tower", fromPinId: "geo", toNodeId: "n-meta", toPinId: "geo" },
    { id: "w-6", fromNodeId: "n-meta", fromPinId: "pears", toNodeId: "n-rules", toPinId: "pears" },
  ];

  return { nodes, wires };
}

interface PearPayload {
  kind: "pear-tree";
  twigs: PearTwig[];
  params: PavilionParams;
}

function isPearPayload(val: unknown): val is PearPayload {
  return Boolean(
    val &&
      typeof val === "object" &&
      (val as { kind?: string }).kind === "pear-tree" &&
      Array.isArray((val as { twigs?: unknown[] }).twigs)
  );
}

function cloneTwigs(twigs: PearTwig[]): PearTwig[] {
  return twigs.map((t) => ({
    path: t.path,
    items: t.items.map((it) => ({
      pear: it.pear
        ? {
            ...it.pear,
            meta: { ...it.pear.meta },
          }
        : null,
    })),
  }));
}

export function applyPinModifiersToTree(
  rawTwigs: PearTwig[],
  mods: PinModifierId[]
): PearTwig[] {
  const ordered = sortPinModifiers(mods).map((m) => m.id);
  let twigs = cloneTwigs(rawTwigs);

  for (const mod of ordered) {
    if (mod === "remove-nulls") {
      twigs = twigs.map((b) => ({
        ...b,
        items: b.items.filter((it) => it.pear !== null),
      }));
    } else if (mod === "remove-empty") {
      twigs = twigs.filter((b) => b.items.length > 0);
    } else if (mod === "flatten") {
      const merged: PearTwigItem[] = [];
      let flatIdx = 0;
      for (const b of twigs) {
        for (const it of b.items) {
          if (it.pear) {
            it.pear.site = `{0}[${flatIdx}]`;
          }
          flatIdx += 1;
          merged.push(it);
        }
      }
      twigs = [{ path: "{0}", items: merged }];
    } else if (mod === "graft") {
      const grafted: PearTwig[] = [];
      for (const b of twigs) {
        const cleanPath = b.path.replace(/[{}]/g, "");
        if (b.items.length === 0) {
          grafted.push(b);
        } else {
          b.items.forEach((it, idx) => {
            const path = `{${cleanPath};${idx}}`;
            if (it.pear) {
              it.pear.site = `${path}[0]`;
            }
            grafted.push({ path, items: [it] });
          });
        }
      }
      twigs = grafted;
    } else if (mod === "reverse") {
      twigs = twigs.map((b) => ({
        ...b,
        items: [...b.items].reverse(),
      }));
    } else if (mod === "sort") {
      twigs = twigs.map((b) => ({
        ...b,
        items: [...b.items].sort((a, bItem) => {
          const sa = a.pear ? a.pear.meta["Solar.Radiation"] : 9999;
          const sb = bItem.pear ? bItem.pear.meta["Solar.Radiation"] : 9999;
          return sa - sb;
        }),
      }));
    } else if (mod === "cull-odd") {
      twigs = twigs.map((b) => ({
        ...b,
        items: b.items.filter((it, idx) => {
          if (!it.pear || it.pear.kind !== "louver") return true;
          return idx % 2 === 0;
        }),
      }));
    }
  }

  return twigs;
}

function synthesizePavilionTwigs(params: PavilionParams): PearTwig[] {
  const floors = Math.max(3, Math.min(14, Math.round(params.floors)));
  const louversPerFloor = Math.max(4, Math.min(28, Math.round(params.louversPerFloor)));
  const effectiveTwist = params.reverseTwist ? -params.twistDeg : params.twistDeg;
  const twigs: PearTwig[] = [];

  for (let f = 1; f <= floors; f++) {
    const t = (f - 1) / Math.max(1, floors - 1);
    const branchPath = `{0;${f - 1}}`;
    const items: PearTwigItem[] = [];

    const slabSolar = Math.round(46 + t * 44);
    const slabPear: PearUserData = {
      kind: "slab",
      name: `Limestone Slab ${String(f).padStart(2, "0")}`,
      site: `${branchPath}[0]`,
      valueType: "Pear<Brep>",
      meta: {
        "Building.Floor": f,
        "Solar.Radiation": slabSolar,
        "Solar.Kw": Number((slabSolar * 0.085).toFixed(1)),
        "Physics.Material": "Limestone",
        "Axis.Normal#": [0, 1, 0],
        "Display.Colour": "#E7E2D6",
        "Display.Stroke": 1.0,
      },
    };
    items.push({ pear: slabPear });

    if (f < floors) {
      const twistRad = ((effectiveTwist * Math.PI) / 180) * t;
      const louverStep = Math.max(1, Math.floor(louversPerFloor / 4));
      for (let l = 0; l < louversPerFloor; l += louverStep) {
        const angle = (l / louversPerFloor) * Math.PI * 2 + twistRad;
        const nx = Number(Math.cos(angle).toFixed(2));
        const nz = Number(Math.sin(angle).toFixed(2));
        const solarVal = Math.min(100, Math.round(30 + Math.abs(nx) * 42 + t * 24));
        items.push({
          pear: {
            kind: "louver",
            name: `Cedar Louver ${String(f).padStart(2, "0")}-${String(l + 1).padStart(2, "0")}`,
            site: `${branchPath}[${items.length}]`,
            valueType: "Pear<Brep>",
            meta: {
              "Building.Floor": f,
              "Solar.Radiation": solarVal,
              "Solar.Kw": Number((solarVal * 0.085).toFixed(1)),
              "Physics.Material": "Timber.Cedar",
              "Axis.Normal#": [nx, 0.12, nz],
              "Display.Colour": "#C58B52",
              "Display.Stroke": 1.0,
            },
          },
        });
      }
    }

    // Inject one realistic null Pear on floor 2 when Remove Nulls isn't active upstream so Null/Empty pips show real effect
    if (f === 2) {
      items.push({ pear: null });
    }
    twigs.push({ path: branchPath, items });
  }

  return twigs;
}

function mergeModifierEffectsIntoParams(
  base: PavilionParams,
  mods: PinModifierId[]
): PavilionParams {
  const next: PavilionParams = {
    ...base,
    metaOverrides: base.metaOverrides
      ? {
          ops: base.metaOverrides.ops
            ? base.metaOverrides.ops.map((op) => ({ ...op }))
            : undefined,
          tags: base.metaOverrides.tags ? { ...base.metaOverrides.tags } : undefined,
          overrideMode: base.metaOverrides.overrideMode,
        }
      : undefined,
    dotConfig: base.dotConfig ? { ...base.dotConfig } : undefined,
  };
  for (const spec of sortPinModifiers(mods)) {
    const mod = spec.id;
    if (mod === "reverse") next.reverseTwist = !next.reverseTwist;
    if (mod === "cull-odd") next.cullOddLouvers = true;
    if (mod === "flatten") {
      next.flattenedSites = true;
      next.graftedSites = false;
    }
    if (mod === "graft") {
      next.graftedSites = true;
      next.flattenedSites = false;
    }
    if (mod === "sort") next.sortedBySolar = true;
  }
  return next;
}

export function formatPearEntry(site: string, pear: PearUserData | null): string {
  if (!pear) {
    return `${site} → null (Pear<Brep>)`;
  }
  const normal = pear.meta["Axis.Normal#"];
  const kw = pear.meta["Solar.Kw"] ?? Number((pear.meta["Solar.Radiation"] * 0.085).toFixed(1));
  const extraEntries = Object.entries(pear.meta)
    .filter(
      ([k]) =>
        ![
          "Building.Floor",
          "Solar.Radiation",
          "Solar.Kw",
          "Physics.Material",
          "Axis.Normal#",
          "Display.Colour",
          "Display.Stroke",
        ].includes(k)
    )
    .slice(0, 2)
    .map(([k, v]) => `, ${k}: ${String(v)}`)
    .join("");
  return `${site} → Pear<Brep> { Building.Floor: ${pear.meta["Building.Floor"]}, Solar.Kw: ${kw}, Axis.Normal#: [${normal[0]}, ${normal[1]}, ${normal[2]}]${extraEntries} }`;
}

export function solveGH2Graph(nodes: GH2Node[], wires: GH2Wire[]): GraphSolveResult {
  const t0 = typeof performance !== "undefined" ? performance.now() : 0;

  const nodeMap = new Map<string, GH2Node>();
  nodes.forEach((n) => nodeMap.set(n.id, n));

  const incomingWires = new Map<string, GH2Wire[]>();
  const adjacency = new Map<string, Set<string>>();
  const inDegree = new Map<string, number>();

  for (const n of nodes) {
    incomingWires.set(n.id, []);
    adjacency.set(n.id, new Set());
    inDegree.set(n.id, 0);
  }

  for (const w of wires) {
    if (!nodeMap.has(w.fromNodeId) || !nodeMap.has(w.toNodeId)) continue;
    incomingWires.get(w.toNodeId)?.push(w);
    const adj = adjacency.get(w.fromNodeId);
    if (adj && !adj.has(w.toNodeId)) {
      adj.add(w.toNodeId);
      inDegree.set(w.toNodeId, (inDegree.get(w.toNodeId) ?? 0) + 1);
    }
  }

  // Wireless Shout -> Listen dependency edges
  const shoutByChannel = new Map<string, GH2Node[]>();
  for (const n of nodes) {
    if (n.kind === "shout") {
      const ch = (n.config.channel ?? "Solar.Field").trim() || "Solar.Field";
      const list = shoutByChannel.get(ch) ?? [];
      list.push(n);
      shoutByChannel.set(ch, list);
    }
  }

  const wirelessLinks: WirelessLink[] = [];
  for (const n of nodes) {
    if (n.kind === "listen") {
      const ch = (n.config.channel ?? "Solar.Field").trim() || "Solar.Field";
      const broadcasters = shoutByChannel.get(ch) ?? [];
      for (const s of broadcasters) {
        const adj = adjacency.get(s.id);
        if (adj && !adj.has(n.id)) {
          adj.add(n.id);
          inDegree.set(n.id, (inDegree.get(n.id) ?? 0) + 1);
        }
        wirelessLinks.push({
          shoutNodeId: s.id,
          listenNodeId: n.id,
          channel: ch,
          active: true,
        });
      }
    }
  }

  // Kahn's topological sort
  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  const order: string[] = [];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    order.push(cur);
    for (const nxt of adjacency.get(cur) ?? []) {
      const deg = (inDegree.get(nxt) ?? 1) - 1;
      inDegree.set(nxt, deg);
      if (deg === 0) queue.push(nxt);
    }
  }

  const hasCycle = order.length < nodes.length;
  const evalOrder = [...order];
  for (const n of nodes) {
    if (!evalOrder.includes(n.id)) evalOrder.push(n.id);
  }

  const nodeResults: Record<string, NodeEvalResult> = {};
  const shoutChannelValues = new Map<string, unknown>();

  const readInput = (node: GH2Node, pinId: string): { raw: unknown; mods: PinModifierId[] } => {
    const w = incomingWires.get(node.id)?.find((wire) => wire.toPinId === pinId);
    const inMods = node.pinModifiers[`in:${pinId}`] ?? [];
    if (!w) return { raw: undefined, mods: inMods };
    const srcResult = nodeResults[w.fromNodeId];
    let val = srcResult?.outputs[w.fromPinId];

    if (isPearPayload(val) && inMods.length > 0) {
      val = {
        kind: "pear-tree",
        twigs: applyPinModifiersToTree(val.twigs, inMods),
        params: mergeModifierEffectsIntoParams(val.params, inMods),
      } satisfies PearPayload;
    }

    return { raw: val, mods: inMods };
  };

  for (const nodeId of evalOrder) {
    const node = nodeMap.get(nodeId);
    if (!node) continue;

    const outputs: Record<string, unknown> = {};
    let twigs: PearTwig[] = [];
    let scalarPreview: string | undefined;
    let warning: string | undefined;
    const collectedMods: PinModifierId[] = [];

    if (hasCycle && !order.includes(nodeId)) {
      warning = "Cyclic dependency detected";
    }

    switch (node.kind) {
      case "number-slider": {
        const val = Number(node.config.value ?? 8);
        outputs.num = val;
        scalarPreview = `${val}${node.config.unit ?? ""}`;
        break;
      }

      case "value": {
        const txt = node.config.textValue ?? "Pavilion.A";
        const parsed = Number(txt);
        const val = txt.trim() !== "" && !Number.isNaN(parsed) ? parsed : txt;
        outputs.val = val;
        scalarPreview = String(val);
        break;
      }

      case "tower-gen": {
        const fIn = readInput(node, "floors");
        const tIn = readInput(node, "twist");
        const tpIn = readInput(node, "taper");
        const lIn = readInput(node, "louvers");
        collectedMods.push(...fIn.mods, ...tIn.mods, ...tpIn.mods, ...lIn.mods);

        const baseParams: PavilionParams = {
          floors:
            typeof fIn.raw === "number"
              ? Math.max(3, Math.min(14, Math.round(fIn.raw)))
              : DEFAULT_PAVILION_PARAMS.floors,
          twistDeg:
            typeof tIn.raw === "number"
              ? Math.max(0, Math.min(120, tIn.raw))
              : DEFAULT_PAVILION_PARAMS.twistDeg,
          taper:
            typeof tpIn.raw === "number"
              ? Math.max(0.5, Math.min(1.1, tpIn.raw))
              : DEFAULT_PAVILION_PARAMS.taper,
          louversPerFloor:
            typeof lIn.raw === "number"
              ? Math.max(4, Math.min(28, Math.round(lIn.raw)))
              : DEFAULT_PAVILION_PARAMS.louversPerFloor,
        };

        const outMods = node.pinModifiers["out:geo"] ?? [];
        collectedMods.push(...outMods);
        const mergedParams = mergeModifierEffectsIntoParams(baseParams, outMods);
        twigs = applyPinModifiersToTree(synthesizePavilionTwigs(mergedParams), outMods);

        outputs.geo = {
          kind: "pear-tree",
          twigs,
          params: mergedParams,
        } satisfies PearPayload;
        break;
      }

      case "assign-meta": {
        const geoIn = readInput(node, "geo");
        const keyIn = readInput(node, "key");
        const valIn = readInput(node, "val");
        collectedMods.push(...geoIn.mods);

        const metaKey =
          (typeof keyIn.raw === "string" && keyIn.raw.trim()) ||
          node.config.metaKey?.trim() ||
          "Building.Zone";
        const rawVal =
          valIn.raw !== undefined ? valIn.raw : node.config.metaVal ?? "Pavilion.A";
        const parsedNum = Number(rawVal);
        const metaVal =
          typeof rawVal === "number"
            ? rawVal
            : String(rawVal).trim() !== "" && !Number.isNaN(parsedNum)
            ? parsedNum
            : String(rawVal);
        const mode = node.config.overrideMode ?? "strong";

        if (!isPearPayload(geoIn.raw)) {
          warning = "Connect Pears input";
          break;
        }

        const outMods = node.pinModifiers["out:pears"] ?? [];
        collectedMods.push(...outMods);

        let nextTwigs = cloneTwigs(geoIn.raw.twigs);
        for (const twig of nextTwigs) {
          for (const it of twig.items) {
            if (!it.pear) continue;
            if (mode === "strong" || it.pear.meta[metaKey] === undefined) {
              it.pear.meta[metaKey] = metaVal;
            }
          }
        }
        nextTwigs = applyPinModifiersToTree(nextTwigs, outMods);

        const prevMeta = geoIn.raw.params.metaOverrides;
        const prevOps = prevMeta?.ops ?? [];
        const nextOps = [...prevOps, { key: metaKey, value: metaVal, mode }];
        const nextTags = { ...(prevMeta?.tags ?? {}) };
        if (mode === "strong" || nextTags[metaKey] === undefined) {
          nextTags[metaKey] = metaVal;
        }
        const nextParams = mergeModifierEffectsIntoParams(
          {
            ...geoIn.raw.params,
            metaOverrides: {
              ops: nextOps,
              tags: nextTags,
              overrideMode: mode,
            },
          },
          outMods
        );

        twigs = nextTwigs;
        outputs.pears = {
          kind: "pear-tree",
          twigs,
          params: nextParams,
        } satisfies PearPayload;
        break;
      }

      case "extract-meta": {
        const pearsIn = readInput(node, "pears");
        collectedMods.push(...pearsIn.mods);
        const key = node.config.inspectKey?.trim() || "Solar.Kw";

        if (!isPearPayload(pearsIn.raw)) {
          warning = "Connect Pears input";
          break;
        }

        twigs = cloneTwigs(pearsIn.raw.twigs);
        const extracted: string[] = [];
        for (const twig of twigs) {
          for (const it of twig.items) {
            if (!it.pear) continue;
            const matched = Object.keys(it.pear.meta).find(
              (k) => k.toLowerCase() === key.toLowerCase()
            );
            if (matched) {
              const v = it.pear.meta[matched];
              extracted.push(Array.isArray(v) ? `[${v.join(",")}]` : String(v));
            }
          }
        }

        outputs.vals = extracted;
        outputs.pears = {
          kind: "pear-tree",
          twigs,
          params: pearsIn.raw.params,
        } satisfies PearPayload;
        scalarPreview =
          extracted.length > 0
            ? `${key}: ${extracted.slice(0, 4).join(", ")}${extracted.length > 4 ? "…" : ""}`
            : `No ${key}`;
        break;
      }

      case "dispatch-meta": {
        const pearsIn = readInput(node, "pears");
        collectedMods.push(...pearsIn.mods);
        const preset = node.config.dispatchPreset ?? "high-solar";

        if (!isPearPayload(pearsIn.raw)) {
          warning = "Connect Pears input";
          break;
        }

        const testPear = (pear: PearUserData | null) => {
          if (!pear) return false;
          if (preset === "high-solar") return pear.meta["Solar.Radiation"] >= 60;
          if (preset === "low-solar") return pear.meta["Solar.Radiation"] < 60;
          if (preset === "upper-floors") return pear.meta["Building.Floor"] >= 4;
          return pear.meta["Building.Floor"] < 4;
        };

        const matchTwigs = pearsIn.raw.twigs
          .map((t) => ({
            path: t.path,
            items: t.items.filter((it) => testPear(it.pear)),
          }))
          .filter((t) => t.items.length > 0);

        const restTwigs = pearsIn.raw.twigs
          .map((t) => ({
            path: t.path,
            items: t.items.filter((it) => !testPear(it.pear)),
          }))
          .filter((t) => t.items.length > 0);

        const matchParams: PavilionParams = {
          ...pearsIn.raw.params,
          dispatchFilter: preset,
        };
        const inversePreset =
          preset === "high-solar"
            ? "low-solar"
            : preset === "low-solar"
            ? "high-solar"
            : preset === "upper-floors"
            ? "lower-floors"
            : "upper-floors";

        twigs = matchTwigs;
        outputs.match = {
          kind: "pear-tree",
          twigs: matchTwigs,
          params: matchParams,
        } satisfies PearPayload;
        outputs.rest = {
          kind: "pear-tree",
          twigs: restTwigs,
          params: { ...pearsIn.raw.params, dispatchFilter: inversePreset },
        } satisfies PearPayload;
        break;
      }

      case "shout": {
        const dataIn = readInput(node, "in");
        collectedMods.push(...dataIn.mods);
        const ch = (node.config.channel ?? "Solar.Field").trim() || "Solar.Field";

        if (dataIn.raw === undefined) {
          warning = "Connect Shout input";
          break;
        }
        shoutChannelValues.set(ch, dataIn.raw);
        if (isPearPayload(dataIn.raw)) {
          twigs = dataIn.raw.twigs;
        } else if (Array.isArray(dataIn.raw)) {
          scalarPreview = `${dataIn.raw.length} items on "${ch}"`;
        } else {
          scalarPreview = `${String(dataIn.raw)} on "${ch}"`;
        }
        outputs.ch = dataIn.raw;
        break;
      }

      case "listen": {
        const ch = (node.config.channel ?? "Solar.Field").trim() || "Solar.Field";
        const received = shoutChannelValues.get(ch);
        if (received === undefined) {
          warning = `No Shout on "${ch}"`;
          break;
        }
        const outMods = node.pinModifiers["out:out"] ?? [];
        collectedMods.push(...outMods);

        if (isPearPayload(received)) {
          twigs = applyPinModifiersToTree(received.twigs, outMods);
          outputs.out = {
            kind: "pear-tree",
            twigs,
            params: mergeModifierEffectsIntoParams(received.params, outMods),
          } satisfies PearPayload;
        } else {
          outputs.out = received;
          scalarPreview = Array.isArray(received)
            ? `${received.length} items`
            : String(received);
        }
        break;
      }

      case "panel": {
        const dataIn = readInput(node, "data");
        collectedMods.push(...dataIn.mods);

        if (dataIn.raw === undefined) {
          warning = "Empty Panel";
          break;
        }
        if (isPearPayload(dataIn.raw)) {
          twigs = dataIn.raw.twigs;
        } else if (Array.isArray(dataIn.raw)) {
          scalarPreview = dataIn.raw.slice(0, 6).join("\n");
        } else {
          scalarPreview = String(dataIn.raw);
        }
        outputs.out = dataIn.raw;
        break;
      }

      case "dot-from-meta": {
        const pearsIn = readInput(node, "pears");
        collectedMods.push(...pearsIn.mods);
        const dotKey = node.config.inspectKey?.trim() || "Building.Floor";

        if (!isPearPayload(pearsIn.raw)) {
          warning = "Connect Pears input";
          break;
        }

        twigs = pearsIn.raw.twigs;
        outputs.dots = {
          kind: "pear-tree",
          twigs,
          params: {
            ...pearsIn.raw.params,
            dotConfig: { enabled: true, metaKey: dotKey },
          },
        } satisfies PearPayload;
        scalarPreview = `Dots: ${dotKey}`;
        break;
      }

      case "display-rule": {
        const pearsIn = readInput(node, "pears");
        const ruleIn = readInput(node, "rule");
        collectedMods.push(...pearsIn.mods);

        const ruleText =
          typeof ruleIn.raw === "string" && ruleIn.raw.trim()
            ? ruleIn.raw
            : node.config.ruleText ?? DISPLAY_RULE_PRESETS[0].rules;

        if (!isPearPayload(pearsIn.raw)) {
          warning = "Connect Pears input";
          break;
        }

        const outMods = node.pinModifiers["out:out"] ?? [];
        collectedMods.push(...outMods);

        const filteredTwigs = applyPinModifiersToTree(pearsIn.raw.twigs, outMods).map(
          (twig) => ({
            path: twig.path,
            items: twig.items.filter(
              (it) => it.pear !== null && evaluateDisplayRules(ruleText, it.pear).visible
            ),
          })
        );
        twigs = filteredTwigs.filter((t) => t.items.length > 0);
        outputs.out = {
          kind: "pear-tree",
          twigs,
          params: mergeModifierEffectsIntoParams(pearsIn.raw.params, outMods),
        } satisfies PearPayload;
        break;
      }
    }

    const samplePears: { site: string; pear: PearUserData | null }[] = [];
    let pearCount = 0;
    for (const twig of twigs) {
      twig.items.forEach((it, idx) => {
        pearCount += 1;
        if (samplePears.length < 24) {
          samplePears.push({
            site: it.pear?.site ?? `${twig.path}[${idx}]`,
            pear: it.pear,
          });
        }
      });
    }

    const outputTwigCounts: Record<string, number> = {};
    for (const [pinId, outVal] of Object.entries(outputs)) {
      if (isPearPayload(outVal)) {
        outputTwigCounts[pinId] = outVal.twigs.length;
      }
    }

    nodeResults[node.id] = {
      nodeId: node.id,
      outputs,
      outputTwigCounts,
      twigs,
      pearCount,
      twigCount: twigs.length,
      samplePears,
      scalarPreview,
      warning,
      appliedModifiers: Array.from(new Set(collectedMods)),
    };
  }

  // Derive live 3D viewport scene from Display Rule + Dot From Meta nodes
  const displayNodes = nodes.filter((n) => n.kind === "display-rule");
  const activeDisplay =
    displayNodes.find((n) => isPearPayload(nodeResults[n.id]?.outputs.out)) ??
    displayNodes[0];
  const dotNodes = nodes.filter((n) => n.kind === "dot-from-meta");
  const activeDot = dotNodes.find((n) => isPearPayload(nodeResults[n.id]?.outputs.dots));

  let viewportParams: PavilionParams = {
    ...DEFAULT_PAVILION_PARAMS,
    wireframeGhost: true,
  };
  let viewportRules = DISPLAY_RULE_PRESETS[0].rules;

  if (activeDisplay) {
    const outPayload = nodeResults[activeDisplay.id]?.outputs.out;
    const ruleInWire = incomingWires
      .get(activeDisplay.id)
      ?.find((w) => w.toPinId === "rule");
    const wiredRuleVal = ruleInWire
      ? nodeResults[ruleInWire.fromNodeId]?.outputs[ruleInWire.fromPinId]
      : undefined;

    viewportRules =
      typeof wiredRuleVal === "string" && wiredRuleVal.trim()
        ? wiredRuleVal
        : activeDisplay.config.ruleText ?? DISPLAY_RULE_PRESETS[0].rules;

    if (isPearPayload(outPayload)) {
      viewportParams = {
        ...outPayload.params,
        wireframeGhost: false,
      };
    }
  } else {
    // Fallback if user deleted all Display Rule nodes: check any Tower/Meta/Dot stream
    const fallbackNode = nodes.find((n) =>
      Object.values(nodeResults[n.id]?.outputs ?? {}).some(isPearPayload)
    );
    if (fallbackNode) {
      const payload = Object.values(nodeResults[fallbackNode.id].outputs).find(isPearPayload);
      if (payload) {
        viewportParams = {
          ...payload.params,
          wireframeGhost: false,
        };
      }
    }
  }

  if (activeDot) {
    viewportParams = {
      ...viewportParams,
      dotConfig: {
        enabled: true,
        metaKey: activeDot.config.inspectKey?.trim() || "Building.Floor",
      },
    };
  }

  // Evaluate Refactor Missions from real graph state
  const allModsInGraph = new Set<PinModifierId>();
  for (const n of nodes) {
    Object.values(n.pinModifiers).forEach((arr) =>
      arr.forEach((m) => allModsInGraph.add(m))
    );
  }
  const m1PinModifiers =
    allModsInGraph.has("remove-nulls") &&
    allModsInGraph.has("remove-empty") &&
    allModsInGraph.has("reverse") &&
    allModsInGraph.has("graft");

  const lowerRules = viewportRules.toLowerCase();
  const m2DisplayRule =
    Boolean(activeDisplay && !viewportParams.wireframeGhost) &&
    lowerRules.includes("hide *") &&
    /show\s+floor\s*>=\s*4/.test(lowerRules);

  const m3WirelessShout = wirelessLinks.length > 0;

  const t1 = typeof performance !== "undefined" ? performance.now() : 0;
  const elapsed = Math.max(0.2, Number((t1 - t0).toFixed(1)));

  return {
    nodeResults,
    wirelessLinks,
    viewportScene: {
      params: viewportParams,
      displayRules: viewportRules,
    },
    solveTimeMs: elapsed,
    hasCycle,
    missionState: {
      m1PinModifiers,
      m2DisplayRule,
      m3WirelessShout,
    },
  };
}
