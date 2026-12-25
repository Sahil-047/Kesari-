import type { Metadata } from "next";
import Sections from "@/components/store/sections/Sections";
import { editablePage, startingPage } from "@/lib/cms/sections";
import { photoFinder } from "@/lib/store/catalogue";
import { getCatalogue, getPage } from "@/lib/store/data";

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getPage("weddings");
  return {
    title: seo?.title || "Weddings | Kesari by Bhumika Patel",
    description: seo?.description || "Wedding outfits for the bride and the groom, from haldi and mehendi to the wedding day. Book a Private Consultation.",
  };
}

/** Composed in the Studio (Pages → Weddings). Until something is on it there, it shows its first design. */
export default async function WeddingsPage() {
  const [cat, saved] = await Promise.all([getCatalogue(), getPage("weddings")]);
  const start = startingPage("weddings", photoFinder(cat.frames));
  return <Sections page={editablePage("weddings", saved, start) ?? start} cat={cat} />;
}
