import { cacheLife, cacheTag } from "next/cache";
import { API_URL } from "@/lib/api/client";
import { EMPTY_PAGE, type PageContent, type PageSlug } from "@/lib/cms/sections";
import { createCatalogue, fromApi, type ApiCatalogue, type CatalogueData } from "./catalogue";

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

const EMPTY_CATALOGUE: CatalogueData = { filters: [], categories: [], crafts: [], collections: [], occasions: [], pieces: [], frames: {} };

/**
 * Everything the storefront shows comes from the API. If it cannot be reached,
 * pages render empty (no frontend copy of the data) and the empty result is
 * kept for a minute, then fetched again, so the site recovers on its own once
 * the API is back.
 *
 * Not "seconds": a build cannot keep entries that short in its pages, so an API
 * that is down while the image builds (e.g. restarting during a deploy) would
 * fail the whole build instead of building empty pages that refresh later.
 */
async function loadCatalogue(): Promise<CatalogueData> {
  "use cache";
  cacheTag("catalogue");
  const api = await fetchJson<ApiCatalogue>("/storefront/catalogue");
  if (!api) {
    cacheLife("minutes");
    return EMPTY_CATALOGUE;
  }
  cacheLife("hours");
  return fromApi(api);
}

/**
 * Static params for a dynamic route. Cache Components requires at least one
 * entry, so an empty list (no collections yet, empty catalogue) yields a
 * placeholder that renders the route's "not found" page.
 */
export function staticParams<K extends string>(key: K, slugs: string[]): Record<K, string>[] {
  const list = slugs.length ? slugs : ["__none"];
  return list.map((slug) => ({ [key]: slug }) as Record<K, string>);
}

export async function getCatalogue() {
  return createCatalogue(await loadCatalogue());
}

/** A CMS page's published sections; an unpublished page has none. */
export async function getPage<S extends PageSlug>(slug: S): Promise<PageContent> {
  "use cache";
  cacheTag(`page:${slug}`);
  const page = await fetchJson<{ content: PageContent }>(`/pages/${slug}`);
  // A 404 means "not published" (cache normally); unreachable API recovers in seconds.
  if (page === null) cacheLife("minutes");
  else cacheLife("hours");
  if (!page?.content?.sections) return EMPTY_PAGE;

  // Previously published CMS pages keep their original labels when seed copy changes.
  for (const section of page.content.sections) {
    for (const { settings } of [section, ...section.blocks]) {
      for (const key of ["text", "title", "buttonLabel", "primaryLabel", "secondaryLabel"]) {
        const value = settings[key];
        if (typeof value === "string" && /^book a (?:bridal )?sitting$/i.test(value.trim())) {
          settings[key] = "Book a Private Consultation";
        }
      }
    }
  }
  const seo = page.content.seo;
  if (seo?.description) {
    seo.description = seo.description.replace(/\bbook a (?:bridal )?sitting\b/gi, "Book a Private Consultation");
  }
  return page.content;
}
