import type { Metadata } from "next";
import ListingPage from "@/components/store/ListingPage";
import { getCatalogue } from "@/lib/store/data";

export const metadata: Metadata = {
  title: "What's New | Kesari by Bhumika Patel",
  description: "The newest pieces from the Kesari atelier.",
};

export default async function WhatsNewPage() {
  const cat = await getCatalogue();
  return (
    <ListingPage
      eyebrow="What's New"
      title="New arrivals"
      note="The latest pieces from the atelier, including Midnight Bloom."
      pieces={cat.where((p) => p.isNew)}
    />
  );
}
