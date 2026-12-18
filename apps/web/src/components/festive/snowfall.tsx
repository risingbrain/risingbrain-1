"use client";

import { useEffect, useRef } from "react";
import { festiveMotionOn, useFestiveMotion } from "./motion";

/**
 * Seasonal snowfall drawn on one fixed, full-viewport canvas over every page.
 *
 * It falls in three kinds:
 * - soft dots (most of it)
 * - six-arm snowflake crystals that rotate slowly
 * - a few gold four-point sparkles that twinkle (the New Year touch)
 *
 * Everything sways sideways on its own slow sine. `pointer-events: none` means
 * it never blocks a click. It sits below the sticky navbar (z-50), so flakes
 * pass behind it.
 *
 * It stays cheap:
 * - the count scales with viewport area and is capped
 * - the canvas is capped at 2× DPR
 * - the loop stops while the tab is hidden
 * - nothing renders for users who prefer reduced motion
 *
 * On the light theme the white parts switch to a blue-grey, where white would
 * vanish.
 *
 * Visitors can stop it with the snowflake button (`FestiveToggle`).
 */

type Kind = "dot" | "crystal" | "spark";

type Particle = {
  kind: Kind;
  x: number;
  y: number;
  r: number;
  vy: number;
  a: number;
  sway: number;
  phase: number;
  freq: number;
  rot: number;
  spin: number;
  twinkle: number;
};

const MAX_PARTICLES = 200;
const AREA_PER_PARTICLE = 9500; // px² of viewport per particle

const rand = (min: number, max: number) => min + Math.random() * (max - min);

function makeParticle(w: number, h: number, anywhere: boolean): Particle {
  const roll = Math.random();
  const kind: Kind = roll < 0.66 ? "dot" : roll < 0.92 ? "crystal" : "spark";
  const p: Particle = {
    kind,
    x: rand(0, w),
    y: anywhere ? rand(0, h) : -12,
    r: 0,
    vy: 0,
    a: 1,
    sway: rand(8, 30),
    phase: rand(0, Math.PI * 2),
    freq: rand(0.3, 0.9),
    rot: rand(0, Math.PI * 2),
    spin: rand(-0.6, 0.6),
    twinkle: rand(1.5, 3),
  };
  if (kind === "dot") {
    p.r = rand(0.6, 2.2);
    p.vy = 14 + p.r * 14;
    p.a = rand(0.35, 0.85);
  } else if (kind === "crystal") {
    p.r = rand(3, 7);
    p.vy = rand(16, 34);
    p.a = rand(0.55, 0.95);
  } else {
    p.r = rand(2.5, 4.5);
    p.vy = rand(6, 12);
  }
  return p;
}

/** Six arms, each with a pair of side branches. */
function drawCrystal(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(-r * 0.28, -r * 0.78);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(r * 0.28, -r * 0.78);
    ctx.rotate(Math.PI / 3);
  }
  ctx.stroke();
}

/** Four-point star with concave sides. */
function drawSpark(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  ctx.moveTo(0, -r * 2);
  ctx.quadraticCurveTo(0, 0, r * 2, 0);
  ctx.quadraticCurveTo(0, 0, 0, r * 2);
  ctx.quadraticCurveTo(0, 0, -r * 2, 0);
  ctx.quadraticCurveTo(0, 0, 0, -r * 2);
  ctx.fill();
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
    const parts: Particle[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.round(Math.min(MAX_PARTICLES, (w * h) / AREA_PER_PARTICLE));
      while (parts.length < target) parts.push(makeParticle(w, h, true));
      parts.length = target;
    };

    const frame = (t: number) => {
      const dt = Math.min((t - (last || t)) / 1000, 0.05);
      last = t;
      const dark = document.documentElement.classList.contains("dark");
      const snow = dark ? "#ffffff" : "#9db4c8";
      const crystal = dark ? "#eaf4ff" : "#8aa6bf";
      const crystalGlow = dark ? "rgba(200,225,255,.9)" : "rgba(138,166,191,.5)";
      const gold = dark ? "#ffe08a" : "#e0a100";

      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < parts.length; i++) {
        let p = parts[i]!;
        p.y += p.vy * dt;
        p.phase += p.freq * dt;
        p.rot += p.spin * dt;
        if (p.y > h + 12) p = parts[i] = makeParticle(w, h, false);
        const x = p.x + Math.sin(p.phase) * p.sway;

        ctx.save();
        ctx.translate(x, p.y);
        if (p.kind === "dot") {
          ctx.globalAlpha = p.a;
          ctx.fillStyle = snow;
          ctx.shadowColor = snow;
          ctx.shadowBlur = p.r > 1.8 ? 5 : 0;
          ctx.beginPath();
          ctx.arc(0, 0, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === "crystal") {
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.a;
          ctx.strokeStyle = crystal;
          ctx.lineWidth = 1.1;
          ctx.lineCap = "round";
          ctx.shadowColor = crystalGlow;
          ctx.shadowBlur = 4;
          drawCrystal(ctx, p.r);
        } else {
          const tw = 0.5 + 0.5 * Math.sin((t / 1000) * p.twinkle * 2 + p.phase);
          ctx.rotate(p.rot * 0.3);
          ctx.globalAlpha = 0.25 + tw * 0.75;
          ctx.fillStyle = gold;
          ctx.shadowColor = "#ffcf4a";
          ctx.shadowBlur = 10;
          drawSpark(ctx, p.r * (0.7 + tw * 0.4));
        }
        ctx.restore();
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
