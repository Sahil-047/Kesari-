"use client";

import ProductCard from "./ProductCard";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useCatalogue } from "@/context/CatalogueContext";
import type { Piece } from "@/lib/store/catalogue";
import { SearchIcon } from "./icons";

function matches(pieces: Piece[], q: string) {
  const query = q.trim().toLowerCase();
  if (!query) return [];
  return pieces.filter((p) =>
    [p.name, p.category, p.garmentType, p.colour ?? "", ...p.fabrics, ...p.occasions, ...p.tags]
      .join(" ")
      .toLowerCase()
      .replace(/-/g, " ")
      .includes(query),
  );
}

/** Search field with instant results; Enter opens the full listing. */
export default function SearchPanel({ onNavigate, autoFocus }: { onNavigate?: () => void; autoFocus?: boolean }) {
  const [q, setQ] = useState("");
  const { pieces } = useCatalogue();
  const results = useMemo(() => matches(pieces, q).slice(0, 6), [pieces, q]);
  const router = useRouter();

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
          className="min-h-12 w-full bg-transparent font-serif text-lead text-ink outline-none placeholder:text-ink-muted/60"
        />
      </form>

      {q.trim() ? (
        results.length ? (
          <ul className="mt-6 grid grid-cols-2 gap-x-2 gap-y-12 lg:gap-4 lg:grid-cols-6">
            {results.map((p) => (
              <li key={p.slug}>
                <ProductCard piece={p} onNavigate={onNavigate} sizes="(min-width: 1024px) 17vw, 50vw" />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 text-meta text-ink-muted" role="status">
            Nothing matches “{q}”. Try a fabric, a colour or a category.
          </p>
        )
      ) : null}
    </div>
  );
}
