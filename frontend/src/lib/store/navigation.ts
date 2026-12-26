import { shopPath, type Catalogue, type Category, type Collection, type CollectionMenu } from "./catalogue";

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
const categoryLink = (c: Category): NavLink => ({ label: c.label, href: shopPath(c.gender, c.slug) });

export function resolveNav(cat: Cat): NavSection[] {
  const women = cat.topCategories.filter((c) => c.gender === "women");
  // Menswear is a department: every men's category.
  const menCats = cat.topCategories.filter((c) => c.gender === "men");
  // Each collection is listed in the menus chosen for it in the Studio.
  const inMenu = (menu: CollectionMenu) => cat.collections.filter((c) => c.menus.includes(menu));
  const collections = (menu: CollectionMenu) => col("Collections", inMenu(menu).map((c) => ({ label: c.name, href: `/collections/${c.slug}` })));
  const occasions = (base: string) => cat.occasions.map((o) => ({ label: o, href: `${base}?occasion=${enc(o)}` }));

  // Feature panels show real catalogue records: a collection, a piece.
  const collectionFeature = (c: Collection | undefined) =>
    c?.hero ? { image: c.hero, eyebrow: c.eyebrow || "Collection", title: c.name, href: `/collections/${c.slug}` } : undefined;
  const pieceFeature = (p: Catalogue["pieces"][number] | undefined, eyebrow: string) =>
    p && p.images[0] ? { image: p.images[0], eyebrow, title: p.name, href: `/product/${p.slug}` } : undefined;
  const bridal = cat.where((p) => p.occasions.includes("Bridal"));

  return [
    {
      label: "Shop",
      href: "/shop",
      columns: [
        ...col("Categories", [...cat.topCategories.map(categoryLink), { label: "All pieces", href: "/shop" }]),
        ...collections("shop"),
      ],
      feature: collectionFeature(inMenu("shop")[0]),
    },
    { label: "What's New", href: "/whats-new" },
    {
      label: "Womenswear",
      href: shopPath("women"),
      columns: [
        ...col("Categories", [...women.map(categoryLink), { label: "All womenswear", href: shopPath("women") }]),
        ...col("Occasion", occasions(shopPath("women"))),
        ...collections("women"),
      ],
      feature: collectionFeature(inMenu("women").at(-1)),
    },
    ...(menCats.length
      ? [
          {
            label: "Menswear",
            href: shopPath("men"),
            columns: [
              ...col("Categories", [...menCats.map(categoryLink), { label: "All menswear", href: shopPath("men") }]),
              ...col("Occasion", occasions(shopPath("men"))),
              ...collections("men"),
            ],
            feature: collectionFeature(inMenu("men")[0]),
          },
        ]
      : []),
    {
      label: "Weddings",
      href: "/weddings",
      columns: [
        {
          title: "For the wedding",
          links: [
            { label: "Bride and groom", href: "/weddings" },
            { label: "How it works", href: "/weddings#journey" },
            { label: "Book for the bride", href: "/appointments?occasion=Bridal" },
            { label: "Book for the groom", href: "/appointments?occasion=Groom" },
          ],
        },
        ...collections("weddings"),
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
