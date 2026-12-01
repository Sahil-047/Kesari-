import type { Catalogue } from "./catalogue";

/** Six top-level sections; each mega panel has three link columns and one editorial image. */
export type NavLink = { label: string; href: string };
export type NavColumn = {
  title: string;
  links: NavLink[];
  /** Fill this column from a category's subcategories (Studio → Categories); `links` is the fallback. */
  fromCategory?: string;
};
export type NavSection = {
  label: string;
  href: string;
  columns?: NavColumn[];
  feature?: { image: string; eyebrow: string; title: string; href: string };
};

/**
 * The navigation with category-driven columns filled from the live catalogue,
 * so a subcategory added in the Studio appears in the menu without a deploy.
 */
export function resolveNav(cat: Pick<Catalogue, "children" | "category">): NavSection[] {
  return NAV.map((section) => ({
    ...section,
    columns: section.columns?.map((col) => {
      if (!col.fromCategory) return col;
      const parent = cat.category(col.fromCategory);
      const children = cat.children(col.fromCategory);
      if (!parent || !children.length) return col;
      return {
        ...col,
        links: [
          ...children.map((c) => ({ label: c.label, href: `/shop/${c.slug}` })),
          { label: `All ${parent.label.toLowerCase()}`, href: `/shop/${parent.slug}` },
        ],
      };
    }),
  }));
}

const COLLECTION_LINKS: NavLink[] = [
  { label: "Midnight Bloom", href: "/collections/midnight-bloom" },
  { label: "Soft Bridal", href: "/collections/soft-bridal" },
  { label: "Warm Saffron", href: "/collections/warm-saffron" },
  { label: "Blush Veranda", href: "/collections/blush-veranda" },
];

