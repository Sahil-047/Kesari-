/**
 * Storefront catalogue: types, the API adapter and the query helpers every
 * page uses. Data arrives once per cache window from GET /storefront/catalogue
 * (see ./data.ts); when the API is unreachable the site renders from the
 * launch seed (./seed.json), the same file the backend seeds its database from.
 *
 * Server components:  const cat = await getCatalogue();
 * Client components:  const cat = useCatalogue();
 */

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
};

export type PriceOption = { id: string; label: string; price: number };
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
  price: number;
  description: string;
  details?: string[];
  /** Image URLs in display order; the first is the cover. */
  images: string[];
  video?: Media;
  status: Status;
  colour?: string;
  fabrics: string[];
  occasions: string[];
  /** Craft slugs. */
  crafts: string[];
  collection?: string;
  isNew: boolean;
  priceOptions: PriceOption[];
  addOns: AddOn[];
  sizing?: Sizing;
  seo?: { title?: string; description?: string } | null;
};

export type Category = {
  slug: string;
  label: string;
  /** Parent category slug, when the category is a subcategory. */
  parent?: string;
  gender: "women" | "men";
  image: string;
  note: string;
  garmentTypes?: string[];
};

export type Look = { image: string; piece: string; caption?: string };

export type Collection = {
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
};

export type Craft = { slug: string; name: string; line: string; story: string; image: string };

export type Store = { city: string; name: string; address: string; hours: string; mapsQuery: string };

export type CatalogueData = {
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
export function resolvePhoto(url: string | undefined, frames?: Record<string, string>): string {
  if (!url) return "";
  if (!frames || !/^\/(images|videos)\//.test(url)) return url;
  if (frames[url]) return frames[url];
  const f = url.toLowerCase().match(/(dsc\d{4,})\.(?:jpe?g|png|webp|avif)$/)?.[1];
  return (f && frames[f]) || "";
}

/* ------------------------------------------------------- API → storefront */

type ApiMedia = Media | null;
type ApiTerm = { slug: string; name: string; line?: string; story?: string; image?: ApiMedia };

/** Shape of GET /storefront/catalogue (backend usecase/storefront). */
export type ApiCatalogue = {
  frames?: Record<string, string>;
  categories: {
    slug: string;
    name: string;
    parent: string | null;
    department: "women" | "men";
    description: string;
    image: ApiMedia;
    garmentTypes: string[];
  }[];
  terms: { crafts: ApiTerm[]; occasions: ApiTerm[]; colours: ApiTerm[]; fabrics: ApiTerm[] };
  collections: {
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
  }[];
  products: {
    code: string;
    slug: string;
    name: string;
    category: string;
    garmentType: string;
    availability: Status;
    priceInr: number;
    description: string;
    details: string[];
    media: Media[];
    crafts: string[];
    occasions: string[];
    fabrics: string[];
    colour: string | null;
    collection: string | null;
    priceOptions: { label: string; priceInr: number }[];
    addOns: { name: string; priceInr: number }[];
    sizing?: Sizing;
    isNew: boolean;
    seo: Piece["seo"];
  }[];
};

const slugId = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Maps the API payload into the storefront shape (names for filters, slugs for links). */
export function fromApi(api: ApiCatalogue): CatalogueData {
  const frames = api.frames ?? {};
  const photo = (url?: string) => resolvePhoto(url, frames);
  const name = (list: ApiTerm[]) => new Map(list.map((t) => [t.slug, t.name]));
  const occasion = name(api.terms.occasions);
  const fabric = name(api.terms.fabrics);
  const colour = name(api.terms.colours);

  return {
    categories: api.categories.map((c) => ({
      slug: c.slug,
      label: c.name,
      ...(c.parent && { parent: c.parent }),
      gender: c.department,
      image: photo(c.image?.url),
      note: c.description,
      garmentTypes: c.garmentTypes,
    })),
    crafts: api.terms.crafts.map((c) => ({
      slug: c.slug,
      name: c.name,
      line: c.line ?? "",
      story: c.story ?? "",
      image: photo(c.image?.url),
    })),
    occasions: api.terms.occasions.map((o) => o.name),
    collections: api.collections.map((c) => ({
      slug: c.slug,
      name: c.name,
      eyebrow: c.eyebrow,
      note: c.note,
      collectionNote: c.story,
      hero: photo(c.hero?.url),
      heroVideo: photo(c.heroVideo?.url) || undefined,
      craft: c.craft ?? "",
      // A look keeps its place without a photo: it shows the product's name instead.
      looks: c.looks.map((l) => ({ image: photo(l.image?.url), piece: l.product ?? "", caption: l.caption })),
      products: c.products,
    })),
    frames,
    pieces: api.products.map((p) => ({
      code: p.code,
      slug: p.slug,
      name: p.name,
      category: p.category,
      garmentType: p.garmentType,
      price: p.priceInr,
      description: p.description,
      details: p.details,
      images: p.media.filter((m) => m.kind === "image").map((m) => photo(m.url)).filter(Boolean),
      video: p.media.find((m) => m.kind === "video" && photo(m.url)),
      status: p.availability,
      colour: p.colour ? colour.get(p.colour) : undefined,
      fabrics: p.fabrics.map((f) => fabric.get(f) ?? f),
      occasions: p.occasions.map((o) => occasion.get(o) ?? o),
      crafts: p.crafts,
      collection: p.collection ?? undefined,
      isNew: p.isNew,
      priceOptions: p.priceOptions.map((o) => ({ id: slugId(o.label), label: o.label, price: o.priceInr })),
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

  return {
    ...data,
    /** Library URL for a CMS/settings photo, or "" when the library does not have it. */
    photo: (url?: string) => resolvePhoto(url, data.frames),
    /** Top-level categories only (navigation tiles, search shortcuts). */
    topCategories: data.categories.filter((c) => !c.parent),
    children,
    /** Pieces in a category, including its subcategories. */
    inCategory: (slug: string) => {
      const slugs = branch(slug);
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
      return [...same, ...cat].slice(0, count);
    },
  };
}

export type Catalogue = ReturnType<typeof createCatalogue>;

/* -------------------------------------------------------------- reference */

/** Placeholder until store addresses are confirmed by the house. */
export const STORES: Store[] = [
  {
    city: "Ahmedabad",
    name: "Kesari Atelier",
    address: "Flagship atelier · address to be confirmed",
    hours: "By appointment, Tuesday to Sunday",
    mapsQuery: "Kesari by Bhumika Patel Ahmedabad",
  },
  {
    city: "Mumbai",
    name: "Private sittings",
    address: "Trunk shows and home sittings · dates to be confirmed",
    hours: "By appointment",
    mapsQuery: "Mumbai",
  },
  {
    city: "Video consultation",
    name: "Anywhere in the world",
    address: "A styled sitting over video with the atelier team",
    hours: "Scheduled in your time zone",
    mapsQuery: "",
  },
];

export const garmentLabel = (value: string) => value.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase());

export const STATUS_LABEL: Record<Status, string> = {
  ready: "Ready to ship",
  "made-to-order": "Made to order",
};
