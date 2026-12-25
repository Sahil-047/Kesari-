"use client";

import Link from "next/link";
import { Fragment, useState, type FormEvent } from "react";
import { useCatalogue, useSite } from "@/context/CatalogueContext";
import { footerColumns } from "@/lib/store/navigation";
import { findProblems, pointOut, rules } from "@/lib/store/forms";
import { NAV_TYPE } from "@/lib/store/shopFont";
import { whatsappLink } from "@/lib/store/site";

const LINK = "inline-flex min-h-10 items-center py-1.5 text-ui leading-snug text-ivory/80 transition-colors duration-300 hover:text-ivory lg:min-h-9 lg:py-1";

/** Each group's place: two either side of the letter on a computer. On a phone Shop and Contact take the full width, in two columns. */
const PLACE = [
  "max-md:col-span-2 xl:col-start-1",
  "xl:col-start-2",
  "xl:col-start-4 xl:text-right",
  "max-md:col-span-2 xl:col-start-5 xl:whitespace-nowrap xl:text-right",
];

/**
 * 12 · Newsletter and footer, balanced like the header: links on both sides, the
 * letter in the middle, and the house's name centred below between the small print.
 */
export default function Footer() {
  const { contact } = useSite();
  const whatsapp = whatsappLink(contact.whatsapp, "Hello Kesari");
  // Ways to reach the house, as set in the Studio.
  const direct = [
    ...(whatsapp ? [{ label: "WhatsApp", href: whatsapp }] : []),
    ...(contact.phone ? [{ label: contact.phone, href: `tel:${contact.phone.replace(/[^\d+]/g, "")}` }] : []),
    ...(contact.email ? [{ label: contact.email, href: `mailto:${contact.email}` }] : []),
    ...(contact.instagram ? [{ label: "Instagram", href: contact.instagram }] : []),
  ];
  const columns = footerColumns(useCatalogue()).map((c) => (c.title === "Contact" ? { ...c, links: [...c.links, ...direct] } : c));
  const [sent, setSent] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const found = findProblems(new FormData(e.currentTarget), { email: rules.email });
    if (found.email) return pointOut(e.currentTarget, found);
    // TODO(backend): POST the signup once the newsletter endpoint exists.
    setSent(true);
  };

  // No bottom padding on the footer itself: globals.css sets it, to clear the product page's fixed bar on a phone.
  return (
    <footer className={`${NAV_TYPE} overflow-hidden bg-burgundy px-4 pt-14 text-ivory lg:px-5 lg:pt-20`}>
      <div className="grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-4 md:gap-y-16 xl:grid-cols-[13.5rem_minmax(0,1fr)_29rem_minmax(0,1fr)_13.5rem] xl:gap-x-6">
        <section aria-labelledby="newsletter-title" className="col-span-full mx-auto w-full max-w-[29rem] text-center max-md:mb-3 xl:col-span-1 xl:col-start-3 xl:row-start-1">
          <h2 id="newsletter-title" className="text-title font-medium leading-[1.05] tracking-[-0.02em]">
            The Kesari letter
          </h2>
          <p className="mt-3 text-balance text-lead leading-snug text-ivory/75">New collections, sittings and stories from the atelier.</p>
          {sent ? (
            <p role="status" className="mt-7 flex min-h-12 items-center justify-center text-body">
              Thank you. The next letter will find you.
            </p>
          ) : (
            <form noValidate onSubmit={onSubmit} className="mt-7 flex text-left">
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                inputMode="email"
                aria-label="Email"
                placeholder="Your email"
                className="min-h-12 min-w-0 flex-1 bg-ivory/10 px-4 text-body text-ivory transition-colors duration-300 placeholder:text-ivory/70 hover:bg-ivory/15 focus-visible:bg-ivory/20 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ivory"
              />
              <button type="submit" className="min-h-12 shrink-0 bg-ivory px-6 text-ui font-semibold text-burgundy transition-colors duration-300 hover:bg-champagne">
                Subscribe
              </button>
            </form>
          )}
        </section>

        <nav aria-label="Footer" className="contents">
          {columns.map((c, i) => (
            <div key={c.title} className={`min-w-0 xl:row-start-1 ${PLACE[i]}`}>
              <p className="mb-2 text-ui text-ivory/65">{c.title}</p>
              <ul className={PLACE[i].startsWith("max-md:col-span-2") ? "max-md:grid max-md:grid-cols-2 max-md:gap-x-5" : ""}>
                {c.links.map((l) => (
                  <li key={l.href + l.label} className={`min-w-0 ${l.href.startsWith("mailto:") ? "max-md:col-span-2" : ""}`}>
                    {l.href.startsWith("/") ? (
                      <Link href={l.href} className={LINK}>
                        {l.label}
                      </Link>
                    ) : (
                      <a href={l.href} {...(l.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})} className={`${LINK} whitespace-normal [overflow-wrap:anywhere]`}>
                        {/* A long email breaks before the "@", not inside a word. */}
                        <span>
                          {l.label.split(/(?=@)/).map((part) => (
                            <Fragment key={part}>
                              {part}
                              <wbr />
                            </Fragment>
                          ))}
                        </span>
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="mt-14 grid grid-cols-[auto_1fr] items-end gap-x-5 gap-y-6 pb-6 text-meta text-ivory/75 lg:mt-16 lg:grid-cols-[1fr_auto_1fr] lg:pb-8">
        {/* The house's name at a fixed size for each screen: phone, tablet, computer, wide computer. */}
        <p
          aria-hidden
          className="select-none whitespace-nowrap pr-[0.055em] text-center text-[8rem] font-normal leading-[0.76] tracking-[-0.055em] text-ivory max-lg:col-span-2 max-[359px]:text-[7rem] md:text-[13rem] lg:col-start-2 lg:row-start-1 xl:text-[17rem] 2xl:text-[21rem]"
        >
          Kesari
        </p>
        <p className="leading-snug lg:col-start-1 lg:row-start-1">© Kesari by Bhumika Patel</p>
        <p className="text-right leading-snug lg:col-start-3 lg:row-start-1">Ahmedabad</p>
      </div>
    </footer>
  );
}
