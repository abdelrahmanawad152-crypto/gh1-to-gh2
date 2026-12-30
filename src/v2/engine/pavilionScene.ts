import * as THREE from "three";
import {
  Spring,
  clamp,
  isReducedMotion,
  lerp,
  smoothstep,
  smootherstep,
} from "./spring";

export type V2Act = 1 | 2 | 3;
export type Act3SubMode = "refactor" | "translator";
export type DisplayRuleMode = "travertine" | "torsion" | "daylight";
export type RibEdgeStyle = "champagne" | "fault" | "emerald";

export interface PavilionSceneOptions {
  onContextLostChange?: (lost: boolean) => void;
}

export interface RibMeta {
  site: string;
  zone: "WEST" | "BRIDGE" | "EAST";
  material: "TIMBER" | "STONE" | "GLASS";
  torsionDeg: number;
}

export interface CameraPreset {
  theta: number;
  phi: number;
  radius: number;
  lookX: number;
  lookY: number;
  fov?: number;
}

export interface RibTargetSpec {
  scale?: number;
  lift?: number;
  twist?: number;
  tilt?: number;
  opacity?: number;
  color?: THREE.Color | string | number;
  edge?: RibEdgeStyle;
  delayMs?: number;
}

export interface RibRaycastHit {
  ribIdx: number;
  site: string;
  zone: "WEST" | "BRIDGE" | "EAST";
  material: "TIMBER" | "STONE" | "GLASS";
  torsionDeg: number;
  meta: RibMeta;
}

export interface Act2PavilionConfig {
  shiftIndex: number; // 0..7
  stepIndex: number; // 0..2
  ribCount: number; // 20..52
  twistAngle: number; // 30..135
  s1Culled: boolean;
  s1BakeOn: boolean;
  s2Mods: {
    removeNulls: boolean;
    reverse: boolean;
    cullOdd: boolean;
    simplify: boolean;
    graft: boolean;
  };
  fieldWave: boolean;
  displayRule: DisplayRuleMode;
  hoveredRibIdx: number;
  lockBasePortals: boolean;
  clampTorsion: boolean;
  waveMode?: "default" | "displaySweep" | "instantHover";
}

export type BloatKey =
  | "clean"
  | "reverse"
  | "graft"
  | "radians"
  | "anemone"
  | "spaghetti"
  | "material"
  | "preview";

export interface Act3RefactorConfig {
  cleaned: Record<BloatKey, boolean>;
  twistAngle: number;
  shaderMode: DisplayRuleMode;
  waveDelayMs?: number;
}

const ACT2_NULL_RIBS = new Set([10, 11, 12]);
const ACT3_NULL_RIBS = new Set([10, 18, 27]);

interface RibPoolItem {
  index: number;
  group: THREE.Group;
  mat: THREE.MeshStandardMaterial;
  edges: THREE.LineSegments[];
  // Per-rib second-order springs (Acts 2 & 3)
  sScale: Spring;
  sLift: Spring;
  sZ: Spring;
  sTwist: Spring;
  sTilt: Spring;
  sOpacity: Spring;
  sR: Spring;
  sG: Spring;
  sB: Spring;
  // Metadata for Pear Scope & Display Rules
  meta: RibMeta;
  // Act 1 36-rib unfold choreography parameters
  u36: number;
  centerDist: number;
  baseX: number;
  baseY: number;
  baseRotX: number;
  explodeZ: number;
  explodeY: number;
  hingeY: number;
  coreStrip: THREE.Mesh | null;
  datumNode: THREE.Mesh | null;
}

interface LightShaftItem {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  baseOp: number;
  phase: number;
}

interface DustSeed {
  baseX: number;
  baseY: number;
  baseZ: number;
  speed: number;
  amp: number;
  phase: number;
}

interface CustomStripItem {
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  baseX: number;
  uMid: number;
  centerDist: number;
  explodeZ: number;
}

export const MAX_RIBS = 52;
const ACT1_RIB_COUNT = 36;
const BASE_SPAN = 14.8;
const STUDIO_SPAN = 14.6;
const W_FRAME = 3.85;
const H_FRAME = 2.4;
const THICK = 0.15;
const DEPTH = 0.115;
const MAX_TWIST_RAD = (95 * Math.PI) / 180;
const DUST_COUNT = 140;
const CUSTOM_STRIP_COUNT = 18;

const ACT2_DEFAULT_CAM: CameraPreset = {
  theta: 0.42,
  phi: 1.26,
  radius: 15.8,
  lookX: -0.5,
  lookY: 0.45,
  fov: 38,
};

const ACT3_REFACTOR_CAM: CameraPreset = {
  theta: 0.48,
  phi: 1.24,
  radius: 18.6,
  lookX: 0.0,
  lookY: 0.55,
  fov: 35,
};

const ACT3_TRANSLATOR_CAM: CameraPreset = {
  theta: 0.28,
  phi: 1.28,
  radius: 23.5,
  lookX: 0.0,
  lookY: 0.2,
  fov: 35,
};

export class PavilionScene {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private fog: THREE.FogExp2;

  // Lighting rig (calibrated for Three.js 0.188.0 with explicit decay = 0)
  private hemiLight: THREE.HemisphereLight;
  private keySpot: THREE.SpotLight;
  private studioKeyDir: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private coreLight: THREE.PointLight;
  private emeraldBounce: THREE.PointLight;

  // Scene groups & shared materials/geometries
  private plinthGroup: THREE.Group;
  private plinthRings: THREE.Mesh[] = [];
  private pavilionGroup: THREE.Group;
  private customGroup: THREE.Group;

  private sharedGeos: THREE.BufferGeometry[] = [];
  private sharedMats: THREE.Material[] = [];
  private beamTexture: THREE.CanvasTexture;
  private customTexture: THREE.Texture | null = null;

  private matEdgeChamp: THREE.LineBasicMaterial;
  private matEdgeFault: THREE.LineBasicMaterial;
  private matEdgeEmerald: THREE.LineBasicMaterial;
  private glassMat: THREE.MeshPhysicalMaterial;
  private coreGlowMat: THREE.MeshBasicMaterial;
  private emeraldThreadMat: THREE.LineBasicMaterial;
  private datumNodeMat: THREE.MeshBasicMaterial;
  private dustMat: THREE.PointsMaterial;
  private dustGeo: THREE.BufferGeometry;

  private ribs: RibPoolItem[] = [];
  private glassFins: THREE.Mesh[] = [];
  private raycastMeshes: THREE.Mesh[] = [];
  private chordLines: THREE.Line[] = [];
  private chordOffsets: THREE.Vector3[] = [];
  private emeraldThread: THREE.Line;
  private lightShafts: LightShaftItem[] = [];
  private dustPoints: THREE.Points;
  private dustSeeds: DustSeed[] = [];
  private customStrips: CustomStripItem[] = [];

  // Atmosphere & Act state
  private activeAct: V2Act = 1;
  private act3SubMode: Act3SubMode = "refactor";
  private unfoldP = 0;
  private introProgress = 0;
  private customRenderMode = false;
  private ribCount = 36;
  private studioTwistAngle = 90;
  private studioReverse = false;
  private orbitEnabled = false;
  private hideGlassFins = false;
  private lastAct2Config: Act2PavilionConfig | null = null;

  // Second-order Springs for Dual-Mode Atmosphere & Camera Dollies
  private studioBlendSpring = new Spring(0, 58, 15.5);
  private fieldWaveSpring = new Spring(0, 75, 15);
  private fogDensitySpring = new Spring(0.038, 48, 14);
  private bgRSpring = new Spring(5 / 255, 52, 15);
  private bgGSpring = new Spring(6 / 255, 52, 15);
  private bgBSpring = new Spring(8 / 255, 52, 15);

  private camThetaSpring = new Spring(ACT2_DEFAULT_CAM.theta, 65, 15);
  private camPhiSpring = new Spring(ACT2_DEFAULT_CAM.phi, 65, 15);
  private camRadSpring = new Spring(ACT2_DEFAULT_CAM.radius, 60, 14);
  private camLookXSpring = new Spring(ACT2_DEFAULT_CAM.lookX, 65, 15);
  private camLookYSpring = new Spring(ACT2_DEFAULT_CAM.lookY, 65, 15);
  private fovSpring = new Spring(34, 95, 18);
  private orbitThetaSpring = new Spring(0, 80, 16);
  private orbitPhiSpring = new Spring(0, 80, 16);
  private mouseXSpring = new Spring(0, 55, 14);
  private mouseYSpring = new Spring(0, 55, 14);

  // Reusable colors & vectors (zero per-frame allocations)
  private readonly bgVoid = new THREE.Color("#050608");
  private readonly bgAct2 = new THREE.Color("#07080A");
  private readonly bgAct3 = new THREE.Color("#0B0C0E");
  private readonly bgCurrent = new THREE.Color("#050608");
  private readonly hemiSkyAct1 = new THREE.Color(0x6b84a6);
  private readonly hemiSkyStudio = new THREE.Color(0x8fa8c8);
  private readonly hemiGndAct1 = new THREE.Color(0x120e0b);
  private readonly hemiGndStudio = new THREE.Color(0x15120e);
  private readonly rimColAct1 = new THREE.Color(0x6b9bd2);
  private readonly rimColStudio = new THREE.Color(0x8ea8c4);
  private readonly coreColAct1 = new THREE.Color(0xffb36b);
  private readonly coreColStudio = new THREE.Color(0xf59e0b);

