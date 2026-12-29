import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import CollectionCards from "@/components/store/CollectionCards";
import ListingPage from "@/components/store/ListingPage";
import PageLoader from "@/components/store/PageLoader";
import VideoBanner from "@/components/store/sections/VideoBanner";
import { splitCrop } from "@/lib/crop";
import { listingCover } from "@/lib/store/catalogue";
import { getCatalogue, staticParams } from "@/lib/store/data";
import { SHOP } from "@/lib/store/shopFont";

type Props = { params: Promise<{ slug: string }> };

/**
 * The first visit after a Studio save waits for the finished page. Without this, Next.js answers a click
 * with the loading placeholder alone, never sends the rest, and the page crashes in the browser.
 */
export const ensureStatic = "navigation";

export async function generateStaticParams() {
  return staticParams("slug", (await getCatalogue()).collections.map((c) => c.slug));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = (await getCatalogue()).collection((await params).slug);
  return c
    ? { title: `${c.name} | Kesari by Bhumika Patel`, description: c.note || undefined, openGraph: c.hero ? { images: [splitCrop(c.hero).src] } : undefined }
    : { title: "Not found | Kesari" };
}

/** A collection: its banner, its name and pieces (with the shop's filter), then other collections. */
async function Content({ params }: Props) {
  const cat = await getCatalogue();
  const c = cat.collection((await params).slug);
  if (!c) notFound();
  const pieces = cat.inCollection(c.slug);
  const cover = listingCover(pieces);
  const others = cat.collections.filter((x) => x.slug !== c.slug);

  return (
    <>
      <VideoBanner video={c.heroVideo} image={c.hero} fallbacks={[cover]} />
      <ListingPage title={c.name} note={c.note || undefined} pieces={pieces} />
      <div data-page="shop" className={SHOP}>
        <CollectionCards collections={others} cat={cat} />
      </div>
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
