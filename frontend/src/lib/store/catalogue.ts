/**
 * Storefront catalogue: types, the API adapter and the query helpers every
 * page uses. Data arrives once per cache window from GET /storefront/catalogue
 * (see ./data.ts); when the API is unreachable the site renders from the
 * launch seed (./seed.json), the same file the backend seeds its database from.
 *
 * Server components:  const cat = await getCatalogue();
 * Client components:  const cat = useCatalogue();
 */

import { splitCrop, withCrop, type Crop } from "@/lib/crop";

/* ------------------------------------------------------------------ types */

export type Status = "ready" | "made-to-order";
export type Size = "XS" | "S" | "M" | "L" | "XL";

export type Media = {
  url: string;
  kind: "image" | "video";
  alt?: string;
  width?: number;
  height?: number;
  poster?: string;
  crop?: Crop;
};

/** `price` is what it costs now; `was` is the price before the sale, while there is one. */
export type PriceOption = { id: string; label: string; price: number; was?: number };
export type AddOn = { id: string; name: string; price: number };
export type Sizing = { enabled: boolean; allowCustom: boolean; stock: { size: Size; quantity: number }[] };

export type Piece = {
  /** Catalogue code, e.g. KES-001. */
  code: string;
  slug: string;
  name: string;
  /** Category slug. */
  category: string;
  garmentType: string;
  /** What it costs now. */
  price: number;
  /** The price before the sale, while it is on sale. */
  was?: number;
  description: string;
  craftsmanship?: string;
  details?: string[];
  /** Image URLs in display order, each with its crop (lib/crop.ts); the first is the cover. */
  images: string[];
  /** Those of `images` that show wider than tall. */
  wide?: string[];
  video?: Media;
  status: Status | null;
  colour?: string;
  fabrics: string[];
  occasions: string[];
  /** Craft slugs. */
  crafts: string[];
  /** Those of its tags that the shop can be filtered by. */
  tags: string[];
  collection?: string;
  isNew: boolean;
  priceOptions: PriceOption[];
  addOns: AddOn[];
  sizing?: Sizing;
  seo?: { title?: string; description?: string } | null;
};

/** Prefer landscape imagery when a listing has no dedicated banner. */
export function listingCover(pieces: Piece[]) {
  return pieces.find((p) => p.wide?.length)?.wide?.[0] || pieces.find((p) => p.images.length)?.images[0];
}

export type Category = {
  slug: string;
  label: string;
  /** Parent category slug, when the category is a subcategory. */
  parent?: string;
  gender: Department;
  image: string;
  /** 16:9 film across the top of the category page. */
  video?: string;
  videoFocus?: string;
  note: string;
};

/** The two halves of the shop, as they read in an address and on the page. */
export const DEPARTMENTS = {
  women: { path: "womenswear", label: "Womenswear" },
  men: { path: "menswear", label: "Menswear" },
} as const;
export type Department = keyof typeof DEPARTMENTS;

/** A department's address, or a category's inside it: /shop/womenswear, /shop/womenswear/lehenga. */
export const shopPath = (department: Department, category?: string) =>
  `/shop/${DEPARTMENTS[department].path}${category ? `/${category}` : ""}`;

/** The department an address names ("womenswear"), if it names one. */
export const departmentAt = (path: string) =>
  (Object.keys(DEPARTMENTS) as Department[]).find((d) => DEPARTMENTS[d].path === path);

/** The menus a collection can be listed in. */
export const COLLECTION_MENUS = [
  { value: "shop", label: "Shop" },
  { value: "women", label: DEPARTMENTS.women.label },
  { value: "men", label: DEPARTMENTS.men.label },
] as const;
export type CollectionMenu = (typeof COLLECTION_MENUS)[number]["value"];

/** One label in the row above the pieces on a shop page. */
export type ShopLink = { href: string; label: string; current?: boolean };

export type Look = { image: string; piece: string; caption?: string };

export type Collection = {
  /** Names its page in the CMS: collection-{id}. */
  id: string;
  slug: string;
  name: string;
  eyebrow: string;
  note: string;
  collectionNote: string;
  hero: string;
  heroVideo?: string;
  looks: Look[];
  craft: string;
  /** Hand-ordered product slugs. */
  products?: string[];
  menus: CollectionMenu[];
  /** Has a link of its own in the navbar. */
  inNavbar?: boolean;
};

export type Craft = { slug: string; name: string; line: string; story: string; image: string };


