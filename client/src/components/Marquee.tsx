import { tools } from "../data";

const ITEMS = tools.flatMap((t) => t.items);

/** Her tools in one slow line across the page. It rests under the pointer. */
export default function Marquee() {
  return (
    <div className="marquee">
      <ul>
        {ITEMS.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <ul aria-hidden="true">
        {ITEMS.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}
