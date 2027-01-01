import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import Photo from "@/components/store/Photo";
import { panelColours } from "@/lib/cms/design";
import { mediaUrl, str, type MediaValue, type Section } from "@/lib/cms/sections";
import { outside, safeHref } from "@/lib/store/navigation";
import { SHOP } from "@/lib/store/shopFont";
import type { SectionProps } from "./editorial";
import { SOLID, TITLE } from "./look";

/*
 * The sections of the World of Kesari page: photographs and coloured panels, edge to edge,
 * and nothing moves. Every photo, word, colour and side comes from the Studio; a photo or
 * a text left out gives its place to the rest. On a computer the photograph beside a long
 * text grows with it, so no gap opens.
 */

const PANEL = "section-words section-room flex flex-col items-center justify-center px-6 py-14 text-center lg:px-12 lg:py-16";
const CHAMPAGNE = "#eadfc8";
const IVORY = "#fbf7ee";
const BURGUNDY = "#5b1a2c";
/** What stays in view of the page's first photographs; a photo cropped in the Studio is centred on its crop. */
const FOCUS: Record<string, string> = { "/world/courtyard.jpg": "56% 60%", "/world/petals.jpg": "45% 50%", "/world/couple.jpg": "72% 50%" };
const HALF = "(min-width: 1024px) 60vw, 150vw";

const words = (s: Section, key: string) => str(s.settings, key).trim();

/** A photograph of the section, filling its place, or nothing. */
function Still({ s, name, sizes, className, first }: { s: Section; name: string; sizes: string; className: string; first?: boolean }) {
  const src = mediaUrl(s.settings, name);
  if (!src) return null;
  return (
    <div className={`relative overflow-hidden bg-champagne ${className}`}>
      <Photo src={src} alt={(s.settings[name] as MediaValue)?.alt ?? ""} sizes={sizes} priority={first} position={FOCUS[src]} />
    </div>
  );
}

const colours = (s: Section, ground: string) => panelColours(s.settings.background, s.settings.colour, ground) as CSSProperties | undefined;

/** A panel with a heading, a text and a button; what is left blank in the Studio is left out. */
function Words({ s, first, ground, className = "" }: { s: Section; first: boolean; ground: string; className?: string }) {
  const H = first ? "h1" : "h2";
  const [title, body, label, href] = [words(s, "title"), words(s, "body"), words(s, "buttonLabel"), safeHref(words(s, "buttonHref"))];
  if (!title && !body && !(label && href)) return null;
  return (
    <div className={`${PANEL} gap-6 ${className}`} style={colours(s, ground)}>
      {title ? <H className={`${TITLE} whitespace-pre-line text-balance`}>{title}</H> : null}
      {body ? <p className="max-w-[32rem] whitespace-pre-line text-balance text-lead leading-relaxed text-ink">{body}</p> : null}
      {label && href ? (
        <Link href={href} {...outside(href)} className={`${SOLID} mt-3`}>
          {label}
        </Link>
      ) : null}
    </div>
  );
}

/** Large words between two tall photographs. */
export function WorldOpening({ s, first }: SectionProps) {
  const H = first ? "h1" : "h2";
  const count = [mediaUrl(s.settings, "left"), mediaUrl(s.settings, "right")].filter(Boolean).length;
  const photo = count === 2 ? "aspect-[calc(0.75/var(--tall,1))] lg:aspect-auto" : "aspect-[calc(0.8/var(--tall,1))] sm:aspect-[calc(1.5/var(--tall,1))] lg:aspect-auto";
  const sizes = count === 2 ? "(min-width: 1024px) 38vw, 50vw" : HALF;
  const wordless = !["eyebrow", "title", "by"].some((name) => words(s, name));
  if (wordless && !count) return null;
  return (
    <section
      className={`${SHOP} section-grid grid lg:min-h-[calc(max(36rem,calc(100svh-var(--announce-h)-var(--header-h)))*var(--tall,1))] ${
        count === 2 ? `grid-cols-2 ${wordless ? "" : "lg:grid-cols-[1fr_1.4fr_1fr]"}` : count && !wordless ? "lg:grid-cols-2" : ""
      }`}
    >
      <Still s={s} name="left" sizes={sizes} first={first} className={photo} />
      <div hidden={wordless} className={`${PANEL} order-last min-h-[calc(24rem*var(--tall,1))] bg-burgundy text-ivory lg:order-none ${count === 2 ? "col-span-2 lg:col-span-1" : ""}`} style={colours(s, BURGUNDY)}>
        {words(s, "eyebrow") ? <p className="small-line mb-5 text-ui text-ivory/75">{words(s, "eyebrow")}</p> : null}
        {words(s, "title") ? (
          <H className="whitespace-pre-line text-balance text-display font-medium lg:text-[calc(clamp(3.25rem,5.5vw,7rem)*var(--size-heading))] leading-[1.02] tracking-[-0.02em]">{words(s, "title")}</H>
        ) : null}
        {words(s, "by") ? <p className="mt-9 text-lead text-ivory/75">{words(s, "by")}</p> : null}
      </div>
      <Still s={s} name="right" sizes={sizes} first={first} className={photo} />
    </section>
  );
}

