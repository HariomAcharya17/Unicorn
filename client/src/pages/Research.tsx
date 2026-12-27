import { useRef, useState } from "react";
import Cover from "../components/Cover";
import Link from "../components/Link";
import PageHead from "../components/PageHead";
import Reveal from "../components/Reveal";
import { papers, topics } from "../data";
import type { Paper } from "../data";
import { useMoving } from "../lib/settings";

function Cite({ paper }: { paper: Paper }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [label, setLabel] = useState("Copy BibTeX");
  if (!paper.bibtex) return null;
  async function copy() {
    try {
      await navigator.clipboard.writeText(paper.bibtex ?? "");
      setLabel("Copied");
    } catch {
      setLabel("Select the text to copy it");
    }
    setTimeout(() => setLabel("Copy BibTeX"), 2200);
  }
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="btn btn-quiet">
        Cite
      </button>
      <dialog ref={dialog} aria-label={`Cite ${paper.title}`} onClick={(e) => e.target === dialog.current && dialog.current.close()} className="cite">
        <div className="flex items-center justify-between gap-4 border-b border-line py-2 pr-2 pl-5">
          <p className="font-semibold">Cite {paper.title}</p>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="icon-btn text-2xl">
            ×
          </button>
        </div>
        <pre tabIndex={0}>{paper.bibtex}</pre>
        <div className="border-t border-line p-4">
          <button type="button" onClick={copy} aria-live="polite" className="btn">
            {label}
          </button>
        </div>
      </dialog>
    </>
  );
}

const STATUS = ["Published", "Under review"];

function Filter({ name, options, count, value, onPick }: { name: string; options: readonly string[]; count: (option: string) => number; value: string; onPick: (v: string) => void }) {
  return (
    <fieldset className="flex flex-wrap items-center gap-2">
      <legend className="sr-only">{name}</legend>
      {["All", ...options].map((o) => (
        <label key={o} className="chip has-checked:border-accent has-checked:bg-accent has-checked:text-on-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
          <input type="radio" name={name} checked={value === o} onChange={() => onPick(o)} className="sr-only" />
          {o === "All" ? `All ${name.toLowerCase()}` : o}
          <span className="small-caps opacity-70">{count(o)}</span>
        </label>
      ))}
    </fieldset>
  );
}

const matches = (p: Paper, topic: string, status: string) => (topic === "All" || p.topic === topic) && (status === "All" || (status === "Published") === Boolean(p.doi));

export default function Research() {
  const moving = useMoving();
  const [topic, setTopic] = useState("All");
  const [status, setStatus] = useState("All");
  const shown = papers.filter((p) => matches(p, topic, status));

  return (
    <>
      <PageHead shape="atom" title="Research">
        <p>One question runs through all of it: does the model still work on data it has never seen?</p>
      </PageHead>
      <section className="px-5 pt-2 md:px-10">
        <div className="flex flex-wrap justify-between gap-x-10 gap-y-4 border-b border-line pb-6">
          <Filter name="Topics" options={topics} count={(o) => papers.filter((p) => matches(p, o, status)).length} value={topic} onPick={setTopic} />
          <Filter name="Papers" options={STATUS} count={(o) => papers.filter((p) => matches(p, topic, o)).length} value={status} onPick={setStatus} />
        </div>
        <p aria-live="polite" className="sr-only">
          {shown.length === 1 ? "1 paper" : `${shown.length} papers`}
        </p>
        <ul className="paper-pile mt-8">
          {shown.map((p, i) => (
            <li key={p.title} style={{ top: `${5.25 + i * 0.6}rem` }}>
              <Reveal fx="stack">
                <article className="sheet group">
                  <div className="unveil aspect-[1280/790] overflow-hidden rounded-lg">
                    <Cover name={p.cover} moving={moving} />
                  </div>
                  <div>
                    <p className="small-caps flex flex-wrap items-center gap-x-5 gap-y-1 text-muted">
                      <span className="badge text-accent" data-done={Boolean(p.doi)}>
                        {p.doi ? "Published" : "Under review"}
                      </span>
                      {p.doi && <span>{p.venue}</span>}
                      <span>{p.topic}</span>
                    </p>
                    <h2 className="display mt-4 text-3xl md:text-[2.6rem]">{p.title}</h2>
                    <p className="mt-2 text-lg leading-snug text-muted">{p.full}</p>
                    <p className="mt-4 text-lg leading-snug">{p.summary}</p>
                    {p.figures && (
                      <dl className="mt-5 flex flex-wrap gap-x-12 gap-y-4">
                        {p.figures.map((f) => (
                          <div key={f.label} className="flex flex-col-reverse">
                            <dt className="text-muted">{f.label}</dt>
                            <dd className="figure-value text-accent">{f.value}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                    <ul className="mt-4 space-y-1">
                      {p.findings.map((f) => (
                        <li key={f} className="dab-item">
                          {f}
                        </li>
                      ))}
                    </ul>
                    {p.authors && (
                      <p className="mt-4 text-[0.9375rem] text-muted">
                        {p.authors.map((a, k) => (
                          <span key={a}>
                            {k > 0 && ", "}
                            {a === "Charmi Padh" ? <strong className="font-semibold text-ink">{a}</strong> : a}
                          </span>
                        ))}
                      </p>
                    )}
                    {(p.doi || p.project) && (
                      <div className="mt-6 flex flex-wrap gap-3">
                        {p.doi && (
                          <a href={`https://doi.org/${p.doi}`} target="_blank" rel="noopener noreferrer" className="btn">
                            Read paper
                          </a>
                        )}
                        {p.project && (
                          <Link href={`/projects/${p.project}`} className="btn btn-quiet">
                            Case study
                          </Link>
                        )}
                        <Cite paper={p} />
                      </div>
                    )}
                  </div>
                </article>
              </Reveal>
            </li>
          ))}
        </ul>
        {!shown.length && <p className="py-16 text-lg">No paper matches both filters. Choose “All papers” to see the rest of this topic.</p>}
      </section>
    </>
  );
}
