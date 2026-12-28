import { useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent } from "react";
import { projects } from "../data";
import { plasmaCss } from "../lib/plasma";
import Link from "./Link";

const SHOWN = ["securesamvaad", "trafficeye", "prompt-injection-guard", "securepark", "entropy"].map((slug) => projects.find((p) => p.slug === slug)!);

/** How her systems work, one at a time: each step of the method lights up as a sample passes through. */
export default function Pipeline() {
  const [at, setAt] = useState(0);
  const tabs = useRef<HTMLDivElement>(null);
  const p = SHOWN[at];

  function move(e: KeyboardEvent) {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    const to = (at + by + SHOWN.length) % SHOWN.length;
    setAt(to);
    (tabs.current?.children[to] as HTMLElement | undefined)?.focus();
  }

  return (
    <section aria-labelledby="inside" className="band px-5 md:p-12">
      <h2 id="inside" className="display text-[clamp(2.2rem,4.4vw,4rem)]">
        Inside the models
      </h2>
      <p className="mt-4 max-w-[36rem] text-lg text-white/70">From raw data to a decision. Choose a system and follow a sample through it.</p>
      <div ref={tabs} role="tablist" aria-label="Systems" onKeyDown={move} className="-mx-1 mt-8 flex gap-1 overflow-x-auto px-1 py-1">
        {SHOWN.map((x, i) => (
          <button key={x.slug} id={`tab-${x.slug}`} type="button" role="tab" aria-selected={i === at} aria-controls="inside-panel" tabIndex={i === at ? 0 : -1} onClick={() => setAt(i)} className="flow-tab">
            {x.title}
          </button>
        ))}
      </div>
      <div id="inside-panel" role="tabpanel" aria-labelledby={`tab-${p.slug}`} className="mt-6">
        <ol key={p.slug} className="flow" style={{ "--n": p.approach.length } as CSSProperties}>
          {p.approach.map((s, i) => (
            <li key={s.step} style={{ "--i": i, "--dot": plasmaCss(0.32 + (i / Math.max(1, p.approach.length - 1)) * 0.5) } as CSSProperties}>
              <h3 className="text-lg font-semibold tracking-tight">{s.step}</h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-white/70">{s.detail}</p>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
          <p>
            {p.metrics[0] && (
              <>
                <strong className="display block text-[clamp(2.4rem,4.6vw,4rem)] leading-none">
                  {p.metrics[0].prefix}
                  {p.metrics[0].value}
                  {p.metrics[0].suffix}
                </strong>
                <span className="mt-2 block text-white/70">{p.metrics[0].label}</span>
              </>
            )}
          </p>
          <Link href={`/projects/${p.slug}`} className="btn btn-light">
            Read the case study
          </Link>
        </div>
      </div>
    </section>
  );
}
