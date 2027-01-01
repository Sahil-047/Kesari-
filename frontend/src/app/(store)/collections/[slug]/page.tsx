import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import PageLoader from "@/components/store/PageLoader";
import CollectionView from "@/components/store/sections/CollectionView";
import { EMPTY_PAGE } from "@/lib/cms/sections";
import { splitCrop } from "@/lib/crop";
import type { Collection } from "@/lib/store/catalogue";
import { getCatalogue, getPage, staticParams } from "@/lib/store/data";

type Props = { params: Promise<{ slug: string }> };

/**
 * The first visit after a Studio save waits for the finished page. Without this, Next.js answers a click
 * with the loading placeholder alone, never sends the rest, and the page crashes in the browser.
 */
export const ensureStatic = "navigation";

export async function generateStaticParams() {
  return staticParams("slug", (await getCatalogue()).collections.map((c) => c.slug));
}

const pageOf = (c: Collection) => (c.id ? getPage(`collection-${c.id}`) : EMPTY_PAGE);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = (await getCatalogue()).collection((await params).slug);
  const seo = c && (await pageOf(c)).seo;
  return c
    ? { title: seo?.title || `${c.name} | Kesari by Bhumika Patel`, description: seo?.description || c.note || undefined, openGraph: c.hero ? { images: [splitCrop(c.hero).src] } : undefined }
    : { title: "Not found | Kesari" };
}

/** One collection on the shop's wall, as set in the Studio (Pages → its name). */
async function Content({ params }: Props) {
  const cat = await getCatalogue();
  const c = cat.collection((await params).slug);
  if (!c) notFound();
  return <CollectionView page={await pageOf(c)} cat={cat} collection={c} />;
}

export default function CollectionPage({ params }: Props) {
  return (
    <Suspense fallback={<PageLoader />}>
      <Content params={params} />
    </Suspense>
  );
}
