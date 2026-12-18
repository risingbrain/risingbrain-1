"use client";

import { useEffect, useRef } from "react";
import { festiveMotionOn, useFestiveMotion } from "./motion";
import { FESTIVE_SEASON } from "@/lib/festive";

/**
 * Soft New Year fireworks behind the landing hero.
 *
 * A burst of warm gold / warm white sparks goes off every 2–4 seconds. Bursts
 * stay to the left and right thirds so the headline stays readable.
 *
 * - Fills its `relative` parent and ignores pointer events.
 * - Pauses while the tab is hidden.
 * - Skipped entirely for users who prefer reduced motion.
 * - Stops when the visitor turns the animation off (`FestiveToggle`).
 */

type Spark = { x: number; y: number; vx: number; vy: number; life: number; c: string };

const PALETTE = ["#ffd27a", "#ffc35c", "#fff1c9", "#ffb347"];
const rand = (min: number, max: number) => min + Math.random() * (max - min);

export function HeroFireworks() {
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
    let next = 800;
    let sparks: Spark[] = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const burst = () => {
      const side = Math.random() < 0.5 ? rand(0.08, 0.3) : rand(0.7, 0.92);
      const x = w * side;
      const y = h * rand(0.08, 0.35);
      const c = PALETTE[Math.floor(rand(0, PALETTE.length))]!;
      const n = 46;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const s = rand(55, 120);
        sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, c });
      }
    };

    const frame = (t: number) => {
      const dt = Math.min((t - (last || t)) / 1000, 0.05);
      last = t;
      next -= dt * 1000;
      if (next <= 0) {
        burst();
        next = rand(1800, 3600);
      }
      ctx.clearRect(0, 0, w, h);
      for (const s of sparks) {
        s.vy += 40 * dt;
        s.vx *= 0.985;
        s.vy *= 0.985;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt * 0.75;
        ctx.globalAlpha = Math.max(s.life, 0) * 0.7;
        ctx.fillStyle = s.c;
        ctx.shadowColor = s.c;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      sparks = sparks.filter((s) => s.life > 0);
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
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    document.addEventListener("visibilitychange", onVisibility);
    start();

    return () => {
      stop();
      ctx.clearRect(0, 0, w, h);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [motion]);

  if (!FESTIVE_SEASON) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
    />
  );
}
