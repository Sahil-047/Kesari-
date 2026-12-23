"use client";

import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import { STATUS_LABEL, type Piece } from "@/lib/store/catalogue";
import Photo from "./Photo";
import { HeartIcon } from "./icons";

/** Product tile: image (second angle on hover), wishlist heart, name, price, status chip. */
export default function ProductCard({
  piece,
  ratio = "3/4",
  sizes = "(min-width: 1024px) 25vw, 50vw",
  priority,
}: {
  piece: Piece;
  ratio?: "3/4" | "4/5";
  sizes?: string;
  priority?: boolean;
}) {
  const { price, isSaved, toggleWishlist } = useStore();
  const saved = isSaved(piece.slug);
  const second = piece.images[1];

  return (
    <article className="group relative">
      <Link href={`/product/${piece.slug}`} className="block">
        <div className={`relative overflow-hidden bg-champagne ${ratio === "3/4" ? "aspect-[3/4]" : "aspect-[4/5]"}`}>
          <Photo
            src={piece.images[0]}
            alt={piece.name}
            sizes={sizes}
            priority={priority}
            label={piece.name}
            className="transition-[opacity,transform] duration-500 group-hover:scale-[1.02]"
          />
          {second ? (
            <div className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100 max-lg:hidden">
              <Photo src={second} alt="" sizes={sizes} />
            </div>
          ) : null}
          {piece.status ? (
            <span className="chip absolute bottom-3 left-3" data-status={piece.status}>
              {STATUS_LABEL[piece.status]}
            </span>
          ) : null}
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-3">
          <h3 className="font-serif text-[1.15rem] leading-snug text-ink transition-colors group-hover:text-rose">
            {piece.name}
          </h3>
          <p className="shrink-0 text-[0.9rem] text-ink-muted">{price(piece.price)}</p>
        </div>
      </Link>
      <button
        type="button"
        onClick={() => toggleWishlist(piece.slug)}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${piece.name} from wishlist` : `Save ${piece.name} to wishlist`}
        className={`absolute right-1.5 top-1.5 grid h-11 w-11 place-items-center transition-colors ${
          saved ? "text-rose" : "text-ink/70 hover:text-rose"
        }`}
      >
        <span className="grid h-8 w-8 place-items-center rounded-full bg-ivory/85">
          <HeartIcon filled={saved} className="h-[1.1rem] w-[1.1rem]" />
        </span>
      </button>
    </article>
  );
}
