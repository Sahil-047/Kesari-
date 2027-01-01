"use client";

import { useEffect, useRef, type CSSProperties, type MouseEvent } from "react";
import AppointmentBooking from "@/components/store/AppointmentBooking";
import ClientCareView from "@/components/store/ClientCareView";
import Faq from "@/components/store/Faq";
import ListingPage from "@/components/store/ListingPage";
import Photo from "@/components/store/Photo";
import PoliciesView from "@/components/store/PoliciesView";
import { useSite } from "@/context/CatalogueContext";
import { mediaUrl, worldSections, type PageContent, type PageSlug } from "@/lib/cms/sections";
import type { Catalogue } from "@/lib/store/catalogue";
import CollectionView from "./CollectionView";
import Sections from "./Sections";

/** The page as visitors will see it; a click on a section selects it in the Studio instead of following links. */
export default function PagePreview({ slug, page, cat, selected, onSelect }: { slug: PageSlug; page: PageContent; cat: Catalogue; selected: string | null; onSelect: (id: string) => void }) {
  const site = useSite();
  const ref = useRef<HTMLElement>(null);
  const shown = useRef<string | null>(null);

  useEffect(() => {
    // Rendered into the preview frame, so measure and scroll that window, not the Studio's.
    const view = ref.current?.ownerDocument.defaultView;
    const el = selected ? ref.current?.querySelector(`[data-section="${CSS.escape(selected)}"]`) : null;
    const fresh = shown.current !== selected;
    shown.current = selected;
    if (!el || !view) return;
    // Go to a newly opened section; while it is edited, only if it is mostly out of view.
    const { top, bottom } = el.getBoundingClientRect();
    if (!fresh && top < view.innerHeight * 0.6 && bottom > view.innerHeight * 0.2) return;
    const reduced = view.matchMedia("(prefers-reduced-motion: reduce)").matches;
    view.scrollTo({ top: top + view.scrollY, behavior: reduced ? "auto" : "smooth" });
  }, [selected, page]);

  const onClick = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const id = (e.target as HTMLElement).closest<HTMLElement>("[data-section]")?.dataset.section;
    if (id) onSelect(id);
  };

  const collection = cat.collections.find((c) => slug === `collection-${c.id}`);
  const appointmentWords = slug === "appointments" ? (page.sections.find((s) => s.type === "appointments-page" && s.enabled)?.settings ?? {}) : {};
  const appointmentImage = slug === "appointments" ? mediaUrl(appointmentWords, "image") || cat.photo("/images/dsc05125.jpg") : "";

  return (
    <main ref={ref} className="page-preview" onClickCapture={onClick} style={{ "--announce-h": "0px", "--header-h": "0px" } as CSSProperties}>
      {selected && <style>{`[data-section="${CSS.escape(selected)}"]::after{opacity:1}`}</style>}
      {slug === "shop" ? (
        <>
          <Sections page={page} cat={cat} marked />
          <ListingPage title={page.layout?.title?.trim() || "All pieces"} lockCategory nav={cat.shopNav()} pieces={cat.pieces} />
        </>
      ) : slug === "new-arrivals" ? (
        <>
          <Sections page={page} cat={cat} marked />
          <ListingPage title={page.layout?.title?.trim() || "New arrivals"} pieces={cat.where((p) => p.isNew)} />
        </>
      ) : slug === "collections" || collection ? (
        <CollectionView page={page} cat={cat} collection={collection} marked />
      ) : slug === "world-of-kesari" ? (
        <Sections page={{ ...page, sections: worldSections(page.sections) }} cat={cat} marked />
      ) : slug === "faq" ? (
        <Faq contact={site.contact} page={page} />
      ) : slug === "policies" ? (
        <PoliciesView contact={site.contact} page={page} />
      ) : slug === "client-care" ? (
        <ClientCareView contact={site.contact} sizes={site.productPage.sizes} page={page} />
      ) : slug === "appointments" ? (
        <div data-page="appointments" data-section="appointments-page">
          {appointmentImage ? (
            <div className="mx-auto max-w-[62rem] lg:px-5 lg:pt-8">
              <div className="relative aspect-[3/2] overflow-hidden bg-champagne lg:aspect-[2/1]">
                <Photo src={appointmentImage} alt="" sizes="(min-width: 1024px) 62rem, 100vw" priority position="50% 20%" />
              </div>
            </div>
          ) : null}
          <AppointmentBooking headingLevel={1} words={appointmentWords} />
        </div>
      ) : page.sections.some((s) => s.enabled) ? <Sections page={page} cat={cat} marked /> : <p className="page-preview-empty">Add a section to start the page</p>}
    </main>
  );
}
