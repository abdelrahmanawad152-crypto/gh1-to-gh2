"use client";

import React, { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

export type SplashIntensity = "land" | "boop" | "leap";

export interface HopperSplashHandle {
  triggerSplash: (x: number, y: number, intensity?: SplashIntensity) => void;
}

interface Droplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

export const HopperSplashCanvas = forwardRef<HopperSplashHandle>(
  function HopperSplashCanvas(_, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const dropletsRef = useRef<Droplet[]>([]);
    const ripplesRef = useRef<Ripple[]>([]);
    const rafRef = useRef<number>(0);

    const startLoop = () => {
      if (rafRef.current) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const step = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
          canvas.width = Math.floor(w * dpr);
          canvas.height = Math.floor(h * dpr);
        }

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const nextRipples: Ripple[] = [];
        for (const r of ripplesRef.current) {
          r.radius += (r.maxRadius - r.radius) * 0.14 + 0.65;
          r.alpha *= 0.91;
          if (r.alpha > 0.02 && r.radius < r.maxRadius) {
            ctx.beginPath();
            ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.42, 0, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(16, 185, 129, ${r.alpha.toFixed(3)})`;
            ctx.lineWidth = 1.6;
            ctx.stroke();
            nextRipples.push(r);
          }
        }
        ripplesRef.current = nextRipples;

        const nextDroplets: Droplet[] = [];
        for (const d of dropletsRef.current) {
          d.life += 1;
          d.vy += 0.28;
          d.vx *= 0.985;
          d.vy *= 0.985;
          d.x += d.vx;
          d.y += d.vy;
          d.alpha = Math.max(0, 1 - d.life / d.maxLife);

          if (d.alpha > 0.02) {
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(5, 150, 105, ${(d.alpha * 0.78).toFixed(3)})`;
            ctx.fill();

            ctx.beginPath();
            ctx.arc(d.x - d.radius * 0.3, d.y - d.radius * 0.3, d.radius * 0.35, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, ${(d.alpha * 0.85).toFixed(3)})`;
            ctx.fill();

            nextDroplets.push(d);
          }
        }
        dropletsRef.current = nextDroplets;

        if (dropletsRef.current.length > 0 || ripplesRef.current.length > 0) {
          rafRef.current = window.requestAnimationFrame(step);
        } else {
          ctx.clearRect(0, 0, w, h);
          rafRef.current = 0;
        }
      };

      rafRef.current = window.requestAnimationFrame(step);
    };

    useImperativeHandle(ref, () => ({
      triggerSplash(x: number, y: number, intensity: SplashIntensity = "land") {
        if (typeof window === "undefined") return;
        const reduced =
          window.matchMedia &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduced) return;

        const count = intensity === "boop" ? 16 : intensity === "land" ? 14 : 10;
        for (let i = 0; i < count; i++) {
          const angle = -Math.PI + (Math.PI * (i + 0.5)) / count + (Math.random() - 0.5) * 0.25;
          const speed =
            (intensity === "boop" ? 4.2 : 3.2) + Math.random() * 2.8;
          dropletsRef.current.push({
            x: x + (Math.random() - 0.5) * 14,
            y: y + (Math.random() - 0.5) * 4,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1.2,
            radius: 1.8 + Math.random() * 2.2,
            alpha: 0.95,
            life: 0,
            maxLife: 24 + Math.random() * 14,
          });
        }

        ripplesRef.current.push(
          { x, y, radius: 6, maxRadius: intensity === "boop" ? 48 : 40, alpha: 0.65 },
          { x, y, radius: 2, maxRadius: intensity === "boop" ? 32 : 26, alpha: 0.48 }
        );

        startLoop();
      },
    }));

    useEffect(() => {
      return () => {
        if (rafRef.current) {
          window.cancelAnimationFrame(rafRef.current);
        }
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[55] h-full w-full"
      />
    );
  }
);
