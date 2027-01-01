import type { Metadata } from "next";
import CollectionView from "@/components/store/sections/CollectionView";
import { getCatalogue, getPage } from "@/lib/store/data";

export async function generateMetadata(): Promise<Metadata> {
  const [{ collections }, { seo }] = await Promise.all([getCatalogue(), getPage("collections")]);
  return {
    title: seo?.title || "Collections | Kesari by Bhumika Patel",
    description: seo?.description || collections.map((c) => c.name).join(", ") || undefined,
  };
}

/** The pieces of every collection on the shop's wall, with the collections as its categories (Studio, Pages → Collections). */
export default async function CollectionsPage() {
  const [cat, page] = await Promise.all([getCatalogue(), getPage("collections")]);
  return <CollectionView page={page} cat={cat} />;
}
