import type { Metadata } from "next";
import Sections from "@/components/store/sections/Sections";
import { worldSections } from "@/lib/cms/sections";
import { getCatalogue, getPage } from "@/lib/store/data";

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getPage("world-of-kesari");
  return { title: seo?.title || "World of Kesari | Kesari by Bhumika Patel", description: seo?.description };
}

/** The house's story, edited in the Studio (Pages → World of Kesari). */
export default async function WorldPage() {
  const [page, cat] = await Promise.all([getPage("world-of-kesari"), getCatalogue()]);
  return <Sections page={{ ...page, sections: worldSections(page.sections) }} cat={cat} />;
}
