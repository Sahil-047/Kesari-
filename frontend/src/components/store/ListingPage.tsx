import { Suspense } from "react";
import Link from "next/link";
import type { Category, Piece } from "@/lib/store/catalogue";
import CategoryListing from "./CategoryListing";
import ProductCard from "./ProductCard";

/** Page head + filterable grid. The fallback is the plain grid, so pieces are in the first HTML. */
export default function ListingPage({
  eyebrow,
  title,
  note,
  pieces,
  lockCategory,
  parent,
  subnav,
}: {
  /** Shown as a link above the title on a subcategory page. */
  parent?: Category;
  /** Subcategory links under the title on a parent category page. */
  subnav?: Category[];
  eyebrow: string;
  title: string;
  note?: string;
  pieces: Piece[];
  lockCategory?: boolean;
}) {
  return (
    <>
      <header className="container-x pb-8 pt-10 lg:pb-12 lg:pt-16">
        {parent ? (
          <Link href={`/shop/${parent.slug}`} className="eyebrow hover:!text-rose">
            {parent.label}
          </Link>
        ) : (
          <p className="eyebrow">{eyebrow}</p>
        )}
        <h1 className="display mt-3 text-[2.6rem] lg:text-[4rem]">{title}</h1>
        {note ? <p className="lede mt-3 max-w-xl">{note}</p> : null}
        {subnav?.length ? (
          <nav aria-label={`${title} categories`} className="no-scrollbar -mx-[var(--gutter)] mt-6 flex gap-2 overflow-x-auto px-[var(--gutter)]">
            {subnav.map((c) => (
              <Link key={c.slug} href={`/shop/${c.slug}`} className="chip shrink-0 !py-2 hover:border-burgundy hover:text-burgundy">
                {c.label}
              </Link>
            ))}
          </nav>
        ) : null}
      </header>
      <Suspense
        fallback={
          <div className="container-x pb-20">
            <div className="grid grid-cols-2 gap-x-3 gap-y-10 lg:grid-cols-4 lg:gap-x-6">
              {pieces.slice(0, 12).map((p) => (
                <ProductCard key={p.slug} piece={p} />
              ))}
            </div>
          </div>
        }
      >
        <CategoryListing title={title} pieces={pieces} lockCategory={lockCategory} />
      </Suspense>
    </>
  );
}
