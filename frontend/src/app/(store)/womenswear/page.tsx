import type { Metadata } from "next";
import ListingPage from "@/components/store/ListingPage";
import { getCatalogue } from "@/lib/store/data";

export async function generateMetadata(): Promise<Metadata> {
  const { topCategories } = await getCatalogue();
  const women = topCategories.filter((c) => c.gender === "women");
  return { title: "Womenswear | Kesari by Bhumika Patel", description: women.map((c) => c.label).join(", ") };
}

export default async function WomenswearPage() {
  const cat = await getCatalogue();
  const women = new Set(cat.categories.filter((c) => c.gender === "women").map((c) => c.slug));
  return (
    <ListingPage
      eyebrow="Womenswear"
      title="Womenswear"
      pieces={cat.where((p) => women.has(p.category))}
      nav={cat.topCategories.filter((c) => c.gender === "women").map((c) => ({ href: `/shop/${c.slug}`, label: c.label }))}
    />
  );
}
