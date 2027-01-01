"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/context/StoreContext";
import { useCatalogue } from "@/context/CatalogueContext";
import { LISTING_PAGE as PAGE, STATUS_LABEL, tagLabel, type Piece, type ShopLink } from "@/lib/store/catalogue";
import Dropdown from "./booking/Dropdown";
import PriceRange, { priceScale, type Range } from "./PriceRange";
import ShopGrid from "./ShopGrid";
import { CheckIcon, CloseIcon, FilterIcon } from "./icons";

/** What pieces can be narrowed by: a heading of tags from the Studio, the category, or something a link asked for. */
type Facet = {
  id: string;
  title: string;
  /** What a piece answers to it. */
  of: (p: Piece) => string[];
  label: (value: string) => string;
  /** Its answers in the order set in the Studio; without them it is not in the panel. */
  options?: string[];
};
type Selected = Record<string, string[]>;

const SORTS = ["Featured", "New arrivals", "Price, low to high", "Price, high to low"] as const;
type Sort = (typeof SORTS)[number];

/** Addresses can carry one of these (?availability=ready); it can then be taken off in the panel. */
const LINKED = ["availability", "occasion", "colour", "fabric", "craft"] as const;

const same = (v: string) => v;

/** Reads ?q / ?availability / ?occasion once on mount (rendered inside Suspense). */
export default function CategoryListing(props: {
  pieces: Piece[];
  /** Hide the category facet when the page is already one category. */
  lockCategory?: boolean;
  /** Links to category pages; without them the categories filter in place. */
  nav?: ShopLink[];
  /** The page title, centred in the bar between the categories and the filter. */
  title?: string;
  /** The categories are a heading in the filter panel. */
  categoryFilter?: boolean;
  filter?: boolean;
  sort?: string;
}) {
  const params = useSearchParams();
  return <Listing key={`${params}|${props.sort ?? ""}`} {...props} params={params} />;
}

