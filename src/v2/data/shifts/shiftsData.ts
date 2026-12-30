import type { CameraPreset } from "@/v2/engine/pavilionScene";

export interface ShiftMetric {
  value: string;
  label: string;
}

export interface ShiftStepCopy {
  title: string;
  body: string;
  metrics?: [ShiftMetric, ShiftMetric, ShiftMetric];
}

export interface ShiftDefinition {
  id: number; // 1..8
  index: number; // 0..7
  key:
    | "pears"
    | "pins"
    | "types"
    | "globals"
    | "display"
    | "async"
    | "constraints"
    | "interop";
  tabLabel: string;
  shortTitle: string;
  docTopicCount: number;
  camera: CameraPreset;
  steps: [ShiftStepCopy, ShiftStepCopy, ShiftStepCopy];
}

export interface OfficialPinModifierRow {
  order: number;
  symbol: string;
  name: string;
  stage: "Clean" | "Order" | "Structure" | "Filter";
  effect: string;
}

/**
 * All 13 official GH2 Pin Modifiers in fixed internal execution order.
 * Surfaced inside Shift 02's on-demand Spec Sheet.
 */
export const OFFICIAL_PIN_MODIFIERS: OfficialPinModifierRow[] = [
  {
    order: 1,
    symbol: "Ø",
    name: "Remove Nulls",
    stage: "Clean",
    effect: "Remove null Pears before empty-branch checks run.",
  },
  {
    order: 2,
    symbol: "∅",
    name: "Remove Empty",
    stage: "Clean",
    effect: "Drop empty {} Twigs after null removal completes.",
  },
  {
    order: 3,
    symbol: "✓",
    name: "Only Valid",
    stage: "Clean",
    effect: "Filter invalid geometry and NaN numeric entries.",
  },
  {
    order: 4,
    symbol: "⇄",
    name: "Reverse",
    stage: "Order",
    effect: "Invert Pear order inside each Twig.",
  },
  {
    order: 5,
    symbol: "⇅",
    name: "Sort",
    stage: "Order",
    effect: "Order Pears deterministically by value or sort key.",
  },
  {
    order: 6,
    symbol: "⤮",
    name: "Jitter",
    stage: "Order",
    effect: "Shuffle Pears inside each Twig with a repeatable seed.",
  },
  {
    order: 7,
    symbol: "≠",
    name: "Distinct",
    stage: "Order",
    effect: "Keep only unique Pears inside each Twig.",
  },
  {
    order: 8,
    symbol: "↷",
    name: "Shift (+1)",
    stage: "Order",
    effect: "Wrap Twig items cyclically by one index.",
  },
  {
    order: 9,
    symbol: "S",
    name: "Simplify",
    stage: "Structure",
    effect: "Remove shared leading path indices across all Twigs.",
  },
  {
    order: 10,
    symbol: "↓",
    name: "Flatten",
    stage: "Structure",
    effect: "Merge all Twigs into a single {0} Twig.",
  },
  {
    order: 11,
    symbol: "↑",
    name: "Graft",
    stage: "Structure",
    effect: "Place each Pear into its own {path;i}[0] Twig.",
  },
  {
    order: 12,
    symbol: "⌫",
    name: "Trim Tree",
    stage: "Structure",
    effect: "Collapse the deepest path level and merge sibling Twigs.",
  },
  {
    order: 13,
    symbol: "÷",
    name: "Cull Odd",
    stage: "Filter",
    effect: "Remove every odd-indexed Pear in each Twig.",
  },
];

/**
 * All 8 Act 2 visual shifts in strict ASD-STE100 active voice.
 * Zero contractions. Zero marketing language. Visual Grasshopper workflows only.
 */
