"use client";

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import Photo from "@/components/store/Photo";
import { ChevronIcon, CloseIcon } from "@/components/store/icons";

/**
 * Photographs in rows, nothing cropped: a wide one fills its row, upright ones
 * stand in pairs. An upright photo waits for the next upright one; the cover stays first.
 */
function rows(photos: string[], wide: string[]): number[][] {
  const left = photos.map((_, i) => i);
  const out: number[][] = [];
  while (left.length) {
    const i = left.shift()!;
    const j = wide.includes(photos[i]) ? -1 : left.findIndex((n) => !wide.includes(photos[n]));
    out.push(j < 0 ? [i] : [i, ...left.splice(j, 1)]);
  }
  return out;
}

/** A wall of photographs on a computer, a swipe gallery on a phone. Any of them opens full screen. */
export default function Gallery({ images, wide = [], name }: { images: string[]; wide?: string[]; name: string }) {
  // The same photo can be attached twice; it is shown once.
  const unique = [...new Set(images)].slice(0, 8);
  const photos = unique.length ? unique : [""];
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const rail = useRef<HTMLUListElement>(null);

  const frame = (i: number, aspect: string, sizes: string) => (
    <button
      type="button"
      disabled={!photos[i]}
      onClick={() => setOpen(i)}
      aria-label={`${name}, view ${i + 1}: open full screen`}
      className={`group relative block w-full overflow-hidden bg-champagne enabled:cursor-zoom-in focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ivory ${aspect}`}
    >
      <Photo src={photos[i]} alt="" sizes={sizes} priority={i === 0} label={name} className="transition-transform duration-700 ease-out can-hover:group-hover:scale-[1.02]" />
    </button>
  );

  return (
    <>
      <div className="hidden gap-1.5 lg:grid">
        {rows(photos, wide).map((row) =>
          row.length === 2 ? (
            <div key={row[0]} className="grid grid-cols-2 gap-1.5">
              {row.map((i) => (
                <div key={i}>{frame(i, "aspect-[2/3]", "32vw")}</div>
              ))}
            </div>
          ) : (
            <div key={row[0]}>{frame(row[0], wide.includes(photos[row[0]]) ? "aspect-[3/2]" : "aspect-[4/5]", "64vw")}</div>
          ),
        )}
      </div>

      <div className="relative lg:hidden">
        <ul
          ref={rail}
          className="snap-rail !gap-0"
          onScroll={(e) => setActive(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          aria-label={`${name} photographs`}
        >
          {photos.map((src, i) => (
            <li key={src + i} className="w-full">
              {frame(i, "aspect-[3/4]", wide.includes(src) ? "200vw" : "100vw")}
            </li>
          ))}
        </ul>
        {photos.length > 1 ? (
          <div className="absolute inset-x-0 bottom-3 flex justify-center">
            {photos.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => rail.current?.scrollTo({ left: i * rail.current.clientWidth, behavior: "smooth" })}
                aria-label={`Go to view ${i + 1}`}
                aria-current={i === active}
                className="grid h-8 w-7 place-items-center"
              >
                <span className={`block h-1.5 rounded-full shadow-[0_0_4px_rgba(42,33,30,0.5)] transition-all duration-300 ${i === active ? "w-5 bg-ivory" : "w-1.5 bg-ivory/70"}`} />
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {open !== null ? <Viewer photos={photos} name={name} at={open} onMove={setOpen} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

const ROUND = "grid h-12 w-12 place-items-center rounded-full bg-ivory text-burgundy transition-colors duration-300 hover:bg-burgundy hover:text-ivory";

/** One photograph, whole, on the full screen. A click goes close up and the mouse moves around in it. */
function Viewer({ photos, name, at, onMove, onClose }: { photos: string[]; name: string; at: number; onMove: (i: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  const go = (step: number) => {
    setZoom(null);
    onMove((at + step + photos.length) % photos.length);
  };
  const point = (e: MouseEvent | PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
  };

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onKeyDown={(e) => (e.key === "ArrowRight" ? go(1) : e.key === "ArrowLeft" ? go(-1) : undefined)}
      aria-label={`${name} photographs`}
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-champagne p-0 text-ink"
    >
      <div
        className={`absolute inset-0 transition-transform duration-500 ease-out motion-reduce:transition-none ${zoom ? "cursor-zoom-out" : "cursor-zoom-in"}`}
        style={zoom ? { transform: "scale(2.4)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
        onClick={(e) => setZoom(zoom ? null : point(e))}
        onPointerMove={(e) => zoom && e.pointerType === "mouse" && setZoom(point(e))}
      >
        <Photo src={photos[at]} alt={`${name}, view ${at + 1}`} sizes="200vw" className="!bg-transparent !object-contain" />
      </div>
      <button type="button" onClick={onClose} aria-label="Close" className={`absolute right-3 top-3 lg:right-5 lg:top-5 ${ROUND}`}>
        <CloseIcon />
      </button>
      {photos.length > 1 ? (
        <div className="absolute inset-x-0 bottom-5 flex items-center justify-center gap-3">
          <button type="button" onClick={() => go(-1)} aria-label="Previous photograph" className={ROUND}>
            <ChevronIcon className="h-5 w-5 rotate-180" />
          </button>
          <p aria-live="polite" className="min-w-16 rounded-full bg-ivory px-4 py-1.5 text-center text-[0.9375rem] tabular-nums">
            {at + 1} of {photos.length}
          </p>
          <button type="button" onClick={() => go(1)} aria-label="Next photograph" className={ROUND}>
            <ChevronIcon className="h-5 w-5" />
          </button>
        </div>
      ) : null}
    </dialog>
  );
}