export const NAV: NavSection[] = [
  {
    label: "Shop",
    href: "/shop",
    columns: [
      {
        title: "Categories",
        links: [
          { label: "Lehengas", href: "/shop/lehengas" },
          { label: "Sarees", href: "/shop/sarees" },
          { label: "Dresses & Sets", href: "/shop/dresses-sets" },
          { label: "Menswear", href: "/shop/menswear" },
          { label: "All pieces", href: "/shop" },
        ],
      },
      { title: "Collections", links: COLLECTION_LINKS },
      {
        title: "Shop by",
        links: [
          { label: "Ready to ship", href: "/shop?availability=ready" },
          { label: "Made to order", href: "/shop?availability=made-to-order" },
          { label: "New arrivals", href: "/whats-new" },
          { label: "Wishlist", href: "/wishlist" },
        ],
      },
    ],
    feature: {
      image: "/images/VIOLET/DSC06518.jpg",
      eyebrow: "New collection",
      title: "Midnight Bloom",
      href: "/collections/midnight-bloom",
    },
  },
  { label: "What's New", href: "/whats-new" },
  {
    label: "Womenswear",
    href: "/womenswear",
    columns: [
      {
        title: "Categories",
        links: [
          { label: "Lehengas", href: "/shop/lehengas" },
          { label: "Sarees", href: "/shop/sarees" },
          { label: "Dresses & Sets", href: "/shop/dresses-sets" },
          { label: "All womenswear", href: "/womenswear" },
        ],
      },
      {
        title: "Occasion",
        links: [
          { label: "Bridal", href: "/womenswear?occasion=Bridal" },
          { label: "Wedding guest", href: "/womenswear?occasion=Wedding%20guest" },
          { label: "Festive", href: "/womenswear?occasion=Festive" },
          { label: "Evening", href: "/womenswear?occasion=Evening" },
        ],
      },
      { title: "Collections", links: COLLECTION_LINKS },
    ],
    feature: {
      image: "/images/PINK/DSC06005.jpg",
      eyebrow: "Blush Veranda",
      title: "Soft colour for day ceremonies",
      href: "/collections/blush-veranda",
    },
  },
  {
    label: "Menswear",
    href: "/menswear",
    columns: [
      {
        title: "Categories",
        fromCategory: "menswear",
        links: [{ label: "All menswear", href: "/menswear" }],
      },
      {
        title: "Occasion",
        links: [
          { label: "Groom", href: "/menswear?occasion=Bridal" },
          { label: "Wedding guest", href: "/menswear?occasion=Wedding%20guest" },
          { label: "Festive", href: "/menswear?occasion=Festive" },
        ],
      },
      {
        title: "Services",
        links: [
          { label: "Book a sitting", href: "/appointments" },
          { label: "Custom sizing", href: "/client-care#sizing" },
          { label: "Pitta tiki", href: "/crafts/pitta-tiki" },
        ],
      },
    ],
    feature: {
      image: "/images/Wedding/DSC05269.jpg",
      eyebrow: "For the groom",
      title: "The Parvat sherwani",
      href: "/product/parvat-sherwani",
    },
  },
  {
    label: "Weddings",
    href: "/weddings",
    columns: [
      {
        title: "The bridal journey",
        links: [
          { label: "How it works", href: "/weddings#journey" },
          { label: "Book a bridal sitting", href: "/appointments?occasion=Bridal" },
          { label: "Video consultation", href: "/appointments?city=Video%20consultation" },
        ],
      },
      {
        title: "Bridal collections",
        links: [
          { label: "Soft Bridal", href: "/collections/soft-bridal" },
          { label: "Bridal lehengas", href: "/shop/lehengas" },
          { label: "For the groom", href: "/menswear?occasion=Bridal" },
        ],
      },
      {
        title: "Craft",
        links: [
          { label: "Zardozi", href: "/crafts/zardozi" },
          { label: "Ari", href: "/crafts/ari" },
          { label: "All crafts", href: "/crafts" },
        ],
      },
    ],
    feature: {
      image: "/images/Wedding/DSC05215.jpg",
      eyebrow: "Bridal",
      title: "Four steps to the day",
      href: "/weddings",
    },
  },
  {
    label: "World of Kesari",
    href: "/world-of-kesari",
    columns: [
      {
        title: "The house",
        links: [
          { label: "Bhumika Patel", href: "/world-of-kesari" },
          { label: "The atelier", href: "/world-of-kesari#atelier" },
          { label: "Lookbook", href: "/#lookbook" },
        ],
      },
      {
        title: "Craftsmanship",
        links: [
          { label: "Resham", href: "/crafts/resham" },
          { label: "Zardozi", href: "/crafts/zardozi" },
          { label: "Ari", href: "/crafts/ari" },
          { label: "Cutdana", href: "/crafts/cutdana" },
          { label: "Pitta tiki", href: "/crafts/pitta-tiki" },
        ],
      },
      {
        title: "Visit",
        links: [
          { label: "Stores & appointments", href: "/appointments" },
          { label: "Client care", href: "/client-care" },
        ],
      },
    ],
    feature: {
      image: "/images/Wedding/DSC07493.jpg",
      eyebrow: "The house",
      title: "Same traditions. New stories.",
      href: "/world-of-kesari",
    },
  },
];

export const FOOTER_COLUMNS: NavColumn[] = [
  {
    title: "Shop",
    links: [
      { label: "Lehengas", href: "/shop/lehengas" },
      { label: "Sarees", href: "/shop/sarees" },
      { label: "Dresses & Sets", href: "/shop/dresses-sets" },
      { label: "Menswear", href: "/shop/menswear" },
      { label: "What's New", href: "/whats-new" },
    ],
  },
  {
    title: "House",
    links: [
      { label: "World of Kesari", href: "/world-of-kesari" },
      { label: "Craftsmanship", href: "/crafts" },
      { label: "Weddings", href: "/weddings" },
      { label: "Collections", href: "/collections" },
    ],
  },
  {
    title: "Client care",
    links: [
      { label: "Shipping & delivery", href: "/client-care#shipping" },
      { label: "Returns & alterations", href: "/client-care#returns" },
      { label: "Size guide", href: "/client-care#sizing" },
      { label: "Care of garments", href: "/client-care#care" },
    ],
  },
  {
    title: "Contact",
    links: [
      { label: "Book an appointment", href: "/appointments" },
      { label: "Stores", href: "/appointments#stores" },
      { label: "Client care", href: "/client-care" },
    ],
  },
];

/** Social profiles; add the house handles here and they appear in the footer. */
export const SOCIAL: NavLink[] = [];
