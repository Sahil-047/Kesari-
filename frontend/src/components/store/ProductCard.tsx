"use client";

import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import AvailabilityLabel from "./AvailabilityLabel";
import type { Piece } from "@/lib/store/catalogue";
import Photo from "./Photo";
import { HeartIcon } from "./icons";

export default function ProductCard({
  piece,
  aspect = "aspect-[2/3] lg:aspect-[3/4]",
  sizes = "(min-width: 1024px) 25vw, 50vw",
  priority,
  pair = false,
  onNavigate,
}: {
  piece: Piece;
  aspect?: string;
  sizes?: string;
  priority?: boolean;
  /** Alone on its row: the second photograph stands beside the first on desktop. */
  pair?: boolean;
  onNavigate?: () => void;
}) {
  const { price, isSaved, toggleWishlist } = useStore();
  const saved = isSaved(piece.slug);
  // The same photo can be attached twice; the hover view must be a different one.
  const second = piece.images.find((src) => src !== piece.images[0]);

  return (
    <article className="group relative">
      <div className={pair ? "grid gap-1.5 lg:grid-cols-2" : ""}>
        <div className={`relative overflow-hidden bg-champagne ${aspect}`}>
          <Photo
            src={piece.images[0]}
            alt=""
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
      <div className="lg:px-3.5">
        <div className="flex h-8 items-center justify-between lg:h-0">
          <span className="text-xs font-semibold tracking-wide text-gold-deep lg:hidden">Kesari</span>
          <button
            type="button"
            onClick={() => toggleWishlist(piece.slug)}
            aria-pressed={saved}
            aria-label={saved ? `Remove ${piece.name} from wishlist` : `Save ${piece.name} to wishlist`}
            className={`relative z-10 grid h-11 w-11 place-items-center max-lg:justify-items-end lg:absolute lg:right-1 lg:top-1 lg:text-ivory lg:[filter:drop-shadow(0_0_3px_rgba(42,33,30,0.75))] ${
              saved ? "text-rose" : "text-ink lg:can-hover:opacity-0 lg:can-hover:group-hover:opacity-100 lg:focus-visible:opacity-100"
            }`}
          >
            <HeartIcon filled={saved} className="h-[1.35rem] w-[1.35rem]" />
          </button>
        </div>
        <Link
          href={`/product/${piece.slug}`}
          onClick={onNavigate}
          className="block text-base leading-6 text-ink after:absolute after:inset-0 lg:pt-3 lg:text-[0.9375rem]"
        >
          <h2 className="truncate" title={piece.name}>{piece.name}</h2>
          <p className="mt-1 tabular-nums">{price(piece.price)}</p>
          <AvailabilityLabel status={piece.status} />
        </Link>
      </div>
    </article>
  );
}
