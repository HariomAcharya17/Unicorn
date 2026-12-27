import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { EMAIL, pages, profiles } from "../data";
import Link from "./Link";
import MosaicBand from "./MosaicBand";

const DayStory = lazy(() => import("./DayStory"));

export default function Footer() {
  const [near, setNear] = useState(false);
  const spot = useRef<HTMLDivElement>(null);

  // Fetch the story only once the visitor is close to it.
  useEffect(() => {
    const el = spot.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: "900px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <footer className="mt-20 bg-card">
      <MosaicBand />
      <div className="mx-auto grid max-w-[100rem] gap-x-12 gap-y-8 px-5 py-10 md:px-10 lg:grid-cols-[minmax(0,1.550fr)_minmax(0,1fr)]">
        <section>
          <h2 className="sr-only">A day with Charmi</h2>
          <div ref={spot} className="story-size">
            {near && (
              <Suspense>
                <DayStory />
              </Suspense>
            )}
          </div>
        </section>
        <div className="flex flex-col justify-between gap-8">
          <div>
            <p className="display text-3xl">Charmi Padh</p>
            <p className="mt-2 max-w-[26rem] text-muted">Machine learning researcher and computer engineering student in Gandhinagar, India.</p>
            <a href={`mailto:${EMAIL}`} className="mt-3 inline-block font-semibold break-all underline-offset-4 hover:underline">
              {EMAIL}
            </a>
          </div>
          <div className="grid grid-cols-[2fr_1fr] gap-x-8 border-t border-line pt-5">
            <nav aria-label="Footer" className="columns-2">
              {pages.map((p) => (
                <Link key={p.id} href={p.path} className="block py-1 underline-offset-4 hover:underline">
                  {p.label}
                </Link>
              ))}
            </nav>
            <ul>
              {profiles.map((p) => (
                <li key={p.label}>
                  <a href={p.href} target="_blank" rel="noopener noreferrer" className="block py-1 underline-offset-4 hover:underline">
                    {p.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
