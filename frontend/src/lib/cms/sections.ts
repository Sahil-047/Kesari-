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

import { contactChecks } from "@/lib/contact";
import { withCrop, type Crop } from "@/lib/crop";

export type PageSlug = "site" | "home" | "shop" | "new-arrivals" | "weddings" | "world-of-kesari";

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
  | "category";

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
  /** Only relevant while another field has one of these values. */
  showIf?: { field: string; in: readonly string[] };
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
  maxBlocks?: number;
  /** Pages this section may be added to. */
  pages: PageSlug[];
  /** At most one per page (e.g. the announcement bar). */
  single?: boolean;
  /** Always on its page, in its place: it is never added, moved or hidden, only its words change. */
  fixed?: boolean;
};

export type Block = { id: string; type: string; settings: Record<string, unknown> };
export type Section = { id: string; type: string; enabled: boolean; settings: Record<string, unknown>; blocks: Block[] };
export type PageContent = { sections: Section[]; seo?: { title?: string; description?: string } };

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
const product: FieldDef = { name: "product", label: "Product", type: "product" };
const MORE = { more: true } as const;
const STORE_PAGES: PageSlug[] = ["home", "weddings"];
/** Product listings with one fixed section: the video above the pieces. */
const VIDEO_PAGES: PageSlug[] = ["shop", "new-arrivals"];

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
    single: true,
    fields: [],
    block: { type: "message", label: "Message", fields: [text("text", "Message"), link("href", "Goes to (optional)")] },
    maxBlocks: 3,
  },
  {
    type: "contact",
    label: "Contact details",
    description: "WhatsApp, phone, email and Instagram",
    pages: ["site"],
    single: true,
    fields: [
      text("whatsapp", "WhatsApp number", { hint: "With country code, e.g. 919876543210", check: contactChecks.whatsapp }),
      text("phone", "Phone", { check: contactChecks.phone }),
      text("email", "Email", { check: contactChecks.email }),
      text("instagram", "Instagram link", { check: contactChecks.instagram }),
    ],
  },
  {
    type: "hero",
    label: "Main banner",
    description: "Photo and video side by side, with a heading and button",
    pages: STORE_PAGES,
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
    pages: [...VIDEO_PAGES, "weddings"],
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
    type: "categories",
    label: "Shop by category",
    description: "Lehengas, sarees and your other categories",
    pages: STORE_PAGES,
    fields: [text("title", "Heading"), text("eyebrow", "Small line above heading")],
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
    pages: STORE_PAGES,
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
    pages: STORE_PAGES,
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
    fields: [text("title", "Heading"), text("eyebrow", "Small line above heading")],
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
    pages: STORE_PAGES,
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
    pages: STORE_PAGES,
    fields: [text("title", "Heading"), text("eyebrow", "Small line above heading"), area("intro", "Text")],
    block: { type: "close-up", label: "Close-up", fields: [image("image", "Photo"), text("name", "Name"), area("line", "Text")] },
    maxBlocks: 8,
  },
  {
    type: "cta",
    label: "Message with button",
    description: "A short message and one button, no photo",
    pages: ["home"],
    fields: [text("title", "Heading"), text("eyebrow", "Small line above heading"), area("body", "Text"), text("buttonLabel", "Button text"), link("buttonHref", "Button goes to")],
  },
  {
    type: "appointments",
    label: "Book an appointment",
    description: "The calendar, clock and booking form",
    pages: STORE_PAGES,
    single: true,
    fields: [],
  },
  /* The World of Kesari page: its photographs and layout are fixed (sections/World.tsx), so it has only words to set. */
  {
    type: "world-opening",
    label: "Opening",
    description: "The large words between the first two photos",
    pages: ["world-of-kesari"],
    fixed: true,
    fields: [
      text("eyebrow", "Small line above heading", { initial: "World of Kesari" }),
      area("title", "Heading", { initial: "Timeless elegance is not simply worn" }),
      text("by", "Designer’s name", { initial: "Bhumika Patel" }),
    ],
  },
  {
    type: "world-story",
    label: "Your story",
    description: "The words beside the rose petals",
    pages: ["world-of-kesari"],
    fixed: true,
    fields: [
      area("title", "Heading", { initial: "Same traditions. New stories." }),
      area("body", "Text", {
        initial:
          "Every creation is an intimate dialogue between heritage and modernity. Rooted in Indian craftsmanship, our designs honour tradition while celebrating individuality through thoughtfully crafted silhouettes and exquisite textiles.",
      }),
    ],
  },
  {
    type: "world-craft",
    label: "Your handwork",
    description: "The words beside the embroidery",
    pages: ["world-of-kesari"],
    fixed: true,
    fields: [
      area("title", "Heading", { initial: "Craft in close-up" }),
      area("body", "Text", { initial: "Resham, zardozi, ari, cutdana and pitta tiki, worked by hand in our Ahmedabad atelier." }),
    ],
  },
  {
    type: "world-closing",
    label: "Appointments",
    description: "The last words, with the button to your calendar",
    pages: ["world-of-kesari"],
    fixed: true,
    fields: [
      area("title", "Heading", { initial: "Finished by hand in Ahmedabad" }),
      area("body", "Text", { initial: "Every piece is cut, embroidered and finished in the house atelier." }),
      text("buttonLabel", "Button text", { initial: "Book a Private Consultation" }),
    ],
  },
];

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
  { slug: "weddings", title: "Weddings", path: "/weddings", description: "Bridal outfits and appointments" },
  { slug: "world-of-kesari", title: "World of Kesari", path: "/world-of-kesari", description: "The words on your story page" },
  { slug: "site", title: "Contact and top message", path: null, description: "Shown on every page of the site" },
];

