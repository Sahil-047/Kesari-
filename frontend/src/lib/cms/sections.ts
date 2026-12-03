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
  | "product"
  | "category";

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
const link = (name: string, label: string): FieldDef => ({ name, label, type: "link", hint: "Choose a product (or a category or page) for the button to open" });
const image = (name: string, label: string): FieldDef => ({ name, label, type: "image" });
const STORE_PAGES: PageSlug[] = ["home", "weddings", "world-of-kesari"];

const SOURCE_OPTIONS = [
  { value: "curated", label: "Curated (ready to ship first)" },
  { value: "new", label: "New arrivals" },
  { value: "ready", label: "Ready to ship" },
  { value: "bridal", label: "Bridal" },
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
    description: "Arch tiles. Add tiles to choose the categories and their images from Files; with none, every top-level category shows with its own image.",
    pages: STORE_PAGES,
    fields: [text("eyebrow", "Eyebrow"), text("title", "Heading")],
    block: {
      type: "tile",
      label: "Tile",
      titleField: "category",
      fields: [{ name: "category", label: "Category", type: "category" }, image("image", "Image (from Files)")],
    },
    maxBlocks: 8,
  },
  {
    type: "featured-collection",
    label: "Featured looks",
    description: "Up to three looks (images from Files, each linked to a product) beside your own heading and text.",
    pages: STORE_PAGES,
    fields: [
      text("eyebrow", "Eyebrow"),
      text("title", "Heading"),
      area("text", "Text"),
      text("linkLabel", "Link label"),
      link("linkHref", "Link"),
    ],
    block: {
      type: "look",
      label: "Look",
      titleField: "product",
      fields: [image("image", "Image (from Files)"), { name: "product", label: "Links to product", type: "product" }],
    },
    maxBlocks: 3,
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

/* ----------------------------------------------------------- empty page */

/**
 * A page with no sections. Page content lives only in the backend CMS: the
 * launch content is seeded there (backend/src/seed/pages.json, published by
 * `npm run migrate`), and a page nobody has published renders nothing.
 */
export const EMPTY_PAGE: PageContent = { sections: [] };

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
