"use client";

import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  evaluateDisplayRules,
  solarRadiationToHex,
  type PavilionParams,
  type PearUserData,
} from "@/lib/display-rules";
import type { ScrollMetricsSnapshot } from "@/components/journey/JourneyScrollContext";

export type ShadingMode = "shaded" | "technical" | "thermal";
export type EdgeHighlightMode =
  | "all"
  | "naked"
  | "interior"
  | "trimmed"
  | "non-manifold";

export interface PearHitResult {
  pear: PearUserData;
  worldPoint: [number, number, number];
  distance: number;
  screenX: number;
  screenY: number;
}

export interface RhinoViewportHandle {
  raycastAtClientPoint: (clientX: number, clientY: number) => PearHitResult | null;
  getCanvasElement: () => HTMLCanvasElement | null;
  getContainerRect: () => DOMRect | null;
  resetCamera: () => void;
}

interface RhinoDaylightViewportProps {
  params: PavilionParams;
  displayRules: string;
  riseProgress?: number;
  shadingMode?: ShadingMode;
  edgeHighlight?: EdgeHighlightMode;
  enableZoom?: boolean;
  interactive?: boolean;
  choreographed?: boolean;
  paused?: boolean;
  scrollMetricsRef?: React.RefObject<ScrollMetricsSnapshot>;
  cameraAzimuthOffset?: number;
  className?: string;
}

interface ElementEntry {
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  edgeLines: THREE.LineSegments;
  edgeMaterial: THREE.LineBasicMaterial;
  pear: PearUserData;
  edgeCategory: "naked" | "interior" | "trimmed" | "non-manifold";
}

const DEFAULT_CAM_POS = new THREE.Vector3(24, 18.5, 25);
const DEFAULT_TARGET = new THREE.Vector3(0, 8.2, 0);

function smooth01(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function buildCPlaneGrid(): THREE.Group {
  const group = new THREE.Group();

  const minorPoints: number[] = [];
  const majorPoints: number[] = [];
  const extent = 26;

  for (let i = -extent; i <= extent; i += 1) {
    const isMajor = i % 5 === 0;
    const target = isMajor ? majorPoints : minorPoints;
    if (i !== 0) {
      target.push(i, 0.005, -extent, i, 0.005, extent);
      target.push(-extent, 0.005, i, extent, 0.005, i);
    }
  }

  const minorGeo = new THREE.BufferGeometry();
  minorGeo.setAttribute("position", new THREE.Float32BufferAttribute(minorPoints, 3));
  const minorMat = new THREE.LineBasicMaterial({
    color: 0xd4d0c5,
    transparent: true,
    opacity: 0.65,
  });
  group.add(new THREE.LineSegments(minorGeo, minorMat));

  const majorGeo = new THREE.BufferGeometry();
  majorGeo.setAttribute("position", new THREE.Float32BufferAttribute(majorPoints, 3));
  const majorMat = new THREE.LineBasicMaterial({
    color: 0xbcb7aa,
    transparent: true,
    opacity: 0.85,
  });
  group.add(new THREE.LineSegments(majorGeo, majorMat));

  // Rhino CPlane +X (Red) and +Y (Green along horizontal -Z/+Z CPlane) axes
  const xGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-extent, 0.014, 0),
    new THREE.Vector3(extent, 0.014, 0),
  ]);
  const xMat = new THREE.LineBasicMaterial({ color: 0xdc2626, transparent: true, opacity: 0.9 });
  group.add(new THREE.Line(xGeo, xMat));

  const yGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0.014, -extent),
    new THREE.Vector3(0, 0.014, extent),
  ]);
  const yMat = new THREE.LineBasicMaterial({ color: 0x059669, transparent: true, opacity: 0.9 });
  group.add(new THREE.Line(yGeo, yMat));

  return group;
}

function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments || obj instanceof THREE.Line) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    } else if (obj instanceof THREE.Sprite) {
      if (obj.material.map) {
        obj.material.map.dispose();
      }
      obj.material.dispose();
    }
  });
  group.clear();
}

function createDotLabelSprite(text: string): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 84;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // High-DPI architectural pill capsule (#141517 with crisp #059669 rim)
    const padX = 10;
    const padY = 10;
    const w = canvas.width - padX * 2;
    const h = canvas.height - padY * 2;
    const r = h / 2;

    ctx.beginPath();
    ctx.roundRect(padX, padY, w, h, r);
    ctx.fillStyle = "rgba(20, 21, 23, 0.94)";
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#059669";
    ctx.stroke();

    // Emerald indicator dot
    ctx.beginPath();
    ctx.arc(padX + 24, canvas.height / 2, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = "#10B981";
    ctx.fill();

    ctx.fillStyle = "#F4F3EE";
    ctx.font = "600 25px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const clipped = text.length > 16 ? `${text.slice(0, 15)}…` : text;
    ctx.fillText(clipped, padX + 42, canvas.height / 2 + 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(3.55, 0.93, 1);
  sprite.renderOrder = 20;
  return sprite;
}

function formatMetaDotValue(pear: PearUserData, rawKey: string): string {
  const key = rawKey.trim() || "Building.Floor";
  const matched = Object.keys(pear.meta).find(
    (k) => k.toLowerCase() === key.toLowerCase()
  );
  const val = matched ? pear.meta[matched] : undefined;
  if (val === undefined || val === null) {
    return `${key}: —`;
  }
  if (Array.isArray(val)) {
    return `[${val.join(",")}]`;
  }
  if (matched === "Building.Floor") {
    return `Flr ${val}`;
  }
  if (matched === "Solar.Kw") {
    return `${val} kW`;
  }
  if (matched === "Solar.Radiation") {
    return `${val} kWh`;
  }
  const shortKey = (matched ?? key).split(".").pop() ?? key;
  return `${shortKey}:${String(val)}`;
}

function canCreateWebGLContext(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const probe = document.createElement("canvas");
    return Boolean(
      probe.getContext("webgl2") ||
        probe.getContext("webgl") ||
        probe.getContext("experimental-webgl")
    );
  } catch {
    return false;
  }
}

