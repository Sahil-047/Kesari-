import type { Metadata } from "next";
import ListingPage from "@/components/store/ListingPage";
import Sections from "@/components/store/sections/Sections";
import { getCatalogue, getPage } from "@/lib/store/data";

export async function generateMetadata(): Promise<Metadata> {
  const [cat, { seo }] = await Promise.all([getCatalogue(), getPage("new-arrivals")]);
  return {
    title: seo?.title || "New arrivals | Kesari by Bhumika Patel",
    description: seo?.description || cat.where((p) => p.isNew).slice(0, 6).map((p) => p.name).join(", "),
  };
}

/** The film comes from the Studio (Pages → New arrivals); the pieces marked as new follow. */
export default async function WhatsNewPage() {
  const [cat, page] = await Promise.all([getCatalogue(), getPage("new-arrivals")]);
  return (
    <>
      <Sections page={page} cat={cat} />
      <ListingPage title={page.layout?.title || "New arrivals"} pieces={cat.where((p) => p.isNew)} />
    </>
  );
}
