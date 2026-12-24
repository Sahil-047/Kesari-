import { trusted, type FilterQuery } from "mongoose";
import { revalidateStorefront } from "../../lib/storefront/revalidate.js";
import CategoryModel from "../../model/category.model.js";
import CategoryUseCase from "../category/categoryUseCase.js";
import CollectionModel from "../../model/collection.model.js";
import ProductModel from "../../model/product.model.js";
import { CacheTag } from "../../util/enum/catalogue.enum.js";
import { ProductStatusEnum } from "../../util/enum/product.enum.js";
import CustomError from "../../util/helper/customError.js";
import { cursorPaginate } from "../../util/helper/paginate.js";
import { escapeRegex, inList, searchFilter } from "../../util/helper/regex.js";
import { resolveSlug } from "../../util/helper/slug.js";
import { assertUnchanged } from "../../util/helper/unchanged.js";
import type { IProduct } from "../../util/interface/catalogue.interface.js";
import type { IStockHold } from "../../util/interface/house.interface.js";
import type { BulkProductTagsInput, BulkStatusInput, DeleteProductTagInput, ListProductsQuery, ProductInput, RenameProductTagInput } from "../../validator/catalogueSchema.js";

/** Splits a PATCH body into $set and $unset. Availability stores null explicitly to preserve its cleared state. */
function toUpdate(input: Record<string, unknown>) {
  const $set: Record<string, unknown> = {};
  const $unset: Record<string, 1> = {};
  for (const [k, v] of Object.entries(input)) {
    if (v === null && k !== "availability") $unset[k] = 1;
    else if (v !== undefined) $set[k] = v;
  }
  return { $set, $unset };
}

type StockRow = { size: string; quantity: number };

/** Current stock with the sent rows applied by size (sizes not there yet are added). */
function mergeStock(current: StockRow[], sent: StockRow[]): StockRow[] {
  const bySize = new Map(sent.map((r) => [r.size, r.quantity]));
  const merged = current.map((r) => ({ size: r.size, quantity: bySize.get(r.size) ?? r.quantity }));
  return [...merged, ...sent.filter((r) => !current.some((c) => c.size === r.size))];
}

type Stocked = { name: string; sizing?: { stock?: { size: string; quantity: number }[] } };

/** Why `quantity` pieces of this size can't come out of stock, or null when they can. */
export function stockShortage({ name, sizing }: Stocked, size: string, quantity: number): string | null {
  const row = sizing?.stock?.find((r) => r.size === size);
  if (!row) return `${name} is not made in size ${size}.`;
  if (row.quantity <= 0) return `${name} in size ${size} is out of stock.`;
  if (quantity > row.quantity) return `Only ${row.quantity} of ${name} in size ${size} ${row.quantity === 1 ? "is" : "are"} left.`;
  return null;
}

type Priced = { name?: string; status?: string; priceInr?: number; priceOptions?: { priceInr: number }[] };

/** Why this product cannot be on the site yet, or null. Without a price the shop shows ₹0 and takes ₹0 orders. */
function missingPrice({ status, priceInr, priceOptions }: Priced) {
  if (status !== ProductStatusEnum.ACTIVE) return null;
  if (!(Number(priceInr) > 0)) return "Set a price before making this product active";
  if (priceOptions?.some((o) => !(Number(o.priceInr) > 0))) return "Give every price option a price before making this product active";
  return null;
}

/** Products: always created under a category from the master list. */
class ProductUseCase {
  private async getOrThrow(id: string) {
    const product = await ProductModel.findById(id).exec();
    if (!product) throw CustomError.notFound("Product");
    return product;
  }

  private async assertCategory(id: string | undefined) {
    if (id && !(await CategoryModel.exists({ _id: id }))) {
      throw new CustomError("Choose a category from the master list");
    }
  }

  async list(query: ListProductsQuery) {
    const tags = [...(query.tags ?? []), ...(query.tag ? [query.tag] : [])];
    const price = {
      ...(query.minPrice !== undefined && { $gte: query.minPrice }),
      ...(query.maxPrice !== undefined && { $lte: query.maxPrice }),
    };
    // Every word must appear somewhere, so "red lehenga" finds a lehenga tagged red.
    const words = query.search?.split(/\s+/).filter(Boolean) ?? [];
    const filter: FilterQuery<IProduct> = {
      ...(query.status && { status: query.status }),
      // A top-level category includes its subcategories.
      ...(query.category && { category: inList(await CategoryUseCase.withChildren(query.category)) }),
      ...(query.availability && { availability: query.availability }),
      ...(tags.length > 0 && { tags: trusted({ $all: tags }) }),
      ...(query.newArrival !== undefined && { newArrival: query.newArrival }),
      ...(Object.keys(price).length > 0 && { priceInr: trusted(price) }),
      ...(words.length > 0 && { $and: words.map((word) => searchFilter(["name", "code", "slug", "tags"], word)) }),
    };
    return cursorPaginate(ProductModel, {
      filter,
      limit: query.limit,
      after: query.after,
      before: query.before,
      populate: { path: "category", select: "name slug" },
    });
  }

