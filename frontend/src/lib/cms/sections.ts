/**
 * CMS section registry, shared by the storefront and the Studio editor.
 * It defines which sections and fields exist; it holds no content.
 *
 * A page is an ordered list of sections. Each section has a `type` (the
 * storefront component that renders it), `settings` (its fields) and
 * optional `blocks` (repeatable items such as journey steps or lookbook
 * frames). Adding a section type = one entry here + one component in
 * components/store/sections. The API stores the JSON and checks its shape.
 */

import { contactChecks, socialCheck, SOCIALS } from "@/lib/contact";
import { withCrop, type Crop } from "@/lib/crop";
import { FONT_PAGES, PRODUCT_TYPE, type FontChoice } from "./design";
import { APPOINTMENTS_DEFAULTS, appointmentsStart, CLIENT_CARE_DEFAULTS, clientCareStart, FAQ_DEFAULTS, faqStart, POLICIES_DEFAULTS, policiesStart } from "./helpPages";
import { styleFields } from "./sectionStyle";

export type PageSlug = "site" | "home" | "shop" | "new-arrivals" | "weddings" | "world-of-kesari" | "faq" | "policies" | "client-care" | "appointments" | "collections" | `collection-${string}`;
/** The pages a section can be on; the pages of single collections are all of one kind. */
export type PageKind = Exclude<PageSlug, `collection-${string}`> | "collection";
const isCollection = (slug: PageSlug): slug is `collection-${string}` => slug.startsWith("collection-");
export const pageKind = (slug: PageSlug): PageKind => (isCollection(slug) ? "collection" : slug);

export type MediaValue = { url: string; kind?: "image" | "video"; alt?: string; media?: string; crop?: Crop } | null;

export type FieldType =
  | "text"
  | "textarea"
  | "link"
  | "image"
  | "video"
  | "number"
  | "boolean"
  | "select"
  | "collection"
  | "product"
  /** Hand-ordered product slugs. */
  | "products"
  | "category"
  /** Typeface, style and size (a FontChoice, lib/cms/design.ts). */
  | "font"
  | "colour"
  /** A percentage on a slider; 100 is as designed. */
  | "range"
  /** Pixels on a slider; blank is as designed. */
  | "space";

/** What a blank field takes from the product chosen in the same section or block. */
export type AutoFrom = "name" | "image" | "film" | "link" | "action";

export type FieldDef = {
  name: string;
  label: string;
  type: FieldType;
  options?: readonly { value: string; label: string }[];
  hint?: string;
  /** Left blank, the field follows the chosen product (see `resolveSettings`). */
  from?: AutoFrom;
  /** Rarely needed: kept under "More options" in the Studio. */
  more?: boolean;
  policyFormat?: boolean;
  /** Fields of one group fold under its name. */
  group?: string;
  /** What a font does while none is chosen, where it follows another part. */
  follows?: string;
  /** Limits of a "range". */
  min?: number;
  max?: number;
  /** Only relevant while another field has one of these values. */
  showIf?: { field: string; in: readonly string[] };
  /** What the site shows while the field was never set. */
  fallback?: string;
  /** Value in a newly added section. */
  initial?: unknown;
  /** For typed values: what is wrong with one, or null. Blank values are not checked. */
  check?: (value: string) => string | null;
};

export type BlockDef = { type: string; label: string; fields: FieldDef[] };

export type SectionDef = {
  type: string;
  label: string;
  description: string;
  fields: FieldDef[];
  block?: BlockDef;
  /** The group the blocks fold under, when the fields are in groups. */
  blockGroup?: string;
  maxBlocks?: number;
  /** Pages this section may be added to. */
  pages: PageKind[];
  /** At most one per page (e.g. the announcement bar). */
  single?: boolean;
  /** Always on its page, in its place: it is never added, moved or hidden, only its words change. */
  fixed?: boolean;
  /** Fixed in its place, but it can be hidden. */
  hideable?: boolean;
  /** What the page is for: it can be moved and hidden, never removed. */
  keep?: boolean;
  /** Settings of the blocks a newly added section begins with. */
  starts?: Record<string, unknown>[];
};

export type Block = { id: string; type: string; settings: Record<string, unknown> };
export type Section = { id: string; type: string; enabled: boolean; settings: Record<string, unknown>; blocks: Block[] };
/** What a whole page shares: pixels between its sections (null is as designed) and the heading above its products. */
export type PageLayout = { gap?: number | null; gapPhone?: number | null; title?: string };
export type PageContent = { sections: Section[]; seo?: { title?: string; description?: string }; layout?: PageLayout };

/* ------------------------------------------------- filled from a product */

/**
 * A section names a product once; its photo, name and link are read from
 * the catalogue when the page is shown. Nothing is copied, so editing the
 * product updates every page that features it. The Studio and the storefront
 * both use `resolveSettings`, so the editor shows exactly what visitors get.
 */
export type SourceProduct = { slug: string; name: string; image?: MediaValue; film?: MediaValue };

const isBlank = (v: unknown) =>
  v === null || v === undefined || (typeof v === "string" && !v.trim()) || (typeof v === "object" && !Array.isArray(v) && !(v as { url?: string }).url);

export function autoValue(product: SourceProduct, from: AutoFrom): unknown {
  switch (from) {
    case "name":
      return product.name;
    case "image":
      return product.image ?? null;
    case "film":
      return product.film ?? null;
    case "link":
      return `/product/${product.slug}`;
    case "action":
      return "Explore";
  }
}

/** Fills blank fields from the chosen product. Anything typed or picked by hand wins. */
export function resolveSettings(fields: FieldDef[], settings: Record<string, unknown>, product?: SourceProduct) {
  if (!product) return settings;
  // A photo picked by hand must not be covered by the product's own film.
  const ownPhoto = fields.some((f) => f.from === "image" && !isBlank(settings[f.name]));
  const out = { ...settings };
  for (const f of fields) {
    if (!f.from || !isBlank(settings[f.name]) || (f.from === "film" && ownPhoto)) continue;
    out[f.name] = autoValue(product, f.from);
  }
  return out;
}

/** `resolveSettings` for a whole section and its blocks. */
export function resolveSection(section: Section, find: (slug: string) => SourceProduct | undefined): Section {
  const def = SECTION_BY_TYPE.get(section.type);
  if (!def) return section;
  const product = (s: Record<string, unknown>) => (typeof s.product === "string" && s.product ? find(s.product) : undefined);
  return {
    ...section,
    settings: resolveSettings(def.fields, section.settings, product(section.settings)),
    blocks: section.blocks.map((b) => ({ ...b, settings: resolveSettings(def.block?.fields ?? [], b.settings, product(b.settings)) })),
  };
}

/* ----------------------------------------------------------------- fields */

type Extra = Partial<Omit<FieldDef, "name" | "label" | "type">>;
const text = (name: string, label: string, extra?: Extra): FieldDef => ({ name, label, type: "text", ...extra });
const area = (name: string, label: string, extra?: Extra): FieldDef => ({ name, label, type: "textarea", ...extra });
const link = (name: string, label: string, extra?: Extra): FieldDef => ({ name, label, type: "link", ...extra });
const image = (name: string, label: string, extra?: Extra): FieldDef => ({ name, label, type: "image", ...extra });
const film = (name: string, label: string, extra?: Extra): FieldDef => ({ name, label, type: "video", ...extra });
const select = (name: string, label: string, options: FieldDef["options"], extra?: Extra): FieldDef => ({ name, label, type: "select", options, initial: options?.[0]?.value, ...extra });
const toggle = (name: string, label: string, initial: boolean, extra?: Extra): FieldDef => ({ name, label, type: "boolean", initial, ...extra });
const range = (name: string, label: string, min: number, max: number, extra?: Extra): FieldDef => ({ name, label, type: "range", initial: 100, min, max, ...extra });
const colour = (name: string, label: string, extra?: Extra): FieldDef => ({ name, label, type: "colour", initial: "", ...extra });
/** Words the site shows until the editor changes them; cleared, they are left out. */
const says = (name: string, label: string, words: string, type: "text" | "textarea" = "text"): FieldDef => ({ name, label, type, initial: words, fallback: words });
const WEBSITE = "Same as the website";
const font = (name: string, label: string, extra?: Extra): FieldDef => ({ name, label, type: "font", initial: {}, ...extra });
const LOOK = [colour("background", "Background", { group: "Colours" }), colour("colour", "Text", { group: "Colours" })];
/** Which side of its words a photo stands on. */
const side = (initial: "left" | "right", label = "Photo on the"): FieldDef =>
  select("side", label, [{ value: "left", label: "Left" }, { value: "right", label: "Right" }], { initial });
