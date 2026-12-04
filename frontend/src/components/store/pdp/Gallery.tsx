"use client";

import { useRef, useState, type PointerEvent } from "react";
import Photo from "@/components/store/Photo";

/**
 * 1 · Thumbnails (5–8 angles) · 2 · Large image with zoom on hover.
 * Mobile: swipe gallery of 4:5 frames (pinch zoom is the browser's own).
 */
export default function Gallery({ images, name }: { images: string[]; name: string }) {
  const photos = images.length ? images.slice(0, 8) : [""];
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const rail = useRef<HTMLUListElement>(null);

  // Hover zoom follows a mouse only: a tap on a touch laptop or iPad used to
  // leave the photo stuck at 2x, because touch never sends a "leave".
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };

  const goTo = (i: number) => {
    const el = rail.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  return (
    <div>
      {/* Desktop */}
      <div className="hidden gap-4 lg:grid lg:grid-cols-[5.5rem_1fr]">
        <ul className="no-scrollbar flex max-h-[calc(100svh-var(--header-h)-3rem)] flex-col gap-3 overflow-y-auto" aria-label="Views">
          {photos.map((src, i) => (
            <li key={src + i}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`View ${i + 1} of ${photos.length}`}
                aria-current={i === active}
                className={`relative block aspect-[3/4] w-full overflow-hidden border transition-colors ${
                  i === active ? "border-burgundy" : "border-transparent opacity-70 hover:opacity-100"
                }`}
              >
                <Photo src={src} alt="" sizes="88px" />
              </button>
            </li>
          ))}
        </ul>
        <div
          className="relative aspect-[4/5] cursor-zoom-in overflow-hidden bg-champagne"
          onPointerMove={onMove}
          onPointerLeave={() => setZoom(null)}
          onPointerCancel={() => setZoom(null)}
        >
          <div
            className="absolute inset-0 transition-transform duration-300 ease-out"
            style={
              zoom
                ? { transform: "scale(2)", transformOrigin: `${zoom.x}% ${zoom.y}%` }
                : { transform: "scale(1)" }
            }
          >
            <Photo src={photos[active]} alt={`${name}, view ${active + 1}`} sizes="50vw" priority label={name} />
          </div>
        </div>
      </div>

      {/* Mobile: swipe gallery */}
      <div className="relative -mx-[var(--gutter)] lg:hidden">
        <ul
          ref={rail}
          className="snap-rail !gap-0"
          onScroll={(e) => {
            const el = e.currentTarget;
            setActive(Math.round(el.scrollLeft / el.clientWidth));
          }}
          aria-label={`${name} photographs`}
        >
          {photos.map((src, i) => (
            <li key={src + i} className="relative aspect-[4/5] w-full">
              <Photo src={src} alt={`${name}, view ${i + 1}`} sizes="100vw" priority={i === 0} label={name} />
            </li>
          ))}
        </ul>
        {photos.length > 1 ? (
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1">
            {photos.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Go to view ${i + 1}`}
                className="grid h-6 w-6 place-items-center"
              >
                <span className={`block h-1.5 rounded-full transition-all ${i === active ? "w-5 bg-ivory" : "w-1.5 bg-ivory/60"}`} />
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