function Listing({
  pieces,
  lockCategory,
  nav,
  title,
  categoryFilter,
  filter = true,
  sort: firstSort,
  params,
}: {
  pieces: Piece[];
  lockCategory?: boolean;
  nav?: ShopLink[];
  title?: string;
  categoryFilter?: boolean;
  filter?: boolean;
  sort?: string;
  params: URLSearchParams;
}) {
  const { price } = useStore();
  const { categories, crafts, filters } = useCatalogue();
  const query = (params.get("q") ?? "").trim().toLowerCase();
  const [selected, setSelected] = useState<Selected>(() =>
    Object.fromEntries(LINKED.flatMap((id) => (params.get(id) ? [[id, [params.get(id)!]]] : []))),
  );
  const [range, setRange] = useState<Range | null>(null);
  const [sort, setSort] = useState<Sort>(SORTS.find((s) => s === firstSort) ?? "Featured");
  const [shown, setShown] = useState(PAGE);
  const [panel, setPanel] = useState(false);

  const facets = useMemo<Facet[]>(
    () => [
      { id: "category", title: "Category", of: (p) => [p.category], label: (v) => categories.find((c) => c.slug === v)?.label ?? v, options: categoryFilter ? categories.map((c) => c.slug) : undefined },
      ...filters.map((f) => ({ id: `tag:${f.name}`, title: f.name, of: (p: Piece) => p.tags, label: tagLabel, options: f.tags })),
      { id: "availability", title: "Availability", of: (p) => (p.status ? [p.status] : []), label: (v) => STATUS_LABEL[v as keyof typeof STATUS_LABEL] ?? v },
      { id: "occasion", title: "Occasion", of: (p) => p.occasions, label: same },
      { id: "colour", title: "Colour", of: (p) => (p.colour ? [p.colour] : []), label: same },
      { id: "fabric", title: "Fabric", of: (p) => p.fabrics, label: same },
      { id: "craft", title: "Craft", of: (p) => p.crafts, label: (v) => crafts.find((c) => c.slug === v)?.name ?? v },
    ],
    [categories, crafts, filters, categoryFilter],
  );

  const base = useMemo(
    () =>
      query
        ? pieces.filter((p) =>
            [p.name, p.category, p.garmentType, p.colour ?? "", ...p.fabrics, ...p.occasions, ...p.tags]
              .join(" ")
              .toLowerCase()
              .replace(/-/g, " ")
              .includes(query),
          )
        : pieces,
    [pieces, query],
  );
  const scale = useMemo(() => priceScale(base.map((p) => p.price).filter((n) => n > 0)), [base]);

  // From an empty list, "See all pieces" opens the row's own "All" (womenswear stays womenswear), or the shop if that is this page.
  const all = nav?.[0];
  const wider = all && (!all.current || params.size) ? all.href : "/shop";

  /** The pieces left by everything chosen, except in one facet. Pieces priced on request leave with any price. */
  const left = (except?: string) =>
    base.filter(
      (p) =>
        (!range || (p.price >= range[0] && p.price <= range[1])) &&
        facets.every((f) => f.id === except || !selected[f.id]?.length || f.of(p).some((v) => selected[f.id].includes(v))),
    );
  const results = left();
  // Pieces priced on request come last either way.
  if (sort === "Price, low to high") results.sort((a, b) => (a.price || Infinity) - (b.price || Infinity) || 0);
  if (sort === "Price, high to low") results.sort((a, b) => b.price - a.price);
  if (sort === "New arrivals") results.sort((a, b) => Number(b.isNew) - Number(a.isNew));
  // The slider answers at once; the photos behind it follow.
  const grid = useDeferredValue(results);

  const toggle = (facet: string, value: string) => {
    setShown(PAGE);
    setSelected((prev) => {
      const now = prev[facet] ?? [];
      return { ...prev, [facet]: now.includes(value) ? now.filter((v) => v !== value) : [...now, value] };
    });
  };
  const slide = (next: Range) => {
    setShown(PAGE);
    // Back at both ends, the price narrows nothing.
    setRange(scale && (next[0] > scale.min || next[1] < scale.max) ? next : null);
  };
  const clear = () => {
    setShown(PAGE);
    setSelected({});
    setRange(null);
  };
  const pick = (category: string | null) => {
    setShown(PAGE);
    setSelected((prev) => ({ ...prev, category: category ? [category] : [] }));
  };

  // Categories sit in the bar itself, unless the bar already holds links.
  const tabs = !lockCategory && !nav?.length ? [...new Set(base.map((p) => p.category))].sort() : [];
  const chosen = facets.reduce((n, f) => n + (f.id === "category" && !categoryFilter ? 0 : (selected[f.id]?.length ?? 0)), range ? 1 : 0);
  const narrowed = chosen > 0 || Boolean(selected.category?.length);
  // What a link asked for has no place among the tags, so it is named on its own.
  const linked = facets.flatMap((f) => (f.options || f.id === "category" ? [] : (selected[f.id] ?? []).map((v) => ({ id: f.id, value: v, label: f.label(v) }))));

  /** The headings of tags for these pieces; one that every piece answers alike narrows nothing and is left out. */
  const groups = facets.flatMap((f) => {
    if (!f.options) return [];
    const open = left(f.id);
    const options = f.options
      .filter((v) => base.some((p) => f.of(p).includes(v)))
      .map((v) => ({ value: v, label: f.label(v), count: open.filter((p) => f.of(p).includes(v)).length, on: Boolean(selected[f.id]?.includes(v)) }));
    const narrows = options.some((o) => o.on || base.some((p) => !f.of(p).includes(o.value)));
    return narrows ? [{ ...f, options }] : [];
  });

  return (
    <>
      {title ? <BarTitle>{title}</BarTitle> : null}
      <div className={`${BAR} follow-header sticky top-[var(--header-offset)] z-20`}>
        {/* On a computer every link shows: what does not fit goes on to the next line. */}
        <div className="no-scrollbar -ml-4 flex min-w-0 gap-5 overflow-x-auto pl-4 lg:flex-wrap lg:gap-x-7 lg:gap-y-0 lg:overflow-visible">
          {nav?.map((l) => (
            <Link key={l.href} href={l.href} aria-current={l.current ? "page" : undefined} className={`${TAB} ${l.current ? "text-burgundy" : "text-ink-muted"}`}>
              {l.label}
            </Link>
          ))}
          {tabs.length > 1 ? (
            <>
              <Tab active={!selected.category?.length} onClick={() => pick(null)}>
                All
              </Tab>
              {tabs.map((c) => (
                <Tab key={c} active={Boolean(selected.category?.includes(c))} onClick={() => pick(c)}>
                  {facets[0].label(c)}
                </Tab>
              ))}
            </>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-5 lg:gap-7">
          {/* The count is read out when the filters change, not shown. */}
          <p className="sr-only" aria-live="polite">
            {results.length} {results.length === 1 ? "piece" : "pieces"}
          </p>
          {query ? <p className="text-ink-muted max-lg:sr-only">“{params.get("q")}”</p> : null}
          {narrowed ? (
            <button type="button" onClick={clear} className={`${TAB} text-ink-muted max-lg:hidden`}>
              Clear
            </button>
          ) : null}
          {filter && (base.length > 1 || narrowed) ? (
            <button type="button" onClick={() => setPanel(true)} aria-haspopup="dialog" aria-label={`Filter and sort${chosen ? `, ${chosen} on` : ""}`} className={`${TAB} min-w-11 justify-center gap-2 text-ink`}>
              <span className="max-lg:hidden">Filter</span>
              <span className="relative">
                <FilterIcon className="h-6 w-6" />
                {chosen ? (
                  <span className="absolute -right-2 -top-1.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-burgundy px-1 text-[0.6875rem] font-semibold leading-none tabular-nums text-ivory">
                    {chosen}
                  </span>
                ) : null}
              </span>
            </button>
          ) : null}
        </div>
      </div>

      {results.length ? (
        <>
          <ShopGrid pieces={grid.slice(0, shown)} />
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
          {narrowed ? (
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
        <FilterPanel onClose={() => setPanel(false)} count={results.length} onClear={chosen ? clear : undefined}>
          {linked.length ? (
            <ul className="mb-7 flex flex-wrap gap-1.5">
              {linked.map((c) => (
                <li key={c.id + c.value}>
                  <button type="button" onClick={() => toggle(c.id, c.value)} aria-label={`Remove ${c.label}`} className="inline-flex min-h-9 items-center gap-2 bg-burgundy pl-3 pr-2 text-ui text-ivory transition-colors duration-300 hover:bg-rose">
                    {c.label}
                    <CloseIcon className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mb-8">
            <Dropdown
              label="Sort by"
              labelClass={HEADING}
              fieldClass="min-h-12 w-full bg-champagne/45 px-4 text-body transition-colors duration-300 hover:bg-champagne/70"
              options={[...SORTS]}
              value={sort}
              onChange={(v) => setSort(v as Sort)}
            />
          </div>
          {scale ? (
            <div role="group" aria-label="Price" className="mb-7">
              <p className={HEADING}>Price</p>
              <PriceRange {...scale} value={range ?? [scale.min, scale.max]} onChange={slide} format={price} />
            </div>
          ) : null}
          {groups.map((g) => (
            <Group key={g.id} title={g.title} options={g.options} onToggle={(v) => toggle(g.id, v)} />
          ))}
        </FilterPanel>
      ) : null}
    </>
  );
}

const BAR =
  "section-panel mb-2 grid min-h-[3.75rem] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 bg-ivory px-4 text-ui lg:gap-x-10 lg:px-5 lg:py-1.5";

/** The title, above the filters: it scrolls away under the header while they stay. */
function BarTitle({ children }: { children: string }) {
  return (
    <div className="section-words flex min-h-20 flex-col items-center justify-end px-4 pt-2 text-center">
      <h1 className="pb-[0.14em] text-title font-medium leading-[1.1] tracking-[-0.02em] text-burgundy">{children}</h1>
    </div>
  );
}

/** The title over an empty bar, for the first HTML, before the filters are ready. */
export function ListingBarFallback({ title }: { title?: string }) {
  return (
    <>
      {title ? <BarTitle>{title}</BarTitle> : null}
      <div className={BAR} />
    </>
  );
}

// Keyboard focus fills the label: an outline would be cut off by the scrolling row.
const TAB =
  "-mx-2 px-2 focus-visible:bg-burgundy focus-visible:!text-ivory focus-visible:outline-none inline-flex min-h-11 shrink-0 lg:min-h-9 items-center whitespace-nowrap transition-colors duration-300 hover:text-rose";
const SOLID =
  "action inline-flex min-h-12 items-center justify-center bg-burgundy px-8 text-ui font-semibold text-ivory transition-colors duration-300 hover:bg-rose";

function Tab({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={`${TAB} ${active ? "text-burgundy" : "text-ink-muted"}`}>
      {children}
    </button>
  );
}

const HEADING = "mb-2.5 block text-lead font-medium leading-tight text-burgundy";
/** Tags of one heading shown before "Show all". */
const FEW = 10;

type Option = { value: string; label: string; count: number; on: boolean };

function Group({ title, options, onToggle }: { title: string; options: Option[]; onToggle: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const list = open || options.length <= FEW + 1 ? options : options.filter((o, i) => i < FEW || o.on);
  return (
    <fieldset className="mb-7 min-w-0">
      <legend className={HEADING}>{title}</legend>
      <div className="grid grid-cols-2 gap-x-5">
        {list.map((o) => {
          const none = !o.count && !o.on;
          return (
            <label key={o.value} className={`flex min-h-11 items-center gap-3 py-1.5 text-body leading-snug transition-colors duration-300 ${none ? "text-ink-muted/55" : "cursor-pointer hover:text-burgundy"}`}>
              <input type="checkbox" checked={o.on} disabled={none} onChange={() => onToggle(o.value)} className="peer sr-only" />
              <span aria-hidden className="grid h-5 w-5 shrink-0 place-items-center bg-champagne/70 text-transparent transition-colors duration-200 peer-checked:bg-burgundy peer-checked:text-ivory peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-burgundy">
                <CheckIcon />
              </span>
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {o.label} <span className="text-ui tabular-nums text-ink-muted">{o.count}</span>
              </span>
            </label>
          );
        })}
      </div>
      {list.length < options.length ? (
        <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center text-ui text-burgundy underline underline-offset-4 transition-colors duration-300 hover:text-rose">
          Show all {options.length}
        </button>
      ) : null}
    </fieldset>
  );
}

/** Filters and sorting: a side panel on desktop, a bottom sheet on a phone. */
function FilterPanel({ children, onClose, onClear, count }: { children: React.ReactNode; onClose: () => void; onClear?: () => void; count: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  // Stays on the page while it slides away.
  const [closing, setClosing] = useState(false);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  const close = () => setClosing(true);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => e.target === ref.current && close()}
      onAnimationEnd={(e) => closing && e.target === ref.current && onClose()}
      data-closing={closing || undefined}
      aria-label="Filter and sort"
      className="shop-panel section-own m-0 ml-auto mt-auto max-h-[85svh] w-full max-w-none bg-ivory p-0 text-ink backdrop:bg-ink/40 lg:h-dvh lg:max-h-none lg:w-[28rem]"
    >
      <div className="flex max-h-[85svh] flex-col lg:h-full lg:max-h-none">
        <div className="flex items-center justify-between pb-5 pl-5 pr-3 pt-4 lg:pl-8 lg:pr-6 lg:pt-6">
          <p className="text-h4 font-medium tracking-[-0.02em] text-burgundy">Filter and sort</p>
          <button type="button" onClick={close} className="grid h-11 w-11 place-items-center hover:text-rose" aria-label="Close filters">
            <CloseIcon />
          </button>
        </div>
        {/* Tall enough for the open list of sorts. */}
        <div className="min-h-[21rem] flex-1 overflow-y-auto overscroll-contain px-5 lg:px-8">{children}</div>
        <div className="flex gap-1.5 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 lg:px-8 lg:pb-8">
          {onClear ? (
            <button type="button" onClick={onClear} className="action min-h-12 flex-1 bg-champagne/45 text-ui transition-colors duration-300 hover:bg-champagne">
              Clear all
            </button>
          ) : null}
          <button type="button" onClick={close} className={`${SOLID} flex-[2]`}>
            Show {count} {count === 1 ? "piece" : "pieces"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
