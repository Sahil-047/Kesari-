import type { Metadata } from "next";
import Link from "next/link";
import { coverOf } from "@/components/store/CollectionCards";
import Photo from "@/components/store/Photo";
import { BODY, SOLID, TITLE } from "@/components/store/sections/look";
import { getCatalogue } from "@/lib/store/data";
import { SHOP } from "@/lib/store/shopFont";

export async function generateMetadata(): Promise<Metadata> {
  const { collections } = await getCatalogue();
  return { title: "Collections | Kesari by Bhumika Patel", description: collections.map((c) => c.name).join(", ") || undefined };
}

/**
 * Every collection, one wide row each: its photograph on one half, its name set large on the
 * other with a few of its pieces. The sides swap from row to row.
 */
export default async function CollectionsPage() {
  const cat = await getCatalogue();
  const { collections } = cat;
  return (
    <div className={`${SHOP} pb-20 lg:pb-28`}>
      <header className="px-4 pb-8 pt-10 text-center lg:pb-12 lg:pt-14">
        <h1 className={TITLE}>Collections</h1>
        {collections.length ? (
          <p className={`mt-3 ${BODY}`}>
            {collections.length} {collections.length === 1 ? "collection" : "collections"}
          </p>
        ) : null}
      </header>

      {collections.length ? (
        <ol className="grid gap-1.5 px-1.5">
          {collections.map((c, i) => {
            const { cover, pieces } = coverOf(c, cat);
            const href = `/collections/${c.slug}`;
            // Small photos of the pieces inside, other than the one already used as the cover.
            const peek = pieces.filter((p) => p.images[0] && p.images[0] !== cover).slice(0, 3);
            return (
              <li key={c.slug} className="grid bg-champagne/45 lg:grid-cols-2">
                <Link
                  href={href}
                  tabIndex={-1}
                  aria-hidden
                  className={`group relative block aspect-[4/5] overflow-hidden bg-champagne sm:aspect-[16/10] lg:aspect-auto lg:min-h-[38rem] ${i % 2 ? "lg:order-last" : ""}`}
                >
                  <Photo
                    src={cover}
                    alt=""
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    priority={i === 0}
                    label={c.name}
                    className="transition-transform duration-1000 ease-out can-hover:group-hover:scale-[1.03]"
                  />
                </Link>
                <div className="flex flex-col justify-between gap-10 px-4 py-8 sm:px-8 lg:px-10 lg:py-10">
                  <p className="text-[1rem] tabular-nums text-ink-muted">
                    {String(i + 1).padStart(2, "0")} · {pieces.length} {pieces.length === 1 ? "piece" : "pieces"}
                  </p>
                  <div>
                    <h2 className="text-balance text-[clamp(3rem,6.4vw,6.5rem)] font-light leading-[0.98] tracking-[-0.045em] text-burgundy">
                      <Link href={href} className="transition-colors duration-300 hover:text-rose">
                        {c.name}
                      </Link>
                    </h2>
                    {c.note ? <p className={`mt-5 max-w-[30rem] text-pretty ${BODY}`}>{c.note}</p> : null}
                    {peek.length ? (
                      <ul className="mt-8 grid max-w-[26rem] grid-cols-3 gap-1.5" aria-label={`Pieces in ${c.name}`}>
                        {peek.map((p) => (
                          <li key={p.slug}>
                            <Link href={`/product/${p.slug}`} className="group/piece relative block aspect-[3/4] overflow-hidden bg-champagne">
                              <Photo
                                src={p.images[0]}
                                alt={p.name}
                                sizes="9rem"
                                className="transition-transform duration-700 ease-out can-hover:group-hover/piece:scale-[1.05]"
                              />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    <Link href={href} className={`mt-8 ${SOLID}`}>
                      Shop the collection
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="px-4 py-16 text-center">
          <p className={BODY}>New collections are on their way.</p>
          <Link href="/shop" className={`mt-7 ${SOLID}`}>
            Shop all pieces
          </Link>
        </div>
      )}
    </div>
  );
}