function PavilionElevationFallback({
  params,
  status,
  onRetry,
}: {
  params: PavilionParams;
  status: "unavailable" | "context-lost";
  onRetry: () => void;
}) {
  const floors = Math.max(3, Math.min(14, Math.round(params.floors)));
  const louvers = Math.max(4, Math.min(14, Math.round(params.louversPerFloor / 2)));
  const effectiveTwist = params.reverseTwist ? -params.twistDeg : params.twistDeg;
  const baseY = 500;
  const topY = 128;
  const stepY = (baseY - topY) / Math.max(1, floors - 1);

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#F4F3EE]">
      <svg
        viewBox="0 0 800 600"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full select-none"
        role="img"
        aria-label="Architectural alabaster elevation of the twisting Grasshopper 2 pavilion"
      >
        <defs>
          <pattern id="cplane-minor" width="24" height="24" patternUnits="userSpaceOnUse">
            <path
              d="M 24 0 L 0 0 0 24"
              fill="none"
              stroke="rgba(20,21,23,0.045)"
              strokeWidth="1"
            />
          </pattern>
          <pattern id="cplane-major" width="120" height="120" patternUnits="userSpaceOnUse">
            <rect width="120" height="120" fill="url(#cplane-minor)" />
            <path
              d="M 120 0 L 0 0 0 120"
              fill="none"
              stroke="rgba(20,21,23,0.09)"
              strokeWidth="1.1"
            />
          </pattern>
          <radialGradient id="daylight-halo" cx="50%" cy="46%" r="55%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#F4F3EE" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="800" height="600" fill="#F4F3EE" />
        <rect width="800" height="600" fill="url(#cplane-major)" />
        <rect width="800" height="600" fill="url(#daylight-halo)" />

        {/* Rhino CPlane Ground Datum + +X Red / +Y Emerald Axes */}
        <line x1="60" y1="514" x2="740" y2="514" stroke="#DC2626" strokeOpacity="0.7" strokeWidth="1.4" />
        <line x1="400" y1="546" x2="462" y2="484" stroke="#059669" strokeOpacity="0.75" strokeWidth="1.4" />
        <ellipse cx="400" cy="516" rx="190" ry="16" fill="rgba(20,21,23,0.07)" />

        {/* Twisting Pavilion Architectural Elevation */}
        {Array.from({ length: floors }).map((_, idx) => {
          const t = idx / Math.max(1, floors - 1);
          const scale = 1 - (1 - params.taper) * t;
          const twistShift = Math.sin(((effectiveTwist * Math.PI) / 180) * t) * 26;
          const slabW = 290 * scale * (params.planScale ?? 1);
          const y = baseY - idx * stepY;
          const x = 400 - slabW / 2 + twistShift;
          const nextT = Math.min(1, (idx + 1) / Math.max(1, floors - 1));
          const nextScale = 1 - (1 - params.taper) * nextT;
          const nextTwistShift = Math.sin(((effectiveTwist * Math.PI) / 180) * nextT) * 26;
          const coreW = slabW * 0.72;
          const coreX = 400 - coreW / 2 + (twistShift + nextTwistShift) * 0.5;
          const coreTopY = baseY - (idx + 1) * stepY;

          return (
            <g key={idx}>
              {idx < floors - 1 && (
                <>
                  {/* Low-E Glazed Core */}
                  <rect
                    x={coreX}
                    y={coreTopY + 6}
                    width={coreW}
                    height={Math.max(12, stepY - 6)}
                    fill="rgba(189, 209, 204, 0.42)"
                    stroke="#2C3038"
                    strokeOpacity="0.35"
                    strokeWidth="1"
                  />

                  {/* Timber Cedar Louver Fins */}
                  {Array.from({ length: louvers }).map((__, lIdx) => {
                    if (params.cullOddLouvers && lIdx % 2 === 1) return null;
                    const u = (lIdx + 0.5) / louvers;
                    const lxTop =
                      400 - (290 * nextScale * (params.planScale ?? 1)) * 0.46 + nextTwistShift + u * (290 * nextScale * 0.92);
                    const lxBot =
                      x + slabW * 0.04 + u * (slabW * 0.92);
                    return (
                      <line
                        key={lIdx}
                        x1={lxBot}
                        y1={y}
                        x2={lxTop}
                        y2={coreTopY + 7}
                        stroke="#C58B52"
                        strokeOpacity="0.82"
                        strokeWidth={Math.max(1.5, 2.2 * (params.louverScale ?? 1))}
                        strokeLinecap="round"
                      />
                    );
                  })}
                </>
              )}

              {/* Limestone Floor Slab */}
              <rect
                x={x}
                y={y - 5}
                width={slabW}
                height={10}
                rx="2"
                fill="#E7E2D6"
                stroke="#2C3038"
                strokeOpacity="0.72"
                strokeWidth="1.2"
              />
            </g>
          );
        })}

        {/* Emerald Pear Axis Annotation */}
        <circle cx="400" cy={topY - 24} r="6" fill="#059669" fillOpacity="0.2" stroke="#059669" strokeWidth="1.5" />
        <circle cx="400" cy={topY - 24} r="2.2" fill="#059669" />
        <line x1="400" y1={topY - 18} x2="400" y2={topY - 4} stroke="#059669" strokeDasharray="3 2" strokeWidth="1.2" />
      </svg>

      <div className="pointer-events-auto absolute bottom-4 right-4 flex items-center gap-2 rounded-full border border-[#141517]/12 bg-[#FAF9F5]/92 px-3 py-1.5 font-mono text-[10.5px] text-[#52555C] shadow-sm">
        <span className="h-2 w-2 rounded-full bg-[#059669]" aria-hidden="true" />
        <span>Architectural Elevation · WebGL Fallback</span>
        {status === "context-lost" && (
          <button
            type="button"
            onClick={onRetry}
            className="ml-1 rounded-full bg-[#059669] px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-[#047857]"
          >
            Retry 3D
          </button>
        )}
      </div>
    </div>
  );
}

