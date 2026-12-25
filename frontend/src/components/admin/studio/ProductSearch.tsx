"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import FilterBar, { type FilterGroup, type FilterOption, type FilterToken } from "@/components/admin/FilterBar";
import { categoryTree, STATUS_LABEL, useMasters, type ProductStatus } from "@/lib/admin/catalogue";
import { inr, productPrice } from "@/lib/admin/format";
import { api } from "@/lib/api/client";
import { Thumb } from "./MediaField";

/** What the products list is narrowed to. Kept in the page address, so it survives opening a product and coming back. */
export type ProductFilters = {
  search: string;
  status?: ProductStatus;
  category?: string;
  tags: string[];
  isNew: boolean;
  min?: number;
  max?: number;
};

export const NO_FILTERS: ProductFilters = { search: "", tags: [], isNew: false };

const STATUSES = Object.keys(STATUS_LABEL) as ProductStatus[];
const amount = (v: string | null) => (v && /^\d+$/.test(v) ? Number(v) : undefined);

export function readFilters(params: URLSearchParams): ProductFilters {
  const status = params.get("status") as ProductStatus | null;
  return {
    search: params.get("search") ?? "",
    status: status && STATUSES.includes(status) ? status : undefined,
    category: params.get("category") ?? undefined,
    tags: params.getAll("tags"),
    isNew: params.get("newArrival") === "true",
    min: amount(params.get("minPrice")),
    max: amount(params.get("maxPrice")),
  };
}

/** The same names in the page address and in the API request. */
export function filterQuery(f: ProductFilters) {
  return {
    search: f.search || undefined,
    status: f.status,
    category: f.category,
    tags: f.tags.length ? f.tags : undefined,
    newArrival: f.isNew || undefined,
    minPrice: f.min,
    maxPrice: f.max,
  };
}

/* ---------------------------------------------------------------- prices */

const UNIT: Record<string, number> = { k: 1e3, l: 1e5, lakh: 1e5, lakhs: 1e5 };

/** "under 50000", "over 1.5 lakh", "10k-50k" or just "50000" → the price filters it could mean. */
function priceFilters(text: string): { min?: number; max?: number }[] {
  const t = text.toLowerCase().replace(/[₹,]/g, "").replace(/^price:?\s*/, "").trim();
  const m = t.match(/^(under|below|upto|up to|<|over|above|from|>)?\s*(\d+(?:\.\d+)?)\s*(k|lakhs?|l)?(?:\s*(?:-|to)\s*(\d+(?:\.\d+)?)\s*(k|lakhs?|l)?)?$/);
  if (!m) return [];
  const value = (n: string, unit?: string) => Math.round(Number(n) * (unit ? UNIT[unit] : 1));
  const first = value(m[2], m[3] ?? (m[4] ? m[5] : undefined));
  if (m[4]) {
    const second = value(m[4], m[5]);
    return [{ min: Math.min(first, second), max: Math.max(first, second) }];
  }
  if (!m[1]) return first >= 100 ? [{ max: first }, { min: first }] : [];
  return [/under|below|up|</.test(m[1]) ? { max: first } : { min: first }];
}

const priceLabel = ({ min, max }: { min?: number; max?: number }) =>
  min !== undefined && max !== undefined ? `${inr(min)} to ${inr(max)}` : max !== undefined ? `Up to ${inr(max)}` : `From ${inr(min ?? 0)}`;

/* ------------------------------------------------------------------- bar */

