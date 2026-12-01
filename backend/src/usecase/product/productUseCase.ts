import type { FilterQuery } from "mongoose";
import { revalidateStorefront } from "../../lib/storefront/revalidate.js";
import CategoryModel from "../../model/category.model.js";
import CategoryUseCase from "../category/categoryUseCase.js";
import CollectionModel from "../../model/collection.model.js";
import ProductModel from "../../model/product.model.js";
import { CacheTag } from "../../util/enum/catalogue.enum.js";
import { ProductStatusEnum } from "../../util/enum/product.enum.js";
import CustomError from "../../util/helper/customError.js";
import { cursorPaginate } from "../../util/helper/paginate.js";
import { inList, searchFilter } from "../../util/helper/regex.js";
import { resolveSlug } from "../../util/helper/slug.js";
import type { IProduct } from "../../util/interface/catalogue.interface.js";
import type { BulkStatusInput, ListProductsQuery, ProductInput } from "../../validator/catalogueSchema.js";

/** Splits a PATCH body into $set and $unset (null clears an optional field). */
function toUpdate(input: Record<string, unknown>) {
  const $set: Record<string, unknown> = {};
  const $unset: Record<string, 1> = {};
  for (const [k, v] of Object.entries(input)) {
    if (v === null) $unset[k] = 1;
    else if (v !== undefined) $set[k] = v;
  }
  return { $set, $unset };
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
    const filter: FilterQuery<IProduct> = {
      ...(query.status && { status: query.status }),
      // A top-level category includes its subcategories.
      ...(query.category && { category: inList(await CategoryUseCase.withChildren(query.category)) }),
      ...(query.availability && { availability: query.availability }),
      ...(query.search && searchFilter(["name", "code", "slug"], query.search)),
    };
    return cursorPaginate(ProductModel, {
      filter,
      limit: query.limit,
      after: query.after,
      before: query.before,
      populate: { path: "category", select: "name slug" },
    });
  }

  get(id: string) {
    return this.getOrThrow(id);
  }

  async create(input: ProductInput) {
    await this.assertCategory(input.category);
    const slug = await resolveSlug(ProductModel, { explicit: input.slug, source: input.name ?? "" });
    const created = await ProductModel.create({ ...input, slug });
    revalidateStorefront(CacheTag.CATALOGUE);
    return created;
  }

  async update(id: string, input: ProductInput) {
    const product = await this.getOrThrow(id);
    await this.assertCategory(input.category);
    if (input.slug && input.slug !== product.slug) {
      input.slug = await resolveSlug(ProductModel, { explicit: input.slug, source: product.name, excludeId: id });
    }
    const updated = await ProductModel.findByIdAndUpdate(id, toUpdate(input), {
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
    const result = await ProductModel.updateMany({ _id: inList(ids) }, { $set: { status } }).exec();
    revalidateStorefront(CacheTag.CATALOGUE);
    return { updated: result.modifiedCount };
  }

  async remove(id: string) {
    await this.getOrThrow(id);
    await Promise.all([
      ProductModel.findByIdAndDelete(id).exec(),
      CollectionModel.updateMany({}, { $pull: { products: id, looks: { product: id } } }).exec(),
    ]);
    revalidateStorefront(CacheTag.CATALOGUE);
  }

  /** Active products for these slugs; used to price order requests. */
  findActiveBySlugs(slugs: string[]) {
    return ProductModel.find({ slug: inList(slugs), status: ProductStatusEnum.ACTIVE }).exec();
  }
}

export default new ProductUseCase();