/** One of the World of Kesari page's first photographs (public/world). */
const still = (name: string, alt: string): MediaValue => ({ url: `/world/${name}.jpg`, kind: "image", alt });
const product: FieldDef = { name: "product", label: "Product", type: "product" };
const MORE = { more: true } as const;
/** The Collections page and the page of each collection. */
const COLLECTION_PAGES: PageKind[] = ["collections", "collection"];
/** Pages built from sections of every kind. */
const STORE_PAGES: PageKind[] = ["home", "weddings", "world-of-kesari", ...COLLECTION_PAGES];
/** What the home page may have but a wedding page has no use for. */
const HOME: PageKind[] = ["home", "world-of-kesari", ...COLLECTION_PAGES];
const WORLD: PageKind[] = ["world-of-kesari"];
/** Product listings with one fixed section: the video above the pieces. */
const VIDEO_PAGES: PageKind[] = ["shop", "new-arrivals"];

/** Where a product grid gets its products. */
const SOURCE_OPTIONS = [
  { value: "chosen", label: "Outfits I choose" },
  { value: "new", label: "New arrivals" },
  { value: "category", label: "One category" },
  { value: "curated", label: "All products" },
] as const;
/** Sources saved by older versions of the page editor; still rendered, no longer offered. */
export const LEGACY_SOURCES: Record<string, string> = { ready: "Ready to ship", bridal: "Bridal" };

/** Which part of a film stays in view when the 16:9 frame crops it. */
export const VIDEO_FOCUS = [
  { value: "top", label: "Top" },
  { value: "middle", label: "Middle" },
  { value: "bottom", label: "Bottom" },
] as const;

/* -------------------------------------------------------------- sections */

