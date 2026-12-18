"use client";

import { useSyncExternalStore } from "react";

/**
 * The visitor's on/off choice for the seasonal animation (snowfall + hero
 * fireworks). It is saved in localStorage and kept in sync across every toggle
 * on the page and across tabs. Default is on.
 */

const KEY = "festive-motion";
const EVENT = "rb:festive-motion";

export function festiveMotionOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function setFestiveMotion(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* ignore storage failures (private mode, etc.) */
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) onChange();
  };
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** Whether the seasonal animation should run. The server always renders "on". */
export function useFestiveMotion(): boolean {
  return useSyncExternalStore(subscribe, festiveMotionOn, () => true);
}
