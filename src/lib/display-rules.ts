export type PearKind = "slab" | "louver" | "core";

export interface PearMetaData {
  "Building.Floor": number;
  "Solar.Radiation": number;
  "Solar.Kw"?: number;
  "Physics.Material": "Limestone" | "Timber.Cedar" | "Glass.LowE" | string;
  "Axis.Normal#": [number, number, number];
  "Display.Colour": string;
  "Display.Stroke": number;
  [customKey: string]: string | number | [number, number, number] | undefined;
}

export interface PearUserData {
  kind: PearKind;
  name: string;
  site: string;
  valueType: "Pear<Brep>";
  meta: PearMetaData;
}

export interface MetaOverrideOp {
  key: string;
  value: string | number;
  mode: "strong" | "weak";
}

export interface PavilionMetaOverrides {
  ops?: MetaOverrideOp[];
  tags?: Record<string, string | number>;
  overrideMode?: "strong" | "weak";
}

export interface PavilionDotConfig {
  enabled: boolean;
  metaKey: string;
}

export interface PavilionParams {
  floors: number;
  twistDeg: number;
  taper: number;
  louversPerFloor: number;
  planAspect?: number;
  planScale?: number;
  louverScale?: number;
  reverseTwist?: boolean;
  cullOddLouvers?: boolean;
  graftedSites?: boolean;
  flattenedSites?: boolean;
  sortedBySolar?: boolean;
  dispatchFilter?: "all" | "high-solar" | "low-solar" | "upper-floors" | "lower-floors";
  wireframeGhost?: boolean;
  metaOverrides?: PavilionMetaOverrides;
  dotConfig?: PavilionDotConfig;
}

export const DEFAULT_PAVILION_PARAMS: PavilionParams = {
  floors: 8,
  twistDeg: 44,
  taper: 0.78,
  louversPerFloor: 16,
};

export type DisplayRulePresetId =
  | "daylight"
  | "isolate-upper"
  | "solar-thermal"
  | "timber-only"
  | "technical-edges";

export interface DisplayRulePreset {
  id: DisplayRulePresetId;
  label: string;
  shortTag: string;
  rules: string;
}

export const DISPLAY_RULE_PRESETS: DisplayRulePreset[] = [
  {
    id: "daylight",
    label: "Default Daylight",
    shortTag: "Daylight",
    rules: [
      "// Rhino 9 Daylight Material & Crease Style",
      "Show *",
      "Stroke * -> 1.0",
    ].join("\n"),
  },
  {
    id: "isolate-upper",
    label: "Upper Floors (≥ 4)",
    shortTag: "Floor >= 4",
    rules: [
      "// Hide lower podium, isolate upper tower",
      "Hide *",
      "Show Floor >= 4",
      "Tint Floor >= 6 -> Emerald",
    ].join("\n"),
  },
  {
    id: "solar-thermal",
    label: "Solar Gradient",
    shortTag: "Solar -> Gradient",
    rules: [
      "// Map Solar.Radiation meta onto continuous spectrum",
      "Show *",
      "Tint Solar -> Gradient",
      "Stroke * -> 1.3",
    ].join("\n"),
  },
  {
    id: "timber-only",
    label: "Timber Louvers Only",
    shortTag: "Timber.Cedar",
    rules: [
      "// Filter Breps by Physics.Material meta key",
      "Hide *",
      "Show Material == Timber.Cedar",
      "Tint Material == Timber.Cedar -> Amber",
    ].join("\n"),
  },
  {
    id: "technical-edges",
    label: "Technical Crease Boost",
    shortTag: "Stroke -> 2.4",
    rules: [
      "// Emphasize topological Brep creases",
      "Show *",
      "Tint * -> White",
      "Stroke * -> 2.4",
    ].join("\n"),
  },
];

export interface EvaluatedDisplayState {
  visible: boolean;
  colorHex: string;
  stroke: number;
  wiped: boolean;
}

const NAMED_COLORS: Record<string, string> = {
  emerald: "#059669",
  green: "#10B981",
  amber: "#D97706",
  gold: "#F59E0B",
  red: "#DC2626",
  lava: "#EA580C",
  slate: "#64748B",
  grey: "#94A3B8",
  gray: "#94A3B8",
  white: "#F5F4EF",
  timber: "#C58B52",
  limestone: "#E7E2D6",
  cyan: "#0891B2",
  magenta: "#C026D3",
};

