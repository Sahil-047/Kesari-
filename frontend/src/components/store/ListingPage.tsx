import { Suspense } from "react";
import Link from "next/link";
import { LISTING_PAGE, shopPath, type Category, type Piece, type ShopLink } from "@/lib/store/catalogue";
import { SHOP } from "@/lib/store/shopFont";
import CategoryListing, { ListingBarFallback } from "./CategoryListing";
import ShopGrid from "./ShopGrid";

/** Page head + filterable wall of pieces. The fallback is the plain wall, so pieces are in the first HTML. */
export default function ListingPage({
  eyebrow,
  title,
  note,
  centred,
  pieces,
  lockCategory,
  parent,
  nav,
  more,
  ...listing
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
  /** The title stays in the middle with a note under it too. */
  centred?: boolean;
  pieces: Piece[];
  lockCategory?: boolean;
  /** The categories are among the filters, as the row above the pieces has something else. */
  categoryFilter?: boolean;
  /** Whether there is a filter at all. */
  filter?: boolean;
  /** The order the pieces start in. */
  sort?: string;
}) {
  // With nothing to say above it, the title is centred over the filters.
  const inBar = !parent && !note && !(lockCategory && eyebrow);
  const above = "text-ui text-ink-muted";
  return (
    <div data-page="shop" className={`${SHOP} pb-20 lg:pb-28`}>
      {inBar ? null : (
        <header className={`section-words px-4 lg:px-5 ${centred ? "flex min-h-20 flex-col items-center justify-end pb-2 pt-2 text-center" : "pt-8 lg:pt-10"}`}>
          {parent ? (
            <Link href={shopPath(parent.gender, parent.slug)} className={`${above} inline-flex min-h-11 items-center hover:text-rose`}>
              {parent.label}
            </Link>
          ) : lockCategory && eyebrow ? (
            <p className={above}>{eyebrow}</p>
          ) : null}
          <h1 className="text-title font-medium leading-[1.1] tracking-[-0.02em] text-burgundy ">{title}</h1>
          {note ? <p className="mt-3 max-w-[34rem] text-body leading-relaxed text-ink-muted">{note}</p> : null}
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
        <CategoryListing pieces={pieces} lockCategory={lockCategory} nav={nav} title={inBar ? title : undefined} {...listing} />
      </Suspense>
      {more ? (
        <p className="mt-10 text-center">
          <Link href={more.href} className="inline-flex min-h-11 items-center text-ui text-burgundy transition-colors duration-300 hover:text-rose">
            {more.label}
          </Link>
        </p>
      ) : null}
    </div>
  );
}
