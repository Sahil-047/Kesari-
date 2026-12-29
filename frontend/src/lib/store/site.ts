import { colourOf, designCss, FONT_PAGES, isDark } from "@/lib/cms/design";
import { columnOf, fontChoice, mediaUrl, menuItemOf, siteSections, str, type LinkColumn, type MenuItem, type PageContent } from "@/lib/cms/sections";
import { instagramUrl, isEmail, isPhone, isWhatsapp } from "@/lib/contact";

const keep = (value: string, ok: (v: string) => boolean) => (value && ok(value) ? value.trim() : "");

export type SiteSettings = {
  announcements: { text: string; href?: string }[];
  /** The top strip also tells the delivery country; without it and without messages there is no strip. */
  strip: { shown: boolean; country: boolean };
  contact: { whatsapp: string; phone: string; email: string; instagram: string };
  navbar: {
    menus: (MenuItem & { id: string })[];
    logo: string;
    /** The light logo reads on a dark bar. */
    dark: boolean;
    layout: "centre" | "left" | "below";
    scroll: "tuck" | "stay" | "away";
    button: { label: string; href: string; style: "text" | "filled" | "outline" } | null;
    search: boolean;
    wishlist: boolean;
    country: boolean;
  };
  footer: {
    columns: LinkColumn[];
    letter: { place: "middle" | "top" | "side"; title: string; text: string; hint: string; button: string; thanks: string } | null;
    name: string;
    left: string;
    right: string;
  };
};

const oneOf = <T extends string>(v: string, options: readonly T[]): T => options.find((o) => o === v) ?? options[0];

/** Global settings from the CMS "site" page: top strip, navbar, footer and contact details. */
export function siteSettings(page: PageContent): SiteSettings {
  const parts = new Map(siteSections(page.sections).map((s) => [s.type, s]));
  const of = (type: string) => parts.get(type)!;
  const bar = of("announcement");
  const contact = of("contact").settings;
  const nav = of("navbar");
  const foot = of("footer");
  const word = (key: string) => str(foot.settings, key).trim();
  const announcements = bar.blocks.map((b) => ({ text: str(b.settings, "text"), href: str(b.settings, "href") || undefined })).filter((m) => m.text);
  const country = bar.settings.showCountry !== false;
  const place = str(foot.settings, "layout");
  const button = str(nav.settings, "buttonLabel").trim();
  return {
    announcements,
    strip: { shown: bar.enabled && (country || announcements.length > 0), country },
    navbar: {
      menus: nav.blocks.map((b) => ({ id: b.id, ...menuItemOf(b.settings) })).filter((m) => m.label.trim()),
      logo: mediaUrl(nav.settings, "logo"),
      dark: isDark(colourOf(nav.settings.background) || "#ffffff"),
      layout: oneOf(str(nav.settings, "layout"), ["centre", "left", "below"]),
      scroll: oneOf(str(nav.settings, "scroll"), ["tuck", "stay", "away"]),
      button: button ? { label: button, href: str(nav.settings, "buttonHref") || "/appointments", style: oneOf(str(nav.settings, "buttonStyle"), ["text", "filled", "outline"]) } : null,
      search: nav.settings.showSearch !== false,
      wishlist: nav.settings.showWishlist !== false,
      country: nav.settings.showCountry !== false,
    },
    footer: {
      columns: foot.blocks.map((b) => columnOf(b.settings)),
      letter:
        place === "none"
          ? null
          : { place: oneOf(place, ["middle", "top", "side"]), title: word("letterTitle"), text: word("letterText"), hint: word("letterHint"), button: word("letterButton") || "Subscribe", thanks: word("letterThanks") },
      name: word("name"),
      left: word("left"),
      right: word("right"),
    },
    // A detail that isn't a real number, address or Instagram link is left out, never shown as a broken link.
    contact: {
      whatsapp: keep(str(contact, "whatsapp"), isWhatsapp),
      phone: keep(str(contact, "phone"), isPhone),
      email: keep(str(contact, "email"), isEmail),
      instagram: instagramUrl(str(contact, "instagram")) ?? "",
    },
  };
}

/** The stylesheet for the fonts, sizes and colours set in the Studio; blank while everything is as designed. */
export function siteCss(page: PageContent): string {
  const parts = new Map(siteSections(page.sections).map((s) => [s.type, s.settings]));
  const of = (type: string) => parts.get(type) ?? {};
  const [strip, navbar, footer, fonts] = ["announcement", "navbar", "footer", "fonts"].map(of);
  return designCss({
    title: fontChoice(fonts, "title"),
    headings: fontChoice(fonts, "headings"),
    small: fontChoice(fonts, "small"),
    text: fontChoice(fonts, "text"),
    buttons: fontChoice(fonts, "buttons"),
    names: fontChoice(fonts, "names"),
    tiles: fontChoice(fonts, "tiles"),
    prices: fontChoice(fonts, "prices"),
    lines: fontChoice(fonts, "lines"),
    pages: FONT_PAGES.map(({ value }) => ({
      page: value,
      headings: fontChoice(fonts, `${value}Headings`),
      text: fontChoice(fonts, `${value}Text`),
      buttons: fontChoice(fonts, `${value}Buttons`),
    })),
    strip: { font: fontChoice(strip, "font"), background: strip.background, colour: strip.colour, hidden: !siteSettings(page).strip.shown },
    navbar: {
      font: fontChoice(navbar, "font"),
      background: navbar.background,
      colour: navbar.colour,
      logoSize: navbar.logoSize,
      height: navbar.height,
      menuBelow: navbar.layout === "below",
      scrollsAway: navbar.scroll === "away",
    },
    footer: { font: fontChoice(footer, "font"), nameFont: fontChoice(footer, "nameFont"), background: footer.background, colour: footer.colour },
  });
}

/** wa.me link to the house, or null when no number is set. */
export function whatsappLink(number: string, text: string): string | null {
  let digits = number.replace(/\D/g, "");
  if (digits.length === 10) digits = `91${digits}`;
  if (digits.length < 10) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
