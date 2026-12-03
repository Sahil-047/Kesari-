import type { Metadata } from "next";
import { Suspense } from "react";
import PageLoader from "@/components/store/PageLoader";
import { notFound, permanentRedirect } from "next/navigation";
import ProductCard from "@/components/store/ProductCard";
import SectionHeading from "@/components/store/SectionHeading";
import ProductDetail from "@/components/store/pdp/ProductDetail";
import { getCatalogue, staticParams } from "@/lib/store/data";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return staticParams("slug", (await getCatalogue()).pieces.map((p) => p.slug));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const piece = (await getCatalogue()).piece((await params).slug);
  return piece
    ? {
        title: piece.seo?.title || `${piece.name} | Kesari by Bhumika Patel`,
        description: piece.seo?.description || piece.description,
        openGraph: piece.images[0] ? { images: [piece.images[0]] } : undefined,
      }
    : { title: "Not found | Kesari" };
}

async function Content({ params }: Props) {
  const { slug } = await params;
  const cat = await getCatalogue();
  const piece = cat.piece(slug);
  if (!piece) notFound();
  // Old lookbook codes (/product/KES-001) land on the canonical slug.
  if (piece.slug !== slug) permanentRedirect(`/product/${piece.slug}`);

  const related = cat.related(piece, 4);

  return (
    <>
      <ProductDetail key={piece.slug} piece={piece} />

      {/* 12 · Complete the look; related pieces */}
      {related.length ? (
        <section className="section border-t border-hairline" aria-labelledby="related-title">
          <div className="container-x">
            <SectionHeading eyebrow="Complete the look" title="Related pieces" id="related-title" />
            <div className="grid grid-cols-2 gap-x-3 gap-y-10 lg:grid-cols-4 lg:gap-x-8">
              {related.map((p) => (
                <ProductCard key={p.slug} piece={p} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}

export default function ProductPage({ params }: Props) {
  return (
    <Suspense fallback={<PageLoader />}>
      <Content params={params} />
    </Suspense>
  );
}
