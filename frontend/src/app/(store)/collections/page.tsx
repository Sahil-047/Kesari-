import type { Metadata } from "next";
import Link from "next/link";
import Photo from "@/components/store/Photo";
import { getCatalogue } from "@/lib/store/data";

export async function generateMetadata(): Promise<Metadata> {
  const { collections } = await getCatalogue();
  return { title: "Collections | Kesari by Bhumika Patel", description: collections.map((c) => c.name).join(", ") };
}

export default async function CollectionsPage() {
  const { collections: COLLECTIONS } = await getCatalogue();
  return (
    <div className="container-x pb-24 pt-10 lg:pt-16">
      <h1 className="display text-[2.6rem] lg:text-[4rem]">Collections</h1>
      <ul className="mt-12 grid gap-x-8 gap-y-14 md:grid-cols-2">
        {COLLECTIONS.map((c, i) => (
          <li key={c.slug}>
            <Link href={`/collections/${c.slug}`} className="img-zoom group block">
              <div className="relative aspect-[4/5] overflow-hidden lg:aspect-[5/6]">
                <Photo src={c.hero} alt="" sizes="(min-width: 768px) 50vw, 100vw" priority={i < 2} label={c.name} />
              </div>
              <p className="eyebrow mt-5">{c.eyebrow}</p>
              <h2 className="display mt-1 text-[2.2rem] group-hover:!text-rose">{c.name}</h2>
              <p className="lede mt-2 max-w-md">{c.note}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
