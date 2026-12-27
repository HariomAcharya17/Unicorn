import Cover from "../components/Cover";
import GuardDemo from "../components/GuardDemo";
import Link from "../components/Link";
import Reveal from "../components/Reveal";
import Stat from "../components/Stat";
import { projects } from "../data";
import type { Project } from "../data";
import { useMoving } from "../lib/settings";

const H2 = "display text-3xl md:text-4xl";

function Bars({ rows, max, unit }: { rows: [string, number][]; max: number; unit: string }) {
  return (
    <dl className="space-y-4">
      {rows.map(([name, value], i) => (
        <div key={name}>
          <div className="flex justify-between gap-4">
            <dt className={i ? "" : "font-semibold"}>{name}</dt>
            <dd className="font-semibold tabular-nums">
              {value.toLocaleString("en-IN")}
              {unit}
            </dd>
          </div>
          <div className="mt-1.5 h-4 rounded-full bg-line">
            <div className={`bar h-full rounded-full ${i ? "bg-accent/45" : "bg-accent"}`} style={{ width: `${(value / max) * 100}%`, transitionDelay: `${i * 110}ms` }} />
          </div>
        </div>
      ))}
    </dl>
  );
}

export default function CaseStudy({ project: p }: { project: Project }) {
  const moving = useMoving();
  const next = projects[(projects.indexOf(p) + 1) % projects.length];
  return (
    <article className="px-5 md:px-10">
      <header className="pt-10">
        <Link href="/projects" className="inline-block py-2.5 font-semibold text-accent underline-offset-4 hover:underline">
          All projects
        </Link>
        <h1 tabIndex={-1} className="display head-in mt-6 text-[clamp(2.500rem,6.200vw,5.200rem)] leading-[0.95] outline-none">
          {p.title}
        </h1>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <p className="head-in max-w-[38rem] text-xl text-muted [animation-delay:0.1s] md:text-2xl">{p.summary}</p>
          <div className="flex flex-wrap gap-3">
            {p.links.map((l, i) => (
              <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className={i ? "btn btn-quiet" : "btn"}>
                {l.label}
              </a>
            ))}
          </div>
        </div>
        <figure className="mx-auto mt-10 w-full max-w-[70rem]">
          <div className="canvas-edge unveil aspect-[1280/790] overflow-hidden">
            <Cover name={p.cover} moving={moving} />
          </div>
          <figcaption className="mt-3 text-muted">Illustration of the idea, not a screenshot.</figcaption>
        </figure>
      </header>

      {p.metrics.length > 0 && (
        <section aria-label="Results" className="band mt-6">
          <dl className="flex flex-wrap gap-x-16 gap-y-10">
            {p.metrics.map((m) => (
              <Stat key={m.label} {...m} />
            ))}
          </dl>
          {p.source && <p className="mt-8 opacity-80">{p.source}</p>}
        </section>
      )}

      <Reveal fx="brush" className="pt-6">
        <section className="panel grid gap-6 p-6 md:p-10 lg:grid-cols-[1fr_1.6fr]">
          <h2 className={H2}>The problem</h2>
          <p className="max-w-[42rem] text-xl leading-relaxed">{p.problem}</p>
        </section>
      </Reveal>

      <section className="grid gap-8 px-0 pt-16 md:px-10 lg:grid-cols-[1fr_1.6fr]">
        <h2 className={`${H2} self-start lg:sticky lg:top-28`}>How it works</h2>
        <ol className="method">
          {p.approach.map((a, i) => (
            <Reveal as="li" key={a.step} fx="right">
              <span aria-hidden="true" className="method-dot">
                {i + 1}
              </span>
              <h3 className="text-xl font-semibold">{a.step}</h3>
              <p className="mt-1 max-w-[36rem] text-lg text-muted">{a.detail}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      {p.dataset && (
        <Reveal fx="brush" className="pt-6">
          <section className="panel grid gap-6 p-6 md:p-10 lg:grid-cols-[1fr_1.6fr]">
            <h2 className={H2}>The data</h2>
            <div className="max-w-[42rem]">
              <h3 className="text-xl font-semibold">{p.dataset.name}</h3>
              <p className="mt-1 text-lg text-muted">{p.dataset.detail}</p>
              {p.dataset.split && (
                <div className="mt-7">
                  <Bars rows={p.dataset.split} max={p.dataset.split[0][1]} unit=" prompts" />
                </div>
              )}
            </div>
          </section>
        </Reveal>
      )}

      {p.chart && (
        <Reveal fx="brush" className="pt-6">
          <section className="panel grid gap-6 p-6 md:p-10 lg:grid-cols-[1fr_1.6fr]">
            <h2 className={H2}>{p.chart.title}</h2>
            <div className="max-w-[42rem]">
              <Bars rows={p.chart.rows} max={100} unit="%" />
            </div>
          </section>
        </Reveal>
      )}

      {p.demo && (
        <div className="pt-6">
          <GuardDemo />
        </div>
      )}

      <Reveal fx="brush" className="pt-6">
        <section className="panel grid gap-6 p-6 md:p-10 lg:grid-cols-[1fr_1.6fr]">
          <h2 className={H2}>Built with</h2>
          <ul className="flex flex-wrap content-start gap-2.5 text-lg">
            {p.tech.map((t) => (
              <li key={t} className="rounded-full bg-accent/12 px-4 py-1.5">
                {t}
              </li>
            ))}
          </ul>
        </section>
      </Reveal>

      {p.photo && (
        <Reveal fx="swing" className="pt-6">
          <figure className="frame mx-auto max-w-[46rem]">
            <img src={p.photo.src} alt={p.photo.alt} loading="lazy" className="w-full" />
          </figure>
        </Reveal>
      )}

      <Link href={`/projects/${next.slug}`} className="tube mt-16 md:min-h-56">
        <span>Next project</span>
        <span className="display mt-1 text-4xl md:text-6xl">{next.title}</span>
      </Link>
    </article>
  );
}
