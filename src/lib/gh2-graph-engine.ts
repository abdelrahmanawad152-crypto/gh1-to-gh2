import {
  DEFAULT_PAVILION_PARAMS,
  DISPLAY_RULE_PRESETS,
  evaluateDisplayRules,
  type PavilionParams,
  type PearUserData,
} from "./display-rules";

export type PinDataType =
  | "number"
  | "text"
  | "pear"
  | "curve"
  | "mesh"
  | "vector"
  | "any";

export type WireDisplayMode = "default" | "faint" | "hidden";
export type OutputDataStructure = "item" | "twig" | "tree";

export type PinModifierId =
  | "remove-nulls"
  | "remove-empty"
  | "only-valid"
  | "reverse"
  | "sort"
  | "jitter"
  | "distinct"
  | "shift-one"
  | "simplify"
  | "flatten"
  | "graft"
  | "trim-tree"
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
    id: "only-valid",
    order: 3,
    label: "Only Valid",
    shortTag: "Valid",
    color: "#0D9488",
    hint: "Filters out invalid geometries and NaN metadata",
  },
  {
    id: "reverse",
    order: 4,
    label: "Reverse",
    shortTag: "Rev",
    color: "#D97706",
    hint: "Inverts Pear order & pavilion louver/twist chirality",
  },
  {
    id: "sort",
    order: 5,
    label: "Sort",
    shortTag: "Sort",
    color: "#EA580C",
    hint: "Orders Pears deterministically by Solar.Kw or value",
  },
  {
    id: "jitter",
    order: 6,
    label: "Jitter",
    shortTag: "Jit",
    color: "#CA8A04",
    hint: "Deterministically shuffles items inside each twig",
  },
  {
    id: "distinct",
    order: 7,
    label: "Distinct",
    shortTag: "Uniq",
    color: "#2563EB",
    hint: "Keeps only unique items per twig",
  },
  {
    id: "shift-one",
    order: 8,
    label: "Shift (+1)",
    shortTag: "Shift",
    color: "#4F46E5",
    hint: "Wraps list elements cyclically by +1 index",
  },
  {
    id: "simplify",
    order: 9,
    label: "Simplify",
    shortTag: "Simp",
    color: "#0891B2",
    hint: "Removes redundant leading path indices shared across twigs",
  },
  {
    id: "flatten",
    order: 10,
    label: "Flatten",
    shortTag: "Flat",
    color: "#0284C7",
    hint: "Collapses all twigs into single branch {0}",
  },
  {
    id: "graft",
    order: 11,
    label: "Graft",
    shortTag: "Graft",
    color: "#7C3AED",
    hint: "Promotes each Pear into its own {path;i}[0] twig",
  },
  {
    id: "trim-tree",
    order: 12,
    label: "Trim Tree",
    shortTag: "Trim",
    color: "#9333EA",
    hint: "Collapses the deepest path level by merging sibling twigs",
  },
  {
    id: "cull-odd",
    order: 13,
    label: "Cull Odd",
    shortTag: "Odd",
    color: "#DC2626",
    hint: "Removes every odd-indexed item in each twig",
  },
];

export type TypeModifierDomain =
  | "curve"
  | "vector"
  | "number"
  | "boolean"
  | "generic";

export interface TypeSpecificModifierDef {
  id: string;
  label: string;
  hint: string;
}

export const TYPE_MODIFIERS_BY_DOMAIN: Record<
  TypeModifierDomain,
  TypeSpecificModifierDef[]
> = {
  curve: [
    {
      id: "normalise",
      label: "Normalise (0..1)",
      hint: "Reparameterize curve domain to unit [0, 1]",
    },
    {
      id: "length",
      label: "Length",
      hint: "Parameterize curve directly by physical arc length",
    },
    {
      id: "natural",
      label: "Natural",
      hint: "Keep native NURBS knot domain",
    },
  ],
  vector: [
    {
      id: "unitise",
      label: "Unitise",
      hint: "Scale vector magnitude to unit length 1.0",
    },
    {
      id: "flip-vec",
      label: "Flip Vector",
      hint: "Negate X/Y/Z vector components",
    },
  ],
  number: [
    {
      id: "clamp-01",
      label: "Clamp 0..1",
      hint: "Restrict scalar to [0, 1]",
    },
    {
      id: "integer",
      label: "Round Int",
      hint: "Round scalar to nearest integer",
    },
    {
      id: "negate",
      label: "Negate (-x)",
      hint: "Invert numeric sign",
    },
    {
      id: "deg-to-rad",
      label: "Deg → Rad",
      hint: "Convert degrees to radians",
    },
  ],
  boolean: [
    {
      id: "null-to-false",
      label: "NullToFalse",
      hint: "Coerce null entries to False",
    },
    {
      id: "null-to-true",
      label: "NullToTrue",
      hint: "Coerce null entries to True",
    },
    {
      id: "invert",
      label: "Invert (!b)",
      hint: "Logical NOT on boolean values",
    },
  ],
  generic: [
    {
      id: "trim-text",
      label: "Trim",
      hint: "Strip surrounding whitespace on text items",
    },
    {
      id: "word-casing",
      label: "Word.Casing",
      hint: "Normalize metadata key formatting to Word.Casing",
    },
  ],
};

export type GH2RibbonTab =
  | "Params"
  | "Maths"
  | "Sets"
  | "Vector"
  | "Curve"
  | "Surface"
  | "Mesh"
  | "Transform"
  | "Meta"
  | "Display"
  | "Flow";

export const GH2_RIBBON_TAB_LIST: GH2RibbonTab[] = [
  "Params",
  "Maths",
  "Sets",
  "Vector",
  "Curve",
  "Surface",
  "Mesh",
  "Transform",
  "Meta",
  "Display",
  "Flow",
];

export type GH2NodeKind =
  | "number-slider"
  | "value"
  | "text-input"
  | "panel"
  | "math-expression"
  | "construct-series"
  | "construct-vector"
  | "base-profile"
  | "tower-gen"
  | "louver-mesh"
  | "rotate-twist"
  | "scale-taper"
  | "assign-meta"
  | "extract-meta"
  | "dispatch-meta"
  | "display-rule"
  | "dot-from-meta"
  | "shout"
  | "listen"
  | "looping-cluster"
  | "official-spec";

export type LiveGH2NodeKind = Exclude<GH2NodeKind, "official-spec">;

export interface GH2PinDef {
  id: string;
  label: string;
  type: PinDataType;
  dir: "in" | "out";
  description?: string;
}

export interface GH2ComponentSpec {
  kind: GH2NodeKind;
  name: string;
  category: GH2RibbonTab;
  description: string;
  inputs: GH2PinDef[];
  outputs: GH2PinDef[];
  defaultWidth: number;
  engineTier: "live" | "official-spec";
}

export interface OfficialSpecNodeMeta {
  docId: string;
  slug: string;
  title: string;
  tab: GH2RibbonTab;
  sub: string;
  summary: string;
  url: string;
  inputs: GH2PinDef[];
  outputs: GH2PinDef[];
}

