import Link from "next/link";
import type { Catalogue } from "@/lib/store/catalogue";
import { SHOP } from "@/lib/store/shopFont";
import { coverOf } from "./CollectionCards";
import Photo from "./Photo";
import { BODY, SOLID, TITLE } from "./sections/look";

/**
 * Every collection, one wide row each: its photograph on one half, its name set large on the
 * other with a few of its pieces. The sides swap from row to row.
 */
export default function CollectionRows({ cat, title, button, first }: { cat: Catalogue; title?: string; button?: string; first?: boolean }) {
  const H = first ? "h1" : "h2";
  if (!cat.collections.length) return null;
  return (
    <section data-page="shop" className={`${SHOP} pb-20 lg:pb-28`}>
      {title ? <H className={`section-words px-4 pb-8 pt-10 text-center lg:pb-12 lg:pt-14 ${TITLE}`}>{title}</H> : null}
      <ol className="section-grid grid gap-1.5 px-1.5">
        {cat.collections.map((c, i) => {
          const { cover, pieces } = coverOf(c, cat);
          const href = `/collections/${c.slug}`;
          // Small photos of the pieces inside, other than the one already used as the cover.
          const peek = pieces.filter((p) => p.images[0] && p.images[0] !== cover).slice(0, 3);
          return (
            <li key={c.slug} className="section-panel grid bg-champagne/45 lg:grid-cols-2">
              <Link href={href} tabIndex={-1} aria-hidden className={`group relative block aspect-[4/5] overflow-hidden bg-champagne sm:aspect-[16/10] lg:aspect-auto lg:min-h-[38rem] ${i % 2 ? "lg:order-last" : ""}`}>
                <Photo src={cover} alt="" sizes="(min-width: 1024px) 50vw, 100vw" label={c.name} className="transition-transform duration-1000 ease-out can-hover:group-hover:scale-[1.03]" />
              </Link>
              <div className="flex flex-col justify-between gap-10 px-4 py-8 sm:px-8 lg:px-10 lg:py-10">
                <p className="text-body tabular-nums text-ink-muted">
                  {pieces.length} {pieces.length === 1 ? "piece" : "pieces"}
                </p>
                <div>
                  <h3 className="text-balance text-hero font-medium leading-[0.98] tracking-[-0.02em] text-burgundy">
                    <Link href={href} className="transition-colors duration-300 hover:text-rose">
                      {c.name}
                    </Link>
                  </h3>
                  {c.note ? <p className={`mt-5 max-w-[30rem] text-pretty ${BODY}`}>{c.note}</p> : null}
                  {peek.length ? (
                    <ul className="mt-8 grid max-w-[26rem] grid-cols-3 gap-1.5" aria-label={`Pieces in ${c.name}`}>
                      {peek.map((p) => (
                        <li key={p.slug}>
                          <Link href={`/product/${p.slug}`} className="group/piece relative block aspect-[3/4] overflow-hidden bg-champagne">
                            <Photo src={p.images[0]} alt={p.name} sizes="9rem" className="transition-transform duration-700 ease-out can-hover:group-hover/piece:scale-[1.05]" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {button ? (
                    <Link href={href} className={`mt-8 ${SOLID}`}>
                      {button}
                    </Link>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