function applyPavilionStyling(
  entries: ElementEntry[],
  displayRules: string,
  dispatchFilter: NonNullable<PavilionParams["dispatchFilter"]>,
  wireframeGhost: boolean,
  shadingMode: ShadingMode,
  edgeHighlight: EdgeHighlightMode
) {
  for (const entry of entries) {
    const evaluated = evaluateDisplayRules(displayRules, entry.pear);
    const floorNum = entry.pear.meta["Building.Floor"];
    const solarNum = entry.pear.meta["Solar.Radiation"];
    const passesDispatch =
      dispatchFilter === "all" ||
      (dispatchFilter === "high-solar" && solarNum >= 60) ||
      (dispatchFilter === "low-solar" && solarNum < 60) ||
      (dispatchFilter === "upper-floors" && floorNum >= 4) ||
      (dispatchFilter === "lower-floors" && floorNum < 4);

    entry.mesh.visible = evaluated.visible && passesDispatch;

    if (wireframeGhost) {
      entry.material.color.set("#EAE8E1");
      entry.material.transparent = true;
      entry.material.opacity = 0.28;
      entry.edgeMaterial.color.set("#8A8D96");
      entry.edgeMaterial.opacity = 0.42;
      continue;
    }

    entry.material.transparent = entry.pear.kind === "core";
    entry.material.opacity = entry.pear.kind === "core" ? 0.78 : 1;

    if (shadingMode === "thermal") {
      entry.material.color.set(solarRadiationToHex(entry.pear.meta["Solar.Radiation"]));
    } else if (shadingMode === "technical") {
      entry.material.color.set("#F4F3EE");
    } else {
      entry.material.color.set(evaluated.colorHex);
    }

    const boostEdge =
      edgeHighlight !== "all" && entry.edgeCategory === edgeHighlight;

    if (boostEdge) {
      entry.edgeMaterial.color.set(
        edgeHighlight === "non-manifold"
          ? "#DC2626"
          : edgeHighlight === "naked"
          ? "#D97706"
          : edgeHighlight === "trimmed"
          ? "#059669"
          : "#141517"
      );
      entry.edgeMaterial.opacity = 0.98;
    } else {
      entry.edgeMaterial.color.set(
        shadingMode === "technical" ? "#141517" : "#2C3038"
      );
      const baseOpacity = Math.min(1, 0.38 + evaluated.stroke * 0.25);
      entry.edgeMaterial.opacity =
        edgeHighlight === "all" ? baseOpacity : baseOpacity * 0.32;
    }
  }
}

export const RhinoDaylightViewport = forwardRef<
  RhinoViewportHandle,
  RhinoDaylightViewportProps