export const GH2_COMPONENT_SPECS: Record<LiveGH2NodeKind, GH2ComponentSpec> = {
  "number-slider": {
    kind: "number-slider",
    name: "Number Slider",
    category: "Params",
    description: "Numeric range driver for pavilion parameters",
    inputs: [],
    outputs: [{ id: "num", label: "N", type: "number", dir: "out" }],
    defaultWidth: 184,
    engineTier: "live",
  },
  value: {
    kind: "value",
    name: "Value",
    category: "Params",
    description: "Strongly-typed persistent numeric or text literal",
    inputs: [],
    outputs: [{ id: "val", label: "V", type: "any", dir: "out" }],
    defaultWidth: 184,
    engineTier: "live",
  },
  "text-input": {
    kind: "text-input",
    name: "Text Input",
    category: "Params",
    description: "Dedicated textual input widget separated from Panel display",
    inputs: [],
    outputs: [{ id: "txt", label: "T", type: "text", dir: "out" }],
    defaultWidth: 192,
    engineTier: "live",
  },
  panel: {
    kind: "panel",
    name: "Panel",
    category: "Params",
    description: "Read-only Pear & twig inspector stream",
    inputs: [{ id: "data", label: "In", type: "any", dir: "in" }],
    outputs: [{ id: "out", label: "Out", type: "any", dir: "out" }],
    defaultWidth: 224,
    engineTier: "live",
  },
  "math-expression": {
    kind: "math-expression",
    name: "Math Expression",
    category: "Maths",
    description: "Evaluates live f(x, y) formula on numeric streams",
    inputs: [
      { id: "x", label: "x", type: "number", dir: "in" },
      { id: "y", label: "y", type: "number", dir: "in" },
    ],
    outputs: [{ id: "res", label: "R", type: "number", dir: "out" }],
    defaultWidth: 214,
    engineTier: "live",
  },
  "construct-series": {
    kind: "construct-series",
    name: "Construct Series",
    category: "Sets",
    description: "Generates a numeric Twig list [Start, Start+Step, ...]",
    inputs: [
      { id: "start", label: "S", type: "number", dir: "in" },
      { id: "step", label: "N", type: "number", dir: "in" },
      { id: "count", label: "C", type: "number", dir: "in" },
    ],
    outputs: [{ id: "series", label: "S", type: "any", dir: "out" }],
    defaultWidth: 210,
    engineTier: "live",
  },
  "construct-vector": {
    kind: "construct-vector",
    name: "Construct Vector",
    category: "Vector",
    description: "Builds [X, Y, Z] vector for transformable # metadata",
    inputs: [
      { id: "x", label: "X", type: "number", dir: "in" },
      { id: "y", label: "Y", type: "number", dir: "in" },
      { id: "z", label: "Z", type: "number", dir: "in" },
    ],
    outputs: [{ id: "vec", label: "V", type: "vector", dir: "out" }],
    defaultWidth: 210,
    engineTier: "live",
  },
  "base-profile": {
    kind: "base-profile",
    name: "Base Profile",
    category: "Curve",
    description: "Defines pavilion plan footprint aspect & scale curve",
    inputs: [
      { id: "width", label: "W", type: "number", dir: "in" },
      { id: "depth", label: "D", type: "number", dir: "in" },
    ],
    outputs: [{ id: "profile", label: "Crv", type: "curve", dir: "out" }],
    defaultWidth: 212,
    engineTier: "live",
  },
  "tower-gen": {
    kind: "tower-gen",
    name: "Tower Generator",
    category: "Surface",
    description: "Synthesizes parametric limestone slabs & cedar louvers",
    inputs: [
      { id: "floors", label: "Floors", type: "number", dir: "in" },
      { id: "twist", label: "Twist°", type: "number", dir: "in" },
      { id: "taper", label: "Taper", type: "number", dir: "in" },
      { id: "louvers", label: "Louvers", type: "number", dir: "in" },
      { id: "profile", label: "Profile", type: "curve", dir: "in" },
    ],
    outputs: [{ id: "geo", label: "Pears", type: "pear", dir: "out" }],
    defaultWidth: 222,
    engineTier: "live",
  },
  "louver-mesh": {
    kind: "louver-mesh",
    name: "Facade Louver Mesh",
    category: "Mesh",
    description: "Controls timber louver count & blade gauge on facade",
    inputs: [
      { id: "count", label: "N", type: "number", dir: "in" },
      { id: "scale", label: "Sc", type: "number", dir: "in" },
    ],
    outputs: [{ id: "mesh", label: "Ms", type: "mesh", dir: "out" }],
    defaultWidth: 216,
    engineTier: "live",
  },
  "rotate-twist": {
    kind: "rotate-twist",
    name: "Rotate / Twist",
    category: "Transform",
    description: "Rotates tower twist & auto-transforms # metadata vectors",
    inputs: [
      { id: "pears", label: "G", type: "pear", dir: "in" },
      { id: "angle", label: "A°", type: "number", dir: "in" },
    ],
    outputs: [{ id: "pears", label: "G", type: "pear", dir: "out" }],
    defaultWidth: 212,
    engineTier: "live",
  },
  "scale-taper": {
    kind: "scale-taper",
    name: "Scale / Taper",
    category: "Transform",
    description: "Scales footprint & # vectors uniformly on Pear stream",
    inputs: [
      { id: "pears", label: "G", type: "pear", dir: "in" },
      { id: "factor", label: "F", type: "number", dir: "in" },
    ],
    outputs: [{ id: "pears", label: "G", type: "pear", dir: "out" }],
    defaultWidth: 212,
    engineTier: "live",
  },
  "assign-meta": {
    kind: "assign-meta",
    name: "Assign Meta Data",
    category: "Meta",
    description: "Attaches Word.Casing & # transformable metadata onto Pears",
    inputs: [
      { id: "geo", label: "Pears", type: "pear", dir: "in" },
      { id: "key", label: "Key", type: "text", dir: "in" },
      { id: "val", label: "Val", type: "any", dir: "in" },
    ],
    outputs: [{ id: "pears", label: "Pears", type: "pear", dir: "out" }],
    defaultWidth: 222,
    engineTier: "live",
  },
  "extract-meta": {
    kind: "extract-meta",
    name: "Extract Meta Data",
    category: "Meta",
    description: "Harvests values for a metadata key out of Pears",
    inputs: [{ id: "pears", label: "Pears", type: "pear", dir: "in" }],
    outputs: [
      { id: "vals", label: "Vals", type: "any", dir: "out" },
      { id: "pears", label: "Pears", type: "pear", dir: "out" },
    ],
    defaultWidth: 216,
    engineTier: "live",
  },
  "dispatch-meta": {
    kind: "dispatch-meta",
    name: "Dispatch Meta Data",
    category: "Meta",
    description: "Routes Pears into Match (A) vs Rest (B) streams by rule",
    inputs: [{ id: "pears", label: "Pears", type: "pear", dir: "in" }],
    outputs: [
      { id: "match", label: "Match", type: "pear", dir: "out" },
      { id: "rest", label: "Rest", type: "pear", dir: "out" },
    ],
    defaultWidth: 224,
    engineTier: "live",
  },
  "display-rule": {
    kind: "display-rule",
    name: "Display Rules",
    category: "Display",
    description: "Live top-to-bottom Tint / Hide / Show / Stroke shader",
    inputs: [
      { id: "pears", label: "Pears", type: "pear", dir: "in" },
      { id: "rule", label: "Rule", type: "text", dir: "in" },
    ],
    outputs: [{ id: "out", label: "Viewport", type: "pear", dir: "out" }],
    defaultWidth: 244,
    engineTier: "live",
  },
  "dot-from-meta": {
    kind: "dot-from-meta",
    name: "Dot From Meta",
    category: "Display",
    description: "Draws live 3D Rhino annotation dots from Pear Meta",
    inputs: [{ id: "pears", label: "Pears", type: "pear", dir: "in" }],
    outputs: [{ id: "dots", label: "Dots", type: "pear", dir: "out" }],
    defaultWidth: 218,
    engineTier: "live",
  },
  shout: {
    kind: "shout",
    name: "Shout",
    category: "Flow",
    description: "Broadcasts Pears globally without physical wires",
    inputs: [{ id: "in", label: "Data", type: "any", dir: "in" }],
    outputs: [{ id: "ch", label: "Signal", type: "any", dir: "out" }],
    defaultWidth: 196,
    engineTier: "live",
  },
  listen: {
    kind: "listen",
    name: "Listen",
    category: "Flow",
    description: "Receives wireless Shout stream by channel name",
    inputs: [],
    outputs: [{ id: "out", label: "Data", type: "any", dir: "out" }],
    defaultWidth: 196,
    engineTier: "live",
  },
  "looping-cluster": {
    kind: "looping-cluster",
    name: "Looping Cluster",
    category: "Flow",
    description: "Native iterative feedback cluster with Loop Repeats",
    inputs: [
      { id: "pears", label: "Pears", type: "pear", dir: "in" },
      { id: "repeats", label: "Repeats", type: "number", dir: "in" },
    ],
    outputs: [
      { id: "pears", label: "Pears", type: "pear", dir: "out" },
      { id: "iters", label: "Iters", type: "number", dir: "out" },
    ],
    defaultWidth: 222,
    engineTier: "live",
  },
};

