import Link from "next/link";
import type { ReactNode } from "react";
import Photo from "@/components/store/Photo";
import { mediaUrl, str } from "@/lib/cms/sections";
import { splitCrop } from "@/lib/crop";
import type { Piece } from "@/lib/store/catalogue";
import { SHOP } from "@/lib/store/shopFont";
import { Film, Steps, type SectionProps } from "./editorial";
import { DIM, LIGHT, SOLID, TITLE } from "./look";
import OutfitWall from "./OutfitWall";

/*
 * The Weddings page: the bride and the groom side by side, all the way down. Every photo,
 * word, outfit and link comes from the Studio, and whatever is left blank there is left out.
 */

const ZOOM = "transition-transform duration-[1.2s] ease-out can-hover:group-hover:scale-[1.02]";

/** Bride and groom: one half of the first screen each, then the page's own words. */
export function WeddingOpening({ s, first }: SectionProps) {
  const sides = s.blocks
    .map((b) => ({
      id: b.id,
      name: str(b.settings, "side").trim(),
      image: mediaUrl(b.settings, "image"),
      video: mediaUrl(b.settings, "video"),
      button: str(b.settings, "buttonLabel").trim(),
      href: str(b.settings, "buttonHref"),
    }))
    .filter((b) => b.name || b.image || b.video);
  const title = str(s.settings, "title").trim();
  const body = str(s.settings, "body").trim();
  if (!sides.length && !title && !body) return null;
  const H = first ? "h1" : "h2";
  const Name = first ? "h2" : "h3";
  return (
    <section aria-labelledby={`${s.id}-t`} className={SHOP}>
      {title ? null : (
        <H id={`${s.id}-t`} className="sr-only">
          {sides.map((b) => b.name).filter(Boolean).join(", ") || "Weddings"}
        </H>
      )}
      {sides.length ? (
        <div
          className={`section-grid grid auto-rows-fr h-[calc((100svh-var(--announce-h)-var(--header-h))*var(--tall,1))] min-h-[calc(38rem*var(--tall,1))] sm:min-h-[calc(36rem*var(--tall,1))] sm:max-lg:max-h-[calc(100vw*var(--tall,1))] ${sides.length > 1 ? "sm:grid-cols-2" : ""}`}
        >
          {sides.map((b) => (
            <div key={b.id} className="group relative overflow-hidden bg-champagne">
              <Photo
                src={b.image}
                alt=""
                sizes={sides.length > 1 ? "(min-width: 640px) 60vw, 100vw" : "100vw"}
                position="50% 30%"
                priority={first}
                className={b.href ? ZOOM : ""}
              />
              {b.video ? <Film src={b.video} poster={b.image && !splitCrop(b.image).crop ? b.image : undefined} focus="50% 40%" /> : null}
              {b.name || (b.button && b.href) ? (
                <div className={`${DIM} absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 px-4 pb-5 pt-16 text-center text-ivory [--fade:4rem] lg:gap-6 lg:pb-12 lg:pt-32 lg:[--fade:8rem]`}>
                  {b.name ? <Name className="text-balance text-banner font-medium leading-[1.05] tracking-[-0.02em]">{b.name}</Name> : null}
                  {b.button && b.href ? (
                    <Link href={b.href} className={`${LIGHT} after:absolute after:inset-0`}>
                      {b.button}
                    </Link>
                  ) : null}
                </div>
              ) : null}
              {b.href && !b.button ? <Link href={b.href} aria-label={b.name || "See the outfits"} className="absolute inset-0" /> : null}
            </div>
          ))}
        </div>
      ) : null}
      {title || body ? (
        <div className="section-words section-room flex flex-col items-center gap-5 px-5 py-14 text-center lg:py-20">
          {title ? (
            <H id={`${s.id}-t`} className={`${TITLE} max-w-[20ch] whitespace-pre-line text-balance`}>
              {title}
            </H>
          ) : null}
          {body ? <p className="max-w-[38rem] whitespace-pre-line text-balance text-lead leading-relaxed text-ink-muted">{body}</p> : null}
        </div>
      ) : null}
    </section>
  );
}

const TONE: Record<string, string> = { champagne: "bg-champagne text-burgundy", burgundy: "bg-burgundy text-ivory", plain: "text-burgundy" };

