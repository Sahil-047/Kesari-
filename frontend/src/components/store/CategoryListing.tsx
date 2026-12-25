"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/context/StoreContext";
import { useCatalogue } from "@/context/CatalogueContext";
import {
  garmentLabel,
  STATUS_LABEL,
  LISTING_PAGE as PAGE,
  type Piece,
  type ShopLink,
} from "@/lib/store/catalogue";
import ShopGrid from "./ShopGrid";
import { CloseIcon, FilterIcon } from "./icons";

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

const SORTS: { value: Sort; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "new", label: "New arrivals" },
  { value: "price-asc", label: "Price, low to high" },
  { value: "price-desc", label: "Price, high to low" },
];

function valuesOf(p: Piece, facet: Facet): string[] {
  switch (facet) {
    case "category":
      return [p.category];
    case "garment":
      return p.garmentType ? [p.garmentType] : [];
    case "occasion":
      return p.occasions;
    case "colour":
      return p.colour ? [p.colour] : [];
    case "fabric":
      return p.fabrics;
    case "craft":
      return p.crafts;
    case "availability":
      return p.status ? [p.status] : [];
    case "price":
      return PRICE_BANDS.filter((b) => p.price > 0 && p.price >= b.min && p.price < b.max).map((b) => b.id);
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
  pieces: Piece[];
  /** Hide the category facet when the page is already one category. */
  lockCategory?: boolean;
  /** Links to category pages; without them the categories filter in place. */
  nav?: ShopLink[];
  /** The page title, centred in the bar between the categories and the filter. */
  title?: string;
}) {
  const params = useSearchParams();
  return <Listing key={params.toString()} {...props} params={params} />;
}

