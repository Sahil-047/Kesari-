"use client";

import { DesktopOutlined, MobileOutlined } from "@ant-design/icons";
import { Button, Segmented, Spin } from "antd";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import PagePreview from "@/components/store/sections/PagePreview";
import { CatalogueProvider } from "@/context/CatalogueContext";
import { StoreProvider } from "@/context/StoreContext";
import { api } from "@/lib/api/client";
import { EMPTY_PAGE, type PageContent, type PageSlug } from "@/lib/cms/sections";
import { createCatalogue, fromApi, type ApiCatalogue, type CatalogueData } from "@/lib/store/catalogue";
import { siteSettings } from "@/lib/store/site";

const WIDTH = { desktop: 1280, phone: 390 } as const;
const BLANK = "<!DOCTYPE html><html><head></head><body></body></html>";

/** Gives the empty frame the site's stylesheets and font variables; resolves once the styles have loaded. */
async function dress(doc: Document) {
  doc.documentElement.className = document.documentElement.className;
  doc.documentElement.lang = "en";
  const loaded = [...document.querySelectorAll('link[rel="stylesheet"], style')].map((el) => {
    const copy = doc.importNode(el, true);
    const done = copy.nodeName === "LINK" ? new Promise((r) => ["load", "error"].forEach((t) => copy.addEventListener(t, r))) : null;
    doc.head.append(copy);
    return done;
  });
  // A stylesheet that hangs must not keep the preview hidden.
  await Promise.race([Promise.all(loaded), new Promise((r) => setTimeout(r, 3000))]);
}

/**
 * The real storefront sections showing the page as it is edited, scaled to the
 * space there is. The Studio draws them straight into an empty frame (the frame
 * only gives them a screen width of their own), so there is no second page to
 * load or wait for.
 */
export default function LivePreview({ slug, page, selected, onSelect }: { slug: PageSlug; page: PageContent; selected: string | null; onSelect: (id: string) => void }) {
  const [device, setDevice] = useState<keyof typeof WIDTH>("desktop");
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [body, setBody] = useState<HTMLElement | null>(null);
  const [store, setStore] = useState<{ data: CatalogueData; site: PageContent } | null>(null);
  const [failed, setFailed] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  const load = useCallback(
    () =>
      Promise.all([
        api.get<ApiCatalogue>("/storefront/catalogue", undefined, false),
        // Not published yet is fine: the site then shows its defaults.
        api.get<{ content: PageContent }>("/pages/site", undefined, false).catch(() => null),
      ])
        .then(([catalogue, site]) => setStore({ data: fromApi(catalogue), site: site?.content?.sections ? site.content : EMPTY_PAGE }))
        .catch(() => setFailed(true)),
    [],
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

  const cat = useMemo(() => store && createCatalogue(store.data), [store]);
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
              if (doc) dress(doc).then(() => setBody(doc.body));
            }}
            style={{ width, height: box.h / scale, transform: `scale(${scale})`, left: Math.max(0, (box.w - width * scale) / 2) }}
          />
        )}
        {body &&
          store &&
          cat &&
          createPortal(
            <CatalogueProvider data={store.data} site={siteSettings(store.site)}>
              <StoreProvider>
                <PagePreview slug={slug} page={page} cat={cat} selected={selected} onSelect={onSelect} />
              </StoreProvider>
            </CatalogueProvider>,
            body,
          )}
      </div>
    </section>
  );
}
