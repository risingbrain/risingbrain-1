"use client";

import { useEffect, useRef } from "react";

/**
 * Seasonal snowfall drawn on one fixed, full-viewport canvas over every page.
 *
 * Small 1–3px flakes fall in three depth layers (far ones smaller, dimmer and
 * slower), plus a few soft "near" flakes, each swaying sideways on its own
 * slow sine. `pointer-events: none` means it never blocks a click.
 *
 * It stays cheap:
 * - the flake count scales with viewport area and is capped
 * - the canvas is capped at 2× DPR
 * - the loop stops while the tab is hidden
 * - nothing renders for users who prefer reduced motion
 *
 * Flakes are white on the dark theme and a soft blue-grey on the light theme,
 * where white would vanish.
 */

type Flake = {
  x: number;
  y: number;
  r: number;
  vy: number;
  a: number;
  sway: number;
  phase: number;
  freq: number;
  soft: boolean;
};

// [share of flakes, min radius, max radius, fall speed px/s, alpha]
const LAYERS: ReadonlyArray<readonly [number, number, number, number, number]> = [
  [0.55, 0.6, 1.1, 18, 0.45],
  [0.35, 1.0, 1.7, 30, 0.7],
  [0.1, 1.8, 3.0, 48, 0.9],
];

const MAX_FLAKES = 220;
const AREA_PER_FLAKE = 9000; // px² of viewport per flake

export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    let last = 0;
    const flakes: Flake[] = [];

    const make = (anywhere: boolean): Flake => {
      const pick = Math.random();
      let acc = 0;
      let layer = LAYERS[0]!;
      for (const l of LAYERS) {
        acc += l[0];
        if (pick <= acc) {
          layer = l;
          break;
        }
      }
      const [, rMin, rMax, speed, alpha] = layer;
      const r = rMin + Math.random() * (rMax - rMin);
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -5,
        r,
        vy: speed * (0.7 + Math.random() * 0.6),
        a: alpha * (0.6 + Math.random() * 0.4),
        sway: 10 + Math.random() * 25,
        phase: Math.random() * Math.PI * 2,
        freq: 0.3 + Math.random() * 0.6,
        soft: r > 2.4,
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.round(Math.min(MAX_FLAKES, (w * h) / AREA_PER_FLAKE));
      while (flakes.length < target) flakes.push(make(true));
      flakes.length = target;
    };

    const frame = (t: number) => {
      const dt = Math.min((t - (last || t)) / 1000, 0.05);
      last = t;
      const dark = document.documentElement.classList.contains("dark");
      const color = dark ? "#ffffff" : "#9db4c8";
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      for (const f of flakes) {
        f.y += f.vy * dt;
        f.phase += f.freq * dt;
        if (f.y > h + 5) Object.assign(f, make(false));
        const x = f.x + Math.sin(f.phase) * f.sway;
        ctx.globalAlpha = f.a;
        ctx.shadowBlur = f.soft ? 6 : 0;
        ctx.beginPath();
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (raf) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    start();

    return () => {
      stop();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 h-screen w-screen"
    />
  );
}