export const SECTIONS: SectionDef[] = [
  {
    type: "announcement",
    label: "Top message strip",
    description: "Offers or notices at the very top of every page",
    pages: ["site"],
    fixed: true,
    hideable: true,
    fields: [toggle("showCountry", "Show the delivery country and currency", true, { group: "Messages" }), font("font", "Font", { group: "Font", follows: "Same as text" }), ...LOOK],
    block: { type: "message", label: "Message", fields: [text("text", "Message"), link("href", "Goes to (optional)")] },
    blockGroup: "Messages",
    maxBlocks: 6,
  },
  {
    type: "navbar",
    label: "Navbar",
    description: "Menus, logo, buttons, font and colours",
    pages: ["site"],
    fixed: true,
    block: { type: "menu-item", label: "Menu", fields: [] },
    blockGroup: "Menus",
    maxBlocks: 12,
    fields: [
      image("logo", "Logo", { group: "Logo and layout" }),
      range("logoSize", "Logo size", 50, 220, { group: "Logo and layout" }),
      select("layout", "Layout", [
        { value: "centre", label: "Logo in the middle, menus on the left" },
        { value: "left", label: "Logo on the left, menus in the middle" },
        { value: "below", label: "Logo in the middle, menus below it" },
      ], { group: "Logo and layout" }),
      range("height", "Bar height", 70, 200, { group: "Logo and layout" }),
      select("scroll", "While scrolling", [
        { value: "tuck", label: "Hides going down, returns going up" },
        { value: "stay", label: "Always stays on top" },
        { value: "away", label: "Scrolls away with the page" },
      ], { group: "Logo and layout" }),
      text("buttonLabel", "Button", { initial: "Book Appointment", group: "Button and icons" }),
      link("buttonHref", "Button goes to", { initial: "/appointments", group: "Button and icons" }),
      select("buttonStyle", "Button style", [{ value: "text", label: "Plain text" }, { value: "filled", label: "Filled" }, { value: "outline", label: "Outline" }], { group: "Button and icons" }),
      toggle("showSearch", "Search", true, { group: "Button and icons" }),
      toggle("showWishlist", "Wishlist", true, { group: "Button and icons" }),
      toggle("showCountry", "Country and currency", true, { group: "Button and icons" }),
      font("font", "Font", { group: "Font", follows: "Same as text" }),
      ...LOOK,
    ],
  },
  {
    type: "footer",
    label: "Footer",
    description: "Links, social media, newsletter, big name, font and colours",
    pages: ["site"],
    fixed: true,
    block: { type: "footer-column", label: "Column", fields: [] },
    blockGroup: "Links",
    maxBlocks: 6,
    fields: [
      ...SOCIALS.map(({ key, label }) => text(key, label, { initial: "", check: socialCheck(key), group: "Social media icons" })),
      select("social", "Place", [
        { value: "letter", label: "Under the newsletter" },
        { value: "below", label: "Under the links" },
        { value: "none", label: "Hidden" },
      ], { group: "Social media icons" }),
      select("layout", "Newsletter", [
        { value: "middle", label: "In the middle, links on both sides" },
        { value: "top", label: "On top, links below" },
        { value: "side", label: "On the left, links beside it" },
        { value: "none", label: "No newsletter" },
      ], { group: "Newsletter" }),
      text("letterTitle", "Heading", { initial: "The Kesari letter", group: "Newsletter", showIf: { field: "layout", in: ["", "middle", "top", "side"] } }),
      area("letterText", "Text", { initial: "New collections, sittings and stories from the atelier.", group: "Newsletter", showIf: { field: "layout", in: ["", "middle", "top", "side"] } }),
      text("letterHint", "Words in the email box", { initial: "Your email", group: "Newsletter", showIf: { field: "layout", in: ["", "middle", "top", "side"] } }),
      text("letterButton", "Button", { initial: "Subscribe", group: "Newsletter", showIf: { field: "layout", in: ["", "middle", "top", "side"] } }),
      text("letterThanks", "After subscribing", { initial: "Thank you. The next letter will find you.", group: "Newsletter", showIf: { field: "layout", in: ["", "middle", "top", "side"] } }),
      text("name", "Big name", { initial: "Kesari", group: "Big name and last line" }),
      font("nameFont", "Big name font", { group: "Big name and last line" }),
      text("left", "Last line, left", { initial: "© Kesari by Bhumika Patel", group: "Big name and last line" }),
      text("right", "Last line, right", { initial: "Ahmedabad", group: "Big name and last line" }),
      font("font", "Font", { group: "Font", follows: "Same as text" }),
      ...LOOK,
    ],
  },
  {
    type: "fonts",
    label: "Fonts",
    description: "Every kind of text on the site, and each page by itself",
    pages: ["site"],
    fixed: true,
    fields: [
      font("title", "Opening title", { group: "Opening title", follows: "Same as headings" }),
      font("headings", "Headings", { group: "Headings" }),
      font("small", "Small headings", { group: "Small headings", follows: "Same as headings" }),
      font("text", "Text", { group: "Text" }),
      font("buttons", "Buttons", { group: "Buttons", follows: "Same as text" }),
      font("names", "Product names", { group: "Product names", follows: "Same as the rest" }),
      font("prices", "Prices", { group: "Prices", follows: "Same as text" }),
      font("tiles", "Category and collection names", { group: "Category and collection names", follows: "Same as the rest" }),
      font("lines", "Small lines and labels", { group: "Small lines and labels", follows: "Same as text" }),
      ...FONT_PAGES.flatMap(({ value, label: group }) => [
        font(`${value}Headings`, "Headings", { group, follows: WEBSITE }),
        font(`${value}Text`, "Text", { group, follows: WEBSITE }),
        font(`${value}Buttons`, "Buttons", { group, follows: WEBSITE }),
      ]),
    ],
  },
  {
    type: "contact",
    label: "Contact details",
    description: "WhatsApp, phone, email, address and hours",
    pages: ["site"],
    fixed: true,
    fields: [
      text("whatsapp", "WhatsApp number", { hint: "With country code, e.g. 919876543210", check: contactChecks.whatsapp }),
      text("phone", "Phone", { check: contactChecks.phone }),
      text("email", "Email", { check: contactChecks.email }),
      area("address", "Address"),
      area("hours", "Opening hours"),
    ],
  },
  {
    type: "product-page",
    label: "Product page",
    description: "Typography, prices, size guide and expandable details on every product",
    pages: ["site"],
    fixed: true,
    block: {
      type: "service",
      label: "Service",
      fields: [
        text("label", "Name"),
        select("icon", "Icon", [
          { value: "customise", label: "Needle and thread" },
          { value: "delivery", label: "Delivery van" },
          { value: "preview", label: "Video camera" },
          { value: "fitting", label: "Measuring tape" },
        ]),
      ],
    },
    blockGroup: "Contact our stylist",
    maxBlocks: 8,
    fields: [
      ...PRODUCT_TYPE.map(({ name, label }) => font(name, label, { group: "Typography" })),
      text("taxNote", "Text under every price", { initial: "Inc. Tax & GST", hint: "Blank hides it", group: "Prices" }),
      text("saleLabel", "Word beside a sale price", { initial: "Sale", hint: "Blank hides it", group: "Prices" }),
      text("sizeLink", "Link beside the sizes", { initial: "View Size Guide", group: "Size guide" }),
      text("sizeTitle", "Heading", { initial: "Size guide", group: "Size guide" }),
      area("sizeWomen", "Womenswear sizes", { initial: "Size, Bust, Waist, Hip\nXS, 32, 26, 35\nS, 34, 28, 37\nM, 36, 30, 39\nL, 38, 32, 41\nXL, 40, 34, 43", hint: "One row on each line, with commas", group: "Size guide" }),
      area("sizeMen", "Menswear sizes", { initial: "Size, Chest, Waist, Collar\nXS, 36, 30, 15\nS, 38, 32, 15.5\nM, 40, 34, 16\nL, 42, 36, 16.5\nXL, 44, 38, 17", hint: "One row on each line, with commas", group: "Size guide" }),
      area("sizeNote", "Text below the sizes", {
        initial: "Body measurements in inches, indicative. Every piece is finished by hand, so the atelier confirms your measurements before cutting. Between sizes, or outside this range, choose Custom size.",
        group: "Size guide",
      }),
      text("detailsTitle", "Heading", { initial: "Product Details", group: "Product details" }),
      area("detailsEmpty", "When a product has no details", { initial: "Please contact our team for product details.", hint: "Details are written on each product", group: "Product details" }),
      text("stylistTitle", "Heading", { initial: "Contact Our Stylist", group: "Contact our stylist" }),
      area("stylistText", "Text", { initial: "Speak to our stylists for further assistance and queries.", group: "Contact our stylist" }),
      text("stylistChat", "WhatsApp button", { initial: "Chat With Us", hint: "Numbers, email and hours come from Contact details", group: "Contact our stylist" }),
      text("careTitle", "Heading", { initial: "Care Guide", group: "Care guide" }),
      area("careText", "Text", {
        initial: "Professional dry cleaning is recommended for embroidered and embellished garments. Store in a clean, dry place away from direct sunlight, moisture and excessive heat, and follow the specific care instructions.",
        group: "Care guide",
      }),
      text("careLabel", "Link", { initial: "Garment Care Guide", group: "Care guide" }),
      link("careHref", "Link goes to", { initial: "/policies#care", group: "Care guide" }),
      text("shippingTitle", "Heading", { initial: "Shipping & Return", group: "Shipping and return" }),
      area("shippingText", "Shipping", {
        initial: "Complimentary shipping within India. International shipping is available to selected destinations, with applicable duties and taxes payable by the customer unless stated otherwise.",
        group: "Shipping and return",
      }),
      area("returnsReady", "Returns, ready to ship", { initial: "Eligible ready-to-ship pieces may be considered for exchange or store credit, subject to inspection, approval and availability.", group: "Shipping and return" }),
      area("returnsMade", "Returns, made to order or custom size", {
        initial: "Once production begins, made-to-order and customised pieces are final sale, except for verified defects or where required by applicable law.",
        group: "Shipping and return",
      }),
      area("returnsAbroad", "Returns, outside India", {
        initial: "International orders are generally final sale, except for verified manufacturing defects, incorrect deliveries or where required by applicable law.",
        group: "Shipping and return",
      }),
      area("returnsUnknown", "Returns, availability not set", { initial: "Please contact our team to confirm the return and exchange terms for this piece.", group: "Shipping and return" }),
      area("returnsReport", "After the returns text", { initial: "Please report exchange requests or product issues within 48 hours of delivery.", group: "Shipping and return" }),
      text("shippingLabel", "First link", { initial: "Shipping Policy", group: "Shipping and return" }),
      link("shippingHref", "First link goes to", { initial: "/policies#shipping", group: "Shipping and return" }),
      text("returnsLabel", "Second link", { initial: "Return & Exchange Policy", group: "Shipping and return" }),
      link("returnsHref", "Second link goes to", { initial: "/policies#returns", group: "Shipping and return" }),
      text("abroadLabel", "Third link", { initial: "International Shipping, Customs & Duties", group: "Shipping and return" }),
      link("abroadHref", "Third link goes to", { initial: "/policies#international", group: "Shipping and return" }),
      text("disclaimerTitle", "Heading", { initial: "Disclaimer", group: "Disclaimer" }),
      area("disclaimerText", "Text", {
        initial: "Colours may look slightly different in person. Screens vary from one device to another, and the lighting and effects used in our photographs can also change how a shade appears.",
        hint: "Blank hides the section",
        group: "Disclaimer",
      }),
      ...LOOK,
    ],
  },
  /* Weddings: made for two, so each of these starts with the bride's side and the groom's. */
  {
    type: "wedding-opening",
    label: "Bride and groom",
    description: "The bride on one half of the screen, the groom on the other",
    pages: ["weddings"],
    fields: [text("title", "Heading below the photos"), area("body", "Text")],
    block: {
      type: "side",
      label: "Side",
      fields: [
        text("side", "Name on the photo"),
        image("image", "Photo"),
        film("video", "Video", MORE),
        text("buttonLabel", "Button text"),
        link("buttonHref", "Button goes to"),
      ],
    },
    maxBlocks: 2,
    starts: [
      { side: "The bride", buttonHref: "/shop/womenswear" },
      { side: "The groom", buttonHref: "/shop/menswear" },
    ],
  },
  {
    type: "wedding-ceremony",
    label: "Ceremony",
    description: "One day of the wedding, with her outfit beside his",
    pages: ["weddings"],
    fields: [
      text("title", "Name of the ceremony"),
      text("eyebrow", "Small line above"),
      area("body", "Text"),
      {
        name: "layout",
        label: "Where the words go",
        type: "select",
        options: [
          { value: "between", label: "Between the photos" },
          { value: "above", label: "Above the photos" },
        ],
        initial: "between",
      },
      {
        name: "tone",
        label: "Colour behind the words",
        type: "select",
        options: [
          { value: "champagne", label: "Champagne" },
          { value: "burgundy", label: "Burgundy" },
          { value: "plain", label: "None" },
        ],
        initial: "champagne",
      },
    ],
    block: {
      type: "outfit",
      label: "Outfit",
      fields: [
        text("side", "Who wears it"),
        product,
        image("image", "Photo", { from: "image" }),
        text("name", "Name on the photo", { from: "name" }),
        link("href", "Photo goes to", { from: "link" }),
      ],
    },
    maxBlocks: 4,
    starts: [{ side: "The bride" }, { side: "The groom" }],
  },
  {
    type: "wedding-outfits",
    label: "Wedding outfits",
    description: "Her outfits and his, with buttons to see one side",
    pages: ["weddings"],
    fields: [
      text("title", "Heading"),
      text("eyebrow", "Small line above heading"),
      { name: "bride", label: "Her outfits", type: "products", initial: [] },
      { name: "groom", label: "His outfits", type: "products", initial: [] },
      text("allLabel", "Button for everything", { initial: "All" }),
      text("brideLabel", "Button for her outfits", { initial: "The bride" }),
      text("groomLabel", "Button for his outfits", { initial: "The groom" }),
      text("linkLabel", "Button below the outfits", MORE),
      link("linkHref", "That button goes to", MORE),
    ],
  },
  {
    type: "wedding-consultation",
    label: "Book for both",
    description: "The couple’s photo, a button for each of them and the steps",
    pages: ["weddings"],
    single: true,
    fields: [
      text("title", "Heading"),
      text("eyebrow", "Small line above heading"),
      area("body", "Text"),
      image("image", "Photo"),
      text("brideLabel", "Her button", { initial: "Book for the bride" }),
      link("brideHref", "Her button goes to", { initial: "/appointments?occasion=Bridal", ...MORE }),
      text("groomLabel", "His button", { initial: "Book for the groom" }),
      link("groomHref", "His button goes to", { initial: "/appointments?occasion=Groom", ...MORE }),
    ],
    block: { type: "step", label: "Step", fields: [text("title", "Step"), text("line", "What happens")] },
    maxBlocks: 6,
  },
  {
    type: "hero",
    label: "Main banner",
    description: "Photo and video side by side, with a heading and button",
    pages: HOME,
    fields: [
      product,
      image("image", "Photo", { from: "image" }),
      film("video", "Video", { from: "film" }),
      text("title", "Heading", { from: "name" }),
      text("eyebrow", "Small line above heading"),
      text("primaryLabel", "Button text", { from: "action" }),
      link("primaryHref", "Button goes to", { from: "link" }),
      area("line", "Text below heading", MORE),
      text("secondaryLabel", "Second button text", MORE),
      link("secondaryHref", "Second button goes to", MORE),
    ],
  },
  {
    type: "video-banner",
    label: "Video banner",
    description: "A silent video across the top of the page",
    pages: [...VIDEO_PAGES, "weddings", "world-of-kesari", ...COLLECTION_PAGES],
    single: true,
    fields: [
      film("video", "Video", { hint: "Wide, 16:9" }),
      image("image", "Photo while the video loads"),
      {
        name: "focus",
        label: "Part to keep in view",
        type: "select",
        options: VIDEO_FOCUS,
        initial: "middle",
      },
    ],
  },
  {
    type: "collection-products",
    label: "Products",
    description: "The heading, the row above the products, the filter and the products",
    pages: COLLECTION_PAGES,
    single: true,
    keep: true,
    fields: [
      text("title", "Heading", { hint: "Blank uses the page’s name" }),
      area("note", "Text", { hint: "Blank uses the collection’s short note" }),
      toggle("showNote", "Show the text", true),
      select("row", "Row above the products", [
        { value: "collections", label: "Collections" },
        { value: "categories", label: "Categories of these products" },
        { value: "none", label: "Nothing" },
      ]),
      toggle("showFilter", "Filter and sort button", true),
      select("sort", "Products start with", [
        { value: "Featured", label: "The order in the collection" },
        { value: "New arrivals", label: "New arrivals" },
        { value: "Price, low to high", label: "Lowest price" },
        { value: "Price, high to low", label: "Highest price" },
      ]),
    ],
  },
  {
    type: "collection-rows",
    label: "Collections with photos",
    description: "A wide row for every collection: its photo, name and a few products",
    pages: ["collections"],
    single: true,
    fields: [text("title", "Heading", { initial: "Our collections" }), says("linkLabel", "Button text", "Shop the collection")],
  },
  {
    type: "collection-more",
    label: "More collections",
    description: "Up to four other collections, with a button to all of them",
    pages: ["collection"],
    single: true,
    fields: [
      says("title", "Heading", "More collections"),
      select("count", "How many", ["4", "3", "2", "1"].map((value) => ({ value, label: value }))),
      says("linkLabel", "Button text", "See all collections"),
    ],
  },
  {
    type: "categories",
    label: "Shop by category",
    description: "Lehengas, sarees and your other categories",
    pages: HOME,
    fields: [
      text("title", "Heading"),
      text("eyebrow", "Small line above heading"),
      { name: "onlyPicked", label: "Show only the categories added here", type: "boolean" },
    ],
    block: {
      type: "tile",
      label: "Category",
      fields: [{ name: "category", label: "Category", type: "category" }, image("image", "Photo")],
    },
    maxBlocks: 20,
  },
  {
    type: "featured-collection",
    label: "Video highlight",
    description: "A video beside a very large heading and a button",
    pages: STORE_PAGES,
    fields: [
      product,
      film("video", "Video", { from: "film" }),
      text("title", "Heading", { from: "name" }),
      text("eyebrow", "Small line above heading"),
      area("text", "Text"),
      text("linkLabel", "Button text", { from: "action" }),
      link("linkHref", "Button goes to", { from: "link" }),
    ],
  },
  {
    type: "product-rail",
    label: "Product showcase",
    description: "Outfits you choose, new arrivals or a category",
    pages: HOME,
    fields: [
      { name: "source", label: "What to show", type: "select", options: SOURCE_OPTIONS, initial: "chosen" },
      { name: "products", label: "Products", type: "products", initial: [], showIf: { field: "source", in: ["chosen"] } },
      { name: "category", label: "Category", type: "category", showIf: { field: "source", in: ["category"] } },
      { name: "count", label: "How many", type: "number", initial: 8, showIf: { field: "source", in: ["", "new", "category", "curated", "ready", "bridal"] } },
      text("title", "Heading"),
      text("eyebrow", "Small line above heading"),
      text("linkLabel", "Button text", MORE),
      link("linkHref", "Button goes to", MORE),
    ],
  },
  {
    type: "bridal-journey",
    label: "Bridal highlight",
    description: "Bridal photo beside a heading, with steps if you want",
    pages: HOME,
    fields: [
      product,
      image("image", "Photo", { from: "image" }),
      text("title", "Heading", { from: "name" }),
      text("eyebrow", "Small line above heading"),
      area("intro", "Text"),
      text("primaryLabel", "Button text", { from: "action" }),
      link("primaryHref", "Button goes to", { from: "link" }),
      text("secondaryLabel", "Second button text", MORE),
      link("secondaryHref", "Second button goes to", MORE),
    ],
    block: { type: "step", label: "Step", fields: [text("title", "Heading"), area("line", "Text")] },
    maxBlocks: 6,
  },
  {
    type: "lookbook",
    label: "Shop the look",
    description: "Outfit photos customers can tap to buy",
    pages: STORE_PAGES,
    fields: [text("title", "Heading"), text("eyebrow", "Small line above heading"), says("linkLabel", "Link below the photos", "See all collections"), { ...says("linkHref", "That link goes to", "/collections"), type: "link" }],
    block: {
      type: "frame",
      label: "Photo",
      fields: [
        image("image", "Photo", { from: "image" }),
        product,
        { name: "x", label: "Dot across (%)", type: "number" },
        { name: "y", label: "Dot down (%)", type: "number" },
      ],
    },
    maxBlocks: 12,
  },
  {
    type: "image-with-text",
    label: "Photo with text",
    description: "One photo with a heading, text and button beside it",
    pages: STORE_PAGES,
    fields: [
      product,
      image("image", "Photo", { from: "image" }),
      text("title", "Heading", { from: "name" }),
      text("eyebrow", "Small line above heading"),
      area("body", "Text"),
      text("buttonLabel", "Button text", { from: "action" }),
      link("buttonHref", "Button goes to", { from: "link" }),
    ],
  },
  {
    type: "world",
    label: "Designer’s story",
    description: "The designer’s photo, quote and story",
    pages: HOME,
    fields: [
      image("portrait", "Designer’s photo"),
      text("quote", "Quote"),
      area("body", "Text"),
      text("attribution", "Designer’s name"),
      text("eyebrow", "Small line above heading"),
      image("atelier", "Workshop photo", MORE),
      text("linkLabel", "Button text", MORE),
      link("linkHref", "Button goes to", MORE),
    ],
  },
  {
    type: "craftsmanship",
    label: "Our handwork",
    description: "Close-ups of your embroidery and handwork",
    pages: HOME,
    fields: [text("title", "Heading"), text("eyebrow", "Small line above heading"), area("intro", "Text")],
    block: { type: "close-up", label: "Close-up", fields: [image("image", "Photo"), text("name", "Name"), area("line", "Text")] },
    maxBlocks: 8,
  },
  {
    type: "cta",
    label: "Message with button",
    description: "A short message and one button, no photo",
    pages: HOME,
    fields: [text("title", "Heading"), text("eyebrow", "Small line above heading"), area("body", "Text"), text("buttonLabel", "Button text"), link("buttonHref", "Button goes to")],
  },
  {
    type: "appointments",
    label: "Book an appointment",
    description: "The calendar, clock and booking form",
    pages: STORE_PAGES,
    single: true,
    fields: [
      says("title", "Heading", "Book a Private Consultation"),
      says("body", "Text", "Meet the atelier over video, from wherever you are.", "textarea"),
      says("buttonLabel", "Button text", "Request this consultation"),
      says("thanksTitle", "Heading after booking", "Thank you"),
    ],
  },
  /* The World of Kesari page (sections/World.tsx). It starts with these five; its own photographs are in public/world. */
  {
    type: "world-opening",
    label: "Opening",
    description: "Large words between two tall photos",
    pages: WORLD,
    single: true,
    fields: [
      text("eyebrow", "Small line above heading", { initial: "World of Kesari" }),
      area("title", "Heading", { initial: "Timeless elegance is not simply worn" }),
      text("by", "Designer’s name", { initial: "Bhumika Patel" }),
      image("left", "Left photo", { initial: still("veil", "A bride in a rose pink veil") }),
      image("right", "Right photo", { initial: still("drape", "An ivory saree with a sequinned blouse, seen from behind") }),
      ...LOOK,
    ],
  },
  {
    type: "world-photo",
    label: "Wide photo",
    description: "One photo across the whole page",
    pages: WORLD,
    fields: [
      image("image", "Photo", { initial: still("courtyard", "A burgundy anarkali at the fountain of a white courtyard") }),
      select("shape", "Height", [
        { value: "wide", label: "Wide" },
        { value: "low", label: "Low" },
        { value: "screen", label: "Whole screen" },
      ]),
    ],
  },
  {
    type: "world-story",
    label: "Your story",
    description: "A coloured panel of words beside a photo",
    pages: WORLD,
    fields: [
      area("title", "Heading", { initial: "Same traditions. New stories." }),
      area("body", "Text", {
        initial:
          "Every creation is an intimate dialogue between heritage and modernity. Rooted in Indian craftsmanship, our designs honour tradition while celebrating individuality through thoughtfully crafted silhouettes and exquisite textiles.",
      }),
      image("image", "Photo", { initial: still("petals", "An orange lehenga among rose petals") }),
      side("right"),
      text("buttonLabel", "Button text", { initial: "" }),
      link("buttonHref", "Button goes to", { initial: "" }),
      ...LOOK,
    ],
  },
  {
    type: "world-craft",
    label: "Your handwork",
    description: "A large photo beside words and two small photos",
    pages: WORLD,
    fields: [
      area("title", "Heading", { initial: "Craft in close-up" }),
      area("body", "Text", { initial: "Resham, zardozi, ari, cutdana and pitta tiki, worked by hand in our Ahmedabad atelier." }),
      image("image", "Large photo", { initial: still("paisley", "Gold paisley embroidery on violet silk, close up") }),
      side("left", "Large photo on the"),
      image("first", "Small photo 1", { initial: still("border", "A floral border on a dark green saree, close up") }),
      image("second", "Small photo 2", { initial: still("sprigs", "Gold sprigs embroidered on a rose pink lehenga, close up") }),
      text("buttonLabel", "Button text", { initial: "" }),
      link("buttonHref", "Button goes to", { initial: "" }),
      ...LOOK,
    ],
  },
  {
    type: "world-closing",
    label: "Appointments",
    description: "The last words, with the button to your calendar",
    pages: WORLD,
    fields: [
      area("title", "Heading", { initial: "Finished by hand in Ahmedabad" }),
      area("body", "Text", { initial: "Every piece is cut, embroidered and finished in the house atelier." }),
      text("buttonLabel", "Button text", { initial: "Book a Private Consultation" }),
      link("buttonHref", "Button goes to", { initial: "/appointments" }),
      image("image", "Photo", { initial: still("couple", "A bride and groom on the steps of a white house") }),
      side("left"),
      ...LOOK,
    ],
  },
  {
    type: "faq-intro",
    label: "Page heading and photo",
    description: "Title, banner photo and closing note of the FAQ page",
    pages: ["faq"],
    fixed: true,
    single: true,
    fields: [
      { ...says("title", "Heading", FAQ_DEFAULTS.title), group: "Page heading and photo" },
      { ...says("eyebrow", "Small line above heading", FAQ_DEFAULTS.eyebrow), group: "Page heading and photo" },
      { ...image("image", "Banner photo"), group: "Page heading and photo" },
      { ...says("topicsTitle", "Topics heading", FAQ_DEFAULTS.topicsTitle), group: "Topic introduction" },
      { ...says("topicsIntro", "Topics intro", FAQ_DEFAULTS.topicsIntro, "textarea"), group: "Topic introduction" },
      { ...says("footerTitle", "Bottom heading", FAQ_DEFAULTS.footerTitle), group: "Contact and closing note" },
      { ...says("closingEyebrow", "Closing small line", FAQ_DEFAULTS.closingEyebrow), group: "Contact and closing note" },
      { ...says("closingQuote", "Closing quote", FAQ_DEFAULTS.closingQuote), group: "Contact and closing note" },
    ],
  },
  {
    type: "faq-category",
    label: "FAQ topic",
    description: "A topic heading with its questions and answers",
    pages: ["faq"],
    fields: [text("title", "Topic heading"), text("anchor", "Link anchor (optional)", { group: "More options" })],
    block: {
      type: "question",
      label: "Question",
      fields: [
        text("question", "Question"),
        area("answer", "Answer (blank line between paragraphs)"),
        text("linkLabel", "Link text (optional)"),
        link("linkHref", "Link goes to (optional)"),
      ],
    },
  },
  {
    type: "policies-intro",
    label: "Page heading",
    description: "Title, intro text and contact box wording",
    pages: ["policies"],
    fixed: true,
    single: true,
    fields: [
      { ...says("eyebrow", "Small line above heading", POLICIES_DEFAULTS.eyebrow), group: "Page introduction" },
      { ...says("title", "Heading", POLICIES_DEFAULTS.title), group: "Page introduction" },
      { ...says("lede", "Intro text", POLICIES_DEFAULTS.lede, "textarea"), group: "Page introduction" },
      { ...says("contactTitle", "Contact box heading", POLICIES_DEFAULTS.contactTitle), group: "Contact" },
      { ...says("contactNote", "Contact box text", POLICIES_DEFAULTS.contactNote, "textarea"), group: "Contact" },
    ],
  },
  {
    type: "policy-section",
    label: "Policy section",
    description: "One policy with headings, paragraphs and bullet points",
    pages: ["policies"],
    fields: [
      text("title", "Section heading"),
      { ...area("body", "Policy text"), policyFormat: true },
      text("anchor", "Link anchor (e.g. care, shipping)", { group: "More options" }),
    ],
  },
  {
    type: "client-care-page",
    label: "Client Care",
    description: "Headings, size guide note, made-to-measure text and contact box",
    pages: ["client-care"],
    fixed: true,
    single: true,
    fields: [
      { ...says("title", "Heading", CLIENT_CARE_DEFAULTS.title), group: "Page title" },
      { ...says("sizeGuideTitle", "Size guide heading", CLIENT_CARE_DEFAULTS.sizeGuideTitle), group: "Size guide" },
      { ...says("sizeGuideNote", "Note below size tables", CLIENT_CARE_DEFAULTS.sizeGuideNote, "textarea"), group: "Size guide" },
      { ...says("madeToMeasureTitle", "Made-to-measure heading", CLIENT_CARE_DEFAULTS.madeToMeasureTitle), group: "Made-to-measure" },
      { ...says("madeToMeasureBody", "Made-to-measure text (blank line between paragraphs)", CLIENT_CARE_DEFAULTS.madeToMeasureBody, "textarea"), group: "Made-to-measure" },
      { ...says("contactTitle", "Contact box heading", CLIENT_CARE_DEFAULTS.contactTitle), group: "Contact" },
      { ...says("contactNote", "Contact box text", CLIENT_CARE_DEFAULTS.contactNote, "textarea"), group: "Contact" },
    ],
  },
  {
    type: "appointments-page",
    label: "Appointments page",
    description: "Banner photo and booking form wording",
    pages: ["appointments"],
    fixed: true,
    single: true,
    fields: [
      image("image", "Banner photo"),
      says("title", "Heading", APPOINTMENTS_DEFAULTS.title),
      says("body", "Text", APPOINTMENTS_DEFAULTS.body, "textarea"),
      says("buttonLabel", "Button text", APPOINTMENTS_DEFAULTS.buttonLabel),
      says("thanksTitle", "Heading after booking", APPOINTMENTS_DEFAULTS.thanksTitle),
    ],
  },
];

