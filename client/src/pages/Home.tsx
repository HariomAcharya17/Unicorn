import Gallery from "../components/Gallery";
import Marquee from "../components/Marquee";
import Pipeline from "../components/Pipeline";
import Reading from "../components/Reading";
import Reveal from "../components/Reveal";
import Stat from "../components/Stat";
import { experience, papers } from "../data";

const published = papers.filter((p) => p.doi).length;

export default function Home() {
  return (
    <>
      <h1 tabIndex={-1} className="sr-only">
        Charmi Padh, machine learning researcher and engineer
      </h1>
      <Gallery />

      <section className="px-5 pt-20 md:px-10 md:pt-28">
        <Reading className="display max-w-[24ch] text-[clamp(2.2rem,5.6vw,5.5rem)]" text="I build AI that sees, learns and protects, then test it on data it has never seen." />
      </section>

      <div className="pt-16">
        <Marquee />
      </div>

      <Reveal fx="brush" className="px-5 pt-16 md:px-10">
        <dl className="panel grid p-6 md:p-10 grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-4">
          <Stat value={published} label="papers published with IEEE and Springer" />
          <Stat value={papers.length - published} label="more papers under review" />
          <Stat value={2} label="AI/ML internships" />
          <Stat value={69017} prefix="₹" label="research grant for SecurePark" />
        </dl>
      </Reveal>

      <div className="px-5 pt-20 md:px-10">
        <Pipeline />
      </div>

      <section className="grid gap-6 px-5 pt-20 md:px-10 lg:grid-cols-2">
        <Reveal fx="left">
          <div className="panel h-full p-6 md:p-8">
            <h2 className="display text-3xl">Latest papers</h2>
            <ul className="mt-5">
              {papers.slice(0, 4).map((p) => (
                <li key={p.title} className="border-t border-line">
                  <a href={`https://doi.org/${p.doi}`} target="_blank" rel="noopener noreferrer" className="group flex flex-wrap items-baseline justify-between gap-x-6 py-4">
                    <span className="text-lg font-semibold underline-offset-4 group-hover:underline">{p.title}</span>
                    <span className="text-muted">{p.venue}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
        <Reveal fx="right">
          <div className="panel h-full p-6 md:p-8">
            <h2 className="display text-3xl">Where I have worked</h2>
            <ul className="mt-5">
              {experience.map((e) => (
                <li key={e.org} className="flex flex-wrap items-baseline justify-between gap-x-6 border-t border-line py-4">
                  <span className="text-lg font-semibold">{e.org}</span>
                  <span className="text-muted">{e.period}</span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </section>

    </>
  );
}
