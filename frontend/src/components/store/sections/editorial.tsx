import Link from "next/link";
import type { CSSProperties } from "react";
import Photo from "@/components/store/Photo";
import ShopGrid from "@/components/store/ShopGrid";
import { mediaUrl, str, type Section } from "@/lib/cms/sections";
import { splitCrop } from "@/lib/crop";
import { shopPath, type Catalogue, type Collection, type Piece } from "@/lib/store/catalogue";
import { SHOP } from "@/lib/store/shopFont";
import { BODY, DIM, Heading, LIGHT, SOLID, TALL, TITLE } from "./look";

/**
 * Storefront sections rendered from CMS settings, all in the shop's manner:
 * one light sans, photographs to the edge, no rules. Each takes the section,
 * the catalogue (for master data) and whether it opens the page (h1 vs h2).
 */
export type SectionProps = { s: Section; cat: Catalogue; first: boolean; /** The collection whose page this is. */ collection?: Collection };

const PAD = "pb-20 lg:pb-28";

/** A section's title, centred above what it names. */
function Centred({ s, first, fallback }: { s: Section; first: boolean; fallback: string }) {
  const H = first ? "h1" : "h2";
  const eyebrow = str(s.settings, "eyebrow");
  return (
    <div className="section-head section-words px-4 pb-8 text-center lg:pb-10">
      {eyebrow ? <p className="small-line mb-2 text-ui text-ink-muted">{eyebrow}</p> : null}
      <H id={`${s.id}-t`} className={TITLE}>
        {str(s.settings, "title", fallback)}
      </H>
    </div>
  );
}

