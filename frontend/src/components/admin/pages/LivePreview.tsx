"use client";

import { DesktopOutlined, MobileOutlined } from "@ant-design/icons";
import { Button, Segmented, Spin } from "antd";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import PagePreview from "@/components/store/sections/PagePreview";
import SitePreview from "@/components/store/sections/SitePreview";
import { CatalogueProvider } from "@/context/CatalogueContext";
import { StoreProvider } from "@/context/StoreContext";
import { api } from "@/lib/api/client";
import { EMPTY_PAGE, type PageContent, type PageSlug } from "@/lib/cms/sections";
import { createCatalogue, fromApi, type ApiCatalogue, type CatalogueData, type Collection } from "@/lib/store/catalogue";
import { siteCss, siteSettings } from "@/lib/store/site";

const WIDTH = { desktop: 1280, phone: 390 } as const;
const BLANK = "<!DOCTYPE html><html><head></head><body></body></html>";

/** The site's stylesheets; the Studio's own component styles (data-rc-order) stay out of the preview. */
const STYLES = 'link[rel="stylesheet"], style:not([data-rc-order])';

/** Copies the Studio's stylesheets into the frame, replacing the copies made before; resolves once they have loaded. */
async function copyStyles(doc: Document) {
  const old = [...doc.head.querySelectorAll("[data-copied]")];
  const loaded = [...document.querySelectorAll(STYLES)].map((el) => {
    const copy = doc.importNode(el, true) as HTMLElement;
    copy.dataset.copied = "";
    const done = copy.nodeName === "LINK" ? new Promise((r) => ["load", "error"].forEach((t) => copy.addEventListener(t, r))) : null;
    doc.head.append(copy);
    return done;
  });
  // A stylesheet that hangs must not keep the preview hidden.
  await Promise.race([Promise.all(loaded), new Promise((r) => setTimeout(r, 3000))]);
  // The old copies go only once the new ones apply, so the preview never shows unstyled.
  old.forEach((el) => el.remove());
}

/** Gives the empty frame the site's stylesheets and font variables. */
async function dress(doc: Document) {
  doc.documentElement.className = document.documentElement.className;
  doc.documentElement.lang = "en";
  await copyStyles(doc);
}

/**
 * Keeps the frame's styles the same as the Studio's: a stylesheet loaded later
 * (a section's own styles, or an update to the site's styles) reaches the preview too.
 */
function followStyles(doc: Document) {
  let timer = 0;
  const watch = new MutationObserver((changes) => {
    const isStyle = (n: Node) => (n instanceof Element ? n : n.parentElement)?.matches(STYLES) ?? false;
    const relevant = changes.some((c) => [c.target, ...c.addedNodes, ...c.removedNodes].some(isStyle));
    if (!relevant) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      doc.documentElement.className = document.documentElement.className;
      void copyStyles(doc);
    }, 120);
  });
  watch.observe(document.head, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["href", "media", "disabled"] });
  return () => {
    window.clearTimeout(timer);
    watch.disconnect();
  };
}

/**
 * The real storefront sections showing the page as it is edited, scaled to the
 * space there is. The Studio draws them straight into an empty frame (the frame
 * only gives them a screen width of their own), so there is no second page to
 * load or wait for.
 */
export default function LivePreview({ slug, page, collection, selected, showing, onSelect }: { slug: PageSlug; page: PageContent; /** The collection whose page it is, for one that is still hidden on the site. */ collection?: Collection; selected: string | null; /** The menu being edited, kept open. */ showing?: string | null; onSelect: (id: string) => void }) {
  const [device, setDevice] = useState<keyof typeof WIDTH>("desktop");
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [body, setBody] = useState<HTMLElement | null>(null);
  const [store, setStore] = useState<{ data: CatalogueData; site: PageContent; home: PageContent } | null>(null);
  const [failed, setFailed] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const stopFollowing = useRef<(() => void) | null>(null);
  useEffect(() => () => stopFollowing.current?.(), []);

  const load = useCallback(
    () =>
      Promise.all([
        api.get<ApiCatalogue>("/storefront/catalogue", undefined, false),
        // Not published yet is fine: the site then shows its defaults.
        api.get<{ content: PageContent }>("/pages/site", undefined, false).catch(() => null),
        // The navbar, footer and fonts are shown around the home page.
        slug === "site" ? api.get<{ content: PageContent }>("/pages/home", undefined, false).catch(() => null) : null,
      ])
        .then(([catalogue, site, home]) => {
          const content = (p: typeof site) => (p?.content?.sections ? p.content : EMPTY_PAGE);
          setStore({ data: fromApi(catalogue), site: content(site), home: content(home) });
        })
        .catch(() => setFailed(true)),
    [slug],
  );
  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setBox({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const data = useMemo(
    () => store && (collection && !store.data.collections.some((c) => c.id === collection.id) ? { ...store.data, collections: [...store.data.collections, collection] } : store.data),
    [store, collection],
  );
  const cat = useMemo(() => data && createCatalogue(data), [data]);
  const shared = slug === "site" ? page : store?.site;
  const site = useMemo(() => siteSettings(shared ?? EMPTY_PAGE), [shared]);
  const css = useMemo(() => siteCss(shared ?? EMPTY_PAGE), [shared]);
  const width = WIDTH[device];
  const scale = box.w ? Math.min(1, box.w / width) : 1;
  return (
    <section className="pb-preview" aria-label="Page preview">
      <header>
        <span>Preview</span>
        <Segmented
          size="small"
          value={device}
          onChange={setDevice}
          options={[
            { value: "desktop", icon: <DesktopOutlined />, label: "Desktop" },
            { value: "phone", icon: <MobileOutlined />, label: "Phone" },
          ]}
        />
      </header>
      <div ref={boxRef} className="pb-preview-box">
        {failed ? (
          <div className="pb-preview-wait">
            <p>The preview could not load</p>
            <Button
              onClick={() => {
                setFailed(false);
                load();
              }}
            >
              Try again
            </Button>
          </div>
        ) : (
          (!body || !store) && <Spin className="pb-preview-wait" />
        )}
        {box.w > 0 && (
          <iframe
            title="Page preview"
            srcDoc={BLANK}
            onLoad={(e) => {
              const doc = e.currentTarget.contentDocument;
              if (!doc) return;
              stopFollowing.current?.();
              stopFollowing.current = followStyles(doc);
              dress(doc).then(() => setBody(doc.body));
            }}
            style={{ width, height: box.h / scale, transform: `scale(${scale})`, left: Math.max(0, (box.w - width * scale) / 2) }}
          />
        )}
        {body &&
          store &&
          data &&
          cat &&
          createPortal(
            <CatalogueProvider data={data} site={site}>
              <style>{css}</style>
              <StoreProvider>
                {slug === "site" ? (
                  <SitePreview
                    home={store.home}
                    cat={cat}
                    selected={page.sections.find((s) => s.id === selected)?.type}
                    showing={showing ?? undefined}
                    onSelect={(type) => onSelect(page.sections.find((s) => s.type === type)?.id ?? "")}
                  />
                ) : (
                  <PagePreview slug={slug} page={page} cat={cat} selected={selected} onSelect={onSelect} />
                )}
              </StoreProvider>
            </CatalogueProvider>,
            body,
          )}
      </div>
    </section>
  );
}