  private readonly colTrav = new THREE.Color("#3A3D42");
  private readonly colTimber = new THREE.Color("#9E7850");
  private readonly colStone = new THREE.Color("#272B33");
  private readonly colGlass = new THREE.Color("#3B5763");
  private readonly colFault = new THREE.Color("#EF4444");
  private readonly colEm = new THREE.Color("#10B981");
  private readonly colEmDeep = new THREE.Color("#1E4D3E");
  private readonly colChamp = new THREE.Color("#D8C7A8");
  private readonly colWarm = new THREE.Color("#F59E0B");
  private readonly colCool = new THREE.Color("#3B556E");
  private readonly colAct3Fault = new THREE.Color("#E05A47");
  private readonly colAct3Amber = new THREE.Color("#9E7334");
  private readonly colAct3Em = new THREE.Color("#34D399");
  private readonly colAct3Cool = new THREE.Color("#2E4A66");
  private readonly colAct3Gold = new THREE.Color("#E6A23C");
  private readonly tmpColor = new THREE.Color();

  private readonly tmpVec = new THREE.Vector3();
  private readonly tmpCamPosA = new THREE.Vector3();
  private readonly tmpCamPosB = new THREE.Vector3();
  private readonly tmpLookA = new THREE.Vector3();
  private readonly tmpLookB = new THREE.Vector3();
  private readonly tmpProj = new THREE.Vector3();
  private readonly xAxis = new THREE.Vector3(1, 0, 0);
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNDC = new THREE.Vector2(-2, -2);

  // Loop & lifecycle management
  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;
  private disposed = false;
  private contextLost = false;
  private waveGeneration = 0;
  private customRenderGen = 0;
  private timers = new Set<number>();
  private syncWaveTimers = new Set<number>();
  private onContextLostChange?: (lost: boolean) => void;
  private onFrameCallback: ((dt: number, elapsed: number) => void) | null =
    null;

