import { useCallback, useEffect, useRef, useState } from "react";
import { rooms, stops, workCount } from "../gallery/works";
import type { CSSProperties } from "react";
import type { Work } from "../gallery/works";
import type { GalleryRoom } from "../gallery/room";
import { useMoving, useNight } from "../lib/settings";
import { plasmaCss } from "../lib/plasma";
import Link from "./Link";

/** Scroll distance per stop, as a share of the window height. */
const PACE = 0.8;
const LAST = stops.length - 1;
const FIRST = rooms.map((_, r) => stops.findIndex((s) => s.room === r));

/** A small network shown while loading: x of each layer, and its nodes. */
const LOADER: [number, number[]][] = [
  [12, [24, 40, 56]],
  [44, [12, 31, 50, 69]],
  [76, [12, 31, 50, 69]],
  [108, [31, 50]],
];

function WorkLink({ work, className }: { work: Work; className: string }) {
  const { label, href } = work.link;
  return href.startsWith("/") ? (
    <Link href={href} className={className}>
      {label}
    </Link>
  ) : (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {label}
    </a>
  );
}

/** One painted picture in the list. It is painted when it comes near the screen. */
function Thumb({ work }: { work: Work }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const c = canvas?.getContext("2d");
    if (!canvas || !c) return;
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        void work.paint(c, canvas.width, canvas.height);
      },
      { rootMargin: "300px" },
    );
    near.observe(canvas);
    return () => near.disconnect();
  }, [work]);
  return <canvas ref={ref} width={600} height={Math.round(600 / work.shape)} aria-hidden="true" className="block h-56 max-w-full object-contain object-left-bottom" />;
}