export const LIVE_NODE_KINDS = Object.keys(
  GH2_COMPONENT_SPECS
) as LiveGH2NodeKind[];

export const GH2_RIBBON_TABS: { tab: GH2RibbonTab; kinds: LiveGH2NodeKind[] }[] = [
  { tab: "Params", kinds: ["number-slider", "value", "text-input", "panel"] },
  { tab: "Maths", kinds: ["math-expression"] },
  { tab: "Sets", kinds: ["construct-series"] },
  { tab: "Vector", kinds: ["construct-vector"] },
  { tab: "Curve", kinds: ["base-profile"] },
  { tab: "Surface", kinds: ["tower-gen"] },
  { tab: "Mesh", kinds: ["louver-mesh"] },
  { tab: "Transform", kinds: ["rotate-twist", "scale-taper"] },
  { tab: "Meta", kinds: ["assign-meta", "extract-meta", "dispatch-meta"] },
  { tab: "Display", kinds: ["display-rule", "dot-from-meta"] },
  { tab: "Flow", kinds: ["shout", "listen", "looping-cluster"] },
];

export interface PinMetaOverrideConfig {
  mode: "none" | "strong" | "weak";
  key: string;
  value: string;
}

export interface GH2NodeConfig {
  // Number Slider
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  // Value / Text Input
  textValue?: string;
  // Math Expression
  expression?: string;
  // Construct Series
  seriesStart?: number;
  seriesStep?: number;
  seriesCount?: number;
  // Construct Vector
  vecX?: number;
  vecY?: number;
  vecZ?: number;
  // Base Profile
  profileWidth?: number;
  profileDepth?: number;
  // Louver Mesh
  louverCount?: number;
  louverScale?: number;
  // Transform nodes
  angleDeg?: number;
  scaleFactor?: number;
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
  // Looping Cluster
  loopRepeats?: number;
}