  private readonly handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.onContextLostChange?.(true);
  };

  private readonly handleContextRestored = (): void => {
    this.contextLost = false;
    this.lastTime = 0;
    this.resize();
    this.startLoop();
    this.onContextLostChange?.(false);
  };

  private readonly handleVisibilityChange = (): void => {
    this.lastTime = 0;
  };

  constructor(canvas: HTMLCanvasElement, options?: PavilionSceneOptions) {
    this.canvas = canvas;
    this.onContextLostChange = options?.onContextLostChange;

    this.canvas.addEventListener("webglcontextlost", this.handleContextLost);
    this.canvas.addEventListener(
      "webglcontextrestored",
      this.handleContextRestored
    );
    document.addEventListener("visibilitychange", this.handleVisibilityChange);

    // 1. Renderer setup (Three.js 0.188.0 ACES Filmic + sRGB)
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    // 2. Scene, Fog & Camera
    this.scene = new THREE.Scene();
    this.scene.background = this.bgCurrent;
    this.fog = new THREE.FogExp2(0x050608, 0.038);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 160);

    // 3. Lighting Rig (Three.js 0.188.0 calibrated with explicit decay = 0)
    this.hemiLight = new THREE.HemisphereLight(0x6b84a6, 0x120e0b, 0.85);
    this.scene.add(this.hemiLight);

    // Warm raking twilight key spotlight (Upper-Right-Back) — explicit decay = 0
    this.keySpot = new THREE.SpotLight(
      0xffd29d,
      8.2,
      55,
      Math.PI / 4.2,
      0.58,
      0
    );
    this.keySpot.decay = 0;
    this.keySpot.position.set(13, 15.5, 9.5);
    this.keySpot.target.position.set(-1.5, 0.2, 0);
    this.keySpot.castShadow = true;
    this.keySpot.shadow.mapSize.set(2048, 2048);
    this.keySpot.shadow.camera.near = 6;
    this.keySpot.shadow.camera.far = 36;
    this.keySpot.shadow.bias = -0.00018;
    this.keySpot.shadow.normalBias = 0.018;
    this.keySpot.shadow.radius = 2;
    this.scene.add(this.keySpot);
    this.scene.add(this.keySpot.target);

    // Crisp studio directional key (dormant in Act 1, blends in for Acts 2 & 3)
    this.studioKeyDir = new THREE.DirectionalLight(0xffebd2, 0);
    this.studioKeyDir.position.set(14, 18, 12);
    this.scene.add(this.studioKeyDir);

    // Cool steel-blue twilight rim light (Low-Left)
    this.rimLight = new THREE.DirectionalLight(0x6b9bd2, 3.1);
    this.rimLight.position.set(-15, 4.5, -10);
    this.scene.add(this.rimLight);

    // Warm architectural interior gallery core light — explicit decay = 0
    this.coreLight = new THREE.PointLight(0xffb36b, 4.6, 16, 0);
    this.coreLight.decay = 0;
    this.coreLight.position.set(0.5, 0.95, 0.1);
    this.scene.add(this.coreLight);

    // Dormant GH2 emerald bounce (wakes mid-unfold in Act 1) — explicit decay = 0
    this.emeraldBounce = new THREE.PointLight(0x10b981, 0.0, 22, 0);
    this.emeraldBounce.decay = 0;
    this.emeraldBounce.position.set(0, -1.2, 4.5);
    this.scene.add(this.emeraldBounce);

    // 4. Wet-Basalt Reflecting Plinth & 3 Concentric Champagne Rings
    this.plinthGroup = new THREE.Group();
    const basaltGeo = this.trackGeo(new THREE.PlaneGeometry(90, 90));
    const basaltMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x08090c,
        roughness: 0.14,
        metalness: 0.65,
      })
    );
    const basaltPlane = new THREE.Mesh(basaltGeo, basaltMat);
    basaltPlane.rotation.x = -Math.PI / 2;
    basaltPlane.position.y = -2.35;
    basaltPlane.receiveShadow = true;
    this.plinthGroup.add(basaltPlane);

    const plinthGrid = new THREE.GridHelper(54, 44, 0x1d2129, 0x11141a);
    plinthGrid.position.y = -2.34;
    const gridMat = plinthGrid.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.42;
    this.trackGeo(plinthGrid.geometry);
    this.trackMat(gridMat);
    this.plinthGroup.add(plinthGrid);

    [5.5, 9.5, 14.0].forEach((r, idx) => {
      const ringGeo = this.trackGeo(new THREE.RingGeometry(r - 0.02, r, 72));
      const ringMat = this.trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xd6c7b2,
          transparent: true,
          opacity: 0.06 - idx * 0.015,
          side: THREE.DoubleSide,
        })
      );
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(0, -2.33, 0);
      this.plinthGroup.add(ring);
      this.plinthRings.push(ring);
    });
    this.scene.add(this.plinthGroup);

    // 5. Shared Materials for the 52-Rib Pool
    this.pavilionGroup = new THREE.Group();
    this.scene.add(this.pavilionGroup);

    this.matEdgeChamp = this.trackMat(
      new THREE.LineBasicMaterial({
        color: 0xe6d3b8,
        transparent: true,
        opacity: 0.24,
      })
    );
    this.matEdgeFault = this.trackMat(
      new THREE.LineBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.96,
      })
    );
    this.matEdgeEmerald = this.trackMat(
      new THREE.LineBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.96,
      })
    );
    this.glassMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0b1519,
        roughness: 0.12,
        metalness: 0.22,
        transparent: true,
        opacity: 0.44,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.coreGlowMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffb86c,
        transparent: true,
        opacity: 0.68,
      })
    );
    this.emeraldThreadMat = this.trackMat(
      new THREE.LineBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.0,
      })
    );
    this.datumNodeMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.0,
      })
    );

    const topBotGeo = this.trackGeo(
      new THREE.BoxGeometry(DEPTH, THICK, W_FRAME)
    );
    const sideGeo = this.trackGeo(
      new THREE.BoxGeometry(DEPTH, H_FRAME, THICK)
    );
    const topBotEdgeGeo = this.trackGeo(new THREE.EdgesGeometry(topBotGeo));
    const sideEdgeGeo = this.trackGeo(new THREE.EdgesGeometry(sideGeo));
    const glassFinGeo = this.trackGeo(
      new THREE.BoxGeometry(0.03, H_FRAME - 0.36, W_FRAME - 0.36)
    );
    const coreStripGeo = this.trackGeo(new THREE.BoxGeometry(0.28, 0.08, 0.42));
    const datumNodeGeo = this.trackGeo(new THREE.BoxGeometry(0.11, 0.11, 0.11));

    // Pre-allocate 52 Honed Dark-Travertine Ribs + 51 Glass Fins
    for (let i = 0; i < MAX_RIBS; i++) {
      const grp = new THREE.Group();
      const mat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x3a3d42,
          roughness: 0.68,
          metalness: 0.09,
          transparent: true,
          opacity: 1,
        })
      );
      const edges: THREE.LineSegments[] = [];

      const members: Array<{
        geo: THREE.BufferGeometry;
        edge: THREE.BufferGeometry;
        pos: [number, number, number];
      }> = [
        { geo: topBotGeo, edge: topBotEdgeGeo, pos: [0, H_FRAME / 2, 0] },
        { geo: topBotGeo, edge: topBotEdgeGeo, pos: [0, -H_FRAME / 2, 0] },
        { geo: sideGeo, edge: sideEdgeGeo, pos: [0, 0, W_FRAME / 2] },
        { geo: sideGeo, edge: sideEdgeGeo, pos: [0, 0, -W_FRAME / 2] },
      ];

      members.forEach((m, mi) => {
        const mesh = new THREE.Mesh(m.geo, mat);
        mesh.position.set(m.pos[0], m.pos[1], m.pos[2]);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData = { ribIdx: i };
        const lineSeg = new THREE.LineSegments(m.edge, this.matEdgeChamp);
        mesh.add(lineSeg);
        grp.add(mesh);
        edges.push(lineSeg);
        if (mi === 0 || mi === 2) {
          this.raycastMeshes.push(mesh);
        }
      });

      this.pavilionGroup.add(grp);

      const u36 = Math.min(1, i / (ACT1_RIB_COUNT - 1));
      const centerDist = Math.abs(u36 - 0.5) * 2;
      const inAct1 = i < ACT1_RIB_COUNT;

      let coreStrip: THREE.Mesh | null = null;
      let datumNode: THREE.Mesh | null = null;

      if (inAct1) {
        coreStrip = new THREE.Mesh(coreStripGeo, this.coreGlowMat);
        this.pavilionGroup.add(coreStrip);

        if (i % 3 === 0) {
          datumNode = new THREE.Mesh(datumNodeGeo, this.datumNodeMat);
          this.pavilionGroup.add(datumNode);
        }
      }

      const initTwistRad = (this.studioTwistAngle * Math.PI) / 180;
      const smoothStudio = u36 * u36 * (3 - 2 * u36);
      const initialStudioRot = lerp(
        -initTwistRad * 0.5,
        initTwistRad * 0.5,
        smoothStudio
      );

      this.ribs.push({
        index: i,
        group: grp,
        mat,
        edges,
        sScale: new Spring(inAct1 ? 1 : 0, 175, 19),
        sLift: new Spring(0, 145, 17),
        sZ: new Spring(0, 130, 17),
        sTwist: new Spring(initialStudioRot, 130, 18),
        sTilt: new Spring(0, 210, 14),
        sOpacity: new Spring(inAct1 ? 1 : 0, 150, 20),
        sR: new Spring(this.colTrav.r, 110, 18),
        sG: new Spring(this.colTrav.g, 110, 18),
        sB: new Spring(this.colTrav.b, 110, 18),
        meta: {
          site: `{0;0}[${i}]`,
          zone: u36 < 0.28 ? "WEST" : u36 > 0.72 ? "EAST" : "BRIDGE",
          material:
            i % 3 === 0 ? "TIMBER" : i % 3 === 1 ? "STONE" : "GLASS",
          torsionDeg: Math.round(Math.abs((initialStudioRot * 180) / Math.PI)),
        },
        u36,
        centerDist,
        baseX: -BASE_SPAN / 2 + u36 * BASE_SPAN,
        baseY: 0.35 + Math.sin(u36 * Math.PI) * 1.25,
        baseRotX: u36 * u36 * (3 - 2 * u36) * MAX_TWIST_RAD,
        explodeZ: ((i % 3) - 1) * 1.3 + (centerDist - 0.5) * 0.95,
        explodeY: (i % 2 === 0 ? 0.45 : -0.35) + centerDist * 0.35,
        hingeY: (u36 - 0.5) * 0.42,
        coreStrip,
        datumNode,
      });

      if (i < MAX_RIBS - 1) {
        const fin = new THREE.Mesh(glassFinGeo, this.glassMat);
        this.pavilionGroup.add(fin);
        this.glassFins.push(fin);
      }
    }

    // 6. Four Continuous Longitudinal Structural Chords
    this.chordOffsets = [
      new THREE.Vector3(0, H_FRAME / 2, W_FRAME / 2),
      new THREE.Vector3(0, H_FRAME / 2, -W_FRAME / 2),
      new THREE.Vector3(0, -H_FRAME / 2, W_FRAME / 2),
      new THREE.Vector3(0, -H_FRAME / 2, -W_FRAME / 2),
    ];
    this.chordLines = this.chordOffsets.map(() => {
      const geo = this.trackGeo(new THREE.BufferGeometry());
      geo.setAttribute(
        "position",
        new THREE.BufferAttribute(new Float32Array(MAX_RIBS * 3), 3)
      );
      const mat = this.trackMat(
        new THREE.LineBasicMaterial({
          color: 0xd6c7b2,
          transparent: true,
          opacity: 0.3,
        })
      );
      const line = new THREE.Line(geo, mat);
      this.pavilionGroup.add(line);
      return line;
    });

    // Parametric Emerald Centroid Spline (Act 1 unfold p: 0.22 -> 0.78)
    const threadGeo = this.trackGeo(new THREE.BufferGeometry());
    threadGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(ACT1_RIB_COUNT * 3), 3)
    );
    this.emeraldThread = new THREE.Line(threadGeo, this.emeraldThreadMat);
    this.pavilionGroup.add(this.emeraldThread);

    // 7. Three Volumetric Light Shafts (God Rays)
    this.beamTexture = this.createBeamTexture();
    const beamConfigs = [
      {
        pos: [4.2, 5.2, 1.4] as const,
        rotZ: 0.56,
        rotY: -0.22,
        w: 6.2,
        h: 20,
        baseOp: 0.44,
        phase: 0.0,
      },
      {
        pos: [1.1, 5.8, -1.6] as const,
        rotZ: 0.54,
        rotY: -0.18,
        w: 5.0,
        h: 21,
        baseOp: 0.34,
        phase: 2.1,
      },
      {
        pos: [7.2, 4.6, -0.4] as const,
        rotZ: 0.58,
        rotY: -0.26,
        w: 4.4,
        h: 18,
        baseOp: 0.3,
        phase: 4.2,
      },
    ];
    this.lightShafts = beamConfigs.map((cfg) => {
      const geo = this.trackGeo(new THREE.PlaneGeometry(cfg.w, cfg.h));
      const mat = this.trackMat(
        new THREE.MeshBasicMaterial({
          map: this.beamTexture,
          transparent: true,
          opacity: cfg.baseOp,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      mesh.rotation.set(0, cfg.rotY, cfg.rotZ);
      this.scene.add(mesh);
      return { mesh, mat, baseOp: cfg.baseOp, phase: cfg.phase };
    });

    // 8. 140 Dual-Tinted Atmospheric Dust Motes (#FFD29D near beam, #6B8BAE outside)
    this.dustGeo = this.trackGeo(new THREE.BufferGeometry());
    const dustPositions = new Float32Array(DUST_COUNT * 3);
    const dustColors = new Float32Array(DUST_COUNT * 3);
    const warmDust = new THREE.Color("#FFD29D");
    const coolDust = new THREE.Color("#6B8BAE");

    for (let i = 0; i < DUST_COUNT; i++) {
      const x = (Math.random() - 0.42) * 20;
      const y = (Math.random() - 0.15) * 9.5;
      const z = (Math.random() - 0.5) * 14;
      dustPositions[i * 3] = x;
      dustPositions[i * 3 + 1] = y;
      dustPositions[i * 3 + 2] = z;

      const nearBeam = clamp(
        1 - Math.abs((x - 3.5) * 0.5 - (y - 3.5) * 0.4) / 4.2,
        0,
        1
      );
      const col = coolDust.clone().lerp(warmDust, nearBeam);
      dustColors[i * 3] = col.r;
      dustColors[i * 3 + 1] = col.g;
      dustColors[i * 3 + 2] = col.b;

      this.dustSeeds.push({
        baseX: x,
        baseY: y,
        baseZ: z,
        speed: 0.15 + Math.random() * 0.35,
        amp: 0.18 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
      });
    }
    this.dustGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(dustPositions, 3)
    );
    this.dustGeo.setAttribute(
      "color",
      new THREE.BufferAttribute(dustColors, 3)
    );
    this.dustMat = this.trackMat(
      new THREE.PointsMaterial({
        size: 0.055,
        vertexColors: true,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.dustPoints = new THREE.Points(this.dustGeo, this.dustMat);
    this.scene.add(this.dustPoints);

    // 9. 18-Strip Custom Render Swapper Group (Act 1)
    this.customGroup = new THREE.Group();
    this.customGroup.visible = false;
    this.scene.add(this.customGroup);

    this.resize();
    this.stepFrame(0);
    this.startLoop();
  }

  private trackGeo<T extends THREE.BufferGeometry>(geo: T): T {
    this.sharedGeos.push(geo);
    return geo;
  }

  private trackMat<T extends THREE.Material>(mat: T): T {
    this.sharedMats.push(mat);
    return mat;
  }

  private createBeamTexture(): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext("2d");
    if (ctx) {
      const gradY = ctx.createLinearGradient(0, 0, 0, 512);
      gradY.addColorStop(0.0, "rgba(255, 214, 160, 0.0)");
      gradY.addColorStop(0.18, "rgba(255, 214, 160, 0.24)");
      gradY.addColorStop(0.65, "rgba(245, 166, 91, 0.09)");
      gradY.addColorStop(1.0, "rgba(245, 166, 91, 0.0)");
      ctx.fillStyle = gradY;
      ctx.fillRect(0, 0, 256, 512);

      ctx.globalCompositeOperation = "destination-in";
      const gradX = ctx.createLinearGradient(0, 0, 256, 0);
      gradX.addColorStop(0.0, "rgba(255,255,255,0)");
      gradX.addColorStop(0.35, "rgba(255,255,255,0.85)");
      gradX.addColorStop(0.5, "rgba(255,255,255,1)");
      gradX.addColorStop(0.65, "rgba(255,255,255,0.85)");
      gradX.addColorStop(1.0, "rgba(255,255,255,0)");
      ctx.fillStyle = gradX;
      ctx.fillRect(0, 0, 256, 512);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private scheduleTimer(
    fn: () => void,
    delayMs: number,
    expectedGen = this.waveGeneration,
    bucket: Set<number> = this.timers
  ): void {
    if (this.disposed || expectedGen !== this.waveGeneration) return;
    const effectiveDelay = isReducedMotion() ? 0 : delayMs;
    if (effectiveDelay <= 0) {
      fn();
      return;
    }
    const id = window.setTimeout(() => {
      bucket.delete(id);
      if (!this.disposed && expectedGen === this.waveGeneration) {
        fn();
      }
    }, effectiveDelay);
    bucket.add(id);
  }

  private clearPendingTimers(): void {
    this.timers.forEach((id) => clearTimeout(id));
    this.timers.clear();
  }

  private clearSyncWaveTimers(): void {
    this.syncWaveTimers.forEach((id) => clearTimeout(id));
    this.syncWaveTimers.clear();
  }

  private bumpWaveGeneration(): void {
    this.waveGeneration++;
    this.clearPendingTimers();
    this.clearSyncWaveTimers();
  }

  private clearCustomStrips(): void {
    while (this.customGroup.children.length > 0) {
      const child = this.customGroup.children[0] as THREE.Mesh;
      this.customGroup.remove(child);
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
    }
    this.customStrips = [];
    if (this.customTexture) {
      this.customTexture.dispose();
      this.customTexture = null;
    }
  }

  private buildCustomRenderStrips(texture: THREE.Texture): void {
    this.clearCustomStrips();
    this.customTexture = texture;

    const img = texture.image as { width?: number; height?: number } | undefined;
    const aspect =
      img && img.width && img.height ? img.width / img.height : 1.6;
    const totalH = 6.2;
    const totalW = Math.min(13.8, totalH * aspect);
    const stripW = totalW / CUSTOM_STRIP_COUNT;

    for (let i = 0; i < CUSTOM_STRIP_COUNT; i++) {
      const u0 = i / CUSTOM_STRIP_COUNT;
      const u1 = (i + 1) / CUSTOM_STRIP_COUNT;
      const uMid = (u0 + u1) * 0.5;
      const centerDist = Math.abs(uMid - 0.5) * 2;

      const geo = new THREE.PlaneGeometry(stripW * 0.992, totalH);
      const uv = geo.attributes.uv;
      for (let k = 0; k < uv.count; k++) {
        uv.setX(k, lerp(u0, u1, uv.getX(k)));
      }
      uv.needsUpdate = true;

      const mat = new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.55,
        metalness: 0.08,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 1.0,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const baseX = -totalW / 2 + uMid * totalW;
      mesh.position.set(baseX, 0.7, 0);

      const edge = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({
          color: 0xe6d3b8,
          transparent: true,
          opacity: 0.12,
        })
      );
      mesh.add(edge);
      this.customGroup.add(mesh);

      this.customStrips.push({
        mesh,
        mat,
        baseX,
        uMid,
        centerDist,
        explodeZ: ((i % 3) - 1) * 1.15 + centerDist * 0.85,
      });
    }
  }

  /* =========================================================================
     PUBLIC CONTROLLER API (ACT 1, ACT 2 & ACT 3)
     ========================================================================= */

  public loadCustomRender(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const allowedTypes = ["image/png", "image/jpeg", "image/webp"];
      if (!file || !allowedTypes.includes(file.type)) {
        reject(
          new Error(
            "Unsupported file format. Select a PNG, JPG, or WebP image."
          )
        );
        return;
      }
      if (file.size > 20 * 1024 * 1024) {
        reject(
          new Error(
            "Image exceeds 20 MB limit. Select a smaller PNG, JPG, or WebP render."
          )
        );
        return;
      }
      const gen = ++this.customRenderGen;
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (this.disposed || gen !== this.customRenderGen) return;
        const dataUrl = ev.target?.result;
        if (typeof dataUrl !== "string") {
          reject(new Error("Unable to read image file."));
          return;
        }
        const loader = new THREE.TextureLoader();
        loader.load(
          dataUrl,
          (tex) => {
            if (this.disposed || gen !== this.customRenderGen) {
              tex.dispose();
              return;
            }
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.minFilter = THREE.LinearFilter;
            tex.magFilter = THREE.LinearFilter;
            this.buildCustomRenderStrips(tex);
            this.customRenderMode = true;
            if (this.activeAct === 1) {
              this.pavilionGroup.visible = false;
              this.customGroup.visible = true;
            }
            resolve(file.name);
          },
          undefined,
          () => reject(new Error("Failed to load image texture."))
        );
      };
      reader.onerror = () => reject(new Error("Failed to read file."));
      reader.readAsDataURL(file);
    });
  }

  public resetTo3DPavilion(): void {
    this.bumpWaveGeneration();
    this.customRenderGen++;
    this.customRenderMode = false;
    this.customGroup.visible = false;
    this.pavilionGroup.visible = true;
    this.clearCustomStrips();
  }

  public setAct(
    act: V2Act,
    options?: { act3SubMode?: Act3SubMode; act2Camera?: CameraPreset }
  ): void {
    this.bumpWaveGeneration();
    this.activeAct = act;
    if (options?.act3SubMode) {
      this.act3SubMode = options.act3SubMode;
    }

    if (act === 1) {
      this.unfoldP = 0;
      this.studioBlendSpring.target = 0;
      this.fogDensitySpring.target = 0.038;
      this.fovSpring.target = 34;
      this.bgRSpring.target = this.bgVoid.r;
      this.bgGSpring.target = this.bgVoid.g;
      this.bgBSpring.target = this.bgVoid.b;
      this.orbitEnabled = false;
      this.orbitThetaSpring.target = 0;
      this.orbitPhiSpring.target = 0;
      this.pavilionGroup.visible = !this.customRenderMode;
      this.customGroup.visible = this.customRenderMode;
      // Restore clean travertine ribs when returning to Act 1
      this.resetStudioRibsToDefault();
    } else if (act === 2) {
      this.studioBlendSpring.target = 1;
      this.fogDensitySpring.target = 0.011;
      this.bgRSpring.target = this.bgAct2.r;
      this.bgGSpring.target = this.bgAct2.g;
      this.bgBSpring.target = this.bgAct2.b;
      this.pavilionGroup.visible = true;
      this.customGroup.visible = false;
      if (options?.act2Camera) {
        this.setCameraTarget(options.act2Camera);
      }
    } else {
      this.studioBlendSpring.target = 1;
      const isTranslator = this.act3SubMode === "translator";
      this.fogDensitySpring.target = isTranslator ? 0.028 : 0.011;
      this.bgRSpring.target = this.bgAct3.r;
      this.bgGSpring.target = this.bgAct3.g;
      this.bgBSpring.target = this.bgAct3.b;
      this.pavilionGroup.visible = true;
      this.customGroup.visible = false;
      if (options?.act3SubMode) {
        this.setCameraTarget(
          isTranslator ? ACT3_TRANSLATOR_CAM : ACT3_REFACTOR_CAM
        );
      }
    }
  }

  public setAct3SubMode(subMode: Act3SubMode): void {
    this.act3SubMode = subMode;
    if (this.activeAct === 3) {
      const isTranslator = subMode === "translator";
      this.fogDensitySpring.target = isTranslator ? 0.028 : 0.011;
      this.setCameraTarget(
        isTranslator ? ACT3_TRANSLATOR_CAM : ACT3_REFACTOR_CAM
      );
    }
  }

  public setAct3Mode(mode: 0 | 1, allCleaned: boolean): void {
    this.act3SubMode = mode === 1 ? "translator" : "refactor";
    if (mode === 1) {
      this.fogDensitySpring.target = 0.028;
      this.setCameraTarget(ACT3_TRANSLATOR_CAM);
    } else {
      this.fogDensitySpring.target = 0.011;
      this.setCameraTarget({
        theta: allCleaned ? 0.62 : 0.48,
        phi: 1.24,
        radius: allCleaned ? 17.2 : 18.6,
        lookX: 0.0,
        lookY: 0.55,
        fov: 35,
      });
    }
  }

  public applyAct3RefactorState(config: Act3RefactorConfig): void {
    this.bumpWaveGeneration();
    const gen = this.waveGeneration;
    this.ribCount = ACT1_RIB_COUNT;
    this.hideGlassFins = false;
    this.fieldWaveSpring.target = 0;

    const twistRad = (config.twistAngle * Math.PI) / 180;
    const rev = config.cleaned.reverse;
    const waveDelayMs = config.waveDelayMs ?? 14;

    for (let i = 0; i < MAX_RIBS; i++) {
      const r = this.ribs[i];
      if (i >= ACT1_RIB_COUNT) {
        r.sScale.target = 0.01;
        r.sOpacity.target = 0;
        r.sLift.target = -1.4;
        continue;
      }

      const u = i / (ACT1_RIB_COUNT - 1);
      const effU = rev ? 1 - u : u;
      const smooth = effU * effU * (3 - 2 * effU);
      const rot = lerp(-twistRad * 0.5, twistRad * 0.5, smooth);
      const isNullFault = ACT3_NULL_RIBS.has(i) && !config.cleaned.clean;
      const isMatDrift = i % 3 === 2 && !config.cleaned.material;

      let targetCol = this.colTrav;
      let edgeMat = this.matEdgeChamp;

      if (isNullFault) {
        targetCol = this.colAct3Fault;
        edgeMat = this.matEdgeFault;
      } else if (isMatDrift) {
        targetCol = this.colAct3Amber;
      } else if (config.shaderMode === "torsion") {
        const twistDeg = Math.abs((rot * 180) / Math.PI);
        targetCol = this.tmpColor
          .copy(this.colAct3Cool)
          .lerp(this.colAct3Em, clamp(twistDeg / 60, 0, 1));
      } else if (config.shaderMode === "daylight") {
        const dl = Math.sin(u * Math.PI);
        targetCol = this.tmpColor
          .copy(this.colTrav)
          .lerp(this.colAct3Gold, dl * 0.85);
      }

      const colR = targetCol.r;
      const colG = targetCol.g;
      const colB = targetCol.b;

      this.scheduleTimer(
        () => {
          r.sScale.target = 1;
          r.sOpacity.target = 1;
          r.sTwist.target = rot;
          r.sLift.target = isNullFault ? -0.45 : 0.0;
          r.sTilt.target = 0;
          r.sZ.target = 0;
          r.sR.target = colR;
          r.sG.target = colG;
          r.sB.target = colB;
          r.meta.torsionDeg = Math.round(Math.abs((rot * 180) / Math.PI));
          r.edges.forEach((e) => {
            e.material = edgeMat;
          });
        },
        i * waveDelayMs,
        gen
      );
    }
  }

  public triggerAct3PulseWave(fromCenter = false): void {
    const gen = this.waveGeneration;
    const center = (ACT1_RIB_COUNT - 1) * 0.5;
    for (let i = 0; i < ACT1_RIB_COUNT; i++) {
      const delay = fromCenter
        ? Math.round(Math.abs(i - center) * 18)
        : i * 16;
      this.scheduleTimer(
        () => {
          this.ribs[i].sScale.vel += 3.2;
          this.ribs[i].sLift.vel += 2.2;
        },
        delay,
        gen
      );
    }
  }

  public setUnfoldProgress(p: number): void {
    this.unfoldP = clamp(p, 0, 1);
  }

  public setPointerNDC(nx: number, ny: number): void {
    this.mouseXSpring.target = clamp(nx, -1, 1);
    this.mouseYSpring.target = clamp(ny, -1, 1);
  }

  public setCameraTarget(preset: CameraPreset): void {
    this.camThetaSpring.target = preset.theta;
    this.camPhiSpring.target = preset.phi;
    this.camRadSpring.target = preset.radius;
    this.camLookXSpring.target = preset.lookX;
    this.camLookYSpring.target = preset.lookY;
    if (preset.fov !== undefined) {
      this.fovSpring.target = preset.fov;
    }
  }

  public setDynamicFovTarget(fov: number): void {
    this.fovSpring.target = clamp(fov, 26, 52);
  }

  public setAct2Camera(preset: CameraPreset, panVel = 0): void {
    this.camThetaSpring.target = preset.theta;
    this.camPhiSpring.target = preset.phi;
    this.camRadSpring.target = preset.radius;
    this.camLookXSpring.target = preset.lookX;
    this.camLookYSpring.target = preset.lookY;
    const baseFov = preset.fov ?? 38;
    this.fovSpring.target = baseFov + Math.min(3.5, Math.abs(panVel) * 1.4);
  }

  private computeAct2RibVisual(
    i: number,
    cfg: Act2PavilionConfig,
    targetRot: number
  ): { col: THREE.Color; edge: THREE.LineBasicMaterial } {
    const isHover =
      cfg.hoveredRibIdx === i &&
      (cfg.shiftIndex === 0 || cfg.shiftIndex === 4 || cfg.shiftIndex === 5);

    if (isHover) {
      return { col: this.colEm, edge: this.matEdgeEmerald };
    }

    // Shift 02 (Pins): Null fault on Ribs 10..12 when Remove Nulls is OFF
    if (
      cfg.shiftIndex === 1 &&
      !cfg.s2Mods.removeNulls &&
      ACT2_NULL_RIBS.has(i)
    ) {
      return { col: this.colFault, edge: this.matEdgeFault };
    }

    // Shift 01 (Pears): Per-rib material colors + GH1 desync fault + Bake layers
    if (cfg.shiftIndex === 0) {
      const matType = i % 3 === 0 ? "TIMBER" : i % 3 === 1 ? "STONE" : "GLASS";
      if (cfg.stepIndex === 0 && cfg.s1Culled) {
        return {
          col: i % 2 === 0 ? this.colFault : this.colTimber,
          edge: i === 9 ? this.matEdgeFault : this.matEdgeChamp,
        };
      }
      if (cfg.stepIndex === 2 && cfg.s1BakeOn) {
        return {
          col:
            matType === "TIMBER"
              ? this.colTimber
              : matType === "STONE"
                ? this.colEm
                : this.colGlass,
          edge: matType === "STONE" ? this.matEdgeEmerald : this.matEdgeChamp,
        };
      }
      return {
        col:
          matType === "TIMBER"
            ? this.colTimber
            : matType === "STONE"
              ? this.colStone
              : this.colGlass,
        edge: this.matEdgeChamp,
      };
    }

    // Shift 03 (Types & Math): subtle emerald accent when Field Wave is active
    if (cfg.shiftIndex === 2 && cfg.fieldWave) {
      const u = i / Math.max(1, cfg.ribCount - 1);
      const waveGlow = 0.5 + 0.5 * Math.sin(u * Math.PI * 3);
      return {
        col: this.tmpColor
          .copy(this.colTrav)
          .lerp(this.colEmDeep, waveGlow * 0.85),
        edge: waveGlow > 0.68 ? this.matEdgeEmerald : this.matEdgeChamp,
      };
    }

    // Shift 05 (Display Rules): Travertine | Torsion | Daylight
    if (cfg.shiftIndex === 4) {
      const twistDeg = Math.abs((targetRot * 180) / Math.PI);
      const daylight = Math.round(42 + Math.abs(Math.cos(targetRot)) * 52);
      if (cfg.displayRule === "torsion") {
        return {
          col: this.tmpColor
            .copy(this.colEm)
            .lerp(this.colChamp, Math.min(1, twistDeg / 65)),
          edge: this.matEdgeChamp,
        };
      }
      if (cfg.displayRule === "daylight") {
        return {
          col: this.tmpColor
            .copy(this.colCool)
            .lerp(this.colWarm, clamp((daylight - 42) / 52, 0, 1)),
          edge: this.matEdgeChamp,
        };
      }
      return { col: this.colTrav, edge: this.matEdgeChamp };
    }

    // Shift 07 (Constraints): Over-twisted fault vs DOF=0 emerald equilibrium
    if (cfg.shiftIndex === 6) {
      const N = cfg.ribCount;
      const isBasePortal = i <= 2 || i >= N - 3;
      const isCenterStress = i >= Math.floor(N * 0.34) && i <= Math.floor(N * 0.66);
      const isUnconstrained = cfg.stepIndex === 0 || (!cfg.lockBasePortals && !cfg.clampTorsion);

      if (isUnconstrained) {
        if (isCenterStress || isBasePortal) {
          return {
            col: isCenterStress ? this.colFault : this.colWarm,
            edge: isCenterStress ? this.matEdgeFault : this.matEdgeChamp,
          };
        }
        return { col: this.colTrav, edge: this.matEdgeChamp };
      }

      if (cfg.lockBasePortals && isBasePortal) {
        return { col: this.colEmDeep, edge: this.matEdgeEmerald };
      }
      if (cfg.clampTorsion && isCenterStress) {
        return {
          col: this.tmpColor.copy(this.colTrav).lerp(this.colEmDeep, 0.55),
          edge: this.matEdgeEmerald,
        };
      }
      return { col: this.colTrav, edge: this.matEdgeChamp };
    }

    return { col: this.colTrav, edge: this.matEdgeChamp };
  }

  public applyAct2PavilionState(cfg: Act2PavilionConfig): void {
    this.lastAct2Config = cfg;
    const N = clamp(Math.round(cfg.ribCount), 12, MAX_RIBS);
    this.ribCount = N;
    this.hideGlassFins = cfg.shiftIndex === 1 && cfg.s2Mods.cullOdd;

    // Field Wave spring active on Shift 03
    this.fieldWaveSpring.target = cfg.shiftIndex === 2 && cfg.fieldWave ? 1 : 0;

    // Instant hover update only refreshes colors without clearing active waves
    if (cfg.waveMode === "instantHover") {
      for (let i = 0; i < N; i++) {
        const r = this.ribs[i];
        const { col, edge } = this.computeAct2RibVisual(i, cfg, r.sTwist.target);
        r.sR.target = col.r;
        r.sG.target = col.g;
        r.sB.target = col.b;
        r.edges.forEach((e) => {
          e.material = edge;
        });
      }
      return;
    }

    this.bumpWaveGeneration();
    const gen = this.waveGeneration;

    // Compute effective twist angle per shift
    const isShift7 = cfg.shiftIndex === 6;
    const isShift7Unconstrained =
      isShift7 &&
      (cfg.stepIndex === 0 || (!cfg.lockBasePortals && !cfg.clampTorsion));
    const effectiveTwistDeg = isShift7
      ? isShift7Unconstrained
        ? 135
        : cfg.clampTorsion
          ? Math.min(cfg.twistAngle, 72)
          : 118
      : cfg.twistAngle;

    const twistRad = (effectiveTwistDeg * Math.PI) / 180;
    const rev = cfg.shiftIndex === 1 && cfg.s2Mods.reverse;
    const cullOdd = cfg.shiftIndex === 1 && cfg.s2Mods.cullOdd;
    const rmNulls = !(cfg.shiftIndex === 1 && !cfg.s2Mods.removeNulls);
    const center = (N - 1) * 0.5;

    for (let i = 0; i < MAX_RIBS; i++) {
      const r = this.ribs[i];
      const inRange = i < N;
      const culledS1 = cfg.shiftIndex === 0 && cfg.s1Culled && i % 3 === 2;
      const culledOdd = cullOdd && i % 2 === 1;
      const isFault = cfg.shiftIndex === 1 && ACT2_NULL_RIBS.has(i) && !rmNulls;
      const show = inRange && !culledS1 && !culledOdd;

      const u = i / Math.max(1, N - 1);
      const effU = rev ? 1 - u : u;
      const smooth = effU * effU * (3 - 2 * effU);
      let targetRot = lerp(-twistRad * 0.5, twistRad * 0.5, smooth);
      let targetLift = !show ? -1.4 : isFault ? -0.46 : 0.0;
      let targetTilt = isFault ? (i === 11 ? 0.16 : -0.11) : 0.0;

      // Shift 07 Constraints: base portals flat to plinth vs over-stressed lift
      if (isShift7 && inRange) {
        const isBasePortal = i <= 2 || i >= N - 3;
        if (isShift7Unconstrained && isBasePortal) {
          targetLift = 0.58;
          targetTilt = i <= 2 ? -0.14 : 0.14;
        } else if (cfg.lockBasePortals && isBasePortal) {
          // Flat onto wet-basalt plinth datum
          targetRot = 0;
          targetLift = -0.32;
          targetTilt = 0;
        }
      }

      const dist = Math.abs(i - center);
      const waveDelay =
        cfg.waveMode === "displaySweep"
          ? i * 16
          : show
            ? Math.round(dist * 12)
            : (i % 10) * 20;

      const { col, edge } = this.computeAct2RibVisual(i, cfg, targetRot);
      const colR = col.r;
      const colG = col.g;
      const colB = col.b;

      this.scheduleTimer(
        () => {
          r.sScale.target = show ? 1.0 : 0.01;
          r.sOpacity.target = show ? 1.0 : 0.0;
          r.sLift.target = targetLift;
          r.sTwist.target = targetRot;
          r.sTilt.target = targetTilt;
          r.sZ.target = 0;
          r.sR.target = colR;
          r.sG.target = colG;
          r.sB.target = colB;
          r.meta.torsionDeg = Math.round(
            Math.abs((targetRot * 180) / Math.PI)
          );
          r.edges.forEach((e) => {
            e.material = edge;
          });
        },
        waveDelay,
        gen
      );
    }
  }

  public triggerDatumPulse(): void {
    const gen = this.waveGeneration;
    const N = this.ribCount;
    for (let i = 0; i < N; i += 3) {
      this.scheduleTimer(
        () => {
          const r = this.ribs[i];
          r.sScale.vel += 2.6;
          r.sLift.vel += 1.6;
          r.sR.pos = this.colEm.r;
          r.sG.pos = this.colEm.g;
          r.sB.pos = this.colEm.b;
        },
        i * 12,
        gen
      );
    }
  }

  public triggerGhdataSyncWave(): void {
    this.clearSyncWaveTimers();
    const gen = this.waveGeneration;
    const N = this.ribCount;
    for (let i = 0; i < N; i++) {
      // Phase 1: Amber legacy pulse sweeps left-to-right
      this.scheduleTimer(
        () => {
          const r = this.ribs[i];
          r.sLift.vel += 2.8;
          r.sScale.vel += 2.4;
          r.sR.target = this.colWarm.r;
          r.sG.target = this.colWarm.g;
          r.sB.target = this.colWarm.b;
          r.edges.forEach((e) => {
            e.material = this.matEdgeChamp;
          });
        },
        i * 18,
        gen,
        this.syncWaveTimers
      );

      // Phase 2: Converts cleanly into GH2 Emerald
      this.scheduleTimer(
        () => {
          const r = this.ribs[i];
          r.sR.target = this.colEm.r;
          r.sG.target = this.colEm.g;
          r.sB.target = this.colEm.b;
          r.edges.forEach((e) => {
            e.material = this.matEdgeEmerald;
          });
        },
        i * 18 + 210,
        gen,
        this.syncWaveTimers
      );

      // Phase 3: Settles back into travertine studio equilibrium
      this.scheduleTimer(
        () => {
          const r = this.ribs[i];
          const settled = this.lastAct2Config
            ? this.computeAct2RibVisual(i, this.lastAct2Config, r.sTwist.target)
            : { col: this.colTrav, edge: this.matEdgeChamp };
          r.sR.target = settled.col.r;
          r.sG.target = settled.col.g;
          r.sB.target = settled.col.b;
          r.edges.forEach((e) => {
            e.material = settled.edge;
          });
        },
        i * 18 + 680,
        gen,
        this.syncWaveTimers
      );
    }
  }

  public setOrbitEnabled(enabled: boolean): void {
    this.orbitEnabled = enabled;
    if (!enabled) {
      this.orbitThetaSpring.target = 0;
      this.orbitPhiSpring.target = 0;
    }
  }

  public addOrbitDelta(dTheta: number, dPhi: number): void {
    this.orbitThetaSpring.target += dTheta;
    this.orbitPhiSpring.target = clamp(
      this.orbitPhiSpring.target + dPhi,
      -0.34,
      0.3
    );
  }

  public setHideGlassFins(hidden: boolean): void {
    this.hideGlassFins = hidden;
  }

  public setRibCount(count: number): void {
    this.ribCount = clamp(Math.round(count), 12, MAX_RIBS);
    for (let i = 0; i < MAX_RIBS; i++) {
      const show = i < this.ribCount;
      this.ribs[i].sScale.target = show ? 1 : 0.01;
      this.ribs[i].sOpacity.target = show ? 1 : 0;
      this.ribs[i].sLift.target = show ? 0 : -1.4;
    }
    this.setTwistAngle(this.studioTwistAngle, this.studioReverse, 10);
  }

  public setTwistAngle(
    deg: number,
    reverse = this.studioReverse,
    waveDelayMs = 14
  ): void {
    this.studioTwistAngle = deg;
    this.studioReverse = reverse;
    const gen = this.waveGeneration;
    const N = this.ribCount;
    const twistRad = (deg * Math.PI) / 180;
    const center = (N - 1) * 0.5;

    for (let i = 0; i < MAX_RIBS; i++) {
      const u = i / Math.max(1, N - 1);
      const effU = reverse ? 1 - u : u;
      const smooth = effU * effU * (3 - 2 * effU);
      const targetRot = lerp(-twistRad * 0.5, twistRad * 0.5, smooth);
      const dist = Math.abs(i - center);
      this.scheduleTimer(
        () => {
          this.ribs[i].sTwist.target = targetRot;
          this.ribs[i].meta.torsionDeg = Math.round(
            Math.abs((targetRot * 180) / Math.PI)
          );
        },
        Math.round(dist * waveDelayMs),
        gen
      );
    }
  }

  public setRibTarget(index: number, spec: RibTargetSpec): void {
    const r = this.ribs[index];
    if (!r) return;
    const gen = this.waveGeneration;
    let colR: number | undefined;
    let colG: number | undefined;
    let colB: number | undefined;
    if (spec.color !== undefined) {
      const c =
        spec.color instanceof THREE.Color
          ? spec.color
          : this.tmpColor.set(spec.color);
      colR = c.r;
      colG = c.g;
      colB = c.b;
    }
    const apply = () => {
      if (spec.scale !== undefined) r.sScale.target = spec.scale;
      if (spec.lift !== undefined) r.sLift.target = spec.lift;
      if (spec.twist !== undefined) {
        r.sTwist.target = spec.twist;
        r.meta.torsionDeg = Math.round(Math.abs((spec.twist * 180) / Math.PI));
      }
      if (spec.tilt !== undefined) r.sTilt.target = spec.tilt;
      if (spec.opacity !== undefined) r.sOpacity.target = spec.opacity;
      if (colR !== undefined && colG !== undefined && colB !== undefined) {
        r.sR.target = colR;
        r.sG.target = colG;
        r.sB.target = colB;
      }
      if (spec.edge !== undefined) {
        const edgeMat =
          spec.edge === "fault"
            ? this.matEdgeFault
            : spec.edge === "emerald"
              ? this.matEdgeEmerald
              : this.matEdgeChamp;
        r.edges.forEach((e) => {
          e.material = edgeMat;
        });
      }
    };
    this.scheduleTimer(apply, spec.delayMs ?? 0, gen);
  }

  public applyDisplayRule(mode: DisplayRuleMode, waveDelayMs = 16): void {
    const gen = this.waveGeneration;
    const N = this.ribCount;
    for (let i = 0; i < N; i++) {
      this.scheduleTimer(
        () => {
          const r = this.ribs[i];
          const twistDeg = Math.abs((r.sTwist.target * 180) / Math.PI);
          const daylight = Math.round(
            42 + Math.abs(Math.cos(r.sTwist.target)) * 52
          );
          let targetCol = this.colTrav;
          if (mode === "torsion") {
            targetCol = this.tmpColor
              .copy(this.colEm)
              .lerp(this.colChamp, Math.min(1, twistDeg / 65));
          } else if (mode === "daylight") {
            targetCol = this.tmpColor
              .copy(this.colCool)
              .lerp(this.colWarm, (daylight - 42) / 52);
          }
          r.sR.target = targetCol.r;
          r.sG.target = targetCol.g;
          r.sB.target = targetCol.b;
          r.edges.forEach((e) => {
            e.material = this.matEdgeChamp;
          });
        },
        i * waveDelayMs,
        gen
      );
    }
  }

  public triggerRibPulseWave(fromCenter = false): void {
    const gen = this.waveGeneration;
    const N = this.ribCount;
    const center = (N - 1) * 0.5;
    for (let i = 0; i < N; i++) {
      const delay = fromCenter
        ? Math.round(Math.abs(i - center) * 18)
        : i * 16;
      this.scheduleTimer(
        () => {
          this.ribs[i].sScale.vel += 3.2;
          this.ribs[i].sLift.vel += 2.2;
        },
        delay,
        gen
      );
    }
  }

  public resetStudioRibsToDefault(): void {
    this.bumpWaveGeneration();
    this.ribCount = 36;
    this.hideGlassFins = false;
    this.fieldWaveSpring.target = 0;
    for (let i = 0; i < MAX_RIBS; i++) {
      const show = i < 36;
      const r = this.ribs[i];
      r.sScale.target = show ? 1 : 0.01;
      r.sOpacity.target = show ? 1 : 0;
      r.sLift.target = 0;
      r.sZ.target = 0;
      r.sTilt.target = 0;
      r.sR.target = this.colTrav.r;
      r.sG.target = this.colTrav.g;
      r.sB.target = this.colTrav.b;
      r.edges.forEach((e) => {
        e.material = this.matEdgeChamp;
      });
    }
  }

  /**
   * Raycast ribs using normalized device coordinates (ndcX in [-1, 1], ndcY in [-1, 1]).
   */
  public raycastRib(ndcX: number, ndcY: number): RibRaycastHit | null {
    this.pointerNDC.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.raycastMeshes, false);
    for (const hit of hits) {
      const ribIdx = hit.object.userData?.ribIdx as number | undefined;
      if (ribIdx !== undefined && this.ribs[ribIdx]?.group.visible) {
        const r = this.ribs[ribIdx];
        const torsionDeg = Math.round(
          Math.abs((r.sTwist.target * 180) / Math.PI)
        );
        const meta: RibMeta = { ...r.meta, torsionDeg };
        return {
          ribIdx,
          site: meta.site,
          zone: meta.zone,
          material: meta.material,
          torsionDeg,
          meta,
        };
      }
    }
    return null;
  }

  /**
   * Convenience wrapper converting viewport clientX/clientY to NDC for raycastRib.
   */
  public raycastRibFromClient(
    clientX: number,
    clientY: number
  ): RibRaycastHit | null {
    const rect = this.canvas.getBoundingClientRect();
    if (
      rect.width <= 0 ||
      rect.height <= 0 ||
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    ) {
      return null;
    }
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    return this.raycastRib(ndcX, ndcY);
  }

  public getRibWorldPosition(ribIdx: number): THREE.Vector3 | null {
    const r = this.ribs[ribIdx];
    if (!r || !r.group.visible) return null;
    return r.group.position.clone();
  }

  public projectRibToScreen(
    ribIdx: number,
    yOffset = 1.25
  ): { x: number; y: number; visible: boolean } | null {
    const r = this.ribs[ribIdx];
    if (!r || !r.group.visible) return null;
    this.tmpProj.copy(r.group.position);
    this.tmpProj.y += yOffset;
    return this.projectWorldToScreen(this.tmpProj);
  }

  public projectWorldToScreen(worldPos: THREE.Vector3): {
    x: number;
    y: number;
    visible: boolean;
  } {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    this.tmpProj.copy(worldPos).project(this.camera);
    return {
      x: (this.tmpProj.x * 0.5 + 0.5) * w,
      y: (-this.tmpProj.y * 0.5 + 0.5) * h,
      visible: this.tmpProj.z <= 1,
    };
  }

  public setOnFrame(cb: ((dt: number, elapsed: number) => void) | null): void {
    this.onFrameCallback = cb;
  }

  public resize(): void {
    if (this.disposed) return;
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : this.canvas.clientWidth;
    const h = parent ? parent.clientHeight : this.canvas.clientHeight;
    if (w === 0 || h === 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
  }

  /* =========================================================================
     INTERNAL ANIMATION LOOP (REACT-INDEPENDENT, CLAMPED dt <= 0.033s)
     ========================================================================= */

  private startLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    const tick = (now: number) => {
      if (this.disposed || this.contextLost) return;
      this.rafId = requestAnimationFrame(tick);
      if (!this.lastTime) this.lastTime = now;
      const dt = Math.min(0.033, Math.max(0, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.elapsed += dt;

      this.stepFrame(dt);
      if (this.onFrameCallback) {
        this.onFrameCallback(dt, this.elapsed);
      }
      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stepFrame(dt: number): void {
    const reduced = isReducedMotion();

    // Advance opening camera settle-in (0 -> 1 over ~1.7s, instant under reduced motion)
    if (reduced) {
      this.introProgress = 1;
    } else if (this.introProgress < 1) {
      this.introProgress = Math.min(1, this.introProgress + dt * 0.58);
    }

    const animTime = reduced ? 0 : this.elapsed;

    // Step atmosphere & camera springs
    const studioBlend = clamp(this.studioBlendSpring.step(dt), 0, 1);
    const fieldWaveW = clamp(this.fieldWaveSpring.step(dt), 0, 1);
    const act1Weight = 1 - studioBlend;
    const fogDensity = this.fogDensitySpring.step(dt);
    const bgR = this.bgRSpring.step(dt);
    const bgG = this.bgGSpring.step(dt);
    const bgB = this.bgBSpring.step(dt);

    const p = this.unfoldP;

    // Background & Fog color (in Act 1, also tracks Snapshot 1's p: 0.3 -> 1.0 shift)
    this.bgCurrent.setRGB(bgR, bgG, bgB);
    if (act1Weight > 0.01) {
      const act1Shift = smootherstep(0.3, 1.0, p) * act1Weight;
      this.bgCurrent.lerp(this.bgAct3, act1Shift);
    }
    this.scene.background = this.bgCurrent;
    this.fog.color.copy(this.bgCurrent);
    this.fog.density = Math.max(0.004, fogDensity);

    // Dual-Mode Lighting Rig Interpolation
    this.hemiLight.color
      .copy(this.hemiSkyAct1)
      .lerp(this.hemiSkyStudio, studioBlend);
    this.hemiLight.groundColor
      .copy(this.hemiGndAct1)
      .lerp(this.hemiGndStudio, studioBlend);
    this.hemiLight.intensity = lerp(0.85, 1.25, studioBlend);

    this.keySpot.intensity = lerp(8.2, 2.0, studioBlend);
    this.studioKeyDir.intensity = lerp(0.0, 3.6, studioBlend);

    this.rimLight.color
      .copy(this.rimColAct1)
      .lerp(this.rimColStudio, studioBlend);
    this.rimLight.intensity = lerp(3.1, 3.0, studioBlend);
    this.rimLight.position.set(
      lerp(-15, -16, studioBlend),
      lerp(4.5, 7.0, studioBlend),
      lerp(-10, -12, studioBlend)
    );

    // Core glow + emerald bounce
    const act1CoreInt = lerp(4.6, 0.45, smoothstep(0.1, 0.65, p));
    const studioCoreBase =
      this.activeAct === 3 && this.act3SubMode === "translator" ? 1.55 : 3.4;
    const studioCoreInt =
      studioCoreBase + (reduced ? 0 : Math.sin(animTime * 0.9) * 0.45);
    this.coreLight.color
      .copy(this.coreColAct1)
      .lerp(this.coreColStudio, studioBlend);
    this.coreLight.intensity = lerp(act1CoreInt, studioCoreInt, studioBlend);
    this.coreLight.position.set(
      lerp(0.5, 0.0, studioBlend),
      lerp(0.95, 0.45, studioBlend),
      lerp(0.1, 0.0, studioBlend)
    );

    this.coreGlowMat.opacity =
      lerp(0.68, 0.0, smoothstep(0.08, 0.5, p)) * act1Weight;

    const emWake =
      smoothstep(0.25, 0.55, p) * (1 - smoothstep(0.75, 1.0, p)) * act1Weight;
    this.emeraldBounce.intensity = emWake * 3.8;

    // Champagne hairline edge opacity: subtle 0.24 in Act 1 -> crisp 0.44 in Acts 2-3
    this.matEdgeChamp.opacity = lerp(0.24, 0.44, studioBlend);

    // Concentric plinth rings subtle fade in studio mode
    this.plinthRings.forEach((ring, idx) => {
      const m = ring.material as THREE.MeshBasicMaterial;
      m.opacity = (0.06 - idx * 0.015) * lerp(1.0, 0.45, studioBlend);
    });

    // Volumetric light shafts (Act 1 only, breathe & fade out over p: 0 -> 0.55)
    const shaftFade = (1 - smootherstep(0.0, 0.55, p)) * act1Weight;
    for (let i = 0; i < this.lightShafts.length; i++) {
      const s = this.lightShafts[i];
      const breath = reduced
        ? 1.0
        : 0.88 + Math.sin(animTime * 0.55 + s.phase) * 0.12;
      s.mat.opacity = s.baseOp * breath * shaftFade;
      s.mesh.visible = shaftFade > 0.008;
    }

    // 140 Dual-Tinted Atmospheric Dust Motes
    const act1DustOp = 0.62 * (1 - smootherstep(0.05, 0.65, p));
    const studioDustOp = 0.36;
    const dustOp = lerp(act1DustOp, studioDustOp, studioBlend);
    this.dustMat.opacity = dustOp;
    this.dustPoints.visible = dustOp > 0.01;
    if (this.dustPoints.visible && !reduced) {
      const dPos = this.dustGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < DUST_COUNT; i++) {
        const s = this.dustSeeds[i];
        dPos.setXYZ(
          i,
          s.baseX + Math.sin(animTime * s.speed + s.phase) * s.amp,
          s.baseY +
            Math.cos(animTime * s.speed * 0.8 + s.phase) * s.amp * 0.8,
          s.baseZ +
            Math.sin(animTime * s.speed * 0.6 + s.phase) * s.amp * 0.6
        );
      }
      dPos.needsUpdate = true;
    }

    // Step camera springs
    const camTheta = this.camThetaSpring.step(dt);
    const camPhi = this.camPhiSpring.step(dt);
    const camRad = this.camRadSpring.step(dt);
    const camLookX = this.camLookXSpring.step(dt);
    const camLookY = this.camLookYSpring.step(dt);
    const orbitTheta = this.orbitThetaSpring.step(dt);
    const orbitPhi = this.orbitPhiSpring.step(dt);
    const mx = this.mouseXSpring.step(dt);
    const my = this.mouseYSpring.step(dt);
    const fov = this.fovSpring.step(dt);

    if (Math.abs(this.camera.fov - fov) > 0.02) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }

    // Compute Act 1 Monumental Low-Angle Camera Pose
    const introU = smootherstep(0.0, 1.0, this.introProgress);
    const camU = smootherstep(0.0, 0.88, p);
    const parallaxW = 1 - smoothstep(0.0, 0.5, p);
    const a1BaseRadius = lerp(18.6, 16.8, introU);
    const a1Theta = lerp(0.54, 0.0, camU) + mx * parallaxW * 0.11;
    const a1Phi = lerp(1.44, 1.49, camU) - my * parallaxW * 0.045 * 0.7;
    const a1Radius = lerp(a1BaseRadius, 15.8, camU);
    const a1LookX = lerp(-1.4, 0.0, camU);
    const a1LookY = lerp(0.85, 0.35, camU);
    this.tmpCamPosA.set(
      a1LookX + a1Radius * Math.sin(a1Phi) * Math.sin(a1Theta),
      a1LookY + a1Radius * Math.cos(a1Phi) - lerp(0.95, 0.0, camU),
      a1Radius * Math.sin(a1Phi) * Math.cos(a1Theta)
    );
    this.tmpLookA.set(a1LookX, a1LookY, 0);

    // Compute Acts 2 & 3 Studio Camera Pose (+ Orbit & Subtle Parallax)
    const yawFactor = this.activeAct === 3 ? 0.038 : 0.061;
    const pitchFactor = this.activeAct === 3 ? 0.025 : 0.031;
    const pX = this.orbitEnabled ? 0 : mx * yawFactor;
    const pY = this.orbitEnabled ? 0 : my * pitchFactor;
    const sTh = camTheta + orbitTheta + pX;
    const sPh = camPhi + orbitPhi - pY;
    this.tmpCamPosB.set(
      camLookX + camRad * Math.sin(sPh) * Math.sin(sTh),
      camLookY + camRad * Math.cos(sPh),
      camRad * Math.sin(sPh) * Math.cos(sTh)
    );
    this.tmpLookB.set(camLookX, camLookY, 0);

    // Blend camera smoothly between Act 1 and Acts 2-3 via studioBlendSpring
    this.camera.position.lerpVectors(
      this.tmpCamPosA,
      this.tmpCamPosB,
      studioBlend
    );
    this.tmpVec.lerpVectors(this.tmpLookA, this.tmpLookB, studioBlend);
    this.camera.lookAt(this.tmpVec);

    // Update Custom 18-Strip Render (Act 1 custom mode)
    if (this.customRenderMode && this.activeAct === 1) {
      for (let i = 0; i < this.customStrips.length; i++) {
        const s = this.customStrips[i];
        const start = 0.04 + s.centerDist * 0.14;
        const end = 0.64 + s.centerDist * 0.14;
        const u = smootherstep(start, end, p);
        s.mesh.position.x = s.baseX * lerp(1.0, 1.85, u);
        s.mesh.position.z = lerp(0, s.explodeZ, u);
        s.mesh.rotation.y = lerp(0, (s.uMid - 0.5) * 0.95 + 0.36, u);
        s.mat.opacity = lerp(1.0, 0.52, u);
      }
      return;
    }

    // Update Pre-Allocated 52-Rib Pool
    const activeN =
      studioBlend < 0.05 ? ACT1_RIB_COUNT : Math.min(this.ribCount, MAX_RIBS);
    const tPos = this.emeraldThread.geometry.attributes
      .position as THREE.BufferAttribute;

    for (let i = 0; i < MAX_RIBS; i++) {
      const r = this.ribs[i];
      const sc = r.sScale.step(dt);
      const lift = r.sLift.step(dt);
      const baseZ = r.sZ.step(dt);
      const sRotX = r.sTwist.step(dt);
      const sTilt = r.sTilt.step(dt);
      const sOp = r.sOpacity.step(dt);
      const rr = r.sR.step(dt);
      const gg = r.sG.step(dt);
      const bb = r.sB.step(dt);

      // Studio pose (Acts 2 & 3) + optional Shift 03 sinusoidal vector-field ripple
      const uStudio = i / Math.max(1, Math.min(this.ribCount, MAX_RIBS) - 1);
      const fieldElev =
        fieldWaveW > 0.002
          ? Math.sin(uStudio * Math.PI * 3.0 - animTime * 2.1) *
            0.55 *
            fieldWaveW
          : 0;
      const fieldLat =
        fieldWaveW > 0.002
          ? Math.cos(uStudio * Math.PI * 2.5 - animTime * 1.7) *
            0.68 *
            fieldWaveW
          : 0;
      const studioX = -STUDIO_SPAN / 2 + uStudio * STUDIO_SPAN;
      const studioY = 0.25 + Math.sin(uStudio * Math.PI) * 1.15 + lift + fieldElev;
      const studioZ = baseZ + fieldLat;

      // Update rib zone metadata
      r.meta.zone =
        uStudio < 0.28 ? "WEST" : uStudio > 0.72 ? "EAST" : "BRIDGE";

      if (i < ACT1_RIB_COUNT) {
        // Act 1 staggered 36-rib unfold choreography (verbatim from Snapshot 1)
        const start = 0.04 + r.centerDist * 0.14;
        const end = 0.64 + r.centerDist * 0.14;
        const localU = smootherstep(start, end, p);

        const a1RotX = lerp(r.baseRotX, 0, localU);
        const a1X = r.baseX * lerp(1.0, 2.12, localU);
        const a1Y = lerp(r.baseY, r.baseY * 0.25 + r.explodeY, localU);
        const a1Z = lerp(0, r.explodeZ, localU);
        const a1RotY = r.hingeY * localU;

        const x = lerp(a1X, studioX, studioBlend);
        const y = lerp(a1Y, studioY, studioBlend);
        const z = lerp(a1Z, studioZ, studioBlend);
        const rotX = lerp(a1RotX, sRotX, studioBlend);
        const rotY = lerp(a1RotY, sTilt, studioBlend);
        const finalScale = lerp(1.0, Math.max(0.01, sc), studioBlend);
        const finalOp = lerp(1.0, clamp(sOp, 0, 1), studioBlend);

        r.group.position.set(x, y, z);
        r.group.rotation.set(rotX, rotY, 0);
        r.group.scale.set(1, finalScale, finalScale);
        r.group.visible = finalOp > 0.02;
        r.mat.opacity = finalOp;
        r.mat.color.setRGB(
          lerp(this.colTrav.r, rr, studioBlend),
          lerp(this.colTrav.g, gg, studioBlend),
          lerp(this.colTrav.b, bb, studioBlend)
        );

        // Warm interior gallery core strip (Act 1)
        if (r.coreStrip) {
          r.coreStrip.position.set(x, y - 0.15, z);
          r.coreStrip.rotation.set(rotX, rotY, 0);
          r.coreStrip.visible =
            r.centerDist < 0.72 && this.coreGlowMat.opacity > 0.01;
        }

        // Emerald datum nodes (Act 1 mid-unfold)
        if (r.datumNode) {
          r.datumNode.position.set(x, y, z);
          r.datumNode.rotation.y = animTime * 0.6;
          r.datumNode.visible = this.datumNodeMat.opacity > 0.01;
        }

        tPos.setXYZ(i, x, y, z);

        // Update 4 continuous structural spine chords
        for (let c = 0; c < 4; c++) {
          const cAttr = this.chordLines[c].geometry.attributes
            .position as THREE.BufferAttribute;
          this.tmpVec.copy(this.chordOffsets[c]).applyAxisAngle(this.xAxis, rotX);
          const a1Sy = lerp(
            y + this.tmpVec.y,
            c < 2 ? 1.38 : -1.38,
            localU * 0.85
          );
          const a1Sz = lerp(
            z + this.tmpVec.z,
            c % 2 === 0 ? 1.85 : -1.85,
            localU * 0.85
          );
          const sy = lerp(a1Sy, y + this.tmpVec.y, studioBlend);
          const sz = lerp(a1Sz, z + this.tmpVec.z, studioBlend);
          cAttr.setXYZ(i, x, sy, sz);
        }
      } else {
        // Extra ribs 36..51 (used by Act 2 native Loop Cluster 20 -> 52)
        const finalOp = clamp(sOp, 0, 1) * studioBlend;
        r.group.position.set(studioX, studioY, studioZ);
        r.group.rotation.set(sRotX, sTilt, 0);
        r.group.scale.set(1, Math.max(0.01, sc), Math.max(0.01, sc));
        r.group.visible = finalOp > 0.02;
        r.mat.opacity = finalOp;
        r.mat.color.setRGB(rr, gg, bb);

        for (let c = 0; c < 4; c++) {
          const cAttr = this.chordLines[c].geometry.attributes
            .position as THREE.BufferAttribute;
          this.tmpVec.copy(this.chordOffsets[c]).applyAxisAngle(this.xAxis, sRotX);
          cAttr.setXYZ(i, studioX, studioY + this.tmpVec.y, studioZ + this.tmpVec.z);
        }
      }
    }

    for (let c = 0; c < 4; c++) {
      this.chordLines[c].geometry.setDrawRange(0, activeN);
      (
        this.chordLines[c].geometry.attributes
          .position as THREE.BufferAttribute
      ).needsUpdate = true;
    }
    tPos.needsUpdate = true;

    // Smoked-Glass Infill Fins
    const glassU = smootherstep(0.08, 0.72, p);
    const act1GlassOp = lerp(0.44, 0.04, glassU);
    this.glassMat.opacity = lerp(act1GlassOp, 0.36, studioBlend);
    const zDrift = glassU * 1.4 * act1Weight;

    for (let i = 0; i < MAX_RIBS - 1; i++) {
      const fin = this.glassFins[i];
      const rA = this.ribs[i].group;
      const rB = this.ribs[i + 1].group;
      const show =
        i < activeN - 1 &&
        rA.visible &&
        rB.visible &&
        !(studioBlend > 0.5 && this.hideGlassFins);
      fin.visible = show;
      if (show) {
        fin.position.set(
          (rA.position.x + rB.position.x) * 0.5,
          (rA.position.y + rB.position.y) * 0.5,
          (rA.position.z + rB.position.z) * 0.5 + zDrift
        );
        fin.rotation.x = (rA.rotation.x + rB.rotation.x) * 0.5;
        fin.rotation.y = (rA.rotation.y + rB.rotation.y) * 0.5;
      }
    }

    // Parametric Emerald Centroid Spline + Datum Nodes (Act 1 p: 0.22 -> 0.78)
    const emIn = smoothstep(0.22, 0.42, p);
    const emOut = 1 - smoothstep(0.6, 0.78, p);
    const emAlpha = emIn * emOut * act1Weight;
    this.emeraldThreadMat.opacity = emAlpha * 0.65;
    this.datumNodeMat.opacity = emAlpha * 0.9;
    this.emeraldThread.visible = emAlpha > 0.01;
  }

  public dispose(): void {
    this.disposed = true;
    this.onFrameCallback = null;
    this.canvas.removeEventListener("webglcontextlost", this.handleContextLost);
    this.canvas.removeEventListener(
      "webglcontextrestored",
      this.handleContextRestored
    );
    document.removeEventListener(
      "visibilitychange",
      this.handleVisibilityChange
    );
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.bumpWaveGeneration();
    this.customRenderGen++;
    this.clearCustomStrips();
    this.beamTexture.dispose();
    this.sharedGeos.forEach((g) => g.dispose());
    this.sharedMats.forEach((m) => m.dispose());
    this.renderer.renderLists.dispose();
    this.renderer.dispose();
  }
}
