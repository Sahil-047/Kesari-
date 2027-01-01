import { collectionSections, startingPage, type PageContent } from "@/lib/cms/sections";
import type { Catalogue, Collection } from "@/lib/store/catalogue";
import Sections from "./Sections";

/**
 * The Collections page, or one collection's own page, as set in the Studio (Pages).
 * One nobody has published yet stands in its first design. Its h1 is the title of its products.
 */
export default function CollectionView({ page, cat, collection, marked }: { page: PageContent; cat: Catalogue; collection?: Collection; marked?: boolean }) {
  const shown = page.sections.length ? { ...page, sections: collectionSections(page.sections) } : startingPage(collection ? `collection-${collection.id}` : "collections");
  const titled = shown.sections.some((s) => s.type === "collection-products" && s.enabled);
  return <Sections page={shown} cat={cat} collection={collection} marked={marked} titled={titled} />;
}
