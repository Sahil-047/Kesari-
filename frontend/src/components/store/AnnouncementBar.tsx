"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSite } from "@/context/CatalogueContext";
import { useStore } from "@/context/StoreContext";

/**
 * 1 · Slim ivory-on-burgundy bar; rotates the CMS messages (Pages → Site
 * settings) plus the visitor's shipping country (swipe on mobile).
 */
export default function AnnouncementBar() {
  const { region } = useStore();
  const { announcements } = useSite();

  const messages: { text: string; href?: string }[] = [
    ...announcements,
    { text: `Shipping to ${region.country} · prices in ${region.currency}`, href: "#country" },
  ];

  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const rail = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setI((n) => (n + 1) % messages.length), 5000);
    return () => window.clearInterval(t);
  }, [paused, messages.length]);

  // Keep the mobile swipe rail in step with the rotation.
  useEffect(() => {
    const el = rail.current;
    if (el && el.clientWidth) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  }, [i]);

  return (
    <div
      className="relative z-50 bg-burgundy text-ivory"
      style={{ height: "var(--announce-h)" }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      role="region"
      aria-label="Announcements"
    >
      <div
        ref={rail}
        className="snap-rail h-full !gap-0"
        onScroll={(e) => {
          const el = e.currentTarget;
          const n = Math.round(el.scrollLeft / el.clientWidth);
          if (n !== i) setI(n);
        }}
        onTouchStart={() => setPaused(true)}
      >
        {messages.map((m, n) => (
          <p
            key={n}
            aria-hidden={n !== i}
            className="flex h-full w-full items-center justify-center px-4 text-center text-[0.72rem] font-semibold uppercase tracking-[0.18em]"
          >
            {m.href ? (
              m.href === "#country" ? (
                <a href="#country" tabIndex={n === i ? 0 : -1} className="hover:text-champagne">
                  {m.text}
                </a>
              ) : (
                <Link href={m.href} tabIndex={n === i ? 0 : -1} className="hover:text-champagne">
                  {m.text} <span aria-hidden>→</span>
                </Link>
              )
            ) : (
              m.text
            )}
          </p>
        ))}
      </div>
    </div>
  );
}
