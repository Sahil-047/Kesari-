import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Client care | Kesari by Bhumika Patel",
  description: "Shipping, returns and alterations, sizing and garment care.",
};

/** Policy copy is a draft for the house to confirm before launch. */
const SECTIONS = [
  {
    id: "shipping",
    title: "Shipping and delivery",
    body: [
      "Ready-to-ship pieces leave the Ahmedabad atelier within a few working days. Made-to-order pieces take six to eight weeks from confirmed measurements.",
      "Every parcel is insured. International duties and taxes are confirmed with you before payment.",
    ],
  },
  {
    id: "returns",
    title: "Returns and alterations",
    body: [
      "Unworn ready-to-ship pieces with their tags may be returned within the window confirmed at purchase.",
      "Made-to-order and custom-sized pieces are made for you and cannot be returned. The atelier offers alterations after delivery.",
    ],
  },
  {
    id: "sizing",
    title: "Sizing and custom fits",
    body: [
      "Each product page carries an indicative size guide. Between sizes, choose Custom size and the atelier will take your measurements in person or over video before cutting.",
    ],
  },
  {
    id: "care",
    title: "Care of your garment",
    body: [
      "Dry clean only. Store embroidered pieces folded in muslin, away from damp and direct light, and refold along new lines every few months. Keep perfume away from embroidery.",
    ],
  },
];

export default function ClientCarePage() {
  return (
    <div className="container-x grid gap-12 pb-24 pt-10 lg:grid-cols-12 lg:pt-16">
      <div className="lg:col-span-4">
        <div className="follow-header lg:sticky lg:top-[calc(var(--header-offset)+2rem)]">
          <p className="eyebrow">Client care</p>
          <h1 className="display mt-3 text-[2.6rem] lg:text-[3.6rem]">How we look after you</h1>
          <ul className="mt-8 space-y-1">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="inline-flex min-h-10 items-center text-ink hover:text-rose">
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="lg:col-span-7 lg:col-start-6">
        {SECTIONS.map((s) => (
          <section key={s.id} id={s.id} className="scroll-mt-28 border-t border-hairline py-10">
            <h2 className="display text-[2rem]">{s.title}</h2>
            {s.body.map((p) => (
              <p key={p} className="lede mt-4">
                {p}
              </p>
            ))}
          </section>
        ))}
        <div className="border-t border-hairline pt-10">
          <Link href="/appointments" className="btn">
            Speak to the atelier
          </Link>
        </div>
      </div>
    </div>
  );
}
