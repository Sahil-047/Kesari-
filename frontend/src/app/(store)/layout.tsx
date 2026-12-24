import { CatalogueProvider } from "@/context/CatalogueContext";
import { StoreProvider } from "@/context/StoreContext";
import AnnouncementBar from "@/components/store/AnnouncementBar";
import Footer from "@/components/store/Footer";
import Header from "@/components/store/Header";
import SmoothScroll from "@/components/store/SmoothScroll";
import Toaster from "@/components/store/Toaster";
import { getCatalogue, getPage } from "@/lib/store/data";
import { siteSettings } from "@/lib/store/site";

/**
 * Storefront chrome: announcement bar, header + mega menu, footer.
 * Catalogue and site settings are cached reads, so this stays in the static shell.
 */
export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [cat, site] = await Promise.all([getCatalogue(), getPage("site")]);
  const { categories, crafts, collections, occasions, pieces, frames } = cat;
  return (
    <CatalogueProvider data={{ categories, crafts, collections, occasions, pieces, frames }} site={siteSettings(site)}>
      <StoreProvider>
        <SmoothScroll />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-ivory focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        <AnnouncementBar />
        <Header />
        <main id="main">{children}</main>
        <Toaster />
        <Footer />
      </StoreProvider>
    </CatalogueProvider>
  );
}
