import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { isMoving } from "./settings";

const listeners = new Set<() => void>();
let path = clean(location.pathname);
let busy = false;

function clean(p: string) {
  return p.length > 1 ? p.replace(/\/+$/, "") : p;
}
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
function show(next: string) {
  path = next;
  flushSync(() => listeners.forEach((fn) => fn()));
}
addEventListener("popstate", () => show(clean(location.pathname)));

export const usePath = () => useSyncExternalStore(subscribe, () => path);

/** Which page of data.ts a path belongs to. Case studies belong to Projects. */
export const pageIdOf = (p: string) => (p === "/" ? "home" : p.split("/")[1]);

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Changes page behind a sweep of paint in the next page's colour. */
export async function navigate(to: string) {
  const next = clean(to);
  if (busy) return;
  if (next === path) {
    scrollTo({ top: 0, behavior: isMoving() ? "smooth" : "auto" });
    return;
  }
  busy = true;
  const paint = document.getElementById("paint");
  const sweep = isMoving() && paint !== null;
  if (sweep) {
    paint.dataset.page = pageIdOf(next);
    paint.dataset.state = "cover";
    await wait(430);
  }
  history.pushState(null, "", next);
  show(next);
  scrollTo({ top: 0, behavior: "instant" });
  document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true });
  if (sweep) {
    paint.dataset.state = "lift";
    await wait(480);
    delete paint.dataset.state;
  }
  busy = false;
}
