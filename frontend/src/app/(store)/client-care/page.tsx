import type { Metadata } from "next";
import Link from "next/link";
import { CLIENT_CARE_SECTIONS } from "@/lib/store/faq";

export const metadata: Metadata = {
  title: "Client care | Kesari by Bhumika Patel",
  description: "Shipping, international duties, returns and exchanges, alterations and fitting, sizing and garment care policies.",
};

export default function ClientCarePage() {
  return (
    <div className="container-x grid gap-12 pb-24 pt-10 lg:grid-cols-12 lg:pt-16">
      <div className="lg:col-span-4">
        <div className="follow-header lg:sticky lg:top-[calc(var(--header-offset)+2rem)]">
          <p className="eyebrow">Client care</p>
          <h1 className="display mt-3 text-[2.6rem] lg:text-[3.6rem]">How we look after you</h1>
          <ul className="mt-8 space-y-1">
            {CLIENT_CARE_SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="inline-flex min-h-10 items-center text-ink hover:text-rose">
                  {s.title}
                </a>
              </li>
            ))}
            <li>
              <Link href="/faq" className="inline-flex min-h-10 items-center text-ink hover:text-rose">
                Frequently asked questions
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="lg:col-span-7 lg:col-start-6">
        {CLIENT_CARE_SECTIONS.map((s) => (
          <section key={s.id} id={s.id} className="scroll-mt-28 border-t border-hairline py-10">
            <h2 className="display text-[2rem]">{s.title}</h2>
            {s.topics.map((topic) => (
              <div key={topic.title} className="mt-6">
                <h3 className="font-serif text-xl font-semibold text-ink">{topic.title}</h3>
                {topic.body.map((p) => (
                  <p key={p} className="lede mt-3">
                    {p}
                  </p>
                ))}
              </div>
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
