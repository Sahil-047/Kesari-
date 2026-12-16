import type { Metadata } from "next";
import Weddings from "@/components/store/sections/Weddings";
import { mediaUrl } from "@/lib/cms/sections";
import { getCatalogue, getPage } from "@/lib/store/data";

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getPage("weddings");
  return { title: seo?.title || "Weddings | Kesari by Bhumika Patel", description: seo?.description };
}

/** Composed in the Studio (Pages → Weddings). Until it has its own video, the home page banner's wedding film plays at the top. */
export default async function WeddingsPage() {
  const [cat, page, home] = await Promise.all([getCatalogue(), getPage("weddings"), getPage("home")]);
  const banner = home.sections.find((s) => s.type === "hero" && s.enabled);
  const film = banner && cat.photo(mediaUrl(banner.settings, "video"));
  return <Weddings page={page} cat={cat} film={film || undefined} />;
}
