export type HabitArchitecture =
  | "pin"
  | "angle"
  | "pear"
  | "loop"
  | "wireless"
  | "display"
  | "async"
  | "constraint"
  | "field"
  | "zoom";

export interface VisualHabit {
  id: string;
  pill: string;
  arch: HabitArchitecture;
  /** Corresponding Act 2 Shift index (0..7) */
  shiftIndex: number;
  gh1Label: string;
  gh2Label: string;
  replace: string;
  workflow: string;
  why: string;
  how: string;
  tip: string;
}

/**
 * 18 visual GH1-to-GH2 muscle-memory habits (zero scripting).
 * Strict ASD-STE100 active voice, zero contractions, zero marketing fluff.
 */
export const VISUAL_HABITS: VisualHabit[] = [
  {
    id: "nulls",
    pill: "remove nulls & empty branches",
    arch: "pin",
    shiftIndex: 1,
    gh1Label: "Clean Tree",
    gh2Label: "Loft · Pin Ø",
    replace:
      "Remove the standalone Clean Tree box. Turn on the inline Ø pip on the receiving input pin.",
    workflow:
      "Your graph stays clean and null removal always runs first in fixed pin order.",
    why: "GH1 stops lofts and booleans when null items enter a list, so you place Clean Tree boxes everywhere.",
    how: "GH2 tracks a native null state inside every Pear and lets you strip nulls directly on the input pin.",
    tip: "Keep null Pears until the final geometry node so list indices stay aligned upstream.",
  },
  {
    id: "radians",
    pill: "convert degrees to radians",
    arch: "angle",
    shiftIndex: 2,
    gh1Label: "Radians",
    gh2Label: "Native ∠ 90°",
    replace:
      "Delete Radians and Degrees converter nodes. Wire degree values straight into ∠ Angle pins.",
    workflow:
      "Read and edit rotation angles directly in degrees without silent unit mistakes.",
    why: "GH1 rotation components expect raw radian floats, forcing manual conversion on every rotation.",
    how: "Angle is a native data type in GH2 that carries its own unit automatically.",
    tip: "Look for the emerald ∠ badge on Rotate and Twist pins to confirm native degree input.",
  },
  {
    id: "parallel",
    pill: "keep materials in a parallel tree",
    arch: "pear",
    shiftIndex: 0,
    gh1Label: "Geo + Mat Trees",
    gh2Label: "Pear Metadata",
    replace:
      "Merge separate geometry and attribute trees into one Pear stream with embedded metadata.",
    workflow:
      "Cull, sort, or filter ribs freely. Each Pear keeps its material and zone locked together.",
    why: "GH1 items hold only raw geometry, so attributes travel in fragile parallel lists that drift.",
    how: "Every GH2 item is a Pear that bundles value, null state, and typed metadata keys together.",
    tip: "Attach Layer, Material, and Zone keys early so Display Rules and Bake read them automatically.",
  },
  {
    id: "anemone",
    pill: "use Anemone to run a loop",
    arch: "loop",
    shiftIndex: 3,
    gh1Label: "Anemone Start/End",
    gh2Label: "Loop ×36 Cluster",
    replace:
      "Replace external Anemone or HoopSnake plugins with a native GH2 Loop Cluster.",
    workflow:
      "Share iterative definitions with any Rhino 9 studio without plugin install errors.",
    why: "GH1 blocks cyclic wires, forcing third-party plugins for growth or relaxation loops.",
    how: "GH2 Clusters support native feedback loops with fixed iteration counts or Boolean stop pins.",
    tip: "Keep one clean iteration inside the Cluster and wire a distance threshold to the stop pin.",
  },
  {
    id: "wires",
    pill: "hide long wires across the canvas",
    arch: "wireless",
    shiftIndex: 3,
    gh1Label: "Hidden Long Wire",
    gh2Label: "Shout ⇢ Listen",
    replace:
      "Replace faint hidden wires and relays with named Shout and Listen pairs.",
    workflow:
      "Trace every cross-canvas jump by name instead of hunting invisible wires.",
    why: "Long crossing wires clutter large GH1 graphs, so users hide them and lose readability.",
    how: "Shout broadcasts a named value globally and Listen receives it anywhere, even across files.",
    tip: "Use clear names such as [Spine] or [Level_Height] on Shout channels for team clarity.",
  },
  {
    id: "preview",
    pill: "style geometry with Custom Preview",
    arch: "display",
    shiftIndex: 4,
    gh1Label: "Custom Preview",
    gh2Label: "Display Rules",
    replace:
      "Delete scattered Custom Preview and Colour Swatch nodes. Use metadata Display Rules.",
    workflow:
      "Switch between Travertine, Torsion, and Daylight views without rewiring geometry.",
    why: "GH1 needs dead-end preview branches just to color geometry in the viewport.",
    how: "GH2 Display Rules assign colors, line weights, and dash styles directly from Pear metadata.",
    tip: "Create named Display Rule presets for Presentation, Structural Check, and Fabrication.",
  },
  {
    id: "bake",
    pill: "bake geometry to layers with Elefront",
    arch: "pear",
    shiftIndex: 0,
    gh1Label: "Elefront Bake",
    gh2Label: "Native Meta Bake",
    replace:
      "Replace third-party baking plugins with native GH2 Metadata-Aware Bake.",
    workflow:
      "Bake directly to structured Rhino 9 layers, object names, and display colors in one step.",
    why: "GH1 Bake drops raw geometry onto one active layer unless external plugins are installed.",
    how: "GH2 Bake reads Layer, Name, and Color keys stored directly inside each Pear.",
    tip: "Verify layer names in the Pear Inspector before baking large facade sets.",
  },
  {
    id: "pinorder",
    pill: "reverse, simplify, and graft in order",
    arch: "pin",
    shiftIndex: 1,
    gh1Label: "3 Utility Boxes",
    gh2Label: "Fixed Pin Order",
    replace:
      "Collapse chained Reverse, Simplify, and Graft boxes into inline pips on one input pin.",
    workflow:
      "Modifiers always run in one fixed sequence: Ø → ⇄ → ÷ → S → ↑.",
    why: "In GH1, reordering three utility boxes silently changes the output tree.",
    how: "GH2 enforces a single predictable execution order inside every input pin.",
    tip: "Read active pips on a pin from left to right to verify the exact data transform.",
  },
  {
    id: "freeze",
    pill: "wait while one branch freezes Rhino",
    arch: "async",
    shiftIndex: 5,
    gh1Label: "1-Thread Lock",
    gh2Label: "Async + Cancel",
    replace:
      "Remove Data Dams used only to prevent freezes. Rely on parallel Async Solve.",
    workflow:
      "Keep panning and adjusting sliders while heavy geometry solves across all CPU cores.",
    why: "GH1 evaluates on one thread and locks the entire Rhino window until finished.",
    how: "GH2 evaluates components asynchronously across all cores and lets you Cancel live.",
    tip: "Click Cancel immediately if an accidental cross-reference starts a heavy boolean.",
  },
  {
    id: "interop",
    pill: "pass geometry between two files",
    arch: "wireless",
    shiftIndex: 7,
    gh1Label: "Data Dam / Relay",
    gh2Label: ".ghdata Interop",
    replace:
      "Exchange live geometry between GH1 and GH2 using native .ghdata files.",
    workflow:
      "Migrate large projects one module at a time while both versions run side by side.",
    why: "Teams cannot rebuild years of production GH1 graphs overnight.",
    how: "Rhino 9 reads and writes .ghdata files natively in both GH1 and GH2.",
    tip: "Write a .ghdata file from your legacy GH1 site massing and read it live in GH2.",
  },
  {
    id: "cull",
    pill: "cull items with a boolean pattern",
    arch: "pin",
    shiftIndex: 1,
    gh1Label: "Cull Pattern",
    gh2Label: "Inline Pin Cull ÷",
    replace:
      "Use the inline ÷ Pin Modifier or Pear-safe cull so attributes stay aligned.",
    workflow:
      "Skip alternating items without duplicating Cull Pattern for separate attribute lists.",
    why: "GH1 requires separate Cull Pattern and Boolean Panel boxes for simple interval skips.",
    how: "GH2 supports inline culling on pins while keeping surviving Pear metadata locked.",
    tip: "Combine Ø and ÷ on the same pin to remove nulls first, then cull cleanly.",
  },
  {
    id: "inspect",
    pill: "inspect hidden item properties",
    arch: "pear",
    shiftIndex: 5,
    gh1Label: "Panel + Deconstruct",
    gh2Label: "Pear Inspector",
    replace:
      "Replace temporary Panels and Param Viewers with the inline Pear Inspector.",
    workflow:
      "Hover any pin or 3D rib to read Site address, value, null state, and all metadata keys.",
    why: "GH1 Param Viewer shows only branch counts and hides attached attributes.",
    how: "GH2 displays Tree paths, Twig counts, and Pear metadata together in one inspector.",
    tip: "Use the Pear Inspector before baking to confirm every rib carries a valid Zone key.",
  },
  {
    id: "copycolor",
    pill: "copy display colors across branches",
    arch: "display",
    shiftIndex: 4,
    gh1Label: "Create Material",
    gh2Label: "Inherited Pear Meta",
    replace:
      "Stop copying material lists across branches. Inherit Pear metadata downstream.",
    workflow:
      "When a rib splits or extrudes, child geometry inherits its parent Pear attributes.",
    why: "GH1 loses material assignments whenever geometry is transformed or subdivided.",
    how: "GH2 propagates Pear metadata automatically through geometric operations.",
    tip: "Assign base material metadata once at the source curves.",
  },
  {
    id: "flatten",
    pill: "flatten a tree and lose branch order",
    arch: "pin",
    shiftIndex: 1,
    gh1Label: "Flatten Tree",
    gh2Label: "Structured Twigs",
    replace:
      "Avoid early Flatten boxes. Keep Twigs structured and flatten only on the final pin.",
    workflow:
      "Preserve bay and floor grouping across the entire definition.",
    why: "Early Flatten components in GH1 destroy branch context for every downstream node.",
    how: "GH2 keeps ordered Twigs clean and lets you apply ↓ Flatten locally on the final pin.",
    tip: "Use Simplify (S) before resorting to Flatten so meaningful branch levels stay intact.",
  },
  {
    id: "constraints",
    pill: "lock geometry with manual slider limits",
    arch: "constraint",
    shiftIndex: 6,
    gh1Label: "Slider + Re-Trim",
    gh2Label: "Constraint System",
    replace:
      "Replace fragile slider clamping and manual trim checks with a native GH2 Constraint System.",
    workflow:
      "Anchor base portals to datum planes and hold Degrees of Freedom at zero automatically.",
    why: "GH1 lacks a native 2D constraint solver, so extreme slider ranges break geometry limits.",
    how: "GH2 solves coincident, tangent, parallel, and dimensional rules natively with live DOF status.",
    tip: "Verify DOF reaches zero before driving a constrained sketch with external inputs.",
  },
  {
    id: "fields",
    pill: "deform ribs with a field or expression",
    arch: "field",
    shiftIndex: 2,
    gh1Label: "Expression f(x)",
    gh2Label: "Vector Fields & Functions",
    replace:
      "Replace chained Expression and Distance-Remap clusters with native Scalar and Vector Fields.",
    workflow:
      "Combine noise, clipping, and operator fields cleanly without raw math string boxes.",
    why: "GH1 expressions hide unit assumptions and require rebuilding distance falloffs from scratch.",
    how: "GH2 provides first-class Fields, Univariate Functions, and Statistical Distributions.",
    tip: "Use a Clipping Field to limit deformation strictly to the central bridge span.",
  },
  {
    id: "zoomui",
    pill: "manage growing inputs on one component",
    arch: "zoom",
    shiftIndex: 7,
    gh1Label: "Context Menu Hunt",
    gh2Label: "Zoomable UI (+ / − Pins)",
    replace:
      "Add or remove component pins directly on the node with inline Zoomable UI controls.",
    workflow:
      "Expand inputs and inspect component settings without opening nested right-click menus.",
    why: "GH1 hides optional parameters and widget controls inside deep context menus.",
    how: "GH2 exposes Zoomable UI pin controls and Component Inspector panels directly on canvas.",
    tip: "Use inline + and − controls on Merge, Entwine, and Group inputs to keep graphs compact.",
  },
  {
    id: "legacygh1",
    pill: "run legacy GH1 nodes inside a GH2 file",
    arch: "wireless",
    shiftIndex: 7,
    gh1Label: "Legacy .gh Plugins",
    gh2Label: "GH1 Interop + .ghdata",
    replace:
      "Keep legacy GH1 plugin modules running in GH1 and stream live geometry to GH2 via .ghdata.",
    workflow:
      "Preserve production Ladybug or Kangaroo branches while moving core geometry to GH2.",
    why: "GH1 third-party .gha plugins target an incompatible SDK and cannot load natively in GH2.",
    how: "Rhino 9 runs GH1 and GH2 side by side and exchanges typed geometry cleanly through .ghdata.",
    tip: "Isolate plugin-dependent steps in one small GH1 file that writes a shared .ghdata stream.",
  },
];

