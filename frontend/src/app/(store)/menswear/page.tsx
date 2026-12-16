import type { Metadata } from "next";
import ListingPage from "@/components/store/ListingPage";
import { getCatalogue } from "@/lib/store/data";

/** The menswear department: every men's category (Studio → Categories, department Menswear). */
async function menswear() {
  const cat = await getCatalogue();
  const categories = cat.topCategories.filter((c) => c.gender === "men");
  const slugs = new Set(categories.flatMap((c) => [c.slug, ...cat.children(c.slug).map((x) => x.slug)]));
  return { categories, pieces: cat.where((p) => slugs.has(p.category)) };
}

export async function generateMetadata(): Promise<Metadata> {
  const { categories } = await menswear();
  return { title: "Menswear | Kesari by Bhumika Patel", description: categories.map((c) => c.label).join(", ") };
}

export default async function MenswearPage() {
  const { categories, pieces } = await menswear();
  return <ListingPage eyebrow="Menswear" title="Menswear" pieces={pieces} nav={categories.map((c) => ({ href: `/shop/${c.slug}`, label: c.label }))} />;
}
