import type { Piece } from "@/lib/store/catalogue";
import ProductCard from "./ProductCard";

/** Equal cards: two to a row on mobile, four on desktop. A short last row starts from the left. */
export default function ShopGrid({ pieces }: { pieces: Piece[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-2 gap-y-12 px-4 lg:grid-cols-4 lg:gap-x-1.5 lg:gap-y-10 lg:px-1.5">
      {pieces.map((piece, i) => (
        <li key={piece.slug} className="min-w-0">
          {/* Wider than the card: a landscape photograph is cropped to fill it. */}
          <ProductCard piece={piece} aspect="aspect-[2/3]" sizes="(min-width: 1024px) 56vw, 50vw" priority={i < 4} />
        </li>
      ))}
    </ul>
  );
}
