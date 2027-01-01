import type { Piece } from "@/lib/store/catalogue";
import ProductCard from "./ProductCard";

/** Equal cards: two to a row on mobile, four on desktop. A short last row starts from the left; `centred` puts fewer than four in the middle, `edge` lets the photos meet, side to side and at the screen. */
export default function ShopGrid({ pieces, centred, edge }: { pieces: Piece[]; centred?: boolean; edge?: boolean }) {
  const few = centred ? ["", "lg:mx-auto lg:w-1/4 lg:grid-cols-1 max-lg:grid-cols-1", "lg:mx-auto lg:w-1/2 lg:grid-cols-2", "lg:mx-auto lg:w-3/4 lg:grid-cols-3"][pieces.length] : undefined;
  return (
    <ul className={`shop-grid grid gap-y-12 lg:gap-y-10 ${edge ? "" : "gap-x-2 px-4 lg:gap-x-1.5 lg:px-1.5"} ${few ?? "lg:grid-cols-4"} ${pieces.length === 1 && centred ? "" : "max-lg:grid-cols-2"}`}>
      {pieces.map((piece, i) => (
        <li key={piece.slug} className="min-w-0">
          {/* Wider than the card: a landscape photograph is cropped to fill it. */}
          <ProductCard piece={piece} aspect="aspect-[2/3]" sizes="(min-width: 1024px) 56vw, 50vw" priority={i < 4} edge={edge} />
        </li>
      ))}
    </ul>
  );
}
