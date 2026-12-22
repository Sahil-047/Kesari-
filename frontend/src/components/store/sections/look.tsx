import type { ReactNode } from "react";
import { str, type Section } from "@/lib/cms/sections";

/* The large, light type and the one solid button shared by the pages in the shop's manner. */

export const TITLE = "text-[2.75rem] font-light leading-[1.1] tracking-[-0.03em] text-burgundy lg:text-[3.75rem]";
export const BODY = "text-[1.0625rem] leading-relaxed text-ink-muted";
export const SOLID =
  "inline-flex min-h-12 items-center justify-center bg-burgundy px-8 text-[0.9375rem] text-ivory transition-colors duration-300 hover:bg-rose";
/** A link in plain text, beside or below the button. */
export const QUIET =
  "inline-flex min-h-11 items-center text-[0.9375rem] text-burgundy transition-colors duration-300 hover:text-rose";
/** A photograph beside text, filling one screen on desktop. */
export const TALL = "relative aspect-[4/5] overflow-hidden bg-champagne lg:aspect-auto lg:h-[calc(100svh-var(--header-h)-1.5rem)] lg:max-h-[60rem] lg:min-h-[38rem]";

export function Heading({ s, first, children }: { s: Section; first: boolean; children?: ReactNode }) {
  const H = first ? "h1" : "h2";
  const eyebrow = str(s.settings, "eyebrow");
  return (
    <div>
      {eyebrow ? <p className="mb-2 text-[0.9375rem] text-ink-muted">{eyebrow}</p> : null}
      <H id={`${s.id}-t`} className={TITLE}>
        {str(s.settings, "title")}
      </H>
      {children}
    </div>
  );
}
