import type { LinkColumn } from "@/lib/cms/sections";
import { withCrop } from "@/lib/crop";
import { shopPath, type Catalogue, type Category, type CollectionMenu, type Department } from "./catalogue";
import { whatsappLink, type SiteSettings } from "./site";

/**
 * The menus and the footer's links, as set in the Studio (Navbar, footer and
 * fonts). A list can fill itself from the catalogue, so its categories,
 * collections and occasions always follow what the Studio has.
 */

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

/** The part of a list the catalogue fills in. */
function autoLinks(list: string, cat: Cat, contact: SiteSettings["contact"]): NavLink[] {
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
    case "contact": {
      const whatsapp = whatsappLink(contact.whatsapp, "Hello Kesari");
      return [
        ...(whatsapp ? [{ label: "WhatsApp", href: whatsapp }] : []),
        ...(contact.phone ? [{ label: contact.phone, href: `tel:${contact.phone.replace(/[^\d+]/g, "")}` }] : []),
        ...(contact.email ? [{ label: contact.email, href: `mailto:${contact.email}` }] : []),
        ...(contact.instagram ? [{ label: "Instagram", href: contact.instagram }] : []),
      ];
    }
    default:
      return [];
  }
}

/** A column's links in order. The contact details follow the links added by hand; every other list comes before them. */
function fill(columns: LinkColumn[], cat: Cat, contact: SiteSettings["contact"]) {
  return columns
    .map(({ title, list, links }) => {
      const own = links.filter((l) => l.label.trim() && safeHref(l.href)).map((l) => ({ label: l.label, href: safeHref(l.href) }));
      const auto = autoLinks(list, cat, contact);
      return { title, auto: Boolean(list), links: list === "contact" ? [...own, ...auto] : [...auto, ...own] };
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
  return site.navbar.menus
    .filter((m) => !(m.columns.some((c) => empty(c.list)) && m.columns.every((c) => empty(c.list) || c.list.startsWith("occasions"))))
    .map((m) => {
      const own = m.photos === "own";
      return {
        id: m.id,
        label: m.label,
        href: safeHref(m.href) || "/",
        columns: fill(m.columns, cat, site.contact),
        collections: Boolean(m.photos) && !own,
        phoneLink: m.phoneLink,
        photos: own
          ? m.images.filter((p) => p.image?.url).map((p) => ({ label: p.label, href: safeHref(p.href) || "/shop", image: withCrop(p.image!.url, p.image!.crop), eyebrow: "" }))
          : m.photos
            ? cat.collections
                .filter((c) => c.menus.includes(m.photos as CollectionMenu))
                .map((c) => ({ label: c.name, href: `/collections/${c.slug}`, image: c.hero, eyebrow: c.eyebrow || "Collection" }))
            : [],
      };
    });
}

/** The footer's groups of links; one with nothing in it is left out. */
export const footerColumns = (cat: Cat, site: SiteSettings) => fill(site.footer.columns, cat, site.contact);