export function Film({ src, poster, focus }: { src: string; poster?: string; focus: string }) {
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
      className={`${SHOP} relative mb-10 h-[calc(80svh*var(--tall,1))] min-h-[calc(30rem*var(--tall,1))] overflow-hidden bg-champagne lg:mb-14 lg:h-[calc((100svh-var(--announce-h)-var(--header-h))*var(--tall,1))] lg:min-h-[calc(36rem*var(--tall,1))]`}
    >
      <div className={`absolute inset-0 grid ${both ? "lg:grid-cols-2" : ""}`}>
        {both ? (
          <div className="relative max-lg:hidden">
            <Photo src={image} alt="" sizes="50vw" priority={first} position="50% 75%" />
          </div>
        ) : null}
        <div className="relative overflow-hidden">
          <Photo src={image} alt="" sizes={both ? "(min-width: 1024px) 50vw, 100vw" : "100vw"} priority={first} position="50% 30%" />
          {/* A poster cannot be cropped; without one the cropped photo behind shows until the film plays. */}
          {video ? <Film src={video} poster={image && !splitCrop(image).crop ? image : undefined} focus="50% 55%" /> : null}
        </div>
      </div>
      <div className={`${SHADE} section-words absolute inset-x-0 bottom-0 flex flex-col items-center px-4 pb-10 text-center text-ivory lg:pb-14`}>
        {eyebrow ? <p className="small-line mb-2 text-lead leading-snug lg:mb-3">{eyebrow}</p> : null}
        <H id={`${s.id}-t`} className="max-w-[16em] text-balance text-banner font-medium leading-[1.05] tracking-[-0.02em]">
          {str(st, "title")}
        </H>
        {line ? <p className="mt-3 max-w-[32rem] text-balance text-lead leading-snug lg:mt-4">{line}</p> : null}
        {primary || secondary ? (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 lg:mt-8">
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

const SHADE = `pt-28 lg:pt-40 [--fade:7rem] lg:[--fade:10rem] ${DIM}`;

/*
 * 4 · Shop by category: equal photographs with the name under each, as on any shop.
 * Computers: up to seven in one row. Tablets: three or four across. Phones: three or four across,
 * so every category is on one screen.
 * They stand in the order of the Studio's Categories page, as in the menus. A last line that is not full stands in the middle.
 */
export function Categories({ s, cat, first }: SectionProps) {
  // Every main category, and any other added to this section, each with the photo picked for it here.
  const picked = new Map(s.blocks.map((b) => [str(b.settings, "category"), mediaUrl(b.settings, "image")]));
  const added = cat.categories.filter((c) => picked.has(c.slug));
  const only = added.length > 0 && s.settings.onlyPicked === true;
  const tiles = (only ? added : cat.categories.filter((c) => !c.parent || picked.has(c.slug))).map((c) => ({ ...c, image: picked.get(c.slug) || c.image }));
  const count = tiles.length;
  if (!count) return null;
  // A category without its own photo borrows the cover of its first product.
  const cover = (slug: string) => cat.inCategory(slug).find((p) => p.images[0])?.images[0] ?? "";
  const phone = [2, 2, 2, 3, 2, 3, 3, 4, 4, 3][count] ?? 4; // 3 + 3 for six, 4 + 3 for seven
  const across = {
    "--phone": phone,
    "--tablet": count === 4 ? 4 : Math.max(3, phone),
    "--computer": count <= 7 ? Math.max(4, count) : Math.ceil(count / Math.ceil(count / 7)),
  };
  return (
    <section className={`${SHOP} ${PAD}`} aria-labelledby={`${s.id}-t`}>
      <Centred s={s} first={first} fallback="Shop by category" />
      <ul
        className="section-grid section-cols flex flex-wrap justify-center gap-x-[var(--gap)] gap-y-4 px-3 [--across:var(--phone)] [--gap:0.5rem] md:gap-y-6 md:px-6 md:[--across:var(--tablet)] md:[--gap:1rem] lg:gap-y-8 xl:px-8 xl:[--across:var(--computer)]"
        style={across as CSSProperties}
      >
        {tiles.map((c) => (
          // A hair narrower than its share, so rounding never pushes the last one to the next line.
          <li key={c.slug} className="w-[calc((100%-(var(--across)-1)*var(--gap))/var(--across)-0.1px)]">
            <Link href={shopPath(c.gender, c.slug)} className="group block">
              <div className="relative aspect-[2/3] overflow-hidden bg-champagne">
                <Photo
                  src={c.image || cover(c.slug)}
                  alt=""
                  sizes="(min-width: 1280px) 40vw, (min-width: 768px) 60vw, 75vw"
                  position="50% 30%"
                  className="transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
                />
              </div>
              <h3
                className={`tile-name pt-2 text-center font-medium leading-tight tracking-[-0.01em] text-ink transition-colors duration-300 group-hover:text-burgundy md:pt-3 md:text-lead lg:pt-4 lg:text-h4 ${
                  phone > 3 ? "text-ui max-[359px]:text-fine" : "text-lead"
                } ${across["--computer"] > 6 ? "xl:text-lead 2xl:text-h4" : ""}`}
              >
                {c.label}
              </h3>
            </Link>
          </li>
        ))}
      </ul>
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
    <section className={`${SHOP} section-panel section-grid mb-20 bg-champagne/45 lg:mb-28 ${video ? "lg:grid lg:grid-cols-2" : ""}`} aria-labelledby={`${s.id}-t`}>
      {video ? (
        <div className="relative aspect-[calc(0.5625/var(--tall,1))] max-h-[calc(85svh*var(--tall,1))] w-full overflow-hidden bg-champagne lg:order-last lg:aspect-auto lg:h-[calc((100svh-var(--header-h))*var(--tall,1))] lg:max-h-[calc(60rem*var(--tall,1))] lg:min-h-[calc(36rem*var(--tall,1))]">
          <Film src={video} focus="50% 50%" />
        </div>
      ) : null}
      {/* The small line, the title and the button together, centred in the panel. */}
      <div className="section-words section-room flex min-h-[calc(28rem*var(--tall,1))] flex-col items-center justify-center px-4 py-14 text-center lg:min-h-0 lg:px-8 lg:py-10">
        {eyebrow ? <p className="small-line text-lead text-ink-muted">{eyebrow}</p> : null}
        <H id={`${s.id}-t`} className={`text-hero font-medium leading-[0.98] tracking-[-0.02em] text-burgundy text-balance ${eyebrow ? "mt-4 lg:mt-5" : ""}`}>
          {title}
        </H>
        {body ? <p className={`mt-6 max-w-[30rem] text-pretty ${BODY}`}>{body}</p> : null}
        {linkLabel ? (
          <Link href={str(s.settings, "linkHref", "/shop")} className={`mt-8 lg:mt-10 ${SOLID}`}>
            {linkLabel}
          </Link>
        ) : null}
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
function railHref(s: Section, cat: Catalogue) {
  const own = str(s.settings, "linkHref");
  if (own) return own;
  const source = str(s.settings, "source");
  if (source === "new") return "/whats-new";
  const category = source === "category" ? cat.category(str(s.settings, "category")) : undefined;
  return category ? shopPath(category.gender, category.slug) : "/shop";
}

/* 6 · Product showcase: the shop's own wall of pieces, hand-picked or from a list. */
export function ProductRail({ s, cat, first }: SectionProps) {
  const pieces = railPieces(s, cat);
  if (!pieces.length) return null;
  const linkLabel = str(s.settings, "linkLabel");
  return (
    <section className={`${SHOP} ${PAD}`} aria-labelledby={`${s.id}-t`}>
      <Centred s={s} first={first} fallback="Pieces" />
      <ShopGrid pieces={pieces} edge />
      {linkLabel ? (
        <p className="mt-10 text-center">
          <Link href={railHref(s, cat)} className={SOLID}>
            {linkLabel}
          </Link>
        </p>
      ) : null}
    </section>
  );
}

/**
 * Bridal highlight: one photograph across the page with the heading and buttons set on it,
 * then the steps in a row on a soft band.
 */
export function BridalJourney({ s, first }: SectionProps) {
  const st = s.settings;
  const H = first ? "h1" : "h2";
  const eyebrow = str(st, "eyebrow");
  const intro = str(st, "intro");
  const image = mediaUrl(st, "image");
  const primary = str(st, "primaryLabel");
  const secondary = str(st, "secondaryLabel");
  return (
    <section id="journey" aria-labelledby={`${s.id}-t`} className={`${SHOP} scroll-mt-[var(--header-h)] ${PAD}`}>
      <div className="relative grid min-h-[calc(34rem*var(--tall,1))] items-end overflow-hidden bg-burgundy sm:min-h-[calc(40rem*var(--tall,1))] lg:h-[calc((100svh-var(--header-h))*var(--tall,1))] lg:max-h-[calc(62rem*var(--tall,1))]">
        {image ? (
          <Photo src={image} alt="A Kesari bride" sizes="100vw" position="50% 35%" priority={first} />
        ) : null}
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-ink/70 via-ink/25 to-transparent" aria-hidden />
        <div className="section-words relative px-5 pb-10 text-center text-ivory lg:pb-14">
          {eyebrow ? <p className="small-line mb-2 text-ui text-ivory/80">{eyebrow}</p> : null}
          <H id={`${s.id}-t`} className="mx-auto max-w-[18ch] text-balance text-display font-medium leading-[1.05] tracking-[-0.02em] ">
            {str(st, "title")}
          </H>
          {intro ? <p className="mx-auto mt-4 max-w-[34rem] text-pretty text-body leading-relaxed text-ivory/85">{intro}</p> : null}
          {primary || secondary ? (
            <div className="mt-7 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
              {primary ? (
                <Link
                  href={str(st, "primaryHref", "/appointments")}
                  className="action inline-flex min-h-12 items-center justify-center bg-ivory px-8 text-ui font-semibold text-burgundy transition-colors duration-300 hover:bg-champagne"
                >
                  {primary}
                </Link>
              ) : null}
              {secondary ? (
                <Link href={str(st, "secondaryHref", "/collections")} className="action inline-flex min-h-11 items-center text-ui text-ivory transition-opacity duration-300 hover:opacity-75">
                  {secondary}
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
      <Steps blocks={s.blocks} />
    </section>
  );
}

/** The numbered steps in a row on a soft band, under a photograph. */
export function Steps({ blocks }: { blocks: Section["blocks"] }) {
  const steps = blocks.filter((b) => str(b.settings, "title").trim());
  if (!steps.length) return null;
  const cols = ["", "lg:grid-cols-1", "lg:grid-cols-2", "lg:grid-cols-3", "lg:grid-cols-4", "lg:grid-cols-3", "lg:grid-cols-3"][steps.length];
  return (
    <ol className={`grid bg-champagne/45 sm:grid-cols-2 ${cols}`}>
      {steps.map((b, i) => (
        <li key={b.id} className="px-5 pb-8 pt-6 lg:px-7 lg:pb-10 lg:pt-8">
          <span className="block text-title font-medium leading-none tabular-nums tracking-[-0.04em] text-burgundy/35 ">
            {String(i + 1).padStart(2, "0")}
          </span>
          <h3 className="mt-6 text-h4 font-medium leading-tight tracking-[-0.02em] text-ink ">{str(b.settings, "title")}</h3>
          {str(b.settings, "line") ? <p className="mt-2 max-w-[28rem] text-body leading-relaxed text-ink-muted">{str(b.settings, "line")}</p> : null}
        </li>
      ))}
    </ol>
  );
}

/**
 * Our handwork: the heading at the left, the close-ups beside it on a computer,
 * each with its name under it. Close-ups come from the section, or else the craft list.
 */
export function Craftsmanship({ s, cat, first }: SectionProps) {
  const H = first ? "h1" : "h2";
  const own = s.blocks
    .map((b) => ({ id: b.id, image: mediaUrl(b.settings, "image"), name: str(b.settings, "name"), line: str(b.settings, "line") }))
    .filter((c) => c.image);
  const items = own.length ? own : cat.crafts.map((c) => ({ id: c.slug, image: c.image, name: c.name, line: c.line }));
  // A heading over no pictures says nothing.
  if (!items.length) return null;
  const eyebrow = str(s.settings, "eyebrow");
  const intro = str(s.settings, "intro");
  const shown = items.slice(0, 8);
  const cols = shown.length === 3 || shown.length >= 5 ? "lg:grid-cols-3" : "lg:grid-cols-2";
  return (
    <section className={`${SHOP} grid ${PAD} lg:grid-cols-[minmax(18rem,1fr)_3fr]`} aria-labelledby={`${s.id}-t`}>
      <div className="section-words px-4 pb-8 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:self-start lg:px-5 lg:pb-0 lg:pt-1">
        {eyebrow ? <p className="small-line mb-2 text-ui text-ink-muted">{eyebrow}</p> : null}
        <H id={`${s.id}-t`} className={TITLE}>
          {str(s.settings, "title", "Our handwork")}
        </H>
        {intro ? <p className={`mt-5 max-w-[24rem] text-pretty ${BODY}`}>{intro}</p> : null}
      </div>
      <ul className={`section-grid section-cols grid grid-cols-2 gap-y-8 ${cols}`}>
        {shown.map((c, i) => (
          <li key={c.id} className={shown.length % 2 && i === shown.length - 1 ? "max-lg:col-span-2" : ""}>
            <div className="group relative aspect-[3/4] overflow-hidden bg-champagne">
              <Photo
                src={c.image}
                alt={c.name ? `${c.name}, close-up` : "Handwork, close-up"}
                sizes="(min-width: 1024px) 40vw, 60vw"
                label={c.name}
                className="transition-transform duration-[1.2s] ease-out can-hover:group-hover:scale-[1.06]"
              />
            </div>
            {c.name ? <h3 className="tile-name px-3 pt-3 text-ui text-ink lg:px-3.5">{c.name}</h3> : null}
            {c.line ? <p className="px-3 pt-0.5 text-meta leading-relaxed text-ink-muted lg:px-3.5">{c.line}</p> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Designer's story: the quote set large in the middle, the designer's photo on one side
 * and the workshop on the other.
 */
export function World({ s, first }: SectionProps) {
  const st = s.settings;
  const H = first ? "h1" : "h2";
  const portrait = mediaUrl(st, "portrait");
  const atelier = mediaUrl(st, "atelier");
  const eyebrow = str(st, "eyebrow");
  const by = str(st, "attribution");
  const body = str(st, "body");
  const linkLabel = str(st, "linkLabel");
  const photos = [portrait, atelier].filter(Boolean).length;
  const grid = photos === 2 ? "lg:grid-cols-[1fr_1.15fr_1fr]" : photos === 1 ? "lg:grid-cols-2" : "";
  const photo = "relative aspect-[calc(0.8/var(--tall,1))] overflow-hidden bg-champagne lg:aspect-auto lg:min-h-[calc(40rem*var(--tall,1))]";
  return (
    <section aria-labelledby={`${s.id}-t`} className={`${SHOP} section-grid grid ${PAD} ${grid}`}>
      {portrait ? (
        <div className={photo}>
          <Photo src={portrait} alt={by} sizes="(min-width: 1024px) 34vw, 100vw" position="50% 30%" priority={first} />
        </div>
      ) : null}
      <figure className="section-panel section-words section-room flex flex-col items-center justify-center bg-champagne/45 px-6 py-14 text-center lg:px-10 lg:py-16">
        {eyebrow ? <p className="small-line mb-6 text-ui text-ink-muted">{eyebrow}</p> : null}
        <blockquote>
          <H id={`${s.id}-t`} className="text-balance text-h3 font-medium leading-[1.12] tracking-[-0.02em] text-burgundy ">
            “{str(st, "quote")}”
          </H>
        </blockquote>
        {body ? <p className={`mt-6 max-w-[30rem] text-pretty ${BODY}`}>{body}</p> : null}
        {by ? <figcaption className="mt-6 text-ui text-ink">{by}</figcaption> : null}
        {linkLabel ? (
          <Link href={str(st, "linkHref", "/world-of-kesari")} className={`mt-8 ${SOLID}`}>
            {linkLabel}
          </Link>
        ) : null}
      </figure>
      {atelier ? (
        <div className={`${photo} ${portrait ? "max-lg:hidden" : ""}`}>
          <Photo src={atelier} alt="The workshop" sizes="(min-width: 1024px) 34vw, 100vw" />
        </div>
      ) : null}
    </section>
  );
}

/** Photo with text: a wide photograph and, beside it, the words on a soft panel, set low. */
export function ImageWithText({ s, first }: SectionProps) {
  const st = s.settings;
  const image = mediaUrl(st, "image");
  const body = str(st, "body");
  const button = str(st, "buttonLabel");
  return (
    <section aria-labelledby={`${s.id}-t`} className={`${SHOP} section-grid grid ${PAD} ${image ? "lg:grid-cols-[1.6fr_1fr]" : ""}`}>
      {image ? (
        <div className={`${TALL} group`}>
          <Photo src={image} alt="" sizes="(min-width: 1024px) 62vw, 120vw" position="50% 40%" priority={first} className="transition-transform duration-[1.6s] ease-out can-hover:group-hover:scale-[1.02]" />
        </div>
      ) : null}
      <div className={`section-panel section-words section-room flex flex-col justify-end gap-8 bg-champagne/45 px-5 py-10 lg:px-10 lg:py-12 ${image ? "" : "items-center text-center"}`}>
        <Heading s={s} first={first}>
          {body ? <p className={`mt-5 max-w-[30rem] text-pretty ${BODY}`}>{body}</p> : null}
        </Heading>
        {button ? (
          <Link href={str(st, "buttonHref", "/")} className={`${image ? "self-start" : "self-center"} ${SOLID}`}>
            {button}
          </Link>
        ) : null}
      </div>
    </section>
  );
}

/** Message with button: large light words on a burgundy band. */
export function Cta({ s, first }: SectionProps) {
  const st = s.settings;
  const H = first ? "h1" : "h2";
  const eyebrow = str(st, "eyebrow");
  const body = str(st, "body");
  const button = str(st, "buttonLabel");
  return (
    <section className={`${SHOP} ${PAD}`} aria-labelledby={`${s.id}-t`}>
      <div className="section-panel section-room grid min-h-[calc(26rem*var(--tall,1))] place-items-center bg-burgundy px-5 py-16 text-center text-ivory lg:min-h-[calc(32rem*var(--tall,1))] lg:py-20">
        <div className="section-words w-full">
          {eyebrow ? <p className="small-line mb-3 text-ui text-ivory/70">{eyebrow}</p> : null}
          <H id={`${s.id}-t`} className="mx-auto max-w-[20ch] text-balance text-display font-medium leading-[1.05] tracking-[-0.02em] ">
            {str(st, "title")}
          </H>
          {body ? <p className="mx-auto mt-5 max-w-[34rem] text-pretty text-body leading-relaxed text-ivory/80">{body}</p> : null}
          {button ? (
            <Link
              href={str(st, "buttonHref", "/appointments")}
              className="action mt-9 inline-flex min-h-12 items-center justify-center bg-ivory px-8 text-ui font-semibold text-burgundy transition-colors duration-300 hover:bg-champagne"
            >
              {button}
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
