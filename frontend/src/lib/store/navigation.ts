import { shopPath, type Catalogue, type Category, type CollectionMenu } from "./catalogue";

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
  /** The collections chosen for this menu: photos on a computer, links in the phone menu. */
  collections?: (NavLink & { image: string; eyebrow: string })[];
};

type Cat = Pick<Catalogue, "topCategories" | "collections" | "occasions">;

const col = (title: string, links: NavLink[]): NavColumn[] => (links.length ? [{ title, links }] : []);
const enc = encodeURIComponent;
const categoryLink = (c: Category): NavLink => ({ label: c.label, href: shopPath(c.gender, c.slug) });

export function resolveNav(cat: Cat): NavSection[] {
  const women = cat.topCategories.filter((c) => c.gender === "women");
  // Menswear is a department: every men's category.
  const menCats = cat.topCategories.filter((c) => c.gender === "men");
  // Each collection is listed in the menus chosen for it in the Studio.
  const collections = (menu: CollectionMenu) =>
    cat.collections
      .filter((c) => c.menus.includes(menu))
      .map((c) => ({ label: c.name, href: `/collections/${c.slug}`, image: c.hero, eyebrow: c.eyebrow || "Collection" }));
  const occasions = (base: string) => cat.occasions.map((o) => ({ label: o, href: `${base}?occasion=${enc(o)}` }));

  return [
    {
      label: "Shop",
      href: "/shop",
      columns: col("Categories", [...cat.topCategories.map(categoryLink), { label: "All pieces", href: "/shop" }]),
      collections: collections("shop"),
    },
    { label: "What's New", href: "/whats-new" },
    {
      label: "Womenswear",
      href: shopPath("women"),
      columns: [
        ...col("Categories", [...women.map(categoryLink), { label: "All womenswear", href: shopPath("women") }]),
        ...col("Occasion", occasions(shopPath("women"))),
      ],
      collections: collections("women"),
    },
    ...(menCats.length
      ? [
          {
            label: "Menswear",
            href: shopPath("men"),
            columns: [
              ...col("Categories", [...menCats.map(categoryLink), { label: "All menswear", href: shopPath("men") }]),
              ...col("Occasion", occasions(shopPath("men"))),
            ],
            collections: collections("men"),
          },
        ]
      : []),
    { label: "Weddings", href: "/weddings" },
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

/** Footer groups, two for each side of the letter; Shop lists the live top-level categories. */
export function footerColumns(cat: Pick<Catalogue, "topCategories">): NavColumn[] {
  return [
    ...col("Shop", [...cat.topCategories.map(categoryLink), { label: "What's New", href: "/whats-new" }]),
    {
      title: "House",
      links: [
        { label: "World of Kesari", href: "/world-of-kesari" },
        { label: "Weddings", href: "/weddings" },
        { label: "Collections", href: "/collections" },
      ],
    },
    {
      title: "Help",
      links: [
        { label: "FAQs", href: "/faq" },
        { label: "Size guide", href: "/client-care#sizing" },
        { label: "Policies", href: "/policies" },
      ],
    },
    {
      title: "Contact",
      links: [
        { label: "Book a Private Consultation", href: "/appointments" },
        { label: "Client Care", href: "/client-care" },
      ],
    },
  ];
}
