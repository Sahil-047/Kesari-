import { colourOf, designCss, FONT_PAGES, isDark, productTypeCss } from "@/lib/cms/design";
import { columnOf, fontChoice, mediaUrl, menuItemOf, siteSections, str, type LinkColumn, type MenuItem, type PageContent } from "@/lib/cms/sections";
import { isEmail, isPhone, isWhatsapp, SOCIALS, socialUrl, whatsappDigits, type SocialKey } from "@/lib/contact";

const keep = (value: string, ok: (v: string) => boolean) => (value && ok(value) ? value.trim() : "");

export type SocialLink = { key: SocialKey; label: string; href: string };

export type SiteSettings = {
  announcements: { text: string; href?: string }[];
  /** The top strip also tells the delivery country; without it and without messages there is no strip. */
  strip: { shown: boolean; country: boolean };
  contact: { whatsapp: string; phone: string; email: string; address: string; hours: string };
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
    /** Icons of the house's pages, under the newsletter or under the links. */
    social: { place: "letter" | "below"; links: SocialLink[] };
    name: string;
    left: string;
    right: string;
  };
  productPage: {
    /** The words of every part, by field name (the "product-page" section). */
    words: Record<string, string>;
    services: { label: string; icon: string }[];
    /** Rows of the size guide; the first holds the column names. */
    sizes: { women: string[][]; men: string[][] };
    background: unknown;
    colour: unknown;
  };
};

/** "XS, 32, 26" on each line, as rows of cells. */
const tableOf = (value: string) =>
  value
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line) => line.split(/[,\t]/).map((cell) => cell.trim()));

const oneOf = <T extends string>(v: string, options: readonly T[]): T => options.find((o) => o === v) ?? options[0];

/** Global settings from the CMS "site" page: top strip, navbar, footer and contact details. */
export function siteSettings(page: PageContent): SiteSettings {
  const parts = new Map(siteSections(page.sections).map((s) => [s.type, s]));
  const of = (type: string) => parts.get(type)!;
  const bar = of("announcement");
  const contact = of("contact").settings;
  const nav = of("navbar");
  const foot = of("footer");
  const product = of("product-page");
  const word = (key: string) => str(foot.settings, key).trim();
  const announcements = bar.blocks.map((b) => ({ text: str(b.settings, "text"), href: str(b.settings, "href") || undefined })).filter((m) => m.text);
  const country = bar.settings.showCountry !== false;
  const place = str(foot.settings, "layout");
  const icons = str(foot.settings, "social");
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
      social: {
        place: place === "none" || icons === "below" ? "below" : "letter",
        links: icons === "none" ? [] : SOCIALS.flatMap(({ key, label }) => ({ key, label, href: socialUrl(key, word(key)) ?? "" })).filter((s) => s.href),
      },
      name: word("name"),
      left: word("left"),
      right: word("right"),
    },
    productPage: {
      words: Object.fromEntries(Object.keys(product.settings).map((key) => [key, str(product.settings, key).trim()])),
      services: product.blocks.map((b) => ({ label: str(b.settings, "label").trim(), icon: str(b.settings, "icon") })).filter((s) => s.label),
      sizes: { women: tableOf(str(product.settings, "sizeWomen")), men: tableOf(str(product.settings, "sizeMen")) },
      background: product.settings.background,
      colour: product.settings.colour,
    },
    // A detail that isn't a real number or email is left out, never shown as a broken link.
    contact: {
      whatsapp: keep(str(contact, "whatsapp"), isWhatsapp),
      phone: keep(str(contact, "phone"), isPhone),
      email: keep(str(contact, "email"), isEmail),
      address: str(contact, "address").trim(),
      hours: str(contact, "hours").trim(),
    },
  };
}

/** The stylesheet for the fonts, sizes and colours set in the Studio; blank while everything is as designed. */
export function siteCss(page: PageContent): string {
  const parts = new Map(siteSections(page.sections).map((s) => [s.type, s.settings]));
  const of = (type: string) => parts.get(type) ?? {};
  const [strip, navbar, footer, fonts] = ["announcement", "navbar", "footer", "fonts"].map(of);
  const product = of("product-page");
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
  }) + productTypeCss((name) => fontChoice(product, name));
}

/** wa.me link to the house, or null when no number is set. */
export function whatsappLink(number: string, text: string): string | null {
  const digits = whatsappDigits(number);
  if (digits.length < 11) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
