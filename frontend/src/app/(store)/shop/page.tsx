import type { Metadata } from "next";
import ListingPage from "@/components/store/ListingPage";
import { getCatalogue } from "@/lib/store/data";

export async function generateMetadata(): Promise<Metadata> {
  const { topCategories } = await getCatalogue();
  return { title: "All pieces | Kesari by Bhumika Patel", description: topCategories.map((c) => c.label).join(", ") };
}

export default async function ShopPage() {
  const { pieces } = await getCatalogue();
  return (
    <ListingPage
      eyebrow="Shop"
      title="All pieces"
      pieces={pieces}
    />
  );
}
