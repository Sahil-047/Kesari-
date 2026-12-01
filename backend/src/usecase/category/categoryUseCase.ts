import type { Types } from "mongoose";
import CategoryModel from "../../model/category.model.js";
import ProductModel from "../../model/product.model.js";
import CustomError from "../../util/helper/customError.js";

/**
 * Category tree rules. The tree is two levels deep: top-level categories
 * (Lehengas, Menswear) and their subcategories (Sherwanis, Kurta sets).
 */
class CategoryUseCase {
  /**
   * Validates a parent change and makes a subcategory share its parent's
   * department, so navigation never splits a branch across Women/Men.
   */
  async checkParent(body: Record<string, unknown>, id?: string) {
    const parentId = body.parent as string | null | undefined;
    if (!parentId) return;
    if (parentId === id) throw new CustomError("A category cannot sit under itself");

    const parent = await CategoryModel.findById(parentId).select("parent department").lean().exec();
    if (!parent) throw new CustomError("The parent category no longer exists");
    if (parent.parent) throw new CustomError("Subcategories can only sit under a top-level category");
    if (id && (await CategoryModel.exists({ parent: id }))) {
      throw new CustomError("This category has subcategories, so it must stay top-level");
    }
    body.department = parent.department;
  }

  /** Keeps subcategories in the same department when a parent's department changes. */
  async syncChildren(id: string, body: Record<string, unknown>) {
    if (body.department) await CategoryModel.updateMany({ parent: id }, { $set: { department: body.department } }).exec();
  }

  /** Blocks deleting a category that still has subcategories or products. */
  async assertDeletable(id: string) {
    const children = await CategoryModel.countDocuments({ parent: id }).exec();
    if (children) throw CustomError.conflict(`Move or delete its ${children} subcategor${children > 1 ? "ies" : "y"} first`);
    const products = await ProductModel.countDocuments({ category: id }).exec();
    if (products) throw CustomError.conflict(`Move or delete the ${products} product${products > 1 ? "s" : ""} in this category first`);
  }

  /** A category and its subcategories: filtering by Menswear includes Sherwanis. */
  async withChildren(id: string): Promise<(Types.ObjectId | string)[]> {
    const children = await CategoryModel.find({ parent: id }).select("_id").lean().exec();
    return [id, ...children.map((c) => c._id)];
  }
}

export default new CategoryUseCase();
