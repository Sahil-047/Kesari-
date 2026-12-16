import Link from "next/link";
import Photo from "@/components/store/Photo";
import ShopGrid from "@/components/store/ShopGrid";
import SideRail from "@/components/store/SideRail";
import { mediaUrl, str, type Section } from "@/lib/cms/sections";
import type { Catalogue, Piece } from "@/lib/store/catalogue";
import { SHOP } from "@/lib/store/shopFont";
import { BODY, Heading, QUIET, SOLID, TALL, TITLE } from "./look";

/**
 * Storefront sections rendered from CMS settings, all in the shop's manner:
 * one light sans, photographs to the edge, no rules. Each takes the section,
 * the catalogue (for master data) and whether it opens the page (h1 vs h2).
 */
export type SectionProps = { s: Section; cat: Catalogue; first: boolean };

const PAD = "pb-20 lg:pb-28";

/** A section's title, centred above what it names. */
function Centred({ s, first, fallback }: { s: Section; first: boolean; fallback: string }) {
  const H = first ? "h1" : "h2";
  const eyebrow = str(s.settings, "eyebrow");
  return (
    <div className="px-4 pb-8 text-center lg:pb-10">
      {eyebrow ? <p className="mb-2 text-[0.9375rem] text-ink-muted">{eyebrow}</p> : null}
      <H id={`${s.id}-t`} className={TITLE}>
        {str(s.settings, "title", fallback)}
      </H>
    </div>
  );
}

function Film({ src, poster, focus }: { src: string; poster?: string; focus: string }) {
  return (
    <video
      className="absolute inset-0 h-full w-full object-cover motion-reduce:hidden"
      style={{ objectPosition: focus }}
      src={src}
      poster={poster}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden
    />
  );
}

/**
 * 3 · Main banner, one full screen. With both a photo and a film they stand side
 * by side on a computer, so upright pictures keep their heads; a phone shows the film.
 */
