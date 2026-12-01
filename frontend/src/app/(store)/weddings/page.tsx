import type { Metadata } from "next";
import Sections from "@/components/store/sections/Sections";
import { getCatalogue, getPage } from "@/lib/store/data";

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getPage("weddings");
  return { title: seo?.title || "Weddings | Kesari by Bhumika Patel", description: seo?.description };
}

/** Composed in the Studio (Pages → Weddings). */
export default async function WeddingsPage() {
  const [cat, page] = await Promise.all([getCatalogue(), getPage("weddings")]);
  return <Sections page={page} cat={cat} />;
}
