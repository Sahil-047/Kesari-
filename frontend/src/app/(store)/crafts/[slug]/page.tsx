import type { Metadata } from "next";
import { Suspense } from "react";
import PageLoader from "@/components/store/PageLoader";
import Link from "next/link";
import { notFound } from "next/navigation";
import Photo from "@/components/store/Photo";
import ProductCard from "@/components/store/ProductCard";
import SectionHeading from "@/components/store/SectionHeading";
import { getCatalogue, staticParams } from "@/lib/store/data";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return staticParams("slug", (await getCatalogue()).crafts.map((c) => c.slug));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = (await getCatalogue()).craft((await params).slug);
  return c ? { title: `${c.name} | Kesari craftsmanship`, description: c.story } : { title: "Not found | Kesari" };
}

/** Technique page: macro image, story, pieces and collections that use the craft. */
async function Content({ params }: Props) {
  const cat = await getCatalogue();
  const c = cat.craft((await params).slug);
  if (!c) notFound();
  const collections = cat.collections.filter((x) => x.craft === c.slug).map((x) => x.slug);
  const pieces = cat.where((p) => p.crafts.includes(c.slug) || (p.collection ? collections.includes(p.collection) : false));
  const others = cat.crafts.filter((x) => x.slug !== c.slug);

  return (
    <>
      <section className="grid lg:min-h-[40rem] lg:grid-cols-2" aria-labelledby="craft-title">
        <div className="relative aspect-[4/5] lg:aspect-auto">
          <Photo src={c.image} alt={`${c.name}, close-up`} sizes="(min-width: 1024px) 50vw, 100vw" priority label={c.name} />
        </div>
        <div className="flex items-center bg-champagne px-[var(--gutter)] py-14 lg:px-20">
          <div className="max-w-lg">
            <Link href="/crafts" className="eyebrow hover:!text-rose">
              Craftsmanship
            </Link>
            <h1 id="craft-title" className="display mt-3 text-[2.8rem] lg:text-[4.2rem]">
              {c.name}
            </h1>
            <p className="mt-2 font-serif text-xl italic text-ink-muted">{c.line}</p>
            <p className="lede mt-5">{c.story}</p>
          </div>
        </div>
      </section>

      {pieces.length ? (
        <section className="section" aria-labelledby="craft-pieces">
          <div className="container-x">
            <SectionHeading eyebrow={`Worked in ${c.name.toLowerCase()}`} title="The pieces" id="craft-pieces" />
            <div className="grid grid-cols-2 gap-x-3 gap-y-10 lg:grid-cols-4 lg:gap-x-8">
              {pieces.map((p) => (
                <ProductCard key={p.slug} piece={p} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="section border-t border-hairline" aria-labelledby="other-crafts">
        <div className="container-x">
          <SectionHeading eyebrow="Continue" title="Other crafts" id="other-crafts" />
          <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {others.map((o) => (
              <li key={o.slug}>
                <Link href={`/crafts/${o.slug}`} className="img-zoom group block">
                  <div className="relative aspect-[3/4] overflow-hidden">
                    <Photo src={o.image} alt="" sizes="(min-width: 1024px) 25vw, 50vw" label={o.name} />
                  </div>
                  <p className="mt-3 font-serif text-[1.4rem] text-burgundy group-hover:text-rose">{o.name}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

export default function CraftPage({ params }: Props) {
  return (
    <Suspense fallback={<PageLoader />}>
      <Content params={params} />
    </Suspense>
  );
}
