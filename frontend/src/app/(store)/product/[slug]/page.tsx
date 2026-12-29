import type { Metadata } from "next";
import { Suspense } from "react";
import PageLoader from "@/components/store/PageLoader";
import { notFound, permanentRedirect } from "next/navigation";
import ShopGrid from "@/components/store/ShopGrid";
import { TITLE } from "@/components/store/sections/look";
import ProductDetail from "@/components/store/pdp/ProductDetail";
import { splitCrop } from "@/lib/crop";
import { getCatalogue, staticParams } from "@/lib/store/data";
import { SHOP } from "@/lib/store/shopFont";

type Props = { params: Promise<{ slug: string }> };

/**
 * The first visit after a Studio save waits for the finished page. Without this, Next.js answers a click
 * with the loading placeholder alone, never sends the rest, and the page crashes in the browser.
 */
export const ensureStatic = "navigation";

export async function generateStaticParams() {
  return staticParams("slug", (await getCatalogue()).pieces.map((p) => p.slug));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const piece = (await getCatalogue()).piece((await params).slug);
  return piece
    ? {
        title: piece.seo?.title || `${piece.name} | Kesari by Bhumika Patel`,
        description: piece.seo?.description || piece.description,
        openGraph: piece.images[0] ? { images: [splitCrop(piece.images[0]).src] } : undefined,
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
    <div data-page="product">
      <ProductDetail key={piece.slug} piece={piece} />

      {related.length ? (
        <section className={`${SHOP} pb-20 lg:pb-28`} aria-labelledby="related-title">
          <h2 id="related-title" className={`px-4 pb-8 text-center lg:pb-10 ${TITLE}`}>
            You may also like
          </h2>
          <ShopGrid pieces={related} />
        </section>
      ) : null}
    </div>
  );
}

export default function ProductPage({ params }: Props) {
  return (
    <Suspense fallback={<PageLoader />}>
      <Content params={params} />
    </Suspense>
  );
}
