"use client";

import { Snowflake } from "lucide-react";
import { FESTIVE_SEASON } from "@/lib/festive";
import { setFestiveMotion, useFestiveMotion } from "./motion";

/**
 * Button that starts / stops the seasonal animation (falling snow and the hero
 * fireworks). It matches the theme toggle and sits beside it in the marketing
 * navbar, the app's icon rail and the mobile top bar. When stopped, the
 * snowflake is dimmed and struck through.
 */
export function FestiveToggle({ className = "" }: { className?: string }) {
  const on = useFestiveMotion();
  if (!FESTIVE_SEASON) return null;

  const label = on ? "Stop snow animation" : "Start snow animation";

  return (
    <button
      type="button"
      onClick={() => setFestiveMotion(!on)}
      aria-label={label}
      aria-pressed={on}
      title={label}
      className={
        "glass-pill glass-hover inline-grid h-9 w-9 place-items-center rounded-full transition-colors " +
        (on ? "text-sky-500 dark:text-sky-200 " : "text-muted ") +
        className
      }
    >
      <span className="relative inline-grid h-[1.05rem] w-[1.05rem] place-items-center" aria-hidden>
        <Snowflake
          className={`h-full w-full transition-all duration-300 ${on ? "rotate-0 opacity-100" : "rotate-45 opacity-60"}`}
        />
        <span
          className={`absolute h-[1.5px] w-[130%] origin-center -rotate-45 rounded-full bg-current transition-transform duration-300 ${
            on ? "scale-x-0" : "scale-x-100"
          }`}
        />
      </span>
    </button>
  );
}
