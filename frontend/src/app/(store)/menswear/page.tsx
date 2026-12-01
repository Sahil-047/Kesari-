import type { Metadata } from "next";
import ListingPage from "@/components/store/ListingPage";
import { getCatalogue } from "@/lib/store/data";

export const metadata: Metadata = {
  title: "Menswear | Kesari by Bhumika Patel",
  description: "Sherwanis, Indo-western sets, bundis and dupion kurtas.",
};

export default async function MenswearPage() {
  const cat = await getCatalogue();
  return (
    <ListingPage
      eyebrow="Menswear"
      title="Menswear"
      note="Sherwanis, Indo-western sets, bundis and dupion kurtas in raw silk."
      pieces={cat.inCategory("menswear")}
      subnav={cat.children("menswear")}
    />
  );
}
