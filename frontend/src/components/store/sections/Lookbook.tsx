"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Photo from "@/components/store/Photo";
import { CloseIcon } from "@/components/store/icons";
import { useCatalogue } from "@/context/CatalogueContext";
import { useStore } from "@/context/StoreContext";
import { mediaUrl, str, type Section } from "@/lib/cms/sections";
import type { Piece } from "@/lib/store/catalogue";
import { SHOP } from "@/lib/store/shopFont";
import { QUIET, SOLID, TITLE } from "./look";

const RATIO: Record<string, string> = {
  "3/4": "aspect-[3/4]",
  "4/5": "aspect-[4/5]",
  "2/3": "aspect-[2/3]",
  "1/1": "aspect-square",
};

type Frame = { id: string; image: string; ratio: string; piece?: Piece; x: number; y: number };

/**
 * 10 · Masonry of campaign frames with a product hotspot each.
 * Desktop: masonry, hotspot opens a card. Mobile: 2-column grid, tap to open.
 */
export default function Lookbook({ s }: { s: Section }) {
  const cat = useCatalogue();
  const { price } = useStore();
  const [active, setActive] = useState<Frame | null>(null);
  const frames: Frame[] = s.blocks
    .map((b) => ({
      id: b.id,
      image: mediaUrl(b.settings, "image"),
      ratio: str(b.settings, "ratio", "3/4"),
      piece: cat.piece(str(b.settings, "product")),
      x: Number(b.settings.x) || 50,
      y: Number(b.settings.y) || 50,
    }))
    // A frame without a photo stays, showing its product's name.
    .filter((f) => f.image || f.piece);
  if (!frames.length) return null;

  return (
    <section id="lookbook" className={`${SHOP} scroll-mt-24 pb-20 lg:pb-28`} aria-labelledby={`${s.id}-t`}>
      <div className="px-4 pb-8 text-center lg:pb-10">
        {str(s.settings, "eyebrow") ? <p className="mb-2 text-[0.9375rem] text-ink-muted">{str(s.settings, "eyebrow")}</p> : null}
        <h2 id={`${s.id}-t`} className={TITLE}>
          {str(s.settings, "title", "Shop the look")}
        </h2>
      </div>
      <div className="px-1.5">
        <ul className="grid grid-cols-2 gap-1.5 lg:block lg:columns-4 lg:gap-1.5">
          {frames.map((f, i) => (
            <li key={f.id} className="lg:mb-1.5 lg:break-inside-avoid">
              <figure className={`group relative overflow-hidden bg-champagne max-lg:aspect-[3/4] ${RATIO[f.ratio] ?? RATIO["3/4"]}`}>
                <button type="button" className="absolute inset-0 z-0 cursor-zoom-in" onClick={() => setActive(f)} aria-label={`Open look ${i + 1}${f.piece ? `: ${f.piece.name}` : ""}`}>
                  <Photo src={f.image} alt="" label={f.piece?.name} sizes="(min-width: 1024px) 25vw, 50vw" className="transition-transform duration-500 group-hover:scale-[1.02]" />
                </button>
                {f.piece ? (
                  <div className="group/hs absolute z-10 max-lg:hidden" style={{ left: `${f.x}%`, top: `${f.y}%` }}>
                    <Link href={`/product/${f.piece.slug}`} className="relative -ml-4 -mt-4 grid h-8 w-8 place-items-center" aria-label={`${f.piece.name}, ${price(f.piece.price)}`}>
                      <span className="absolute h-8 w-8 animate-ping rounded-full bg-ivory/40 motion-reduce:hidden" />
                      <span className="h-3.5 w-3.5 rounded-full border-2 border-ivory bg-burgundy" />
                    </Link>
                    <div className="pointer-events-none absolute left-5 top-0 w-48 -translate-y-1/2 bg-ivory p-3 opacity-0 shadow-lg transition-opacity duration-300 group-hover/hs:opacity-100 group-focus-within/hs:opacity-100">
                      <p className="text-[1rem] leading-tight text-burgundy">{f.piece.name}</p>
                      <p className="text-sm text-ink-muted">{price(f.piece.price)}</p>
                    </div>
                  </div>
                ) : null}
              </figure>
            </li>
          ))}
        </ul>
        {cat.collections.length ? (
          <p className="mt-8 text-center">
            <Link href="/collections" className={QUIET}>
              All collections
            </Link>
          </p>
        ) : null}
      </div>
      {active ? <LookDialog frame={active} onClose={() => setActive(null)} /> : null}
    </section>
  );
}

function LookDialog({ frame, onClose }: { frame: Frame; onClose: () => void }) {
  const { price } = useStore();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label="Shop the look"
      className={`${SHOP} m-auto max-h-[92svh] w-[min(92vw,960px)] overflow-y-auto bg-ivory p-0 text-ink backdrop:bg-ink/60`}
    >
      <div className="grid md:grid-cols-[1.1fr_1fr]">
        <div className="relative aspect-[3/4]">
          <Photo src={frame.image} alt="" sizes="(min-width: 768px) 50vw, 92vw" label={frame.piece?.name} />
        </div>
        <div className="flex flex-col p-6 md:p-10">
          <div className="flex items-start justify-between">
            <p className="text-[0.9375rem] text-ink-muted">Shop the look</p>
            <button type="button" onClick={onClose} className="-mr-3 -mt-3 grid h-11 w-11 place-items-center hover:text-rose" aria-label="Close">
              <CloseIcon />
            </button>
          </div>
          {frame.piece ? (
            <div className="py-5">
              <p className="text-[2rem] font-light leading-tight tracking-[-0.02em] text-burgundy">{frame.piece.name}</p>
              <p className="mt-1 text-ink-muted">{price(frame.piece.price)}</p>
              <p className="mt-3 line-clamp-3 text-[0.95rem] text-ink-muted">{frame.piece.description}</p>
              <Link href={`/product/${frame.piece.slug}`} className={`mt-6 ${SOLID}`}>
                Shop the look
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </dialog>
  );
}
