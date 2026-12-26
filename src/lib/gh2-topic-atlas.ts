export type TopicAtlasCategoryId =
  | "data-meta"
  | "modifiers-conversions"
  | "display-baking"
  | "geometry-constraints"
  | "interface-docs"
  | "scripting-solver";

export interface TopicAtlasCategoryMeta {
  id: TopicAtlasCategoryId;
  label: string;
  iconKey: string;
}

export const TOPIC_ATLAS_CATEGORIES: TopicAtlasCategoryMeta[] = [
  { id: "data-meta", label: "Data & Meta", iconKey: "package" },
  {
    id: "modifiers-conversions",
    label: "Modifiers & Conversions",
    iconKey: "sliders",
  },
  { id: "display-baking", label: "Display & Baking", iconKey: "eye" },
  {
    id: "geometry-constraints",
    label: "Geometry & Constraints",
    iconKey: "compass",
  },
  { id: "interface-docs", label: "Interface & Docs", iconKey: "book" },
  { id: "scripting-solver", label: "Scripting & Solver", iconKey: "cpu" },
];

export interface TopicAtlasItem {
  slug: string;
  title: string;
  summary: string;
  url: string;
  categoryId: TopicAtlasCategoryId;
  shortTag: string;
  iconKey: string;
  equation: {
    gh1: string;
    gh2: string;
  };
}

interface TopicMetaSpec {
  categoryId: TopicAtlasCategoryId;
  shortTag: string;
  iconKey: string;
  equation: { gh1: string; gh2: string };
}