/** Pages rendered by their own fixed layout rather than <Sections />. */
export const HELP_PAGES: PageKind[] = ["faq", "policies", "client-care", "appointments"];
const isSectionPage = (d: SectionDef) => !d.pages.includes("site") && !d.pages.every((p) => HELP_PAGES.includes(p));

/** Every section with words can have fonts of its own, over those of the whole site. */
const OWN_FONTS = [font("headingFont", "Heading font", { group: "Heading font", follows: WEBSITE }), font("textFont", "Text font", { group: "Text font", follows: WEBSITE }), font("buttonFont", "Button font", { group: "Button font", follows: WEBSITE })];
const NO_WORDS = ["video-banner", "world-photo"];
for (const d of SECTIONS) if (isSectionPage(d) && !NO_WORDS.includes(d.type)) d.fields = [...d.fields, ...OWN_FONTS];
/** Every section can change its spacing, size, colours and buttons. */
for (const d of SECTIONS) if (isSectionPage(d)) d.fields = [...d.fields, ...styleFields(d.type)];

export const SECTION_BY_TYPE = new Map(SECTIONS.map((s) => [s.type, s]));

/** What a field's typed value is wrong with, or null (blank values are fine). */
export function fieldProblem(f: FieldDef, value: unknown): string | null {
  return f.check && typeof value === "string" && value.trim() ? f.check(value) : null;
}

