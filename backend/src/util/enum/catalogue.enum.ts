/** Small master lists that products are tagged with; each powers a storefront filter. */
export enum TermKindEnum {
  CRAFT = "craft",
  OCCASION = "occasion",
  COLOUR = "colour",
  FABRIC = "fabric",
}

export enum MediaKindEnum {
  IMAGE = "image",
  VIDEO = "video",
}

/** Storefront department a category sits under (drives navigation). */
export enum DepartmentEnum {
  WOMEN = "women",
  MEN = "men",
}

/** Storefront menus a collection can be listed in. Weddings has no dropdown any more; it stays for collections saved with it. */
export const COLLECTION_MENUS = ["shop", "women", "men", "weddings"] as const;

/** Cache tags shared with the storefront (Next.js cacheTag / revalidateTag). */
export const CacheTag = {
  CATALOGUE: "catalogue",
  page: (slug: string) => `page:${slug}`,
} as const;

/** Which part of a film stays in view when its frame crops it. */
export const VIDEO_FOCUS = ["top", "middle", "bottom"] as const;