/** One heading in the shop's filters, with the product tags under it (Studio, Tags). */
export type ShopFilter = { name: string; tags: string[] };

export type CatalogueData = {
  filters: ShopFilter[];
  categories: Category[];
  crafts: Craft[];
  collections: Collection[];
  occasions: string[];
  pieces: Piece[];
  /** Camera frame → library URL, e.g. "dsc06377" → its S3 copy (see photoUrl). */
  frames?: Record<string, string>;
};

/**
 * Media comes from the library (S3) only. A path to a file on the web server's
 * disk ("/images/…", "/videos/…") is shown from the library copy of the same
 * camera frame, or not at all, so no environment ever requests a file it
 * does not have. Without a frame map (API offline, seed fallback) paths pass through.
 */
export function resolvePhoto(address: string | undefined, frames?: Record<string, string>): string {
  if (!address) return "";
  const { src: url, crop } = splitCrop(address);
  if (crop) return withCrop(resolvePhoto(url, frames), crop);
  if (!frames || !/^\/(images|videos)\//.test(url)) return url;
  if (frames[url]) return frames[url];
  const f = url.toLowerCase().match(/(dsc\d{4,})\.(?:jpe?g|png|webp|avif)$/)?.[1];
  return (f && frames[f]) || "";
}

/** Finds a library photo by its camera number ("dsc05125"), for a page's first design. */
export const photoFinder = (frames?: Record<string, string>) => (frame: string) => (frames?.[frame] ? { url: frames[frame], kind: "image" as const } : null);

/* ------------------------------------------------------- API → storefront */

type ApiMedia = Media | null;
type ApiTerm = { slug: string; name: string; line?: string; story?: string; image?: ApiMedia };

/** Shape of GET /storefront/catalogue (backend usecase/storefront). */
export type ApiCatalogue = {
  frames?: Record<string, string>;
  filters?: ShopFilter[];
  categories: {
    slug: string;
    name: string;
    parent: string | null;
    department: "women" | "men";
    description: string;
    image: ApiMedia;
    video?: ApiMedia;
    videoFocus?: string;
  }[];
  terms: { crafts: ApiTerm[]; occasions: ApiTerm[]; colours: ApiTerm[]; fabrics: ApiTerm[] };
  collections: {
    id?: string;
    slug: string;
    name: string;
    eyebrow: string;
    note: string;
    story: string;
    hero: ApiMedia;
    heroVideo: ApiMedia;
    craft: string | null;
    looks: { image: ApiMedia; product: string | null; caption: string }[];
    products: string[];
    menus?: CollectionMenu[];
    inNavbar?: boolean;
  }[];
  products: {
    code: string;
    slug: string;
    name: string;
    category: string;
    garmentType: string;
    availability: Status | null;
    priceInr: number;
    /** 0 unless it is on sale. */
    salePriceInr?: number;
    description: string;
    craftsmanship?: string;
    details: string[];
    media: Media[];
    crafts: string[];
    occasions: string[];
    fabrics: string[];
    colour: string | null;
    filterTags?: string[];
    collection: string | null;
    priceOptions: { label: string; priceInr: number; salePriceInr?: number }[];
    addOns: { name: string; priceInr: number }[];
    sizing?: Sizing;
    isNew: boolean;
    seo: Piece["seo"];
  }[];
};

const slugId = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/**
 * Text pasted from a PDF breaks at the end of every printed line, mid-sentence. Those lines (about a page wide)
 * are joined again; empty lines, short lines and typed paragraphs keep their breaks.
 */
const joinPrintedLines = (text: string) =>
  text
    .replace(/[^\S\n]*\r?\n/g, "\n")
    .replace(/^(.{40,100})\n(?=\S)/gm, (_, line: string) => (/\w-$/.test(line) ? line : `${line} `));

/** What it costs now, and the price before the sale. */
const priced = (p?: { priceInr: number; salePriceInr?: number }) => (p?.salePriceInr ? { price: p.salePriceInr, was: p.priceInr } : { price: p?.priceInr ?? 0 });

/** Maps the API payload into the storefront shape (names for filters, slugs for links). */
export function fromApi(api: ApiCatalogue): CatalogueData {
  const frames = api.frames ?? {};
  const photo = (url?: string) => resolvePhoto(url, frames);
  const picture = (m?: ApiMedia) => withCrop(photo(m?.url), m?.crop);
  const isWide = (m: Media) => (m.crop?.ratio ?? (m.width ?? 0) / (m.height || 1)) > 1;
  const name = (list: ApiTerm[]) => new Map(list.map((t) => [t.slug, t.name]));
  const occasion = name(api.terms.occasions);
  const fabric = name(api.terms.fabrics);
  const colour = name(api.terms.colours);

  return {
    filters: api.filters ?? [],
    categories: api.categories.map((c) => ({
      slug: c.slug,
      label: c.name,
      ...(c.parent && { parent: c.parent }),
      gender: c.department === "men" ? "men" : "women",
      image: picture(c.image),
      video: photo(c.video?.url) || undefined,
      videoFocus: c.videoFocus,
      note: c.description,
    })),
    crafts: api.terms.crafts.map((c) => ({
      slug: c.slug,
      name: c.name,
      line: c.line ?? "",
      story: c.story ?? "",
      image: picture(c.image),
    })),
    occasions: api.terms.occasions.map((o) => o.name),
    collections: api.collections.map((c) => ({
      id: c.id ?? "",
      slug: c.slug,
      name: c.name,
      eyebrow: c.eyebrow,
      note: c.note,
      collectionNote: c.story,
      hero: picture(c.hero),
      heroVideo: photo(c.heroVideo?.url) || undefined,
      craft: c.craft ?? "",
      // A look keeps its place without a photo: it shows the product's name instead.
      looks: c.looks.map((l) => ({ image: picture(l.image), piece: l.product ?? "", caption: l.caption })),
      products: c.products,
      menus: c.menus ?? COLLECTION_MENUS.map((m) => m.value),
      inNavbar: Boolean(c.inNavbar),
    })),
    frames,
    pieces: api.products.map((p) => ({
      code: p.code,
      slug: p.slug,
      name: p.name,
      category: p.category,
      garmentType: p.garmentType,
      // Optional: without its own price a piece shows its first option's, else 0 ("Price on request").
      ...priced(p.priceInr ? p : p.priceOptions[0]),
      description: joinPrintedLines(p.description),
      craftsmanship: joinPrintedLines(p.craftsmanship ?? ""),
      details: p.details,
      images: p.media.filter((m) => m.kind === "image").map(picture).filter(Boolean),
      wide: p.media.filter((m) => m.kind === "image" && isWide(m)).map(picture).filter(Boolean),
      video: p.media.find((m) => m.kind === "video" && photo(m.url)),
      status: p.availability,
      colour: p.colour ? colour.get(p.colour) : undefined,
      fabrics: p.fabrics.map((f) => fabric.get(f) ?? f),
      occasions: p.occasions.map((o) => occasion.get(o) ?? o),
      crafts: p.crafts,
      tags: p.filterTags ?? [],
      collection: p.collection ?? undefined,
      isNew: p.isNew,
      priceOptions: p.priceOptions.map((o) => ({ id: slugId(o.label), label: o.label, ...priced(o) })),
      addOns: p.addOns.map((a) => ({ id: slugId(a.name), name: a.name, price: a.priceInr })),
      sizing: p.sizing,
      seo: p.seo,
    })),
  };
}

/* ---------------------------------------------------------------- queries */

/** Wraps catalogue data with the lookups pages need. Pure: safe on server and client. */
export function createCatalogue(data: CatalogueData) {
  const bySlug = new Map(data.pieces.map((p) => [p.slug, p]));
  const byCode = new Map(data.pieces.map((p) => [p.code.toLowerCase(), p]));

  const inCollection = (slug: string) => {
    const c = data.collections.find((x) => x.slug === slug);
    const ordered = (c?.products ?? []).map((s) => bySlug.get(s)).filter((p): p is Piece => Boolean(p));
    return ordered.length ? ordered : data.pieces.filter((p) => p.collection === slug);
  };

  // Subcategories with no active pieces stay hidden on the site (they remain in the Studio).
  const children = (slug: string) =>
    data.categories.filter((c) => c.parent === slug && data.pieces.some((p) => p.category === c.slug));
  /** A category's own slug plus its subcategories' slugs. */
  const branch = (slug: string) => new Set([slug, ...children(slug).map((c) => c.slug)]);

  const topCategories = data.categories.filter((c) => !c.parent);
  const inCategory = (slug: string) => {
    const slugs = branch(slug);
    return data.pieces.filter((p) => slugs.has(p.category));
  };

  /**
   * The row of categories above the pieces, with the open one marked. The Shop
   * page lists every category. Inside a department the row stays in it: its own
   * categories, and an "All" that opens the whole department, never the whole shop.
   * Inside a branch (a category with subcategories) it lists that branch, and
   * "All" opens the whole branch.
   */
  const shopNav = (department?: Department, slug?: string): ShopLink[] => {
    const open = data.categories.find((c) => c.slug === slug);
    const top = open?.parent ?? (open && children(open.slug).length ? open.slug : undefined);
    const list = top
      ? children(top)
      : topCategories.filter((c) => (!department || c.gender === department) && (inCategory(c.slug).length > 0 || c.slug === slug));
    return [
      { href: department ? shopPath(department, top) : "/shop", label: "All", current: slug === top },
      ...list.map((c) => ({ href: shopPath(c.gender, c.slug), label: c.label, current: c.slug === slug })),
    ];
  };

  /** The row of collections above the pieces, as the shop has its categories. */
  const collectionNav = (slug?: string): ShopLink[] => [
    { href: "/collections", label: "All", current: !slug },
    ...data.collections.map((c) => ({ href: `/collections/${c.slug}`, label: c.name, current: c.slug === slug })),
  ];

  return {
    ...data,
    shopNav,
    collectionNav,
    /** The pieces of every collection, each once, in the order of the collections. */
    inCollections: () => [...new Set(data.collections.flatMap((c) => inCollection(c.slug)))],
    /** Library URL for a CMS/settings photo, or "" when the library does not have it. */
    photo: (url?: string) => resolvePhoto(url, data.frames),
    /** Top-level categories only (navigation tiles, search shortcuts). */
    topCategories,
    children,
    /** Pieces in a category, including its subcategories. */
    inCategory,
    /** Every piece of womenswear or of menswear. */
    inDepartment: (department: Department) => {
      const slugs = new Set(data.categories.filter((c) => c.gender === department).map((c) => c.slug));
      return data.pieces.filter((p) => slugs.has(p.category));
    },
    piece: (slugOrCode: string) => {
      const key = slugOrCode.toLowerCase();
      return bySlug.get(key) ?? byCode.get(key);
    },
    category: (slug: string) => data.categories.find((c) => c.slug === slug),
    collection: (slug: string) => data.collections.find((c) => c.slug === slug),
    craft: (slug: string) => data.crafts.find((c) => c.slug === slug),
    where: (filter: (p: Piece) => boolean) => data.pieces.filter(filter),
    inCollection,
    /** Ready-to-ship first, then a couple made to order. */
    curated: (count = 8) => {
      const ready = data.pieces.filter((p) => p.status === "ready");
      const rest = data.pieces.filter((p) => p.status !== "ready");
      return [...ready.slice(0, 4), ...rest.slice(0, 2), ...ready.slice(4), ...rest.slice(2)].slice(0, count);
    },
    /** Same collection first, then same category. */
    related: (piece: Piece, count = 4) => {
      const others = data.pieces.filter((p) => p.slug !== piece.slug);
      const same = others.filter((p) => p.collection && p.collection === piece.collection);
      const cat = others.filter((p) => p.category === piece.category && !same.includes(p));
      // A small category is filled up with the rest of the house.
      const rest = others.filter((p) => !same.includes(p) && !cat.includes(p));
      return [...same, ...cat, ...rest].slice(0, count);
    },
  };
}

export type Catalogue = ReturnType<typeof createCatalogue>;

/**
 * One piece as chosen, at today's prices: its option with its add-ons. Nothing when the
 * option or an add-on is no longer offered.
 */
export function chosenPrice(piece: Piece, option?: string, addOns: string[] = []): { price: number; was?: number } | null {
  const base = option ? piece.priceOptions.find((o) => o.label === option) : piece;
  const extras = addOns.map((name) => piece.addOns.find((a) => a.name === name));
  if (!base || extras.some((a) => !a)) return null;
  // Without a price the whole piece is on request: never show the add-ons alone as its price.
  if (!base.price) return { price: 0 };
  const more = extras.reduce((n, a) => n + a!.price, 0);
  return { price: base.price + more, ...(base.was && { was: base.was + more }) };
}

/* -------------------------------------------------------------- reference */

/** Pieces a listing shows at first, and adds with each "Load more": four rows of four. */
export const LISTING_PAGE = 16;

/** Tags are kept in small letters; on the site each starts with a capital. */
export const tagLabel = (tag: string) => tag.replace(/^\p{L}/u, (c) => c.toUpperCase());

export const STATUS_LABEL: Record<Status, string> = {
  ready: "Ready to ship",
  "made-to-order": "Made to order",
};
