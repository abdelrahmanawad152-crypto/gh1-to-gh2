/**
 * Second-order damped harmonic spring engine for V2 physics.
 * Frame-rate independent with clamped dt <= 0.033s to prevent numerical blow-up.
 */

export const MAX_SPRING_DT = 0.033;

let reducedMotionQuery: MediaQueryList | null = null;
let reducedMotionCached = false;

export function isReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  if (!reducedMotionQuery) {
    reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionCached = reducedMotionQuery.matches;
    const onChange = (e: MediaQueryListEvent) => {
      reducedMotionCached = e.matches;
    };
    if (typeof reducedMotionQuery.addEventListener === "function") {
      reducedMotionQuery.addEventListener("change", onChange);
    } else if (typeof reducedMotionQuery.addListener === "function") {
      reducedMotionQuery.addListener(onChange);
    }
  }
  return reducedMotionCached;
}

export function clamp(value: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function smootherstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export class Spring {
  pos: number;
  vel: number;
  target: number;
  k: number;
  c: number;

  constructor(value = 0, stiffness = 130, damping = 19) {
    this.pos = value;
    this.vel = 0;
    this.target = value;
    this.k = stiffness;
    this.c = damping;
  }

  step(dt: number): number {
    if (isReducedMotion()) {
      this.snap(this.target);
      return this.pos;
    }
    const safeDt = Math.min(MAX_SPRING_DT, Math.max(0, dt));
    const force = -this.k * (this.pos - this.target) - this.c * this.vel;
    this.vel += force * safeDt;
    this.pos += this.vel * safeDt;
    return this.pos;
  }

  snap(value: number): void {
    this.pos = value;
    this.target = value;
    this.vel = 0;
  }

  isSettled(posEps = 0.0005, velEps = 0.0005): boolean {
    return (
      Math.abs(this.pos - this.target) < posEps && Math.abs(this.vel) < velEps
    );
  }
}
