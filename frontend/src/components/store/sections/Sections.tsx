import { Fragment, type ComponentType } from "react";
import AppointmentBooking from "@/components/store/AppointmentBooking";
import { partCss } from "@/lib/cms/design";
import { styleCss } from "@/lib/cms/sectionStyle";
import { fontChoice, mediaUrl, resolveSection, str, type PageContent, type Section, type SourceProduct } from "@/lib/cms/sections";
import { resolvePhoto, type Catalogue } from "@/lib/store/catalogue";
import {
  BridalJourney,
  Categories,
  Craftsmanship,
  Cta,
  FeaturedCollection,
  Hero,
  ImageWithText,
  ProductRail,
  World,
  type SectionProps,
} from "./editorial";
import Lookbook from "./Lookbook";
import VideoBanner from "./VideoBanner";
import { WeddingCeremony, WeddingConsultation, WeddingOpening, WeddingOutfits } from "./Weddings";
import { WorldBeside, WorldCraft, WorldOpening, WorldPhoto } from "./World";

const RENDERERS: Record<string, ComponentType<SectionProps>> = {
  hero: Hero,
  "video-banner": ({ s }) => (
    <VideoBanner
      video={mediaUrl(s.settings, "video")}
      image={mediaUrl(s.settings, "image")}
      focus={str(s.settings, "focus")}
    />
  ),
  categories: Categories,
  "featured-collection": FeaturedCollection,
  "product-rail": ProductRail,
  "bridal-journey": BridalJourney,
  craftsmanship: Craftsmanship,
  world: World,
  "image-with-text": ImageWithText,
  cta: Cta,
  lookbook: ({ s }) => <Lookbook s={s} />,
  appointments: ({ s }) => <AppointmentBooking words={s.settings} />,
  "wedding-opening": WeddingOpening,
  "wedding-ceremony": WeddingCeremony,
  "wedding-outfits": WeddingOutfits,
  "wedding-consultation": WeddingConsultation,
  "world-opening": WorldOpening,
  "world-photo": WorldPhoto,
  "world-story": WorldBeside,
  "world-craft": WorldCraft,
  "world-closing": WorldBeside,
};

/** Every server-disk path (/images, /videos) in a section becomes its library copy, or "" if the library has none. */
function withLibraryPhotos(section: Section, frames?: Record<string, string>): Section {
  if (!frames || !Object.keys(frames).length) return section;
  const swap = (v: unknown): unknown =>
    typeof v === "string"
      ? resolvePhoto(v, frames)
      : Array.isArray(v)
        ? v.map(swap)
        : v && typeof v === "object"
          ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, swap(x)]))
          : v;
  return swap(section) as Section;
}

/** The rules for the fonts chosen in one section, or blank when it follows the site. */
const fontsOf = (s: Section) =>
  /^[\w-]+$/.test(s.id)
    ? partCss(`[data-fonts="${s.id}"]`, { headings: fontChoice(s.settings, "headingFont"), text: fontChoice(s.settings, "textFont"), buttons: fontChoice(s.settings, "buttonFont") })
    : "";

/** The rules for the spacing, size and colours of one section on this page. */
const styleOf = (s: Section, page: PageContent) => (/^[\w-]+$/.test(s.id) ? styleCss(`[data-style="${s.id}"]`, s, page.layout) : "");

/** A live product as the source of a section's blank fields. */
function sourceOf(cat: Catalogue, slug: string): SourceProduct | undefined {
  const p = cat.piece(slug);
  return p && { slug: p.slug, name: p.name, image: p.images[0] ? { url: p.images[0], kind: "image" } : null, film: p.video ?? null };
}

/**
 * Renders a CMS page's enabled sections in order; the first one carries the page's h1.
 * `marked` wraps each section with its id, for the Studio's live preview.
 * `titled` means the page's h1 is already above.
 */
export default function Sections({
  page,
  cat,
  marked = false,
  titled = false,
}: {
  page: PageContent;
  cat: Catalogue;
  marked?: boolean;
  titled?: boolean;
}) {
  const sections = page.sections
    .filter((s) => s.enabled && RENDERERS[s.type])
    .map((s) => resolveSection(s, (slug) => sourceOf(cat, slug)))
    .map((s) => withLibraryPhotos(s, cat.frames));
  return (
    <>
      {sections.map((s, i) => {
        const Render = RENDERERS[s.type];
        const fonts = fontsOf(s);
        const style = styleOf(s, page);
        const section = <Render key={s.id} s={s} cat={cat} first={i === 0 && !titled} />;
        if (!marked && !fonts && !style) return section;
        return (
          <Fragment key={s.id}>
            {fonts || style ? <style dangerouslySetInnerHTML={{ __html: fonts + style }} /> : null}
            <div data-section={marked ? s.id : undefined} data-fonts={fonts ? s.id : undefined} data-style={style ? s.id : undefined} className={marked || style ? undefined : "contents"}>
              {section}
            </div>
          </Fragment>
        );
      })}
    </>
  );
}