/** The first field on the page that fails its check, so the editor can point to it before saving. */
export function pageProblem(page: PageContent): { section: Section; label: string; message: string } | null {
  for (const section of page.sections) {
    const def = SECTION_BY_TYPE.get(section.type);
    if (!def) continue;
    const lists: [FieldDef[], Record<string, unknown>][] = [
      [def.fields, section.settings],
      ...section.blocks.map((b): [FieldDef[], Record<string, unknown>] => [def.block?.fields ?? [], b.settings]),
    ];
    for (const [fields, settings] of lists) {
      for (const f of fields) {
        const message = fieldProblem(f, settings[f.name]);
        if (message) return { section, label: f.label, message };
      }
    }
  }
  return null;
}

export const PAGES: { slug: PageSlug; title: string; path: string | null; description: string }[] = [
  { slug: "home", title: "Home", path: "/", description: "The first page customers see" },
  { slug: "shop", title: "Shop", path: "/shop", description: "The video above all your products" },
  { slug: "new-arrivals", title: "New arrivals", path: "/whats-new", description: "The video above your newest products" },
  { slug: "collections", title: "Collections", path: "/collections", description: "Every collection, with its products" },
  { slug: "weddings", title: "Weddings", path: "/weddings", description: "The bride, the groom and every ceremony" },
  { slug: "world-of-kesari", title: "World of Kesari", path: "/world-of-kesari", description: "The photos, words and colours of your story" },
  { slug: "appointments", title: "Appointments", path: "/appointments", description: "The private consultation photo and booking form" },
  { slug: "faq", title: "FAQ", path: "/faq", description: "Frequently asked questions and answers" },
  { slug: "policies", title: "Policies", path: "/policies", description: "Care guide, shipping, returns, fittings and international orders" },
  { slug: "client-care", title: "Client Care", path: "/client-care", description: "Size guide note, made-to-measure guidance and contact details" },
  { slug: "site", title: "Navbar, footer and fonts", path: null, description: "Also the product page, top message and contact details" },
];

