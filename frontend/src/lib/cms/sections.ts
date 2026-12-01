/**
 * CMS section registry, shared by the storefront and the Studio editor.
 *
 * A page is an ordered list of sections. Each section has a `type` (the
 * storefront component that renders it), `settings` (its fields) and
 * optional `blocks` (repeatable items such as journey steps or lookbook
 * frames). Adding a section type = one entry here + one component in
 * components/store/sections. The API stores the JSON and checks its shape.
 */

export type PageSlug = "site" | "home" | "weddings" | "world-of-kesari";

export type MediaValue = { url: string; kind?: "image" | "video"; alt?: string; media?: string } | null;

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
  | "product";

export type FieldDef = {
  name: string;
  label: string;
  type: FieldType;
  options?: readonly { value: string; label: string }[];
  hint?: string;
};

export type BlockDef = { type: string; label: string; fields: FieldDef[]; /** Field shown as the block's title in the list. */ titleField: string };

export type SectionDef = {
  type: string;
  label: string;
  description: string;
  fields: FieldDef[];
  block?: BlockDef;
  maxBlocks?: number;
  /** Pages this section may be added to. */
  pages: PageSlug[];
  /** At most one per page (e.g. the announcement bar). */
  single?: boolean;
};

export type Block = { id: string; type: string; settings: Record<string, unknown> };
export type Section = { id: string; type: string; enabled: boolean; settings: Record<string, unknown>; blocks: Block[] };
export type PageContent = { sections: Section[]; seo?: { title?: string; description?: string } };

/* ----------------------------------------------------------------- fields */

const text = (name: string, label: string, hint?: string): FieldDef => ({ name, label, type: "text", hint });
const area = (name: string, label: string, hint?: string): FieldDef => ({ name, label, type: "textarea", hint });
const link = (name: string, label: string): FieldDef => ({ name, label, type: "link", hint: "A site path like /collections/soft-bridal, or a full URL" });
const image = (name: string, label: string): FieldDef => ({ name, label, type: "image" });
const STORE_PAGES: PageSlug[] = ["home", "weddings", "world-of-kesari"];

const SOURCE_OPTIONS = [
  { value: "curated", label: "Curated (ready to ship first)" },
  { value: "new", label: "New arrivals" },
  { value: "ready", label: "Ready to ship" },
  { value: "bridal", label: "Bridal" },
  { value: "collection", label: "One collection" },
] as const;

/* -------------------------------------------------------------- sections */

