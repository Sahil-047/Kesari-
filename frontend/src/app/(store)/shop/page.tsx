import type { Metadata } from "next";
import ListingPage from "@/components/store/ListingPage";
import { getCatalogue } from "@/lib/store/data";

export const metadata: Metadata = {
  title: "All pieces | Kesari by Bhumika Patel",
  description: "Lehengas, sarees, dresses and sets, and menswear from Kesari by Bhumika Patel.",
};

export default async function ShopPage() {
  const { pieces } = await getCatalogue();
  return (
    <ListingPage
      eyebrow="Shop"
      title="All pieces"
      note="Lehengas, sarees, dresses and menswear, finished by hand in Ahmedabad."
      pieces={pieces}
    />
  );
}
