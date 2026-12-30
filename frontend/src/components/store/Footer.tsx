"use client";

import Link from "next/link";
import { Fragment, useState, type CSSProperties, type FormEvent } from "react";
import { useCatalogue, useSite } from "@/context/CatalogueContext";
import { footerColumns, outside } from "@/lib/store/navigation";
import { findProblems, pointOut, rules } from "@/lib/store/forms";
import { NAV_TYPE } from "@/lib/store/shopFont";
import { whatsappLink } from "@/lib/store/site";
import FooterName from "./FooterName";
import SocialLinks from "./SocialLinks";

const LINK = "inline-flex min-h-10 items-center py-1.5 text-ui leading-snug text-ivory/80 transition-colors duration-300 hover:text-ivory lg:min-h-9 lg:py-1";

/** Places either side of the letter on a wide computer, from the outside in. */
const SIDES = {
  1: "xl:col-start-1",
  2: "xl:col-start-2",
  4: "xl:col-start-4 xl:text-right",
  5: "xl:col-start-5 xl:whitespace-nowrap xl:text-right",
} as const;
const BESIDE: Record<number, (keyof typeof SIDES)[]> = { 1: [1], 2: [1, 5], 3: [1, 2, 5], 4: [1, 2, 4, 5] };

/** The groups on a computer for each place of the letter; `--n` is how many there are. */
const GRID = {
  middle: "md:grid-cols-[repeat(var(--n),minmax(0,1fr))] md:gap-y-16 xl:grid-cols-[13.5rem_minmax(0,1fr)_29rem_minmax(0,1fr)_13.5rem] xl:gap-x-6",
  top: "md:grid-cols-[repeat(var(--n),minmax(0,1fr))] md:gap-y-16",
  side: "md:grid-cols-[repeat(var(--n),minmax(0,1fr))] md:gap-y-16 xl:grid-cols-[minmax(20rem,27rem)_repeat(var(--n),minmax(0,1fr))] xl:gap-x-10",
} as const;
const LETTER = {
  middle: "mx-auto text-center xl:col-span-1 xl:col-start-3 xl:row-start-1",
  top: "mx-auto text-center",
  side: "max-xl:mx-auto max-xl:text-center xl:col-span-1 xl:row-start-1",
} as const;

/** On a phone a long group takes the full width, in two columns; short ones stand in pairs, and one left without a pair takes the full width too. */
function wideOnPhone(columns: { links: unknown[] }[], long: boolean[]) {
  const wide = columns.map((c, i) => long[i] || c.links.length > 5);
  let pair = false;
  wide.forEach((w, i) => {
    if (w) pair = false;
    else if (pair) pair = false;
    else if (i + 1 < wide.length && !wide[i + 1]) pair = true;
    else wide[i] = true;
  });
  return wide;
}

/**
 * 12 · Newsletter and footer, as set in the Studio: groups of links, the letter in
 * the middle, above or beside them, and the house's name below between the small print.
 */
export default function Footer() {
  const site = useSite();
  const { letter, social, name, left, right } = site.footer;
  const columns = footerColumns(useCatalogue(), site);
  // More groups than two on each side do not fit beside the letter: it goes above them.
  const place = letter?.place === "middle" && columns.length > 4 ? "top" : (letter?.place ?? "top");
  const beside = letter && place === "middle" ? BESIDE[columns.length] : undefined;
  const wide = wideOnPhone(columns, columns.map((c) => c.auto));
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
    <footer className={`${NAV_TYPE} site-footer overflow-hidden bg-burgundy px-4 pt-14 text-ivory lg:px-5 lg:pt-20`}>
      <div className={`grid grid-cols-2 gap-x-5 gap-y-9 ${GRID[place]}`} style={{ "--n": Math.max(1, columns.length) } as CSSProperties}>
        {letter ? (
          <section aria-label={letter.title || "Newsletter"} className={`col-span-full w-full max-w-[29rem] max-md:mb-3 ${LETTER[place]}`}>
            {letter.title ? <h2 className="text-title font-medium leading-[1.05] tracking-[-0.02em]">{letter.title}</h2> : null}
            {letter.text ? <p className="mt-3 text-balance text-lead leading-snug text-ivory/75">{letter.text}</p> : null}
            {sent ? (
              <p role="status" className={`mt-7 flex min-h-12 items-center text-body ${place === "side" ? "max-xl:justify-center" : "justify-center"}`}>
                {letter.thanks || "Thank you."}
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
                  placeholder={letter.hint}
                  className="min-h-12 min-w-0 flex-1 bg-ivory/10 px-4 text-body text-ivory transition-colors duration-300 placeholder:text-ivory/70 hover:bg-ivory/15 focus-visible:bg-ivory/20 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ivory"
                />
                <button type="submit" className="action min-h-12 shrink-0 bg-ivory px-6 text-ui font-semibold text-burgundy transition-colors duration-300 hover:bg-champagne">
                  {letter.button}
                </button>
              </form>
            )}
            {social.place === "letter" ? <SocialLinks links={social.links} className={`mt-6 ${place === "side" ? "max-xl:justify-center xl:-ml-2.5" : "justify-center"}`} /> : null}
          </section>
        ) : null}

        <nav aria-label="Footer" className="contents">
          {columns.map((c, i) => (
            <div key={i} className={`min-w-0 ${wide[i] ? "max-md:col-span-2" : ""} ${beside ? `xl:row-start-1 ${SIDES[beside[i]]}` : ""}`}>
              {c.title ? <p className="mb-2 text-ui text-ivory/65">{c.title}</p> : null}
              <ul className={wide[i] ? "max-md:grid max-md:grid-cols-2 max-md:gap-x-5" : ""}>
                {c.links.map((l) => (
                  <li key={l.href + l.label} className={`min-w-0 ${l.href.startsWith("mailto:") ? "max-md:col-span-2" : ""}`}>
                    {!l.href ? (
                      <p className="whitespace-pre-line text-balance py-2 text-ui leading-snug text-ivory/80">{l.label}</p>
                    ) : l.href.startsWith("/") ? (
                      <Link href={l.href} className={LINK}>
                        {l.label}
                      </Link>
                    ) : (
                      <a href={l.href} {...outside(l.href)} className={`${LINK} whitespace-pre-line text-balance [overflow-wrap:anywhere]`}>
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
      {social.place === "below" ? <SocialLinks links={social.links} className="mt-10 justify-center" /> : null}

      <div className="mt-14 grid grid-cols-[auto_1fr] items-end gap-x-5 gap-y-6 pb-6 text-meta text-ivory/75 lg:mt-16 lg:grid-cols-[1fr_auto_1fr] lg:pb-8">
        {name ? <FooterName name={name} /> : null}
        <p className="leading-snug lg:col-start-1 lg:row-start-1">
          <span>{left}</span>
        </p>
        <p className="text-right leading-snug lg:col-start-3 lg:row-start-1">
          {/* Clear of the WhatsApp button, which stands in this corner. */}
          <span className={whatsappLink(site.contact.whatsapp, "") ? "inline-block pr-16" : ""}>{right}</span>
        </p>
      </div>
    </footer>
  );
}