>(function RhinoDaylightViewport(
  {
    params,
    displayRules,
    riseProgress = 1,
    shadingMode = "shaded",
    edgeHighlight = "all",
    enableZoom = false,
    interactive = true,
    choreographed = false,
    paused = false,
    scrollMetricsRef,
    cameraAzimuthOffset = 0,
    className = "",
  },
  ref
) {
  const pathname = usePathname();
  const isRouteAllowed = pathname === "/" || pathname.startsWith("/sandbox");

  const [webglStatus, setWebglStatus] = useState<"ok" | "unavailable" | "context-lost">("ok");
  const [retrySeed, setRetrySeed] = useState(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const pavilionGroupRef = useRef<THREE.Group | null>(null);
  const dotsGroupRef = useRef<THREE.Group | null>(null);
  const elementsRef = useRef<ElementEntry[]>([]);
  const pickableRef = useRef<THREE.Mesh[]>([]);
  const raycasterRef = useRef<THREE.Raycaster | null>(null);
  const reducedMotionRef = useRef(false);

  const targetRiseRef = useRef(riseProgress);
  const currentRiseRef = useRef(riseProgress);
  const azimuthRef = useRef(cameraAzimuthOffset);
  const interactiveRef = useRef(interactive);
  const enableZoomRef = useRef(enableZoom);
  const choreographedRef = useRef(choreographed);
  const pausedRef = useRef(paused);
  const routeAllowedRef = useRef(isRouteAllowed);
  const syncLoopRef = useRef<(() => void) | null>(null);
  const scrollMetricsPtrRef = useRef(scrollMetricsRef);
  const userHasOrbitedRef = useRef(false);
  const prevInteractiveRef = useRef(interactive);

  const viewOffsetStateRef = useRef({
    curX: 0,
    curY: 0,
    appliedX: 0,
    appliedY: 0,
    appliedW: 0,
    appliedH: 0,
  });
  const sizeRef = useRef({ w: 1, h: 1 });

  useEffect(() => {
    targetRiseRef.current = riseProgress;
  }, [riseProgress]);

  useEffect(() => {
    azimuthRef.current = cameraAzimuthOffset;
  }, [cameraAzimuthOffset]);

  useEffect(() => {
    choreographedRef.current = choreographed;
  }, [choreographed]);

  useEffect(() => {
    scrollMetricsPtrRef.current = scrollMetricsRef;
  }, [scrollMetricsRef]);

  useEffect(() => {
    pausedRef.current = paused;
    routeAllowedRef.current = isRouteAllowed;
    syncLoopRef.current?.();
  }, [paused, isRouteAllowed]);

  // Initialize Three.js WebGL scene ONCE (or on explicit retry after context loss)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (!canCreateWebGLContext()) {
      const t = window.setTimeout(() => setWebglStatus("unavailable"), 0);
      return () => window.clearTimeout(t);
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf4f3ee);
    scene.fog = new THREE.Fog(0xf4f3ee, 48, 120);
    sceneRef.current = scene;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    sizeRef.current = { w: width, h: height };
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.2, 220);
    camera.position.copy(DEFAULT_CAM_POS);
    cameraRef.current = camera;

    const getTargetPixelRatio = () => {
      const isMobile =
        window.innerWidth < 768 ||
        Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
      return isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    };

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance",
        preserveDrawingBuffer: true,
      });
    } catch {
      const t = window.setTimeout(() => setWebglStatus("unavailable"), 0);
      return () => window.clearTimeout(t);
    }
    renderer.setPixelRatio(getTargetPixelRatio());
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = interactiveRef.current
      ? enableZoomRef.current
        ? "none"
        : "pan-y"
      : "auto";
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    let visibleInViewport = true;
    let contextLost = false;
    let rafId = 0;
    let lastTime = performance.now();

    const reducedQuery =
      typeof window !== "undefined" && window.matchMedia
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    reducedMotionRef.current = Boolean(reducedQuery?.matches);
    const onReducedChange = () => {
      reducedMotionRef.current = Boolean(reducedQuery?.matches);
    };
    reducedQuery?.addEventListener("change", onReducedChange);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      setWebglStatus("context-lost");
    };

    const onContextRestored = () => {
      contextLost = false;
      setWebglStatus("ok");
      syncLoopRef.current?.();
    };

    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_TARGET);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enabled = interactiveRef.current;
    controls.enableRotate = interactiveRef.current;
    controls.enablePan = interactiveRef.current;
    controls.enableZoom = interactiveRef.current && enableZoomRef.current;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minDistance = 14;
    controls.maxDistance = 64;
    controls.update();
    controlsRef.current = controls;

    const onControlStart = () => {
      userHasOrbitedRef.current = true;
    };
    controls.addEventListener("start", onControlStart);

    // Warm sunlit architectural lighting
    const hemi = new THREE.HemisphereLight(0xfffdf7, 0xd9d4c7, 0.92);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4e0, 1.95);
    sun.position.set(22, 34, 18);
    sun.castShadow = true;
    const shadowRes = window.innerWidth < 768 ? 1024 : 2048;
    sun.shadow.mapSize.set(shadowRes, shadowRes);
    sun.shadow.camera.near = 4;
    sun.shadow.camera.far = 96;
    sun.shadow.camera.left = -22;
    sun.shadow.camera.right = 22;
    sun.shadow.camera.top = 28;
    sun.shadow.camera.bottom = -22;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0xdbeafe, 0.48);
    fill.position.set(-20, 14, -18);
    scene.add(fill);

    // Shadow catcher ground plane
    const groundGeo = new THREE.PlaneGeometry(80, 80);
    const groundMat = new THREE.ShadowMaterial({ opacity: 0.14 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Rhino CPlane grid + Red/Green origin axes
    const cplane = buildCPlaneGrid();
    scene.add(cplane);

    const pavilionGroup = new THREE.Group();
    scene.add(pavilionGroup);
    pavilionGroupRef.current = pavilionGroup;

    const dotsGroup = new THREE.Group();
    scene.add(dotsGroup);
    dotsGroupRef.current = dotsGroup;

    raycasterRef.current = new THREE.Raycaster();

    const desiredCamPos = new THREE.Vector3();
    const desiredTarget = new THREE.Vector3(0, 8.4, 0);

    const canAnimate = () =>
      !contextLost &&
      !document.hidden &&
      visibleInViewport &&
      !pausedRef.current &&
      routeAllowedRef.current &&
      sizeRef.current.w > 1 &&
      sizeRef.current.h > 1;

    const animate = (now: number) => {
      if (!canAnimate()) {
        rafId = 0;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const dampAlpha = reducedMotionRef.current ? 0.35 : 1 - Math.exp(-6.5 * dt);

      const snapshot = scrollMetricsPtrRef.current?.current;
      const isChoreographed = choreographedRef.current && Boolean(snapshot);

      if (isChoreographed && snapshot) {
        const bp = snapshot.beatProgress;
        const p0 = smooth01(0, 1, bp["ch0-hero"]);
        const p1a = smooth01(0, 1, bp["ch1-pears"]);
        const p1b = smooth01(0, 1, bp["ch1-meta"]);
        const p1c = smooth01(0, 1, bp["ch1-modifiers"]);
        const p1d = smooth01(0, 1, bp["ch1-wireless"]);
        const p2 = smooth01(0, 1, bp["ch2-optics"]);
        const p3 = smooth01(0, 1, bp["ch3-interface"]);
        const p4 = smooth01(0.06, 0.56, bp["ch4-bridge"]);

        const ambientBreath = reducedMotionRef.current
          ? 0
          : Math.sin((now * 0.001) * 0.24) * 0.09 * (1 - p4);

        const azimuth =
          0.72 +
          0.32 * p0 +
          0.55 * p1a +
          0.52 * p1b +
          0.5 * p1c +
          0.5 * p1d +
          0.72 * p2 +
          0.85 * p3 +
          0.55 * p4 +
          ambientBreath;

        const radius =
          35.5 -
          3.0 * p0 -
          3.3 * p1a +
          1.2 * p1b +
          2.2 * p1c +
          1.4 * p1d -
          3.0 * p2 +
          4.0 * p3 +
          2.0 * p4;

        const camY =
          17.5 -
          1.5 * p0 -
          2.2 * p1a +
          1.8 * p1b +
          2.4 * p1c -
          1.0 * p1d -
          1.8 * p2 +
          1.8 * p3 +
          1.0 * p4;

        const { w, h } = sizeRef.current;
        const isDesktop = w >= 1024;
        const heroRightShift = 1 - p0;
        const ch2RightShift =
          smooth01(0.0, 0.14, bp["ch2-optics"]) *
          (1 - smooth01(0.86, 1.0, bp["ch2-optics"]));

        const targetOffsetX = isDesktop
          ? -0.08 * heroRightShift - 0.13 * ch2RightShift + 0.25 * p4
          : 0;
        const targetOffsetY = 0;

        const vo = viewOffsetStateRef.current;
        vo.curX += (targetOffsetX - vo.curX) * dampAlpha;
        vo.curY += (targetOffsetY - vo.curY) * dampAlpha;

        const nearZero = Math.abs(vo.curX) < 0.0004 && Math.abs(vo.curY) < 0.0004;
        if (
          Math.abs(vo.curX - vo.appliedX) > 0.0003 ||
          Math.abs(vo.curY - vo.appliedY) > 0.0003 ||
          vo.appliedW !== w ||
          vo.appliedH !== h
        ) {
          if (nearZero) {
            camera.clearViewOffset();
            vo.appliedX = 0;
            vo.appliedY = 0;
          } else {
            camera.setViewOffset(w, h, vo.curX * w, vo.curY * h, w, h);
            vo.appliedX = vo.curX;
            vo.appliedY = vo.curY;
          }
          vo.appliedW = w;
          vo.appliedH = h;
        }

        pavilionGroup.position.y = 0;
        pavilionGroup.rotation.y = 0;
        if (dotsGroupRef.current) {
          dotsGroupRef.current.position.y = 0;
          dotsGroupRef.current.rotation.y = 0;
        }

        if (!interactiveRef.current || !userHasOrbitedRef.current) {
          desiredCamPos.set(
            Math.sin(azimuth) * radius,
            camY,
            Math.cos(azimuth) * radius
          );
          camera.position.lerp(desiredCamPos, dampAlpha);
          controls.target.lerp(desiredTarget, dampAlpha);
          camera.lookAt(controls.target);
        } else {
          controls.update();
        }
      } else {
        // Standalone / unchoreographed viewport behavior
        const targetRise = targetRiseRef.current;
        currentRiseRef.current += (targetRise - currentRiseRef.current) * 0.12;
        const dropY = -(1 - currentRiseRef.current) * 24;
        pavilionGroup.position.y = dropY;
        pavilionGroup.rotation.y = azimuthRef.current * 0.35;
        if (dotsGroupRef.current) {
          dotsGroupRef.current.position.y = dropY;
          dotsGroupRef.current.rotation.y = azimuthRef.current * 0.35;
        }
        controls.update();
      }

      renderer.render(scene, camera);

      if (canAnimate()) {
        rafId = window.requestAnimationFrame(animate);
      } else {
        rafId = 0;
      }
    };

    const syncLoop = () => {
      if (canAnimate()) {
        if (!rafId) {
          lastTime = performance.now();
          rafId = window.requestAnimationFrame(animate);
        }
      } else if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    syncLoopRef.current = syncLoop;

    const observer = new IntersectionObserver(
      (entries) => {
        visibleInViewport = entries[0]?.isIntersecting ?? true;
        syncLoop();
      },
      { threshold: 0.02 }
    );
    observer.observe(container);

    const resizeObserver = new ResizeObserver(() => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      sizeRef.current = { w, h };
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setPixelRatio(getTargetPixelRatio());
      rendererRef.current.setSize(w, h);
      syncLoop();
    });
    resizeObserver.observe(container);

    document.addEventListener("visibilitychange", syncLoop);
    syncLoop();

    return () => {
      syncLoopRef.current = null;
      document.removeEventListener("visibilitychange", syncLoop);
      reducedQuery?.removeEventListener("change", onReducedChange);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);
      if (rafId) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      resizeObserver.disconnect();
      controls.removeEventListener("start", onControlStart);
      controls.dispose();
      disposeGroup(pavilionGroup);
      disposeGroup(dotsGroup);
      disposeGroup(cplane);
      groundGeo.dispose();
      groundMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
      pavilionGroupRef.current = null;
      dotsGroupRef.current = null;
    };
  }, [retrySeed]);

  // Synchronize interactive OrbitControls and wheel zoom cleanly without remounting WebGL
  useEffect(() => {
    interactiveRef.current = interactive;
    enableZoomRef.current = enableZoom;

    if (prevInteractiveRef.current && !interactive) {
      userHasOrbitedRef.current = false;
    }
    prevInteractiveRef.current = interactive;

    const controls = controlsRef.current;
    const renderer = rendererRef.current;
    if (controls) {
      controls.enabled = interactive;
      controls.enableRotate = interactive;
      controls.enablePan = interactive;
      controls.enableZoom = interactive && enableZoom;
    }
    if (renderer) {
      renderer.domElement.style.touchAction = interactive
        ? enableZoom
          ? "none"
          : "pan-y"
        : "auto";
    }
  }, [interactive, enableZoom]);

  const metaOverridesKey = JSON.stringify(params.metaOverrides ?? null);
  const structKey = `${params.floors}|${params.twistDeg}|${params.taper}|${params.louversPerFloor}|${params.planAspect ?? 1}|${params.planScale ?? 1}|${params.louverScale ?? 1}|${Boolean(params.reverseTwist)}|${Boolean(params.cullOddLouvers)}|${Boolean(params.graftedSites)}|${Boolean(params.flattenedSites)}|${Boolean(params.sortedBySolar)}|${metaOverridesKey}`;

  // Rebuild architectural pavilion geometry whenever structural params change
  useEffect(() => {
    const group = pavilionGroupRef.current;
    if (!group) return;

    disposeGroup(group);
    const entries: ElementEntry[] = [];
    const pickables: THREE.Mesh[] = [];

    const floors = Math.max(3, Math.min(14, Math.round(params.floors)));
    const louversPerFloor = Math.max(4, Math.min(28, Math.round(params.louversPerFloor)));
    const floorHeight = 2.35;
    const planScale = Math.max(0.55, Math.min(1.6, params.planScale ?? 1));
    const planAspect = Math.max(0.55, Math.min(1.8, params.planAspect ?? 1));
    const louverScale = Math.max(0.5, Math.min(2.0, params.louverScale ?? 1));
    const baseWidth = 11.2 * planScale * planAspect;
    const baseDepth = (8.4 * planScale) / Math.sqrt(planAspect);
    const sunDir = new THREE.Vector3(0.65, 0.55, 0.52).normalize();
    const effectiveTwistDeg = params.reverseTwist ? -params.twistDeg : params.twistDeg;
    const overrideOps = params.metaOverrides?.ops;
    const overrideTags = params.metaOverrides?.tags ?? {};
    const overrideMode = params.metaOverrides?.overrideMode ?? "strong";

    const applyOverrides = (meta: PearUserData["meta"]) => {
      if (overrideOps && overrideOps.length > 0) {
        for (const op of overrideOps) {
          const k = op.key.trim();
          if (!k) continue;
          if (op.mode === "strong" || meta[k] === undefined) {
            meta[k] = op.value;
          }
        }
        return;
      }
      for (const [k, v] of Object.entries(overrideTags)) {
        if (!k.trim()) continue;
        if (overrideMode === "strong" || meta[k] === undefined) {
          meta[k] = v;
        }
      }
    };

    const resolveSite = (twig: number, branch: number, item: number, flatCounter: number) => {
      if (params.flattenedSites) return `{0}[${flatCounter}]`;
      if (params.graftedSites) return `{${twig};${branch};${item}}[0]`;
      return `{${twig};${branch}}[${item}]`;
    };

    let flatIdx = 0;

    for (let f = 1; f <= floors; f++) {
      const t = (f - 1) / Math.max(1, floors - 1);
      const scale = 1 - (1 - params.taper) * t;
      const twistRad = ((effectiveTwistDeg * Math.PI) / 180) * t;
      const ySlab = (f - 1) * floorHeight + 0.22;
      const w = baseWidth * scale;
      const d = baseDepth * scale;

      const floorGroup = new THREE.Group();
      floorGroup.position.set(0, ySlab, 0);
      floorGroup.rotation.y = twistRad;

      // 1. Limestone Floor Slab
      const slabGeo = new THREE.BoxGeometry(w, 0.36, d);
      const slabMat = new THREE.MeshStandardMaterial({
        color: 0xe7e2d6,
        roughness: 0.82,
        metalness: 0.04,
      });
      const slabMesh = new THREE.Mesh(slabGeo, slabMat);
      slabMesh.castShadow = true;
      slabMesh.receiveShadow = true;

      const slabSolar = Math.round(46 + t * 44);
      const slabPear: PearUserData = {
        kind: "slab",
        name: `Limestone Slab ${String(f).padStart(2, "0")}`,
        site: resolveSite(0, f - 1, 0, flatIdx++),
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
      applyOverrides(slabPear.meta);
      slabMesh.userData.pear = slabPear;

      const slabEdgeGeo = new THREE.EdgesGeometry(slabGeo, 18);
      const slabEdgeMat = new THREE.LineBasicMaterial({
        color: 0x2c3038,
        transparent: true,
        opacity: 0.72,
      });
      const slabEdges = new THREE.LineSegments(slabEdgeGeo, slabEdgeMat);
      slabMesh.add(slabEdges);
      floorGroup.add(slabMesh);

      entries.push({
        mesh: slabMesh,
        material: slabMat,
        edgeLines: slabEdges,
        edgeMaterial: slabEdgeMat,
        pear: slabPear,
        edgeCategory: f === floors || f === 1 ? "naked" : "interior",
      });
      pickables.push(slabMesh);

      // 2. Recessed Low-E Glazed Core (between slabs except top roof)
      if (f < floors) {
        const coreH = floorHeight - 0.38;
        const coreGeo = new THREE.BoxGeometry(w * 0.72, coreH, d * 0.72);
        const coreMat = new THREE.MeshStandardMaterial({
          color: 0xbdd1cc,
          roughness: 0.25,
          metalness: 0.12,
          transparent: true,
          opacity: 0.78,
        });
        const coreMesh = new THREE.Mesh(coreGeo, coreMat);
        coreMesh.position.y = floorHeight * 0.5;
        coreMesh.castShadow = true;
        coreMesh.receiveShadow = true;

        const coreSolar = Math.round(32 + t * 38);
        const corePear: PearUserData = {
          kind: "core",
          name: `Low-E Curtain Core ${String(f).padStart(2, "0")}`,
          site: resolveSite(2, f - 1, 0, flatIdx++),
          valueType: "Pear<Brep>",
          meta: {
            "Building.Floor": f,
            "Solar.Radiation": coreSolar,
            "Solar.Kw": Number((coreSolar * 0.085).toFixed(1)),
            "Physics.Material": "Glass.LowE",
            "Axis.Normal#": [
              Number(Math.cos(twistRad).toFixed(2)),
              0,
              Number(Math.sin(twistRad).toFixed(2)),
            ],
            "Display.Colour": "#BDD1CC",
            "Display.Stroke": 0.9,
          },
        };
        applyOverrides(corePear.meta);
        coreMesh.userData.pear = corePear;

        const coreEdgeGeo = new THREE.EdgesGeometry(coreGeo, 20);
        const coreEdgeMat = new THREE.LineBasicMaterial({
          color: 0x2c3038,
          transparent: true,
          opacity: 0.45,
        });
        const coreEdges = new THREE.LineSegments(coreEdgeGeo, coreEdgeMat);
        coreMesh.add(coreEdges);
        floorGroup.add(coreMesh);

        entries.push({
          mesh: coreMesh,
          material: coreMat,
          edgeLines: coreEdges,
          edgeMaterial: coreEdgeMat,
          pear: corePear,
          edgeCategory: "trimmed",
        });
        pickables.push(coreMesh);

        // 3. Perimeter Timber Cedar Louvers (each carries world-transformed Axis.Normal#)
        const perimeter = 2 * (w + d);
        interface LouverSpec {
          l: number;
          lx: number;
          lz: number;
          louverYaw: number;
          worldNormalVec: THREE.Vector3;
          solarVal: number;
        }
        const floorLouvers: LouverSpec[] = [];

        for (let rawL = 0; rawL < louversPerFloor; rawL++) {
          const l = params.reverseTwist ? louversPerFloor - 1 - rawL : rawL;
          if (params.cullOddLouvers && rawL % 2 === 1) continue;

          const dist = (l / louversPerFloor) * perimeter;
          let lx = 0;
          let lz = 0;
          let localNx = 0;
          let localNz = 1;

          if (dist < w) {
            lx = -w * 0.5 + dist;
            lz = d * 0.5 - 0.16;
            localNx = 0;
            localNz = 1;
          } else if (dist < w + d) {
            lx = w * 0.5 - 0.16;
            lz = d * 0.5 - (dist - w);
            localNx = 1;
            localNz = 0;
          } else if (dist < 2 * w + d) {
            lx = w * 0.5 - (dist - (w + d));
            lz = -d * 0.5 + 0.16;
            localNx = 0;
            localNz = -1;
          } else {
            lx = -w * 0.5 + 0.16;
            lz = -d * 0.5 + (dist - (2 * w + d));
            localNx = -1;
            localNz = 0;
          }

          const louverYaw = Math.atan2(localNx, localNz) + (params.reverseTwist ? -0.42 : 0.42);
          const worldNormalVec = new THREE.Vector3(localNx, 0.12, localNz)
            .normalize()
            .applyAxisAngle(new THREE.Vector3(0, 1, 0), twistRad + 0.28);

          const sunScore = Math.max(0, worldNormalVec.dot(sunDir));
          const solarVal = Math.min(100, Math.round(24 + sunScore * 56 + t * 24));
          floorLouvers.push({ l, lx, lz, louverYaw, worldNormalVec, solarVal });
        }

        if (params.sortedBySolar) {
          floorLouvers.sort((a, b) => a.solarVal - b.solarVal);
        }

        floorLouvers.forEach((spec, idx) => {
          const { l, lx, lz, louverYaw, worldNormalVec, solarVal } = spec;
          const heightScale = params.sortedBySolar
            ? 0.68 + 0.3 * (idx / Math.max(1, floorLouvers.length - 1))
            : 0.96;
          const louverH = coreH * heightScale;
          const louverGeo = new THREE.BoxGeometry(
            0.16 * louverScale,
            louverH,
            0.54 * louverScale
          );
          const louverMat = new THREE.MeshStandardMaterial({
            color: 0xc58b52,
            roughness: 0.68,
            metalness: 0.05,
          });
          const louverMesh = new THREE.Mesh(louverGeo, louverMat);
          louverMesh.position.set(lx, floorHeight * 0.5 - (coreH * 0.96 - louverH) * 0.5, lz);
          louverMesh.rotation.y = louverYaw;
          louverMesh.castShadow = true;
          louverMesh.receiveShadow = true;

          const siteItemIdx = params.sortedBySolar ? idx : l;
          const louverPear: PearUserData = {
            kind: "louver",
            name: `Cedar Louver ${String(f).padStart(2, "0")}-${String(siteItemIdx + 1).padStart(2, "0")}`,
            site: resolveSite(1, f - 1, siteItemIdx, flatIdx++),
            valueType: "Pear<Brep>",
            meta: {
              "Building.Floor": f,
              "Solar.Radiation": solarVal,
              "Solar.Kw": Number((solarVal * 0.085).toFixed(1)),
              "Physics.Material": "Timber.Cedar",
              "Axis.Normal#": [
                Number(worldNormalVec.x.toFixed(2)),
                Number(worldNormalVec.y.toFixed(2)),
                Number(worldNormalVec.z.toFixed(2)),
              ],
              "Display.Colour": "#C58B52",
              "Display.Stroke": 1.0,
            },
          };
          applyOverrides(louverPear.meta);
          louverMesh.userData.pear = louverPear;

          const louverEdgeGeo = new THREE.EdgesGeometry(louverGeo, 20);
          const louverEdgeMat = new THREE.LineBasicMaterial({
            color: 0x2c3038,
            transparent: true,
            opacity: 0.58,
          });
          const louverEdges = new THREE.LineSegments(louverEdgeGeo, louverEdgeMat);
          louverMesh.add(louverEdges);
          floorGroup.add(louverMesh);

          entries.push({
            mesh: louverMesh,
            material: louverMat,
            edgeLines: louverEdges,
            edgeMaterial: louverEdgeMat,
            pear: louverPear,
            edgeCategory: l % 7 === 0 ? "non-manifold" : "naked",
          });
          pickables.push(louverMesh);
        });
      }

      group.add(floorGroup);
    }

    elementsRef.current = entries;
    pickableRef.current = pickables;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [structKey, retrySeed]);

  const dispatchFilter = params.dispatchFilter ?? "all";
  const wireframeGhost = Boolean(params.wireframeGhost);
  const dotEnabled = Boolean(params.dotConfig?.enabled);
  const dotMetaKey = params.dotConfig?.metaKey ?? "Building.Floor";

  // Apply Display Rules, Dispatch Filter, Wireframe Ghost, Shading Mode, and Split Edge Highlight in-place (<1ms)
  useEffect(() => {
    applyPavilionStyling(
      elementsRef.current,
      displayRules,
      dispatchFilter,
      wireframeGhost,
      shadingMode,
      edgeHighlight
    );
  }, [displayRules, shadingMode, edgeHighlight, structKey, dispatchFilter, wireframeGhost, retrySeed]);

  // Render live 3D Dot From Meta sprites cleanly beside visible floor slabs
  useEffect(() => {
    const dotsGroup = dotsGroupRef.current;
    if (!dotsGroup) return;

    disposeGroup(dotsGroup);
    if (!dotEnabled || wireframeGhost) return;

    pavilionGroupRef.current?.updateMatrixWorld(true);

    const visibleSlabs = elementsRef.current.filter(
      (e) => e.pear.kind === "slab" && e.mesh.visible
    );
    const step = Math.max(1, Math.ceil(visibleSlabs.length / 10));
    const worldPos = new THREE.Vector3();

    visibleSlabs.forEach((entry, idx) => {
      if (idx % step !== 0 && idx !== visibleSlabs.length - 1) return;
      entry.mesh.geometry.computeBoundingBox();
      const bb = entry.mesh.geometry.boundingBox;
      const offsetX = bb ? bb.max.x + 0.85 : 6.2;
      const offsetZ = bb ? bb.max.z + 0.45 : 4.4;
      entry.mesh.updateWorldMatrix(true, false);
      worldPos.set(offsetX, 0.48, offsetZ).applyMatrix4(entry.mesh.matrixWorld);
      const labelText = formatMetaDotValue(entry.pear, dotMetaKey);
      const sprite = createDotLabelSprite(labelText);
      sprite.position.copy(worldPos);
      dotsGroup.add(sprite);
    });
  }, [dotEnabled, dotMetaKey, structKey, displayRules, dispatchFilter, wireframeGhost]);

  useImperativeHandle(ref, () => ({
    raycastAtClientPoint(clientX: number, clientY: number): PearHitResult | null {
      const renderer = rendererRef.current;
      const camera = cameraRef.current;
      const raycaster = raycasterRef.current;
      if (!renderer || !camera || !raycaster) return null;

      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;

      const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
      const visibleMeshes = pickableRef.current.filter((m) => m.visible);
      const hits = raycaster.intersectObjects(visibleMeshes, false);
      const hit = hits.find((h) => Boolean(h.object.userData?.pear));
      if (!hit) return null;

      return {
        pear: hit.object.userData.pear as PearUserData,
        worldPoint: [
          Number(hit.point.x.toFixed(2)),
          Number(hit.point.y.toFixed(2)),
          Number(hit.point.z.toFixed(2)),
        ],
        distance: Number(hit.distance.toFixed(2)),
        screenX: clientX - rect.left,
        screenY: clientY - rect.top,
      };
    },
    getCanvasElement() {
      return rendererRef.current?.domElement ?? null;
    },
    getContainerRect() {
      return containerRef.current?.getBoundingClientRect() ?? null;
    },
    resetCamera() {
      userHasOrbitedRef.current = false;
      if (!cameraRef.current || !controlsRef.current) return;
      if (!choreographedRef.current) {
        cameraRef.current.position.copy(DEFAULT_CAM_POS);
        controlsRef.current.target.copy(DEFAULT_TARGET);
        controlsRef.current.update();
      }
    },
  }));

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full select-none ${className}`}
      aria-label="Rhino 9 Daylight Architectural Viewport"
    >
      {webglStatus !== "ok" && (
        <PavilionElevationFallback
          params={params}
          status={webglStatus}
          onRetry={() => {
            setWebglStatus("ok");
            setRetrySeed((s) => s + 1);
          }}
        />
      )}
    </div>
  );
});
