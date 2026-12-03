import type { Metadata } from "next";
import Link from "next/link";
import Photo from "@/components/store/Photo";
import { str } from "@/lib/cms/sections";
import { getCatalogue, getPage } from "@/lib/store/data";

export async function generateMetadata(): Promise<Metadata> {
  const { crafts } = await getCatalogue();
  return { title: "Craftsmanship | Kesari by Bhumika Patel", description: crafts.map((c) => c.name).join(", ") };
}

/** Heading and introduction come from the Craftsmanship section on the homepage (Studio → Pages → Home). */
export default async function CraftsPage() {
  const [{ crafts: CRAFTS }, home] = await Promise.all([getCatalogue(), getPage("home")]);
  const intro = home.sections.find((s) => s.type === "craftsmanship")?.settings ?? {};
  return (
    <div className="container-x pb-24 pt-10 lg:pt-16">
      {str(intro, "eyebrow") ? <p className="eyebrow">{str(intro, "eyebrow")}</p> : null}
      <h1 className="display mt-3 max-w-3xl text-[2.6rem] lg:text-[4rem]">{str(intro, "title", "Craftsmanship")}</h1>
      {str(intro, "intro") ? <p className="lede mt-4 max-w-xl">{str(intro, "intro")}</p> : null}
      <ul className="mt-14 space-y-16 lg:space-y-24">
        {CRAFTS.map((c, i) => (
          <li key={c.slug} className="grid items-center gap-8 lg:grid-cols-12">
            <div className={`relative aspect-[4/3] lg:col-span-6 ${i % 2 ? "lg:order-last lg:col-start-7" : ""}`}>
              <Photo src={c.image} alt={`${c.name}, close-up`} sizes="(min-width: 1024px) 50vw, 100vw" label={c.name} priority={i === 0} />
            </div>
            <div className={`lg:col-span-5 ${i % 2 ? "" : "lg:col-start-8"}`}>
              <p className="eyebrow">0{i + 1}</p>
              <h2 className="display mt-2 text-[2.4rem] lg:text-[3.2rem]">{c.name}</h2>
              <p className="mt-2 font-serif text-xl italic text-ink-muted">{c.line}</p>
              <p className="lede mt-4">{c.story}</p>
              <Link href={`/crafts/${c.slug}`} className="text-link mt-4">
                Pieces in {c.name.toLowerCase()}
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