function lerpHexColor(a: string, b: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ar = (pa >> 16) & 255;
  const ag = (pa >> 8) & 255;
  const ab = pa & 255;
  const br = (pb >> 16) & 255;
  const bg = (pb >> 8) & 255;
  const bb = pb & 255;

  const r = Math.round(ar + (br - ar) * clamped);
  const g = Math.round(ag + (bg - ag) * clamped);
  const bl = Math.round(ab + (bb - ab) * clamped);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

export function solarRadiationToHex(radiation: number): string {
  const t = Math.max(0, Math.min(1, radiation / 100));
  if (t < 0.35) {
    return lerpHexColor("#475569", "#059669", t / 0.35);
  }
  if (t < 0.7) {
    return lerpHexColor("#059669", "#D97706", (t - 0.35) / 0.35);
  }
  return lerpHexColor("#D97706", "#DC2626", (t - 0.7) / 0.3);
}

export function resolveColorToken(token: string, pear: PearUserData): string | null {
  const cleaned = token.trim();
  if (!cleaned) return null;
  if (/^gradient$/i.test(cleaned)) {
    return solarRadiationToHex(pear.meta["Solar.Radiation"]);
  }
  if (/^#[0-9a-f]{6}$/i.test(cleaned)) {
    return cleaned;
  }
  const named = NAMED_COLORS[cleaned.toLowerCase()];
  return named ?? null;
}

function matchesFilter(filterRaw: string, pear: PearUserData): boolean {
  const f = filterRaw.trim();
  if (!f || f === "*") return true;

  const lower = f.toLowerCase();
  if (lower === "louver" || lower === "louvers") return pear.kind === "louver";
  if (lower === "slab" || lower === "slabs") return pear.kind === "slab";
  if (lower === "core") return pear.kind === "core";
  if (lower === "material") return Boolean(pear.meta["Physics.Material"]);
  if (lower === "solar") return typeof pear.meta["Solar.Radiation"] === "number";

  const floorMatch = f.match(/^floor\s*(>=|<=|==|=|>|<)\s*(\d+(?:\.\d+)?)$/i);
  if (floorMatch) {
    const op = floorMatch[1];
    const rhs = Number(floorMatch[2]);
    const lhs = pear.meta["Building.Floor"];
    if (op === ">=") return lhs >= rhs;
    if (op === "<=") return lhs <= rhs;
    if (op === ">") return lhs > rhs;
    if (op === "<") return lhs < rhs;
    return lhs === rhs;
  }

  const solarKwMatch = f.match(/^solar\.kw\s*(>=|<=|==|=|>|<)\s*(\d+(?:\.\d+)?)$/i);
  if (solarKwMatch) {
    const op = solarKwMatch[1];
    const rhs = Number(solarKwMatch[2]);
    const lhs =
      typeof pear.meta["Solar.Kw"] === "number"
        ? pear.meta["Solar.Kw"]
        : Number((pear.meta["Solar.Radiation"] * 0.085).toFixed(1));
    if (op === ">=") return lhs >= rhs;
    if (op === "<=") return lhs <= rhs;
    if (op === ">") return lhs > rhs;
    if (op === "<") return lhs < rhs;
    return lhs === rhs;
  }

  const solarMatch = f.match(/^solar(?:\.radiation)?\s*(>=|<=|==|=|>|<)\s*(\d+(?:\.\d+)?)$/i);
  if (solarMatch) {
    const op = solarMatch[1];
    const rhs = Number(solarMatch[2]);
    const lhs = pear.meta["Solar.Radiation"];
    if (op === ">=") return lhs >= rhs;
    if (op === "<=") return lhs <= rhs;
    if (op === ">") return lhs > rhs;
    if (op === "<") return lhs < rhs;
    return lhs === rhs;
  }

  const matMatch = f.match(/^(?:physics\.)?material\s*(?:==|=)\s*([a-z0-9._-]+)$/i);
  if (matMatch) {
    const target = matMatch[1].toLowerCase();
    return pear.meta["Physics.Material"].toLowerCase().includes(target);
  }

  const genericTagMatch = f.match(/^([a-z0-9._#-]+)\s*(>=|<=|==|=|>|<)\s*([a-z0-9._-]+)$/i);
  if (genericTagMatch) {
    const rawKey = genericTagMatch[1];
    const op = genericTagMatch[2];
    const rawVal = genericTagMatch[3];
    const matchedKey = Object.keys(pear.meta).find(
      (k) => k.toLowerCase() === rawKey.toLowerCase()
    );
    if (!matchedKey) return false;
    const val = pear.meta[matchedKey];
    if (typeof val === "number") {
      const rhs = Number(rawVal);
      if (Number.isNaN(rhs)) return false;
      if (op === ">=") return val >= rhs;
      if (op === "<=") return val <= rhs;
      if (op === ">") return val > rhs;
      if (op === "<") return val < rhs;
      return val === rhs;
    }
    if (typeof val === "string") {
      return val.toLowerCase().includes(rawVal.toLowerCase());
    }
  }

  return false;
}

/**
 * Evaluates Grasshopper 2 Display Rule syntax top-to-bottom (`command filter -> property`).
 * Later matching rules override earlier ones on conflict.
 */
export function evaluateDisplayRules(
  ruleText: string,
  pear: PearUserData
): EvaluatedDisplayState {
  const initialColor =
    resolveColorToken(String(pear.meta["Display.Colour"] ?? ""), pear) ??
    "#E7E2D6";
  const state: EvaluatedDisplayState = {
    visible: true,
    colorHex: initialColor,
    stroke: Number(pear.meta["Display.Stroke"] ?? 1.0) || 1.0,
    wiped: false,
  };

  const lines = ruleText.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("//")) continue;

    const arrowMatch = line.match(/->|→/);
    const arrowIdx = arrowMatch?.index ?? -1;
    const arrowLen = arrowMatch ? arrowMatch[0].length : 0;
    const lhs = (arrowIdx >= 0 ? line.slice(0, arrowIdx) : line).trim();
    const rhs = arrowIdx >= 0 ? line.slice(arrowIdx + arrowLen).trim() : "";

    const firstSpace = lhs.search(/\s/);
    const command = (firstSpace >= 0 ? lhs.slice(0, firstSpace) : lhs).toLowerCase();
    const filter = firstSpace >= 0 ? lhs.slice(firstSpace + 1).trim() : "*";

    if (!matchesFilter(filter, pear)) continue;

    switch (command) {
      case "hide":
        state.visible = false;
        break;
      case "show":
        state.visible = true;
        break;
      case "wipe":
        state.wiped = true;
        state.colorHex = "#F4F3EE";
        break;
      case "tint": {
        const resolved = resolveColorToken(rhs, pear);
        if (resolved) {
          state.colorHex = resolved;
          state.wiped = false;
        }
        break;
      }
      case "stroke": {
        const parsed = parseFloat(rhs);
        if (!Number.isNaN(parsed) && parsed > 0) {
          state.stroke = Math.min(4, Math.max(0.4, parsed));
        }
        break;
      }
      default:
        break;
    }
  }

  return state;
}
