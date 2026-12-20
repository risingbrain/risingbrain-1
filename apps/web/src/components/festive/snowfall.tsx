"use client";

import { useEffect, useRef } from "react";
import { festiveMotionOn, useFestiveMotion } from "./motion";

/**
 * Seasonal snowfall drawn on one fixed, full-viewport canvas over every page.
 *
 * Deliberately subtle, so text under it stays easy to read:
 * - only tiny round dots, 1–3px across
 * - 15–45% opaque, with no glow
 * - larger dots fall a little faster, which gives a sense of depth
 * - each dot sways gently sideways
 *
 * `pointer-events: none` means it never blocks a click. It sits below the
 * sticky navbar (z-50), so flakes pass behind it.
 *
 * It stays cheap:
 * - the count scales with viewport area and is capped
 * - the canvas is capped at 2× DPR
 * - the loop stops while the tab is hidden
 * - nothing renders for users who prefer reduced motion
 *
 * On the light theme the dots are a blue-grey, where white would vanish.
 * Visitors can stop it with the snowflake button (`FestiveToggle`).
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
};

const MAX_FLAKES = 140;
const AREA_PER_FLAKE = 12000; // px² of viewport per flake

const rand = (min: number, max: number) => min + Math.random() * (max - min);

function makeFlake(w: number, h: number, anywhere: boolean): Flake {
  const r = rand(0.5, 1.5);
  return {
    x: rand(0, w),
    y: anywhere ? rand(0, h) : -4,
    r,
    vy: 12 + r * 12,
    a: 0.15 + (r - 0.5) * 0.3,
    sway: rand(6, 20),
    phase: rand(0, Math.PI * 2),
    freq: rand(0.3, 0.8),
  };
}

export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // The visitor can stop the animation from the snowflake button.
  const motion = useFestiveMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!motion || !festiveMotionOn()) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    let last = 0;
    const flakes: Flake[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.round(Math.min(MAX_FLAKES, (w * h) / AREA_PER_FLAKE));
      while (flakes.length < target) flakes.push(makeFlake(w, h, true));
      flakes.length = target;
    };

    const frame = (t: number) => {
      const dt = Math.min((t - (last || t)) / 1000, 0.05);
      last = t;
      const dark = document.documentElement.classList.contains("dark");
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = dark ? "#ffffff" : "#9db4c8";
      for (let i = 0; i < flakes.length; i++) {
        let f = flakes[i]!;
        f.y += f.vy * dt;
        f.phase += f.freq * dt;
        if (f.y > h + 4) f = flakes[i] = makeFlake(w, h, false);
        ctx.globalAlpha = f.a;
        ctx.beginPath();
        ctx.arc(f.x + Math.sin(f.phase) * f.sway, f.y, f.r, 0, Math.PI * 2);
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
      ctx.clearRect(0, 0, w, h);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [motion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 h-screen w-screen"
    />
  );
}
