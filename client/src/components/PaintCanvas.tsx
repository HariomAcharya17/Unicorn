import { useEffect, useRef, useState } from "react";
import { PICTURES, makeBrush, trace } from "../lib/brush";
import type { Picture, Pt } from "../lib/brush";
import { useMoving } from "../lib/settings";

const PAINTS = [
  { name: "Raspberry", color: "#a63a63" },
  { name: "Mango", color: "#d29a45" },
  { name: "Pistachio", color: "#4f8a70" },
  { name: "Blueberry", color: "#48549b" },
  { name: "Cocoa", color: "#6b3a26" },
];

/** A canvas that paints itself and moves on to the next picture. Visitors can paint on it, which stops the changing. */
export default function PaintCanvas({ pictures }: { pictures: readonly Picture[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const moving = useMoving();
  const [turn, setTurn] = useState(0);
  const [paint, setPaint] = useState(0);
  const chosen = useRef(PAINTS[0].color);
  const picture = PICTURES[pictures[turn % pictures.length]];
  const many = pictures.length > 1;

  useEffect(() => {
    const canvas = ref.current;
    const c = canvas?.getContext("2d");
    if (!canvas || !c) return;
    let frame = 0;
    let width = 0;
    let timer = 0;
    const rest = () => {
      if (!moving || !many) return;
      timer = window.setTimeout(() => {
        canvas.style.opacity = "0";
        timer = window.setTimeout(() => setTurn((n) => n + 1), 700);
      }, 9000);
    };
    canvas.style.opacity = "1";

    const start = (animate: boolean) => {
      cancelAnimationFrame(frame);
      const ratio = Math.min(devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      const height = canvas.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.lineCap = "round";
      const side = Math.min(width, height);
      const left = (width - side) / 2;
      const top = (height - side) / 2;
      const jobs = picture.draw().map((s) => ({
        pull: makeBrush(s.color, (s.size / 100) * side),
        points: trace(s.points.map((p) => ({ x: left + (p.x / 100) * side, y: top + (p.y / 100) * side })), 4),
      }));
      let job = 0;
      let at = 1;
      const advance = (budget: number) => {
        while (budget > 0 && job < jobs.length) {
          const { pull, points } = jobs[job];
          if (at >= points.length) {
            job++;
            at = 1;
          } else {
            pull(c, points[at - 1], points[at]);
            at++;
            budget--;
          }
        }
      };
      if (!animate) {
        advance(Infinity);
        return;
      }
      const tick = () => {
        advance(Math.max(7, side / 55));
        if (job < jobs.length) frame = requestAnimationFrame(tick);
        else rest();
      };
      frame = requestAnimationFrame(tick);
    };

    start(moving);
    const size = new ResizeObserver(() => {
      if (Math.abs(canvas.clientWidth - width) > 2) start(false);
    });
    size.observe(canvas);

    let last: Pt | null = null;
    let pull = makeBrush(chosen.current, 26);
    const where = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    };
    const press = (e: PointerEvent) => {
      clearTimeout(timer);
      canvas.style.opacity = "1";
      last = where(e);
      pull = makeBrush(chosen.current, 26);
      canvas.setPointerCapture(e.pointerId);
    };
    const drag = (e: PointerEvent) => {
      if (!last) return;
      for (const event of e.getCoalescedEvents?.() ?? [e]) {
        const next = where(event);
        if (Math.hypot(next.x - last.x, next.y - last.y) < 2) continue;
        pull(c, last, next);
        last = next;
      }
    };
    const lift = () => {
      last = null;
    };
    canvas.addEventListener("pointerdown", press);
    canvas.addEventListener("pointermove", drag);
    canvas.addEventListener("pointerup", lift);
    canvas.addEventListener("pointercancel", lift);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      size.disconnect();
      canvas.removeEventListener("pointerdown", press);
      canvas.removeEventListener("pointermove", drag);
      canvas.removeEventListener("pointerup", lift);
      canvas.removeEventListener("pointercancel", lift);
    };
  }, [picture, turn, moving, many]);

  return (
    <div className="mx-auto w-full max-w-[38rem]">
      <canvas
        ref={ref}
        role="img"
        aria-label={`${picture.label} in thick brush strokes. Drag to paint on it.`}
        className="aspect-square max-h-[66svh] w-full cursor-crosshair transition-opacity duration-700 touch-pan-y"
      />
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
        <fieldset className="flex">
          <legend className="sr-only">Paint colour</legend>
          {PAINTS.map((p, i) => (
            <label key={p.name} title={p.name} className="grid size-11 cursor-pointer place-items-center rounded-full has-focus-visible:outline-2 has-focus-visible:outline-accent">
              <input
                type="radio"
                name="paint"
                checked={paint === i}
                onChange={() => {
                  setPaint(i);
                  chosen.current = p.color;
                }}
                className="peer sr-only"
              />
              <span className="sr-only">{p.name}</span>
              <span aria-hidden="true" className="paint-dab" style={{ background: p.color }} />
            </label>
          ))}
        </fieldset>
        <button type="button" onClick={() => setTurn(turn + 1)} className="min-h-11 cursor-pointer font-semibold text-accent underline-offset-4 hover:underline">
          {many ? "Next picture" : "Clean canvas"}
        </button>
      </div>
    </div>
  );
}