export const SECTIONS: SectionDef[] = [
  {
    type: "announcement",
    label: "Announcement bar",
    description: "Slim burgundy bar above the header; rotates its messages.",
    pages: ["site"],
    single: true,
    fields: [],
    block: { type: "message", label: "Message", titleField: "text", fields: [text("text", "Text"), link("href", "Link (optional)")] },
    maxBlocks: 3,
  },
  {
    type: "contact",
    label: "Contact details",
    description: "WhatsApp, phone and email used across the site.",
    pages: ["site"],
    single: true,
    fields: [
      text("whatsapp", "WhatsApp number", "With country code, e.g. 919876543210"),
      text("phone", "Phone"),
      text("email", "Email"),
      link("instagram", "Instagram URL"),
    ],
  },
  {
    type: "hero",
    label: "Campaign hero",
    description: "Full-height image or film with a headline and two buttons.",
    pages: STORE_PAGES,
    fields: [
      text("eyebrow", "Eyebrow"),
      text("title", "Headline"),
      area("line", "Supporting line"),
      image("image", "Image"),
      { name: "video", label: "Film (optional)", type: "video", hint: "Plays muted on loop; the image is its poster" },
      text("primaryLabel", "Primary button"),
      link("primaryHref", "Primary link"),
      text("secondaryLabel", "Secondary button"),
      link("secondaryHref", "Secondary link"),
    ],
  },
  {
    type: "categories",
    label: "Shop by category",
    description: "Arch tiles for every active category in the master list.",
    pages: STORE_PAGES,
    fields: [text("eyebrow", "Eyebrow"), text("title", "Heading")],
  },
  {
    type: "featured-collection",
    label: "Featured collection",
    description: "Three looks from a collection beside its story.",
    pages: STORE_PAGES,
    fields: [{ name: "collection", label: "Collection", type: "collection" }, text("eyebrow", "Eyebrow")],
  },
  {
    type: "product-rail",
    label: "Product grid",
    description: "A grid of products from a source you choose.",
    pages: STORE_PAGES,
    fields: [
      text("eyebrow", "Eyebrow"),
      text("title", "Heading"),
      { name: "source", label: "Products", type: "select", options: SOURCE_OPTIONS },
      { name: "collection", label: "Collection (when the source is one collection)", type: "collection" },
      { name: "count", label: "How many", type: "number" },
      text("linkLabel", "Link label"),
      link("linkHref", "Link"),
    ],
  },
  {
    type: "bridal-journey",
    label: "Bridal journey",
    description: "Bridal image beside a burgundy panel of numbered steps.",
    pages: STORE_PAGES,
    fields: [
      text("eyebrow", "Eyebrow"),
      text("title", "Heading"),
      area("intro", "Introduction"),
      image("image", "Image"),
      text("primaryLabel", "Button"),
      link("primaryHref", "Button link"),
      text("secondaryLabel", "Text link"),
      link("secondaryHref", "Text link target"),
    ],
    block: { type: "step", label: "Step", titleField: "title", fields: [text("title", "Title"), area("line", "Line")] },
    maxBlocks: 6,
  },
  {
    type: "craftsmanship",
    label: "Craftsmanship",
    description: "Macro frames of each craft in the master list.",
    pages: STORE_PAGES,
    fields: [text("eyebrow", "Eyebrow"), text("title", "Heading"), area("intro", "Introduction")],
  },
  {
    type: "world",
    label: "Founder story",
    description: "Portrait, atelier image and a pull-quote.",
    pages: STORE_PAGES,
    fields: [
      { name: "layout", label: "Layout", type: "select", options: [{ value: "home", label: "Homepage block" }, { value: "page", label: "Page opening" }] },
      text("eyebrow", "Eyebrow"),
      text("quote", "Quote"),
      area("body", "Body"),
      text("attribution", "Attribution"),
      image("portrait", "Portrait"),
      image("atelier", "Atelier image"),
      text("linkLabel", "Link label"),
      link("linkHref", "Link"),
    ],
  },
  {
    type: "image-with-text",
    label: "Image with text",
    description: "Wide image beside a heading, text and button.",
    pages: STORE_PAGES,
    fields: [
      { name: "tone", label: "Colour", type: "select", options: [{ value: "light", label: "Ivory" }, { value: "dark", label: "Burgundy" }] },
      image("image", "Image"),
      text("eyebrow", "Eyebrow"),
      text("title", "Heading"),
      area("body", "Text"),
      text("buttonLabel", "Button"),
      link("buttonHref", "Button link"),
    ],
  },
  {
    type: "lookbook",
    label: "Lookbook",
    description: "Masonry of campaign frames with shoppable hotspots.",
    pages: STORE_PAGES,
    fields: [text("eyebrow", "Eyebrow"), text("title", "Heading")],
    block: {
      type: "frame",
      label: "Frame",
      titleField: "product",
      fields: [
        image("image", "Image"),
        {
          name: "ratio",
          label: "Shape",
          type: "select",
          options: [
            { value: "3/4", label: "Portrait 3:4" },
            { value: "4/5", label: "Portrait 4:5" },
            { value: "2/3", label: "Tall 2:3" },
            { value: "1/1", label: "Square" },
          ],
        },
        { name: "product", label: "Product", type: "product" },
        { name: "x", label: "Hotspot across (%)", type: "number" },
        { name: "y", label: "Hotspot down (%)", type: "number" },
      ],
    },
    maxBlocks: 12,
  },
  {
    type: "cta",
    label: "Call to action",
    description: "Centred heading, line and one button on champagne.",
    pages: STORE_PAGES,
    fields: [text("eyebrow", "Eyebrow"), text("title", "Heading"), area("body", "Text"), text("buttonLabel", "Button"), link("buttonHref", "Button link")],
  },
  {
    type: "appointments",
    label: "Stores & appointments",
    description: "Store list with the booking form.",
    pages: STORE_PAGES,
    single: true,
    fields: [],
  },
];

