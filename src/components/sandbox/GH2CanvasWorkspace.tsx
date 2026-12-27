"use client";

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  HelpCircle,
  Maximize2,
  Plus,
  Radio,
  Scissors,
  Sliders,
  Trash2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { DISPLAY_RULE_PRESETS, type PavilionParams } from "@/lib/display-rules";
import {
  arePinTypesCompatible,
  createInitialGH2Graph,
  formatPearEntry,
  getNodeSpec,
  GH2_COMPONENT_SPECS,
  inferPinModifierDomain,
  PIN_MODIFIER_ORDER,
  solveGH2Graph,
  type GH2Node,
  type GH2NodeConfig,
  type GH2PinDef,
  type GH2RibbonTab,
  type GH2Wire,
  type LiveGH2NodeKind,
  type PinDataType,
  type PinMetaOverrideConfig,
  type PinModifierId,
  type WireDisplayMode,
} from "@/lib/gh2-graph-engine";
import {
  loadOfficialSpecCatalog,
  type OfficialGH2SpecItem,
} from "@/lib/gh2-spec-catalog";
import { GH2ComponentIcon } from "./GH2ComponentIcons";
import {
  useOptionalHopperWorkspace,
  type HopperSandboxSnapshot,
  type SandboxNodeSummary,
  type SandboxPinModifierSummary,
} from "@/components/hopper/HopperWorkspaceContext";
import { GH2TopRibbon } from "./GH2TopRibbon";
import { GH2NodeCapsule } from "./GH2NodeCapsule";
import { GH2PinPopover } from "./GH2PinPopover";
import { GH2QuickSearchPopup } from "./GH2QuickSearchPopup";
import { GH2RadialMenu } from "./GH2RadialMenu";
import { GH2DocHelpCard } from "./GH2DocHelpCard";
import { GH2InspectorStrip } from "./GH2InspectorStrip";

let globalUidSeq = 100;
function createGraphUid(prefix: string): string {
  globalUidSeq += 1;
  return `${prefix}-${globalUidSeq}-${Math.random().toString(36).slice(2, 6)}`;
}

const GH1_GHOST_NODES = [
  { x: 20, y: 18, label: "Series" },
  { x: 118, y: 18, label: "Rotate" },
  { x: 214, y: 18, label: "Scale" },
  { x: 300, y: 118, label: "Clean Tree" },
  { x: 404, y: 118, label: "Remove Empty" },
  { x: 514, y: 118, label: "Reverse" },
  { x: 604, y: 118, label: "Graft" },
  { x: 168, y: 248, label: "C# UserDict" },
  { x: 282, y: 248, label: "Hidden Relay" },
  { x: 402, y: 248, label: "Gradient" },
  { x: 508, y: 248, label: "Custom Preview" },
];

function bezierPath(x1: number, y1: number, x2: number, y2: number): string {
  const dx = Math.max(42, Math.abs(x2 - x1) * 0.48);
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
}

function wirelessArcPath(x1: number, y1: number, x2: number, y2: number): string {
  const mx = (x1 + x2) * 0.5;
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const lift = Math.max(36, Math.min(96, dist * 0.28));
  const cy = Math.min(y1, y2) - lift;
  return `M ${x1} ${y1} Q ${mx} ${cy}, ${x2} ${y2}`;
}

function buildDefaultConfig(
  kind: LiveGH2NodeKind,
  numericPreset?: number
): GH2NodeConfig {
  switch (kind) {
    case "number-slider":
      return {
        value: numericPreset ?? 12,
        min: Math.min(0, numericPreset ?? 0),
        max: Math.max(100, Math.ceil((numericPreset ?? 12) * 2)),
        step: 1,
        unit: "",
      };
    case "value":
      return { textValue: "Timber.Cedar" };
    case "text-input":
      return { textValue: "Timber.Cedar" };
    case "math-expression":
      return { expression: "x * 6 + y" };
    case "construct-series":
      return { seriesStart: 1, seriesStep: 2, seriesCount: 6 };
    case "construct-vector":
      return { vecX: 0.6, vecY: 0.2, vecZ: 0.8 };
    case "base-profile":
      return { profileWidth: 12.0, profileDepth: 8.0 };
    case "louver-mesh":
      return { louverCount: 18, louverScale: 1.15 };
    case "rotate-twist":
      return { angleDeg: 24 };
    case "scale-taper":
      return { scaleFactor: 1.12 };
    case "assign-meta":
      return {
        metaKey: "Building.Zone",
        metaVal: "Pavilion.B",
        overrideMode: "strong",
      };
    case "extract-meta":
      return { inspectKey: "Solar.Kw" };
    case "dot-from-meta":
      return { inspectKey: "Building.Floor" };
    case "dispatch-meta":
      return { dispatchPreset: "high-solar" };
    case "display-rule":
      return { ruleText: DISPLAY_RULE_PRESETS[0].rules };
    case "shout":
    case "listen":
      return { channel: "Solar.Field" };
    case "looping-cluster":
      return { loopRepeats: 3 };
    default:
      return {};
  }
}

interface GH2CanvasWorkspaceProps {
  standalone?: boolean;
  mobileMode?: "desktop" | "canvas" | "inspector";
  scopeActive?: boolean;
  onToggleScope?: () => void;
  onSwitchToInspector?: () => void;
  onSwitchToCanvas?: () => void;
  onSceneChange: (scene: { params: PavilionParams; displayRules: string }) => void;
}

