import type { Types } from "mongoose";
import CategoryModel from "../../model/category.model.js";
import CollectionModel from "../../model/collection.model.js";
import ProductModel from "../../model/product.model.js";
import TermModel from "../../model/term.model.js";
import { TermKindEnum } from "../../util/enum/catalogue.enum.js";
import { ProductStatusEnum } from "../../util/enum/product.enum.js";
import type { IMediaRef } from "../../util/interface/catalogue.interface.js";

type Id = Types.ObjectId | string | undefined | null;
const key = (id: Id) => (id ? String(id) : "");

/** Only what the browser needs from a media reference. */
const media = (m?: IMediaRef | null) =>
  m?.url
    ? { url: m.url, kind: m.kind ?? "image", alt: m.alt ?? "", width: m.width, height: m.height, poster: m.poster }
    : null;

/**
 * The whole published catalogue in one read-optimised payload: categories,
 * terms, collections and active products, with ids resolved to slugs and names.
 * The storefront caches it under the "catalogue" tag; the payload stays small
 * enough for a luxury catalogue (hundreds of pieces, not tens of thousands).
 */
class StorefrontUseCase {
  async catalogue() {
    const [categories, terms, collections, products] = await Promise.all([
      CategoryModel.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean().exec(),
      TermModel.find().sort({ sortOrder: 1, name: 1 }).lean().exec(),
      CollectionModel.find({ isActive: true }).sort({ sortOrder: 1 }).lean().exec(),
      ProductModel.find({ status: ProductStatusEnum.ACTIVE }).sort({ sortOrder: 1, createdAt: -1 }).lean().exec(),
    ]);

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
      categories: visible.map((c) => ({
        slug: c.slug,
        name: c.name,
        parent: categoryById.get(key(c.parent))?.slug ?? null,
        department: c.department,
        description: c.description,
        image: media(c.image),
        garmentTypes: c.garmentTypes ?? [],
        seo: c.seo ?? null,
      })),
      terms: {
        crafts: byKind(TermKindEnum.CRAFT),
        occasions: byKind(TermKindEnum.OCCASION),
        colours: byKind(TermKindEnum.COLOUR),
        fabrics: byKind(TermKindEnum.FABRIC),
      },
      collections: collections.map((c) => ({
        slug: c.slug,
        name: c.name,
        eyebrow: c.eyebrow,
        note: c.note,
        story: c.story,
        hero: media(c.hero),
        heroVideo: media(c.heroVideo),
        craft: termById.get(key(c.craft))?.slug ?? null,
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
          availability: p.availability,
          priceInr: p.priceInr,
          description: p.description,
          details: p.details ?? [],
          media: (p.media ?? []).map(media).filter(Boolean),
          crafts: termSlugs(p.crafts),
          occasions: termSlugs(p.occasions),
          fabrics: termSlugs(p.fabrics),
          colour: termById.get(key(p.colour))?.slug ?? null,
          collection: firstCollection.get(key(p._id)) ?? null,
          priceOptions: p.priceOptions ?? [],
          addOns: p.addOns ?? [],
          sizing: p.sizing,
          isNew: Boolean(p.newArrival),
          seo: p.seo ?? null,
        })),
    };
  }
}

export default new StorefrontUseCase();