/* ----------------------------------------------------------- empty page */

/**
 * A page with no sections. Page content lives only in the backend CMS: the
 * launch content is seeded there (backend/src/seed/pages.json, published by
 * `npm run migrate`), and a page nobody has published renders nothing.
 */
export const EMPTY_PAGE: PageContent = { sections: [] };

/** The World of Kesari page as it starts, in order. */
const WORLD_START = ["world-opening", "world-photo", "world-story", "world-craft", "world-closing"];

/**
 * World of Kesari as the site and the editor show it. A page saved while it only had
 * words to set (or the older "Designer’s story" section) keeps those words in the first
 * design; one saved since then is exactly as it was left. With nothing on it, it starts again.
 */
export function worldSections(saved: Section[]): Section[] {
  const start = (type: string) => Object.fromEntries((SECTION_BY_TYPE.get(type)?.fields ?? []).map((f) => [f.name, f.initial ?? ""]));
  const composed = saved.some((s) => "background" in s.settings || !(s.type === "world" || WORLD_START.includes(s.type)) || s.type === "world-photo");
  if (composed) return saved.map((s) => (s.type.startsWith("world-") ? { ...s, settings: { ...start(s.type), ...s.settings } } : s));
  const old = saved.find((s) => s.type === "world")?.settings ?? {};
  const before: Record<string, Record<string, string>> = {
    "world-opening": { eyebrow: str(old, "eyebrow"), title: str(old, "quote"), by: str(old, "attribution") },
    "world-story": { body: str(old, "body") },
  };
  return WORLD_START.map((type) => {
    const words = Object.fromEntries(Object.entries(before[type] ?? {}).filter(([, v]) => v));
    const found = saved.find((s) => s.type === type);
    return found ? { ...found, settings: { ...start(type), ...found.settings } } : { id: type, type, enabled: true, settings: { ...start(type), ...words }, blocks: [] };
  });
}

/* --------------------------------------------- navbar, footer and fonts */

/** Lists the catalogue fills in by itself, so a new category or collection appears without editing the menus. */
export const AUTO_LISTS = [
  { value: "", label: "Only the links I add" },
  { value: "categories", label: "All categories" },
  { value: "women", label: "Womenswear categories" },
  { value: "men", label: "Menswear categories" },
  { value: "collections", label: "All collections" },
  { value: "occasions-women", label: "Occasions, womenswear" },
  { value: "occasions-men", label: "Occasions, menswear" },
  { value: "contact", label: "Contact details" },
  { value: "whatsapp", label: "WhatsApp number" },
] as const;
/** Where a menu's photos come from. */
export const PHOTO_LISTS = [
  { value: "", label: "No photos" },
  { value: "all", label: "All collections" },
  { value: "shop", label: "Collections shown in Shop" },
  { value: "women", label: "Collections shown in Womenswear" },
  { value: "men", label: "Collections shown in Menswear" },
  { value: "own", label: "Photos I choose" },
] as const;