export const SHIFTS_DATA: ShiftDefinition[] = [
  {
    id: 1,
    index: 0,
    key: "pears",
    tabLabel: "01 PEARS",
    shortTitle: "Pears and Metadata",
    docTopicCount: 12,
    camera: { theta: 0.42, phi: 1.26, radius: 15.8, lookX: -0.5, lookY: 0.45, fov: 38 },
    steps: [
      {
        title: "Parallel Trees Desync",
        body: "GH1 stores geometry and attributes in separate Data Trees. Remove items from one tree and the other trees shift out of alignment.",
      },
      {
        title: "Atomic Pear Stream",
        body: "In GH2, each item is a Pear. A Pear holds value, null state, and typed metadata together inside one Twig.",
      },
      {
        title: "Metadata-Aware Bake",
        body: "Remove ribs with zero mismatch. Bake writes Pear metadata directly to Rhino 9 layers, object names, and attributes.",
        metrics: [
          { value: "3 → 1", label: "TREES" },
          { value: "NONE", label: "DESYNC" },
          { value: "META-AWARE", label: "BAKE" },
        ],
      },
    ],
  },
  {
    id: 2,
    index: 1,
    key: "pins",
    tabLabel: "02 PINS",
    shortTitle: "Pin Modifiers",
    docTopicCount: 8,
    camera: { theta: 0.66, phi: 1.22, radius: 18.4, lookX: -0.3, lookY: 0.55, fov: 38 },
    steps: [
      {
        title: "Separate Utility Boxes",
        body: "GH1 places five utility components before one input. Reordering boxes on the canvas silently alters the tree result.",
      },
      {
        title: "Inline Pin Modifiers",
        body: "GH2 moves all thirteen Pin Modifiers onto the input pin. Every active pip executes in one fixed internal sequence.",
      },
      {
        title: "Fixed Order, Two Nodes",
        body: "Read the full data logic directly on the receiving pin. Compare the GH1 ghost wireframe to verify five deleted boxes.",
        metrics: [
          { value: "7 → 2", label: "NODES" },
          { value: "6 → 2", label: "WIRES" },
          { value: "FIXED", label: "RUN ORDER" },
        ],
      },
    ],
  },
  {
    id: 3,
    index: 2,
    key: "types",
    tabLabel: "03 TYPES",
    shortTitle: "Native Types and Fields",
    docTopicCount: 28,
    camera: { theta: -0.36, phi: 1.20, radius: 17.6, lookX: 0.4, lookY: 0.52, fov: 38 },
    steps: [
      {
        title: "Manual Unit Converters",
        body: "GH1 passes raw floats for angles and requires Radians boxes and custom expressions to drive scalar or vector fields.",
      },
      {
        title: "Native Angles and Fields",
        body: "GH2 introduces native Angle, Colour, Duration, Unit System, and Field types. Edit twist directly in degrees with zero conversion.",
      },
      {
        title: "Direct Field Modulation",
        body: "Wire degree sliders and vector fields straight into geometry nodes. Type conversions remain explicit and unit-safe.",
        metrics: [
          { value: "0", label: "RADIAN NODES" },
          { value: "NATIVE", label: "∠ ANGLE" },
          { value: "LIVE", label: "FIELD WAVE" },
        ],
      },
    ],
  },
  {
    id: 4,
    index: 3,
    key: "globals",
    tabLabel: "04 GLOBALS",
    shortTitle: "Shout, Listen, and Loops",
    docTopicCount: 1,
    camera: { theta: 0.16, phi: 1.24, radius: 22.0, lookX: 0.0, lookY: 0.50, fov: 38 },
    steps: [
      {
        title: "Long Wires and Plugins",
        body: "GH1 graphs accumulate crossing relay wires across the canvas. Iterative loops require external plugins such as Anemone.",
      },
      {
        title: "Shout, Listen, and Loops",
        body: "Shout broadcasts a named value wirelessly. Listen collects globals, .3dm geometry, and text files. Clusters loop natively.",
      },
      {
        title: "Modular Linked Files",
        body: "Split large models into clean files linked by Shout and Listen. Run iterative rib growth from 20 to 52 with zero plugins.",
        metrics: [
          { value: "5 → 0", label: "RELAYS" },
          { value: "0", label: "PLUGINS" },
          { value: ".3dm / .txt", label: "SOURCES" },
        ],
      },
    ],
  },
  {
    id: 5,
    index: 4,
    key: "display",
    tabLabel: "05 DISPLAY",
    shortTitle: "Display Rules",
    docTopicCount: 7,
    camera: { theta: 0.56, phi: 1.08, radius: 18.6, lookX: -0.2, lookY: 0.45, fov: 38 },
    steps: [
      {
        title: "Dead-End Preview Branches",
        body: "GH1 requires scattered Custom Preview and Colour Swatch nodes to color geometry. Visual overrides drift from source data.",
      },
      {
        title: "Metadata Display Rules",
        body: "GH2 Display Rules style surfaces, curves, strokes, and gradients directly from Pear metadata without extra preview geometry.",
      },
      {
        title: "Instant Viewport Presets",
        body: "Switch between Travertine, Torsion, and Daylight rules in one sweep while the underlying pavilion geometry stays untouched.",
        metrics: [
          { value: "0", label: "PREVIEW HACKS" },
          { value: "RULE-DRIVEN", label: "STYLING" },
          { value: "16ms", label: "WAVE SWEEP" },
        ],
      },
    ],
  },
  {
    id: 6,
    index: 5,
    key: "async",
    tabLabel: "06 ASYNC",
    shortTitle: "Async Solve and Scope",
    docTopicCount: 1,
    camera: { theta: -0.52, phi: 1.12, radius: 16.8, lookX: 0.25, lookY: 0.48, fov: 38 },
    steps: [
      {
        title: "Single-Thread UI Lock",
        body: "GH1 evaluates components on one thread. Heavy operations freeze the Rhino viewport and block slider input until completion.",
      },
      {
        title: "Parallel Cores and Cancel",
        body: "GH2 evaluates immutable data asynchronously across all CPU cores. Cancel a slow solve immediately without crashing Rhino.",
      },
      {
        title: "Live Pear Scope",
        body: "Move the pointer over any 3D rib to inspect its Site address, Zone, Torsion#, and Material directly in the viewport.",
        metrics: [
          { value: "8 CORES", label: "PARALLEL" },
          { value: "LIVE", label: "CANCEL" },
          { value: "ZERO", label: "UI FREEZE" },
        ],
      },
    ],
  },
  {
    id: 7,
    index: 6,
    key: "constraints",
    tabLabel: "07 CONSTRAINTS",
    shortTitle: "Constraint Systems",
    docTopicCount: 6,
    camera: { theta: 0.78, phi: 1.28, radius: 17.8, lookX: -0.35, lookY: 0.35, fov: 38 },
    steps: [
      {
        title: "Manual Trim Workarounds",
        body: "GH1 has no native geometric constraint solver. Extreme slider ranges push portals off the plinth or exceed structural torsion limits.",
      },
      {
        title: "Native Constraint Systems",
        body: "GH2 solves geometric rules and Degrees of Freedom natively. Anchor fixed points, tangency, and dimensional limits in one solver.",
      },
      {
        title: "Locked Equilibrium (DOF: 0)",
        body: "Lock both base portals flat to the wet-basalt plinth and clamp center torsion at or below 72 degrees with emerald confirmation.",
        metrics: [
          { value: "DOF: 0", label: "SOLVED" },
          { value: "≤ 72°", label: "TORSION CAP" },
          { value: "NATIVE", label: "2D SOLVER" },
        ],
      },
    ],
  },
  {
    id: 8,
    index: 7,
    key: "interop",
    tabLabel: "08 INTEROP",
    shortTitle: ".ghdata Interop and UX",
    docTopicCount: 3,
    camera: { theta: 0.24, phi: 1.16, radius: 19.4, lookX: 0.0, lookY: 0.50, fov: 38 },
    steps: [
      {
        title: "Isolated Legacy Files",
        body: "GH1 .gh files and plugins cannot load directly into GH2. Rebuilding an entire production definition in one pass creates risk.",
      },
      {
        title: "Native .ghdata Bridge",
        body: "Exchange live geometry and data side by side between GH1 and GH2 with .ghdata files while using Zoomable UI inline controls.",
      },
      {
        title: "Incremental Studio Migration",
        body: "Sync upstream GH1 site massing into GH2 modules one stage at a time. Expand pins directly on canvas nodes without context menus.",
        metrics: [
          { value: ".ghdata", label: "LIVE BRIDGE" },
          { value: "SIDE-BY-SIDE", label: "RHINO 9" },
          { value: "ZOOMABLE", label: "INLINE UI" },
        ],
      },
    ],
  },
];
