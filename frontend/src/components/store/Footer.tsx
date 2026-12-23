"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useCatalogue, useSite } from "@/context/CatalogueContext";
import { footerColumns } from "@/lib/store/navigation";
import { findProblems, pointOut, rules } from "@/lib/store/forms";
import { NAV_TYPE } from "@/lib/store/shopFont";
import { whatsappLink } from "@/lib/store/site";
import CountrySelect from "./CountrySelect";

const LINK = "inline-flex min-h-10 items-center text-[0.9375rem] text-ivory/80 transition-colors duration-300 hover:text-ivory lg:min-h-9";

/**
 * 12 · Newsletter and footer: one email row, the links in plain columns, and
 * the house's name across the bottom.
 */
/** `tagline` comes from the CMS (the founder-story quote), passed in by the store layout. */
export default function Footer({ tagline }: { tagline?: string }) {
  const columns = footerColumns(useCatalogue());
  const { contact } = useSite();
  const whatsapp = whatsappLink(contact.whatsapp, "Hello Kesari");
  // Ways to reach the house, as set in the Studio.
  const direct = [
    ...(whatsapp ? [{ label: "WhatsApp", href: whatsapp }] : []),
    ...(contact.phone ? [{ label: contact.phone, href: `tel:${contact.phone.replace(/[^\d+]/g, "")}` }] : []),
    ...(contact.email ? [{ label: contact.email, href: `mailto:${contact.email}` }] : []),
    ...(contact.instagram ? [{ label: "Instagram", href: contact.instagram }] : []),
  ];
  const [sent, setSent] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const found = findProblems(new FormData(e.currentTarget), { email: rules.email });
    if (found.email) return pointOut(e.currentTarget, found);
    // TODO(backend): POST the signup once the newsletter endpoint exists.
    setSent(true);
  };

  return (
    <footer className={`${NAV_TYPE} overflow-hidden bg-burgundy px-4 pt-16 text-ivory lg:px-5 lg:pt-16`}>
      <div className="grid gap-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] xl:gap-10">
        <section aria-labelledby="newsletter-title" className="min-w-0">
          <h2 id="newsletter-title" className="text-[2.25rem] font-medium leading-[1.1] tracking-[-0.02em] lg:text-[2.75rem]">
            The Kesari letter
          </h2>
          <p className="mt-3 max-w-[26rem] text-pretty text-[1rem] leading-relaxed text-ivory/75">New collections, sittings and stories from the atelier.</p>
          {sent ? (
            <p role="status" className="mt-7 flex min-h-12 items-center text-[1.0625rem]">
              Thank you. The next letter will find you.
            </p>
          ) : (
            <form noValidate onSubmit={onSubmit} className="mt-7 flex max-w-[30rem]">
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                inputMode="email"
                aria-label="Email"
                placeholder="Your email"
                className="min-h-12 min-w-0 flex-1 bg-ivory/10 px-4 text-[1rem] text-ivory transition-colors duration-300 placeholder:text-ivory/70 hover:bg-ivory/15 focus-visible:bg-ivory/20 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ivory"
              />
              <button type="submit" className="min-h-12 shrink-0 bg-ivory px-6 text-[0.9375rem] font-semibold text-burgundy transition-colors duration-300 hover:bg-champagne">
                Subscribe
              </button>
            </form>
          )}
        </section>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-[1fr_1fr_1.15fr_1.55fr_1.2fr]">
          {columns.map((c) => (
            <div key={c.title} className="min-w-0">
              <p className="mb-2 text-[0.9375rem] text-ivory/70">
                {c.title === "Policies" ? <Link href="/policies" className="hover:text-ivory">Policies</Link> : c.title}
              </p>
              <ul>
                {c.links.map((l) => (
                  <li key={l.href + l.label}>
                    <Link href={l.href} className={LINK}>
                      {l.label}
                    </Link>
                  </li>
                ))}
                {c.title === "Contact"
                  ? direct.map((d) => (
                      <li key={d.href}>
                        <a href={d.href} {...(d.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})} className={`${LINK} break-all`}>
                          {d.label}
                        </a>
                      </li>
                    ))
                  : null}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="mt-14 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-[0.875rem] text-ivory/75 lg:mt-14">
        <div className="flex items-center gap-2">
          <span>Ship to</span>
          <CountrySelect className="text-ivory" />
        </div>
        {tagline ? <p className="max-lg:hidden">{tagline}</p> : null}
        <p>© Kesari by Bhumika Patel, Ahmedabad</p>
      </div>

      {/* The name fills the width: its size follows the screen. */}
      <p aria-hidden className="-ml-[0.084em] mt-5 select-none whitespace-nowrap text-[calc((100vw-2rem)/2.32)] font-normal leading-[0.76] tracking-[-0.055em] text-rose/45 lg:text-[calc((100vw-2.5rem)/2.32)]">
        Kesari
      </p>
      <div aria-hidden className="h-5 lg:h-8" />
    </footer>
  );
}
