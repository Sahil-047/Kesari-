import type { ReactNode } from "react";
import { str, type Section } from "@/lib/cms/sections";

/* Shared storefront headings, body copy and actions. */

export const TITLE = "text-title font-medium leading-[1.1] tracking-[-0.02em] text-burgundy ";
export const BODY = "text-body leading-relaxed text-ink-muted";
export const SOLID =
  "action inline-flex min-h-12 items-center justify-center bg-burgundy px-8 text-ui font-semibold text-ivory transition-colors duration-300 hover:bg-rose";
/** A link in plain text, beside or below the button. */
export const QUIET =
  "inline-flex min-h-11 items-center text-ui text-burgundy transition-colors duration-300 hover:text-rose";
/** A button on a photograph. */
export const LIGHT =
  "action [text-shadow:none] inline-flex min-h-12 min-w-36 items-center justify-center bg-ivory px-8 text-ui font-semibold text-burgundy transition-colors duration-300 hover:bg-burgundy hover:text-ivory";
/**
 * The dark behind words on a photograph: as tall as the words, fading out above them over
 * `--fade` (their padding at the top), so any photograph keeps them readable.
 */
export const DIM =
  "[text-shadow:0_1px_1rem_rgba(42,33,30,0.45)] bg-[linear-gradient(to_top,rgba(42,33,30,0.86),rgba(42,33,30,0.56)_calc(100%_-_var(--fade)),rgba(42,33,30,0.2)_calc(100%_-_var(--fade)*0.45),transparent)]";
/** A photograph beside text, filling one screen on desktop. */
export const TALL = "relative aspect-[calc(0.8/var(--tall,1))] overflow-hidden bg-champagne lg:aspect-auto lg:h-[calc((100svh-var(--header-h))*var(--tall,1))] lg:max-h-[calc(60rem*var(--tall,1))] lg:min-h-[calc(38rem*var(--tall,1))]";

export function Heading({ s, first, children }: { s: Section; first: boolean; children?: ReactNode }) {
  const H = first ? "h1" : "h2";
  const eyebrow = str(s.settings, "eyebrow");
  return (
    <div>
      {eyebrow ? <p className="small-line mb-2 text-ui text-ink-muted">{eyebrow}</p> : null}
      <H id={`${s.id}-t`} className={TITLE}>
        {str(s.settings, "title")}
      </H>
      {children}
    </div>
  );
}