export interface GH2Node {
  id: string;
  kind: GH2NodeKind;
  label: string;
  x: number;
  y: number;
  config: GH2NodeConfig;
  pinModifiers: Record<string, PinModifierId[]>;
  pinTypeModifiers?: Record<string, string[]>;
  pinMetaOverrides?: Record<string, PinMetaOverrideConfig>;
  pinWireDisplay?: Record<string, WireDisplayMode>;
  previewHidden?: boolean;
  specMeta?: OfficialSpecNodeMeta;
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
  outputStructures: Record<string, OutputDataStructure>;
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

export function getNodeSpec(node: GH2Node): GH2ComponentSpec {
  if (node.kind === "official-spec") {
    const meta = node.specMeta;
    if (meta) {
      return {
        kind: "official-spec",
        name: meta.title,
        category: meta.tab,
        description: meta.summary,
        inputs: meta.inputs,
        outputs: meta.outputs,
        defaultWidth: Math.max(
          208,
          Math.min(256, 152 + Math.max(meta.inputs.length, meta.outputs.length) * 14)
        ),
        engineTier: "official-spec",
      };
    }
    return {
      kind: "official-spec",
      name: node.label || "GH2 Spec",
      category: "Params",
      description: "Official Rhino 9.4 Grasshopper 2 Component Spec",
      inputs: [{ id: "in", label: "In", type: "any", dir: "in" }],
      outputs: [{ id: "out", label: "Out", type: "any", dir: "out" }],
      defaultWidth: 214,
      engineTier: "official-spec",
    };
  }
  return GH2_COMPONENT_SPECS[node.kind];
}

export function inferPinModifierDomain(
  pin: GH2PinDef,
  nodeKind: GH2NodeKind
): TypeModifierDomain {
  const lbl = `${pin.label} ${pin.description ?? ""}`.toLowerCase();
  if (pin.type === "curve" || /\b(curve|crv|profile|arc|polyline)\b/.test(lbl)) {
    return "curve";
  }
  if (
    pin.type === "vector" ||
    /\b(vector|normal|axis|direction|tangent)\b/.test(lbl)
  ) {
    return "vector";
  }
  if (
    pin.type === "number" ||
    nodeKind === "number-slider" ||
    nodeKind === "math-expression" ||
    nodeKind === "construct-series"
  ) {
    return "number";
  }
  if (/\b(bool|boolean|true|false|flag|invert|toggle)\b/.test(lbl)) {
    return "boolean";
  }
  return "generic";
}

export function arePinTypesCompatible(
  fromType: PinDataType,
  toType: PinDataType
): boolean {
  if (fromType === "any" || toType === "any") return true;
  if (fromType === toType) return true;
  if (fromType === "number" && toType === "text") return true;
  if (fromType === "mesh" && toType === "number") return true;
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
      config: {
        value: DEFAULT_PAVILION_PARAMS.floors,
        min: 4,
        max: 13,
        step: 1,
        unit: "",
      },
      pinModifiers: {},
    },
    {
      id: "n-twist",
      kind: "number-slider",
      label: "Twist",
      x: 16,
      y: 106,
      config: {
        value: DEFAULT_PAVILION_PARAMS.twistDeg,
        min: 0,
        max: 110,
        step: 1,
        unit: "°",
      },
      pinModifiers: {},
    },
    {
      id: "n-taper",
      kind: "number-slider",
      label: "Taper",
      x: 16,
      y: 196,
      config: {
        value: DEFAULT_PAVILION_PARAMS.taper,
        min: 0.55,
        max: 1.05,
        step: 0.01,
        unit: "",
      },
      pinModifiers: {},
    },
    {
      id: "n-louvers",
      kind: "number-slider",
      label: "Louvers",
      x: 16,
      y: 286,
      config: {
        value: DEFAULT_PAVILION_PARAMS.louversPerFloor,
        min: 6,
        max: 26,
        step: 1,
        unit: "",
      },
      pinModifiers: {},
    },
    {
      id: "n-tower",
      kind: "tower-gen",
      label: "Tower Generator",
      x: 232,
      y: 80,
      config: {},
      pinModifiers: {},
    },
    {
      id: "n-meta",
      kind: "assign-meta",
      label: "Assign Meta Data",
      x: 492,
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
      label: "Display Rules",
      x: 752,
      y: 66,
      config: {
        ruleText: DISPLAY_RULE_PRESETS[0].rules,
      },
      pinModifiers: {},
    },
  ];

  const wires: GH2Wire[] = [
    {
      id: "w-1",
      fromNodeId: "n-floors",
      fromPinId: "num",
      toNodeId: "n-tower",
      toPinId: "floors",
    },
    {
      id: "w-2",
      fromNodeId: "n-twist",
      fromPinId: "num",
      toNodeId: "n-tower",
      toPinId: "twist",
    },
    {
      id: "w-3",
      fromNodeId: "n-taper",
      fromPinId: "num",
      toNodeId: "n-tower",
      toPinId: "taper",
    },
    {
      id: "w-4",
      fromNodeId: "n-louvers",
      fromPinId: "num",
      toNodeId: "n-tower",
      toPinId: "louvers",
    },
    {
      id: "w-5",
      fromNodeId: "n-tower",
      fromPinId: "geo",
      toNodeId: "n-meta",
      toPinId: "geo",
    },
    {
      id: "w-6",
      fromNodeId: "n-meta",
      fromPinId: "pears",
      toNodeId: "n-rules",
      toPinId: "pears",
    },
  ];

  return { nodes, wires };
}

interface PearPayload {
  kind: "pear-tree";
  twigs: PearTwig[];
  params: PavilionParams;
}

interface BaseProfilePayload {
  kind: "base-profile";
  aspect: number;
  planScale: number;
}

interface LouverMeshPayload {
  kind: "louver-mesh";
  count: number;
  louverScale: number;
}

function isPearPayload(val: unknown): val is PearPayload {
  return Boolean(
    val &&
      typeof val === "object" &&
      (val as { kind?: string }).kind === "pear-tree" &&
      Array.isArray((val as { twigs?: unknown[] }).twigs)
  );
}

function isBaseProfilePayload(val: unknown): val is BaseProfilePayload {
  return Boolean(
    val &&
      typeof val === "object" &&
      (val as { kind?: string }).kind === "base-profile"
  );
}

