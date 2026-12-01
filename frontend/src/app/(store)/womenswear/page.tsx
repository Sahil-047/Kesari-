import type { Metadata } from "next";
import ListingPage from "@/components/store/ListingPage";
import { getCatalogue } from "@/lib/store/data";

export const metadata: Metadata = {
  title: "Womenswear | Kesari by Bhumika Patel",
  description: "Lehengas, sarees, dresses and sets in raw silk, organza, net and velvet.",
};

export default async function WomenswearPage() {
  const cat = await getCatalogue();
  const women = new Set(cat.categories.filter((c) => c.gender === "women").map((c) => c.slug));
  return (
    <ListingPage
      eyebrow="Womenswear"
      title="Womenswear"
      note="Lehengas, sarees, dresses and sets in raw silk, organza, net and velvet."
      pieces={cat.where((p) => women.has(p.category))}
    />
  );
}