/** One row on a computer, by the number of photos: the words in the middle of them. Tall words make the row taller. */
const BETWEEN = [
  "",
  "lg:grid-cols-[1.2fr_1fr] lg:min-h-[calc(max(34rem,min(53vw,calc(100svh-var(--header-h))))*var(--tall,1))]",
  "lg:grid-cols-[1fr_0.85fr_1fr] lg:min-h-[calc(max(34rem,min(53vw,calc(100svh-var(--header-h))))*var(--tall,1))]",
  "lg:grid-cols-[1fr_1fr_1.1fr_1fr] lg:min-h-[calc(max(30rem,38vw)*var(--tall,1))]",
  "lg:grid-cols-[1fr_1fr_1.2fr_1fr_1fr] lg:min-h-[calc(max(28rem,31vw)*var(--tall,1))]",
];
/** The photos in a row of their own, under the words. */
const ABOVE = [
  "",
  "lg:grid-cols-1 lg:grid-rows-[auto_calc(max(34rem,min(62vw,calc(100svh-var(--header-h))))*var(--tall,1))]",
  "lg:grid-cols-2 lg:grid-rows-[auto_calc(max(34rem,min(62vw,calc(100svh-var(--header-h))))*var(--tall,1))]",
  "lg:grid-cols-3 lg:grid-rows-[auto_calc(48vw*var(--tall,1))]",
  "lg:grid-cols-4 lg:grid-rows-[auto_calc(37vw*var(--tall,1))]",
];

/** One day of the wedding: its name and a few words, with her outfit on one side and his on the other. */
export function WeddingCeremony({ s, first }: SectionProps) {
  const outfits = s.blocks
    .map((b) => ({
      id: b.id,
      side: str(b.settings, "side").trim(),
      name: str(b.settings, "name").trim(),
      image: mediaUrl(b.settings, "image"),
      href: str(b.settings, "href"),
    }))
    .filter((o) => o.image)
    .slice(0, 4);
  const eyebrow = str(s.settings, "eyebrow").trim();
  const title = str(s.settings, "title").trim();
  const body = str(s.settings, "body").trim();
  const words = Boolean(eyebrow || title || body);
  if (!outfits.length && !words) return null;

  const n = outfits.length;
  const above = str(s.settings, "layout") === "above" || !words || !n;
  const H = first ? "h1" : "h2";
  const burgundy = str(s.settings, "tone") === "burgundy";
  const share = above ? 100 / Math.max(n, 1) : [0, 55, 36, 25, 20][n];
  return (
    <section aria-label={title || eyebrow || "Outfits"} className={`${SHOP} section-grid grid grid-cols-2 ${(above ? ABOVE : BETWEEN)[n]}`}>
      {words ? (
        <div
          className={`section-panel section-words section-room col-span-2 flex flex-col items-center justify-center gap-5 px-6 py-14 text-center ${TONE[str(s.settings, "tone")] ?? TONE.champagne} ${
            above ? "lg:col-span-full lg:py-20" : "lg:order-1 lg:col-span-1 lg:px-8 lg:py-16"
          }`}
        >
          {eyebrow ? <p className={`small-line text-ui ${burgundy ? "text-ivory/75" : "text-ink-muted"}`}>{eyebrow}</p> : null}
          {title ? <H className={`${above ? "text-display" : "text-title"} max-w-full whitespace-pre-line text-balance font-medium leading-[1.05] tracking-[-0.02em] [overflow-wrap:anywhere]`}>{title}</H> : null}
          {body ? <p className={`max-w-[32rem] whitespace-pre-line text-balance text-lead leading-relaxed ${burgundy ? "text-ivory/85" : "text-ink"}`}>{body}</p> : null}
        </div>
      ) : null}
      {outfits.map((o, i) => (
        <Tile
          key={o.id}
          href={o.href}
          className={`${n % 2 && i === n - 1 ? "aspect-[calc(0.8/var(--tall,1))] max-lg:col-span-2" : "aspect-[calc(2/3/var(--tall,1))]"} lg:aspect-auto ${!above && i >= Math.ceil(n / 2) ? "lg:order-2" : ""} ${words || !above ? "" : "lg:row-span-2"}`}
        >
          <Photo
            src={o.image}
            alt={[o.side, o.name].filter(Boolean).join(", ")}
            sizes={`(min-width: 1024px) ${Math.round(share * 1.3)}vw, ${n % 2 && i === n - 1 ? 110 : 65}vw`}
            position="50% 30%"
            priority={first}
            className={o.href ? ZOOM : ""}
          />
          {o.side || o.name ? (
            <div className={`${DIM} absolute inset-x-0 bottom-0 flex flex-col items-center px-3 pb-4 pt-14 text-center text-ivory [--fade:3.5rem] lg:pb-7 lg:pt-24 lg:[--fade:6rem]`}>
              {o.side ? <p className="text-ui text-ivory/85">{o.side}</p> : null}
              {o.name ? <h3 className="mt-0.5 text-balance text-h4 font-medium leading-tight">{o.name}</h3> : null}
            </div>
          ) : null}
        </Tile>
      ))}
    </section>
  );
}

