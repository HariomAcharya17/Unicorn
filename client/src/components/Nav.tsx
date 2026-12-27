import { useState } from "react";
import { pages } from "../data";
import { pageIdOf, usePath } from "../lib/router";
import { toggleMotion, toggleNight, useMoving, useNight } from "../lib/settings";
import Link from "./Link";

const icon = { viewBox: "0 0 24 24", className: "size-5", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export default function Nav({ onSearch }: { onSearch: () => void }) {
  const [open, setOpen] = useState(false);
  const current = pageIdOf(usePath());
  const moving = useMoving();
  const night = useNight();

  const links = pages.map((p) => (
    <Link key={p.id} href={p.path} onClick={() => setOpen(false)} aria-current={current === p.id ? "page" : undefined} className="nav-link">
      {p.label}
    </Link>
  ));

  return (
    <header className="sticky top-0 z-40 bg-paper/85 backdrop-blur-md">
      <nav aria-label="Main" className="flex h-16 items-center gap-1 px-5 md:px-10">
        <Link href="/" onClick={() => setOpen(false)} className="mr-auto py-2.5 text-[1.0625rem] font-semibold tracking-tight whitespace-nowrap">
          Charmi Padh
        </Link>
        <div className="mr-3 hidden items-center gap-6 xl:flex">
          {links}
        </div>
        <button type="button" onClick={onSearch} aria-label="Search the site" title="Search (Ctrl or ⌘ K)" className="icon-btn">
          <svg {...icon}>
            <circle cx="11" cy="11" r="6.500" />
            <path d="M16 16l4.500 4.500" />
          </svg>
        </button>
        <button type="button" onClick={toggleMotion} aria-label={moving ? "Pause movement" : "Play movement"} title={moving ? "Pause movement" : "Play movement"} className="icon-btn">
          <svg {...icon}>
            <path d={moving ? "M9 6v12M15 6v12" : "M8 5.500v13l10-6.500z"} />
          </svg>
        </button>
        <button type="button" onClick={toggleNight} aria-label={night ? "Switch to light mode" : "Switch to dark mode"} title={night ? "Light mode" : "Dark mode"} className="icon-btn">
          <svg {...icon}>
            {night ? (
              <>
                <circle cx="12" cy="12" r="4" />
                <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400" />
              </>
            ) : (
              <path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z" />
            )}
          </svg>
        </button>
        <button type="button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)} className="ml-2 min-h-11 cursor-pointer font-semibold xl:hidden">
          {open ? "Close" : "Menu"}
        </button>
      </nav>
      {open && (
        <div id="menu" className="grid grid-cols-2 gap-x-6 gap-y-1 border-t border-line px-5 py-5 text-lg md:px-10 xl:hidden">
          {links}
        </div>
      )}
    </header>
  );
}
