import Link from "next/link";
import Photo from "@/components/store/Photo";
import Reveal from "@/components/store/Reveal";
import SectionHeading from "@/components/store/SectionHeading";
import SideRail from "@/components/store/SideRail";
import ProductCard from "@/components/store/ProductCard";
import { mediaUrl, str, type Section } from "@/lib/cms/sections";
import type { Catalogue, Piece } from "@/lib/store/catalogue";

/**
 * Storefront sections rendered from CMS settings. Each takes the section,
 * the catalogue (for master data) and whether it opens the page (h1 vs h2).
 */
export type SectionProps = { s: Section; cat: Catalogue; first: boolean };

const H = ({ first, ...p }: { first: boolean } & React.HTMLAttributes<HTMLHeadingElement>) =>
  first ? <h1 {...p} /> : <h2 {...p} />;

/* 3 · Campaign hero: full-viewport still or film, type centred at the bottom. */
export function Hero({ s, first }: SectionProps) {
  const st = s.settings;
  const video = mediaUrl(st, "video");
  const image = mediaUrl(st, "image");
  return (
    <section
      aria-labelledby={`${s.id}-t`}
      className="relative overflow-hidden bg-champagne max-lg:aspect-[4/5] lg:h-[calc(100svh-var(--announce-h)-var(--header-h))] lg:min-h-[600px]"
    >
      <div className="absolute inset-0 slow-zoom">
        <Photo src={image} alt="" sizes="100vw" priority={first} position="50% 30%" />
      </div>
      {video ? (
        <video
          className="absolute inset-0 h-full w-full object-cover motion-reduce:hidden"
          src={video}
          poster={image || undefined}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden
        />
      ) : null}
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgba(42,33,30,0.62),rgba(42,33,30,0.12)_45%,transparent_70%)]" />
      <div className="container-x absolute inset-x-0 bottom-0 flex justify-center pb-8 lg:pb-16">
        <div className="rise-in flex max-w-xl flex-col items-center text-center text-ivory">
          {str(st, "eyebrow") ? <p className="eyebrow !text-champagne">{str(st, "eyebrow")}</p> : null}
          <H first={first} id={`${s.id}-t`} className="display mt-3 text-[2.75rem] !text-ivory lg:text-[5rem]">
            {str(st, "title")}
          </H>
          {str(st, "line") ? <p className="mt-3 max-w-md text-[1.02rem] text-ivory/90">{str(st, "line")}</p> : null}
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row lg:mt-8">
            {str(st, "primaryLabel") ? (
              <Link href={str(st, "primaryHref", "/")} className="btn btn-light">
                {str(st, "primaryLabel")}
              </Link>
            ) : null}
            {str(st, "secondaryLabel") ? (
              <Link href={str(st, "secondaryHref", "/")} className="btn btn-ghost-light">
                {str(st, "secondaryLabel")}
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

/* 4 · Shop by category: photo tiles from the category master list. */
export function Categories({ s, cat }: SectionProps) {
  // Tiles chosen in the Studio (category + image from Files); otherwise every top-level category.
  const chosen = s.blocks
    .map((b) => ({ c: cat.category(str(b.settings, "category")), image: mediaUrl(b.settings, "image") }))
    .filter((t): t is { c: NonNullable<typeof t.c>; image: string } => Boolean(t.c));
  const tiles = chosen.length ? chosen.map((t) => ({ ...t.c, image: t.image || t.c.image })) : cat.topCategories;
  // A category without its own photo borrows the cover of its first product.
  const cover = (slug: string) => cat.inCategory(slug).find((p) => p.images[0])?.images[0] ?? "";
  // Up to four fill the row on desktop; more keep that size and scroll sideways.
  const scrolls = tiles.length > 4;
  const title = str(s.settings, "title", "Shop by category");
  const cards = tiles.map((c, i) => (
    <li key={c.slug} className={`w-[calc((100vw-2rem)/1.3)] ${scrolls ? "lg:w-[calc((100%-6rem)/4)]" : "lg:w-auto"}`}>
      <Link href={`/shop/${c.slug}`} className="group block">
        <div className="img-zoom relative overflow-hidden aspect-[3/4] bg-champagne">
          <Photo src={c.image || cover(c.slug)} alt="" sizes="(min-width: 1024px) 25vw, 76vw" label={c.label} priority={i < 2} />
          <span className="absolute inset-x-0 bottom-0 flex justify-center pb-6 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 max-lg:hidden">
            <span className="btn btn-light pointer-events-none">Explore</span>
          </span>
        </div>
        <p className="mt-4 text-center font-serif text-[1.45rem] text-burgundy transition-colors group-hover:text-rose">{c.label}</p>
      </Link>
    </li>
  ));
  return (
    <section className="section" aria-labelledby={`${s.id}-t`}>
      <div className="container-x">
        <SectionHeading align="center" eyebrow={str(s.settings, "eyebrow")} title={title} id={`${s.id}-t`} />
      </div>
      <Reveal>
        {scrolls ? (
          <SideRail label={title} className="lg:gap-8">
            {cards}
          </SideRail>
        ) : (
          <ul
            className="snap-rail scroll-px-[var(--gutter)] px-[var(--gutter)] lg:mx-auto lg:grid lg:max-w-[1600px] lg:gap-8 lg:overflow-visible"
            style={{ gridTemplateColumns: `repeat(${tiles.length}, minmax(0, 1fr))` }}
          >
            {cards}
          </ul>
        )}
      </Reveal>
    </section>
  );
}

/* 5 · Featured looks: one film, text beside (both can come from the chosen product). */
export function FeaturedCollection({ s, first }: SectionProps) {
  // Everything here is set in the Studio: the film (from Files), eyebrow, heading, text, link.
  const video = mediaUrl(s.settings, "video");
  const title = str(s.settings, "title");
  if (!video && !title) return null;
  const linkLabel = str(s.settings, "linkLabel");
  const large = Boolean(video);
  return (
    <section className="section" aria-labelledby={`${s.id}-t`}>
      <div className="container-x grid gap-8 lg:grid-cols-12 lg:gap-12">
        {video ? (
          <div className="relative aspect-[4/5] overflow-hidden bg-champagne lg:col-span-7">
            <video className="absolute inset-0 h-full w-full object-cover" src={video} autoPlay muted loop playsInline preload="metadata" aria-hidden />
          </div>
        ) : null}
        <Reveal className={`flex flex-col justify-center ${large ? "lg:col-span-4 lg:col-start-9" : "lg:col-span-8 lg:col-start-3"}`}>
          {str(s.settings, "eyebrow") ? <p className="eyebrow">{str(s.settings, "eyebrow")}</p> : null}
          {title ? (
            <H first={first} id={`${s.id}-t`} className="display mt-3 text-[2.4rem] lg:text-[3.6rem]">
              {title}
            </H>
          ) : null}
          {str(s.settings, "text") ? <p className="lede mt-4 max-w-md">{str(s.settings, "text")}</p> : null}
          {linkLabel ? (
            <div className="mt-6">
              <Link href={str(s.settings, "linkHref", "/shop")} className="text-link">
                {linkLabel}
              </Link>
            </div>
          ) : null}
        </Reveal>
      </div>
    </section>
  );
}

function railPieces(s: Section, cat: Catalogue): Piece[] {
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

/* 6 · Product grid: hand-picked, new arrivals, a category or everything. */
export function ProductRail({ s, cat }: SectionProps) {
  const pieces = railPieces(s, cat);
  if (!pieces.length) return null;
  const linkLabel = str(s.settings, "linkLabel");
  return (
    <section className="section" aria-labelledby={`${s.id}-t`}>
      <div className="container-x">
        <SectionHeading
          eyebrow={str(s.settings, "eyebrow")}
          title={str(s.settings, "title", "Pieces")}
          id={`${s.id}-t`}
          link={linkLabel ? { href: railHref(s), label: linkLabel } : undefined}
        />
        <div className="grid grid-cols-2 gap-x-3 gap-y-10 lg:grid-cols-4 lg:gap-x-8 lg:gap-y-14">
          {pieces.map((p) => (
            <ProductCard key={p.slug} piece={p} ratio="4/5" />
          ))}
        </div>
      </div>
    </section>
  );
}

/* 7 · Bridal journey: image beside a burgundy panel of numbered steps. */
export function BridalJourney({ s, first }: SectionProps) {
  const st = s.settings;
  return (
    <section aria-labelledby={`${s.id}-t`} className="grid lg:min-h-[44rem] lg:grid-cols-2">
      <div className="relative aspect-[4/5] lg:aspect-auto">
        <Photo src={mediaUrl(st, "image")} alt="A Kesari bride" sizes="(min-width: 1024px) 50vw, 100vw" priority={first} />
      </div>
      <div className="flex items-center bg-burgundy px-[var(--gutter)] py-14 text-ivory lg:px-20 lg:py-20">
        <Reveal className="max-w-lg">
          <p className="eyebrow !text-gold">{str(st, "eyebrow")}</p>
          <H first={first} id={`${s.id}-t`} className="display mt-3 text-[2.4rem] !text-ivory lg:text-[3.4rem]">
            {str(st, "title")}
          </H>
          <p className="mt-4 text-[1.02rem] text-champagne">{str(st, "intro")}</p>
          <ol className="mt-10 space-y-6" id="journey">
            {s.blocks.map((b, i) => (
              <li key={b.id} className="grid grid-cols-[2.5rem_1fr] gap-4">
                <span className="grid h-10 w-10 place-items-center rounded-full border border-gold font-serif text-lg text-gold">{i + 1}</span>
                <div>
                  <p className="font-serif text-[1.4rem] leading-tight">{str(b.settings, "title")}</p>
                  <p className="mt-1 text-[0.95rem] text-champagne/90">{str(b.settings, "line")}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
            {str(st, "primaryLabel") ? (
              <Link href={str(st, "primaryHref", "/appointments")} className="btn btn-light">
                {str(st, "primaryLabel")}
              </Link>
            ) : null}
            {str(st, "secondaryLabel") ? (
              <Link href={str(st, "secondaryHref", "/collections")} className="text-link text-link-light">
                {str(st, "secondaryLabel")}
              </Link>
            ) : null}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* 8 · Craftsmanship: macro frames from the craft master list. */
export function Craftsmanship({ s, cat }: SectionProps) {
  return (
    <section className="section" aria-labelledby={`${s.id}-t`}>
      <div className="container-x">
        <SectionHeading eyebrow={str(s.settings, "eyebrow")} title={str(s.settings, "title", "Craftsmanship")} id={`${s.id}-t`} link={{ href: "/crafts", label: "Explore our crafts" }}>
          {str(s.settings, "intro")}
        </SectionHeading>
      </div>
      <ul className="snap-rail scroll-px-[var(--gutter)] px-[var(--gutter)] lg:mx-auto lg:grid lg:max-w-[1600px] lg:grid-cols-5 lg:gap-5 lg:overflow-visible">
        {cat.crafts.map((c) => (
          <li key={c.slug} className="w-[calc((100vw-2rem)/1.3)] lg:w-auto">
            <Link href={`/crafts/${c.slug}`} className="group block">
              <div className="relative aspect-[3/4] overflow-hidden bg-champagne">
                <Photo src={c.image} alt={`${c.name} embroidery, close-up`} sizes="(min-width: 1024px) 20vw, 76vw" label={c.name} className="transition-transform duration-500 group-hover:scale-[1.04]" />
                <div className="absolute inset-x-0 bottom-0 bg-[linear-gradient(to_top,rgba(42,33,30,0.7),transparent)] p-4 pt-16 text-ivory transition-opacity duration-500 lg:can-hover:opacity-0 lg:group-hover:opacity-100 lg:group-focus-visible:opacity-100">
                  <p className="text-[0.95rem] leading-snug">{c.line}</p>
                </div>
              </div>
              <p className="mt-3 font-serif text-[1.4rem] text-burgundy group-hover:text-rose">{c.name}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* 9 · Founder story: portrait, atelier image, pull-quote. */
export function World({ s, first }: SectionProps) {
  const st = s.settings;
  const linkLabel = str(st, "linkLabel");
  const portrait = mediaUrl(st, "portrait");
  const atelier = mediaUrl(st, "atelier");
  if (str(st, "layout") === "page") {
    return (
      <section className="container-x grid gap-10 pb-16 pt-10 lg:grid-cols-12 lg:items-end lg:gap-8 lg:pb-24 lg:pt-16">
        <div className={portrait ? "lg:col-span-6" : "lg:col-span-9"}>
          <p className="eyebrow">{str(st, "eyebrow")}</p>
          <H first={first} className="display mt-3 text-[2.8rem] lg:text-[4.6rem]">
            {str(st, "quote")}
          </H>
          <p className="lede mt-6 max-w-xl">{str(st, "body")}</p>
        </div>
        {portrait ? (
          <div className="relative aspect-[4/5] lg:col-span-5 lg:col-start-8">
            <Photo src={portrait} alt="Bhumika Patel, founder and designer" sizes="(min-width: 1024px) 40vw, 100vw" priority={first} />
          </div>
        ) : null}
      </section>
    );
  }
  return (
    <section className="section" aria-labelledby={`${s.id}-t`}>
      <div className="container-x grid gap-10 lg:grid-cols-12 lg:items-end lg:gap-8">
        {portrait ? (
          <div className="relative aspect-[4/5] lg:col-span-5">
            <Photo src={portrait} alt="Bhumika Patel, founder and designer" sizes="(min-width: 1024px) 40vw, 100vw" />
          </div>
        ) : null}
        <Reveal className={portrait ? "lg:col-span-6 lg:col-start-7" : "lg:col-span-8 lg:col-start-3"}>
          {atelier ? (
            <div className="relative mb-10 aspect-[16/10] max-lg:hidden lg:w-4/5">
              <Photo src={atelier} alt="Inside the Kesari atelier" sizes="35vw" />
            </div>
          ) : null}
          <p className="eyebrow">{str(st, "eyebrow")}</p>
          <H first={first} id={`${s.id}-t`} className="sr-only">
            {str(st, "eyebrow", "World of Kesari")}
          </H>
          <blockquote className="mt-4">
            <p className="display text-[2.2rem] italic lg:text-[3.2rem]">“{str(st, "quote")}”</p>
            <p className="lede mt-5 max-w-xl">{str(st, "body")}</p>
            {str(st, "attribution") ? <footer className="mt-4 text-sm font-semibold tracking-[0.06em] text-ink">{str(st, "attribution")}</footer> : null}
          </blockquote>
          {linkLabel ? (
            <div className="mt-6">
              <Link href={str(st, "linkHref", "/world-of-kesari")} className="text-link">
                {linkLabel}
              </Link>
            </div>
          ) : null}
        </Reveal>
      </div>
    </section>
  );
}

/* Image with text, ivory or burgundy. */
export function ImageWithText({ s, first }: SectionProps) {
  const st = s.settings;
  const dark = str(st, "tone") === "dark";
  const image = mediaUrl(st, "image");
  return (
    <section className={dark ? "bg-burgundy text-ivory" : ""} aria-labelledby={`${s.id}-t`}>
      <div className="container-x grid items-center gap-10 py-16 lg:grid-cols-12 lg:py-24">
        {image ? (
          <div className="relative aspect-[16/10] lg:col-span-7">
            <Photo src={image} alt="" sizes="(min-width: 1024px) 55vw, 100vw" priority={first} />
          </div>
        ) : null}
        <div className={image ? "lg:col-span-4 lg:col-start-9" : "lg:col-span-8 lg:col-start-3"}>
          <p className={`eyebrow ${dark ? "!text-gold" : ""}`}>{str(st, "eyebrow")}</p>
          <H first={first} id={`${s.id}-t`} className={`display mt-3 text-[2.4rem] lg:text-[3rem] ${dark ? "!text-ivory" : ""}`}>
            {str(st, "title")}
          </H>
          <p className={`mt-4 ${dark ? "text-champagne" : "lede"}`}>{str(st, "body")}</p>
          {str(st, "buttonLabel") ? (
            <Link href={str(st, "buttonHref", "/")} className={`btn mt-8 ${dark ? "btn-light" : ""}`}>
              {str(st, "buttonLabel")}
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/* Centred call to action on champagne. */
export function Cta({ s, first }: SectionProps) {
  const st = s.settings;
  return (
    <section className="border-t border-hairline py-16 text-center lg:py-24" aria-labelledby={`${s.id}-t`}>
      <div className="container-x max-w-2xl">
        <p className="eyebrow">{str(st, "eyebrow")}</p>
        <H first={first} id={`${s.id}-t`} className="display mt-3 text-[2.2rem] lg:text-[3rem]">
          {str(st, "title")}
        </H>
        <p className="lede mt-4">{str(st, "body")}</p>
        {str(st, "buttonLabel") ? (
          <Link href={str(st, "buttonHref", "/appointments")} className="btn mt-8">
            {str(st, "buttonLabel")}
          </Link>
        ) : null}
      </div>
    </section>
  );
}
