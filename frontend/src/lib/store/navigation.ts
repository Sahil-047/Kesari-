import type { Catalogue } from "./catalogue";

/**
 * Navigation built from backend data. The menu's shape (sections, utility
 * links such as "Book a Private Consultation") is site structure; every
 * category, collection, occasion, photo and title in it comes from the
 * catalogue the API serves, so the Studio controls it.
 */

export type NavLink = { label: string; href: string };
export type NavColumn = { title: string; links: NavLink[] };
export type NavSection = {
  label: string;
  href: string;
  columns?: NavColumn[];
  feature?: { image: string; eyebrow: string; title: string; href: string };
};

type Cat = Pick<Catalogue, "topCategories" | "children" | "category" | "collections" | "occasions" | "pieces" | "where">;

const col = (title: string, links: NavLink[]): NavColumn[] => (links.length ? [{ title, links }] : []);
const enc = encodeURIComponent;

export function resolveNav(cat: Cat): NavSection[] {
  const women = cat.topCategories.filter((c) => c.gender === "women");
  // Menswear is a department: every men's category.
  const menCats = cat.topCategories.filter((c) => c.gender === "men");
  const collections = cat.collections.map((c) => ({ label: c.name, href: `/collections/${c.slug}` }));
  const occasions = (base: string) => cat.occasions.map((o) => ({ label: o, href: `${base}?occasion=${enc(o)}` }));

  // Feature panels show real catalogue records: a collection, a piece.
  const collectionFeature = (i: number, eyebrow: string) => {
    const c = cat.collections[i] ?? cat.collections[0];
    return c && c.hero ? { image: c.hero, eyebrow: c.eyebrow || eyebrow, title: c.name, href: `/collections/${c.slug}` } : undefined;
  };
  const pieceFeature = (p: Catalogue["pieces"][number] | undefined, eyebrow: string) =>
    p && p.images[0] ? { image: p.images[0], eyebrow, title: p.name, href: `/product/${p.slug}` } : undefined;
  const bridal = cat.where((p) => p.occasions.includes("Bridal"));

  return [
    {
      label: "Shop",
      href: "/shop",
      columns: [
        ...col("Categories", [...cat.topCategories.map((c) => ({ label: c.label, href: `/shop/${c.slug}` })), { label: "All pieces", href: "/shop" }]),
        ...col("Collections", collections),
      ],
      feature: collectionFeature(0, "Collection"),
    },
    { label: "What's New", href: "/whats-new" },
    {
      label: "Womenswear",
      href: "/womenswear",
      columns: [
        ...col("Categories", [...women.map((c) => ({ label: c.label, href: `/shop/${c.slug}` })), { label: "All womenswear", href: "/womenswear" }]),
        ...col("Occasion", occasions("/womenswear")),
        ...col("Collections", collections),
      ],
      feature: collectionFeature(cat.collections.length - 1, "Collection"),
    },
    ...(menCats.length
      ? [
          {
            label: "Menswear",
            href: "/menswear",
            columns: [
              ...col("Categories", [...menCats.map((c) => ({ label: c.label, href: `/shop/${c.slug}` })), { label: "All menswear", href: "/menswear" }]),
              ...col("Occasion", occasions("/menswear")),
            ],
          },
        ]
      : []),
    {
      label: "Weddings",
      href: "/weddings",
      columns: [
        {
          title: "The bridal journey",
          links: [
            { label: "How it works", href: "/weddings#journey" },
            { label: "Book a Private Consultation", href: "/appointments?occasion=Bridal" },
          ],
        },
        ...col("Collections", collections),
      ],
      feature: pieceFeature(bridal[0], "Bridal"),
    },
    {
      label: "World of Kesari",
      href: "/world-of-kesari",
      columns: [
        { title: "The house", links: [{ label: "World of Kesari", href: "/world-of-kesari" }, { label: "Lookbook", href: "/#lookbook" }] },
        { title: "Contact", links: [{ label: "Book a Private Consultation", href: "/appointments" }, { label: "Client care", href: "/client-care" }] },
      ],
    },
  ];
}

/** Footer columns; the Shop column lists the live top-level categories. */
export function footerColumns(cat: Pick<Catalogue, "topCategories">): NavColumn[] {
  return [
    ...col("Shop", [...cat.topCategories.map((c) => ({ label: c.label, href: `/shop/${c.slug}` })), { label: "What's New", href: "/whats-new" }]),
    {
      title: "House",
      links: [
        { label: "World of Kesari", href: "/world-of-kesari" },
        { label: "Weddings", href: "/weddings" },
        { label: "Collections", href: "/collections" },
      ],
    },
    {
      title: "Client care",
      links: [
        { label: "FAQs", href: "/faq" },
        { label: "Shipping Policy", href: "/client-care#shipping" },
        { label: "Return & Exchange Policy", href: "/client-care#returns" },
        { label: "Alterations & Fitting Policy", href: "/client-care#fittings" },
        { label: "International Shipping & Duties Policy", href: "/client-care#international" },
        { label: "Size guide", href: "/client-care#sizing" },
        { label: "Garment Care Guide", href: "/client-care#care" },
      ],
    },
    {
      title: "Contact",
      links: [
        { label: "Book a Private Consultation", href: "/appointments" },
      ],
    },
  ];
}
