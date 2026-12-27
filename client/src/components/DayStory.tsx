import { useEffect, useRef, useState } from "react";
import { useMoving } from "../lib/settings";
import { SCENES, TOTAL } from "../story/scenes";
import { createStage } from "../story/stage";

/** Kept between pages, so the day carries on where it was. */
const clock = { time: 0 };

/** A day in Charmi's life, drawn live. It runs only while it is on screen. */
export default function DayStory() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const footer = useRef<HTMLDivElement>(null);
  const moving = useMoving();
  const [paused, setPaused] = useState(false);
  const [forced, setForced] = useState(false);
  const [index, setIndex] = useState(0);
  const playing = forced || (moving && !paused);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const stage = createStage(el);
    let frame = 0;
    let last = 0;
    let visible = false;

    const paint = () => {
      const now = stage.draw(clock.time);
      setIndex(now.index);
      const f = footer.current?.closest("footer");
      if (f) f.dataset.lights = now.dark > 0.5 ? "off" : "on";
      if (bar.current) bar.current.style.transform = `scaleX(${(clock.time % TOTAL) / TOTAL})`;
    };
    const tick = (time: number) => {
      frame = requestAnimationFrame(tick);
      clock.time = (clock.time + Math.min(0.05, (time - last) / 1000)) % TOTAL;
      last = time;
      paint();
    };
    const run = () => {
      cancelAnimationFrame(frame);
      if (!visible || !playing) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const size = new ResizeObserver(() => {
      if (stage.resize()) paint();
    });
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    size.observe(el);
    seen.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      seen.disconnect();
    };
  }, [playing]);

  function toggle() {
    setForced(!playing && !moving);
    setPaused(playing);
  }

  const scene = SCENES[index];
  return (
    <div ref={footer} className="story">
      <div className="relative overflow-hidden rounded-[0.3rem]">
        <canvas
          ref={canvas}
          role="img"
          aria-label="Animated story of Charmi’s day: research and a presentation at college, riding home on her blue scooter, building hardware, studying, sleeping, and a test the next morning"
          className="block aspect-[4/3] w-full sm:aspect-[5/2]"
        />
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-white/25">
          <span ref={bar} className="block h-full origin-left scale-x-0 bg-white" />
        </span>
      </div>
      <div className="pt-4">
        <div className="flex items-center gap-4">
          <button type="button" onClick={toggle} aria-label={playing ? "Pause the story" : "Play the story"} className="story-play">
            <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
              <path d={playing ? "M7 5h4v14H7zM13 5h4v14h-4z" : "M8 5v14l11-7z"} />
            </svg>
          </button>
          <p>
            <span key={scene.id} className="caption block">
              <span className="font-semibold tabular-nums">{scene.clock}</span>
              <span className="ml-3 text-muted">{scene.caption}</span>
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
