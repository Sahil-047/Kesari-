import type { Metadata } from "next";
import World from "@/components/store/sections/World";
import { getPage } from "@/lib/store/data";

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getPage("world-of-kesari");
  return { title: seo?.title || "World of Kesari | Kesari by Bhumika Patel", description: seo?.description };
}

/** A fixed page; its words are edited in the Studio (Pages → World of Kesari). */
export default async function WorldPage() {
  return <World page={await getPage("world-of-kesari")} />;
}
