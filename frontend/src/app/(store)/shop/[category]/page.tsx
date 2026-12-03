import type { Metadata } from "next";
import { Suspense } from "react";
import PageLoader from "@/components/store/PageLoader";
import { notFound } from "next/navigation";
import ListingPage from "@/components/store/ListingPage";
import { getCatalogue, staticParams } from "@/lib/store/data";

type Props = { params: Promise<{ category: string }> };

export async function generateStaticParams() {
  return staticParams("category", (await getCatalogue()).categories.map((c) => c.slug));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = (await getCatalogue()).category((await params).category);
  return c
    ? { title: `${c.label} | Kesari by Bhumika Patel`, description: c.note }
    : { title: "Not found | Kesari" };
}

async function Content({ params }: Props) {
  const cat = await getCatalogue();
  const c = cat.category((await params).category);
  if (!c) notFound();
  const children = cat.children(c.slug);
  return (
    <ListingPage
      eyebrow={c.gender === "men" ? "Menswear" : "Womenswear"}
      parent={c.parent ? cat.category(c.parent) : undefined}
      title={c.label}
      note={c.note}
      pieces={cat.inCategory(c.slug)}
      // A parent page keeps the category filter so visitors can narrow to a subcategory.
      lockCategory={!children.length}
      subnav={children}
    />
  );
}

export default function CategoryPage({ params }: Props) {
  return (
    <Suspense fallback={<PageLoader />}>
      <Content params={params} />
    </Suspense>
  );
}
