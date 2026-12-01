import type { Metadata } from "next";
import Sections from "@/components/store/sections/Sections";
import { getCatalogue, getPage } from "@/lib/store/data";

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getPage("world-of-kesari");
  return { title: seo?.title || "World of Kesari | Kesari by Bhumika Patel", description: seo?.description };
}

/** Composed in the Studio (Pages → World of Kesari). */
export default async function WorldPage() {
  const [cat, page] = await Promise.all([getCatalogue(), getPage("world-of-kesari")]);
  return <Sections page={page} cat={cat} />;
}