export function Hero({ s, first }: SectionProps) {
  const st = s.settings;
  const H = first ? "h1" : "h2";
  const video = mediaUrl(st, "video");
  const image = mediaUrl(st, "image");
  const eyebrow = str(st, "eyebrow");
  const line = str(st, "line");
  const primary = str(st, "primaryLabel");
  const secondary = str(st, "secondaryLabel");
  const both = Boolean(video && image);
  return (
    <section
      aria-labelledby={`${s.id}-t`}
      className={`${SHOP} relative mb-20 h-[80svh] min-h-[30rem] overflow-hidden bg-champagne lg:mb-28 lg:h-[calc(100svh-var(--announce-h)-var(--header-h))] lg:min-h-[36rem]`}
    >
      <div className={`absolute inset-0 grid ${both ? "lg:grid-cols-2" : ""}`}>
        {both ? (
          <div className="relative max-lg:hidden">
            <Photo src={image} alt="" sizes="50vw" priority={first} position="50% 75%" />
          </div>
        ) : null}
        <div className="relative overflow-hidden">
          <Photo src={image} alt="" sizes={both ? "(min-width: 1024px) 50vw, 100vw" : "100vw"} priority={first} position="50% 30%" />
          {video ? <Film src={video} poster={image || undefined} focus="50% 55%" /> : null}
        </div>
      </div>
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgba(42,33,30,0.78),rgba(42,33,30,0.42)_36%,transparent_72%)]" />
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center px-4 pb-10 text-center text-ivory lg:pb-12">
        {eyebrow ? <p className="text-[1rem] lg:text-[1.125rem]">{eyebrow}</p> : null}
        <H id={`${s.id}-t`} className="mt-2 text-balance text-[clamp(3.25rem,8.4vw,9rem)] font-light leading-[0.98] tracking-[-0.045em]">
          {str(st, "title")}
        </H>
        {line ? <p className="mt-4 max-w-[32rem] text-[1.0625rem] leading-relaxed">{line}</p> : null}
        {primary || secondary ? (
          <div className="mt-7 flex flex-wrap items-center justify-center gap-1.5">
            {primary ? (
              <Link href={str(st, "primaryHref", "/shop")} className={LIGHT}>
                {primary}
              </Link>
            ) : null}
            {secondary ? (
              <Link href={str(st, "secondaryHref", "/shop")} className={LIGHT}>
                {secondary}
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

const LIGHT = "inline-flex min-h-12 min-w-36 items-center justify-center bg-ivory px-8 text-[0.9375rem] text-burgundy transition-colors duration-300 hover:bg-burgundy hover:text-ivory";

/* 4 · Shop by category: tall photographs edge to edge; the one under the pointer opens wider. */
export function Categories({ s, cat, first }: SectionProps) {
  // Tiles chosen in the Studio (category + image from Files); otherwise every top-level category.
  const chosen = s.blocks
    .map((b) => ({ c: cat.category(str(b.settings, "category")), image: mediaUrl(b.settings, "image") }))
    .filter((t): t is { c: NonNullable<typeof t.c>; image: string } => Boolean(t.c));
  const tiles = chosen.length ? chosen.map((t) => ({ ...t.c, image: t.image || t.c.image })) : cat.topCategories;
  if (!tiles.length) return null;
  // A category without its own photo borrows the cover of its first product.
  const cover = (slug: string) => cat.inCategory(slug).find((p) => p.images[0])?.images[0] ?? "";
  // Up to four share the width; more keep that size and scroll sideways.
  const scrolls = tiles.length > 4;
  const tile = (c: (typeof tiles)[number]) => (
    <Link href={`/shop/${c.slug}`} className="group block">
      <div className={`relative overflow-hidden bg-champagne ${scrolls ? "aspect-[2/3]" : "aspect-[2/3] lg:aspect-auto lg:h-[calc(100svh-var(--header-h)-13rem)] lg:max-h-[48rem] lg:min-h-[28rem]"}`}>
        {/* Wide enough for a tall crop of a landscape photograph. */}
        <Photo src={c.image || cover(c.slug)} alt="" sizes="(min-width: 1024px) 62vw, 120vw" label={c.label} />
      </div>
      <h3 className="px-2.5 pt-3 text-[1.25rem] font-light tracking-[-0.01em] text-ink transition-colors duration-300 group-hover:text-burgundy lg:text-[1.625rem]">{c.label}</h3>
    </Link>
  );
  return (
    <section className={`${SHOP} ${PAD}`} aria-labelledby={`${s.id}-t`}>
      <Centred s={s} first={first} fallback="Shop by category" />
      {scrolls ? (
        <div className="[--gutter:0.375rem]">
          <SideRail label={str(s.settings, "title", "Shop by category")} className="!gap-1.5">
            {tiles.map((c) => (
              <li key={c.slug} className="w-[70vw] sm:w-[40vw] lg:w-[calc((100%-1.125rem)/4)]">
                {tile(c)}
              </li>
            ))}
          </SideRail>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-x-1.5 gap-y-7 px-1.5 lg:flex">
          {tiles.map((c, i) => (
            <li
              key={c.slug}
              className={`min-w-0 lg:flex-1 lg:transition-[flex-grow] lg:duration-700 lg:ease-out motion-reduce:lg:transition-none lg:can-hover:hover:grow-[1.55] ${
                i === tiles.length - 1 && i % 2 === 0 ? "max-lg:col-span-2" : ""
              }`}
            >
              {tile(c)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* 5 · Video highlight: a very large title on one half, the film on the other. */
export function FeaturedCollection({ s, first }: SectionProps) {
  const video = mediaUrl(s.settings, "video");
  const title = str(s.settings, "title");
  if (!video && !title) return null;
  const H = first ? "h1" : "h2";
  const eyebrow = str(s.settings, "eyebrow");
  const body = str(s.settings, "text");
  const linkLabel = str(s.settings, "linkLabel");
  return (
    <section className={`${SHOP} mb-20 bg-champagne/45 lg:mb-28 ${video ? "lg:grid lg:grid-cols-2" : ""}`} aria-labelledby={`${s.id}-t`}>
      {video ? (
        <div className="relative aspect-[9/16] max-h-[85svh] w-full overflow-hidden bg-champagne lg:order-last lg:aspect-auto lg:h-[calc(100svh-var(--header-h))] lg:max-h-[60rem] lg:min-h-[36rem]">
          <Film src={video} focus="50% 50%" />
        </div>
      ) : null}
      <div className="flex flex-col justify-between gap-10 px-4 py-10 lg:px-5 lg:py-8">
        {eyebrow ? <p className="text-[1rem] text-ink-muted lg:text-[1.125rem]">{eyebrow}</p> : null}
        <div className="mt-auto">
          <H id={`${s.id}-t`} className="text-[clamp(3.5rem,8.4vw,9rem)] font-light leading-[0.98] tracking-[-0.045em] text-burgundy">
            {title}
          </H>
          {body ? <p className={`mt-6 max-w-[30rem] text-pretty ${BODY}`}>{body}</p> : null}
          {linkLabel ? (
            <Link href={str(s.settings, "linkHref", "/shop")} className={`mt-8 ${SOLID}`}>
              {linkLabel}
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export function railPieces(s: Section, cat: Catalogue): Piece[] {
  const count = Number(s.settings.count) || 8;
  switch (str(s.settings, "source", "curated")) {
    case "chosen":
      return (Array.isArray(s.settings.products) ? s.settings.products : [])
        .map((slug) => cat.piece(String(slug)))
        .filter((p): p is Piece => Boolean(p));
    case "category":
      return cat.inCategory(str(s.settings, "category")).slice(0, count);
    case "new":
      return cat.where((p) => p.isNew).slice(0, count);
    case "ready":
      return cat.where((p) => p.status === "ready").slice(0, count);
    case "bridal":
      return cat.where((p) => p.occasions.includes("Bridal")).slice(0, count);
    default:
      return cat.curated(count);
  }
}

/** Where a grid's link leads when none is set: the list its products come from. */
function railHref(s: Section) {
  const own = str(s.settings, "linkHref");
  if (own) return own;
  const source = str(s.settings, "source");
  if (source === "new") return "/whats-new";
  return source === "category" && str(s.settings, "category") ? `/shop/${str(s.settings, "category")}` : "/shop";
}

/* 6 · Product showcase: the shop's own wall of pieces, hand-picked or from a list. */
export function ProductRail({ s, cat, first }: SectionProps) {
  const pieces = railPieces(s, cat);
  if (!pieces.length) return null;
  const linkLabel = str(s.settings, "linkLabel");
  return (
    <section className={`${SHOP} ${PAD}`} aria-labelledby={`${s.id}-t`}>
      <Centred s={s} first={first} fallback="Pieces" />
      <ShopGrid pieces={pieces} />
      {linkLabel ? (
        <p className="mt-10 text-center">
          <Link href={railHref(s)} className={SOLID}>
            {linkLabel}
          </Link>
        </p>
      ) : null}
    </section>
  );
}

/** How a sitting goes: the photograph beside its steps, set large, in order. */
export function BridalJourney({ s, first }: SectionProps) {
  const st = s.settings;
  const intro = str(st, "intro");
  const steps = s.blocks.filter((b) => str(b.settings, "title").trim());
  const primary = str(st, "primaryLabel");
  const secondary = str(st, "secondaryLabel");
  return (
    <section id="journey" aria-labelledby={`${s.id}-t`} className={`${SHOP} grid scroll-mt-[var(--header-h)] gap-x-1.5 px-1.5 pb-20 lg:grid-cols-2 lg:pb-28`}>
      <div className={TALL}>
        <Photo src={mediaUrl(st, "image")} alt="A Kesari bride" sizes="(min-width: 1024px) 50vw, 100vw" position="50% 60%" priority={first} />
      </div>
      <div className="flex flex-col justify-center gap-10 px-2.5 pt-10 lg:gap-7 lg:px-16 lg:py-0 xl:gap-12 xl:px-24">
        <Heading s={s} first={first}>
          {intro ? <p className={`mt-5 max-w-[30rem] ${BODY}`}>{intro}</p> : null}
        </Heading>
        {steps.length ? (
          <ol className="grid gap-7 lg:gap-5 xl:gap-7">
            {steps.map((b, i) => (
              <li key={b.id} className="grid grid-cols-[2.25rem_1fr] items-baseline lg:grid-cols-[3.5rem_1fr]">
                <span className="text-[0.9375rem] tabular-nums text-ink-muted">{i + 1}</span>
                <div>
                  <h3 className="text-[1.625rem] font-light leading-tight tracking-[-0.02em] text-ink lg:text-[2.25rem]">{str(b.settings, "title")}</h3>
                  {str(b.settings, "line") ? <p className="mt-2 max-w-[28rem] text-[1rem] leading-relaxed text-ink-muted">{str(b.settings, "line")}</p> : null}
                </div>
              </li>
            ))}
          </ol>
        ) : null}
        {primary || secondary ? (
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
            {primary ? (
              <Link href={str(st, "primaryHref", "/appointments")} className={SOLID}>
                {primary}
              </Link>
            ) : null}
            {secondary ? (
              <Link href={str(st, "secondaryHref", "/collections")} className={QUIET}>
                {secondary}
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

/* 8 · Craftsmanship: close-ups from the craft master list. */
export function Craftsmanship({ s, cat, first }: SectionProps) {
  // A heading over no pictures says nothing.
  if (!cat.crafts.length) return null;
  return (
    <section className={`${SHOP} ${PAD}`} aria-labelledby={`${s.id}-t`}>
      <Centred s={s} first={first} fallback="Craftsmanship" />
      {str(s.settings, "intro") ? <p className={`mx-auto -mt-4 max-w-[34rem] px-4 pb-10 text-center ${BODY}`}>{str(s.settings, "intro")}</p> : null}
      <ul className="grid grid-cols-2 gap-x-1.5 gap-y-7 px-1.5 lg:grid-cols-5">
        {cat.crafts.map((c) => (
          <li key={c.slug}>
            <div className="relative aspect-[3/4] overflow-hidden bg-champagne">
              <Photo src={c.image} alt={`${c.name} embroidery, close-up`} sizes="(min-width: 1024px) 34vw, 112vw" label={c.name} />
            </div>
            <h3 className="px-2.5 pt-3 text-[1.25rem] font-light text-ink">{c.name}</h3>
            {c.line ? <p className="px-2.5 pt-1 text-[0.9375rem] leading-relaxed text-ink-muted">{c.line}</p> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* 9 · Designer's story inside a page: the portrait beside the quote. */
export function World({ s, first }: SectionProps) {
  const st = s.settings;
  const H = first ? "h1" : "h2";
  const portrait = mediaUrl(st, "portrait") || mediaUrl(st, "atelier");
  const eyebrow = str(st, "eyebrow");
  const by = str(st, "attribution");
  const linkLabel = str(st, "linkLabel");
  return (
    <section aria-labelledby={`${s.id}-t`} className={`${SHOP} grid gap-x-1.5 px-1.5 ${PAD} ${portrait ? "lg:grid-cols-2" : ""}`}>
      {portrait ? (
        <div className={TALL}>
          <Photo src={portrait} alt={by} sizes="(min-width: 1024px) 80vw, 130vw" position="60% 40%" priority={first} />
        </div>
      ) : null}
      <div className="flex flex-col items-start justify-center px-2.5 pt-10 lg:px-16 lg:pt-0 xl:px-24">
        {eyebrow ? <p className="mb-2 text-[0.9375rem] text-ink-muted">{eyebrow}</p> : null}
        <H id={`${s.id}-t`} className={`text-balance ${TITLE}`}>
          {str(st, "quote")}
        </H>
        {str(st, "body") ? <p className={`mt-5 max-w-[32rem] text-pretty ${BODY}`}>{str(st, "body")}</p> : null}
        {by ? <p className="mt-4 text-[0.9375rem] text-ink-muted">{by}</p> : null}
        {linkLabel ? (
          <Link href={str(st, "linkHref", "/world-of-kesari")} className={`mt-5 ${QUIET}`}>
            {linkLabel}
          </Link>
        ) : null}
      </div>
    </section>
  );
}

/** Text at the left, one tall photograph at the right. */
export function ImageWithText({ s, first }: SectionProps) {
  const st = s.settings;
  const image = mediaUrl(st, "image");
  const body = str(st, "body");
  const button = str(st, "buttonLabel");
  return (
    <section aria-labelledby={`${s.id}-t`} className={`${SHOP} grid gap-x-1.5 px-1.5 pb-20 lg:pb-28 ${image ? "lg:grid-cols-2" : ""}`}>
      {image ? (
        <div className={`${TALL} lg:order-last`}>
          <Photo src={image} alt="" sizes="(min-width: 1024px) 80vw, 130vw" position="62% 50%" priority={first} />
        </div>
      ) : null}
      <div className="flex flex-col items-start justify-center gap-9 px-2.5 pt-10 lg:px-3.5 lg:pt-0 xl:pr-24">
        <Heading s={s} first={first}>
          {body ? <p className={`mt-5 max-w-[30rem] text-pretty ${BODY}`}>{body}</p> : null}
        </Heading>
        {button ? (
          <Link href={str(st, "buttonHref", "/")} className={SOLID}>
            {button}
          </Link>
        ) : null}
      </div>
    </section>
  );
}

/* A short message and one button, centred. */
export function Cta({ s, first }: SectionProps) {
  const st = s.settings;
  const body = str(st, "body");
  const button = str(st, "buttonLabel");
  return (
    <section className={`${SHOP} px-4 text-center ${PAD}`} aria-labelledby={`${s.id}-t`}>
      <Heading s={s} first={first}>
        {body ? <p className={`mx-auto mt-5 max-w-[34rem] text-pretty ${BODY}`}>{body}</p> : null}
      </Heading>
      {button ? (
        <Link href={str(st, "buttonHref", "/appointments")} className={`mt-8 ${SOLID}`}>
          {button}
        </Link>
      ) : null}
    </section>
  );
}
