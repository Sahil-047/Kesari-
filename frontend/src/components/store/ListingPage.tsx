import { Suspense } from "react";
import Link from "next/link";
import { LISTING_PAGE, type Category, type Piece, type ShopLink } from "@/lib/store/catalogue";
import { SHOP } from "@/lib/store/shopFont";
import CategoryListing, { ListingBarFallback } from "./CategoryListing";
import ShopGrid from "./ShopGrid";

/** Page head + filterable wall of pieces. The fallback is the plain wall, so pieces are in the first HTML. */
export default function ListingPage({
  eyebrow,
  title,
  note,
  pieces,
  lockCategory,
  parent,
  nav,
  more,
}: {
  /** Shown as a link above the title on a subcategory page. */
  parent?: Category;
  /** Category links beside the filters. */
  nav?: ShopLink[];
  /** One link under the pieces. */
  more?: { href: string; label: string };
  /** The section this page belongs to; shown only when it adds to the title. */
  eyebrow?: string;
  title: string;
  note?: string;
  pieces: Piece[];
  lockCategory?: boolean;
}) {
  // With nothing to say above it, the title sits in the bar itself, between the categories and the filter.
  const inBar = !parent && !note && !(lockCategory && eyebrow);
  const above = "text-[0.9375rem] text-ink-muted";
  return (
    <div className={`${SHOP} pb-20 lg:pb-28`}>
      {inBar ? null : (
        <header className="px-4 pt-8 lg:px-5 lg:pt-10">
          {parent ? (
            <Link href={`/shop/${parent.slug}`} className={`${above} inline-flex min-h-11 items-center hover:text-rose`}>
              {parent.label}
            </Link>
          ) : lockCategory && eyebrow ? (
            <p className={above}>{eyebrow}</p>
          ) : null}
          <h1 className="text-[2.75rem] font-medium leading-[1.1] tracking-[-0.02em] text-burgundy lg:text-[3.75rem]">{title}</h1>
          {note ? <p className="mt-3 max-w-[34rem] text-[1rem] leading-relaxed text-ink-muted">{note}</p> : null}
        </header>
      )}
      <Suspense
        fallback={
          <>
            <ListingBarFallback title={inBar ? title : undefined} />
            <ShopGrid pieces={pieces.slice(0, LISTING_PAGE)} />
          </>
        }
      >
        <CategoryListing pieces={pieces} lockCategory={lockCategory} nav={nav} title={inBar ? title : undefined} />
      </Suspense>
      {more ? (
        <p className="mt-10 text-center">
          <Link href={more.href} className="inline-flex min-h-11 items-center text-[0.9375rem] text-burgundy transition-colors duration-300 hover:text-rose">
            {more.label}
          </Link>
        </p>
      ) : null}
    </div>
  );
}