export type LinkRow = { label: string; href: string };
/** A titled list of links: what the catalogue fills in, then the links added by hand. */
export type LinkColumn = { title: string; list: string; links: LinkRow[] };
export type MenuPhoto = LinkRow & { image: MediaValue };
/** One entry of the navbar; with columns or photos it opens a dropdown. */
export type MenuItem = LinkRow & {
  columns: LinkColumn[];
  photos: string;
  images: MenuPhoto[];
  /** The phone menu shows only its link, not its lists. */
  phoneLink: boolean;
};

const rowOf = (v: unknown): LinkRow => ({ label: str((v ?? {}) as Record<string, unknown>, "label"), href: str((v ?? {}) as Record<string, unknown>, "href") });
const listOf = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === "object") : []);
export const columnOf = (s: Record<string, unknown>): LinkColumn => ({ title: str(s, "title"), list: str(s, "list"), links: listOf(s.links).map(rowOf) });
export const menuItemOf = (s: Record<string, unknown>): MenuItem => ({
  ...rowOf(s),
  columns: listOf(s.columns).map(columnOf),
  photos: str(s, "photos"),
  images: listOf(s.images).map((x) => ({ ...rowOf(x), image: (x.image as MediaValue) ?? null })),
  phoneLink: s.phoneLink === true,
});

const row = (label: string, href: string): LinkRow => ({ label, href });
/** Every visible collection, by itself: a new one appears without editing the menu. */
const COLLECTIONS_MENU: Partial<MenuItem> & LinkRow = {
  ...row("Collections", "/collections"),
  columns: [{ title: "Collections", list: "collections", links: [row("All collections", "/collections")] }],
  photos: "all",
};
/**
 * A navbar saved before there was a Collections menu gets it once, before Weddings. `collectionsMenu`
 * is saved with the navbar, so a menu taken out in the Studio stays out.
 */
function navbarWithCollections(nav: Section): Section {
  if (nav.settings.collectionsMenu) return nav;
  const settings = { ...nav.settings, collectionsMenu: true };
  const goes = (b: Block, to: string) => menuItemOf(b.settings).href === to;
  if (nav.blocks.length >= 12 || nav.blocks.some((b) => goes(b, "/collections"))) return { ...nav, settings };
  const at = nav.blocks.findIndex((b) => goes(b, "/weddings"));
  const blocks = [...nav.blocks];
  blocks.splice(at < 0 ? blocks.length : at, 0, { id: "menu-collections", type: "menu-item", settings: menuItemOf(COLLECTIONS_MENU) });
  return { ...nav, settings, blocks };
}
const FIRST_MENUS: (Partial<MenuItem> & LinkRow)[] = [
  { ...row("Shop", "/shop"), columns: [{ title: "Categories", list: "categories", links: [row("All pieces", "/shop")] }], photos: "shop" },
  row("What's New", "/whats-new"),
  {
    ...row("Womenswear", "/shop/womenswear"),
    columns: [{ title: "Categories", list: "women", links: [row("All womenswear", "/shop/womenswear")] }, { title: "Occasion", list: "occasions-women", links: [] }],
    photos: "women",
  },
  {
    ...row("Menswear", "/shop/menswear"),
    columns: [{ title: "Categories", list: "men", links: [row("All menswear", "/shop/menswear")] }, { title: "Occasion", list: "occasions-men", links: [] }],
    photos: "men",
  },
  COLLECTIONS_MENU,
  row("Weddings", "/weddings"),
  {
    ...row("World of Kesari", "/world-of-kesari"),
    columns: [
      { title: "The house", list: "", links: [row("World of Kesari", "/world-of-kesari"), row("Lookbook", "/#lookbook")] },
      { title: "Contact", list: "", links: [row("Book a Private Consultation", "/appointments"), row("Client care", "/client-care")] },
    ],
    phoneLink: true,
  },
];
/** The footer's last two groups as they were first; saved like that, they show as they are now. */
const HELP_BEFORE: LinkColumn = { title: "Help", list: "", links: [row("FAQs", "/faq"), row("Size guide", "/client-care#sizing"), row("Policies", "/policies")] };
const CONTACT_BEFORE: LinkColumn = { title: "Contact", list: "contact", links: [row("Book a Private Consultation", "/appointments"), row("Client Care", "/client-care")] };
const CLIENT_CARE: LinkColumn = { title: "Client Care", list: "whatsapp", links: HELP_BEFORE.links };
const CONTACT: LinkColumn = { title: "Contact", list: "contact", links: [row("Book a Private Consultation", "/appointments")] };
const FIRST_COLUMNS: LinkColumn[] = [
  { title: "Shop", list: "categories", links: [row("What's New", "/whats-new")] },
  { title: "House", list: "", links: [row("World of Kesari", "/world-of-kesari"), row("Weddings", "/weddings"), row("Collections", "/collections")] },
  CLIENT_CARE,
  CONTACT,
];
const isColumn = (b: Block, column: LinkColumn) => JSON.stringify(columnOf(b.settings)) === JSON.stringify(column);
/** "Help" became "Client Care"; groups changed in the Studio stay as they were left. */
function footerBlocks(blocks: Block[]): Block[] {
  if (!blocks.some((b) => isColumn(b, HELP_BEFORE))) return blocks;
  return blocks.map((b) => (isColumn(b, HELP_BEFORE) ? { ...b, settings: CLIENT_CARE } : isColumn(b, CONTACT_BEFORE) ? { ...b, settings: CONTACT } : b));
}

/**
 * What every page shares, always in this order: the top message, the navbar, the
 * footer, the fonts and the contact details. A part nobody has saved yet is the
 * site as it was designed; a setting added later starts from its first value.
 */
export function siteSections(saved: Section[]): Section[] {
  const first: Record<string, { type: string; settings: Record<string, unknown> }[]> = {
    navbar: FIRST_MENUS.map((m) => ({ type: "menu-item", settings: menuItemOf(m) })),
    footer: FIRST_COLUMNS.map((c) => ({ type: "footer-column", settings: c })),
    "product-page": [
      { label: "Customisation", icon: "customise" },
      { label: "Early Delivery", icon: "delivery" },
      { label: "Product Preview", icon: "preview" },
      { label: "Fitting Assistance", icon: "fitting" },
    ].map((settings) => ({ type: "service", settings })),
  };
  // The Instagram link used to be saved with the contact details.
  const { instagram, ...details } = saved.find((s) => s.type === "contact")?.settings ?? {};
  return SECTIONS.filter((d) => d.pages.includes("site")).map(({ type, fields }) => {
    const found = saved.find((s) => s.type === type);
    const start = Object.fromEntries(fields.map((f) => [f.name, f.initial ?? (f.type === "image" ? null : "")]));
    if (type === "footer" && instagram) start.instagram = instagram;
    if (type === "navbar" && !found) start.collectionsMenu = true;
    if (found && type === "contact") return { ...found, settings: { ...start, ...details } };
    if (found && type === "navbar") return navbarWithCollections({ ...found, settings: { ...start, ...found.settings } });
    if (found) return { ...found, settings: { ...start, ...found.settings }, blocks: type === "footer" ? footerBlocks(found.blocks) : found.blocks };
    return { id: type, type, enabled: true, settings: start, blocks: (first[type] ?? []).map((b, i) => ({ id: `${type}-${i + 1}`, ...b })) };
  });
}

/** A photo of the library by its camera number ("dsc05125"), or null when the library has none. */
export type FindPhoto = (frame: string) => MediaValue;

/**
 * The page as it is before anybody works on it, for the site and the editor
 * alike. Shop and New arrivals have fixed sections, so they are already there
 * to fill in; Weddings and World of Kesari have a whole first design to change.
 */
export const startingPage = (slug: PageSlug, photo: FindPhoto = () => null): PageContent =>
  COLLECTION_PAGES.includes(pageKind(slug))
    ? { sections: [...VIDEO_START.sections, starting("collection-products"), ...(isCollection(slug) ? [starting("collection-more")] : [])] }
    : VIDEO_PAGES.includes(pageKind(slug))
    ? VIDEO_START
    : slug === "site" || slug === "world-of-kesari"
      ? { sections: slug === "site" ? siteSections([]) : worldSections([]) }
      : slug === "weddings"
        ? { sections: weddingStart(photo) }
        : slug === "faq"
          ? faqStart()
          : slug === "policies"
            ? policiesStart()
            : slug === "client-care"
              ? clientCareStart()
              : slug === "appointments"
                ? appointmentsStart()
                : EMPTY_PAGE;

