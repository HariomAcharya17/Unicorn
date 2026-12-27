import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import type { ShapeName } from "../hero/shapes";
import MosaicBand from "./MosaicBand";
import { useMoving } from "../lib/settings";

/** Top of a page: its own colour, a cloud of points in the page's shape, and the title letter by letter. */
export default function PageHead({ shape, title, children }: { shape: ShapeName; title: string; children?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const moving = useMoving();

  useEffect(() => {
    const el = canvas.current;
    const head = box.current;
    if (!el || !head) return;
    let gone = false;
    let frame = 0;
    let last = 0;
    let stop = () => {};
    void import("../hero/field").then(({ createField }) => {
      if (gone) return;
      let field: ReturnType<typeof createField>;
      try {
        field = createField(el, shape, moving);
      } catch {
        return; // Without WebGL the header keeps its colour and title.
      }
      field.resize();
      const size = new ResizeObserver(() => field.resize());
      size.observe(el);
      const point = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        const r = el.getBoundingClientRect();
        field.point(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
      };
      const scroll = () => field.leave(moving ? Math.max(0, Math.min(1, -head.getBoundingClientRect().top / (head.offsetHeight * 0.85))) : 0);
      const tick = (now: number) => {
        frame = requestAnimationFrame(tick);
        field.frame(Math.min(0.05, (now - last) / 1000));
        last = now;
      };
      const seen = new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(frame);
        if (!entry.isIntersecting) return;
        last = performance.now();
        frame = requestAnimationFrame(tick);
      });
      seen.observe(head);
      scroll();
      addEventListener("pointermove", point, { passive: true });
      addEventListener("scroll", scroll, { passive: true });
      stop = () => {
        size.disconnect();
        seen.disconnect();
        removeEventListener("pointermove", point);
        removeEventListener("scroll", scroll);
        field.dispose();
      };
    });
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      stop();
    };
  }, [shape, moving]);

  return (
    <div ref={box} className="page-head">
      {/* A canvas cannot take a second WebGL context, so a new one is made when movement is switched. */}
      <canvas key={String(moving)} ref={canvas} aria-hidden="true" className="page-field" />
      <div className="page-title px-5 pb-10 md:px-10 md:pb-14">
        <h1 tabIndex={-1} aria-label={title} className="display text-[clamp(3.25rem,9.5vw,9.5rem)] leading-[0.95] outline-none">
          <span aria-hidden="true" className="letters">
            {[...title].map((letter, i) => (
              <span key={i} style={{ animationDelay: `${i * 38}ms` }}>
                {letter}
              </span>
            ))}
          </span>
        </h1>
        {children && <div className="head-in mt-5 max-w-[34rem] text-lg leading-relaxed [animation-delay:0.35s] md:text-xl">{children}</div>}
      </div>
      <MosaicBand />
    </div>
  );
}