const TOPIC_METADATA_MAP: Record<string, TopicMetaSpec> = {
  // Data & Meta (11)
  metadata: {
    categoryId: "data-meta",
    shortTag: "Atomic Pear attributes (#)",
    iconKey: "tag",
    equation: { gh1: "Parallel Trees", gh2: "Pear Meta Data" },
  },
  xmetanameconversions: {
    categoryId: "data-meta",
    shortTag: "Word.Casing key casts",
    iconKey: "hash",
    equation: { gh1: "Raw Strings", gh2: "Meta Name Merit" },
  },
  xbooleanconversions: {
    categoryId: "data-meta",
    shortTag: "Null-aware Boolean casts",
    iconKey: "toggle",
    equation: { gh1: "Implicit Bool", gh2: "Ranked Bool Cast" },
  },
  xintegerconversions: {
    categoryId: "data-meta",
    shortTag: "Rounding & integer casts",
    iconKey: "hash",
    equation: { gh1: "Silent Round", gh2: "Ranked Int Cast" },
  },
  xnumberconversions: {
    categoryId: "data-meta",
    shortTag: "Numeric float cast table",
    iconKey: "hash",
    equation: { gh1: "Panel Text", gh2: "64-Bit Float Merit" },
  },
  xcomplexnumberconversions: {
    categoryId: "data-meta",
    shortTag: "Real-imaginary cast merit",
    iconKey: "sigma",
    equation: { gh1: "Manual Split", gh2: "Complex Cast" },
  },
  xintervalconversions: {
    categoryId: "data-meta",
    shortTag: "Domain [t0..t1] cast rules",
    iconKey: "brackets",
    equation: { gh1: "Manual Bounds", gh2: "Interval Merit" },
  },
  xrandomconversions: {
    categoryId: "data-meta",
    shortTag: "Deterministic random casts",
    iconKey: "sparkles",
    equation: { gh1: "Seed Node", gh2: "Random Type Cast" },
  },
  xdurationconversions: {
    categoryId: "data-meta",
    shortTag: "Time-span conversion rules",
    iconKey: "clock",
    equation: { gh1: "Raw Seconds", gh2: "Duration Cast" },
  },
  xcdistributionconversions: {
    categoryId: "data-meta",
    shortTag: "Continuous distribution casts",
    iconKey: "activity",
    equation: { gh1: "Graph Mapper", gh2: "C-Distribution" },
  },
  xddistributionconversions: {
    categoryId: "data-meta",
    shortTag: "Discrete probability casts",
    iconKey: "activity",
    equation: { gh1: "Weighted List", gh2: "D-Distribution" },
  },

  // Modifiers & Conversions (14)
  absolutetolerancepin: {
    categoryId: "modifiers-conversions",
    shortTag: "Explicit linear AbsTol pin",
    iconKey: "target",
    equation: { gh1: "Hidden DocTol", gh2: "Explicit AbsTol Pin" },
  },
  angulartolerancepin: {
    categoryId: "modifiers-conversions",
    shortTag: "Explicit angle tolerance pin",
    iconKey: "compass",
    equation: { gh1: "Doc Angle Tol", gh2: "Angular Tol Pin" },
  },
  relativetolerancepin: {
    categoryId: "modifiers-conversions",
    shortTag: "Proportional tolerance pin",
    iconKey: "target",
    equation: { gh1: "Fixed Epsilon", gh2: "Relative Tol Pin" },
  },
  unitsystempin: {
    categoryId: "modifiers-conversions",
    shortTag: "Per-pin Rhino unit scale",
    iconKey: "ruler",
    equation: { gh1: "Doc Units Only", gh2: "Unit System Pin" },
  },
  binwidthpin: {
    categoryId: "modifiers-conversions",
    shortTag: "Histogram bin-size pin",
    iconKey: "sliders",
    equation: { gh1: "Manual Partition", gh2: "Bin Width Pin" },
  },
  xunitsystemconversions: {
    categoryId: "modifiers-conversions",
    shortTag: "Unit conversion merit",
    iconKey: "ruler",
    equation: { gh1: "Scale Factor", gh2: "Unit System Cast" },
  },
  xangleconversions: {
    categoryId: "modifiers-conversions",
    shortTag: "Radian/degree cast rules",
    iconKey: "compass",
    equation: { gh1: "Rad/Deg Guess", gh2: "Angle Cast Merit" },
  },
  xtransformationconversions: {
    categoryId: "modifiers-conversions",
    shortTag: "Matrix transform cast rules",
    iconKey: "move",
    equation: { gh1: "Xform Blob", gh2: "Transform Cast" },
  },
  xvectorconversions: {
    categoryId: "modifiers-conversions",
    shortTag: "Vector direction cast table",
    iconKey: "arrow",
    equation: { gh1: "Implicit Vec", gh2: "Vector Cast Merit" },
  },
  xpoint2conversions: {
    categoryId: "modifiers-conversions",
    shortTag: "2D UV point cast rules",
    iconKey: "dot",
    equation: { gh1: "Point3d Z=0", gh2: "Point2 Cast" },
  },
  xpoint3conversions: {
    categoryId: "modifiers-conversions",
    shortTag: "3D coordinate cast rules",
    iconKey: "dot",
    equation: { gh1: "Implicit Pt", gh2: "Point3 Cast Merit" },
  },
  xpointnconversions: {
    categoryId: "modifiers-conversions",
    shortTag: "N-dimensional point casts",
    iconKey: "dot",
    equation: { gh1: "Custom List", gh2: "Point-N Cast" },
  },
  xplaneconversions: {
    categoryId: "modifiers-conversions",
    shortTag: "Origin & frame cast rules",
    iconKey: "compass",
    equation: { gh1: "WorldXY Guess", gh2: "Plane Cast Merit" },
  },
  xfieldconversions: {
    categoryId: "modifiers-conversions",
    shortTag: "Scalar/vector field casts",
    iconKey: "wind",
    equation: { gh1: "Force Field", gh2: "Field Cast Merit" },
  },

  // Display & Baking (9)
  viewportdisplay: {
    categoryId: "display-baking",
    shortTag: "4-tier display & edge stack",
    iconKey: "eye",
    equation: { gh1: "Custom Preview", gh2: "4-Tier Display Stack" },
  },
  displayrulesyntax: {
    categoryId: "display-baking",
    shortTag: "Filter → Tint/Stroke rules",
    iconKey: "code",
    equation: { gh1: "Material Nodes", gh2: "Display Rule Script" },
  },
  displaygradientpin: {
    categoryId: "display-baking",
    shortTag: "Inline color gradient pin",
    iconKey: "palette",
    equation: { gh1: "Gradient Node", gh2: "Display Gradient Pin" },
  },
  sceneseasonpin: {
    categoryId: "display-baking",
    shortTag: "Sun & season context pin",
    iconKey: "sun",
    equation: { gh1: "Manual Sun", gh2: "Scene Season Pin" },
  },
  scenestylepin: {
    categoryId: "display-baking",
    shortTag: "Preset viewport style pin",
    iconKey: "sparkles",
    equation: { gh1: "Shader Hack", gh2: "Scene Style Pin" },
  },
  xcolourconversions: {
    categoryId: "display-baking",
    shortTag: "Multi-space color casts",
    iconKey: "palette",
    equation: { gh1: "ARGB Swatch", gh2: "Colour Cast Merit" },
  },
  xcolourrgbconversions: {
    categoryId: "display-baking",
    shortTag: "RGB channel cast rules",
    iconKey: "palette",
    equation: { gh1: "RGB Split", gh2: "RGB Colour Cast" },
  },
  xgradientconversions: {
    categoryId: "display-baking",
    shortTag: "Stop-ramp gradient casts",
    iconKey: "palette",
    equation: { gh1: "Sample Gradient", gh2: "Gradient Cast" },
  },
  xtextdotconversions: {
    categoryId: "display-baking",
    shortTag: "Viewport annotation dot casts",
    iconKey: "tag",
    equation: { gh1: "Text Tag 3D", gh2: "Textdot Cast" },
  },

  // Geometry & Constraints (25)
  constraintsystems: {
    categoryId: "geometry-constraints",
    shortTag: "Native 2D CAD sketch solver",
    iconKey: "pentool",
    equation: { gh1: "Kangaroo 2D", gh2: "Constraint System" },
  },
  constraintgeometry: {
    categoryId: "geometry-constraints",
    shortTag: "Points, guides, arcs, bends",
    iconKey: "pentool",
    equation: { gh1: "Explicit Curves", gh2: "Constraint Geometry" },
  },
  constraintrules: {
    categoryId: "geometry-constraints",
    shortTag: "Tangent, Equal, Sweep rules",
    iconKey: "ruler",
    equation: { gh1: "Manual Math", gh2: "CAD Rule Constraints" },
  },
  constraintinputs: {
    categoryId: "geometry-constraints",
    shortTag: "Named dimensions → pins",
    iconKey: "sliders",
    equation: { gh1: "Slider Wiring", gh2: "Auto Sketch Pins" },
  },
  constraintoutputs: {
    categoryId: "geometry-constraints",
    shortTag: "Tab output code filters",
    iconKey: "check",
    equation: { gh1: "List Item", gh2: "Tab Output Codes" },
  },
  degreesoffreedom: {
    categoryId: "geometry-constraints",
    shortTag: "Live ΔDoF = 0 solver state",
    iconKey: "lock",
    equation: { gh1: "Under-Constrained", gh2: "ΔDoF = 0" },
  },
  topologicalfaults: {
    categoryId: "geometry-constraints",
    shortTag: "Naked & non-manifold flags",
    iconKey: "alert",
    equation: { gh1: "Silent Failure", gh2: "Topological Faults" },
  },
  xarcconversions: {
    categoryId: "geometry-constraints",
    shortTag: "Arc geometry cast merit",
    iconKey: "shapes",
    equation: { gh1: "Arc Cast", gh2: "Arc Merit Table" },
  },
  xbrepconversions: {
    categoryId: "geometry-constraints",
    shortTag: "B-Rep polysurface casts",
    iconKey: "box",
    equation: { gh1: "Brep Wrapper", gh2: "B-Rep Cast Merit" },
  },
  xboxconversions: {
    categoryId: "geometry-constraints",
    shortTag: "Oriented bounding box casts",
    iconKey: "box",
    equation: { gh1: "BBox Component", gh2: "Box Cast Merit" },
  },
  xcageconversions: {
    categoryId: "geometry-constraints",
    shortTag: "Deformation cage cast rules",
    iconKey: "box",
    equation: { gh1: "Rhino CageEdit", gh2: "Cage Cast Merit" },
  },
  xcircleconversions: {
    categoryId: "geometry-constraints",
    shortTag: "Planar circle cast rules",
    iconKey: "circle",
    equation: { gh1: "Circle Cast", gh2: "Circle Merit" },
  },
  xcurveconversions: {
    categoryId: "geometry-constraints",
    shortTag: "NURBS curve cast merit",
    iconKey: "spline",
    equation: { gh1: "Curve Cast", gh2: "Curve Merit" },
  },
  xcurvelocusconversions: {
    categoryId: "geometry-constraints",
    shortTag: "Curve parameter locus casts",
    iconKey: "spline",
    equation: { gh1: "t Parameter", gh2: "Curve Locus" },
  },
  xlineconversions: {
    categoryId: "geometry-constraints",
    shortTag: "Linear segment cast rules",
    iconKey: "spline",
    equation: { gh1: "Line Cast", gh2: "Line Merit" },
  },
  xmeshconversions: {
    categoryId: "geometry-constraints",
    shortTag: "Polygon mesh cast rules",
    iconKey: "grid",
    equation: { gh1: "Mesh Cast", gh2: "Mesh Merit" },
  },
  xpolylineconversions: {
    categoryId: "geometry-constraints",
    shortTag: "Polyline vertex cast rules",
    iconKey: "spline",
    equation: { gh1: "PLine Cast", gh2: "Polyline Merit" },
  },
  xrectangleconversions: {
    categoryId: "geometry-constraints",
    shortTag: "Planar rectangle casts",
    iconKey: "box",
    equation: { gh1: "Rect Cast", gh2: "Rectangle Merit" },
  },
  xregionconversions: {
    categoryId: "geometry-constraints",
    shortTag: "2D planar region casts",
    iconKey: "shapes",
    equation: { gh1: "Boundary Srf", gh2: "Region Cast" },
  },
  xsphereconversions: {
    categoryId: "geometry-constraints",
    shortTag: "Spherical primitive casts",
    iconKey: "circle",
    equation: { gh1: "Sphere Cast", gh2: "Sphere Merit" },
  },
  xsurfaceconversions: {
    categoryId: "geometry-constraints",
    shortTag: "Single-face surface casts",
    iconKey: "layers",
    equation: { gh1: "Surface Cast", gh2: "Surface Merit" },
  },
  xsurfacelocusconversions: {
    categoryId: "geometry-constraints",
    shortTag: "UV surface locus casts",
    iconKey: "layers",
    equation: { gh1: "UV Point", gh2: "Surface Locus" },
  },
  xtriangleconversions: {
    categoryId: "geometry-constraints",
    shortTag: "Triangle face cast rules",
    iconKey: "shapes",
    equation: { gh1: "3-Pt Mesh", gh2: "Triangle Merit" },
  },
  xtubeconversions: {
    categoryId: "geometry-constraints",
    shortTag: "Tubular pipe cast rules",
    iconKey: "shapes",
    equation: { gh1: "Pipe Brep", gh2: "Tube Cast Merit" },
  },
  xsubdconversions: {
    categoryId: "geometry-constraints",
    shortTag: "Native SubD cast merit",
    iconKey: "grid",
    equation: { gh1: "Mesh Smooth", gh2: "SubD Cast Merit" },
  },

  // Interface & Docs (4)
  linguisticculturepin: {
    categoryId: "interface-docs",
    shortTag: "Locale formatting pin",
    iconKey: "globe",
    equation: { gh1: "OS Locale", gh2: "Culture Pin" },
  },
  xlanguageconversions: {
    categoryId: "interface-docs",
    shortTag: "Language identifier casts",
    iconKey: "globe",
    equation: { gh1: "Locale Tag", gh2: "Language Cast" },
  },
  xtextconversions: {
    categoryId: "interface-docs",
    shortTag: "String & text cast merit",
    iconKey: "book",
    equation: { gh1: "// Panel String", gh2: "Text Cast Merit" },
  },
  xgraphconversions: {
    categoryId: "interface-docs",
    shortTag: "Graph & network cast rules",
    iconKey: "network",
    equation: { gh1: "Adjacency List", gh2: "Graph Cast Merit" },
  },

  // Scripting & Solver (3)
  runtimecomplexity: {
    categoryId: "scripting-solver",
    shortTag: "Big-O scaling & async hints",
    iconKey: "cpu",
    equation: { gh1: "UI Freeze", gh2: "Async O(n) Audit" },
  },
  looprepeatpin: {
    categoryId: "scripting-solver",
    shortTag: "Native cluster Loop Repeats",
    iconKey: "repeat",
    equation: { gh1: "Anemone", gh2: "Loop Repeat Pin" },
  },
  xfunctionconversions: {
    categoryId: "scripting-solver",
    shortTag: "Math & lambda cast rules",
    iconKey: "code",
    equation: { gh1: "Eval Expression", gh2: "Function Cast" },
  },
};

export function enrichTopicRecord(doc: {
  slug: string;
  title: string;
  summary: string;
  url: string;
}): TopicAtlasItem {
  const key = doc.slug.toLowerCase();
  const mapped = TOPIC_METADATA_MAP[key];

  if (mapped) {
    return {
      slug: doc.slug,
      title: doc.title,
      summary: doc.summary,
      url: doc.url,
      categoryId: mapped.categoryId,
      shortTag: mapped.shortTag,
      iconKey: mapped.iconKey,
      equation: mapped.equation,
    };
  }

  return {
    slug: doc.slug,
    title: doc.title,
    summary: doc.summary,
    url: doc.url,
    categoryId: "modifiers-conversions",
    shortTag: "Ranked cast merit table",
    iconKey: "sliders",
    equation: { gh1: "Implicit Cast", gh2: doc.title },
  };
}
