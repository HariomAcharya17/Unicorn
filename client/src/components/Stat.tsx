import { useEffect, useRef } from "react";
import type { Metric } from "../data";
import { isMoving } from "../lib/settings";

/** A number that counts up the first time it is seen. */
export default function Stat({ value, digits = 0, prefix = "", suffix = "", label }: Metric) {
  const ref = useRef<HTMLSpanElement>(null);
  const show = (n: number) => `${prefix}${n.toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits })}${suffix}`;
  const final = show(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || !isMoving()) return;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const begin = performance.now();
      const tick = (now: number) => {
        const k = Math.min(1, (now - begin) / 1300);
        const n = value * (1 - (1 - k) ** 4);
        el.textContent = k < 1 ? `${prefix}${n.toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits })}${suffix}` : final;
        if (k < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      el.textContent = final;
    };
  }, [value, digits, prefix, suffix, final]);

  return (
    <div>
      <dd className="display text-[clamp(2.200rem,4.500vw,3.600rem)] leading-none text-accent">
        <span ref={ref}>{final}</span>
      </dd>
      <dt className="mt-2 max-w-[17rem] text-muted">{label}</dt>
    </div>
  );
}
