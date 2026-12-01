"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useStore } from "@/context/StoreContext";
import { useCatalogue } from "@/context/CatalogueContext";
import type { Piece } from "@/lib/store/catalogue";
import Photo from "./Photo";
import { SearchIcon } from "./icons";

function matches(pieces: Piece[], q: string) {
  const query = q.trim().toLowerCase();
  if (!query) return [];
  return pieces.filter((p) =>
    [p.name, p.category, p.garmentType, p.colour ?? "", ...p.fabrics, ...p.occasions]
      .join(" ")
      .toLowerCase()
      .replace(/-/g, " ")
      .includes(query),
  );
}

/** Search field with instant results; Enter opens the full listing. */
export default function SearchPanel({ onNavigate, autoFocus }: { onNavigate?: () => void; autoFocus?: boolean }) {
  const [q, setQ] = useState("");
  const { pieces, topCategories: CATEGORIES } = useCatalogue();
  const results = useMemo(() => matches(pieces, q).slice(0, 6), [pieces, q]);
  const router = useRouter();
  const { price } = useStore();

  return (
    <div>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (!q.trim()) return;
          onNavigate?.();
          router.push(`/shop?q=${encodeURIComponent(q.trim())}`);
        }}
        className="flex items-center gap-3 border-b border-ink/30 focus-within:border-burgundy"
      >
        <SearchIcon className="h-5 w-5 shrink-0 text-ink-muted" />
        <label htmlFor="site-search" className="sr-only">
          Search Kesari
        </label>
        <input
          id="site-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search lehengas, sarees, raw silk…"
          autoFocus={autoFocus}
          autoComplete="off"
          enterKeyHint="search"
          className="min-h-12 w-full bg-transparent font-serif text-xl text-ink outline-none placeholder:text-ink-muted/60"
        />
      </form>

      {q.trim() ? (
        results.length ? (
          <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {results.map((p) => (
              <li key={p.slug}>
                <Link href={`/product/${p.slug}`} onClick={onNavigate} className="group block">
                  <div className="relative aspect-[3/4] overflow-hidden">
                    <Photo src={p.images[0]} alt="" sizes="160px" label={p.name} />
                  </div>
                  <p className="mt-2 text-sm text-ink group-hover:text-rose">{p.name}</p>
                  <p className="text-xs text-ink-muted">{price(p.price)}</p>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 text-sm text-ink-muted" role="status">
            Nothing matches “{q}”. Try a fabric, a colour or a category.
          </p>
        )
      ) : (
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-1">
          <span className="eyebrow w-full pb-1">Popular</span>
          {CATEGORIES.map((c) => (
            <Link key={c.slug} href={`/shop/${c.slug}`} onClick={onNavigate} className="text-link">
              {c.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
