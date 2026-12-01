"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { createCatalogue, type Catalogue, type CatalogueData } from "@/lib/store/catalogue";
import type { SiteSettings } from "@/lib/store/site";

const CatalogueContext = createContext<Catalogue | null>(null);
const SiteContext = createContext<SiteSettings | null>(null);

/**
 * Hands the cached catalogue and site settings (both fetched once in the
 * store layout, server-side) to client components such as the bag and search.
 */
export function CatalogueProvider({ data, site, children }: { data: CatalogueData; site: SiteSettings; children: ReactNode }) {
  const value = useMemo(() => createCatalogue(data), [data]);
  return (
    <CatalogueContext.Provider value={value}>
      <SiteContext.Provider value={site}>{children}</SiteContext.Provider>
    </CatalogueContext.Provider>
  );
}

export function useCatalogue(): Catalogue {
  const ctx = useContext(CatalogueContext);
  if (!ctx) throw new Error("useCatalogue must be used within CatalogueProvider");
  return ctx;
}

export function useSite(): SiteSettings {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("useSite must be used within CatalogueProvider");
  return ctx;
}
