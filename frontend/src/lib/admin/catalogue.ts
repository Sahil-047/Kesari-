"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import type { Crop } from "@/lib/crop";
import type { CollectionMenu } from "@/lib/store/catalogue";

/** Types for the Studio's catalogue API (backend validator/catalogueSchema.ts). */

export type MediaRef = {
  media?: string;
  url: string;
  kind: "image" | "video";
  alt?: string;
  width?: number;
  height?: number;
  poster?: string;
  /** The part of the photo shown in this place; the file stays whole. */
  crop?: Crop;
};

export type TermKind = "craft" | "occasion" | "colour" | "fabric";

export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  /** Top-level category id, or null for a top-level category. */
  parent?: string | null;
  department: "women" | "men";
  description: string;
  image?: MediaRef;
  video?: MediaRef;
  videoFocus?: string;
  sortOrder: number;
  isActive: boolean;
  seo?: { title?: string; description?: string };
};

export type AdminTerm = {
  id: string;
  kind: TermKind;
  name: string;
  slug: string;
  line?: string;
  story?: string;
  image?: MediaRef;
  swatch?: string;
  sortOrder: number;
};

export type AdminCollection = {
  id: string;
  name: string;
  slug: string;
  eyebrow: string;
  note: string;
  story: string;
  hero?: MediaRef;
  heroVideo?: MediaRef;
  craft?: string;
  looks: { image: MediaRef; product?: string; caption?: string }[];
  products: string[];
  menus: CollectionMenu[];
  inNavbar: boolean;
  isActive: boolean;
  sortOrder: number;
};

export type ProductStatus = "draft" | "active" | "archived";

export type AdminProduct = {
  id: string;
  code?: string;
  slug: string;
  name: string;
  category: string | { id: string; name: string; slug: string };
  garmentType: string;
  status: ProductStatus;
  availability: "ready" | "made-to-order" | null;
  priceInr: number;
  /** The sale prices count only while this is on. */
  onSale: boolean;
  salePriceInr: number;
  description: string;
  craftsmanship: string;
  details: string[];
  media: MediaRef[];
  tags: string[];
  crafts: string[];
  occasions: string[];
  fabrics: string[];
  colour?: string;
  priceOptions: { label: string; priceInr: number; salePriceInr?: number }[];
  addOns: { name: string; priceInr: number }[];
  sizing: { enabled: boolean; allowCustom: boolean; stock: { size: string; quantity: number }[] };
  newArrival: boolean;
  sortOrder: number;
  seo?: { title?: string; description?: string };
  updatedAt: string;
};

export type LibraryMedia = {
  id: string;
  key: string;
  url: string;
  kind: "image" | "video";
  originalName?: string;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
  duration?: number;
  poster?: string;
  alt: string;
  folder: string;
  tags: string[];
  createdAt: string;
};

/** Top-level categories in order, each with its subcategories. */
export function categoryTree(categories: AdminCategory[]) {
  const sorted = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
  return sorted
    .filter((c) => !c.parent)
    .map((top) => ({ top, children: sorted.filter((c) => c.parent === top.id) }));
}

/** Select options: subcategories grouped under their parent, which stays selectable itself. */
export function categoryOptions(categories: AdminCategory[]) {
  return categoryTree(categories).map(({ top, children }) =>
    children.length
      ? {
          label: top.name,
          title: top.name,
          options: [
            { value: top.id, label: `${top.name} (all / general)` },
            ...children.map((c) => ({ value: c.id, label: c.name })),
          ],
        }
      : { value: top.id, label: top.name },
  );
}

export const STATUS_LABEL: Record<ProductStatus, string> = { draft: "Draft", active: "Active", archived: "Archived" };

/** A library record (or upload result) as a reference to store on a product, category… */
export const toRef = (m: LibraryMedia): MediaRef => ({
  media: m.id,
  url: m.url,
  kind: m.kind,
  alt: m.alt,
  ...(m.width && { width: m.width }),
  ...(m.height && { height: m.height }),
  ...(m.poster && { poster: m.poster }),
});

/* ---------------------------------------------------------- master lists */

type Masters = {
  categories: AdminCategory[];
  terms: AdminTerm[];
  collections: AdminCollection[];
  products: MasterProduct[];
};

/** What the customer pays: the sale price while the product is on sale (backend util/helper/salePrice.ts). */
export const sellingPrice = ({ priceInr, onSale, salePriceInr = 0 }: { priceInr: number; onSale?: boolean; salePriceInr?: number }) => (onSale && salePriceInr > 0 && salePriceInr < priceInr ? salePriceInr : priceInr);

/** What pickers need to know about a product: enough to show it and reuse its photos. */
export type MasterProduct = {
  id: string;
  name: string;
  slug: string;
  status: ProductStatus;
  /** What the customer pays. */
  priceInr: number;
  /** Category id. */
  category: string;
  photos: MediaRef[];
  film?: MediaRef;
  cover?: string;
};

/** Every product, not just the first page (the API returns at most 100 at a time). */
async function allProducts() {
  const items: AdminProduct[] = [];
  let after: string | undefined;
  do {
    const page = await api.cursor<AdminProduct>("/admin/products", { limit: 100, after });
    items.push(...page.items);
    after = page.meta.nextCursor ?? undefined;
  } while (after);
  return items;
}

let cache: Promise<Masters> | null = null;
const listeners = new Set<() => void>();

function load(): Promise<Masters> {
  cache ??= Promise.all([
    api.get<AdminCategory[]>("/admin/categories"),
    api.get<AdminTerm[]>("/admin/terms"),
    api.get<AdminCollection[]>("/admin/collections"),
    allProducts(),
  ]).then(([categories, terms, collections, products]) => ({
    categories,
    terms,
    collections,
    products: products.map((p) => {
      const photos = p.media.filter((m) => m.kind === "image");
      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        status: p.status,
        priceInr: sellingPrice(p),
        category: typeof p.category === "string" ? p.category : (p.category?.id ?? ""),
        photos,
        film: p.media.find((m) => m.kind === "video"),
        cover: photos[0]?.url,
      };
    }),
  }));
  cache.catch(() => (cache = null));
  return cache;
}

/** Call after a save so every open picker reloads. */
export function invalidateMasters() {
  cache = null;
  listeners.forEach((fn) => fn());
}

/** Categories, terms, collections and a product index for pickers, loaded once per session. */
export function useMasters() {
  const [data, setData] = useState<Masters | null>(null);
  const refresh = useCallback(() => {
    load().then(setData, () => setData({ categories: [], terms: [], collections: [], products: [] }));
  }, []);
  useEffect(() => {
    refresh();
    listeners.add(refresh);
    return () => {
      listeners.delete(refresh);
    };
  }, [refresh]);
  return data;
}
