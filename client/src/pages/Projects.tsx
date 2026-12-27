import { useEffect, useRef, useState } from "react";
import type { FocusEvent } from "react";
import Cover from "../components/Cover";
import Link from "../components/Link";
import PageHead from "../components/PageHead";
import { projects } from "../data";
import { useMoving } from "../lib/settings";

/** On wide screens, scrolling down moves the gallery sideways. Elsewhere it is an ordinary grid. */
function useSideways(on: boolean) {
  const section = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const [extra, setExtra] = useState(0);

  useEffect(() => {
    const el = track.current;
    const wide = matchMedia("(min-width: 1024px) and (min-height: 640px)");
    if (!el || !on) return;
    const measure = () => setExtra(wide.matches ? Math.max(0, el.scrollWidth - innerWidth) : 0);
    const size = new ResizeObserver(measure);
    size.observe(el);
    size.observe(document.documentElement);
    return () => {
      size.disconnect();
      setExtra(0);
    };
  }, [on]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    if (!extra) {
      el.style.transform = "";
      return;
    }
    let frame = 0;
    const move = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const top = section.current?.getBoundingClientRect().top ?? 0;
        const x = Math.max(0, Math.min(extra, -top));
        el.style.transform = `translate3d(${-x}px, 0, 0)`;
        el.style.setProperty("--along", String(x / extra));
      });
    };
    move();
    addEventListener("scroll", move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", move);
    };
  }, [extra]);

  /** Tabbing to a card brings it on screen. */
  function follow(e: FocusEvent<HTMLElement>) {
    const card = e.target.closest("li");
    if (!extra || !card || !section.current || !e.target.matches(":focus-visible")) return;
    scrollTo({ top: section.current.getBoundingClientRect().top + scrollY + Math.min(extra, card.offsetLeft - 40) });
  }
  return { section, track, extra, follow };
}

export default function Projects() {
  const moving = useMoving();
  const { section, track, extra, follow } = useSideways(moving);

  return (
    <>
      <PageHead shape="network" title="Projects">
        <p>Systems I have built, from the first dataset to the final number. Open any one for the full method.</p>
      </PageHead>
      <div ref={section} style={extra ? { height: `calc(100svh + ${extra}px)` } : undefined} className="mt-2">
        <div className={extra ? "sticky top-0 flex h-svh items-center overflow-clip pt-16" : ""}>
          <ul ref={track} onFocus={follow} className={`grid gap-6 px-5 sm:grid-cols-2 md:px-10 ${moving ? "gallery" : ""}`}>
            {projects.map((p) => (
              <li key={p.slug}>
                <Link href={`/projects/${p.slug}`} className="project-card panel tilt group">
                  <span className="block aspect-[5/3] overflow-hidden">
                    <Cover name={p.cover} moving={moving} />
                  </span>
                  <span className="mt-6 flex flex-wrap px-6 items-baseline justify-between gap-x-4">
                    <span className="display text-3xl">{p.title}</span>
                    <span className="shrink-0 text-muted">{p.kind}</span>
                  </span>
                  <span className="mt-2 block px-6 text-lg text-muted">{p.summary}</span>
                  {p.metrics[0] && (
                    <span className="mt-4 block px-6">
                      <strong className="display text-2xl text-accent">
                        {p.metrics[0].prefix}
                        {p.metrics[0].value}
                        {p.metrics[0].suffix}
                      </strong>{" "}
                      <span className="text-muted">{p.metrics[0].label}</span>
                    </span>
                  )}
                  <span className="go mt-auto px-6 pt-4 pb-6 font-medium text-accent">Read the case study</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
