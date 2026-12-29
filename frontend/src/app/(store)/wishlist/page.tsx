import type { Metadata } from "next";
import WishlistView from "@/components/store/WishlistView";

export const metadata: Metadata = { title: "Wishlist | Kesari by Bhumika Patel", robots: { index: false } };

export default function WishlistPage() {
  return (
    <div data-page="bag" className="container-x pb-24 pt-10 lg:pt-16">
      <p className="eyebrow">Saved pieces</p>
      <h1 className="display mb-10 mt-3 text-title ">Wishlist</h1>
      <WishlistView />
    </div>
  );
}
