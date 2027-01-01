"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Photo from "@/components/store/Photo";
import Price from "@/components/store/Price";
import { CloseIcon } from "@/components/store/icons";
import { useCatalogue } from "@/context/CatalogueContext";
import { useStore } from "@/context/StoreContext";
import { mediaUrl, str, type Section } from "@/lib/cms/sections";
import type { Piece } from "@/lib/store/catalogue";
import { safeHref } from "@/lib/store/navigation";
import { SHOP } from "@/lib/store/shopFont";
import { DESKTOP, rowOf } from "@/lib/store/rows";
import { QUIET, SOLID, TITLE } from "./look";

type Frame = { id: string; image: string; piece?: Piece; x: number; y: number };

/**
 * Shop the look: outfit photographs edge to edge, as on the shop's wall, each with its piece
 * and price under it. A dot on the photo names the piece; the photo opens the look large.
 */
export default function Lookbook({ s }: { s: Section }) {
  const cat = useCatalogue();
  const { price } = useStore();
  const [active, setActive] = useState<Frame | null>(null);
  const frames: Frame[] = s.blocks
    .map((b) => ({
      id: b.id,
      image: mediaUrl(b.settings, "image"),
      piece: cat.piece(str(b.settings, "product")),
      x: Number(b.settings.x) || 50,
      y: Number(b.settings.y) || 50,
    }))
    // A frame without a photo stays, showing its product's name.
    .filter((f) => f.image || f.piece);
  if (!frames.length) return null;
  const rows = rowOf(frames.length);
  const eyebrow = str(s.settings, "eyebrow");
  const link = str(s.settings, "linkLabel", "See all collections").trim();

  return (
    <section id="lookbook" className={`${SHOP} scroll-mt-24 pb-20 lg:pb-28`} aria-labelledby={`${s.id}-t`}>
      <div className="section-head section-words px-4 pb-8 text-center lg:pb-10">
        {eyebrow ? <p className="small-line mb-2 text-ui text-ink-muted">{eyebrow}</p> : null}
        <h2 id={`${s.id}-t`} className={TITLE}>
          {str(s.settings, "title", "Shop the look")}
        </h2>
      </div>
      <ul className="section-grid grid grid-cols-2 gap-y-8 lg:grid-cols-12 lg:gap-y-10">
        {frames.map((f, i) => {
          const { tile, width } = DESKTOP[rows[i]];
          const [span, aspect] = tile.split(" ");
          const lone = i === frames.length - 1 && i % 2 === 0;
          return (
            <li key={f.id} className={`${lone ? "col-span-2" : ""} ${span}`}>
              <figure className={`group relative overflow-hidden bg-champagne ${lone ? "aspect-[4/5]" : "aspect-[2/3]"} ${aspect}`}>
                <button
                  type="button"
                  className="absolute inset-0 z-0 cursor-zoom-in"
                  onClick={() => setActive(f)}
                  aria-label={`Open look ${i + 1}${f.piece ? `: ${f.piece.name}` : ""}`}
                >
                  <Photo
                    src={f.image}
                    alt=""
                    label={f.piece?.name}
                    sizes={`(min-width: 1024px) ${width}, ${lone ? "120vw" : "80vw"}`}
                    className="transition-transform duration-700 ease-out can-hover:group-hover:scale-[1.025]"
                  />
                </button>
                {f.piece ? (
                  <div className="group/hs absolute z-10 max-lg:hidden" style={{ left: `${f.x}%`, top: `${f.y}%` }}>
                    <Link href={`/product/${f.piece.slug}`} className="relative -ml-5 -mt-5 grid h-10 w-10 place-items-center" aria-label={`${f.piece.name}, ${price(f.piece.price)}`}>
                      <span className="absolute h-8 w-8 animate-ping rounded-full bg-ivory/40 motion-reduce:hidden" />
                      <span className="h-3.5 w-3.5 rounded-full bg-ivory shadow-[0_0_0_4px_rgba(251,247,238,0.35)] transition-transform duration-300 group-hover/hs:scale-125" />
                    </Link>
                    <div className="section-own pointer-events-none absolute left-6 top-0 w-52 -translate-y-1/2 translate-x-1 bg-ivory px-4 py-3 opacity-0 transition duration-300 group-hover/hs:translate-x-0 group-hover/hs:opacity-100 group-focus-within/hs:translate-x-0 group-focus-within/hs:opacity-100">
                      <p className="piece-name text-ui leading-tight text-ink">{f.piece.name}</p>
                      <Price now={f.piece.price} was={f.piece.was} className="mt-0.5 text-meta text-ink-muted" />
                    </div>
                  </div>
                ) : null}
              </figure>
              {f.piece ? (
                <Link
                  href={`/product/${f.piece.slug}`}
                  className="flex flex-wrap items-baseline justify-between gap-x-4 px-3 pt-3 text-ui leading-[max(1.5rem,1.3em)] text-ink transition-colors duration-300 hover:text-burgundy lg:px-3.5"
                >
                  <span className="piece-name text-ui leading-[max(1.5rem,1.3em)]">{f.piece.name}</span>
                  <Price now={f.piece.price} was={f.piece.was} className="text-ui leading-[max(1.5rem,1.3em)]" />
                </Link>
              ) : null}
            </li>
          );
        })}
      </ul>
      {cat.collections.length && link ? (
        <p className="mt-10 text-center lg:mt-12">
          <Link href={safeHref(str(s.settings, "linkHref")) || "/collections"} className={QUIET}>
            {link}
          </Link>
        </p>
      ) : null}
      {active ? <LookDialog frame={active} onClose={() => setActive(null)} /> : null}
    </section>
  );
}

function LookDialog({ frame, onClose }: { frame: Frame; onClose: () => void }) {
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
      className={`${SHOP} section-own m-auto max-h-[92svh] w-[min(92vw,960px)] overflow-y-auto bg-ivory p-0 text-ink backdrop:bg-ink/60`}
    >
      <div className="grid md:grid-cols-[1.1fr_1fr]">
        <div className="relative aspect-[3/4]">
          <Photo src={frame.image} alt="" sizes="(min-width: 768px) 50vw, 92vw" label={frame.piece?.name} />
        </div>
        <div className="flex flex-col p-6 md:p-10">
          <div className="flex items-start justify-between">
            <p className="text-ui text-ink-muted">Shop the look</p>
            <button type="button" onClick={onClose} className="-mr-3 -mt-3 grid h-11 w-11 place-items-center hover:text-rose" aria-label="Close">
              <CloseIcon />
            </button>
          </div>
          {frame.piece ? (
            <div className="py-5">
              <p className="piece-name text-h3 font-medium leading-tight tracking-[-0.02em] text-burgundy">{frame.piece.name}</p>
              <Price now={frame.piece.price} was={frame.piece.was} className="mt-1 text-body text-ink-muted" />
              <p className="mt-3 line-clamp-3 text-ui text-ink-muted">{frame.piece.description}</p>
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
