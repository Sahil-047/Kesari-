import type { Types } from "mongoose";
import CategoryModel from "../../model/category.model.js";
import CollectionModel from "../../model/collection.model.js";
import MediaModel from "../../model/media.model.js";
import ProductModel from "../../model/product.model.js";
import TermModel from "../../model/term.model.js";
import { COLLECTION_MENUS, TermKindEnum } from "../../util/enum/catalogue.enum.js";
import { AvailabilityEnum, ProductStatusEnum } from "../../util/enum/product.enum.js";
import type { IMediaRef } from "../../util/interface/catalogue.interface.js";
import { salePriceOf } from "../../util/helper/salePrice.js";
import ShopFilterUseCase from "../product/shopFilterUseCase.js";

type Id = Types.ObjectId | string | undefined | null;
const key = (id: Id) => (id ? String(id) : "");

/** Only what the browser needs from a media reference. */
const media = (m?: IMediaRef | null) =>
  m?.url
    ? { url: m.url, kind: m.kind ?? "image", alt: m.alt ?? "", width: m.width, height: m.height, poster: m.poster, crop: m.crop }
    : null;

/**
 * The whole published catalogue in one read-optimised payload: categories,
 * terms, collections and active products, with ids resolved to slugs and names.
 * The storefront caches it under the "catalogue" tag; the payload stays small
 * enough for a luxury catalogue (hundreds of pieces, not tens of thousands).
 */
class StorefrontUseCase {
  async catalogue() {
    const [categories, terms, collections, products, library, { filters }] = await Promise.all([
      CategoryModel.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean().exec(),
      TermModel.find().sort({ sortOrder: 1, name: 1 }).lean().exec(),
      CollectionModel.find({ isActive: true }).sort({ sortOrder: 1 }).lean().exec(),
      ProductModel.find({ status: ProductStatusEnum.ACTIVE }).sort({ sortOrder: 1, createdAt: -1 }).lean().exec(),
      MediaModel.collection.find({ kind: { $in: ["image", "video"] } }, { projection: { key: 1, url: 1, sourcePath: 1 } }).sort({ createdAt: 1 }).toArray(),
      ShopFilterUseCase.get(),
    ]);
    // Tags are the house's own notes: only those chosen as filters leave the Studio.
    const filterable = new Set(filters.flatMap((f) => f.tags));

    /**
     * Camera frame → library URL ("dsc06377" → S3 copy). The storefront shows a
     * /images/…DSC06377.jpg reference in CMS sections from the library copy,
     * so one photo is served from one place in every environment.
     */
    const frames: Record<string, string> = {};
    for (const m of library as unknown as { key: string; url: string; sourcePath?: string }[]) {
      if (m.key.startsWith("site:")) continue;
      // Imported storefront files also answer to their original path ("/images/hero-wedding.jpg").
      if (m.sourcePath && !frames[m.sourcePath]) frames[m.sourcePath] = m.url;
      const f = m.url.toLowerCase().match(/(dsc\d{4,})\.(?:jpe?g|png|webp|avif)$/)?.[1];
      if (f && !frames[f]) frames[f] = m.url;
    }

    // A subcategory is only shown while its parent is active too.
    const activeIds = new Set(categories.map((c) => key(c._id)));
    const visible = categories.filter((c) => !c.parent || activeIds.has(key(c.parent)));
    const categoryById = new Map(visible.map((c) => [key(c._id), c]));
    const termById = new Map(terms.map((t) => [key(t._id), t]));
    const productById = new Map(products.map((p) => [key(p._id), p]));
    const termSlugs = (ids: Id[] = []) => ids.map((id) => termById.get(key(id))?.slug).filter(Boolean) as string[];
    const firstCollection = new Map<string, string>();
    for (const c of collections) for (const p of c.products ?? []) if (!firstCollection.has(key(p))) firstCollection.set(key(p), c.slug);

    const byKind = (kind: TermKindEnum) =>
      terms
        .filter((t) => t.kind === kind)
        .map((t) => ({ slug: t.slug, name: t.name, line: t.line ?? "", story: t.story ?? "", image: media(t.image), swatch: t.swatch }));

    return {
      frames,
      filters: filters.map(({ name, tags }) => ({ name, tags })),
      categories: visible.map((c) => ({
        slug: c.slug,
        name: c.name,
        parent: categoryById.get(key(c.parent))?.slug ?? null,
        department: c.department,
        description: c.description,
        image: media(c.image),
        video: media(c.video),
        videoFocus: c.videoFocus ?? "middle",
        seo: c.seo ?? null,
      })),
      terms: {
        crafts: byKind(TermKindEnum.CRAFT),
        occasions: byKind(TermKindEnum.OCCASION),
        colours: byKind(TermKindEnum.COLOUR),
        fabrics: byKind(TermKindEnum.FABRIC),
      },
      collections: collections.map((c) => ({
        // Names its page: /pages/collection-{id}.
        id: key(c._id),
        slug: c.slug,
        name: c.name,
        eyebrow: c.eyebrow,
        note: c.note,
        story: c.story,
        hero: media(c.hero),
        heroVideo: media(c.heroVideo),
        craft: termById.get(key(c.craft))?.slug ?? null,
        // One saved before menus could be chosen is in all of them.
        menus: c.menus ?? COLLECTION_MENUS,
        inNavbar: Boolean(c.inNavbar),
        looks: (c.looks ?? []).map((l) => ({
          image: media(l.image),
          product: productById.get(key(l.product))?.slug ?? null,
          caption: l.caption ?? "",
        })),
        products: (c.products ?? []).map((id) => productById.get(key(id))?.slug).filter(Boolean),
        seo: c.seo ?? null,
      })),
      products: products
        .filter((p) => categoryById.has(key(p.category)))
        .map((p) => ({
          code: p.code ?? "",
          slug: p.slug,
          name: p.name,
          category: categoryById.get(key(p.category))!.slug,
          garmentType: p.garmentType,
          availability: p.availability === undefined ? AvailabilityEnum.MADE_TO_ORDER : p.availability,
          priceInr: p.priceInr,
          // 0 unless it is on sale, so a sale price being prepared stays in the Studio.
          salePriceInr: salePriceOf(p.onSale, p),
          description: p.description,
          craftsmanship: p.craftsmanship ?? "",
          details: p.details ?? [],
          media: (p.media ?? []).map(media).filter(Boolean),
          crafts: termSlugs(p.crafts),
          occasions: termSlugs(p.occasions),
          fabrics: termSlugs(p.fabrics),
          filterTags: (p.tags ?? []).filter((t) => filterable.has(t)),
          colour: termById.get(key(p.colour))?.slug ?? null,
          collection: firstCollection.get(key(p._id)) ?? null,
          priceOptions: (p.priceOptions ?? []).map((o) => ({ label: o.label, priceInr: o.priceInr, salePriceInr: salePriceOf(p.onSale, o) })),
          addOns: p.addOns ?? [],
          sizing: p.sizing,
          isNew: Boolean(p.newArrival),
          seo: p.seo ?? null,
        })),
    };
  }
}

export default new StorefrontUseCase();
