"use client";

import { useEffect, useId, useRef, useState } from "react";
import { FESTIVE_SEASON } from "@/lib/festive";

/**
 * A drift of snow lying on a floating panel's top edge (navbar pill, icon rail,
 * content card).
 *
 * The drift:
 * - is thick in the middle and thin at the ends
 * - has a soft, uneven top
 * - has a few heavier clumps sagging over the front edge
 * - drapes down over the panel's rounded corners
 *
 * It is shaded white on top fading to a blue-grey underneath, and casts a soft
 * blurred shadow onto the panel.
 *
 * Usage: drop `<SnowCap radius={16} />` as a child of a `relative` element whose
 * overflow is visible. A scrolling panel would clip it, so put it on a wrapper
 * instead. The shape is generated on the client to fit the panel's width, and
 * is regenerated when the width changes.
 */

const rand = (min: number, max: number) => min + Math.random() * (max - min);

/** Closed Catmull-Rom spline through the points: a smooth outline with no corners. */
function smoothRing(pts: ReadonlyArray<readonly [number, number]>): string {
  const n = pts.length;
  const P = (i: number) => pts[(i + n) % n]!;
  const f = (v: number) => v.toFixed(2);
  let d = `M${f(P(0)[0])} ${f(P(0)[1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = P(i - 1);
    const p1 = P(i);
    const p2 = P(i + 1);
    const p3 = P(i + 2);
    d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return `${d}Z`;
}

type Drift = {
  width: number;
  height: number;
  top: number; // the panel's top edge, in svg units
  maxThick: number;
  path: string;
  grain: Array<{ x: number; y: number; r: number; o: number }>;
};

function makeDrift(W: number, radius: number): Drift {
  const T = 16;
  const maxThick = Math.max(6, Math.min(12, W / 55));
  const R = Math.min(70, W * 0.28);
  const ease = (v: number) => (v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v));
  const ph = [rand(0, 9), rand(0, 9), rand(0, 9)] as const;
  const noise = (x: number) =>
    1 + 0.2 * Math.sin(x / 41 + ph[0]) + 0.13 * Math.sin(x / 17 + ph[1]) + 0.07 * Math.sin(x / 6.7 + ph[2]);
  const r = Math.min(radius, 18);
  // How far the panel's rounded corner falls away below its top edge at x.
  const corner = (x: number) => {
    const e = x < r ? r - x : x > W - r ? x - (W - r) : 0;
    return Math.min(r - Math.sqrt(Math.max(r * r - e * e, 0)), 7);
  };
  const lobes = Array.from({ length: Math.max(1, Math.floor(W / 170)) }, () => ({
    c: rand(r + 20, W - r - 20),
    w: rand(22, 56),
    d: rand(2.5, 6),
  }));
  const sag = (x: number) =>
    lobes.reduce((acc, l) => {
      const u = (x - l.c) / (l.w / 2);
      return acc + (Math.abs(u) < 1 ? (l.d * (Math.cos(u * Math.PI) + 1)) / 2 : 0);
    }, 0);
  const envelope = (x: number) => ease(x / R) * ease((W - x) / R);

  const top: Array<[number, number]> = [];
  const bottom: Array<[number, number]> = [];
  for (let x = 0; x <= W + 0.1; x += 9) {
    const thick = 2.2 + (maxThick - 2.2) * envelope(x);
    top.push([x, T + corner(x) * 0.85 - thick * noise(x)]);
    bottom.push([x, T + 1.6 + corner(x) + sag(x) + 0.5 * Math.sin(x / 5.3 + ph[1])]);
  }
  const ring: Array<[number, number]> = [
    [-2.2, T + corner(0) * 0.9 + 1],
    ...top,
    [W + 2.2, T + corner(W) * 0.9 + 1],
    ...bottom.reverse(),
  ];

  const grain = Array.from({ length: Math.floor(W / 18) }, () => {
    const x = rand(r, W - r);
    return { x, y: T - rand(0.5, maxThick * 0.6) * envelope(x), r: rand(0.35, 0.8), o: rand(0.4, 0.9) };
  });

  return { width: W, height: T + 16, top: T, maxThick, path: smoothRing(ring), grain };
}

export function SnowCap({ radius = 16 }: { radius?: number }) {
  const hostRef = useRef<HTMLSpanElement>(null);
  const [drift, setDrift] = useState<Drift | null>(null);
  const id = useId().replace(/:/g, "");

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let lastWidth = 0;
    const build = () => {
      const W = Math.round(host.offsetWidth);
      if (!W || W === lastWidth) return;
      lastWidth = W;
      setDrift(makeDrift(W, radius));
    };
    build();
    const ro = new ResizeObserver(build);
    ro.observe(host);
    return () => ro.disconnect();
  }, [radius]);

  if (!FESTIVE_SEASON) return null;

  const T = drift?.top ?? 16;
  const H = drift?.height ?? 32;

  return (
    <span
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-[3] block h-0"
    >
      {drift && (
        <svg
          width={drift.width}
          height={H}
          viewBox={`0 0 ${drift.width} ${H}`}
          className="absolute left-0 overflow-visible"
          style={{ top: -T }}
        >
          <defs>
            <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2={T + 10} gradientUnits="userSpaceOnUse">
              <stop offset={((T - drift.maxThick) / (T + 10)).toFixed(2)} stopColor="#ffffff" />
              <stop offset={(T / (T + 10)).toFixed(2)} stopColor="#eef4fa" />
              <stop offset="1" stopColor="#bfd2e3" />
            </linearGradient>
            <filter id={`${id}s`} x="-2%" y="-60%" width="104%" height="220%">
              <feGaussianBlur stdDeviation="1.8" />
            </filter>
          </defs>
          <path d={drift.path} fill="#000" opacity="0.5" filter={`url(#${id}s)`} transform="translate(0 2.6)" />
          <path d={drift.path} fill={`url(#${id}g)`} />
          {drift.grain.map((g, i) => (
            <circle key={i} cx={g.x.toFixed(1)} cy={g.y.toFixed(1)} r={g.r.toFixed(2)} fill="#cfe0ee" opacity={g.o.toFixed(2)} />
          ))}
          <path d={drift.path} fill="none" stroke="#9fb8cf" strokeOpacity="0.45" strokeWidth="0.6" />
        </svg>
      )}
    </span>
  );
}
