"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/context/StoreContext";
import { useCatalogue } from "@/context/CatalogueContext";
import {
  garmentLabel,
  STATUS_LABEL,
  type Piece,
} from "@/lib/store/catalogue";
import ProductCard from "./ProductCard";
import { CloseIcon } from "./icons";

type Facet = "category" | "garment" | "occasion" | "colour" | "fabric" | "craft" | "availability" | "price";
type Selected = Record<Facet, string[]>;
type Sort = "featured" | "new" | "price-asc" | "price-desc";

const EMPTY: Selected = {
  category: [],
  garment: [],
  occasion: [],
  colour: [],
  fabric: [],
  craft: [],
  availability: [],
  price: [],
};

const PRICE_BANDS = [
  { id: "under-40", min: 0, max: 40000 },
  { id: "40-100", min: 40000, max: 100000 },
  { id: "over-100", min: 100000, max: Infinity },
];

const PAGE = 12;

function valuesOf(p: Piece, facet: Facet): string[] {
  switch (facet) {
    case "category":
      return [p.category];
    case "garment":
      return [p.garmentType];
    case "occasion":
      return p.occasions;
    case "colour":
      return p.colour ? [p.colour] : [];
    case "fabric":
      return p.fabrics;
    case "craft":
      return p.crafts;
    case "availability":
      return [p.status];
    case "price":
      return PRICE_BANDS.filter((b) => p.price >= b.min && p.price < b.max).map((b) => b.id);
  }
}

function initialFrom(params: URLSearchParams): Selected {
  const s: Selected = structuredClone(EMPTY);
  const map: [string, Facet][] = [
    ["availability", "availability"],
    ["occasion", "occasion"],
    ["colour", "colour"],
    ["fabric", "fabric"],
    ["craft", "craft"],
  ];
  for (const [key, facet] of map) {
    const v = params.get(key);
    if (v) s[facet] = [v];
  }
  return s;
}

/** Reads ?q / ?availability / ?occasion once on mount (rendered inside Suspense). */
export default function CategoryListing(props: {
  title: string;
  pieces: Piece[];
  /** Hide the category facet when the page is already one category. */
  lockCategory?: boolean;
}) {
  const params = useSearchParams();
  return <Listing key={params.toString()} {...props} params={params} />;
}

