import type { ReactNode } from "react";
import { str, type Section } from "@/lib/cms/sections";

/* Shared storefront headings, body copy and actions. */

export const TITLE = "text-title font-medium leading-[1.1] tracking-[-0.02em] text-burgundy ";
export const BODY = "text-body leading-relaxed text-ink-muted";
export const SOLID =
  "inline-flex min-h-12 items-center justify-center bg-burgundy px-8 text-ui font-semibold text-ivory transition-colors duration-300 hover:bg-rose";
/** A link in plain text, beside or below the button. */
export const QUIET =
  "inline-flex min-h-11 items-center text-ui text-burgundy transition-colors duration-300 hover:text-rose";
/** A photograph beside text, filling one screen on desktop. */
export const TALL = "relative aspect-[4/5] overflow-hidden bg-champagne lg:aspect-auto lg:h-[calc(100svh-var(--header-h)-1.5rem)] lg:max-h-[60rem] lg:min-h-[38rem]";

export function Heading({ s, first, children }: { s: Section; first: boolean; children?: ReactNode }) {
  const H = first ? "h1" : "h2";
  const eyebrow = str(s.settings, "eyebrow");
  return (
    <div>
      {eyebrow ? <p className="mb-2 text-ui text-ink-muted">{eyebrow}</p> : null}
      <H id={`${s.id}-t`} className={TITLE}>
        {str(s.settings, "title")}
      </H>
      {children}
    </div>
  );
}
