import type { Metadata } from "next";
import Link from "next/link";
import Photo from "@/components/store/Photo";
import { getCatalogue } from "@/lib/store/data";

export const metadata: Metadata = {
  title: "Craftsmanship | Kesari by Bhumika Patel",
  description: "Resham, zardozi, ari, cutdana and pitta tiki: the five hand techniques of the Kesari atelier.",
};

export default async function CraftsPage() {
  const { crafts: CRAFTS } = await getCatalogue();
  return (
    <div className="container-x pb-24 pt-10 lg:pt-16">
      <p className="eyebrow">Craftsmanship</p>
      <h1 className="display mt-3 max-w-3xl text-[2.6rem] lg:text-[4rem]">The craft is the decoration</h1>
      <p className="lede mt-4 max-w-xl">Five hand techniques, worked in the Ahmedabad atelier and placed where the eye goes first.</p>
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
