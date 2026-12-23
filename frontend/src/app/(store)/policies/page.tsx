import type { Metadata } from "next";
import ClientCareContact from "@/components/store/ClientCareContact";
import { policies } from "@/lib/store/policies";
import { policySections } from "@/lib/store/policySections";

export const metadata: Metadata = {
  title: "Website Policies | Kesari by Bhumika Patel",
  description: "Explore garment care, shipping, returns and exchanges, fittings, alterations and international customs and duties at Kesari by Bhumika Patel.",
};

function Contents() {
  return (
    <nav aria-label="Policy sections">
      <ol className="mt-3 divide-y divide-gold/25">
        {policySections.map(({ id, title }, index) => (
          <li key={id}>
            <a href={`#${id}`} className="flex min-h-12 items-baseline gap-4 py-3 leading-snug hover:text-burgundy">
              <span aria-hidden className="text-sm tabular-nums text-gold-deep">0{index + 1}</span>
              {title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export default function PoliciesPage() {
  return (
    <div className="container-x max-w-6xl pb-20 lg:pb-28">
      <header id="policies" className="scroll-mt-28 py-10 text-center lg:py-16">
        <p className="eyebrow">Kesari by Bhumika Patel</p>
        <h1 className="display mt-3 text-[2.6rem] lg:text-[3.6rem]">Website Policies</h1>
        <p className="lede mx-auto mt-3 max-w-xl">
          A guide to caring for your ensemble and understanding our shipping, exchange, fitting and international order policies.
        </p>
      </header>
      <div className="grid items-start lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-20">
        <aside className="follow-header sticky top-[calc(var(--header-offset)+2rem)] hidden border-t border-gold/40 pt-7 lg:block">
          <p className="eyebrow">On this page</p>
          <Contents />
        </aside>
        <details className="acc border-t border-gold/40 lg:hidden">
          <summary className="text-lg font-semibold text-burgundy">On this page</summary>
          <Contents />
        </details>
        <div className="min-w-0">
          {policySections.map(({ id, title }, index) => (
            <section key={id} id={id} aria-labelledby={`${id}-title`} className="scroll-mt-28 border-t border-gold/40 py-8 lg:py-10">
              <h2 id={`${id}-title`} className="display text-[2rem] lg:text-[2.4rem]">{index + 1}. {title}</h2>
              <div className="text-[1.0625rem] leading-relaxed text-ink-muted">
                {policies[id].map((block, i) => {
                  if (typeof block === "string") return <p key={i} className="mt-4">{block}</p>;
                  if ("heading" in block) return <h3 key={i} className="mt-7 text-xl font-semibold text-ink">{block.heading}</h3>;
                  return (
                    <ul key={i} className="mt-3 list-disc space-y-2 pl-5 marker:text-gold-deep">
                      {block.list.map((text) => <li key={text} className="pl-1">{text}</li>)}
                    </ul>
                  );
                })}
              </div>
              <a href="#policies" className="mt-5 inline-flex min-h-11 items-center text-burgundy underline underline-offset-4 lg:hidden">Back to top</a>
            </section>
          ))}
          <ClientCareContact />
        </div>
      </div>
    </div>
  );
}
