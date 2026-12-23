import type { Piece } from "@/lib/store/catalogue";
import ProductCard from "./ProductCard";
import { DESKTOP, rowOf } from "@/lib/store/rows";

/** Two equal columns on mobile, editorial rows on desktop. */
export default function ShopGrid({ pieces }: { pieces: Piece[] }) {
  const desktop = rowOf(pieces.length);
  return (
    <ul className="grid grid-cols-2 gap-x-2 gap-y-12 px-4 lg:gap-x-1.5 lg:px-1.5 lg:grid-cols-12 lg:gap-y-10">
      {pieces.map((piece, i) => {
        const { tile, width } = DESKTOP[desktop[i]];
        const [span, aspect] = tile.split(" ");
        return (
          <li key={piece.slug} className={`min-w-0 ${span}`}>
            <ProductCard
              piece={piece}
              aspect={`aspect-[2/3] ${aspect}`}
              sizes={`(min-width: 1024px) ${width}, 50vw`}
              priority={i < 4}
              pair={desktop[i] === 1}
            />
          </li>
        );
      })}
    </ul>
  );
}
