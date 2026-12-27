import { pages } from "../data";
import Link from "./Link";

/** The way on at the end of every page, in the colour of the page it leads to. */
export default function NextPage({ from }: { from: string }) {
  const next = pages[(pages.findIndex((p) => p.id === from) + 1) % pages.length];
  return (
    <nav aria-label="Next page" data-page={next.id} className="mt-20 px-5 md:px-10">
      <Link href={next.path} className="next-page group">
        <span className="text-lg">Next: {next.blurb.charAt(0).toLowerCase() + next.blurb.slice(1)}</span>
        <span className="display go text-[clamp(3rem,9vw,8.5rem)]">{next.label}</span>
      </Link>
    </nav>
  );
}
