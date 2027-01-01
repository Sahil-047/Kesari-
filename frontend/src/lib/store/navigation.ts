import type { LinkColumn } from "@/lib/cms/sections";
import { unbroken, whatsappLabel } from "@/lib/contact";
import { withCrop } from "@/lib/crop";
import { shopPath, type Catalogue, type Category, type CollectionMenu, type Department } from "./catalogue";
import { whatsappLink, type SiteSettings } from "./site";

/**
 * The menus and the footer's links, as set in the Studio (Navbar, footer and
 * fonts). A list can fill itself from the catalogue, so its categories,
 * collections and occasions always follow what the Studio has.
 */

/** Without an address it is only words, like the opening hours. */
export type NavLink = { label: string; href: string };
export type NavColumn = {
  title: string;
  links: NavLink[];
  /** The catalogue or the contact details fill it, so it can be long. */
  auto?: boolean;
};
export type NavSection = {
  id: string;
  label: string;
  href: string;
  columns: NavColumn[];
  /** Photos in the dropdown on a computer; the phone menu lists the collections among them as links. */
  photos: (NavLink & { image: string; eyebrow: string })[];
  /** Whether the photos are collections. */
  collections: boolean;
  /** Only a link in the phone menu. */
  phoneLink: boolean;
};

type Cat = Pick<Catalogue, "topCategories" | "collections" | "occasions">;

const categoryLink = (c: Category): NavLink => ({ label: c.label, href: shopPath(c.gender, c.slug) });

/** The WhatsApp number as a link; in the footer it stands as just the number. */
const whatsappEntry = (number: string, bare = false): NavLink[] => {
  const href = whatsappLink(number, "Hello Kesari");
  return href ? [{ label: bare ? whatsappLabel(number) : `WhatsApp ${whatsappLabel(number)}`, href }] : [];
};
/** The address on a map. */
export const mapLink = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.replace(/\s+/g, " "))}`;
export const telLink = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

/** The part of a list that fills itself. */
function autoLinks(list: string, cat: Cat, contact: SiteSettings["contact"], bareWhatsApp = false): NavLink[] {
  const department: Department | null = list.endsWith("women") ? "women" : list.endsWith("men") ? "men" : null;
  switch (list) {
    case "categories":
      return cat.topCategories.map(categoryLink);
    case "women":
    case "men":
      return cat.topCategories.filter((c) => c.gender === department).map(categoryLink);
    case "collections":
      return cat.collections.map((c) => ({ label: c.name, href: `/collections/${c.slug}` }));
    case "occasions-women":
    case "occasions-men":
      return cat.occasions.map((o) => ({ label: o, href: `${shopPath(department!)}?occasion=${encodeURIComponent(o)}` }));
    case "whatsapp":
      return whatsappEntry(contact.whatsapp, bareWhatsApp);
    case "contact":
      return [
        ...whatsappEntry(contact.whatsapp, bareWhatsApp),
        ...(contact.phone ? [{ label: unbroken(contact.phone), href: telLink(contact.phone) }] : []),
        ...(contact.email ? [{ label: contact.email, href: `mailto:${contact.email}` }] : []),
        ...(contact.address ? [{ label: contact.address, href: mapLink(contact.address) }] : []),
        ...(contact.hours ? [{ label: contact.hours, href: "" }] : []),
      ];
    default:
      return [];
  }
}

const CONTACT_LISTS = ["contact", "whatsapp"];
/** A column's links in order. The contact details follow the links added by hand; every other list comes before them. */
function fill(columns: LinkColumn[], cat: Cat, contact: SiteSettings["contact"], bareWhatsApp = false) {
  return columns
    .map(({ title, list, links }) => {
      const own = links.filter((l) => l.label.trim() && safeHref(l.href)).map((l) => ({ label: l.label, href: safeHref(l.href) }));
      const auto = autoLinks(list, cat, contact, bareWhatsApp);
      return { title, auto: Boolean(list) && list !== "whatsapp", links: CONTACT_LISTS.includes(list) ? [...own, ...auto] : [...auto, ...own] };
    })
    .filter((c) => c.links.length > 0);
}

/** A page of the site, or a web, email or phone address. Anything else is left out. */
export const safeHref = (href: string) => (/^(\/(?![/\\])|#|https?:\/\/|mailto:|tel:)/i.test(href.trim()) ? href.trim() : "");
/** Another website opens in a tab of its own. */
export const outside = (href: string) => (/^https?:/i.test(href) ? { target: "_blank", rel: "noreferrer" } : {});

export function resolveNav(cat: Cat, site: SiteSettings): NavSection[] {
  // A department's menu waits until the department has a category.
  const empty = (list: string) => (list === "women" || list === "men") && !cat.topCategories.some((c) => c.gender === list);
  const menus: NavSection[] = site.navbar.menus
    // The Collections menu waits until there is a collection.
    .filter((m) => cat.collections.length || m.href !== "/collections")
    .filter((m) => !(m.columns.some((c) => empty(c.list)) && m.columns.every((c) => empty(c.list) || c.list.startsWith("occasions"))))
    .map((m) => {
      const own = m.photos === "own";
      return {
        id: m.id,
        label: m.label,
        href: safeHref(m.href) || "/",
        // A dropdown has room for the numbers and the email; the address and the hours are in the footer.
        columns: fill(m.columns, cat, { ...site.contact, address: "", hours: "" }),
        collections: Boolean(m.photos) && !own,
        phoneLink: m.phoneLink,
        photos: own
          ? m.images.filter((p) => p.image?.url).map((p) => ({ label: p.label, href: safeHref(p.href) || "/shop", image: withCrop(p.image!.url, p.image!.crop), eyebrow: "" }))
          : m.photos
            ? cat.collections
                .filter((c) => m.photos === "all" || c.menus.includes(m.photos as CollectionMenu))
                .map((c) => ({ label: c.name, href: `/collections/${c.slug}`, image: c.hero, eyebrow: c.eyebrow || "Collection" }))
            : [],
      };
    });
  // A collection with a link of its own, like a sale, stands after the Collections menu.
  const own = cat.collections
    .filter((c) => c.inNavbar && !menus.some((m) => m.href === `/collections/${c.slug}`))
    .map((c): NavSection => ({ id: `collection-${c.slug}`, label: c.name, href: `/collections/${c.slug}`, columns: [], photos: [], collections: false, phoneLink: true }));
  const at = menus.findIndex((m) => m.href === "/collections");
  return at < 0 ? [...menus, ...own] : [...menus.slice(0, at + 1), ...own, ...menus.slice(at + 1)];
}

/** The footer's groups of links; one with nothing in it is left out. The WhatsApp number stands in one place only. */
export function footerColumns(cat: Cat, site: SiteSettings) {
  const apart = site.footer.columns.some((c) => c.list === "whatsapp");
  return site.footer.columns.flatMap((c) => fill([c], cat, apart && c.list === "contact" ? { ...site.contact, whatsapp: "" } : site.contact, true));
}
