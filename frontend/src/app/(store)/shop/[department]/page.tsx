import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import ListingPage from "@/components/store/ListingPage";
import PageLoader from "@/components/store/PageLoader";
import { DEPARTMENTS, departmentAt, shopPath } from "@/lib/store/catalogue";
import { getCatalogue } from "@/lib/store/data";

type Props = { params: Promise<{ department: string }> };

/**
 * The first visit after a Studio save waits for the finished page. Without this, Next.js answers a click
 * with the loading placeholder alone, never sends the rest, and the page crashes in the browser.
 */
export const ensureStatic = "navigation";

/** The departments, plus the old one-part category addresses (/shop/lehenga) that lead to the new ones. */
export async function generateStaticParams() {
  const { categories } = await getCatalogue();
  const paths = new Set([...Object.values(DEPARTMENTS).map((d) => d.path), ...categories.map((c) => c.slug)]);
  return [...paths].map((department) => ({ department }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const department = departmentAt((await params).department);
  if (!department) return { title: "Kesari by Bhumika Patel" };
  const { topCategories } = await getCatalogue();
  return {
    title: `${DEPARTMENTS[department].label} | Kesari by Bhumika Patel`,
    description: topCategories
      .filter((c) => c.gender === department)
      .map((c) => c.label)
      .join(", "),
  };
}

/** All womenswear or all menswear (Studio → Categories, Department). */
async function Content({ params }: Props) {
  const path = (await params).department;
  const cat = await getCatalogue();
  const department = departmentAt(path);
  if (!department) {
    const c = cat.category(path);
    if (!c) notFound();
    redirect(shopPath(c.gender, c.slug));
  }
  const { label } = DEPARTMENTS[department];
  return <ListingPage eyebrow={label} title={label} pieces={cat.inDepartment(department)} nav={cat.shopNav(department)} />;
}

export default function DepartmentPage({ params }: Props) {
  return (
    <Suspense fallback={<PageLoader />}>
      <Content params={params} />
    </Suspense>
  );
}
