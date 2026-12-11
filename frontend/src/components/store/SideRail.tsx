"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronIcon } from "./icons";

/**
 * A row that scrolls sideways without a scroll bar: swipe or trackpad, plus
 * arrows on desktop, since a mouse has no other way along the row.
 */
export default function SideRail({ label, className = "", children }: { label: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    el.addEventListener("scroll", update, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, []);

  const go = (direction: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: direction * el.clientWidth * 0.75, behavior: reduced ? "auto" : "smooth" });
  };

  const arrow = "absolute top-[42%] z-10 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-ivory text-burgundy shadow-md transition-colors hover:bg-burgundy hover:text-ivory lg:grid";
  return (
    <div className="relative mx-auto max-w-[1600px]">
      <ul ref={ref} aria-label={label} className={`snap-rail scroll-px-[var(--gutter)] px-[var(--gutter)] ${className}`}>
        {children}
      </ul>
      {!edge.start && (
        <button type="button" onClick={() => go(-1)} aria-label="Previous" className={`${arrow} left-4`}>
          <ChevronIcon className="h-5 w-5 rotate-180" />
        </button>
      )}
      {!edge.end && (
        <button type="button" onClick={() => go(1)} aria-label="Next" className={`${arrow} right-4`}>
          <ChevronIcon className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}
