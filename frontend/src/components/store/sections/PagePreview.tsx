"use client";

import { useEffect, useRef, type CSSProperties, type MouseEvent } from "react";
import ListingPage from "@/components/store/ListingPage";
import { type PageContent, type PageSlug } from "@/lib/cms/sections";
import type { Catalogue } from "@/lib/store/catalogue";
import Sections from "./Sections";
import Weddings from "./Weddings";
import World from "./World";

/** The page as visitors will see it; a click on a section selects it in the Studio instead of following links. */
export default function PagePreview({ slug, page, cat, selected, onSelect }: { slug: PageSlug; page: PageContent; cat: Catalogue; selected: string | null; onSelect: (id: string) => void }) {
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

  return (
    <main ref={ref} className="page-preview" onClickCapture={onClick} style={{ "--announce-h": "0px", "--header-h": "0px" } as CSSProperties}>
      {selected && <style>{`[data-section="${CSS.escape(selected)}"]::after{opacity:1}`}</style>}
      {slug === "shop" ? (
        <>
          <Sections page={page} cat={cat} marked />
          <ListingPage title="All pieces" lockCategory nav={cat.shopNav()} pieces={cat.pieces} />
        </>
      ) : slug === "new-arrivals" ? (
        <>
          <Sections page={page} cat={cat} marked />
          <ListingPage title="New arrivals" pieces={cat.where((p) => p.isNew)} />
        </>
      ) : slug === "weddings" && page.sections.some((s) => s.enabled) ? (
        <Weddings page={page} cat={cat} marked />
      ) : slug === "world-of-kesari" && page.sections.some((s) => s.enabled) ? (
        <World page={page} cat={cat} marked />
      ) : page.sections.some((s) => s.enabled) ? <Sections page={page} cat={cat} marked /> : <p className="page-preview-empty">Add a section to start the page</p>}
    </main>
  );
}
