import type { Metadata } from "next";
import { Suspense } from "react";
import PageLoader from "@/components/store/PageLoader";
import Link from "next/link";
import { notFound } from "next/navigation";
import Photo from "@/components/store/Photo";
import ProductCard from "@/components/store/ProductCard";
import Reveal from "@/components/store/Reveal";
import SectionHeading from "@/components/store/SectionHeading";
import { getCatalogue, staticParams } from "@/lib/store/data";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return staticParams("slug", (await getCatalogue()).collections.map((c) => c.slug));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = (await getCatalogue()).collection((await params).slug);
  return c ? { title: `${c.name} | Kesari by Bhumika Patel`, description: c.note } : { title: "Not found | Kesari" };
}

/** Collection landing: hero, note, shop-the-looks cards, craft call-out, lookbook strip, related collections. */
async function Content({ params }: Props) {
  const cat = await getCatalogue();
  const c = cat.collection((await params).slug);
  if (!c) notFound();

  const pieces = cat.inCollection(c.slug);
  const craft = cat.craft(c.craft);
  const strip = [...new Set(pieces.flatMap((p) => p.images))].slice(0, 10);
  const related = cat.collections.filter((x) => x.slug !== c.slug).slice(0, 3);

  return (
    <>
      {/* Hero film / still with collection name and one call to action */}
      <section aria-labelledby="collection-title" className="relative overflow-hidden bg-champagne max-lg:aspect-[4/5] lg:h-[calc(100svh-var(--announce-h)-var(--header-h))] lg:min-h-[560px]">
        <div className="slow-zoom absolute inset-0">
          <Photo src={c.hero} alt="" sizes="100vw" priority position="50% 30%" label={c.name} />
        </div>
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgba(42,33,30,0.6),transparent_60%)]" />
        <div className="container-x absolute inset-x-0 bottom-0 pb-8 lg:pb-16">
          <div className="rise-in text-ivory">
            <p className="eyebrow !text-champagne">{c.eyebrow}</p>
            <h1 id="collection-title" className="display mt-3 text-[2.75rem] !text-ivory lg:text-[5rem]">
              {c.name}
            </h1>
            <a href="#looks" className="btn btn-light mt-6">
              Shop the looks
            </a>
          </div>
        </div>
      </section>

      {/* Collection note */}
      <section className="section" aria-label="Collection note">
        <Reveal className="container-x max-w-3xl text-center">
          <p className="eyebrow">Collection note</p>
          <p className="display mt-5 text-[1.8rem] italic lg:text-[2.4rem]">{c.collectionNote}</p>
          <p className="lede mt-5">{c.note}</p>
        </Reveal>
      </section>

      {/* Shop the looks */}
      <section id="looks" className="scroll-mt-24 pb-20 lg:pb-28" aria-labelledby="looks-title">
        <div className="container-x">
          <SectionHeading eyebrow={c.name} title="Shop the looks" id="looks-title" />
          <ul className="grid gap-x-6 gap-y-12 md:grid-cols-3">
            {c.looks.map((look, i) => {
              const piece = cat.piece(look.piece);
              if (!piece) return null;
              return (
                <li key={`${look.piece}-${i}`}>
                  <Link href={`/product/${piece.slug}`} className="img-zoom group block">
                    <div className="relative aspect-[3/4] overflow-hidden">
                      <Photo src={look.image} alt={piece.name} sizes="(min-width: 768px) 33vw, 100vw" label={piece.name} />
                    </div>
                    <p className="eyebrow mt-4">Look {i + 1}</p>
                    <p className="mt-1 font-serif text-[1.5rem] text-burgundy group-hover:text-rose">{piece.name}</p>
                    <span className="text-link">Shop the look</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Craft call-out */}
      {craft ? (
        <section className="bg-champagne" aria-labelledby="craft-title">
          <div className="container-x grid items-center gap-8 py-14 lg:grid-cols-12 lg:py-20">
            <div className="relative aspect-[4/3] lg:col-span-5">
              <Photo src={craft.image} alt={`${craft.name}, close-up`} sizes="(min-width: 1024px) 40vw, 100vw" label={craft.name} />
            </div>
            <Reveal className="lg:col-span-6 lg:col-start-7">
              <p className="eyebrow">The craft in this collection</p>
              <h2 id="craft-title" className="display mt-3 text-[2.4rem] lg:text-[3.2rem]">
                {craft.name}
              </h2>
              <p className="lede mt-4 max-w-lg">{craft.story}</p>
              <Link href={`/crafts/${craft.slug}`} className="text-link mt-4">
                About {craft.name.toLowerCase()}
              </Link>
            </Reveal>
          </div>
        </section>
      ) : null}

      {/* Lookbook strip */}
      {strip.length ? (
        <section className="section" aria-labelledby="strip-title">
          <div className="container-x">
            <SectionHeading eyebrow="Lookbook" title="From the shoot" id="strip-title" />
          </div>
          <ul className="snap-rail scroll-px-[var(--gutter)] px-[var(--gutter)] lg:gap-4">
            {strip.map((src) => (
              <li key={src} className="relative aspect-[2/3] w-[58vw] sm:w-[34vw] lg:w-[22vw] lg:max-w-[22rem]">
                <Photo src={src} alt="" sizes="(min-width: 1024px) 22vw, 58vw" />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* All pieces in the collection */}
      {pieces.length ? (
        <section className="pb-20 lg:pb-28" aria-labelledby="pieces-title">
          <div className="container-x">
            <SectionHeading eyebrow={c.name} title="Every piece" id="pieces-title" />
            <div className="grid grid-cols-2 gap-x-3 gap-y-10 lg:grid-cols-4 lg:gap-x-8">
              {pieces.map((p) => (
                <ProductCard key={p.slug} piece={p} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Related collections */}
      <section className="section border-t border-hairline" aria-labelledby="related-title">
        <div className="container-x">
          <SectionHeading eyebrow="Continue" title="Related collections" id="related-title" />
          <ul className="grid gap-6 md:grid-cols-3">
            {related.map((r) => (
              <li key={r.slug}>
                <Link href={`/collections/${r.slug}`} className="img-zoom group block">
                  <div className="relative aspect-[4/5] overflow-hidden">
                    <Photo src={r.hero} alt="" sizes="(min-width: 768px) 33vw, 100vw" label={r.name} />
                  </div>
                  <p className="eyebrow mt-4">{r.eyebrow}</p>
                  <p className="font-serif text-[1.6rem] text-burgundy group-hover:text-rose">{r.name}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

export default function CollectionPage({ params }: Props) {
  return (
    <Suspense fallback={<PageLoader />}>
      <Content params={params} />
    </Suspense>
  );
}
