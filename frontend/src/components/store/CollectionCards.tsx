import Link from "next/link";
import type { Catalogue, Collection } from "@/lib/store/catalogue";
import { SHOP } from "@/lib/store/shopFont";
import Photo from "./Photo";
import { SOLID, TITLE } from "./sections/look";

/** The tile shape and photo width for 1 to 4 cards side by side on a computer. */
const ROW: Record<number, { cols: string; aspect: string; width: string }> = {
  1: { cols: "lg:grid-cols-1", aspect: "lg:aspect-[16/9]", width: "100vw" },
  2: { cols: "lg:grid-cols-2", aspect: "lg:aspect-[4/5]", width: "50vw" },
  3: { cols: "lg:grid-cols-3", aspect: "lg:aspect-[3/4]", width: "34vw" },
  4: { cols: "lg:grid-cols-4", aspect: "lg:aspect-[2/3]", width: "40vw" },
};

/** A collection's own banner, or else its first piece's photo. */
export function coverOf(c: Collection, cat: Catalogue) {
  const pieces = cat.inCollection(c.slug);
  return { cover: c.hero || pieces.find((p) => p.images[0])?.images[0] || "", pieces };
}

/**
 * Other collections, in the manner of the product tiles: at most four, edge to edge,
 * then one button to the page with all of them.
 */
export default function CollectionCards({ collections, cat, title, count, button }: { collections: Collection[]; cat: Catalogue; title: string; count: number; button: string }) {
  const shown = collections.slice(0, Math.min(4, count));
  if (!shown.length) return null;
  const row = ROW[shown.length];
  return (
    <section data-page="shop" className={`${SHOP} pb-20 lg:pb-28`} aria-label={title || "More collections"}>
      {title ? (
        <div className="section-head section-words px-4 pb-8 text-center lg:pb-10">
          <h2 className={TITLE}>{title}</h2>
        </div>
      ) : null}
      <ul className={`section-grid section-cols grid grid-cols-2 gap-x-1.5 gap-y-8 px-1.5 lg:gap-y-10 ${row.cols}`}>
        {shown.map((c, i) => {
          const { cover, pieces } = coverOf(c, cat);
          // A second photo shows under the mouse, as on the product tiles.
          const second = pieces.flatMap((p) => p.images).find((src) => src && src !== cover);
          // Phone: an odd last card takes the full row.
          const lone = i === shown.length - 1 && i % 2 === 0;
          return (
            <li key={c.slug} className={lone ? "col-span-2" : ""}>
              <Link href={`/collections/${c.slug}`} className="group block">
                <div className={`relative overflow-hidden bg-champagne ${lone ? "aspect-[4/5]" : "aspect-[2/3]"} ${row.aspect}`}>
                  <Photo
                    src={cover}
                    alt=""
                    sizes={`(min-width: 1024px) ${row.width}, ${lone ? "120vw" : "80vw"}`}
                    label={c.name}
                    className="transition-transform duration-700 ease-out can-hover:group-hover:scale-[1.025]"
                  />
                  {second ? (
                    <div className="absolute inset-0 hidden opacity-0 transition-opacity duration-700 ease-out can-hover:block can-hover:group-hover:opacity-100">
                      <Photo src={second} alt="" sizes={`(min-width: 1024px) ${row.width}, 80vw`} />
                    </div>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 px-2.5 pt-3 text-ui leading-[max(1.5rem,1.3em)] lg:px-3.5">
                  <h3 className="tile-name text-ui leading-[max(1.5rem,1.3em)] text-ink transition-colors duration-300 group-hover:text-burgundy">{c.name}</h3>
                  <p className="text-ink-muted tabular-nums">
                    {pieces.length} {pieces.length === 1 ? "piece" : "pieces"}
                  </p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      {button ? (
        <p className="mt-10 text-center lg:mt-12">
          <Link href="/collections" className={SOLID}>
            {button}
          </Link>
        </p>
      ) : null}
    </section>
  );
}
