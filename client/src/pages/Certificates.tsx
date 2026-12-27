import { useRef, useState } from "react";
import PageHead from "../components/PageHead";
import Reveal from "../components/Reveal";
import { awards } from "../data";
import type { Award } from "../data";

export default function Certificates() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState<Award | null>(null);

  function show(award: Award) {
    setActive(award);
    dialog.current?.showModal();
  }

  return (
    <>
      <PageHead shape="medal" title="Certificates">
        <p>Grants, conference talks, courses and hackathons. Select a picture to look closer.</p>
      </PageHead>
      <ul className="grid gap-6 px-5 sm:grid-cols-2 md:px-10 lg:grid-cols-4">
        {awards.map((a, i) => (
          <Reveal as="li" key={a.title} fx="swing" delay={(i % 4) * 60}>
            {a.photos ? (
              <button type="button" onClick={() => show(a)} className="panel tilt group flex h-full w-full cursor-pointer flex-col p-3 text-left">
                <span className="frame block">
                  <img src={a.photos[0].src} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover object-top" />
                </span>
                <span className="flex grow flex-col px-3 pt-5 pb-3">
                  <span className="text-lg leading-snug font-semibold">{a.title}</span>
                  <span className="mt-1 text-muted">{a.detail}</span>
                  <span className="go mt-auto pt-3 font-medium text-accent">
                    {a.photos.length > 1 ? `See ${a.photos.length} photos` : "See certificate"}
                  </span>
                </span>
              </button>
            ) : (
              <div className="band flex h-full min-h-64 flex-col justify-end">
                <h2 className="display text-2xl">{a.title}</h2>
                <p className="mt-3">{a.detail}</p>
              </div>
            )}
          </Reveal>
        ))}
      </ul>

      <dialog
        ref={dialog}
        aria-label={active?.title}
        onClose={() => setActive(null)}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-auto max-h-[90svh] w-[min(60rem,94vw)] overflow-y-auto rounded-2xl bg-paper text-ink"
      >
        {active && (
          <div className="p-5 sm:p-8">
            <div className="mb-6 flex items-start justify-between gap-4">
              <h2 className="display text-3xl">{active.title}</h2>
              <button type="button" onClick={() => dialog.current?.close()} className="min-h-11 cursor-pointer font-semibold text-accent">
                Close
              </button>
            </div>
            <div className="grid gap-6">
              {active.photos?.map((p) => (
                <img key={p.src} src={p.src} alt={p.alt} className="mx-auto max-h-[75svh] rounded-md" />
              ))}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
