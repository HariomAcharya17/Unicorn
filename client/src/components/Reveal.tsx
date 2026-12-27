import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

interface Props {
  /** Which entrance to use; see "Scroll effects" in index.css. */
  fx: "brush" | "stack" | "left" | "right" | "melt" | "swing" | "snap" | "fold";
  as?: "div" | "li";
  /** Milliseconds. */
  delay?: number;
  className?: string;
  children: ReactNode;
}

/** Appears as it scrolls into view and leaves again when it scrolls out. The outer box never moves, so it can be measured. */
export default function Reveal({ fx, as: Tag = "div", delay = 0, className = "", children }: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      el.dataset.seen = entry.isIntersecting ? "in" : entry.boundingClientRect.top < 0 ? "above" : "below";
    }, { rootMargin: "-7% 0px -9% 0px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag ref={ref as never} data-seen="below" className={`reveal ${className}`}>
      <div className={`fx fx-${fx} h-full`} style={{ transitionDelay: `${delay}ms` }}>
        {children}
      </div>
    </Tag>
  );
}
