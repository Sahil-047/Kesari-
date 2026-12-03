"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useCatalogue, useSite } from "@/context/CatalogueContext";
import { footerColumns } from "@/lib/store/navigation";
import CountrySelect from "./CountrySelect";
import Logo from "./Logo";

/**
 * 12 · Newsletter and footer.
 * Email signup with an optional WhatsApp opt-in; Shop, House, Client care,
 * Contact columns (accordions on mobile); country selector.
 */
/** `tagline` comes from the CMS (the founder-story quote), passed in by the store layout. */
export default function Footer({ tagline }: { tagline?: string }) {
  const FOOTER_COLUMNS = footerColumns(useCatalogue());
  const { contact } = useSite();
  const SOCIAL = contact.instagram ? [{ label: "Instagram", href: contact.instagram }] : [];
  const [sent, setSent] = useState(false);
  const [whatsapp, setWhatsapp] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // TODO(backend): POST the signup once the newsletter endpoint exists.
    setSent(true);
  };

  return (
    <footer className="bg-burgundy text-ivory">
      <section className="container-x grid gap-10 border-b border-ivory/15 py-16 lg:grid-cols-12 lg:py-20" aria-labelledby="newsletter-title">
        <div className="lg:col-span-5">
          <p className="eyebrow !text-gold">The Kesari letter</p>
          <h2 id="newsletter-title" className="display mt-3 text-[2rem] !text-ivory lg:text-[2.6rem]">
            New collections, sittings and stories from the atelier.
          </h2>
        </div>
        <div className="lg:col-span-6 lg:col-start-7">
          {sent ? (
            <p role="status" className="font-serif text-2xl text-champagne">
              Thank you. The next letter will find you.
            </p>
          ) : (
            <form onSubmit={onSubmit} className="space-y-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                <label className="flex-1">
                  <span className="field-label !text-champagne/80">Email</span>
                  <input
                    type="email"
                    name="email"
                    required
                    autoComplete="email"
                    inputMode="email"
                    className="field !border-ivory/40 !text-ivory focus:!border-ivory"
                  />
                </label>
                <button type="submit" className="btn btn-light shrink-0">
                  Subscribe
                </button>
              </div>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-champagne">
                <input
                  type="checkbox"
                  checked={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.checked)}
                  className="h-4 w-4 accent-[var(--gold)]"
                />
                Also send updates on WhatsApp
              </label>
              {whatsapp ? (
                <label className="block">
                  <span className="field-label !text-champagne/80">WhatsApp number</span>
                  <input
                    type="tel"
                    name="whatsapp"
                    autoComplete="tel"
                    inputMode="tel"
                    className="field !border-ivory/40 !text-ivory focus:!border-ivory"
                  />
                </label>
              ) : null}
            </form>
          )}
        </div>
      </section>

      <div className="container-x py-12 lg:py-16">
        {/* Desktop: four columns */}
        <div className="hidden gap-8 lg:grid lg:grid-cols-12">
          <div className="col-span-4">
            <div className="inline-block bg-ivory px-4 py-3">
              <Logo className="h-14 w-auto" />
            </div>
            {tagline ? <p className="mt-5 max-w-xs font-serif text-lg italic text-champagne">{tagline}</p> : null}
          </div>
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title} className="col-span-2">
              <p className="eyebrow mb-4 !text-gold">{col.title}</p>
              <ul className="space-y-1">
                {col.links.map((l) => (
                  <li key={l.href + l.label}>
                    <Link href={l.href} className="inline-flex min-h-9 items-center text-[0.95rem] text-ivory/85 hover:text-ivory">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Mobile: accordions */}
        <div className="lg:hidden">
          {FOOTER_COLUMNS.map((col) => (
            <details key={col.title} className="acc border-b border-ivory/15">
              <summary className="eyebrow !text-gold">{col.title}</summary>
              <ul className="pb-4">
                {col.links.map((l) => (
                  <li key={l.href + l.label}>
                    <Link href={l.href} className="flex min-h-11 items-center text-ivory/85">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-6 border-t border-ivory/15 pt-8 text-sm text-ivory/70 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3 [&_select]:!text-ivory [&_option]:text-ink">
            <span className="field-label !text-ivory/60">Ship to</span>
            <CountrySelect id="country" compact />
          </div>
          {SOCIAL.length ? (
            <ul className="flex gap-5">
              {SOCIAL.map((s) => (
                <li key={s.href}>
                  <a href={s.href} target="_blank" rel="noreferrer" className="hover:text-ivory">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
          <p>© Kesari by Bhumika Patel · Ahmedabad</p>
        </div>
      </div>
    </footer>
  );
}
