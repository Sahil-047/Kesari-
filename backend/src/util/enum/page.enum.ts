/**
 * Pages the CMS composes from sections. `site` is global: the top strip, navbar,
 * footer, fonts and contact details that appear on every page.
 */
export enum PageSlugEnum {
  SITE = "site",
  HOME = "home",
  SHOP = "shop",
  NEW_ARRIVALS = "new-arrivals",
  COLLECTIONS = "collections",
  WEDDINGS = "weddings",
  WORLD_OF_KESARI = "world-of-kesari",
  FAQ = "faq",
  POLICIES = "policies",
  CLIENT_CARE = "client-care",
  APPOINTMENTS = "appointments",
}

/** Every collection has a page of its own, named by its id, so renaming the collection keeps its design. */
export type CollectionPageSlug = `collection-${string}`;
export type PageSlug = PageSlugEnum | CollectionPageSlug;
export const collectionPage = (id: string): CollectionPageSlug => `collection-${id}`;
export const isCollectionPage = (slug: string): slug is CollectionPageSlug => /^collection-[a-f\d]{24}$/.test(slug);
export const isPageSlug = (slug: unknown): slug is PageSlug => typeof slug === "string" && ((Object.values(PageSlugEnum) as string[]).includes(slug) || isCollectionPage(slug));
