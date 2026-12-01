"use client";

import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import { useCatalogue } from "@/context/CatalogueContext";
import ProductCard from "./ProductCard";

export default function WishlistView() {
  const { wishlist } = useStore();
  const cat = useCatalogue();
  const pieces = wishlist.map((s) => cat.piece(s)).filter((p) => p !== undefined);

  if (!pieces.length) {
    return (
      <div className="py-16 text-center">
        <p className="display text-[2.2rem]">Nothing saved yet.</p>
        <p className="lede mt-3">Tap the heart on any piece to keep it here.</p>
        <Link href="/shop" className="btn mt-6">
          Shop the collection
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-10 lg:grid-cols-4 lg:gap-x-8">
      {pieces.map((p) => (
        <ProductCard key={p.slug} piece={p} />
      ))}
    </div>
  );
}