/** A section as it is before anybody works on it, always with the same id. */
const starting = (type: string): Section => newSection(type, type);
/** The sections of a collection page; its products are always among them. */
export const collectionSections = (saved: Section[]): Section[] => (saved.some((s) => s.type === "collection-products") ? saved : [...saved, starting("collection-products")]);

/**
 * A saved page as the site and the editor show it. World of Kesari keeps
 * the words saved before its photos could change, and the shared settings have all their parts. A Weddings page with nothing on it shows its first design
 * (`start`), and it no longer has a "Message with button".
 */
export function editablePage(slug: PageSlug, draft: PageContent | null, start: PageContent): PageContent | null {
  if (draft && slug === "world-of-kesari") return { ...draft, sections: worldSections(draft.sections) };
  if (draft && COLLECTION_PAGES.includes(pageKind(slug))) return { ...draft, sections: collectionSections(draft.sections) };
  if (draft && slug === "site") return { ...draft, sections: siteSections(draft.sections) };
  if (!draft || slug !== "weddings") return draft;
  const sections = draft.sections.filter((s) => s.type !== "cta");
  const empty = sections.every((s) => s.type === "video-banner" && !mediaUrl(s.settings, "video") && !mediaUrl(s.settings, "image"));
  return { ...draft, sections: empty ? start.sections : sections };
}

/** A fresh section with empty settings, for "Add section". */
export function newSection(type: string, id = `${type}-${Math.random().toString(36).slice(2, 8)}`): Section {
  const def = SECTION_BY_TYPE.get(type);
  const settings = Object.fromEntries((def?.fields ?? []).map((f) => [f.name, f.initial !== undefined ? f.initial : f.type === "number" ? 0 : f.type === "boolean" ? false : f.type === "image" || f.type === "video" ? null : ""]));
  const section: Section = { id, type, enabled: true, settings, blocks: [] };
  return { ...section, blocks: (def?.starts ?? []).map((s) => newBlock(section, s)) };
}

export function newBlock(section: Section, settings: Record<string, unknown> = {}): Block {
  const def = SECTION_BY_TYPE.get(section.type)?.block;
  return { id: `${def?.type ?? "block"}-${Math.random().toString(36).slice(2, 8)}`, type: def?.type ?? "block", settings };
}

/** The same section again, with fresh ids. */
export function copySection(section: Section): Section {
  const id = (type: string) => `${type}-${Math.random().toString(36).slice(2, 8)}`;
  const copy = structuredClone(section);
  copy.id = id(section.type);
  if (["faq-category", "policy-section"].includes(section.type)) copy.settings.anchor = "";
  for (const block of copy.blocks) block.id = id(block.type);
  return copy;
}

const VIDEO_START: PageContent = { sections: [{ id: "video-banner", type: "video-banner", enabled: true, settings: { video: null, image: null, focus: "middle" }, blocks: [] }] };

/** The Weddings page's first design: the couple, three ceremonies, the outfits of both, and the consultation. */
function weddingStart(photo: FindPhoto): Section[] {
  const section = (id: string, type: string, settings: Record<string, unknown>, blocks: Record<string, unknown>[] = []): Section => ({
    id,
    type,
    enabled: true,
    settings,
    blocks: blocks.map((b, i) => ({ id: `${id}-${i + 1}`, type: SECTION_BY_TYPE.get(type)?.block?.type ?? "block", settings: b })),
  });
  /** A photo framed on the people in it, so a half screen and a phone both keep them whole. */
  const framed = (frame: string, crop: Crop): MediaValue => {
    const found = photo(frame);
    return found && { ...found, crop };
  };
  return [
    section(
      "wedding-opening",
      "wedding-opening",
      { title: "For both sides of the wedding", body: "Lehengas and sarees for her, sherwanis and kurta sets for him, for every day of the celebration." },
      [
        { side: "The bride", image: framed("dsc05125", { x: 22, y: 0, width: 62, height: 100, ratio: 0.93 }), video: null, buttonLabel: "See lehengas", buttonHref: "/shop/womenswear/lehenga" },
        { side: "The groom", image: framed("dsc05269", { x: 27, y: 0, width: 62, height: 100, ratio: 0.93 }), video: null, buttonLabel: "See sherwanis", buttonHref: "/shop/menswear/sherwani" },
      ],
    ),
    section("ceremony-haldi", "wedding-ceremony", { eyebrow: "", title: "Haldi & Mehendi", body: "Bright orange for her, soft pink for him. Colours for daylight and an open courtyard.", layout: "between", tone: "champagne" }, [
      { side: "The bride", product: "the-rajsi-lehenga", image: photo("dsc05465"), name: "", href: "" },
      { side: "The groom", product: "gulal-bundi-set", image: null, name: "", href: "" },
    ]),
    section("ceremony-sangeet", "wedding-ceremony", { eyebrow: "", title: "Sangeet", body: "A net skirt and jacket for her, an embroidered kurta for him. Light enough to dance in.", layout: "between", tone: "plain" }, [
      { side: "The bride", product: "devyani-set", image: photo("dsc07493"), name: "", href: "" },
      { side: "The groom", product: "", image: photo("dsc07568"), name: "Kurtas", href: "/shop/menswear/kurta" },
    ]),
    section("ceremony-wedding", "wedding-ceremony", { eyebrow: "", title: "The wedding", body: "Deep red and gold for her, ivory silk for him.", layout: "above", tone: "burgundy" }, [
      { side: "The bride", product: "maharani-lehenga", image: framed("dsc05148", { x: 0, y: 26, width: 88, height: 74, ratio: 0.793 }), name: "", href: "" },
      { side: "The groom", product: "parvat-sherwani", image: framed("dsc05361", { x: 0, y: 18, width: 100, height: 82, ratio: 0.813 }), name: "", href: "" },
    ]),
    section("wedding-outfits", "wedding-outfits", {
      eyebrow: "",
      title: "Wedding outfits",
      bride: ["maharani-lehenga", "the-rajsi-lehenga", "devyani-set", "radhika-saree", "yamuna-saree", "vasudha-saree"],
      groom: ["parvat-sherwani", "gulal-bundi-set"],
      allLabel: "All",
      brideLabel: "The bride",
      groomLabel: "The groom",
      linkLabel: "",
      linkHref: "",
    }),
    section(
      "wedding-consultation",
      "wedding-consultation",
      {
        image: framed("dsc05373", { x: 12, y: 0, width: 88, height: 73, ratio: 1.808 }),
        eyebrow: "",
        title: "Plan it together",
        body: "One video call with the atelier for the two of you, or one each.",
        brideLabel: "Book for the bride",
        brideHref: "/appointments?occasion=Bridal",
        groomLabel: "Book for the groom",
        groomHref: "/appointments?occasion=Groom",
      },
      [
        { title: "Choose", line: "Save the outfits you like, for each day and each of you." },
        { title: "Meet", line: "Talk through colour, craft and silhouette over video." },
        { title: "Customise", line: "Measurements for both, and embroidery placed for you." },
        { title: "Receive", line: "Finished by hand in Ahmedabad and delivered to you." },
      ],
    ),
  ];
}

/** Reads a string setting with a fallback. */
export const str = (s: Record<string, unknown>, key: string, fallback = "") => (typeof s[key] === "string" ? (s[key] as string) : fallback);
/** Reads a font setting. */
export const fontChoice = (s: Record<string, unknown>, key: string): FontChoice => {
  const v = s[key];
  return v && typeof v === "object" && !Array.isArray(v) ? (v as FontChoice) : {};
};
/** Reads a media setting's URL, with its crop. */
export const mediaUrl = (s: Record<string, unknown>, key: string) => {
  const v = s[key] as MediaValue | string | undefined;
  return typeof v === "string" ? v : withCrop(v?.url ?? "", v?.crop);
};