function Listing({
  title,
  pieces,
  lockCategory,
  params,
}: {
  title: string;
  pieces: Piece[];
  lockCategory?: boolean;
  params: URLSearchParams;
}) {
  const { price } = useStore();
  const { categories: CATEGORIES, crafts: CRAFTS } = useCatalogue();
  const query = (params.get("q") ?? "").trim().toLowerCase();
  const [selected, setSelected] = useState<Selected>(() => initialFrom(params));
  const [sort, setSort] = useState<Sort>("featured");
  const [shown, setShown] = useState(PAGE);
  const [sheet, setSheet] = useState(false);

  const labels = useMemo(() => {
    const priceLabel: Record<string, string> = {
      "under-40": `Under ${price(40000)}`,
      "40-100": `${price(40000)} – ${price(100000)}`,
      "over-100": `Over ${price(100000)}`,
    };
    return {
      category: (v: string) => CATEGORIES.find((c) => c.slug === v)?.label ?? v,
      garment: garmentLabel,
      occasion: (v: string) => v,
      colour: (v: string) => v,
      fabric: (v: string) => v,
      craft: (v: string) => CRAFTS.find((c) => c.slug === v)?.name ?? v,
      availability: (v: string) => STATUS_LABEL[v as keyof typeof STATUS_LABEL] ?? v,
      price: (v: string) => priceLabel[v] ?? v,
    } satisfies Record<Facet, (v: string) => string>;
  }, [price, CATEGORIES, CRAFTS]);

  const base = useMemo(
    () =>
      query
        ? pieces.filter((p) =>
            [p.name, p.category, p.garmentType, p.colour ?? "", ...p.fabrics, ...p.occasions]
              .join(" ")
              .toLowerCase()
              .replace(/-/g, " ")
              .includes(query),
          )
        : pieces,
    [pieces, query],
  );

  const facets: { id: Facet; title: string }[] = [
    ...(lockCategory ? [] : [{ id: "category" as Facet, title: "Category" }]),
    { id: "garment", title: "Garment type" },
    { id: "price", title: "Price" },
    { id: "occasion", title: "Occasion" },
    { id: "colour", title: "Colour" },
    { id: "fabric", title: "Fabric" },
    { id: "craft", title: "Craft" },
    { id: "availability", title: "Availability" },
  ];

  const options = (facet: Facet) => {
    const counts = new Map<string, number>();
    for (const p of base) for (const v of valuesOf(p, facet)) counts.set(v, (counts.get(v) ?? 0) + 1);
    const order = facet === "price" ? PRICE_BANDS.map((b) => b.id) : [...counts.keys()].sort();
    return order.filter((v) => counts.has(v)).map((v) => ({ value: v, count: counts.get(v)! }));
  };

  const results = useMemo(() => {
    const list = base.filter((p) =>
      (Object.keys(selected) as Facet[]).every(
        (f) => selected[f].length === 0 || valuesOf(p, f).some((v) => selected[f].includes(v)),
      ),
    );
    const sorted = [...list];
    if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
    if (sort === "new") sorted.sort((a, b) => Number(b.isNew) - Number(a.isNew));
    return sorted;
  }, [base, selected, sort]);

  const activeCount = Object.values(selected).reduce((n, v) => n + v.length, 0);

  const toggle = (facet: Facet, value: string) => {
    setShown(PAGE);
    setSelected((prev) => ({
      ...prev,
      [facet]: prev[facet].includes(value) ? prev[facet].filter((v) => v !== value) : [...prev[facet], value],
    }));
  };
  const clear = () => {
    setShown(PAGE);
    setSelected(structuredClone(EMPTY));
  };

  const filters = (
    <div>
      {facets.map(({ id, title }) => {
        const opts = options(id);
        if (!opts.length) return null;
        return (
          <details key={id} className="acc border-b border-hairline" open={selected[id].length > 0 || ["category", "price", "availability"].includes(id)}>
            <summary className="text-[0.8rem] font-semibold uppercase tracking-[0.14em] text-ink">
              {title}
              {selected[id].length ? <span className="ml-2 text-rose">({selected[id].length})</span> : null}
            </summary>
            <ul className="pb-4">
              {opts.map((o) => (
                <li key={o.value}>
                  <label className="flex min-h-10 cursor-pointer items-center gap-3 text-[0.95rem] text-ink hover:text-rose">
                    <input
                      type="checkbox"
                      checked={selected[id].includes(o.value)}
                      onChange={() => toggle(id, o.value)}
                      className="h-4 w-4 accent-[var(--burgundy)]"
                    />
                    <span className="flex-1">{labels[id](o.value)}</span>
                    <span className="text-xs text-ink-muted">{o.count}</span>
                  </label>
                </li>
              ))}
            </ul>
          </details>
        );
      })}
    </div>
  );

  const sortSelect = (
    <label className="inline-flex items-center gap-2">
      <span className="text-[0.78rem] font-semibold uppercase tracking-[0.14em] text-ink-muted">Sort</span>
      <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="field !min-h-10 !w-auto !border-0 pr-6 text-[0.95rem]">
        <option value="featured">Featured</option>
        <option value="new">New arrivals</option>
        <option value="price-asc">Price, low to high</option>
        <option value="price-desc">Price, high to low</option>
      </select>
    </label>
  );

  return (
    <div className="container-x pb-20 lg:pb-28">
      {/* Bar: Lehengas · 4 pieces | Sort */}
      <div className="follow-header sticky top-[var(--header-offset)] z-20 -mx-[var(--gutter)] mb-8 flex items-center justify-between gap-4 border-y border-hairline bg-ivory/95 px-[var(--gutter)] py-2 backdrop-blur-sm">
        <p className="text-[0.95rem] text-ink" aria-live="polite">
          <span className="font-serif text-[1.2rem] text-burgundy">{title}</span>
          <span className="text-ink-muted"> · {results.length} {results.length === 1 ? "piece" : "pieces"}</span>
          {query ? <span className="text-ink-muted"> for “{params.get("q")}”</span> : null}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSheet(true)}
            className="inline-flex min-h-11 items-center gap-2 border border-hairline px-4 text-[0.78rem] font-semibold uppercase tracking-[0.14em] lg:hidden"
          >
            Filters{activeCount ? ` (${activeCount})` : ""}
          </button>
          <div className="max-lg:hidden">{sortSelect}</div>
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[15rem_1fr] xl:grid-cols-[16.5rem_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="follow-header sticky top-[calc(var(--header-offset)+5rem)]">
            <div className="mb-2 flex items-center justify-between">
              <p className="eyebrow">Filter</p>
              {activeCount ? (
                <button type="button" onClick={clear} className="min-h-10 text-sm text-rose underline-offset-4 hover:underline">
                  Clear all
                </button>
              ) : null}
            </div>
            {filters}
          </div>
        </aside>

        <div>
          {results.length ? (
            <>
              <div className="grid grid-cols-2 gap-x-3 gap-y-10 lg:grid-cols-3 lg:gap-x-6 xl:grid-cols-4">
                {results.slice(0, shown).map((p, i) => (
                  <ProductCard key={p.slug} piece={p} priority={i < 4} sizes="(min-width: 1280px) 20vw, (min-width: 1024px) 26vw, 50vw" />
                ))}
              </div>
              {shown < results.length ? (
                <div className="mt-14 flex flex-col items-center gap-3">
                  <p className="text-sm text-ink-muted">
                    Showing {Math.min(shown, results.length)} of {results.length}
                  </p>
                  <button type="button" onClick={() => setShown((n) => n + PAGE)} className="btn btn-outline">
                    Load more
                  </button>
                </div>
              ) : null}
            </>
          ) : (
            <div className="py-20 text-center">
              <p className="display text-[2rem]">Nothing matches just yet.</p>
              <p className="lede mt-3">Try removing a filter, or ask the atelier about a made-to-order piece.</p>
              <button type="button" onClick={clear} className="btn btn-outline mt-6">
                Clear filters
              </button>
            </div>
          )}
        </div>
      </div>

      {sheet ? (
        <FilterSheet onClose={() => setSheet(false)} count={results.length} onClear={clear} activeCount={activeCount}>
          <div className="mb-4 border-b border-hairline pb-3">{sortSelect}</div>
          {filters}
        </FilterSheet>
      ) : null}
    </div>
  );
}

/** Mobile filters in a bottom sheet. */
function FilterSheet({
  children,
  onClose,
  onClear,
  count,
  activeCount,
}: {
  children: React.ReactNode;
  onClose: () => void;
  onClear: () => void;
  count: number;
  activeCount: number;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label="Filters"
      className="anim-sheet m-0 mt-auto max-h-[85svh] w-full max-w-none bg-ivory p-0 text-ink backdrop:bg-ink/50"
    >
      <div className="flex max-h-[85svh] flex-col">
        <div className="flex items-center justify-between border-b border-hairline px-4 py-2">
          <p className="eyebrow">Filter and sort</p>
          <button type="button" onClick={onClose} className="-mr-2 grid h-11 w-11 place-items-center" aria-label="Close filters">
            <CloseIcon />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-3">{children}</div>
        <div className="flex gap-3 border-t border-hairline px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <button type="button" onClick={onClear} disabled={!activeCount} className="btn btn-outline flex-1 px-3">
            Clear
          </button>
          <button type="button" onClick={onClose} className="btn flex-[2] px-3">
            Show {count} {count === 1 ? "piece" : "pieces"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