export const SECTION_BY_TYPE = new Map(SECTIONS.map((s) => [s.type, s]));

export const PAGES: { slug: PageSlug; title: string; path: string | null; description: string }[] = [
  { slug: "home", title: "Home", path: "/", description: "The homepage, section by section." },
  { slug: "weddings", title: "Weddings", path: "/weddings", description: "Bridal journey, bridal pieces and sitting." },
  { slug: "world-of-kesari", title: "World of Kesari", path: "/world-of-kesari", description: "The designer, the atelier, the crafts." },
  { slug: "site", title: "Site settings", path: null, description: "Announcement bar and contact details, shown on every page." },
];

/* --------------------------------------------------------------- defaults */

let n = 0;
const sec = (type: string, settings: Record<string, unknown> = {}, blocks: Record<string, unknown>[] = [], blockType = ""): Section => ({
  id: `${type}-${++n}`,
  type,
  enabled: true,
  settings,
  blocks: blocks.map((b, i) => ({ id: `${blockType}-${n}-${i}`, type: blockType, settings: b })),
});
const img = (url: string): MediaValue => ({ url, kind: "image" });

const BRIDAL_STEPS = [
  { title: "Discover", line: "Browse the bridal collections, in the atelier or over video." },
  { title: "Consult", line: "A sitting with the design team on colour, craft and silhouette." },
  { title: "Customise", line: "Measurements, fittings and embroidery placed for you." },
  { title: "Deliver", line: "Finished by hand in Ahmedabad and delivered for the day." },
];

const BRIDAL = {
  eyebrow: "Bridal experience",
  title: "The bridal sitting",
  intro: "Every Kesari bride is dressed through four unhurried conversations with the atelier.",
  image: img("/images/Wedding/DSC05215.jpg"),
  primaryLabel: "Book a bridal sitting",
  primaryHref: "/appointments?occasion=Bridal",
  secondaryLabel: "View bridal collections",
  secondaryHref: "/collections/soft-bridal",
};

const WORLD = {
  eyebrow: "World of Kesari",
  quote: "Same traditions. New stories.",
  body: "The work is slow on purpose, with resham, zardozi, ari, cutdana and pitta tiki, so that a garment can be read like a room that has been lived in for a hundred years, and still cut for the body that will walk into this one.",
  attribution: "Kesari by Bhumika Patel",
  portrait: img("/images/bhumika-patel.jpg"),
  atelier: img("/images/world-of-kesari-poster.jpg"),
};

const LOOKS: [string, string, string][] = [
  ["/images/Wedding/DSC05009.jpg", "2/3", "maharani-lehenga"],
  ["/images/ORANGE/DSC05466.jpg", "4/5", "rajsi-lehenga"],
  ["/images/VIOLET/DSC06769.jpg", "3/4", "yamuna-saree"],
  ["/images/LIGHT PINK/DSC07168.jpg", "3/4", "radhika-saree"],
  ["/images/Wedding/DSC06322.jpg", "2/3", "gulal-bundi-set"],
  ["/images/PINK/DSC06031.jpg", "4/5", "vasundhra-lehenga"],
  ["/images/Wedding/DSC07545.jpg", "3/4", "devyani-set"],
  ["/images/Wedding/DSC05728.jpg", "4/5", "aranya-indo-western-set"],
];