function isLouverMeshPayload(val: unknown): val is LouverMeshPayload {
  return Boolean(
    val &&
      typeof val === "object" &&
      (val as { kind?: string }).kind === "louver-mesh"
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

function parseMetaScalarOrVector(
  raw: unknown
): string | number | [number, number, number] {
  if (Array.isArray(raw) && raw.length >= 3) {
    return [
      Number(raw[0]) || 0,
      Number(raw[1]) || 0,
      Number(raw[2]) || 0,
    ];
  }
  const str = String(raw ?? "").trim();
  const vecMatch = str.match(
    /^\[?\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]?$/
  );
  if (vecMatch) {
    return [
      Number(vecMatch[1]),
      Number(vecMatch[2]),
      Number(vecMatch[3]),
    ];
  }
  const parsedNum = Number(str);
  if (str !== "" && !Number.isNaN(parsedNum)) {
    return parsedNum;
  }
  return str;
}

function rotateVectorY(
  vec: [number, number, number],
  angleDeg: number
): [number, number, number] {
  const rad = (angleDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [
    Number((vec[0] * c - vec[2] * s).toFixed(2)),
    Number(vec[1].toFixed(2)),
    Number((vec[0] * s + vec[2] * c).toFixed(2)),
  ];
}

function scaleVector3(
  vec: [number, number, number],
  factor: number
): [number, number, number] {
  return [
    Number((vec[0] * factor).toFixed(2)),
    Number((vec[1] * factor).toFixed(2)),
    Number((vec[2] * factor).toFixed(2)),
  ];
}

function applyPinMetaOverrideToTwigs(
  twigs: PearTwig[],
  override: PinMetaOverrideConfig | undefined
): PearTwig[] {
  if (!override || override.mode === "none" || !override.key.trim()) {
    return twigs;
  }
  const key = override.key.trim();
  const val = parseMetaScalarOrVector(override.value);
  return twigs.map((t) => ({
    ...t,
    items: t.items.map((it) => {
      if (!it.pear) return it;
      const nextMeta = { ...it.pear.meta };
      if (override.mode === "strong" || nextMeta[key] === undefined) {
        nextMeta[key] = val;
      }
      return {
        pear: {
          ...it.pear,
          meta: nextMeta,
        },
      };
    }),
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
    } else if (mod === "only-valid") {
      twigs = twigs.map((b) => ({
        ...b,
        items: b.items.filter(
          (it) =>
            it.pear !== null &&
            !Number.isNaN(it.pear.meta["Solar.Radiation"]) &&
            !Number.isNaN(it.pear.meta["Building.Floor"])
        ),
      }));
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
    } else if (mod === "jitter") {
      twigs = twigs.map((b, bIdx) => {
        const arr = [...b.items];
        for (let i = arr.length - 1; i > 0; i--) {
          const j = (i * 7 + bIdx * 3 + 5) % (i + 1);
          const tmp = arr[i];
          arr[i] = arr[j];
          arr[j] = tmp;
        }
        return { ...b, items: arr };
      });
    } else if (mod === "distinct") {
      twigs = twigs.map((b) => {
        const seen = new Set<string>();
        return {
          ...b,
          items: b.items.filter((it) => {
            const k = it.pear ? it.pear.name : "null";
            if (seen.has(k)) return false;
            seen.add(k);
            return true;
          }),
        };
      });
    } else if (mod === "shift-one") {
      twigs = twigs.map((b) => {
        if (b.items.length <= 1) return b;
        return {
          ...b,
          items: [...b.items.slice(1), b.items[0]],
        };
      });
    } else if (mod === "simplify") {
      twigs = twigs.map((b, idx) => {
        const stripped = b.path
          .replace(/[{}]/g, "")
          .split(";")
          .filter(Boolean);
        const nextPath =
          stripped.length > 1
            ? `{${stripped.slice(1).join(";")}}`
            : `{${idx}}`;
        return {
          path: nextPath,
          items: b.items.map((it, itemIdx) => ({
            pear: it.pear
              ? { ...it.pear, site: `${nextPath}[${itemIdx}]` }
              : null,
          })),
        };
      });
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
    } else if (mod === "trim-tree") {
      const buckets = new Map<string, PearTwigItem[]>();
      for (const b of twigs) {
        const parts = b.path.replace(/[{}]/g, "").split(";").filter(Boolean);
        const parentPath =
          parts.length > 1 ? `{${parts.slice(0, -1).join(";")}}` : "{0}";
        const list = buckets.get(parentPath) ?? [];
        list.push(...b.items);
        buckets.set(parentPath, list);
      }
      twigs = Array.from(buckets.entries()).map(([path, items]) => ({
        path,
        items: items.map((it, idx) => ({
          pear: it.pear ? { ...it.pear, site: `${path}[${idx}]` } : null,
        })),
      }));
    } else if (mod === "cull-odd") {
      twigs = twigs.map((b) => ({
        ...b,
        items: b.items.filter((it, idx) => {
          if (!it.pear) return true;
          if (it.pear.kind !== "louver" && b.items.length <= 1) return true;
          return idx % 2 === 0;
        }),
      }));
    }
  }

  return twigs;
}

function applyPinModifiersToList<T>(rawList: T[], mods: PinModifierId[]): T[] {
  let list = [...rawList];
  for (const spec of sortPinModifiers(mods)) {
    const mod = spec.id;
    if (mod === "remove-nulls" || mod === "only-valid") {
      list = list.filter((x) => x !== null && x !== undefined);
    } else if (mod === "reverse") {
      list = list.reverse();
    } else if (mod === "sort") {
      list = list.sort((a, b) => Number(a) - Number(b));
    } else if (mod === "distinct") {
      list = Array.from(new Set(list));
    } else if (mod === "shift-one" && list.length > 1) {
      list = [...list.slice(1), list[0]];
    } else if (mod === "cull-odd") {
      list = list.filter((_, i) => i % 2 === 0);
    }
  }
  return list;
}

function applyScalarTypeModifiers(
  val: number,
  typeMods: string[]
): number {
  let next = val;
  for (const mod of typeMods) {
    if (mod === "clamp-01") next = Math.max(0, Math.min(1, next));
    if (mod === "integer") next = Math.round(next);
    if (mod === "negate") next = -next;
    if (mod === "deg-to-rad") next = Number(((next * Math.PI) / 180).toFixed(4));
  }
  return next;
}

// Safe recursive-descent math expression evaluator (no eval / new Function)
function evaluateMathFormula(exprRaw: string, x: number, y: number): number {
  const src = exprRaw.trim() || "x + y";
  let pos = 0;

  const skipWs = () => {
    while (pos < src.length && /\s/.test(src[pos])) pos += 1;
  };

  const parseExpr = (): number => {
    let left = parseTerm();
    while (true) {
      skipWs();
      const ch = src[pos];
      if (ch === "+") {
        pos += 1;
        left += parseTerm();
      } else if (ch === "-") {
        pos += 1;
        left -= parseTerm();
      } else {
        break;
      }
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parsePower();
    while (true) {
      skipWs();
      const ch = src[pos];
      if (ch === "*") {
        pos += 1;
        left *= parsePower();
      } else if (ch === "/") {
        pos += 1;
        const denom = parsePower();
        left = denom === 0 ? 0 : left / denom;
      } else if (ch === "%") {
        pos += 1;
        const denom = parsePower();
        left = denom === 0 ? 0 : left % denom;
      } else {
        break;
      }
    }
    return left;
  };

  const parsePower = (): number => {
    const base = parseUnary();
    skipWs();
    if (src[pos] === "^") {
      pos += 1;
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  };

  const parseUnary = (): number => {
    skipWs();
    if (src[pos] === "-") {
      pos += 1;
      return -parseUnary();
    }
    if (src[pos] === "+") {
      pos += 1;
      return parseUnary();
    }
    return parsePrimary();
  };

  const parsePrimary = (): number => {
    skipWs();
    if (src[pos] === "(") {
      pos += 1;
      const inner = parseExpr();
      skipWs();
      if (src[pos] === ")") pos += 1;
      return inner;
    }

    const numMatch = src.slice(pos).match(/^\d+(?:\.\d+)?/);
    if (numMatch) {
      pos += numMatch[0].length;
      return Number(numMatch[0]);
    }

    const idMatch = src.slice(pos).match(/^[a-zA-Z_][a-zA-Z0-9_]*/);
    if (idMatch) {
      const id = idMatch[0].toLowerCase();
      pos += idMatch[0].length;
      skipWs();
      if (src[pos] === "(") {
        pos += 1;
        const args: number[] = [];
        skipWs();
        if (src[pos] !== ")") {
          args.push(parseExpr());
          while (true) {
            skipWs();
            if (src[pos] === ",") {
              pos += 1;
              args.push(parseExpr());
            } else {
              break;
            }
          }
        }
        skipWs();
        if (src[pos] === ")") pos += 1;

        const a = args[0] ?? 0;
        const b = args[1] ?? 0;
        const c = args[2] ?? 1;
        switch (id) {
          case "sin":
            return Math.sin(a);
          case "cos":
            return Math.cos(a);
          case "tan":
            return Math.tan(a);
          case "abs":
            return Math.abs(a);
          case "sqrt":
            return Math.sqrt(Math.max(0, a));
          case "round":
            return Math.round(a);
          case "floor":
            return Math.floor(a);
          case "ceil":
            return Math.ceil(a);
          case "min":
            return Math.min(...args);
          case "max":
            return Math.max(...args);
          case "pow":
            return Math.pow(a, b);
          case "clamp":
            return Math.max(b, Math.min(c, a));
          default:
            return a;
        }
      }
      if (id === "x") return x;
      if (id === "y") return y;
      if (id === "pi") return Math.PI;
      if (id === "tau") return Math.PI * 2;
      if (id === "e") return Math.E;
      return 0;
    }

    return 0;
  };

  try {
    const val = parseExpr();
    return Number.isFinite(val) ? Number(val.toFixed(3)) : 0;
  } catch {
    return 0;
  }
}

function synthesizePavilionTwigs(params: PavilionParams): PearTwig[] {
  const floors = Math.max(3, Math.min(14, Math.round(params.floors)));
  const louversPerFloor = Math.max(
    4,
    Math.min(28, Math.round(params.louversPerFloor))
  );
  const effectiveTwist = params.reverseTwist
    ? -params.twistDeg
    : params.twistDeg;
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
        const solarVal = Math.min(
          100,
          Math.round(30 + Math.abs(nx) * 42 + t * 24)
        );
        items.push({
          pear: {
            kind: "louver",
            name: `Cedar Louver ${String(f).padStart(2, "0")}-${String(
              l + 1
            ).padStart(2, "0")}`,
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
          tags: base.metaOverrides.tags
            ? { ...base.metaOverrides.tags }
            : undefined,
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
  const kw =
    pear.meta["Solar.Kw"] ??
    Number((pear.meta["Solar.Radiation"] * 0.085).toFixed(1));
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
    .map(([k, v]) =>
      Array.isArray(v) ? `, ${k}: [${v.join(", ")}]` : `, ${k}: ${String(v)}`
    )
    .join("");
  return `${site} → Pear<Brep> { Building.Floor: ${pear.meta["Building.Floor"]}, Solar.Kw: ${kw}, Axis.Normal#: [${normal[0]}, ${normal[1]}, ${normal[2]}]${extraEntries} }`;
}

function classifyOutputStructure(val: unknown): OutputDataStructure {
  if (isPearPayload(val)) {
    if (val.twigs.length > 1) return "tree";
    const total = val.twigs.reduce((acc, t) => acc + t.items.length, 0);
    return total > 1 ? "twig" : "item";
  }
  if (Array.isArray(val)) {
    return val.length > 1 ? "twig" : "item";
  }
  return "item";
}

export function solveGH2Graph(
  nodes: GH2Node[],
  wires: GH2Wire[],
  options?: { previewDisabled?: boolean }
): GraphSolveResult {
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

  const readInput = (
    node: GH2Node,
    pinId: string
  ): { raw: unknown; mods: PinModifierId[]; typeMods: string[] } => {
    const w = incomingWires.get(node.id)?.find((wire) => wire.toPinId === pinId);
    const modKey = `in:${pinId}`;
    const inMods = node.pinModifiers[modKey] ?? [];
    const typeMods = node.pinTypeModifiers?.[modKey] ?? [];
    const metaOverride = node.pinMetaOverrides?.[modKey];
    if (!w) return { raw: undefined, mods: inMods, typeMods };
    const srcResult = nodeResults[w.fromNodeId];
    let val = srcResult?.outputs[w.fromPinId];

    if (isPearPayload(val)) {
      let nextTwigs = val.twigs;
      let nextParams = val.params;
      if (inMods.length > 0) {
        nextTwigs = applyPinModifiersToTree(nextTwigs, inMods);
        nextParams = mergeModifierEffectsIntoParams(nextParams, inMods);
      }
      if (metaOverride && metaOverride.mode !== "none" && metaOverride.key.trim()) {
        nextTwigs = applyPinMetaOverrideToTwigs(nextTwigs, metaOverride);
        const key = metaOverride.key.trim();
        const parsedVal = parseMetaScalarOrVector(metaOverride.value);
        if (!Array.isArray(parsedVal)) {
          const prevOps = nextParams.metaOverrides?.ops ?? [];
          nextParams = {
            ...nextParams,
            metaOverrides: {
              ...nextParams.metaOverrides,
              ops: [
                ...prevOps,
                { key, value: parsedVal, mode: metaOverride.mode },
              ],
            },
          };
        }
      }
      val = {
        kind: "pear-tree",
        twigs: nextTwigs,
        params: nextParams,
      } satisfies PearPayload;
    } else if (Array.isArray(val) && inMods.length > 0) {
      val = applyPinModifiersToList(val, inMods);
    } else if (typeof val === "number" && typeMods.length > 0) {
      val = applyScalarTypeModifiers(val, typeMods);
    }

    return { raw: val, mods: inMods, typeMods };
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
        const typeMods = node.pinTypeModifiers?.["out:num"] ?? [];
        const val = applyScalarTypeModifiers(
          Number(node.config.value ?? 8),
          typeMods
        );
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

      case "text-input": {
        const rawTxt = node.config.textValue ?? "Timber.Cedar";
        const typeMods = node.pinTypeModifiers?.["out:txt"] ?? [];
        const txt = typeMods.includes("trim-text") ? rawTxt.trim() : rawTxt;
        outputs.txt = txt;
        scalarPreview = `"${txt}"`;
        break;
      }

      case "math-expression": {
        const xIn = readInput(node, "x");
        const yIn = readInput(node, "y");
        collectedMods.push(...xIn.mods, ...yIn.mods);
        const xVal = typeof xIn.raw === "number" ? xIn.raw : 6;
        const yVal = typeof yIn.raw === "number" ? yIn.raw : 2;
        const formula = node.config.expression ?? "x * 6 + y";
        const outMods = node.pinTypeModifiers?.["out:res"] ?? [];
        const res = applyScalarTypeModifiers(
          evaluateMathFormula(formula, xVal, yVal),
          outMods
        );
        outputs.res = res;
        scalarPreview = `f(${xVal}, ${yVal}) = ${res}`;
        break;
      }

      case "construct-series": {
        const sIn = readInput(node, "start");
        const nIn = readInput(node, "step");
        const cIn = readInput(node, "count");
        collectedMods.push(...sIn.mods, ...nIn.mods, ...cIn.mods);

        const start =
          typeof sIn.raw === "number" ? sIn.raw : Number(node.config.seriesStart ?? 1);
        const step =
          typeof nIn.raw === "number" ? nIn.raw : Number(node.config.seriesStep ?? 2);
        const count = Math.max(
          1,
          Math.min(
            24,
            Math.round(
              typeof cIn.raw === "number"
                ? cIn.raw
                : Number(node.config.seriesCount ?? 6)
            )
          )
        );
        const rawList = Array.from({ length: count }, (_, i) =>
          Number((start + i * step).toFixed(2))
        );
        const outMods = node.pinModifiers["out:series"] ?? [];
        collectedMods.push(...outMods);
        const finalSeries = applyPinModifiersToList(rawList, outMods);
        outputs.series = finalSeries;
        scalarPreview = `[${finalSeries.slice(0, 6).join(", ")}${
          finalSeries.length > 6 ? "…" : ""
        }]`;
        break;
      }

      case "construct-vector": {
        const xIn = readInput(node, "x");
        const yIn = readInput(node, "y");
        const zIn = readInput(node, "z");
        collectedMods.push(...xIn.mods, ...yIn.mods, ...zIn.mods);

        let vx =
          typeof xIn.raw === "number" ? xIn.raw : Number(node.config.vecX ?? 0.6);
        let vy =
          typeof yIn.raw === "number" ? yIn.raw : Number(node.config.vecY ?? 0.2);
        let vz =
          typeof zIn.raw === "number" ? zIn.raw : Number(node.config.vecZ ?? 0.8);

        const outTypeMods = node.pinTypeModifiers?.["out:vec"] ?? [];
        if (outTypeMods.includes("unitise")) {
          const mag = Math.hypot(vx, vy, vz);
          if (mag > 1e-6) {
            vx = Number((vx / mag).toFixed(3));
            vy = Number((vy / mag).toFixed(3));
            vz = Number((vz / mag).toFixed(3));
          }
        }
        if (outTypeMods.includes("flip-vec")) {
          vx = Number((-vx).toFixed(3));
          vy = Number((-vy).toFixed(3));
          vz = Number((-vz).toFixed(3));
        }

        const vec: [number, number, number] = [vx, vy, vz];
        outputs.vec = vec;
        scalarPreview = `[${vec.join(", ")}]`;
        break;
      }

      case "base-profile": {
        const wIn = readInput(node, "width");
        const dIn = readInput(node, "depth");
        collectedMods.push(...wIn.mods, ...dIn.mods);
        const w =
          typeof wIn.raw === "number"
            ? wIn.raw
            : Number(node.config.profileWidth ?? 11.2);
        const d =
          typeof dIn.raw === "number"
            ? dIn.raw
            : Number(node.config.profileDepth ?? 8.4);
        const aspect = Math.max(0.6, Math.min(1.6, Number((w / Math.max(1, d) / 1.33).toFixed(2))));
        const planScale = Math.max(0.6, Math.min(1.45, Number(((w + d) / 19.6).toFixed(2))));
        const payload: BaseProfilePayload = {
          kind: "base-profile",
          aspect,
          planScale,
        };
        outputs.profile = payload;
        scalarPreview = `${w.toFixed(1)} × ${d.toFixed(1)} m`;
        break;
      }

      case "louver-mesh": {
        const cIn = readInput(node, "count");
        const sIn = readInput(node, "scale");
        collectedMods.push(...cIn.mods, ...sIn.mods);
        const count = Math.max(
          4,
          Math.min(
            28,
            Math.round(
              typeof cIn.raw === "number"
                ? cIn.raw
                : Number(node.config.louverCount ?? 18)
            )
          )
        );
        const louverScale = Math.max(
          0.55,
          Math.min(
            1.9,
            typeof sIn.raw === "number"
              ? sIn.raw
              : Number(node.config.louverScale ?? 1.15)
          )
        );
        const payload: LouverMeshPayload = {
          kind: "louver-mesh",
          count,
          louverScale,
        };
        outputs.mesh = payload;
        scalarPreview = `${count} blades · ×${louverScale.toFixed(2)}`;
        break;
      }

      case "tower-gen": {
        const fIn = readInput(node, "floors");
        const tIn = readInput(node, "twist");
        const tpIn = readInput(node, "taper");
        const lIn = readInput(node, "louvers");
        const pIn = readInput(node, "profile");
        collectedMods.push(
          ...fIn.mods,
          ...tIn.mods,
          ...tpIn.mods,
          ...lIn.mods,
          ...pIn.mods
        );

        const floorNum = Array.isArray(fIn.raw)
          ? Number(fIn.raw[0])
          : typeof fIn.raw === "number"
          ? fIn.raw
          : DEFAULT_PAVILION_PARAMS.floors;

        const louverCount = isLouverMeshPayload(lIn.raw)
          ? lIn.raw.count
          : typeof lIn.raw === "number"
          ? lIn.raw
          : DEFAULT_PAVILION_PARAMS.louversPerFloor;

        const baseParams: PavilionParams = {
          floors: Math.max(3, Math.min(14, Math.round(floorNum))),
          twistDeg:
            typeof tIn.raw === "number"
              ? Math.max(0, Math.min(120, tIn.raw))
              : DEFAULT_PAVILION_PARAMS.twistDeg,
          taper:
            typeof tpIn.raw === "number"
              ? Math.max(0.5, Math.min(1.1, tpIn.raw))
              : DEFAULT_PAVILION_PARAMS.taper,
          louversPerFloor: Math.max(4, Math.min(28, Math.round(louverCount))),
          planAspect: isBaseProfilePayload(pIn.raw) ? pIn.raw.aspect : 1,
          planScale: isBaseProfilePayload(pIn.raw) ? pIn.raw.planScale : 1,
          louverScale: isLouverMeshPayload(lIn.raw) ? lIn.raw.louverScale : 1,
        };

        const outMods = node.pinModifiers["out:geo"] ?? [];
        collectedMods.push(...outMods);
        const mergedParams = mergeModifierEffectsIntoParams(baseParams, outMods);
        twigs = applyPinModifiersToTree(
          synthesizePavilionTwigs(mergedParams),
          outMods
        );

        outputs.geo = {
          kind: "pear-tree",
          twigs,
          params: mergedParams,
        } satisfies PearPayload;
        break;
      }

      case "rotate-twist": {
        const pearsIn = readInput(node, "pears");
        const angleIn = readInput(node, "angle");
        collectedMods.push(...pearsIn.mods, ...angleIn.mods);

        if (!isPearPayload(pearsIn.raw)) {
          warning = "Connect Pears input";
          break;
        }

        const deltaAngle =
          typeof angleIn.raw === "number"
            ? angleIn.raw
            : Number(node.config.angleDeg ?? 24);

        const nextTwigs = cloneTwigs(pearsIn.raw.twigs);
        for (const twig of nextTwigs) {
          for (const it of twig.items) {
            if (!it.pear) continue;
            for (const [k, v] of Object.entries(it.pear.meta)) {
              if (k.endsWith("#") && Array.isArray(v) && v.length >= 3) {
                it.pear.meta[k] = rotateVectorY(
                  [Number(v[0]) || 0, Number(v[1]) || 0, Number(v[2]) || 0],
                  deltaAngle
                );
              }
            }
          }
        }

        const outMods = node.pinModifiers["out:pears"] ?? [];
        collectedMods.push(...outMods);
        twigs = applyPinModifiersToTree(nextTwigs, outMods);
        outputs.pears = {
          kind: "pear-tree",
          twigs,
          params: mergeModifierEffectsIntoParams(
            {
              ...pearsIn.raw.params,
              twistDeg: Math.max(
                -120,
                Math.min(120, pearsIn.raw.params.twistDeg + deltaAngle)
              ),
            },
            outMods
          ),
        } satisfies PearPayload;
        scalarPreview = `+${deltaAngle}° (# keys rotated)`;
        break;
      }

      case "scale-taper": {
        const pearsIn = readInput(node, "pears");
        const factorIn = readInput(node, "factor");
        collectedMods.push(...pearsIn.mods, ...factorIn.mods);

        if (!isPearPayload(pearsIn.raw)) {
          warning = "Connect Pears input";
          break;
        }

        const factor = Math.max(
          0.55,
          Math.min(
            1.5,
            typeof factorIn.raw === "number"
              ? factorIn.raw
              : Number(node.config.scaleFactor ?? 1.12)
          )
        );

        const nextTwigs = cloneTwigs(pearsIn.raw.twigs);
        for (const twig of nextTwigs) {
          for (const it of twig.items) {
            if (!it.pear) continue;
            for (const [k, v] of Object.entries(it.pear.meta)) {
              if (k.endsWith("#") && Array.isArray(v) && v.length >= 3) {
                it.pear.meta[k] = scaleVector3(
                  [Number(v[0]) || 0, Number(v[1]) || 0, Number(v[2]) || 0],
                  factor
                );
              }
            }
          }
        }

        const outMods = node.pinModifiers["out:pears"] ?? [];
        collectedMods.push(...outMods);
        twigs = applyPinModifiersToTree(nextTwigs, outMods);
        const curScale = pearsIn.raw.params.planScale ?? 1;
        outputs.pears = {
          kind: "pear-tree",
          twigs,
          params: mergeModifierEffectsIntoParams(
            {
              ...pearsIn.raw.params,
              planScale: Number((curScale * factor).toFixed(2)),
            },
            outMods
          ),
        } satisfies PearPayload;
        scalarPreview = `×${factor.toFixed(2)} (# keys scaled)`;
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
        const metaVal = parseMetaScalarOrVector(rawVal);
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
        const nextOps = Array.isArray(metaVal)
          ? prevOps
          : [...prevOps, { key: metaKey, value: metaVal, mode }];
        const nextTags = { ...(prevMeta?.tags ?? {}) };
        if (
          !Array.isArray(metaVal) &&
          (mode === "strong" || nextTags[metaKey] === undefined)
        ) {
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
            ? `${key}: ${extracted.slice(0, 4).join(", ")}${
                extracted.length > 4 ? "…" : ""
              }`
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

      case "looping-cluster": {
        const pearsIn = readInput(node, "pears");
        const repIn = readInput(node, "repeats");
        collectedMods.push(...pearsIn.mods, ...repIn.mods);
        const repeats = Math.max(
          1,
          Math.min(
            6,
            Math.round(
              typeof repIn.raw === "number"
                ? repIn.raw
                : Number(node.config.loopRepeats ?? 3)
            )
          )
        );
        outputs.iters = repeats;

        if (!isPearPayload(pearsIn.raw)) {
          warning = "Connect Pears input";
          scalarPreview = `Repeats: ${repeats}`;
          break;
        }

        let nextTwist = pearsIn.raw.params.twistDeg;
        let nextTaper = pearsIn.raw.params.taper;
        for (let iter = 0; iter < repeats; iter++) {
          nextTwist = Math.min(118, nextTwist + 7);
          nextTaper = Math.max(0.55, Number((nextTaper * 0.96).toFixed(2)));
        }

        const nextTwigs = cloneTwigs(pearsIn.raw.twigs);
        for (const twig of nextTwigs) {
          for (const it of twig.items) {
            if (!it.pear) continue;
            it.pear.meta["Loop.Iterations"] = repeats;
          }
        }

        const outMods = node.pinModifiers["out:pears"] ?? [];
        collectedMods.push(...outMods);
        twigs = applyPinModifiersToTree(nextTwigs, outMods);
        outputs.pears = {
          kind: "pear-tree",
          twigs,
          params: mergeModifierEffectsIntoParams(
            {
              ...pearsIn.raw.params,
              twistDeg: nextTwist,
              taper: nextTaper,
            },
            outMods
          ),
        } satisfies PearPayload;
        scalarPreview = `Loop ×${repeats} → ${nextTwist}°`;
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

        const filteredTwigs = applyPinModifiersToTree(
          pearsIn.raw.twigs,
          outMods
        ).map((twig) => ({
          path: twig.path,
          items: twig.items.filter(
            (it) => it.pear !== null && evaluateDisplayRules(ruleText, it.pear).visible
          ),
        }));
        twigs = filteredTwigs.filter((t) => t.items.length > 0);
        outputs.out = {
          kind: "pear-tree",
          twigs,
          params: mergeModifierEffectsIntoParams(pearsIn.raw.params, outMods),
        } satisfies PearPayload;
        break;
      }

      case "official-spec": {
        const spec = getNodeSpec(node);
        let primaryInput: unknown = undefined;
        let pearInput: PearPayload | null = null;

        for (const inPin of spec.inputs) {
          const read = readInput(node, inPin.id);
          collectedMods.push(...read.mods);
          if (primaryInput === undefined && read.raw !== undefined) {
            primaryInput = read.raw;
          }
          if (!pearInput && isPearPayload(read.raw)) {
            pearInput = read.raw;
          }
        }

        const passThrough = pearInput ?? primaryInput;
        if (passThrough !== undefined) {
          for (const outPin of spec.outputs) {
            const outMods = node.pinModifiers[`out:${outPin.id}`] ?? [];
            collectedMods.push(...outMods);
            if (isPearPayload(passThrough)) {
              const modified = applyPinModifiersToTree(passThrough.twigs, outMods);
              twigs = modified;
              outputs[outPin.id] = {
                kind: "pear-tree",
                twigs: modified,
                params: mergeModifierEffectsIntoParams(passThrough.params, outMods),
              } satisfies PearPayload;
            } else {
              outputs[outPin.id] = passThrough;
            }
          }
          if (!isPearPayload(passThrough)) {
            scalarPreview = Array.isArray(passThrough)
              ? `${passThrough.length} items (pass-through)`
              : `${String(passThrough)} (pass-through)`;
          }
        } else {
          scalarPreview = "Spec Reference · Wire In → Out pass-through";
        }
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
    const outputStructures: Record<string, OutputDataStructure> = {};
    for (const [pinId, outVal] of Object.entries(outputs)) {
      if (isPearPayload(outVal)) {
        outputTwigCounts[pinId] = outVal.twigs.length;
      }
      outputStructures[pinId] = classifyOutputStructure(outVal);
    }

    nodeResults[node.id] = {
      nodeId: node.id,
      outputs,
      outputTwigCounts,
      outputStructures,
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
  const activeDot = dotNodes.find((n) =>
    isPearPayload(nodeResults[n.id]?.outputs.dots)
  );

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
        wireframeGhost: Boolean(options?.previewDisabled || activeDisplay.previewHidden),
      };
    }
  } else {
    const fallbackNode = nodes.find((n) =>
      Object.values(nodeResults[n.id]?.outputs ?? {}).some(isPearPayload)
    );
    if (fallbackNode) {
      const payload = Object.values(
        nodeResults[fallbackNode.id].outputs
      ).find(isPearPayload);
      if (payload) {
        viewportParams = {
          ...payload.params,
          wireframeGhost: Boolean(options?.previewDisabled),
        };
      }
    }
  }

  if (options?.previewDisabled) {
    viewportParams.wireframeGhost = true;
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
