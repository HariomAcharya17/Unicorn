import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // Storage can be blocked.
  }
}
function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The choice still works for this visit.
  }
}

const saved = read("motion");
const root = document.documentElement;
let moving = saved ? saved === "on" : !matchMedia("(prefers-reduced-motion: reduce)").matches;
root.dataset.motion = moving ? "on" : "off";

export const isMoving = () => moving;
export function toggleMotion() {
  moving = !moving;
  root.dataset.motion = moving ? "on" : "off";
  save("motion", moving ? "on" : "off");
  listeners.forEach((fn) => fn());
}
export const isNight = () => root.dataset.time === "night";
export function toggleNight() {
  root.dataset.time = isNight() ? "day" : "night";
  save("theme", isNight() ? "night" : "day");
  listeners.forEach((fn) => fn());
}

/** False when the visitor pauses movement, or asks for less of it in their system settings. */
export const useMoving = () => useSyncExternalStore(subscribe, isMoving);
export const useNight = () => useSyncExternalStore(subscribe, isNight);