function Tile({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  const box = `section-own group relative block overflow-hidden bg-champagne ${className}`;
  return href ? (
    <Link href={href} className={`${box} focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ivory`}>
      {children}
    </Link>
  ) : (
    <div className={box}>{children}</div>
  );
}

/**
 * Book for the two of them: the couple's photograph with the words and a button for each set on
 * it, then the steps. On a phone the words stand below the photograph, so they never cover a face.
 */
export function WeddingConsultation({ s, first }: SectionProps) {
  const t = (key: string) => str(s.settings, key).trim();
  const H = first ? "h1" : "h2";
  const image = mediaUrl(s.settings, "image");
  const buttons = (["bride", "groom"] as const).map((k) => ({ id: k, label: t(`${k}Label`), href: t(`${k}Href`) || "/appointments" })).filter((b) => b.label);
  const words = Boolean(t("eyebrow") || t("title") || t("body") || buttons.length);
  return (
    <section id="journey" aria-label={t("title") || "Book a consultation"} className={`${SHOP} scroll-mt-[var(--header-h)] pb-20 lg:pb-28`}>
      <div className={`overflow-hidden bg-burgundy ${image ? "lg:relative lg:h-[calc((100svh-var(--header-h))*var(--tall,1))] lg:max-h-[calc(62rem*var(--tall,1))] lg:min-h-[calc(40rem*var(--tall,1))]" : ""}`}>
        {image ? (
          <div className="relative aspect-[calc(0.8/var(--tall,1))] overflow-hidden sm:aspect-[calc(1.5/var(--tall,1))] lg:absolute lg:inset-0 lg:aspect-auto">
            <Photo src={image} alt="" sizes="(min-width: 640px) 110vw, 230vw" position="50% 35%" priority={first} />
          </div>
        ) : null}
        {words ? (
          <div
            className={`section-words flex flex-col items-center px-5 py-12 text-center text-ivory ${
              image ? "lg:absolute lg:inset-x-0 lg:bottom-0 lg:bg-[linear-gradient(to_top,rgba(42,33,30,0.78),rgba(42,33,30,0.45)_60%,transparent)] lg:pb-14 lg:pt-40" : "lg:py-24"
            }`}
          >
            {t("eyebrow") ? <p className="small-line mb-2 text-ui text-ivory/80">{t("eyebrow")}</p> : null}
            {t("title") ? <H className="max-w-[18ch] whitespace-pre-line text-balance text-display font-medium leading-[1.05] tracking-[-0.02em]">{t("title")}</H> : null}
            {t("body") ? <p className="mt-4 max-w-[34rem] whitespace-pre-line text-balance text-lead leading-relaxed text-ivory/85">{t("body")}</p> : null}
            {buttons.length ? (
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                {buttons.map((b) => (
                  <Link key={b.id} href={b.href} className={`${LIGHT} max-sm:min-w-0 max-sm:px-5`}>
                    {b.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
      <Steps blocks={s.blocks} />
    </section>
  );
}

/** Wedding outfits: hers and his on one wall, with a button to see one side alone. */
export function WeddingOutfits({ s, cat, first }: SectionProps) {
  const chosen = (key: string): Piece[] =>
    (Array.isArray(s.settings[key]) ? (s.settings[key] as unknown[]) : []).map((slug) => cat.piece(String(slug))).filter((p): p is Piece => Boolean(p));
  const bride = chosen("bride");
  const groom = chosen("groom");
  if (!bride.length && !groom.length) return null;
  const H = first ? "h1" : "h2";
  const eyebrow = str(s.settings, "eyebrow").trim();
  const title = str(s.settings, "title").trim();
  const link = str(s.settings, "linkLabel").trim();
  return (
    <section aria-label={title || "Wedding outfits"} className={`${SHOP} pb-20 pt-16 lg:pb-28 lg:pt-24`}>
      {eyebrow || title ? (
        <div className="section-head section-words px-4 pb-4 text-center">
          {eyebrow ? <p className="small-line mb-2 text-ui text-ink-muted">{eyebrow}</p> : null}
          {title ? <H className={TITLE}>{title}</H> : null}
        </div>
      ) : null}
      <OutfitWall
        bride={bride}
        groom={groom}
        labels={{
          all: str(s.settings, "allLabel").trim() || "All",
          bride: str(s.settings, "brideLabel").trim() || "The bride",
          groom: str(s.settings, "groomLabel").trim() || "The groom",
        }}
      />
      {link ? (
        <p className="mt-10 text-center">
          <Link href={str(s.settings, "linkHref") || "/shop"} className={SOLID}>
            {link}
          </Link>
        </p>
      ) : null}
    </section>
  );
}
