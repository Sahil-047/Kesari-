import { cacheLife, cacheTag } from "next/cache";
import { API_URL } from "@/lib/api/client";
import { DEFAULT_PAGES, type PageContent, type PageSlug } from "@/lib/cms/sections";
import { createCatalogue, fromApi, type ApiCatalogue, type CatalogueData } from "./catalogue";
import seed from "./seed.json";

/**
 * Server-side data for the storefront. Each read is a cached component
 * ("use cache"), so pages prerender statically and are served from the CDN.
 * The API calls POST /api/revalidate with the changed tags after every save,
 * which expires exactly the affected entries. `cacheLife("hours")` is only
 * the safety net if a webhook is missed.
 */

async function fetchJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_URL}${path}`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    return ((await res.json()) as { data: T }).data;
  } catch {
    return null;
  }
}

async function loadCatalogue(): Promise<CatalogueData> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalogue");
  const api = await fetchJson<ApiCatalogue>("/storefront/catalogue");
  // Without the API (local preview, outage) the launch seed keeps the site up.
  return api && api.products.length ? fromApi(api) : (seed as unknown as CatalogueData);
}

export async function getCatalogue() {
  return createCatalogue(await loadCatalogue());
}

/** A CMS page's published sections, or its defaults when never published. */
export async function getPage<S extends PageSlug>(slug: S): Promise<PageContent> {
  "use cache";
  cacheLife("hours");
  cacheTag(`page:${slug}`);
  const page = await fetchJson<{ content: PageContent }>(`/pages/${slug}`);
  return page?.content?.sections ? page.content : DEFAULT_PAGES[slug];
}
