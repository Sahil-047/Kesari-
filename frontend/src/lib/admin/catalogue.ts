"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api/client";

/** Types for the Studio's catalogue API (backend validator/catalogueSchema.ts). */

export type MediaRef = {
  media?: string;
  url: string;
  kind: "image" | "video";
  alt?: string;
  width?: number;
  height?: number;
  poster?: string;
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
  garmentTypes: string[];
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
  availability: "ready" | "made-to-order";
  priceInr: number;
  description: string;
  details: string[];
  media: MediaRef[];
  crafts: string[];
  occasions: string[];
  fabrics: string[];
  colour?: string;
  priceOptions: { label: string; priceInr: number }[];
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

export const TERM_KINDS: { kind: TermKind; label: string; plural: string; hint: string }[] = [
  { kind: "craft", label: "Craft", plural: "Crafts", hint: "Hand techniques; each gets its own page on the site." },
  { kind: "occasion", label: "Occasion", plural: "Occasions", hint: "Bridal, festive… used for filters and the bridal edit." },
  { kind: "colour", label: "Colour", plural: "Colours", hint: "One colour per product; shown as a filter." },
  { kind: "fabric", label: "Fabric", plural: "Fabrics", hint: "Raw silk, organza… shown as a filter." },
];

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
  products: { id: string; name: string; slug: string; status: ProductStatus; cover?: string }[];
};

let cache: Promise<Masters> | null = null;
const listeners = new Set<() => void>();

function load(): Promise<Masters> {
  cache ??= Promise.all([
    api.get<AdminCategory[]>("/admin/categories"),
    api.get<AdminTerm[]>("/admin/terms"),
    api.get<AdminCollection[]>("/admin/collections"),
    api.list<AdminProduct>("/admin/products", { limit: 100 }),
  ]).then(([categories, terms, collections, products]) => ({
    categories,
    terms,
    collections,
    products: products.items.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      status: p.status,
      cover: p.media.find((m) => m.kind === "image")?.url,
    })),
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