  async tagSuggestions(query = "") {
    const prefix = { tags: { $regex: `^${escapeRegex(query)}` } };
    const rows = await ProductModel.aggregate<{ _id: string }>([
      ...(query ? [{ $match: prefix }] : []),
      { $unwind: "$tags" },
      ...(query ? [{ $match: prefix }] : []),
      { $group: { _id: "$tags" } },
      { $sort: { _id: 1 } },
      { $limit: 20 },
    ]).exec();
    return { tags: rows.map((row) => row._id) };
  }

  /** Every tag in use with how many products carry it, A to Z. */
  async listTags() {
    return ProductModel.aggregate<{ name: string; products: number }>([
      { $unwind: "$tags" },
      { $group: { _id: "$tags", products: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, name: "$_id", products: 1 } },
    ]).exec();
  }

  /** Renames a tag on every product. Renaming to a tag that already exists merges the two. */
  async renameTag({ from, to }: RenameProductTagInput) {
    if (from === to) return { updated: 0 };
    const keep = { $filter: { input: "$tags", cond: { $not: [{ $in: ["$$this", { $literal: [from, to] }] }] } } };
    const result = await ProductModel.updateMany({ tags: from }, [
      { $set: { tags: { $concatArrays: [keep, { $literal: [to] }] } } },
    ]).exec();
    return { updated: result.modifiedCount };
  }

  async deleteTag({ tag }: DeleteProductTagInput) {
    const result = await ProductModel.updateMany({ tags: tag }, { $pull: { tags: tag } }).exec();
    return { updated: result.modifiedCount };
  }

  get(id: string) {
    return this.getOrThrow(id);
  }

  async create(input: ProductInput) {
    await this.assertCategory(input.category);
    const unpriced = missingPrice(input);
    if (unpriced) throw new CustomError(unpriced);
    const slug = await resolveSlug(ProductModel, { explicit: input.slug, source: input.name ?? "" });
    const created = await ProductModel.create({ ...input, slug, tags: [...new Set(input.tags)] });
    revalidateStorefront(CacheTag.CATALOGUE);
    return created;
  }

  async update(id: string, input: ProductInput, baseVersion?: string) {
    const product = await this.getOrThrow(id);
    assertUnchanged(baseVersion, product.updatedAt, "product");
    await this.assertCategory(input.category);
    const unpriced = missingPrice({
      status: input.status ?? product.status,
      priceInr: input.priceInr ?? product.priceInr,
      priceOptions: input.priceOptions ?? product.priceOptions,
    });
    if (unpriced) throw new CustomError(unpriced);
    if (input.slug && input.slug !== product.slug) {
      input.slug = await resolveSlug(ProductModel, { explicit: input.slug, source: product.name, excludeId: id });
    }
    const tags = input.tags === undefined ? undefined : [...new Set(input.tags)];
    // Stock rows sent set those sizes only; the others keep their count, which shop orders may have changed.
    const sizing = input.sizing && {
      ...input.sizing,
      stock: mergeStock((product.sizing?.stock ?? []).map(({ size, quantity }) => ({ size, quantity })), input.sizing.stock ?? []),
    };
    const updated = await ProductModel.findByIdAndUpdate(id, toUpdate({ ...input, tags, sizing }), {
      new: true,
      runValidators: true,
    }).exec();
    revalidateStorefront(CacheTag.CATALOGUE);
    return updated;
  }

  /** Copies a product as a draft, Shopify-style, for quick variations. */
  async duplicate(id: string) {
    const source = (await this.getOrThrow(id)).toObject() as unknown as Record<string, unknown>;
    delete source.id;
    delete source._id;
    delete source.code;
    delete source.createdAt;
    delete source.updatedAt;
    const name = `${String(source.name)} (copy)`;
    const slug = await resolveSlug(ProductModel, { source: name });
    return ProductModel.create({ ...source, name, slug, status: ProductStatusEnum.DRAFT });
  }

  async bulkStatus({ ids, status }: BulkStatusInput) {
    if (status === ProductStatusEnum.ACTIVE) {
      const selected = await ProductModel.find({ _id: inList(ids) }).select("name status priceInr priceOptions").lean().exec();
      const unpriced = selected.filter((p) => missingPrice({ ...p, status })).map((p) => p.name);
      if (unpriced.length) {
        const shown = unpriced.slice(0, 3).join(", ") + (unpriced.length > 3 ? ` and ${unpriced.length - 3} more` : "");
        const many = unpriced.length > 1;
        throw new CustomError(`${shown} ${many ? "have" : "has"} no price. Set a price before making ${many ? "them" : "it"} active.`);
      }
    }
    const result = await ProductModel.updateMany({ _id: inList(ids) }, { $set: { status } }).exec();
    revalidateStorefront(CacheTag.CATALOGUE);
    return { updated: result.modifiedCount };
  }