/** The same works as a plain list, for browsers without WebGL. */
function List() {
  return (
    <section className="px-5 pt-12 pb-8 md:px-10">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h2 className="display text-6xl md:text-8xl">All works</h2>
      </div>
      {rooms.map((room) => (
        <section key={room.id} data-page={room.id} className="mt-12 border-t border-ink pt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6">
            <h3 className="display text-3xl md:text-4xl">{room.id === "about" ? "About" : room.heading}</h3>
            <Link href={room.path} className="small-caps underline-offset-4 hover:underline">
              Open page
            </Link>
          </div>
          <ul className="mt-8 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {room.works.map((w) => (
              <li key={w.title} className="flex flex-col">
                <Thumb work={w} />
                <p className="mt-4 text-lg font-semibold">{w.title}</p>
                <p className="text-muted">{w.note}</p>
                <WorkLink work={w} className="mt-2 font-semibold text-accent underline-offset-4 hover:underline" />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}

/** Home: walk through all rooms by scrolling. Works can be clicked for a closer look, lamps to switch them. */
export default function Gallery() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const steps = useRef<HTMLElement>(null);
  const shut = useRef<HTMLButtonElement>(null);
  const room = useRef<GalleryRoom | null>(null);
  const night = useNight();
  const moving = useMoving();
  const first = useRef({ night, moving });
  const [state, setState] = useState<"opening" | "open" | "unsupported">("opening");
  const [stop, setStop] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [lamps, setLamps] = useState(true);
  /** Counts up when a phone takes the graphics memory away, so the hall is built again. */
  const [life, setLife] = useState(0);
  const openRef = useRef<number | null>(null);
  const listing = state === "unsupported";

  const step = useCallback((to: number | null) => {
    openRef.current = to;
    setOpen(to);
    room.current?.focus(to);
  }, []);

  useEffect(() => {
    const box = section.current;
    const el = canvas.current;
    if (listing || !box || !el) return;
    let frame = 0;
    let last = 0;
    let gone = false;
    let visible = true;
    let openedAt = 0;
    const clean: (() => void)[] = [];
    const listen = <K extends keyof WindowEventMap>(to: HTMLElement | Window, type: K, fn: (e: WindowEventMap[K]) => void) => {
      to.addEventListener(type, fn as EventListener, { passive: true });
      clean.push(() => to.removeEventListener(type, fn as EventListener));
    };

    void Promise.all([import("../gallery/room"), document.fonts.load('600 40px "Geist"').catch(() => null)]).then(([{ createRoom }]) => {
      if (gone) return;
      let hall: GalleryRoom;
      try {
        hall = createRoom(el, first.current.night, first.current.moving);
      } catch {
        setState("unsupported");
        return;
      }
      room.current = hall;
      const lost = (e: Event) => {
        e.preventDefault();
        if (gone) return;
        step(null);
        setState(life < 2 ? "opening" : "unsupported");
        setLife(life + 1);
      };
      el.addEventListener("webglcontextlost", lost);
      clean.push(() => el.removeEventListener("webglcontextlost", lost));
      hall.resize();
      const size = new ResizeObserver(() => hall.resize());
      size.observe(el);
      clean.push(() => size.disconnect());

      const read = () => {
        const { top, height } = box.getBoundingClientRect();
        const along = Math.max(0, Math.min(1, -top / (height - innerHeight)));
        hall.walk(along * LAST);
        FIRST.forEach((from, r) => {
          const to = FIRST[r + 1] ?? LAST;
          const fill = Math.max(0, Math.min(1, (along * LAST - from) / (to - from)));
          (steps.current?.children[r] as HTMLElement | undefined)?.style.setProperty("--fill", fill.toFixed(3));
        });
        const now = Math.round(along * LAST);
        setStop(now);
        setLamps(hall.lampsOn(stops[now].room));
        if (openRef.current !== null && Math.abs(scrollY - openedAt) > 90) step(null);
      };
      read();
      listen(window, "scroll", read);

      const spot = (e: PointerEvent | MouseEvent) => {
        const r = el.getBoundingClientRect();
        return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height] as const;
      };
      listen(el, "pointermove", (e) => {
        if (e.pointerType === "touch") return;
        const [x, y] = spot(e);
        hall.look(x, y);
        const hit = hall.pick(x, y);
        hall.hover(hit);
        el.style.cursor = hit === null ? "" : "pointer";
      });
      listen(el, "click", (e) => {
        const hit = hall.pick(...spot(e));
        if (hit && "lamp" in hit) {
          hall.toggle(hit.lamp);
          read();
        } else if (hit) {
          openedAt = scrollY;
          step(hit.stop);
        } else step(null);
      });
      listen(window, "keydown", (e) => {
        if (e.key === "Escape" && openRef.current !== null) step(null);
      });

      const tick = (now: number) => {
        frame = requestAnimationFrame(tick);
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        hall.frame(dt);
      };
      const seen = new IntersectionObserver(([entry]) => {
        if (visible === entry.isIntersecting && frame) return;
        visible = entry.isIntersecting;
        cancelAnimationFrame(frame);
        if (visible) {
          last = performance.now();
          frame = requestAnimationFrame(tick);
        }
      });
      seen.observe(box);
      clean.push(() => seen.disconnect());
      setState("open");
    });

    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      clean.forEach((fn) => fn());
      room.current?.dispose();
      room.current = null;
    };
  }, [listing, step, life]);

  useEffect(() => {
    first.current = { night, moving };
    room.current?.setNight(night);
    room.current?.setMoving(moving);
  }, [night, moving, life]);

  useEffect(() => {
    if (open !== null) shut.current?.focus({ preventScroll: true });
  }, [open]);

  function go(to: number) {
    const box = section.current;
    if (!box) return;
    step(null);
    const start = box.getBoundingClientRect().top + scrollY;
    const length = box.offsetHeight - innerHeight;
    const top = to > LAST ? start + box.offsetHeight - 64 : start + (to / LAST) * length;
    if (!moving) {
      scrollTo({ top, behavior: "instant" });
      return;
    }
    // An own scroll at walking speed: the browser's would rush through the rooms.
    const from = scrollY;
    const time = Math.min(9000, 1200 + (Math.abs(top - from) / innerHeight) * 750);
    const began = performance.now();
    let on = true;
    const halt = () => {
      on = false;
    };
    for (const type of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(type, halt, { once: true, passive: true });
    const tick = (now: number) => {
      if (!on || !section.current) return;
      const k = Math.min(1, (now - began) / time);
      scrollTo({ top: from + (top - from) * (k * k * (3 - 2 * k)), behavior: "instant" });
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  if (listing) return <List />;

  const here = stops[stop];
  const current = rooms[here.room];
  const next = here.room + 1;
  const shown = open === null ? null : stops[open];

  return (
    <section ref={section} aria-label="Gallery" className="hall" style={{ height: `${(LAST * PACE + 1) * 100}svh` }}>
      <div className="hall-view" data-page={rooms[(shown ?? here).room].id}>
        <canvas key={life} ref={canvas} role="img" aria-label={`A 3D walk through six rooms with ${workCount} works. In the first room Charmi sits on a bench with her laptop. Scroll to walk down the stairs and through the doors.`} className="block h-full w-full" />
        <div className="hall-cover" data-open={state === "open"} aria-hidden={state === "open"}>
          <svg viewBox="0 0 120 80" className="w-36" aria-hidden="true">
            {LOADER.flatMap(([x, ys], l) => ys.flatMap((y) => (LOADER[l + 1]?.[1] ?? []).map((to) => <line key={`${l}${y}${to}`} x1={x} y1={y} x2={LOADER[l + 1][0]} y2={to} stroke="currentColor" strokeWidth="0.5" opacity="0.22" />)))}
            {LOADER.flatMap(([x, ys], l) => ys.map((y) => <circle key={`${l}${y}`} cx={x} cy={y} r="3.4" className="hall-node" style={{ animationDelay: `${l * 0.22}s`, fill: plasmaCss(0.2 + l * 0.18) }} />))}
          </svg>
          <p className="mt-6 text-lg font-semibold">Charmi Padh</p>
          <p className="small-caps mt-1">Loading</p>
        </div>

        <aside className="hall-note" data-open={shown !== null} inert={shown === null} aria-live="polite">
          {shown?.work && (
            <>
              <p className="small-caps text-muted">
                {String(shown.number).padStart(2, "0")} / {workCount}
              </p>
              <h2 className="display mt-3 text-4xl md:text-5xl">{shown.work.title}</h2>
              <p className="mt-2 text-muted">{shown.work.note}</p>
              <p className="mt-4 text-lg">{shown.work.text}</p>
              {shown.work.figure && <p className="mt-4 border-t border-line pt-4 font-semibold text-accent">{shown.work.figure}</p>}
              <div className="mt-6 flex flex-wrap gap-3">
                <WorkLink work={shown.work} className="btn" />
                <button ref={shut} type="button" onClick={() => step(null)} className="btn btn-quiet">
                  Step back
                </button>
              </div>
            </>
          )}
        </aside>

        <div className="hall-bar" data-hidden={shown !== null} inert={shown !== null}>
          <p className="hall-now">
            <span className="small-caps">{here.work ? `${String(here.number).padStart(2, "0")} / ${workCount}` : `Room ${here.room + 1} of ${rooms.length}`}</span>
            <strong>{here.work?.title ?? here.passage ?? current.heading}</strong>
          </p>
          <nav ref={steps} aria-label="Rooms" className="hall-steps">
            {rooms.map((r, i) => (
              <button key={r.id} type="button" aria-label={r.id === "about" ? "Entrance" : r.heading} aria-current={i === here.room ? "step" : undefined} onClick={() => go(FIRST[i])} className="hall-step" style={{ "--dot": plasmaCss(0.35 + i * 0.1) } as CSSProperties}>
                {r.id === "about" ? "Entrance" : r.heading}
              </button>
            ))}
          </nav>
          <p className="hall-hint" data-hidden={stop > 1}>
            Scroll to walk. Click works and lights.
          </p>
          <button
            type="button"
            aria-pressed={lamps}
            onClick={() => {
              room.current?.setLamps(here.room, !lamps);
              setLamps(!lamps);
            }}
            className="hall-key hall-lamps"
          >
            <i aria-hidden="true" /> Lights {lamps ? "on" : "off"}
          </button>
          <button type="button" onClick={() => go(next < rooms.length ? FIRST[next] : LAST + 1)} className="hall-key">
            {next < rooms.length ? "Next room" : "Continue"} <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </section>
  );
}
