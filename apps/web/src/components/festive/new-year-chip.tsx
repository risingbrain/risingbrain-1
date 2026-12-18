"use client";

import { useEffect, useState } from "react";
import { FESTIVE_SEASON, NEW_YEAR } from "@/lib/festive";

/**
 * Warm amber "Merry Christmas & Happy New Year" chip above the hero headline,
 * with a live countdown to local midnight on 1 January.
 *
 * The countdown fills in only after mount, so server and client HTML match.
 * After midnight it shows a celebration instead.
 */
function remaining(): string {
  const ms = new Date(NEW_YEAR.year, 0, 1).getTime() - Date.now();
  if (ms <= 0) return "🎉";
  const pad = (n: number) => String(n).padStart(2, "0");
  const d = Math.floor(ms / 864e5);
  const h = Math.floor(ms / 36e5) % 24;
  const m = Math.floor(ms / 6e4) % 60;
  const s = Math.floor(ms / 1e3) % 60;
  return `${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s`;
}

export function NewYearChip() {
  const [count, setCount] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => setCount(remaining());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  if (!FESTIVE_SEASON) return null;

  return (
    <div className="mb-6 flex justify-center">
      <div className="inline-flex items-center gap-2.5 rounded-full border border-amber-400/40 bg-amber-400/[0.08] px-4 py-1.5 text-[13px] font-semibold text-amber-700 shadow-[0_0_24px_rgba(255,170,60,0.12)] dark:text-amber-100">
        <span aria-hidden>✦</span>
        <span>{NEW_YEAR.label}</span>
        {count && (
          <span className="tabular-nums text-amber-600 dark:text-amber-200" aria-label="Time until the new year">
            · {count}
          </span>
        )}
      </div>
    </div>
  );
}