  async bulkTags({ ids, operation, tags }: BulkProductTagsInput) {
    const uniqueIds = [...new Set(ids.map((id) => id.toLowerCase()))];
    const uniqueTags = [...new Set(tags)];
    const selected = { _id: inList(uniqueIds) };
    const adding = operation === "add";
    const membership = adding ? trusted({ $not: { $all: uniqueTags } }) : inList(uniqueTags);
    const update = adding
      ? { $addToSet: { tags: { $each: uniqueTags } } }
      : { $pull: { tags: { $in: uniqueTags } } };

    const matched = await ProductModel.countDocuments(selected).exec();
    const result = await ProductModel.updateMany({ ...selected, tags: membership }, update).exec();
    return { requested: uniqueIds.length, matched, changed: result.modifiedCount };
  }

  async remove(id: string) {
    await this.getOrThrow(id);
    await Promise.all([
      ProductModel.findByIdAndDelete(id).exec(),
      CollectionModel.updateMany({}, { $pull: { products: id, looks: { product: id } } }).exec(),
    ]);
    revalidateStorefront(CacheTag.CATALOGUE);
  }

  /** These ids, each once and in order, keeping only products that still exist. */
  async existingIds(ids: string[]) {
    const unique = [...new Set(ids.map(String))];
    const found = await ProductModel.find({ _id: inList(unique) }).select("_id").lean().exec();
    const exists = new Set(found.map((p) => String(p._id)));
    return unique.filter((id) => exists.has(id));
  }

  /**
   * Adds products to the end of a collection with $addToSet, so products someone
   * else added meanwhile stay (the Studio used to send back the whole list).
   */
  async addToCollection(collectionId: string, ids: string[]) {
    const collection = await CollectionModel.findById(collectionId).select("products").lean().exec();
    if (!collection) throw CustomError.notFound("Collection");
    const valid = await this.existingIds(ids);
    const inIt = new Set((collection.products ?? []).map(String));
    const fresh = valid.filter((id) => !inIt.has(id));
    if (fresh.length) {
      await CollectionModel.updateOne({ _id: collectionId }, { $addToSet: { products: { $each: fresh } } }).exec();
      revalidateStorefront(CacheTag.CATALOGUE);
    }
    return { added: fresh.length, already: valid.length - fresh.length, missing: new Set(ids).size - valid.length };
  }

  /**
   * Takes pieces out of stock for an order, all or nothing. Each size comes out in one
   * conditional update, so two people can't both buy the last piece. Stock moves leave
   * updatedAt alone, so an editor open on the product isn't told someone else saved it.
   */
  async takeStock(holds: IStockHold[]) {
    const taken: IStockHold[] = [];
    for (const hold of holds) {
      const { modifiedCount } = await ProductModel.updateOne(
        { _id: hold.product, "sizing.stock": trusted({ $elemMatch: { size: hold.size, quantity: { $gte: hold.quantity } } }) },
        { $inc: { "sizing.stock.$.quantity": -hold.quantity } },
        { timestamps: false },
      ).exec();
      if (modifiedCount !== 1) {
        await this.returnStock(taken);
        const product = await ProductModel.findById(hold.product).select("name sizing").lean().exec();
        throw new CustomError(
          product
            ? (stockShortage(product, hold.size, hold.quantity) ?? `${product.name} in size ${hold.size} has just sold out.`)
            : "A piece in this order is no longer in the catalogue.",
        );
      }
      taken.push(hold);
    }
    if (taken.length) revalidateStorefront(CacheTag.CATALOGUE);
  }

  /** Puts an order's pieces back into stock (cancelled or deleted). Sizes or products removed since are skipped. */
  async returnStock(holds: IStockHold[]) {
    for (const hold of holds) {
      await ProductModel.updateOne(
        { _id: hold.product, "sizing.stock.size": hold.size },
        { $inc: { "sizing.stock.$.quantity": hold.quantity } },
        { timestamps: false },
      ).exec();
    }
    if (holds.length) revalidateStorefront(CacheTag.CATALOGUE);
  }

  /** Active products for these slugs; used to price order requests. */
  findActiveBySlugs(slugs: string[]) {
    return ProductModel.find({ slug: inList(slugs), status: ProductStatusEnum.ACTIVE }).exec();
  }
}

export default new ProductUseCase();
