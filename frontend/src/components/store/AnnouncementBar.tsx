"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSite } from "@/context/CatalogueContext";
import { useStore } from "@/context/StoreContext";
import { NAV_TYPE } from "@/lib/store/shopFont";

/**
 * 1 · Slim ivory-on-burgundy bar; rotates the CMS messages (Pages → Navbar,
 * footer and fonts) plus the visitor's shipping country (swipe on mobile).
 */
export default function AnnouncementBar() {
  const { region } = useStore();
  const { announcements, strip } = useSite();

  const messages: { text: string; href?: string }[] = [
    ...announcements,
    ...(strip.country ? [{ text: `Shipping to ${region.country} · prices in ${region.currency}`, href: "#country" }] : []),
  ];

  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const rail = useRef<HTMLDivElement>(null);
  const settle = useRef<number | undefined>(undefined);
  const resume = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      window.clearTimeout(settle.current);
      window.clearTimeout(resume.current);
    },
    [],
  );

  useEffect(() => {
    if (paused || messages.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setI((n) => (n + 1) % messages.length), 5000);
    return () => window.clearInterval(t);
  }, [paused, messages.length]);

  // Keep the mobile swipe rail in step with the rotation.
  useEffect(() => {
    const el = rail.current;
    if (el && el.clientWidth) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  }, [i]);

  if (!strip.shown) return null;
  return (
    <div
      className={`${NAV_TYPE} site-strip relative z-50 bg-burgundy text-ivory`}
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
          // Sync from the rail only once scrolling settles. Reading it mid-way fought the
          // smooth auto-rotation (half-way positions snapped the index back), so the bar
          // jittered or never advanced.
          const el = e.currentTarget;
          window.clearTimeout(settle.current);
          settle.current = window.setTimeout(() => {
            if (el.clientWidth) setI(Math.round(el.scrollLeft / el.clientWidth));
          }, 150);
        }}
        onTouchStart={() => {
          window.clearTimeout(resume.current);
          setPaused(true);
        }}
        // Touch has no "leave": resume rotation a little after the finger lifts.
        onTouchEnd={() => {
          window.clearTimeout(resume.current);
          resume.current = window.setTimeout(() => setPaused(false), 6000);
        }}
      >
        {messages.map((m, n) => (
          <p
            key={n}
            aria-hidden={n !== i}
            className="flex h-full w-full items-center justify-center px-4 text-center text-fine"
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
