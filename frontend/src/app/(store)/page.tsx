import Sections from "@/components/store/sections/Sections";
import { getCatalogue, getPage } from "@/lib/store/data";

/**
 * Homepage, composed in the Studio (Pages → Home). Announcement bar,
 * navigation and footer live in the (store) layout.
 */
export default async function HomePage() {
  const [cat, page] = await Promise.all([getCatalogue(), getPage("home")]);
  return <Sections page={page} cat={cat} />;
}
