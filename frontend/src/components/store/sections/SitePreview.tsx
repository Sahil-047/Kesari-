"use client";

import { useEffect, useMemo, useRef, type FormEvent, type MouseEvent, type ReactNode } from "react";
import AnnouncementBar from "@/components/store/AnnouncementBar";
import AppointmentBooking from "@/components/store/AppointmentBooking";
import BagView from "@/components/store/BagView";
import Faq from "@/components/store/Faq";
import Footer from "@/components/store/Footer";
import Header from "@/components/store/Header";
import ListingPage from "@/components/store/ListingPage";
import ProductDetail from "@/components/store/pdp/ProductDetail";
import WhatsAppButton from "@/components/store/WhatsAppButton";
import { FONT_PAGES, PRODUCT_FOLDS, PRODUCT_TYPE } from "@/lib/cms/design";
import type { PageContent } from "@/lib/cms/sections";
import type { Catalogue } from "@/lib/store/catalogue";
import Sections from "./Sections";

/** Which part of the settings a piece of the page belongs to. */
const PARTS = { ".site-strip": "announcement", ".site-nav": "navbar", ".site-footer": "footer", ".whatsapp-float": "contact", ".pdp-info": "product-page" } as const;

/** A page without sections, to show the fonts chosen for it. */
function sample(page: string | undefined, cat: Catalogue): ReactNode {
  // One with sizes, so the size guide can be seen too.
  const piece = cat.pieces.find((p) => p.sizing?.enabled) ?? cat.pieces[0];
  if (page === "shop") return <ListingPage title="All pieces" lockCategory nav={cat.shopNav()} pieces={cat.pieces} />;
  if (page === "product" && piece) return <ProductDetail key={piece.slug} piece={piece} />;
  if (page === "bag") return <BagView />;
  if (page === "appointments") return <AppointmentBooking headingLevel={1} />;
  if (page === "help") return <Faq contact={{ whatsapp: "", phone: "", email: "", address: "", hours: "" }} />;
  return null;
}

/**
 * The navbar, footer and fonts as visitors will see them, around the real home page.
 * Menus open as on the site; links and forms lead nowhere, and a click on the
 * strip, the navbar, the footer or WhatsApp opens its settings in the Studio.
 */
export default function SitePreview({ home, cat, selected, showing, onSelect }: { home: PageContent; cat: Catalogue; selected?: string; showing?: string; onSelect: (type: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  // The home page only follows the styles, so typing in a menu does not draw it again.
  const kind = selected === "product-page" ? "product" : FONT_PAGES.find((p) => p.label === showing)?.value;
  const page = useMemo(() => {
    const other = sample(kind, cat);
    return other ? <div data-page={kind}>{other}</div> : <Sections page={home} cat={cat} />;
  }, [kind, home, cat]);

  useEffect(() => {
    const view = ref.current?.ownerDocument.defaultView;
    if (!view || !selected) return;
    const low = selected === "footer" || selected === "contact";
    if (!low && selected === "fonts") return;
    view.scrollTo({ top: low ? view.document.documentElement.scrollHeight : 0 });
  }, [selected]);
  useEffect(() => {
    if (kind) ref.current?.ownerDocument.defaultView?.scrollTo({ top: 0 });
  }, [kind]);

  // Reveal the part being edited in this frame only. The live page keeps native disclosure behaviour.
  useEffect(() => {
    const panel = ref.current?.querySelector(".pdp-panel");
    if (selected !== "product-page" || !panel || !showing) return;
    const fold = PRODUCT_FOLDS.find(([, title]) => title === showing);
    const target = PRODUCT_TYPE.find(({ name }) => name === showing)?.target;
    const groups: Record<string, string> = {
      "Size guide": "#size-picker",
      Prices: ".price",
      Colours: ".pdp-info",
      Typography: ".piece-name",
    };
    const selector = fold ? `[data-fold="${fold[0]}"]` : target ?? groups[showing];
    if (!selector) return;
    const element = panel.querySelector(selector);
    if (!element) return;
    const details = element.closest("details");
    if (details) details.open = true;
    const frame = panel.ownerDocument.defaultView!;
    const request = frame.requestAnimationFrame(() => {
      const rect = (details ?? element).getBoundingClientRect();
      frame.scrollBy({ top: rect.top - Math.min(frame.innerHeight * 0.3, 180) });
    });
    return () => frame.cancelAnimationFrame(request);
  }, [selected, showing, cat]);

  const onClick = (e: MouseEvent) => {
    const at = e.target as HTMLElement;
    const part = (Object.keys(PARTS) as (keyof typeof PARTS)[]).find((p) => at.closest(p));
    if (at.closest("a") || !part) e.preventDefault();
    if (!part) return e.stopPropagation();
    onSelect(PARTS[part]);
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div ref={ref} className="page-preview" onClickCapture={onClick} onSubmitCapture={onSubmit}>
      <AnnouncementBar />
      <Header showing={showing} />
      <main id="main">{page}</main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
