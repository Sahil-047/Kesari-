import type { Metadata } from "next";
import ListingPage from "@/components/store/ListingPage";
import { getCatalogue } from "@/lib/store/data";

export async function generateMetadata(): Promise<Metadata> {
  const fresh = (await getCatalogue()).where((p) => p.isNew);
  return { title: "What's New | Kesari by Bhumika Patel", description: fresh.slice(0, 6).map((p) => p.name).join(", ") };
}

export default async function WhatsNewPage() {
  const cat = await getCatalogue();
  return (
    <ListingPage
      eyebrow="What's New"
      title="New arrivals"
      pieces={cat.where((p) => p.isNew)}
    />
  );
}
