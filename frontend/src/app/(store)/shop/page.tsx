import type { Metadata } from "next";
import ListingPage from "@/components/store/ListingPage";
import Sections from "@/components/store/sections/Sections";
import { getCatalogue, getPage } from "@/lib/store/data";

export async function generateMetadata(): Promise<Metadata> {
  const [{ topCategories }, { seo }] = await Promise.all([getCatalogue(), getPage("shop")]);
  return {
    title: seo?.title || "All pieces | Kesari by Bhumika Patel",
    description: seo?.description || topCategories.map((c) => c.label).join(", "),
  };
}

/** The film comes from the Studio (Pages → Shop); every active piece follows. */
export default async function ShopPage() {
  const [cat, page] = await Promise.all([getCatalogue(), getPage("shop")]);
  return (
    <>
      <Sections page={page} cat={cat} />
      <ListingPage title={page.layout?.title || "All pieces"} lockCategory nav={cat.shopNav()} pieces={cat.pieces} />
    </>
  );
}