export function matchLocalHabit(query: string): {
  why: string;
  how: string;
  tip: string;
  matchedHabit?: VisualHabit;
} {
  const l = query.toLowerCase();
  const findById = (id: string) => VISUAL_HABITS.find((h) => h.id === id);

  let matched: VisualHabit | undefined;
  if (l.includes("null") || l.includes("clean")) matched = findById("nulls");
  else if (l.includes("rad") || l.includes("deg") || l.includes("angle"))
    matched = findById("radians");
  else if (
    l.includes("pear") ||
    l.includes("meta") ||
    l.includes("parallel") ||
    l.includes("attr")
  )
    matched = findById("parallel");
  else if (
    l.includes("loop") ||
    l.includes("anemone") ||
    l.includes("hoopsnake")
  )
    matched = findById("anemone");
  else if (
    l.includes("wire") ||
    l.includes("shout") ||
    l.includes("listen") ||
    l.includes("relay") ||
    l.includes("telepathy")
  )
    matched = findById("wires");
  else if (
    l.includes("preview") ||
    l.includes("color") ||
    l.includes("swatch") ||
    l.includes("display")
  )
    matched = findById("preview");
  else if (l.includes("bake") || l.includes("elefront") || l.includes("layer"))
    matched = findById("bake");
  else if (
    l.includes("graft") ||
    l.includes("reverse") ||
    l.includes("simplify") ||
    l.includes("pin")
  )
    matched = findById("pinorder");
  else if (
    l.includes("freeze") ||
    l.includes("slow") ||
    l.includes("async") ||
    l.includes("cancel") ||
    l.includes("dam")
  )
    matched = findById("freeze");
  else if (l.includes("constraint") || l.includes("dof") || l.includes("limit"))
    matched = findById("constraints");
  else if (
    l.includes("field") ||
    l.includes("expression") ||
    l.includes("deform") ||
    l.includes("wave")
  )
    matched = findById("fields");
  else if (
    l.includes("zoom") ||
    l.includes("menu") ||
    l.includes("input") ||
    l.includes("widget")
  )
    matched = findById("zoomui");
  else if (l.includes("plugin") || l.includes("legacy") || l.includes("gha"))
    matched = findById("legacygh1");
  else if (l.includes("file") || l.includes("ghdata") || l.includes("interop"))
    matched = findById("interop");
  else if (l.includes("cull")) matched = findById("cull");
  else if (
    l.includes("inspect") ||
    l.includes("panel") ||
    l.includes("viewer")
  )
    matched = findById("inspect");
  else if (l.includes("flatten") || l.includes("twig") || l.includes("branch"))
    matched = findById("flatten");

  if (matched) {
    return {
      why: matched.why,
      how: matched.how,
      tip: matched.tip,
      matchedHabit: matched,
    };
  }

  return {
    why: "GH1 separates geometry, display, and attributes into extra helper nodes across the canvas.",
    how: "GH2 unifies these habits into Pears, inline Pin Modifiers, Shout and Listen channels, Constraints, and Display Rules.",
    tip: "Try searching a specific GH1 component such as Clean Tree, Radians, Anemone, Custom Preview, or Constraint.",
  };
}