function Listing({
  pieces,
  lockCategory,
  nav,
  title,
  params,
}: {
  pieces: Piece[];
  lockCategory?: boolean;
  nav?: ShopLink[];
  title?: string;
  params: URLSearchParams;
}) {
  const { price } = useStore();
  const { categories: CATEGORIES, crafts: CRAFTS } = useCatalogue();
  const query = (params.get("q") ?? "").trim().toLowerCase();
  const [selected, setSelected] = useState<Selected>(() => initialFrom(params));
  const [sort, setSort] = useState<Sort>("featured");
  const [shown, setShown] = useState(PAGE);
  const [panel, setPanel] = useState(false);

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

  // From an empty list, "See all pieces" opens the row's own "All" (womenswear stays womenswear), or the shop if that is this page.
  const all = nav?.[0];
  const wider = all && (!all.current || params.size) ? all.href : "/shop";

  // Categories sit in the bar itself, unless the bar already holds links.
  const tabs = !lockCategory && !nav?.length;
  const facets: { id: Facet; title: string }[] = [
    ...(lockCategory || tabs ? [] : [{ id: "category" as Facet, title: "Category" }]),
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
    // Pieces priced on request come last either way.
    if (sort === "price-asc") sorted.sort((a, b) => (a.price || Infinity) - (b.price || Infinity) || 0);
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

  const pick = (category: string | null) => {
    setShown(PAGE);
    setSelected((prev) => ({ ...prev, category: category ? [category] : [] }));
  };

  // A filter with a single answer narrows nothing, so it is left out (unless a link switched it on).
  const groups = facets
    .map((f) => ({ ...f, opts: options(f.id) }))
    .filter((f) => f.opts.length > 1 || selected[f.id].length > 0);
  // A value that came from a link stays visible even when no piece has it.
  for (const g of groups)
    for (const v of selected[g.id]) if (!g.opts.some((o) => o.value === v)) g.opts.push({ value: v, count: 0 });
  const panelCount = activeCount - (tabs ? selected.category.length : 0);
  const categories = tabs ? options("category") : [];

  return (
    <>
      <div className={`${BAR} follow-header sticky z-20 ${title ? BAR_TITLED : "top-[var(--header-offset)]"}`}>
        {title ? <BarTitle>{title}</BarTitle> : null}
        <div className="no-scrollbar -ml-4 flex md:row-start-1 min-w-0 gap-5 overflow-x-auto pl-4 lg:gap-7">
          {nav?.map((l) => (
            <Link key={l.href} href={l.href} aria-current={l.current ? "page" : undefined} className={`${TAB} ${l.current ? "text-burgundy" : "text-ink-muted"}`}>
              {l.label}
            </Link>
          ))}
          {categories.length > 1 ? (
            <>
              <Tab active={!selected.category.length} onClick={() => pick(null)}>
                All
              </Tab>
              {categories.map((c) => (
                <Tab key={c.value} active={selected.category.includes(c.value)} onClick={() => pick(c.value)}>
                  {labels.category(c.value)}
                </Tab>
              ))}
            </>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-5 md:col-start-3 md:justify-self-end lg:gap-7">
          {/* The count is read out when the filters change, not shown. */}
          <p className="sr-only" aria-live="polite">
            {results.length} {results.length === 1 ? "piece" : "pieces"}
          </p>
          {query ? <p className="text-ink-muted max-lg:sr-only">“{params.get("q")}”</p> : null}
          {activeCount ? (
            <button type="button" onClick={clear} className={`${TAB} text-ink-muted max-lg:hidden`}>
              Clear
            </button>
          ) : null}
          {base.length > 1 || activeCount ? (
            <button type="button" onClick={() => setPanel(true)} aria-haspopup="dialog" aria-label={`Filter and sort${panelCount ? `, ${panelCount} on` : ""}`} title="Filter and sort" className={`${TAB} min-w-11 justify-center gap-1.5 text-ink`}>
              <FilterIcon className="h-6 w-6" />
              {panelCount || null}
            </button>
          ) : null}
        </div>
      </div>

      {results.length ? (
        <>
          <ShopGrid pieces={results.slice(0, shown)} />
          {shown < results.length ? (
            <div className="mt-16 text-center">
              <button type="button" onClick={() => setShown((n) => n + PAGE)} className={SOLID}>
                Load more
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <div className="px-4 py-16 lg:px-5 lg:py-24">
          <p className="text-h4 font-medium leading-tight tracking-[-0.02em] text-burgundy">Nothing matches just yet.</p>
          {activeCount ? (
            <button type="button" onClick={clear} className={`${SOLID} mt-6`}>
              Clear filters
            </button>
          ) : (
            <Link href={wider} className={`${SOLID} mt-6`}>
              See all pieces
            </Link>
          )}
        </div>
      )}

      {panel ? (
        <FilterPanel onClose={() => setPanel(false)} count={results.length} onClear={clear} activeCount={activeCount}>
          <Group title="Sort">
            {SORTS.map((o) => (
              <Choice key={o.value} active={sort === o.value} onClick={() => setSort(o.value)}>
                {o.label}
              </Choice>
            ))}
          </Group>
          {groups.map((g) => (
            <Group key={g.id} title={g.title}>
              {g.opts.map((o) => (
                <Choice key={o.value} active={selected[g.id].includes(o.value)} onClick={() => toggle(g.id, o.value)}>
                  {labels[g.id](o.value)}
                </Choice>
              ))}
            </Group>
          ))}
        </FilterPanel>
      ) : null}
    </>
  );
}

const BAR =
  "mb-2 grid min-h-[3.75rem] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 bg-ivory px-4 text-ui md:min-h-[5.5rem] lg:min-h-[6.5rem] md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:px-5";
// On a phone the title has its own row, which scrolls away under the header while the tabs stay.
const BAR_TITLED = "top-[calc(var(--header-offset)-5rem)] md:top-[var(--header-offset)]";

function BarTitle({ children }: { children: string }) {
  return (
    <h1 className="col-span-2 flex h-20 items-end justify-center text-center text-title font-medium leading-[1.1] tracking-[-0.02em] text-burgundy md:col-span-1 md:col-start-2 md:row-start-1 md:h-auto md:items-center ">
      {children}
    </h1>
  );
}

/** The bar with only its title, for the first HTML, before the filters are ready. */
export function ListingBarFallback({ title }: { title?: string }) {
  return <div className={BAR}>{title ? <BarTitle>{title}</BarTitle> : null}<div className="h-[3.75rem]" /></div>;
}

// Keyboard focus fills the label: an outline would be cut off by the scrolling row.
const TAB =
  "-mx-2 px-2 focus-visible:bg-burgundy focus-visible:!text-ivory focus-visible:outline-none inline-flex min-h-11 shrink-0 items-center whitespace-nowrap transition-colors duration-300 hover:text-rose";
const SOLID =
  "inline-flex min-h-12 items-center justify-center bg-burgundy px-8 text-ui font-semibold text-ivory transition-colors duration-300 hover:bg-rose";

function Tab({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={`${TAB} ${active ? "text-burgundy" : "text-ink-muted"}`}>
      {children}
    </button>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="mb-9">
      <legend className="mb-3 text-ui text-ink-muted">{title}</legend>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </fieldset>
  );
}

function Choice({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-11 px-4 text-ui transition-colors duration-300 ${
        active ? "bg-burgundy text-ivory" : "bg-champagne/45 text-ink hover:bg-champagne"
      }`}
    >
      {children}
    </button>
  );
}

/** Filters and sorting: a side panel on desktop, a bottom sheet on a phone. */
function FilterPanel({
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
      aria-label="Filter and sort"
      className="shop-panel m-0 ml-auto mt-auto max-h-[85svh] w-full max-w-none bg-ivory p-0 text-ink backdrop:bg-ink/40 lg:h-dvh lg:max-h-none lg:w-[27rem]"
    >
      <div className="flex max-h-[85svh] flex-col lg:h-full lg:max-h-none">
        <div className="flex items-center justify-between pb-6 pl-5 pr-3 pt-4 lg:pl-7 lg:pr-5 lg:pt-6">
          <p className="text-h4 font-medium tracking-[-0.02em] text-burgundy">Filter and sort</p>
          <button type="button" onClick={onClose} className="grid h-11 w-11 place-items-center hover:text-rose" aria-label="Close filters">
            <CloseIcon />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 lg:px-7">{children}</div>
        <div className="flex gap-1.5 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 lg:px-7 lg:pb-7">
          {activeCount ? (
            <button type="button" onClick={onClear} className="min-h-12 flex-1 bg-champagne/45 text-ui transition-colors duration-300 hover:bg-champagne">
              Clear
            </button>
          ) : null}
          <button type="button" onClick={onClose} className={`${SOLID} flex-[2]`}>
            Show {count} {count === 1 ? "piece" : "pieces"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
