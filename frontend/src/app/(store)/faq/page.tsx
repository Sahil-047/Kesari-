import type { Metadata } from "next";
import Link from "next/link";
import Photo from "@/components/store/Photo";
import { getPage } from "@/lib/store/data";
import { FAQ_CATEGORIES } from "@/lib/store/faq";
import { siteSettings, whatsappLink } from "@/lib/store/site";

export const metadata: Metadata = {
  title: "Frequently asked questions | Kesari by Bhumika Patel",
  description:
    "Answers to your questions about Kesari collections, orders, customisation, fittings, shipping, exchanges and garment care.",
};

export default async function FaqPage() {
  const { contact } = siteSettings(await getPage("site"));
  const whatsapp = whatsappLink(contact.whatsapp, "Hello Kesari, I would like some assistance from the Client Care team.");

  return (
    <div className="container-x max-w-4xl pb-16 pt-8 lg:pb-24 lg:pt-10">
      <header className="mb-5 text-center lg:mb-6">
        <h1 className="display text-[2.5rem] lg:text-[3.2rem]">Frequently asked questions</h1>
        <p className="eyebrow mt-3">Kesari by Bhumika Patel</p>
      </header>

      <div className="relative aspect-video overflow-hidden rounded-lg bg-champagne lg:aspect-[12/5]">
        <Photo
          src="/lookbook/maharani-lehenga.jpg"
          alt="The Kesari Maharani bridal lehenga with gold embroidery and a red veil"
          sizes="(max-width: 895px) 100vw, 896px"
          position="50% 43%"
          priority
        />
      </div>

      <section aria-labelledby="faq-topics" className="mt-6 lg:mt-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 id="faq-topics" className="display text-[2rem] lg:text-[2.6rem]">How may we assist you?</h2>
          <p className="lede mt-3">
            We believe every special occasion deserves a thoughtful experience. Explore our frequently asked questions to
            learn more about our collections, customisation, measurements, orders, shipping and customer care.
          </p>
        </div>

        <div className="mt-6 border-t border-hairline lg:mt-8">
          {FAQ_CATEGORIES.map((category) => (
            <details key={category.id} id={category.id} className="acc border-b border-hairline">
              <summary className="min-h-16 gap-4 px-1 py-4 font-serif text-[1.35rem] font-semibold leading-snug text-burgundy hover:text-rose lg:min-h-[4.5rem] lg:px-2 lg:text-[1.55rem]">
                {category.title}
              </summary>
              <div className="mb-5 ml-3 border-l border-gold/40 pl-4 lg:mb-7 lg:ml-5 lg:pl-6">
                {category.questions.map((faq) => (
                  <details key={faq.id} id={`faq-question-${faq.id}`} className="acc border-t border-hairline first:border-t-0">
                    <summary className="gap-4 py-3 text-[1.1rem] font-semibold leading-snug text-ink hover:text-rose lg:text-[1.2rem]">
                      {faq.question}
                    </summary>
                    <div className="space-y-3 pb-5 pr-4 text-ink-muted lg:pr-8">
                      {faq.answer.map((paragraph, index) => (
                        <p key={index} className="lede">{paragraph}</p>
                      ))}
                      {faq.link ? (
                        <Link href={faq.link.href} className="inline-flex min-h-11 items-center text-burgundy underline underline-offset-4 hover:text-rose">
                          {faq.link.label}
                        </Link>
                      ) : null}
                    </div>
                  </details>
                ))}
              </div>
            </details>
          ))}
        </div>
      </section>

      <div className="mt-10 text-center lg:mt-12">
        <p className="lede">Still need assistance?</p>
        <Link
          href={whatsapp ?? "/appointments"}
          target={whatsapp ? "_blank" : undefined}
          rel={whatsapp ? "noreferrer" : undefined}
          className="inline-flex min-h-11 items-center text-[1.1rem] text-burgundy underline underline-offset-4 hover:text-rose"
        >
          Connect with our Client Care team
        </Link>
        {contact.email || contact.phone ? (
          <div className="flex flex-wrap items-center justify-center gap-x-6 text-ink-muted">
            {contact.email ? (
              <a href={`mailto:${contact.email}`} className="inline-flex min-h-11 items-center break-all hover:text-rose">
                {contact.email}
              </a>
            ) : null}
            {contact.phone ? (
              <a href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`} className="inline-flex min-h-11 items-center hover:text-rose">
                {contact.phone}
              </a>
            ) : null}
          </div>
        ) : null}
        <div className="mt-8">
          <p className="eyebrow">Kesari by Bhumika Patel</p>
          <p className="mt-2 font-serif text-[1.12rem] italic text-ink-muted">Crafted with artistry. Created for your special moments.</p>
        </div>
      </div>
    </div>
  );
}