const SHAPES: Record<string, string> = {
  wide: "aspect-[calc(0.8/var(--tall,1))] sm:aspect-[calc(1.5/var(--tall,1))] lg:aspect-[calc(16/9/var(--tall,1))]",
  low: "aspect-[calc(1/var(--tall,1))] sm:aspect-[calc(2/var(--tall,1))] lg:aspect-[calc(2.5/var(--tall,1))]",
  screen: "h-[calc((100svh-var(--header-h))*var(--tall,1))] min-h-[calc(26rem*var(--tall,1))]",
};

/** One photograph across the page. */
export function WorldPhoto({ s, first }: SectionProps) {
  return <Still s={s} name="image" sizes="(min-width: 1024px) 100vw, 190vw" first={first} className={SHAPES[words(s, "shape")] ?? SHAPES.wide} />;
}

/** Words on a coloured panel, and a photograph on the side chosen for it. */
export function WorldBeside({ s, first }: SectionProps) {
  const left = words(s, "side") === "left";
  const photo = Boolean(mediaUrl(s.settings, "image"));
  const text = Words({ s, first, ground: CHAMPAGNE, className: "bg-champagne" });
  const still: ReactNode = <Still key="photo" s={s} name="image" sizes={HALF} first={first} className={text ? "aspect-[calc(1/var(--tall,1))] sm:aspect-[calc(1.5/var(--tall,1))] lg:aspect-auto" : SHAPES.wide} />;
  if (!photo || !text) return <section className={SHOP}>{photo ? still : text}</section>;
  return (
    <section className={`${SHOP} section-grid grid lg:min-h-[calc(39vw*var(--tall,1))] ${left ? "lg:grid-cols-[7fr_5fr]" : "lg:grid-cols-[5fr_7fr]"}`}>
      {left ? still : text}
      {left ? text : still}
    </section>
  );
}

/** A large photograph beside words with two small ones under them. */
export function WorldCraft({ s, first }: SectionProps) {
  const right = words(s, "side") === "right";
  const large = Boolean(mediaUrl(s.settings, "image"));
  const small = [mediaUrl(s.settings, "first"), mediaUrl(s.settings, "second")].filter(Boolean).length;
  const text = Words({ s, first, ground: IVORY, className: "col-span-2" });
  const aspect = small === 1 ? "col-span-2 aspect-[2/1]" : "aspect-square";
  const sizes = `(min-width: 1024px) ${large && small === 2 ? 25 : 50}vw, ${small === 1 ? 100 : 50}vw`;
  const rest = Boolean(text) || small > 0;
  return (
    <section className={`${SHOP} section-grid grid ${large && rest ? "lg:min-h-[calc(50vw*var(--tall,1))] lg:grid-cols-2" : ""}`}>
      <Still s={s} name="image" sizes="(min-width: 1024px) 50vw, 100vw" first={first} className={rest ? `aspect-[calc(1/var(--tall,1))] lg:aspect-auto ${right ? "lg:order-last" : ""}` : SHAPES.wide} />
      {rest ? (
        <div className={`section-grid grid grid-cols-2 ${text && small ? "lg:grid-rows-[1fr_auto]" : ""}`}>
          {text}
          <Still s={s} name="first" sizes={sizes} className={aspect} />
          <Still s={s} name="second" sizes={sizes} className={aspect} />
        </div>
      ) : null}
    </section>
  );
}
