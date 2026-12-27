import PageHead from "../components/PageHead";
import Reveal from "../components/Reveal";
import { RESUME, awards, education, experience, papers, tools } from "../data";

const H2 = "display text-2xl md:text-3xl";

export default function Resume() {
  return (
    <>
      <PageHead shape="skyline" title="Resume">
        <p>Computer engineering undergraduate and AI/ML developer with two internships and four published papers.</p>
        <a href={RESUME} download className="btn btn-light mt-6">
          Download PDF
        </a>
      </PageHead>
      <div className="grid gap-6 px-5 md:px-10 lg:grid-cols-[1.700fr_1fr]">
        <div className="space-y-6">
          <Reveal fx="fold">
            <section className="panel p-6 md:p-8">
              <h2 className={H2}>Experience</h2>
              {experience.map((e) => (
                <div key={e.org} className="mt-5 border-t border-line pt-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                    <h3 className="text-lg font-semibold">{e.org}</h3>
                    <p className="text-muted">{e.period}</p>
                  </div>
                  <p>{e.role}</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
                    {e.detail.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          </Reveal>
          <Reveal fx="fold">
            <section className="panel p-6 md:p-8">
              <h2 className={H2}>Publications</h2>
              <ul>
                {papers.map((p) => (
                  <li key={p.title} className="mt-4 border-t border-line pt-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                      <h3 className="text-lg font-semibold">{p.title}</h3>
                      <p className="text-muted">{p.venue}</p>
                    </div>
                    <p className="text-muted">{p.full}</p>
                  </li>
                ))}
              </ul>
            </section>
          </Reveal>
        </div>
        <div className="space-y-6">
          <Reveal fx="right">
            <section className="band">
              <h2 className={H2}>Education</h2>
              <p className="mt-4 text-lg font-semibold">{education.role}</p>
              <p className="mt-1">{education.org}</p>
              <p className="mt-1">{education.period}</p>
              <p className="mt-1">{education.detail}</p>
            </section>
          </Reveal>
          <Reveal fx="right">
            <section className="panel p-6 md:p-8">
              <h2 className={H2}>Skills</h2>
              {tools.map((t) => (
                <div key={t.group} className="mt-4">
                  <h3 className="font-semibold">{t.group}</h3>
                  <p className="text-muted">{t.items.join(", ")}</p>
                </div>
              ))}
            </section>
          </Reveal>
          <Reveal fx="right">
            <section className="panel p-6 md:p-8">
              <h2 className={H2}>Awards</h2>
              <ul>
                {awards.map((a) => (
                  <li key={a.title} className="mt-3 border-t border-line pt-3">
                    {a.title}
                  </li>
                ))}
              </ul>
            </section>
          </Reveal>
        </div>
      </div>
    </>
  );
}
