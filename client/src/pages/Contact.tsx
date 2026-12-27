import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import PageHead from "../components/PageHead";
import Reveal from "../components/Reveal";
import { EMAIL, RESUME, profiles } from "../data";

const REASONS = ["Research collaboration", "Internship", "Project work", "Something else"];
const handle = (href: string) => {
  const url = new URL(href, location.href);
  return url.hostname.startsWith("scholar") ? "Papers and citations" : url.pathname.split("/").filter(Boolean).pop();
};

/** The time where Charmi lives. */
function LocalTime() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 10000);
    return () => clearInterval(id);
  }, []);
  return <time>{now.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" })}</time>;
}

export default function Contact() {
  const [copied, setCopied] = useState("Copy address");
  const [reason, setReason] = useState(REASONS[0]);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied("Copied");
    } catch {
      setCopied("Select the address to copy it");
    }
    setTimeout(() => setCopied("Copy address"), 2500);
  }
  function send(e: FormEvent) {
    e.preventDefault();
    setSent(true);
    const subject = reason === "Something else" ? `Hello from ${name}` : `${reason}, from ${name}`;
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${message}\n\n${name}`)}`;
  }

  return (
    <>
      <PageHead shape="globe" title="Contact">
        <p>For research collaboration, internships and project work.</p>
      </PageHead>
      <section className="grid gap-6 px-5 pt-2 md:px-10 lg:grid-cols-[1.15fr_1fr]">
        <Reveal fx="left">
          <form onSubmit={send} className="panel h-full p-6 md:p-9">
            <h2 className="display text-3xl md:text-4xl">Write to me</h2>
            <fieldset className="mt-7">
              <legend className="font-medium">What is it about?</legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {REASONS.map((r) => (
                  <label key={r} className="chip has-checked:border-accent has-checked:bg-accent has-checked:text-on-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
                    <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} className="sr-only" />
                    {r}
                  </label>
                ))}
              </div>
            </fieldset>
            <label htmlFor="name" className="mt-6 block font-medium">
              Your name
            </label>
            <input id="name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="field mt-2" />
            <label htmlFor="message" className="mt-6 block font-medium">
              Your message
            </label>
            <textarea id="message" required rows={6} value={message} onChange={(e) => setMessage(e.target.value)} className="field mt-2" />
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
              <button type="submit" className="btn">
                Write the email
              </button>
              <p aria-live="polite" className="text-muted">
                {sent ? `Your email app should be open. If not, write to ${EMAIL}.` : "Opens in your email app."}
              </p>
            </div>
          </form>
        </Reveal>
        <Reveal fx="right">
          <div className="flex h-full flex-col gap-4">
            <div className="band flex flex-1 flex-col justify-between gap-8">
              <p className="flex flex-wrap justify-between gap-x-6">
                <span>Gandhinagar, India</span>
                <span className="small-caps">
                  <LocalTime /> there now
                </span>
              </p>
              <div>
                <p>Email me directly</p>
                <a href={`mailto:${EMAIL}`} className="mt-2 block text-[clamp(1.2rem,2.1vw,1.75rem)] leading-tight font-semibold tracking-tight break-all underline decoration-1 underline-offset-[0.3em] hover:decoration-2">
                  {EMAIL}
                </a>
                <button type="button" onClick={copy} aria-live="polite" className="btn btn-light mt-6">
                  {copied}
                </button>
              </div>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2">
              {profiles.map((p) => (
                <li key={p.label}>
                  <a href={p.href} target="_blank" rel="noopener noreferrer" className="tile tilt group">
                    <span className="go go-out justify-between text-xl font-semibold tracking-tight">{p.label}</span>
                    <span className="small-caps text-muted">{handle(p.href)}</span>
                  </a>
                </li>
              ))}
              <li className="sm:col-span-2">
                <a href={RESUME} target="_blank" rel="noopener noreferrer" className="tile group min-h-0">
                  <span className="go go-out justify-between text-xl font-semibold tracking-tight">Resume, PDF</span>
                </a>
              </li>
            </ul>
          </div>
        </Reveal>
      </section>
    </>
  );
}