/** What each page shows before anything is published; also the editor's starting point. */
export const DEFAULT_PAGES: Record<PageSlug, PageContent> = {
  site: {
    sections: [
      sec("announcement", {}, [{ text: "Complimentary shipping across India" }, { text: "Book a sitting", href: "/appointments" }], "message"),
      sec("contact", { whatsapp: "", phone: "", email: "", instagram: "" }),
    ],
  },
  home: {
    sections: [
      sec("hero", {
        eyebrow: "Autumn / Winter 2026",
        title: "Midnight Bloom",
        line: "Plum raw silk and Banarasi brocade, held with gold and cutdana.",
        image: img("/images/VIOLET/DSC06518.jpg"),
        video: null,
        primaryLabel: "Explore the collection",
        primaryHref: "/collections/midnight-bloom",
        secondaryLabel: "Book a sitting",
        secondaryHref: "/appointments",
      }),
      sec("categories", { eyebrow: "Shop by category", title: "Four forms, one hand" }),
      sec("featured-collection", { collection: "midnight-bloom", eyebrow: "New collection" }),
      sec("product-rail", { eyebrow: "Curated", title: "Best-sellers and ready to ship", source: "curated", count: 8, linkLabel: "View all pieces", linkHref: "/shop" }),
      sec("bridal-journey", BRIDAL, BRIDAL_STEPS, "step"),
      sec("craftsmanship", { eyebrow: "Craftsmanship", title: "Craft in close-up", intro: "Five hand techniques, worked in the Ahmedabad atelier. The craft is the decoration." }),
      sec("world", { ...WORLD, layout: "home", linkLabel: "Meet the house", linkHref: "/world-of-kesari" }),
      sec("lookbook", { eyebrow: "Lookbook", title: "The campaign" }, LOOKS.map(([image, ratio, product]) => ({ image: img(image), ratio, product, x: 50, y: 48 })), "frame"),
      sec("appointments"),
    ],
  },
  weddings: {
    seo: { title: "Weddings | Kesari by Bhumika Patel", description: "The Kesari bridal journey: discover, consult, customise, deliver. Book a bridal sitting." },
    sections: [
      sec("bridal-journey", BRIDAL, BRIDAL_STEPS, "step"),
      sec("product-rail", { eyebrow: "For the bride and groom", title: "Bridal pieces", source: "bridal", count: 12, linkLabel: "View Soft Bridal", linkHref: "/collections/soft-bridal" }),
      sec("cta", { eyebrow: "Begin", title: "Book a bridal sitting", body: "In the Ahmedabad atelier, at a trunk show, or over video wherever you are.", buttonLabel: "Book a bridal sitting", buttonHref: "/appointments?occasion=Bridal" }),
    ],
  },
  "world-of-kesari": {
    seo: { title: "World of Kesari | Kesari by Bhumika Patel", description: "The designer, the atelier and the house of Kesari by Bhumika Patel, Ahmedabad." },
    sections: [
      sec("world", { ...WORLD, layout: "page" }),
      sec("image-with-text", {
        tone: "dark",
        image: img("/images/world-of-kesari-poster.jpg"),
        eyebrow: "The atelier",
        title: "Finished by hand in Ahmedabad",
        body: "Every piece is cut, embroidered and finished in the house atelier. Sittings are by appointment, in person or over video.",
        buttonLabel: "Book a sitting",
        buttonHref: "/appointments",
      }),
      sec("craftsmanship", { eyebrow: "Craftsmanship", title: "Craft in close-up", intro: "Five hand techniques, worked in the Ahmedabad atelier. The craft is the decoration." }),
    ],
  },
};

/** A fresh section with empty settings, for "Add section". */
export function newSection(type: string): Section {
  const id = `${type}-${Math.random().toString(36).slice(2, 8)}`;
  const def = SECTION_BY_TYPE.get(type);
  const settings = Object.fromEntries((def?.fields ?? []).map((f) => [f.name, f.type === "number" ? 0 : f.type === "boolean" ? false : f.type === "image" || f.type === "video" ? null : ""]));
  return { id, type, enabled: true, settings, blocks: [] };
}

export function newBlock(section: Section): Block {
  const def = SECTION_BY_TYPE.get(section.type)?.block;
  return { id: `${def?.type ?? "block"}-${Math.random().toString(36).slice(2, 8)}`, type: def?.type ?? "block", settings: {} };
}

/** Reads a string setting with a fallback. */
export const str = (s: Record<string, unknown>, key: string, fallback = "") => (typeof s[key] === "string" ? (s[key] as string) : fallback);
/** Reads a media setting's URL. */
export const mediaUrl = (s: Record<string, unknown>, key: string) => {
  const v = s[key] as MediaValue | string | undefined;
  return typeof v === "string" ? v : (v?.url ?? "");
};
