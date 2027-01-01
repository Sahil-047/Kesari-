"use client";

import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import AvailabilityLabel from "./AvailabilityLabel";
import type { Piece } from "@/lib/store/catalogue";
import Photo from "./Photo";
import Price from "./Price";
import { HeartIcon } from "./icons";

export default function ProductCard({
  piece,
  aspect = "aspect-[2/3] lg:aspect-[3/4]",
  sizes = "(min-width: 1024px) 25vw, 50vw",
  priority,
  onNavigate,
  edge,
}: {
  piece: Piece;
  aspect?: string;
  sizes?: string;
  priority?: boolean;
  onNavigate?: () => void;
  /** The photo touches its neighbours, so on a phone the words stand in from its sides. */
  edge?: boolean;
}) {
  const { isSaved, toggleWishlist } = useStore();
  const saved = isSaved(piece.slug);
  // The same photo can be attached twice; the hover view must be a different one.
  const second = piece.images.find((src) => src !== piece.images[0]);

  return (
    <article className="group relative">
      <div className={`relative overflow-hidden bg-champagne ${aspect}`}>
        <Photo
          src={piece.images[0]}
          alt=""
          sizes={sizes}
          priority={priority}
          label={piece.name}
          className="transition-transform duration-700 ease-out can-hover:group-hover:scale-[1.025]"
        />
        {second ? (
          <div className="absolute inset-0 hidden opacity-0 transition-opacity duration-700 ease-out can-hover:block can-hover:group-hover:opacity-100">
            <Photo src={second} alt="" sizes={sizes} />
          </div>
        ) : null}
      </div>
      <div className={edge ? "px-3 lg:px-3.5" : "lg:px-3.5"}>
        <div className="flex h-8 items-center justify-between lg:h-0">
          <span className="text-fine font-semibold tracking-wide text-gold-deep lg:hidden">Kesari</span>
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
          className="block text-body leading-[max(1.5rem,1.3em)] text-ink after:absolute after:inset-0 lg:pt-3 "
        >
          <h2 className="piece-name truncate text-body leading-[max(1.5rem,1.3em)]" title={piece.name}>{piece.name}</h2>
          <Price now={piece.price} was={piece.was} className="mt-1 text-body leading-[max(1.5rem,1.3em)]" />
          <AvailabilityLabel status={piece.status} />
        </Link>
      </div>
    </article>
  );
}
