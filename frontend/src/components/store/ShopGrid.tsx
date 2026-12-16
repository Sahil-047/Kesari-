"use client";

import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import { STATUS_LABEL, type Piece } from "@/lib/store/catalogue";
import Photo from "./Photo";
import { HeartIcon } from "./icons";

/**
 * How many pieces sit on each desktop row: four, then three, repeating.
 * The last rows shift so no piece is ever left alone beside an empty space.
 * Every tile stays upright: garments are photographed head to hem.
 */
function rowSizes(count: number): number[] {
  const rows: number[] = [];
  for (let left = count, next = 4; left > 0; next = next === 4 ? 3 : 4) {
    let size = Math.min(next, left);
    if (left - size === 1) size = next === 4 ? 3 : left;
    rows.push(size);
    left -= size;
  }
  return rows;
}

/*
 * `sizes` is wider than the tile where a tall crop is cut from a landscape
 * photograph: the browser needs the full height, not just the visible width.
 */
const DESKTOP: Record<number, { tile: string; width: string }> = {
  1: { tile: "lg:col-span-12 lg:aspect-[4/5]", width: "94vw" },
  2: { tile: "lg:col-span-6 lg:aspect-[4/5]", width: "94vw" },
  3: { tile: "lg:col-span-4 lg:aspect-[3/4]", width: "66vw" },
  4: { tile: "lg:col-span-3 lg:aspect-[2/3]", width: "56vw" },
};

/** Edge-to-edge wall of photographs with a quiet line of type under each. */
export default function ShopGrid({ pieces }: { pieces: Piece[] }) {
  const desktop = rowSizes(pieces.length).flatMap((size) => Array<number>(size).fill(size));
  return (
    <ul className="grid grid-cols-2 gap-x-1.5 gap-y-8 px-1.5 lg:grid-cols-12 lg:gap-y-10">
      {pieces.map((piece, i) => {
        // Phone: one wide piece, then a pair. A leftover half becomes a wide one.
        const wide = i % 3 === 0 || (i % 3 === 1 && i === pieces.length - 1);
        // Tablet: plain pairs, and an odd last piece takes the full row.
        const lone = i === pieces.length - 1 && i % 2 === 0;
        const { tile, width } = DESKTOP[desktop[i]];
        const [span, aspect] = tile.split(" ");
        return (
          <li key={piece.slug} className={`${wide ? "col-span-2" : ""} ${lone ? "sm:col-span-2" : "sm:col-span-1"} ${span}`}>
            <ShopTile
              piece={piece}
              aspect={`${wide ? "aspect-[4/5]" : "aspect-[2/3]"} ${lone ? "sm:aspect-square" : "sm:aspect-[2/3]"} ${aspect}`}
              sizes={`(min-width: 1024px) ${width}, ${wide ? "120vw" : "112vw"}`}
              priority={i < 4}
              pair={desktop[i] === 1}
            />
          </li>
        );
      })}
    </ul>
  );
}

function ShopTile({
  piece,
  aspect,
  sizes,
  priority,
  pair,
}: {
  piece: Piece;
  aspect: string;
  sizes: string;
  priority: boolean;
  /** Alone on its row: the second photograph stands beside the first on desktop. */
  pair: boolean;
}) {
  const { price, isSaved, toggleWishlist } = useStore();
  const saved = isSaved(piece.slug);
  // The same photo can be attached twice; the hover view must be a different one.
  const second = piece.images.find((src) => src !== piece.images[0]);

  return (
    <article className="group relative">
      <Link href={`/product/${piece.slug}`} className="block">
        <div className={pair ? "grid gap-1.5 lg:grid-cols-2" : ""}>
          <div className={`relative overflow-hidden bg-champagne ${aspect}`}>
            <Photo
              src={piece.images[0]}
              alt={piece.name}
              sizes={sizes}
              priority={priority}
              label={piece.name}
              className="transition-transform duration-700 ease-out can-hover:group-hover:scale-[1.025]"
            />
            {second && !pair ? (
              <div className="absolute inset-0 hidden opacity-0 transition-opacity duration-700 ease-out can-hover:block can-hover:group-hover:opacity-100">
                <Photo src={second} alt="" sizes={sizes} />
              </div>
            ) : null}
          </div>
          {second && pair ? (
            <div className={`relative overflow-hidden bg-champagne max-lg:hidden ${aspect}`}>
              <Photo src={second} alt="" sizes={sizes} />
            </div>
          ) : null}
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 px-2.5 pt-3 text-[0.9375rem] leading-6 lg:px-3.5">
          <h2 className="text-ink">{piece.name}</h2>
          <p className="text-ink tabular-nums">{price(piece.price)}</p>
          <p className={`w-full text-[0.8125rem] ${piece.status === "ready" ? "text-burgundy" : "text-ink-muted"}`}>
            {STATUS_LABEL[piece.status]}
          </p>
        </div>
      </Link>
      <button
        type="button"
        onClick={() => toggleWishlist(piece.slug)}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${piece.name} from wishlist` : `Save ${piece.name} to wishlist`}
        className={`absolute right-1 top-1 grid h-11 w-11 place-items-center text-ivory transition-opacity duration-300 [filter:drop-shadow(0_0_3px_rgba(42,33,30,0.75))] focus-visible:opacity-100 ${
          saved ? "" : "can-hover:opacity-0 can-hover:group-hover:opacity-100"
        }`}
      >
        <HeartIcon filled={saved} className="h-[1.35rem] w-[1.35rem]" />
      </button>
    </article>
  );
}