/* ----------------------------------------------------------- empty page */

/**
 * A page with no sections. Page content lives only in the backend CMS: the
 * launch content is seeded there (backend/src/seed/pages.json, published by
 * `npm run migrate`), and a page nobody has published renders nothing.
 */
export const EMPTY_PAGE: PageContent = { sections: [] };

/**
 * World of Kesari's four texts, in their order on the page, from what was saved.
 * A text nobody has saved yet starts with its first wording, or with the words
 * of the older "Designer’s story" section this page had before.
 */
export function worldSections(saved: Section[]): Section[] {
  const old = saved.find((s) => s.type === "world")?.settings ?? {};
  const before: Record<string, Record<string, string>> = {
    "world-opening": { eyebrow: str(old, "eyebrow"), title: str(old, "quote"), by: str(old, "attribution") },
    "world-story": { body: str(old, "body") },
  };
  return SECTIONS.filter((d) => d.fixed).map(
    ({ type, fields }) =>
      saved.find((s) => s.type === type) ?? {
        id: type,
        type,
        enabled: true,
        settings: Object.fromEntries(fields.map((f) => [f.name, before[type]?.[f.name] || f.initial])),
        blocks: [],
      },
  );
}

/**
 * What the editor opens for a page nobody has saved. Shop, New arrivals and
 * World of Kesari have fixed sections, so they are already there to fill in.
 */
export const startingPage = (slug: PageSlug): PageContent =>
  VIDEO_PAGES.includes(slug) ? VIDEO_START : slug === "world-of-kesari" ? { sections: worldSections([]) } : EMPTY_PAGE;

/**
 * A saved page as the editor shows it. World of Kesari always has its four
 * texts. Weddings always has its video at the top, ready to fill in, and no
 * longer has a "Message with button".
 */
export function editablePage(slug: PageSlug, draft: PageContent | null): PageContent | null {
  if (draft && slug === "world-of-kesari") return { ...draft, sections: worldSections(draft.sections) };
  if (!draft || slug !== "weddings") return draft;
  const sections = draft.sections.filter((s) => s.type !== "cta");
  return { ...draft, sections: sections.some((s) => s.type === "video-banner") ? sections : [...VIDEO_START.sections, ...sections] };
}

/** A fresh section with empty settings, for "Add section". */
export function newSection(type: string): Section {
  const id = `${type}-${Math.random().toString(36).slice(2, 8)}`;
  const def = SECTION_BY_TYPE.get(type);
  const settings = Object.fromEntries((def?.fields ?? []).map((f) => [f.name, f.initial !== undefined ? f.initial : f.type === "number" ? 0 : f.type === "boolean" ? false : f.type === "image" || f.type === "video" ? null : ""]));
  return { id, type, enabled: true, settings, blocks: [] };
}

export function newBlock(section: Section, settings: Record<string, unknown> = {}): Block {
  const def = SECTION_BY_TYPE.get(section.type)?.block;
  return { id: `${def?.type ?? "block"}-${Math.random().toString(36).slice(2, 8)}`, type: def?.type ?? "block", settings };
}

/** The same section again, with fresh ids. */
export function copySection(section: Section): Section {
  const id = (type: string) => `${type}-${Math.random().toString(36).slice(2, 8)}`;
  return { ...structuredClone(section), id: id(section.type), blocks: section.blocks.map((b) => ({ ...structuredClone(b), id: id(b.type) })) };
}

const VIDEO_START: PageContent = { sections: [{ id: "video-banner", type: "video-banner", enabled: true, settings: { video: null, image: null, focus: "middle" }, blocks: [] }] };

/** Reads a string setting with a fallback. */
export const str = (s: Record<string, unknown>, key: string, fallback = "") => (typeof s[key] === "string" ? (s[key] as string) : fallback);
/** Reads a media setting's URL, with its crop. */
export const mediaUrl = (s: Record<string, unknown>, key: string) => {
  const v = s[key] as MediaValue | string | undefined;
  return typeof v === "string" ? v : withCrop(v?.url ?? "", v?.crop);
};