/** Existing tags starting with what is typed (all of them while nothing is). */
function useTagSuggestions(query: string, revision: number) {
  const [tags, setTags] = useState<string[]>([]);
  useEffect(() => {
    let current = true;
    const timer = setTimeout(
      () =>
        api.get<{ tags: string[] }>("/admin/products/tags", { q: query.slice(0, 40) }).then(
          (r) => current && setTags(r.tags),
          () => current && setTags([]),
        ),
      query ? 200 : 0,
    );
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [query, revision]);
  return tags;
}

/** The products list's only control: searches as you type and turns suggestions into filters. */
export default function ProductSearch({ filters, onChange, revision }: { filters: ProductFilters; onChange: (f: ProductFilters) => void; revision: number }) {
  const router = useRouter();
  const masters = useMasters();
  const [text, setText] = useState(filters.search);

  // The address can change from outside (the Products menu item clears it).
  const [seen, setSeen] = useState(filters.search);
  if (seen !== filters.search) {
    setSeen(filters.search);
    if (filters.search !== text.trim()) setText(filters.search);
  }

  useEffect(() => {
    const search = text.trim();
    if (search === filters.search) return;
    const timer = setTimeout(() => onChange({ ...filters, search }), 250);
    return () => clearTimeout(timer);
  }, [text, filters, onChange]);

  const term = text.trim().toLowerCase().replace(/\s*:\s*/, ": ");
  // "tag: fes" and "fes" both look for tags starting with "fes".
  const tags = useTagSuggestions(term.replace(/^tags?: ?/, "").trim(), revision);

  /** Adding a filter uses up the text that led to it. */
  const add = (patch: Partial<ProductFilters>) => {
    setText("");
    onChange({ ...filters, search: "", ...patch });
  };

  const typed = priceFilters(text);
  // A main category includes its subcategories.
  const categories = categoryTree(masters?.categories ?? []).flatMap(({ top, children }) => [
    { value: top.id, label: top.name },
    ...children.map((c) => ({ value: c.id, label: `${top.name} › ${c.name}` })),
  ]);
  const matches = (group: string, label: string) => !term || label.toLowerCase().includes(term) || `${group}: ${label}`.toLowerCase().startsWith(term);
  const take = (options: FilterOption[], most: number) => options.slice(0, most);

  const groups: FilterGroup[] = [
    {
      title: "Status",
      options: STATUSES.filter((s) => s !== filters.status && matches("status", STATUS_LABEL[s])).map((s) => ({
        key: `status-${s}`,
        label: STATUS_LABEL[s],
        exact: STATUS_LABEL[s].toLowerCase() === term,
        onPick: () => add({ status: s }),
      })),
    },
    {
      title: "Category",
      options: take(
        categories
          .filter((c) => c.value !== filters.category && matches("category", c.label))
          .map((c) => ({ key: `category-${c.value}`, label: c.label, exact: c.label.toLowerCase() === term, onPick: () => add({ category: c.value }) })),
        term ? 8 : 12,
      ),
    },
    {
      title: "Tag",
      options: take(
        tags.filter((t) => !filters.tags.includes(t)).map((t) => ({ key: `tag-${t}`, label: t, exact: t === term, onPick: () => add({ tags: [...filters.tags, t] }) })),
        term ? 8 : 12,
      ),
    },
    {
      title: "Price",
      options: (term ? typed : [{ max: 50000 }, { min: 50000, max: 100000 }, { min: 100000 }]).map((p) => ({
        key: `price-${p.min}-${p.max}`,
        label: priceLabel(p),
        exact: typed.length === 1,
        onPick: () => add({ min: p.min, max: p.max }),
      })),
    },
    {
      title: "Show",
      options: !filters.isNew && matches("show", "New arrivals") ? [{ key: "new", label: "New arrivals", onPick: () => add({ isNew: true }) }] : [],
    },
    {
      title: "Products",
      layout: "rows",
      options: !term
        ? []
        : take(
            (masters?.products ?? [])
              .filter((p) => p.name.toLowerCase().includes(term))
              .map((p) => ({
                key: p.id,
                label: p.name,
                note: p.status === "active" ? productPrice(p.priceInr) : STATUS_LABEL[p.status],
                media: <Thumb media={p.photos[0]} size={32} />,
                onPick: () => router.push(`/admin/products/${p.id}`),
              })),
            4,
          ),
    },
  ];

  const tokens: FilterToken[] = [];
  if (filters.status) tokens.push({ key: "status", label: `Status: ${STATUS_LABEL[filters.status]}`, onRemove: () => onChange({ ...filters, status: undefined }) });
  if (filters.category) {
    const name = categories.find((c) => c.value === filters.category)?.label ?? "…";
    tokens.push({ key: "category", label: `Category: ${name}`, onRemove: () => onChange({ ...filters, category: undefined }) });
  }
  for (const t of filters.tags) tokens.push({ key: `tag-${t}`, label: `Tag: ${t}`, onRemove: () => onChange({ ...filters, tags: filters.tags.filter((x) => x !== t) }) });
  if (filters.min !== undefined || filters.max !== undefined) tokens.push({ key: "price", label: priceLabel(filters), onRemove: () => onChange({ ...filters, min: undefined, max: undefined }) });
  if (filters.isNew) tokens.push({ key: "new", label: "New arrivals", onRemove: () => onChange({ ...filters, isNew: false }) });

  return (
    <FilterBar
      text={text}
      onText={setText}
      tokens={tokens}
      groups={groups}
      onClear={() => {
        setText("");
        onChange(NO_FILTERS);
      }}
      placeholder="Search products, tags, categories or price"
    />
  );
}
