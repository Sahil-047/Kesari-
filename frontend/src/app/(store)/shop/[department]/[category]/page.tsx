import type { Metadata } from "next";
import { Suspense } from "react";
import VideoBanner from "@/components/store/sections/VideoBanner";
import PageLoader from "@/components/store/PageLoader";
import { notFound, redirect } from "next/navigation";
import ListingPage from "@/components/store/ListingPage";
import { DEPARTMENTS, listingCover, shopPath } from "@/lib/store/catalogue";
import { getCatalogue } from "@/lib/store/data";

type Props = { params: Promise<{ department: string; category: string }> };

/**
 * The first visit after a Studio save waits for the finished page. Without this, Next.js answers a click
 * with the loading placeholder alone, never sends the rest, and the page crashes in the browser.
 */
export const ensureStatic = "navigation";

export async function generateStaticParams() {
  const { categories } = await getCatalogue();
  const list = categories.map((c) => ({ department: DEPARTMENTS[c.gender].path as string, category: c.slug }));
  // Next.js needs at least one entry; without categories this one renders "not found".
  return list.length ? list : [{ department: DEPARTMENTS.women.path as string, category: "__none" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = (await getCatalogue()).category((await params).category);
  return c
    ? { title: `${c.label} | Kesari by Bhumika Patel`, description: c.note }
    : { title: "Not found | Kesari" };
}

async function Content({ params }: Props) {
  const { department, category } = await params;
  const cat = await getCatalogue();
  const c = cat.category(category);
  if (!c) notFound();
  // A lehenga is never menswear: a category opened under the other department goes to its own.
  if (department !== DEPARTMENTS[c.gender].path) redirect(shopPath(c.gender, c.slug));
  const pieces = cat.inCategory(c.slug);
  const cover = listingCover(pieces);
  return (
    <>
      <VideoBanner video={c.video} image={c.image} fallbacks={[cover]} focus={c.videoFocus} />
      <ListingPage
        eyebrow={DEPARTMENTS[c.gender].label}
        parent={c.parent ? cat.category(c.parent) : undefined}
        title={c.label}
        note={c.note}
        pieces={pieces}
        lockCategory
        nav={cat.shopNav(c.gender, c.slug)}
      />
    </>
  );
}

export default function CategoryPage({ params }: Props) {
  return (
    <Suspense fallback={<PageLoader />}>
      <Content params={params} />
    </Suspense>
  );
}