export function GH2CanvasWorkspace({
  standalone = false,
  mobileMode = "desktop",
  scopeActive = true,
  onToggleScope,
  onSwitchToInspector,
  onSwitchToCanvas,
  onSceneChange,
}: GH2CanvasWorkspaceProps) {
  const initialGraph = useMemo(() => createInitialGH2Graph(), []);
  const [nodes, setNodes] = useState<GH2Node[]>(initialGraph.nodes);
  const [wires, setWires] = useState<GH2Wire[]>(initialGraph.wires);

  const [officialSpecs, setOfficialSpecs] = useState<OfficialGH2SpecItem[]>([]);
  const [activeTab, setActiveTab] = useState<GH2RibbonTab>("Params");
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 18, y: 26 });
  const [zoom, setZoom] = useState<number>(0.68);
  const [previewDisabled, setPreviewDisabled] = useState(false);
  const [ghostOverlay, setGhostOverlay] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>("n-meta");
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [inspectorCollapsed, setInspectorCollapsed] = useState(false);
  const [docHelpOpen, setDocHelpOpen] = useState(false);
  const [canvasFocused, setCanvasFocused] = useState(standalone);
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [isDraggingCanvas, setIsDraggingCanvas] = useState(false);

  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>({
    width: 640,
    height: 480,
  });

  const [pinPopover, setPinPopover] = useState<{
    nodeId: string;
    pin: GH2PinDef;
    anchorX: number;
    anchorY: number;
  } | null>(null);

  const [quickSearch, setQuickSearch] = useState<{
    screenX: number;
    screenY: number;
    canvasX: number;
    canvasY: number;
  } | null>(null);

  const [radialMenu, setRadialMenu] = useState<{
    screenX: number;
    screenY: number;
  } | null>(null);

  const [wireDrag, setWireDrag] = useState<{
    fromNodeId: string;
    fromPinId: string;
    fromType: PinDataType;
    startX: number;
    startY: number;
    curX: number;
    curY: number;
    hoveredTargetKey: string | null;
  } | null>(null);

  const viewportElRef = useRef<HTMLDivElement | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);
  const [pinOffsets, setPinOffsets] = useState<
    Record<string, { dx: number; dy: number }>
  >({});
  const [wirelessOffsets, setWirelessOffsets] = useState<
    Record<string, { dx: number; dy: number }>
  >({});
  const [nodeHeights, setNodeHeights] = useState<Record<string, number>>({});

  const dragNodeRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const dragPanRef = useRef<{
    startClientX: number;
    startClientY: number;
    origPanX: number;
    origPanY: number;
  } | null>(null);

  const pendingOutputPinRef = useRef<{
    nodeId: string;
    pin: GH2PinDef;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    dragActivated: boolean;
  } | null>(null);

  const [dragActive, setDragActive] = useState<
    "none" | "node" | "pan" | "wire" | "pinch"
  >("none");

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(
    new Map()
  );
  const pinchRef = useRef<{
    startDist: number;
    startZoom: number;
    worldCenterX: number;
    worldCenterY: number;
  } | null>(null);

  const spaceDownRef = useRef(false);
  const pannedWhileSpaceRef = useRef(false);
  const spawnSeqRef = useRef(0);
  const panZoomRef = useRef({ pan, zoom });
  const nodesRef = useRef(nodes);
  const pinOffsetsRef = useRef(pinOffsets);
  const wireDragRef = useRef(wireDrag);

  useEffect(() => {
    panZoomRef.current = { pan, zoom };
  }, [pan, zoom]);

  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);

  useEffect(() => {
    pinOffsetsRef.current = pinOffsets;
  }, [pinOffsets]);

  useEffect(() => {
    wireDragRef.current = wireDrag;
  }, [wireDrag]);

  // Observe viewport container bounds for responsive popover clamping
  useEffect(() => {
    const el = viewportElRef.current;
    if (!el) return;
    const updateSize = () => {
      const r = el.getBoundingClientRect();
      setViewportSize({
        width: Math.max(280, Math.round(r.width)),
        height: Math.max(260, Math.round(r.height)),
      });
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Load 1,431 official GH2 specs from cached /data/gh2-search-index.json
  useEffect(() => {
    let active = true;
    void loadOfficialSpecCatalog().then((items) => {
      if (active) setOfficialSpecs(items);
    });
    return () => {
      active = false;
    };
  }, []);

  // Real Topological Graph Solve
  const solveResult = useMemo(
    () => solveGH2Graph(nodes, wires, { previewDisabled }),
    [nodes, previewDisabled, wires]
  );

  useEffect(() => {
    onSceneChange(solveResult.viewportScene);
  }, [onSceneChange, solveResult.viewportScene]);

  const hopperWorkspace = useOptionalHopperWorkspace();
  const updateSandboxSnapshot = hopperWorkspace?.updateSandboxSnapshot;
  const clearSandboxSnapshot = hopperWorkspace?.clearSandboxSnapshot;

  const sandboxSnapshot = useMemo<HopperSandboxSnapshot>(() => {
    const modLabelMap = new Map(PIN_MODIFIER_ORDER.map((m) => [m.id, m.label]));
    const sandboxNodes: SandboxNodeSummary[] = nodes.map((n) => {
      let detail: string | undefined;
      switch (n.kind) {
        case "number-slider":
          detail = `${n.config.value ?? 0}${n.config.unit ?? ""}`;
          break;
        case "value":
        case "text-input":
          detail = n.config.textValue;
          break;
        case "math-expression":
          detail = n.config.expression;
          break;
        case "assign-meta":
          detail = `${n.config.metaKey ?? ""}=${n.config.metaVal ?? ""} (${n.config.overrideMode ?? "strong"})`;
          break;
        case "extract-meta":
        case "dot-from-meta":
          detail = n.config.inspectKey;
          break;
        case "dispatch-meta":
          detail = n.config.dispatchPreset;
          break;
        case "shout":
        case "listen":
          detail = n.config.channel ?? "Solar.Field";
          break;
        case "display-rule":
          detail = `${(n.config.ruleText ?? "").split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith("//")).length} rule(s)`;
          break;
        case "official-spec":
          detail = n.specMeta ? `${n.specMeta.tab} · ${n.specMeta.sub}` : "Spec Reference";
          break;
        default:
          break;
      }
      return { id: n.id, label: n.label, kind: n.kind, detail };
    });

    const activePinModifiers: SandboxPinModifierSummary[] = [];
    for (const n of nodes) {
      for (const [pin, mods] of Object.entries(n.pinModifiers)) {
        if (mods.length > 0) {
          activePinModifiers.push({
            nodeLabel: n.label,
            pin,
            modifiers: mods.map((id) => modLabelMap.get(id) ?? id),
          });
        }
      }
    }

    const displayRuleNode = nodes.find((n) => n.kind === "display-rule");
    const sandboxDisplayRule = displayRuleNode?.config.ruleText?.trim() || null;

    return { sandboxNodes, activePinModifiers, sandboxDisplayRule };
  }, [nodes]);

  useEffect(() => {
    updateSandboxSnapshot?.(sandboxSnapshot);
  }, [updateSandboxSnapshot, sandboxSnapshot]);

  useEffect(() => {
    return () => {
      clearSandboxSnapshot?.();
    };
  }, [clearSandboxSnapshot]);

  const customMetaKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const n of nodes) {
      if (n.kind === "assign-meta" && n.config.metaKey?.trim()) {
        keys.add(n.config.metaKey.trim());
      }
    }
    return Array.from(keys);
  }, [nodes]);

  // Interactive Refactor Missions tracking
  const missions = useMemo(
    () => [
      {
        id: "m1",
        title: "Mission 01 · Pin Modifiers",
        hint: "Enable Null, Empty, Rev & Graft on any geometry/meta pin",
        done: solveResult.missionState.m1PinModifiers,
      },
      {
        id: "m2",
        title: "Mission 02 · Display Rules",
        hint: "Write 'Hide *' and 'Show Floor >= 4' in Display Rule",
        done: solveResult.missionState.m2DisplayRule,
      },
      {
        id: "m3",
        title: "Mission 03 · Wireless Shout",
        hint: "Click a wire → Split to Shout / Listen",
        done: solveResult.missionState.m3WirelessShout,
      },
    ],
    [solveResult.missionState]
  );

  const prevMissionDoneRef = useRef<Record<string, boolean>>({
    m1: false,
    m2: false,
    m3: false,
  });

  useEffect(() => {
    for (const m of missions) {
      if (m.done && !prevMissionDoneRef.current[m.id]) {
        window.dispatchEvent(
          new CustomEvent("gh2:hopper-cheer", {
            detail: { message: `${m.title.split(" · ")[0]} Cleared! 🍐` },
          })
        );
      }
      prevMissionDoneRef.current[m.id] = m.done;
    }
  }, [missions]);

  // Measure pin sockets & wireless anchors relative to their own parent [data-gh2-node]
  const measureSockets = useCallback(() => {
    const stage = stageElRef.current;
    if (!stage) return;

    const curZoom = Math.max(0.1, panZoomRef.current.zoom);
    const nextPinMap: Record<string, { dx: number; dy: number }> = {};
    const nextWirelessMap: Record<string, { dx: number; dy: number }> = {};
    const nextHeights: Record<string, number> = {};

    const nodeEls = stage.querySelectorAll<HTMLElement>("[data-gh2-node]");
    nodeEls.forEach((nodeEl) => {
      const nodeId = nodeEl.dataset.gh2Node;
      const nodeRect = nodeEl.getBoundingClientRect();
      if (nodeId) {
        nextHeights[nodeId] = nodeEl.offsetHeight || Math.round(nodeRect.height / curZoom);
      }

      nodeEl.querySelectorAll<HTMLElement>("[data-pin-socket]").forEach((el) => {
        const key = el.dataset.pinSocket;
        if (!key) return;
        const r = el.getBoundingClientRect();
        nextPinMap[key] = {
          dx: (r.left + r.width * 0.5 - nodeRect.left) / curZoom,
          dy: (r.top + r.height * 0.5 - nodeRect.top) / curZoom,
        };
      });

      nodeEl.querySelectorAll<HTMLElement>("[data-wireless-out]").forEach((el) => {
        const nodeId = el.dataset.wirelessOut;
        if (!nodeId) return;
        const r = el.getBoundingClientRect();
        nextWirelessMap[`out:${nodeId}`] = {
          dx: (r.left + r.width * 0.5 - nodeRect.left) / curZoom,
          dy: (r.top + r.height * 0.5 - nodeRect.top) / curZoom,
        };
      });

      nodeEl.querySelectorAll<HTMLElement>("[data-wireless-in]").forEach((el) => {
        const nodeId = el.dataset.wirelessIn;
        if (!nodeId) return;
        const r = el.getBoundingClientRect();
        nextWirelessMap[`in:${nodeId}`] = {
          dx: (r.left + r.width * 0.5 - nodeRect.left) / curZoom,
          dy: (r.top + r.height * 0.5 - nodeRect.top) / curZoom,
        };
      });
    });

    setPinOffsets((prev) => {
      const prevKeys = Object.keys(prev);
      const nextKeys = Object.keys(nextPinMap);
      if (
        prevKeys.length === nextKeys.length &&
        nextKeys.every(
          (k) =>
            prev[k] &&
            Math.abs(prev[k].dx - nextPinMap[k].dx) < 0.4 &&
            Math.abs(prev[k].dy - nextPinMap[k].dy) < 0.4
        )
      ) {
        return prev;
      }
      return nextPinMap;
    });

    setWirelessOffsets((prev) => {
      const prevKeys = Object.keys(prev);
      const nextKeys = Object.keys(nextWirelessMap);
      if (
        prevKeys.length === nextKeys.length &&
        nextKeys.every(
          (k) =>
            prev[k] &&
            Math.abs(prev[k].dx - nextWirelessMap[k].dx) < 0.4 &&
            Math.abs(prev[k].dy - nextWirelessMap[k].dy) < 0.4
        )
      ) {
        return prev;
      }
      return nextWirelessMap;
    });

    setNodeHeights((prev) => {
      const prevKeys = Object.keys(prev);
      const nextKeys = Object.keys(nextHeights);
      if (
        prevKeys.length === nextKeys.length &&
        nextKeys.every((k) => prev[k] === nextHeights[k])
      ) {
        return prev;
      }
      return nextHeights;
    });
  }, []);

  const nodeMeasureKey = useMemo(
    () =>
      nodes
        .map(
          (n) =>
            `${n.id}:${n.kind}:${(n.config.ruleText ?? "").length}:${Object.values(
              n.pinModifiers
            )
              .map((m) => m.length)
              .join(",")}`
        )
        .join("|") + `|z:${zoom >= 1.25 ? "hi" : "lo"}`,
    [nodes, zoom]
  );

  useLayoutEffect(() => {
    measureSockets();
  }, [nodeMeasureKey, measureSockets]);

  useEffect(() => {
    const stage = stageElRef.current;
    if (!stage) return;
    const ro = new ResizeObserver(() => measureSockets());
    stage.querySelectorAll<HTMLElement>("[data-gh2-node]").forEach((el) => {
      ro.observe(el);
    });
    return () => ro.disconnect();
  }, [nodeMeasureKey, measureSockets]);

  const getPinPosition = useCallback(
    (nodeId: string, dir: "in" | "out", pinId: string) => {
      const node = nodes.find((n) => n.id === nodeId);
      if (!node) return { x: 0, y: 0 };
      const measured = pinOffsets[`${nodeId}:${dir}:${pinId}`];
      if (measured) {
        return { x: node.x + measured.dx, y: node.y + measured.dy };
      }
      const spec = getNodeSpec(node);
      return {
        x: dir === "out" ? node.x + spec.defaultWidth : node.x,
        y: node.y + 44,
      };
    },
    [nodes, pinOffsets]
  );

  const getPinPositionLive = useCallback(
    (nodeId: string, dir: "in" | "out", pinId: string) => {
      const node = nodesRef.current.find((n) => n.id === nodeId);
      if (!node) return { x: 0, y: 0 };
      const measured = pinOffsetsRef.current[`${nodeId}:${dir}:${pinId}`];
      if (measured) {
        return { x: node.x + measured.dx, y: node.y + measured.dy };
      }
      const spec = getNodeSpec(node);
      return {
        x: dir === "out" ? node.x + spec.defaultWidth : node.x,
        y: node.y + 44,
      };
    },
    []
  );

  const getWirelessAnchor = useCallback(
    (nodeId: string, dir: "in" | "out") => {
      const node = nodes.find((n) => n.id === nodeId);
      if (!node) return { x: 0, y: 0 };
      const measured = wirelessOffsets[`${dir}:${nodeId}`];
      if (measured) {
        return { x: node.x + measured.dx, y: node.y + measured.dy };
      }
      const spec = getNodeSpec(node);
      return { x: node.x + spec.defaultWidth * 0.5, y: node.y + 24 };
    },
    [nodes, wirelessOffsets]
  );

  const connectWire = useCallback(
    (fromNodeId: string, fromPinId: string, toNodeId: string, toPinId: string) => {
      if (fromNodeId === toNodeId) return;
      setWires((prev) => {
        const filtered = prev.filter(
          (w) => !(w.toNodeId === toNodeId && w.toPinId === toPinId)
        );
        return [
          ...filtered,
          {
            id: createGraphUid("w"),
            fromNodeId,
            fromPinId,
            toNodeId,
            toPinId,
          },
        ];
      });
    },
    []
  );

  // Window-tracked pointermove / pointerup / pointercancel so dragging never gets stuck
  useEffect(() => {
    if (dragActive === "none") return;

    const onWindowMove = (e: PointerEvent) => {
      if (activePointersRef.current.has(e.pointerId)) {
        activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (
        dragActive === "pinch" &&
        pinchRef.current &&
        activePointersRef.current.size >= 2 &&
        viewportElRef.current
      ) {
        const pts = Array.from(activePointersRef.current.values());
        const p1 = pts[0];
        const p2 = pts[1];
        const dist = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
        const rect = viewportElRef.current.getBoundingClientRect();
        const midX = (p1.x + p2.x) * 0.5 - rect.left;
        const midY = (p1.y + p2.y) * 0.5 - rect.top;
        const nextZoom = Math.max(
          0.45,
          Math.min(
            2.1,
            Number(
              (
                pinchRef.current.startZoom *
                (dist / pinchRef.current.startDist)
              ).toFixed(3)
            )
          )
        );
        setZoom(nextZoom);
        setPan({
          x: Math.round(midX - pinchRef.current.worldCenterX * nextZoom),
          y: Math.round(midY - pinchRef.current.worldCenterY * nextZoom),
        });
        return;
      }

      const { pan: curPan, zoom: curZoom } = panZoomRef.current;

      if (dragActive === "wire" && pendingOutputPinRef.current && viewportElRef.current) {
        const pending = pendingOutputPinRef.current;
        const travel = Math.hypot(
          e.clientX - pending.startClientX,
          e.clientY - pending.startClientY
        );
        if (!pending.dragActivated && travel < 4.5) {
          return;
        }
        pending.dragActivated = true;

        const rect = viewportElRef.current.getBoundingClientRect();
        const curX = (e.clientX - rect.left - curPan.x) / curZoom;
        const curY = (e.clientY - rect.top - curPan.y) / curZoom;

        let bestKey: string | null = null;
        let bestDist = 28;

        for (const n of nodesRef.current) {
          if (n.id === pending.nodeId) continue;
          const spec = getNodeSpec(n);
          for (const inPin of spec.inputs) {
            if (!arePinTypesCompatible(pending.pin.type, inPin.type)) continue;
            const pos = getPinPositionLive(n.id, "in", inPin.id);
            const dist = Math.hypot(pos.x - curX, pos.y - curY);
            if (dist < bestDist) {
              bestDist = dist;
              bestKey = `${n.id}:in:${inPin.id}`;
            }
          }
        }

        setWireDrag({
          fromNodeId: pending.nodeId,
          fromPinId: pending.pin.id,
          fromType: pending.pin.type,
          startX: pending.startX,
          startY: pending.startY,
          curX,
          curY,
          hoveredTargetKey: bestKey,
        });
        return;
      }

      if (dragActive === "node" && dragNodeRef.current) {
        const d = dragNodeRef.current;
        const dx = (e.clientX - d.startClientX) / curZoom;
        const dy = (e.clientY - d.startClientY) / curZoom;
        setNodes((prev) =>
          prev.map((n) =>
            n.id === d.id
              ? { ...n, x: Math.round(d.origX + dx), y: Math.round(d.origY + dy) }
              : n
          )
        );
        return;
      }

      if (dragActive === "pan" && dragPanRef.current) {
        const p = dragPanRef.current;
        setPan({
          x: Math.round(p.origPanX + (e.clientX - p.startClientX)),
          y: Math.round(p.origPanY + (e.clientY - p.startClientY)),
        });
      }
    };

    const onWindowUp = (e: PointerEvent) => {
      activePointersRef.current.delete(e.pointerId);

      if (dragActive === "pinch") {
        if (activePointersRef.current.size < 2) {
          pinchRef.current = null;
          setIsDraggingCanvas(false);
          setDragActive("none");
        }
        return;
      }

      if (dragActive === "wire" && pendingOutputPinRef.current) {
        const pending = pendingOutputPinRef.current;
        const activeWire = wireDragRef.current;
        if (!pending.dragActivated && viewportElRef.current) {
          const rect = viewportElRef.current.getBoundingClientRect();
          setPinPopover({
            nodeId: pending.nodeId,
            pin: pending.pin,
            anchorX: e.clientX - rect.left + 12,
            anchorY: e.clientY - rect.top - 12,
          });
        } else if (activeWire?.hoveredTargetKey) {
          const [toNodeId, , toPinId] = activeWire.hoveredTargetKey.split(":");
          if (toNodeId && toPinId) {
            connectWire(
              activeWire.fromNodeId,
              activeWire.fromPinId,
              toNodeId,
              toPinId
            );
          }
        }
      }

      pendingOutputPinRef.current = null;
      dragNodeRef.current = null;
      dragPanRef.current = null;
      setWireDrag(null);
      setIsDraggingCanvas(false);
      setDragActive("none");
    };

    window.addEventListener("pointermove", onWindowMove);
    window.addEventListener("pointerup", onWindowUp);
    window.addEventListener("pointercancel", onWindowUp);
    return () => {
      window.removeEventListener("pointermove", onWindowMove);
      window.removeEventListener("pointerup", onWindowUp);
      window.removeEventListener("pointercancel", onWindowUp);
    };
  }, [connectWire, dragActive, getPinPositionLive]);

  // Reset Space key state if window loses focus
  useEffect(() => {
    const onWindowBlur = () => {
      spaceDownRef.current = false;
      setSpaceHeld(false);
    };
    window.addEventListener("blur", onWindowBlur);
    return () => window.removeEventListener("blur", onWindowBlur);
  }, []);

  // Cursor-anchored wheel zoom
  useEffect(() => {
    const el = viewportElRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-gh2-overlay]")) return;

      const shouldZoom = standalone || canvasFocused || e.ctrlKey || e.metaKey;
      if (!shouldZoom) return;

      e.preventDefault();
      e.stopPropagation();

      const rect = el.getBoundingClientRect();
      const ptrX = e.clientX - rect.left;
      const ptrY = e.clientY - rect.top;

      const { pan: curPan, zoom: curZoom } = panZoomRef.current;
      const factor = Math.exp(-e.deltaY * 0.0014);
      const nextZoom = Math.max(
        0.45,
        Math.min(2.1, Number((curZoom * factor).toFixed(3)))
      );

      const worldX = (ptrX - curPan.x) / curZoom;
      const worldY = (ptrY - curPan.y) / curZoom;

      setZoom(nextZoom);
      setPan({
        x: Math.round(ptrX - worldX * nextZoom),
        y: Math.round(ptrY - worldY * nextZoom),
      });
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [canvasFocused, standalone]);

  const zoomAtCenter = useCallback((nextZoomRaw: number) => {
    const el = viewportElRef.current;
    const nextZoom = Math.max(0.45, Math.min(2.1, Number(nextZoomRaw.toFixed(2))));
    if (!el) {
      setZoom(nextZoom);
      return;
    }
    const rect = el.getBoundingClientRect();
    const cx = rect.width * 0.5;
    const cy = rect.height * 0.45;
    const { pan: curPan, zoom: curZoom } = panZoomRef.current;
    const worldX = (cx - curPan.x) / curZoom;
    const worldY = (cy - curPan.y) / curZoom;
    setZoom(nextZoom);
    setPan({
      x: Math.round(cx - worldX * nextZoom),
      y: Math.round(cy - worldY * nextZoom),
    });
  }, []);

  const fitView = useCallback(() => {
    const el = viewportElRef.current;
    const curNodes = nodesRef.current;
    if (!el || curNodes.length === 0) {
      setPan({ x: 16, y: 24 });
      setZoom(0.78);
      return;
    }

    const rect = el.getBoundingClientRect();
    const stage = stageElRef.current;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const n of curNodes) {
      const nodeEl = stage?.querySelector<HTMLElement>(`[data-gh2-node="${n.id}"]`);
      const w = nodeEl?.offsetWidth || getNodeSpec(n).defaultWidth;
      const h = nodeEl?.offsetHeight || 165;
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + w);
      maxY = Math.max(maxY, n.y + h);
    }

    const contentW = Math.max(240, maxX - minX);
    const contentH = Math.max(180, maxY - minY);
    const padLeft = 36;
    const padRight = 64;
    const padY = 36;
    const scaleX = (rect.width - padLeft - padRight) / contentW;
    const scaleY = (rect.height - padY * 2) / contentH;
    const nextZoom = Math.max(
      0.45,
      Math.min(1.06, Number(Math.min(scaleX, scaleY).toFixed(2)))
    );

    const extraX = Math.max(0, rect.width - padLeft - padRight - contentW * nextZoom);
    const extraY = Math.max(0, (rect.height - contentH * nextZoom) * 0.5 - padY);
    setZoom(nextZoom);
    setPan({
      x: Math.round(padLeft + extraX * 0.35 - minX * nextZoom),
      y: Math.round(padY + extraY * 0.35 - minY * nextZoom),
    });
  }, []);

  const didAutoFitRef = useRef(false);
  useEffect(() => {
    if (didAutoFitRef.current) return;
    const rafId = window.requestAnimationFrame(() => {
      const rect = viewportElRef.current?.getBoundingClientRect();
      if (!rect || rect.width < 100 || rect.height < 100) return;
      didAutoFitRef.current = true;
      fitView();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [fitView]);

  useEffect(() => {
    if (mobileMode !== "canvas") return;
    const rafId = window.requestAnimationFrame(() => {
      measureSockets();
      const rect = viewportElRef.current?.getBoundingClientRect();
      if (rect && rect.width > 100 && rect.height > 100 && !didAutoFitRef.current) {
        didAutoFitRef.current = true;
        fitView();
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [fitView, measureSockets, mobileMode]);

  const nextSpawnCoords = useCallback((widthGuess: number, canvasX?: number, canvasY?: number) => {
    if (canvasX !== undefined && canvasY !== undefined) {
      return { x: canvasX, y: canvasY };
    }
    const el = viewportElRef.current;
    const rect = el?.getBoundingClientRect();
    const step = (spawnSeqRef.current % 6) * 24;
    spawnSeqRef.current += 1;
    const cx = rect ? rect.width * 0.45 : 260;
    const cy = rect ? rect.height * 0.42 : 180;
    return {
      x: Math.round(
        (cx - panZoomRef.current.pan.x) / panZoomRef.current.zoom -
          widthGuess * 0.5 +
          step
      ),
      y: Math.round(
        (cy - panZoomRef.current.pan.y) / panZoomRef.current.zoom - 40 + step
      ),
    };
  }, []);

  const spawnLiveNode = useCallback(
    (
      kind: LiveGH2NodeKind,
      canvasX?: number,
      canvasY?: number,
      numericPreset?: number
    ) => {
      const spec = GH2_COMPONENT_SPECS[kind];
      const { x, y } = nextSpawnCoords(spec.defaultWidth, canvasX, canvasY);
      const id = createGraphUid("n");
      const newNode: GH2Node = {
        id,
        kind,
        label: spec.name,
        x,
        y,
        config: buildDefaultConfig(kind, numericPreset),
        pinModifiers: {},
      };
      setNodes((prev) => [...prev, newNode]);
      setSelectedNodeId(id);
      setSelectedWireId(null);
      setQuickSearch(null);
      setRadialMenu(null);
    },
    [nextSpawnCoords]
  );

  const spawnOfficialSpec = useCallback(
    (specItem: OfficialGH2SpecItem, canvasX?: number, canvasY?: number) => {
      const { x, y } = nextSpawnCoords(220, canvasX, canvasY);
      const id = createGraphUid("n-spec");
      const newNode: GH2Node = {
        id,
        kind: "official-spec",
        label: specItem.title,
        x,
        y,
        config: {},
        pinModifiers: {},
        specMeta: {
          docId: specItem.docId,
          slug: specItem.slug,
          title: specItem.title,
          tab: specItem.tab,
          sub: specItem.sub,
          summary: specItem.summary,
          url: specItem.url,
          inputs: specItem.inputs,
          outputs: specItem.outputs,
        },
      };
      setNodes((prev) => [...prev, newNode]);
      setSelectedNodeId(id);
      setSelectedWireId(null);
      setQuickSearch(null);
      setRadialMenu(null);
    },
    [nextSpawnCoords]
  );

  const handleResetGraph = useCallback(() => {
    const fresh = createInitialGH2Graph();
    setNodes(fresh.nodes);
    setWires(fresh.wires);
    setPreviewDisabled(false);
    setSelectedNodeId("n-meta");
    setSelectedWireId(null);
    setPinPopover(null);
    setQuickSearch(null);
    setRadialMenu(null);
    setDocHelpOpen(false);
    window.requestAnimationFrame(() => fitView());
  }, [fitView]);

  const handleCanvasPointerDownCapture = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!spaceDownRef.current || e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (
      target?.closest("[data-gh2-overlay]") ||
      (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
    ) {
      return;
    }
    e.stopPropagation();
    e.preventDefault();
    setCanvasFocused(true);
    pannedWhileSpaceRef.current = true;
    dragPanRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    };
    setIsDraggingCanvas(true);
    setDragActive("pan");
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setCanvasFocused(true);
    setSelectedWireId(null);
    setPinPopover(null);
    setQuickSearch(null);
    setRadialMenu(null);
    setMissionsOpen(false);
    if (e.button !== 0) return;

    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2 && viewportElRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const p1 = pts[0];
      const p2 = pts[1];
      const startDist = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
      const rect = viewportElRef.current.getBoundingClientRect();
      const midX = (p1.x + p2.x) * 0.5 - rect.left;
      const midY = (p1.y + p2.y) * 0.5 - rect.top;
      const { pan: curPan, zoom: curZoom } = panZoomRef.current;

      dragNodeRef.current = null;
      dragPanRef.current = null;
      pendingOutputPinRef.current = null;
      setWireDrag(null);

      pinchRef.current = {
        startDist,
        startZoom: curZoom,
        worldCenterX: (midX - curPan.x) / curZoom,
        worldCenterY: (midY - curPan.y) / curZoom,
      };
      setIsDraggingCanvas(true);
      setDragActive("pinch");
      return;
    }

    dragPanRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    };
    setIsDraggingCanvas(true);
    setDragActive("pan");
  };

  const handleCanvasDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest("[data-gh2-node]") || target?.closest("[data-gh2-overlay]")) {
      return;
    }
    if (!viewportElRef.current) return;
    const rect = viewportElRef.current.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const canvasX = Math.round((screenX - pan.x) / zoom);
    const canvasY = Math.round((screenY - pan.y) / zoom);
    setQuickSearch({ screenX, screenY, canvasX, canvasY });
    setRadialMenu(null);
    setPinPopover(null);
    setSelectedWireId(null);
  };

  const handleCanvasContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest("[data-gh2-node]") || target?.closest("[data-gh2-overlay]")) {
      return;
    }
    e.preventDefault();
    if (!viewportElRef.current) return;
    const rect = viewportElRef.current.getBoundingClientRect();
    setRadialMenu({
      screenX: e.clientX - rect.left,
      screenY: e.clientY - rect.top,
    });
    setQuickSearch(null);
    setPinPopover(null);
    setSelectedWireId(null);
  };

  const splitWireToShout = useCallback(
    (wireId: string) => {
      const wire = wires.find((w) => w.id === wireId);
      if (!wire) return;
      const fromNode = nodes.find((n) => n.id === wire.fromNodeId);
      const toNode = nodes.find((n) => n.id === wire.toNodeId);
      if (!fromNode || !toNode) return;

      const existingChannels = new Set(
        nodes
          .filter((n) => n.kind === "shout" || n.kind === "listen")
          .map((n) => (n.config.channel ?? "").trim())
      );

      let channel = "Solar.Field";
      if (existingChannels.has(channel)) {
        const baseName =
          fromNode.kind === "number-slider"
            ? `Pavilion.${fromNode.label.replace(/\s+/g, "")}`
            : "Solar.Field";
        channel = existingChannels.has(baseName)
          ? `${baseName}.${existingChannels.size + 1}`
          : baseName;
      }

      const shoutId = createGraphUid("n-shout");
      const listenId = createGraphUid("n-listen");

      const fromH = nodeHeights[fromNode.id] ?? 140;
      const toH = nodeHeights[toNode.id] ?? 140;
      const rowY = Math.round(Math.max(fromNode.y + fromH, toNode.y + toH) + 28);

      const shoutNode: GH2Node = {
        id: shoutId,
        kind: "shout",
        label: "Shout",
        x: Math.round(fromNode.x + 10),
        y: rowY,
        config: { channel },
        pinModifiers: {},
      };
      const listenNode: GH2Node = {
        id: listenId,
        kind: "listen",
        label: "Listen",
        x: Math.round(Math.max(fromNode.x + 230, toNode.x + 8)),
        y: rowY,
        config: { channel },
        pinModifiers: {},
      };

      setNodes((prev) => [...prev, shoutNode, listenNode]);
      setWires((prev) => [
        ...prev.filter((w) => w.id !== wireId),
        {
          id: createGraphUid("w-sh"),
          fromNodeId: wire.fromNodeId,
          fromPinId: wire.fromPinId,
          toNodeId: shoutId,
          toPinId: "in",
        },
        {
          id: createGraphUid("w-ls"),
          fromNodeId: listenId,
          fromPinId: "out",
          toNodeId: wire.toNodeId,
          toPinId: wire.toPinId,
        },
      ]);
      setSelectedWireId(null);
      setSelectedNodeId(shoutId);
    },
    [nodeHeights, nodes, wires]
  );

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;
  const selectedWire = wires.find((w) => w.id === selectedWireId) ?? null;
  const selectedWirePillPos = selectedWire
    ? (() => {
        const fromPos = getPinPosition(
          selectedWire.fromNodeId,
          "out",
          selectedWire.fromPinId
        );
        const toPos = getPinPosition(
          selectedWire.toNodeId,
          "in",
          selectedWire.toPinId
        );
        const midX = (fromPos.x + toPos.x) * 0.5;
        const midY = (fromPos.y + toPos.y) * 0.5;
        const screenX = midX * zoom + pan.x;
        const screenY = midY * zoom + pan.y;
        return {
          left: Math.max(12, Math.min(screenX - 118, viewportSize.width - 252)),
          top: Math.max(12, Math.min(screenY - 20, viewportSize.height - 54)),
        };
      })()
    : null;
  const gridStep = Math.max(12, 24 * zoom);
  const activeWirelessNodeIds = new Set<string>();
  solveResult.wirelessLinks.forEach((l) => {
    activeWirelessNodeIds.add(l.shoutNodeId);
    activeWirelessNodeIds.add(l.listenNodeId);
  });

  const cursorClass = isDraggingCanvas
    ? "cursor-grabbing"
    : spaceHeld
    ? "cursor-grab"
    : "cursor-grab";

  const toggleNodePinModifier = useCallback(
    (nodeId: string, modKey: string, mod: PinModifierId) => {
      setNodes((prev) =>
        prev.map((n) => {
          if (n.id !== nodeId) return n;
          const existing = n.pinModifiers[modKey] ?? [];
          const next = existing.includes(mod)
            ? existing.filter((m) => m !== mod)
            : [...existing, mod];
          return {
            ...n,
            pinModifiers: { ...n.pinModifiers, [modKey]: next },
          };
        })
      );
    },
    []
  );

  const toggleNodePinTypeModifier = useCallback(
    (nodeId: string, modKey: string, typeModId: string) => {
      setNodes((prev) =>
        prev.map((n) => {
          if (n.id !== nodeId) return n;
          const curMap = n.pinTypeModifiers ?? {};
          const existing = curMap[modKey] ?? [];
          const next = existing.includes(typeModId)
            ? existing.filter((m) => m !== typeModId)
            : [...existing, typeModId];
          return {
            ...n,
            pinTypeModifiers: { ...curMap, [modKey]: next },
          };
        })
      );
    },
    []
  );

  const updateNodePinMetaOverride = useCallback(
    (nodeId: string, modKey: string, patch: Partial<PinMetaOverrideConfig>) => {
      setNodes((prev) =>
        prev.map((n) => {
          if (n.id !== nodeId) return n;
          const curMap = n.pinMetaOverrides ?? {};
          const prevCfg: PinMetaOverrideConfig = curMap[modKey] ?? {
            mode: "none",
            key: "Building.Zone",
            value: "Pavilion.A",
          };
          return {
            ...n,
            pinMetaOverrides: { ...curMap, [modKey]: { ...prevCfg, ...patch } },
          };
        })
      );
    },
    []
  );

  const updateNodePinWireDisplay = useCallback(
    (nodeId: string, modKey: string, mode: WireDisplayMode) => {
      setNodes((prev) =>
        prev.map((n) => {
          if (n.id !== nodeId) return n;
          return {
            ...n,
            pinWireDisplay: { ...(n.pinWireDisplay ?? {}), [modKey]: mode },
          };
        })
      );
    },
    []
  );

  const activeInspectorNode = selectedNode ?? nodes[0] ?? null;
  const activeInspectorSpec = activeInspectorNode
    ? getNodeSpec(activeInspectorNode)
    : null;
  const activeInspectorResult = activeInspectorNode
    ? solveResult.nodeResults[activeInspectorNode.id]
    : undefined;

  return (
    <div
      className={`flex h-full w-full flex-col overflow-hidden bg-[#F4F3EE] pointer-events-auto ${
        standalone ? "" : "lg:pt-16"
      }`}
    >
      {mobileMode !== "inspector" && (
        <GH2TopRibbon
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          officialSpecs={officialSpecs}
          onSpawnLiveNode={(k) => spawnLiveNode(k)}
          onSpawnOfficialSpec={(spec) => spawnOfficialSpec(spec)}
          onOpenQuickSearch={() => {
            const rect = viewportElRef.current?.getBoundingClientRect();
            const sx = rect ? rect.width * 0.35 : 80;
            const sy = rect ? rect.height * 0.25 : 80;
            setQuickSearch({
              screenX: sx,
              screenY: sy,
              canvasX: Math.round((sx - pan.x) / zoom),
              canvasY: Math.round((sy - pan.y) / zoom),
            });
            setRadialMenu(null);
          }}
          solveTimeMs={solveResult.solveTimeMs}
          hasCycle={solveResult.hasCycle}
          previewDisabled={previewDisabled}
          onTogglePreview={() => setPreviewDisabled((v) => !v)}
          ghostOverlay={ghostOverlay}
          onToggleGhost={() => setGhostOverlay((v) => !v)}
          missions={missions}
          missionsOpen={missionsOpen}
          onToggleMissions={() => setMissionsOpen((v) => !v)}
          onResetGraph={handleResetGraph}
        />
      )}

      {/* Full-Width Mobile Inspector Workspace */}
      {mobileMode === "inspector" && (
        <div
          data-lenis-prevent
          className="flex-1 overflow-y-auto overscroll-contain p-4 pb-20 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#141517]/10 pb-3">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-[#059669]" />
              <span className="text-sm font-semibold text-[#141517]">
                Pear &amp; Pin Inspector
              </span>
            </div>
            {onSwitchToCanvas && (
              <button
                type="button"
                onClick={onSwitchToCanvas}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#141517]/15 bg-white px-3.5 text-xs font-semibold text-[#141517] hover:border-[#059669] hover:text-[#047857]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Canvas</span>
              </button>
            )}
          </div>

          {/* Graph Node Switcher Pills */}
          <div className="space-y-1.5">
            <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#52555C]">
              Select Graph Capsule ({nodes.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {nodes.map((n) => {
                const isSel = activeInspectorNode?.id === n.id;
                const nSpec = getNodeSpec(n);
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => setSelectedNodeId(n.id)}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      isSel
                        ? "border-[#141517] bg-[#141517] text-[#F4F3EE]"
                        : "border-[#141517]/12 bg-white text-[#141517] hover:border-[#059669]"
                    }`}
                  >
                    <GH2ComponentIcon
                      kind={n.kind}
                      tab={nSpec.category}
                      className="h-3.5 w-3.5 shrink-0"
                    />
                    <span>{n.label || nSpec.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Node Telemetry & Pin Modifiers */}
          {activeInspectorNode && activeInspectorSpec && (
            <div className="rounded-2xl border border-[#141517]/12 bg-white p-4 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#141517]/10 bg-[#FAF9F5]">
                    <GH2ComponentIcon
                      kind={activeInspectorNode.kind}
                      tab={activeInspectorSpec.category}
                      className="h-4 w-4"
                    />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="truncate text-sm font-semibold text-[#141517]">
                        {activeInspectorNode.label || activeInspectorSpec.name}
                      </h3>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold ${
                          activeInspectorNode.kind === "official-spec"
                            ? "border border-[#2C3038]/20 bg-[#FAF9F5] text-[#52555C]"
                            : "bg-[#059669]/12 text-[#047857]"
                        }`}
                      >
                        {activeInspectorNode.kind === "official-spec"
                          ? "Official Spec"
                          : "Live 3D"}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#52555C]">
                      {activeInspectorSpec.description}
                    </p>
                  </div>
                </div>
                <span className="tabular-mono shrink-0 rounded-full bg-[#059669]/12 px-2.5 py-1 text-[10px] font-semibold text-[#047857]">
                  {activeInspectorResult?.pearCount ?? 0}P ·{" "}
                  {activeInspectorResult?.twigCount ?? 0}T
                </span>
              </div>

              {activeInspectorNode.kind === "official-spec" && (
                <button
                  type="button"
                  onClick={() => {
                    setDocHelpOpen(true);
                    onSwitchToCanvas?.();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#059669]/30 bg-[#059669]/10 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#047857]"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>Open Official Rhino 9.4 Spec Doc →</span>
                </button>
              )}

              {activeInspectorResult?.warning && (
                <div className="rounded-xl border border-[#D97706]/30 bg-[#D97706]/10 px-3 py-2 font-mono text-[11px] text-[#B45309]">
                  ⚠ {activeInspectorResult.warning}
                </div>
              )}

              {/* Interactive Pin Modifiers per Pin */}
              {[...activeInspectorSpec.inputs, ...activeInspectorSpec.outputs].length > 0 && (
                <div className="space-y-3 border-t border-[#141517]/10 pt-3">
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#059669]">
                    Pin Modifiers (Fixed Execution Order)
                  </div>
                  {[...activeInspectorSpec.inputs, ...activeInspectorSpec.outputs].map(
                    (pin) => {
                      const modKey = `${pin.dir}:${pin.id}`;
                      const activeMods = activeInspectorNode.pinModifiers[modKey] ?? [];
                      return (
                        <div key={modKey} className="space-y-1.5">
                          <div className="flex items-center justify-between font-mono text-[11px]">
                            <span className="font-semibold text-[#141517]">
                              {pin.dir === "in" ? "Input" : "Output"}: {pin.label}
                            </span>
                            <span className="text-[#52555C]">
                              {activeMods.length} active
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                            {PIN_MODIFIER_ORDER.map((mod) => {
                              const on = activeMods.includes(mod.id);
                              return (
                                <button
                                  key={mod.id}
                                  type="button"
                                  onClick={() =>
                                    toggleNodePinModifier(
                                      activeInspectorNode.id,
                                      modKey,
                                      mod.id
                                    )
                                  }
                                  className={`flex min-h-[40px] items-center justify-between rounded-xl border px-2.5 py-1.5 text-left font-mono text-[11px] transition-colors ${
                                    on
                                      ? "border-[#059669] bg-[#059669]/12 font-semibold text-[#141517]"
                                      : "border-[#141517]/12 bg-[#FAF9F5] text-[#52555C]"
                                  }`}
                                >
                                  <span className="truncate">{mod.label}</span>
                                  <span
                                    className="ml-1.5 h-2.5 w-2.5 shrink-0 rounded-full border"
                                    style={{
                                      backgroundColor: on ? mod.color : "transparent",
                                      borderColor: on ? mod.color : "#8A8D96",
                                    }}
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>
              )}

              {/* Live Output Pears Stream */}
              <div className="space-y-1.5 border-t border-[#141517]/10 pt-3">
                <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#52555C]">
                  Live Output Pears
                </div>
                <div
                  data-lenis-prevent
                  className="max-h-44 overflow-y-auto rounded-xl border border-[#141517]/10 bg-[#FAF9F5] p-2.5 font-mono text-[10.5px] leading-relaxed"
                >
                  {activeInspectorResult &&
                  activeInspectorResult.samplePears.length > 0 ? (
                    <div className="space-y-1">
                      {activeInspectorResult.samplePears.map((entry, idx) => (
                        <div key={`${entry.site}-${idx}`} className="break-words">
                          <span className="text-[#059669]">{entry.site}</span>{" "}
                          <span className="text-[#52555C]">
                            {formatPearEntry(entry.site, entry.pear)
                              .replace(entry.site, "")
                              .trimStart()}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : activeInspectorResult?.scalarPreview ? (
                    <div className="text-[#141517]">
                      Output: {activeInspectorResult.scalarPreview}
                    </div>
                  ) : (
                    <div className="text-[#52555C]">No live Pears emitted yet.</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Refactor Missions Progress Card */}
          <div className="rounded-2xl border border-[#141517]/12 bg-white p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#059669]">
                GH2 Refactor Missions
              </span>
              <span className="tabular-mono text-[10.5px] text-[#52555C]">
                {missions.filter((m) => m.done).length}/3 Complete
              </span>
            </div>
            <div className="space-y-2">
              {missions.map((m) => (
                <div key={m.id} className="flex items-start gap-2 text-xs">
                  {m.done ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                  ) : (
                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#8A8D96]" />
                  )}
                  <div>
                    <div
                      className={`font-semibold ${
                        m.done ? "text-[#059669] line-through" : "text-[#141517]"
                      }`}
                    >
                      {m.title}
                    </div>
                    <div className="text-[11px] text-[#52555C]">{m.hint}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Pan/Zoom Architectural Drafting Stage */}
      <div
        ref={viewportElRef}
        tabIndex={0}
        aria-label="Grasshopper 2 interactive node canvas"
        data-lenis-prevent
        data-lenis-prevent-wheel={standalone || canvasFocused ? "" : undefined}
        onFocus={() => setCanvasFocused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setCanvasFocused(false);
          }
        }}
        onKeyDown={(e) => {
          if (
            document.activeElement &&
            ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)
          ) {
            return;
          }
          if (e.code === "Space") {
            e.preventDefault();
            if (!spaceDownRef.current) {
              spaceDownRef.current = true;
              setSpaceHeld(true);
              pannedWhileSpaceRef.current = false;
            }
          } else if (e.key === "F1") {
            e.preventDefault();
            setDocHelpOpen(true);
          } else if (e.key === "Escape") {
            setQuickSearch(null);
            setRadialMenu(null);
            setDocHelpOpen(false);
            setPinPopover(null);
            setSelectedWireId(null);
            setCanvasFocused(false);
          } else if (
            (e.key === "Delete" || e.key === "Backspace") &&
            selectedWireId
          ) {
            setWires((prev) => prev.filter((w) => w.id !== selectedWireId));
            setSelectedWireId(null);
          }
        }}
        onKeyUp={(e) => {
          if (e.code === "Space") {
            spaceDownRef.current = false;
            setSpaceHeld(false);
            if (!pannedWhileSpaceRef.current && viewportElRef.current) {
              const rect = viewportElRef.current.getBoundingClientRect();
              setRadialMenu((prev) =>
                prev
                  ? null
                  : {
                      screenX: rect.width * 0.5,
                      screenY: rect.height * 0.48,
                    }
              );
              setQuickSearch(null);
              setPinPopover(null);
            }
          }
        }}
        onPointerDownCapture={handleCanvasPointerDownCapture}
        onPointerDown={handleCanvasPointerDown}
        onDoubleClick={handleCanvasDoubleClick}
        onContextMenu={handleCanvasContextMenu}
        style={{
          backgroundColor: "#F4F3EE",
          backgroundImage:
            "radial-gradient(circle, rgba(20,21,23,0.18) 1px, transparent 1px), linear-gradient(to right, rgba(20,21,23,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(20,21,23,0.04) 1px, transparent 1px)",
          backgroundSize: `${gridStep}px ${gridStep}px, ${gridStep * 4}px ${gridStep * 4}px, ${gridStep * 4}px ${gridStep * 4}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }}
        className={`${
          mobileMode === "inspector" ? "hidden" : "flex-1"
        } relative overflow-hidden touch-none ${cursorClass} select-none focus:outline-none`}
      >
        {/* Pan + Zoom Scaled Stage */}
        <div
          ref={stageElRef}
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: "0 0",
          }}
          className="relative h-full w-full"
        >
          {/* Optional GH1 Ghost Overlay (11 legacy nodes) */}
          {ghostOverlay && (
            <div className="pointer-events-none absolute inset-0 z-0 opacity-75">
              <svg className="absolute inset-0 h-full w-full overflow-visible">
                {GH1_GHOST_NODES.slice(0, -1).map((g, i) => {
                  const next = GH1_GHOST_NODES[i + 1];
                  return (
                    <path
                      key={g.label}
                      d={bezierPath(g.x + 86, g.y + 16, next.x, next.y + 16)}
                      fill="none"
                      stroke="#D97706"
                      strokeDasharray="4 4"
                      strokeWidth="1.3"
                    />
                  );
                })}
              </svg>
              {GH1_GHOST_NODES.map((g) => (
                <div
                  key={g.label}
                  style={{ left: g.x, top: g.y }}
                  className="absolute rounded-lg border border-dashed border-[#D97706]/70 bg-[#D97706]/10 px-2.5 py-1 font-mono text-[10px] font-medium text-[#B45309]"
                >
                  GH1 · {g.label}
                </div>
              ))}
            </div>
          )}

          {/* Cubic Bézier Wires & Wireless Emerald Arcs (pointer-events-none container) */}
          <svg className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible">
            {/* Wireless Shout -> Listen Animated Emerald Signal Arcs */}
            {solveResult.wirelessLinks.map((link) => {
              const fromPos = getWirelessAnchor(link.shoutNodeId, "out");
              const toPos = getWirelessAnchor(link.listenNodeId, "in");
              const arcD = wirelessArcPath(fromPos.x, fromPos.y, toPos.x, toPos.y);
              const mx = (fromPos.x + toPos.x) * 0.5;
              const dist = Math.hypot(toPos.x - fromPos.x, toPos.y - fromPos.y);
              const lift = Math.max(36, Math.min(96, dist * 0.28));
              const labelY = (fromPos.y + toPos.y) * 0.25 + (Math.min(fromPos.y, toPos.y) - lift) * 0.5;

              return (
                <g key={`${link.shoutNodeId}-${link.listenNodeId}`}>
                  <path
                    d={arcD}
                    fill="none"
                    stroke="#10B981"
                    strokeOpacity="0.2"
                    strokeWidth="7"
                  />
                  <path
                    d={arcD}
                    fill="none"
                    stroke="#059669"
                    strokeWidth="2.2"
                    strokeDasharray="8 6"
                    className="animate-wireless-flow"
                  />
                  <circle r="3.4" fill="#10B981">
                    <animateMotion dur="2s" repeatCount="indefinite" path={arcD} />
                  </circle>
                  <circle
                    cx={fromPos.x}
                    cy={fromPos.y}
                    r="10"
                    fill="none"
                    stroke="#059669"
                    strokeWidth="1.4"
                    className="animate-shout-ripple"
                  />
                  <g transform={`translate(${mx}, ${labelY})`}>
                    <rect
                      x="-44"
                      y="-10"
                      width="88"
                      height="20"
                      rx="10"
                      fill="#FAF9F5"
                      stroke="#059669"
                      strokeWidth="1"
                    />
                    <text
                      x="0"
                      y="3.5"
                      textAnchor="middle"
                      fontSize="9"
                      fontFamily="var(--font-mono)"
                      fontWeight="600"
                      fill="#047857"
                    >
                      {link.channel}
                    </text>
                  </g>
                </g>
              );
            })}

            {/* Physical Wires (Item: single thin, Twig: double parallel, Tree: dashed double) */}
            {wires.map((w) => {
              const fromPos = getPinPosition(w.fromNodeId, "out", w.fromPinId);
              const toPos = getPinPosition(w.toNodeId, "in", w.toPinId);
              const d = bezierPath(fromPos.x, fromPos.y, toPos.x, toPos.y);
              const isSelected = selectedWireId === w.id;
              const fromNode = nodes.find((n) => n.id === w.fromNodeId);
              const toNode = nodes.find((n) => n.id === w.toNodeId);
              const fromDisplay = fromNode?.pinWireDisplay?.[`out:${w.fromPinId}`] ?? "default";
              const toDisplay = toNode?.pinWireDisplay?.[`in:${w.toPinId}`] ?? "default";
              const wireDisplay: WireDisplayMode =
                fromDisplay === "hidden" || toDisplay === "hidden"
                  ? "hidden"
                  : fromDisplay === "faint" || toDisplay === "faint"
                  ? "faint"
                  : "default";

              const structure =
                solveResult.nodeResults[w.fromNodeId]?.outputStructures[
                  w.fromPinId
                ] ?? "item";
              const railColor = isSelected ? "#059669" : "#2C3038";
              const wireOpacity =
                wireDisplay === "hidden"
                  ? isSelected
                    ? 0.45
                    : 0.08
                  : wireDisplay === "faint"
                  ? 0.28
                  : 1;

              return (
                <g key={w.id} style={{ opacity: wireOpacity }}>
                  <path
                    d={d}
                    fill="none"
                    stroke="transparent"
                    strokeWidth="16"
                    className="pointer-events-auto cursor-pointer"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedWireId(w.id);
                      setPinPopover(null);
                      setQuickSearch(null);
                      setRadialMenu(null);
                    }}
                  />
                  {structure === "item" ? (
                    <path
                      d={d}
                      fill="none"
                      stroke={railColor}
                      strokeWidth={isSelected ? "2.6" : "1.75"}
                      strokeLinecap="round"
                    />
                  ) : (
                    <>
                      {structure === "tree" && (
                        <path
                          d={d}
                          fill="none"
                          stroke={railColor}
                          strokeOpacity="0.22"
                          strokeWidth={isSelected ? "5.6" : "4.8"}
                          strokeLinecap="round"
                        />
                      )}
                      <path
                        d={d}
                        fill="none"
                        stroke={railColor}
                        strokeWidth={isSelected ? "5.4" : "4.6"}
                        strokeDasharray={structure === "tree" ? "10 4" : undefined}
                        strokeLinecap="round"
                      />
                      <path
                        d={d}
                        fill="none"
                        stroke="#F4F3EE"
                        strokeWidth="1.8"
                        strokeDasharray={structure === "tree" ? "10 4" : undefined}
                        strokeLinecap="round"
                      />
                    </>
                  )}
                </g>
              );
            })}

            {/* Active Live Wire Being Dragged */}
            {wireDrag && (
              <path
                d={bezierPath(
                  wireDrag.startX,
                  wireDrag.startY,
                  wireDrag.curX,
                  wireDrag.curY
                )}
                fill="none"
                stroke="#059669"
                strokeWidth="2.4"
                strokeDasharray="6 4"
                strokeLinecap="round"
              />
            )}
          </svg>

          {/* GH2 Component Capsules */}
          {nodes.map((node) => (
            <GH2NodeCapsule
              key={node.id}
              node={node}
              result={solveResult.nodeResults[node.id]}
              selected={selectedNodeId === node.id}
              zoom={zoom}
              isWirelessActive={activeWirelessNodeIds.has(node.id)}
              customMetaKeys={customMetaKeys}
              pendingWireSource={
                wireDrag
                  ? {
                      nodeId: wireDrag.fromNodeId,
                      pinId: wireDrag.fromPinId,
                      type: wireDrag.fromType,
                    }
                  : null
              }
              hoveredTargetKey={wireDrag?.hoveredTargetKey ?? null}
              onSelect={() => {
                setSelectedNodeId(node.id);
                setSelectedWireId(null);
                setQuickSearch(null);
                setRadialMenu(null);
              }}
              onStartDrag={(e) => {
                dragNodeRef.current = {
                  id: node.id,
                  startClientX: e.clientX,
                  startClientY: e.clientY,
                  origX: node.x,
                  origY: node.y,
                };
                setDragActive("node");
              }}
              onUpdateConfig={(patch) => {
                setNodes((prev) =>
                  prev.map((n) =>
                    n.id === node.id
                      ? { ...n, config: { ...n.config, ...patch } }
                      : n
                  )
                );
              }}
              onOpenDocHelp={() => {
                setSelectedNodeId(node.id);
                setDocHelpOpen(true);
              }}
              onDelete={() => {
                setNodes((prev) => prev.filter((n) => n.id !== node.id));
                setWires((prev) =>
                  prev.filter(
                    (w) => w.fromNodeId !== node.id && w.toNodeId !== node.id
                  )
                );
                if (selectedNodeId === node.id) setSelectedNodeId(null);
                if (pinPopover?.nodeId === node.id) setPinPopover(null);
              }}
              onStartWireFromPin={(pin, e) => {
                if (!viewportElRef.current) return;
                const pos = getPinPosition(node.id, "out", pin.id);
                const rect = viewportElRef.current.getBoundingClientRect();
                const curX = (e.clientX - rect.left - pan.x) / zoom;
                const curY = (e.clientY - rect.top - pan.y) / zoom;
                pendingOutputPinRef.current = {
                  nodeId: node.id,
                  pin,
                  startClientX: e.clientX,
                  startClientY: e.clientY,
                  startX: pos.x,
                  startY: pos.y,
                  dragActivated: false,
                };
                setDragActive("wire");
                void curX;
                void curY;
              }}
              onCompleteWireAtPin={(pin) => {
                if (!wireDrag) return;
                if (arePinTypesCompatible(wireDrag.fromType, pin.type)) {
                  connectWire(
                    wireDrag.fromNodeId,
                    wireDrag.fromPinId,
                    node.id,
                    pin.id
                  );
                }
                pendingOutputPinRef.current = null;
                setWireDrag(null);
                setDragActive("none");
              }}
              onOpenPinPopover={(pin, e) => {
                if (!viewportElRef.current) return;
                const rect = viewportElRef.current.getBoundingClientRect();
                setPinPopover({
                  nodeId: node.id,
                  pin,
                  anchorX: e.clientX - rect.left + 12,
                  anchorY: e.clientY - rect.top - 12,
                });
                setRadialMenu(null);
              }}
            />
          ))}
        </div>

        {/* Screen-Space Floating Wire Action Pill (Disconnect | Split to Shout / Listen) */}
        {selectedWire && selectedWirePillPos && (
          <div
            data-gh2-overlay
            onPointerDown={(e) => e.stopPropagation()}
            onDoubleClick={(e) => e.stopPropagation()}
            style={{ left: selectedWirePillPos.left, top: selectedWirePillPos.top }}
            className="absolute z-40 flex items-center gap-1 rounded-full border border-[#141517]/15 bg-white/96 p-1 shadow-lg backdrop-blur-md"
          >
            <button
              type="button"
              onClick={() => {
                setWires((prev) => prev.filter((w) => w.id !== selectedWire.id));
                setSelectedWireId(null);
              }}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold text-[#DC2626] hover:bg-[#DC2626]/10"
            >
              <Trash2 className="h-3 w-3" />
              <span>Disconnect</span>
            </button>
            <button
              type="button"
              onClick={() => splitWireToShout(selectedWire.id)}
              className="inline-flex items-center gap-1 rounded-full bg-[#059669] px-2.5 py-1 font-mono text-[10px] font-semibold text-white hover:bg-[#047857]"
            >
              <Scissors className="h-3 w-3" />
              <span>Split to Shout / Listen</span>
            </button>
          </div>
        )}

        {/* GH2 Pin Inspector Popover */}
        {pinPopover && (() => {
          const targetNode = nodes.find((n) => n.id === pinPopover.nodeId);
          if (!targetNode) return null;
          const modKey = `${pinPopover.pin.dir}:${pinPopover.pin.id}`;
          const activeMods = targetNode.pinModifiers[modKey] ?? [];
          const activeTypeMods = targetNode.pinTypeModifiers?.[modKey] ?? [];
          const metaOverride: PinMetaOverrideConfig = targetNode.pinMetaOverrides?.[modKey] ?? {
            mode: "none",
            key: "Building.Zone",
            value: "Pavilion.A",
          };
          const wireDisplay: WireDisplayMode =
            targetNode.pinWireDisplay?.[modKey] ?? "default";
          const connectedWire = wires.find((w) =>
            pinPopover.pin.dir === "in"
              ? w.toNodeId === targetNode.id && w.toPinId === pinPopover.pin.id
              : w.fromNodeId === targetNode.id && w.fromPinId === pinPopover.pin.id
          );
          const evalRes = solveResult.nodeResults[targetNode.id];
          const domain = inferPinModifierDomain(pinPopover.pin, targetNode.kind);

          return (
            <GH2PinPopover
              nodeLabel={targetNode.label}
              pinLabel={pinPopover.pin.label}
              pinDir={pinPopover.pin.dir}
              domain={domain}
              activeMods={activeMods}
              activeTypeMods={activeTypeMods}
              metaOverride={metaOverride}
              wireDisplay={wireDisplay}
              hasWiredConnection={Boolean(connectedWire)}
              pearCount={evalRes?.pearCount ?? 0}
              twigCount={evalRes?.twigCount ?? 0}
              anchorX={pinPopover.anchorX}
              anchorY={pinPopover.anchorY}
              containerWidth={viewportSize.width}
              containerHeight={viewportSize.height}
              onToggleModifier={(mod: PinModifierId) => {
                toggleNodePinModifier(targetNode.id, modKey, mod);
              }}
              onToggleTypeModifier={(typeModId: string) => {
                toggleNodePinTypeModifier(targetNode.id, modKey, typeModId);
              }}
              onUpdateMetaOverride={(patch) => {
                updateNodePinMetaOverride(targetNode.id, modKey, patch);
              }}
              onChangeWireDisplay={(mode) => {
                updateNodePinWireDisplay(targetNode.id, modKey, mode);
              }}
              onSplitToShout={
                connectedWire
                  ? () => {
                      splitWireToShout(connectedWire.id);
                      setPinPopover(null);
                    }
                  : undefined
              }
              onClose={() => setPinPopover(null)}
            />
          );
        })()}

        {/* GH2 Quick-Search Popup (Double-click empty canvas or Catalog search) */}
        {quickSearch && (
          <GH2QuickSearchPopup
            screenX={quickSearch.screenX}
            screenY={quickSearch.screenY}
            containerWidth={viewportSize.width}
            containerHeight={viewportSize.height}
            officialSpecs={officialSpecs}
            onSelectLiveKind={(kind, numericPreset) =>
              spawnLiveNode(kind, quickSearch.canvasX, quickSearch.canvasY, numericPreset)
            }
            onSelectOfficialSpec={(spec) =>
              spawnOfficialSpec(spec, quickSearch.canvasX, quickSearch.canvasY)
            }
            onClose={() => setQuickSearch(null)}
          />
        )}

        {/* GH2 Spacebar / Right-Click Radial Menu */}
        {radialMenu && (
          <GH2RadialMenu
            screenX={radialMenu.screenX}
            screenY={radialMenu.screenY}
            containerWidth={viewportSize.width}
            containerHeight={viewportSize.height}
            previewDisabled={previewDisabled}
            ghostOverlay={ghostOverlay}
            scopeActive={scopeActive}
            onZoomExtents={fitView}
            onTogglePreview={() => setPreviewDisabled((v) => !v)}
            onToggleGhost={() => setGhostOverlay((v) => !v)}
            onResetGraph={handleResetGraph}
            onTogglePearScope={() => onToggleScope?.()}
            onOpenDocs={() => setDocHelpOpen(true)}
            onOpenSearch={() => {
              setRadialMenu(null);
              setQuickSearch({
                screenX: radialMenu.screenX - 160,
                screenY: radialMenu.screenY - 140,
                canvasX: Math.round((radialMenu.screenX - pan.x) / zoom),
                canvasY: Math.round((radialMenu.screenY - pan.y) / zoom),
              });
            }}
            onClose={() => setRadialMenu(null)}
          />
        )}

        {/* GH2 ? / F1 Official Documentation Floating Card */}
        {docHelpOpen && (
          <GH2DocHelpCard
            node={selectedNode}
            onClose={() => setDocHelpOpen(false)}
          />
        )}

        {/* Bottom-Left Canvas Zoom Controls & Quick Hint */}
        <div
          data-gh2-overlay
          onPointerDown={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          className="pointer-events-auto absolute bottom-3 left-3 z-30 flex flex-wrap items-center gap-2 pr-16 lg:pr-0"
        >
          <div className="flex h-9 lg:h-8 items-center gap-1 rounded-full border border-[#141517]/14 bg-white/92 px-2 font-mono text-[10.5px] shadow-xs backdrop-blur-sm">
            <button
              type="button"
              onClick={() => zoomAtCenter(zoom - 0.15)}
              aria-label="Zoom out GH2 canvas"
              className="p-1 text-[#52555C] hover:text-[#141517]"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="tabular-mono px-1 font-semibold text-[#141517]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => zoomAtCenter(zoom + 0.15)}
              aria-label="Zoom in GH2 canvas"
              className="p-1 text-[#52555C] hover:text-[#141517]"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={fitView}
              title="Fit all GH2 components in view"
              className="inline-flex items-center gap-1 border-l border-[#141517]/12 pl-2 pr-1 text-[10px] font-medium text-[#52555C] hover:text-[#059669]"
            >
              <Maximize2 className="h-3 w-3" />
              <span>Fit</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              const rect = viewportElRef.current?.getBoundingClientRect();
              const sx = rect ? rect.width * 0.35 : 40;
              const sy = rect ? rect.height * 0.25 : 40;
              setQuickSearch({
                screenX: sx,
                screenY: sy,
                canvasX: Math.round((sx - pan.x) / zoom),
                canvasY: Math.round((sy - pan.y) / zoom),
              });
            }}
            className="inline-flex lg:hidden h-9 items-center gap-1 rounded-full border border-[#059669]/35 bg-white/95 px-3 font-mono text-[11px] font-semibold text-[#047857] shadow-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>

          {mobileMode === "canvas" && selectedNode && onSwitchToInspector && (
            <button
              type="button"
              onClick={onSwitchToInspector}
              className="inline-flex lg:hidden h-9 items-center gap-1.5 rounded-full bg-[#141517] px-3 font-mono text-[11px] font-semibold text-[#F4F3EE] shadow-xs"
            >
              <span>Inspect: {selectedNode.label} →</span>
            </button>
          )}

          {zoom >= 1.25 && (
            <span className="rounded-full border border-[#059669]/30 bg-[#059669]/12 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#047857]">
              Zoomable UI Active
            </span>
          )}

          {solveResult.wirelessLinks.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#059669]/30 bg-white/92 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#047857]">
              <Radio className="h-3 w-3 text-[#059669]" />
              <span>{solveResult.wirelessLinks.length} Wireless</span>
            </span>
          )}

          <span className="hidden xl:inline rounded-full border border-[#141517]/10 bg-white/80 px-2.5 py-1 font-mono text-[9.5px] text-[#52555C]">
            Dbl-click: Search 1,431 · Space/Right-click: Radial · F1: ? Doc
          </span>
        </div>
      </div>

      {/* Sleek Docked GH2 Inspector Strip (Desktop only — mobile uses Inspector tab) */}
      {mobileMode === "desktop" && (
        <GH2InspectorStrip
          node={selectedNode}
          result={selectedNode ? solveResult.nodeResults[selectedNode.id] : undefined}
          collapsed={inspectorCollapsed}
          onToggleCollapse={() => setInspectorCollapsed((v) => !v)}
          onOpenDocHelp={() => setDocHelpOpen(true)}
          onClose={() => setSelectedNodeId(null)}
        />
      )}
    </div>
  );
}
