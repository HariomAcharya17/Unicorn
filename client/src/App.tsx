import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import CommandMenu from "./components/CommandMenu";
import Footer from "./components/Footer";
import Link from "./components/Link";
import Nav from "./components/Nav";
import NextPage from "./components/NextPage";
import { pages, projects } from "./data";
import { pageIdOf, usePath } from "./lib/router";
import { isMoving } from "./lib/settings";
import About from "./pages/About";
import CaseStudy from "./pages/CaseStudy";
import Certificates from "./pages/Certificates";
import Contact from "./pages/Contact";
import Experience from "./pages/Experience";
import Home from "./pages/Home";
import Projects from "./pages/Projects";
import Resume from "./pages/Resume";
import Research from "./pages/Research";

function NotFound() {
  return (
    <section className="px-5 py-32 md:px-10">
      <h1 tabIndex={-1} className="display text-5xl outline-none md:text-7xl">
        This canvas is blank
      </h1>
      <p className="mt-5 text-xl text-muted">There is no page at this address.</p>
      <Link href="/" className="btn mt-8">
        Go to the home page
      </Link>
    </section>
  );
}

const PAGES: Record<string, ReactNode> = {
  "/": <Home />,
  "/research": <Research />,
  "/projects": <Projects />,
  "/experience": <Experience />,
  "/certificates": <Certificates />,
  "/about": <About />,
  "/resume": <Resume />,
  "/contact": <Contact />,
};

export default function App() {
  const path = usePath();
  const search = useRef<HTMLDialogElement>(null);
  const project = path.startsWith("/projects/") ? projects.find((p) => path === `/projects/${p.slug}`) : undefined;
  const page = pages.find((p) => p.path === path);
  const title = project?.title ?? page?.title ?? "Page not found";
  const pageId = pageIdOf(path);

  useEffect(() => {
    document.title = path === "/" ? title : `${title}, Charmi Padh`;
    document.documentElement.dataset.page = pageId;
  }, [path, title, pageId]);

  // Pointer play: edges light up, `.tilt` blocks lean towards the pointer, and buttons follow it a little.
  useEffect(() => {
    let leaning: HTMLElement | null = null;
    let pulled: HTMLElement | null = null;
    const follow = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const under = e.target as Element;
      const block = under.closest?.<HTMLElement>(".panel, .sheet, .tile, .next-page") ?? null;
      const button = under.closest?.<HTMLElement>(".btn") ?? null;
      if (leaning && leaning !== block) for (const p of ["--rx", "--ry"]) leaning.style.removeProperty(p);
      if (pulled && pulled !== button) pulled.style.removeProperty("translate");
      leaning = block;
      pulled = button;
      if (block) {
        const box = block.getBoundingClientRect();
        const [x, y] = [e.clientX - box.left, e.clientY - box.top];
        block.style.setProperty("--mx", `${x}px`);
        block.style.setProperty("--my", `${y}px`);
        if (isMoving()) {
          block.style.setProperty("--rx", `${(0.5 - y / box.height) * 7}deg`);
          block.style.setProperty("--ry", `${(x / box.width - 0.5) * 9}deg`);
        }
      }
      if (button && isMoving()) {
        const box = button.getBoundingClientRect();
        button.style.translate = `${(e.clientX - box.left - box.width / 2) * 0.12}px ${(e.clientY - box.top - box.height / 2) * 0.2}px`;
      }
    };
    addEventListener("pointermove", follow, { passive: true });
    return () => removeEventListener("pointermove", follow);
  }, []);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-paper focus:p-4">
        Skip to content
      </a>
      <div aria-hidden="true" className="wash">
        <span />
        <span />
        <span />
      </div>
      <div aria-hidden="true" className="progress" />
      <Nav onSearch={() => search.current?.showModal()} />
      <main id="main" key={path}>
        {project ? <CaseStudy project={project} /> : (PAGES[path] ?? <NotFound />)}
        {page && <NextPage from={page.id} />}
      </main>
      <Footer />
      <CommandMenu dialog={search} />
      <svg id="paint" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path pathLength="1" d="M-20 12L120 4 -20 40 120 34 -20 70 120 66 -20 100 120 98" />
      </svg>
    </>
  );
}
