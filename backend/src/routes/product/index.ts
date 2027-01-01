import { Router, type RequestHandler } from "express";
import { crudRouter } from "../../lib/crud/crudRouter.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { publicCache } from "../../middleware/publicCache.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import CategoryModel from "../../model/category.model.js";
import CollectionModel from "../../model/collection.model.js";
import PageModel from "../../model/page.model.js";
import ProductModel from "../../model/product.model.js";
import TermModel from "../../model/term.model.js";
import CategoryUseCase from "../../usecase/category/categoryUseCase.js";
import ProductUseCase from "../../usecase/product/productUseCase.js";
import ShopFilterUseCase from "../../usecase/product/shopFilterUseCase.js";
import StorefrontUseCase from "../../usecase/storefront/storefrontUseCase.js";
import { CacheTag } from "../../util/enum/catalogue.enum.js";
import { PayloadType } from "../../util/enum/common.enum.js";
import { collectionPage } from "../../util/enum/page.enum.js";
import { ModulesEnum } from "../../util/enum/modules.enum.js";
import { PermissionEnum } from "../../util/enum/permission.enum.js";
import { bodyOf, paramOf, queryOf } from "../../util/helper/request.js";
import { sendCreated, sendCursorPage, sendNoContent, sendSuccess } from "../../util/helper/response.js";
import { baseVersionOf } from "../../util/helper/unchanged.js";
import {
  bulkProductTagsSchema,
  deleteProductTagSchema,
  renameProductTagSchema,
  bulkStatusSchema,
  categorySchemas,
  collectionProductsSchema,
  collectionSchemas,
  listProductsSchema,
  productTagSuggestionsSchema,
  productSchemas,
  shopFiltersSchema,
  termKindQuery,
  termSchemas,
  type BulkProductTagsInput,
  type DeleteProductTagInput,
  type RenameProductTagInput,
  type BulkStatusInput,
  type CollectionProductsInput,
  type ListProductsQuery,
  type ProductInput,
  type ProductTagSuggestionsQuery,
  type ShopFiltersInput,
} from "../../validator/catalogueSchema.js";
import { idParams } from "../../validator/commonSchema.js";

const MODULE = ModulesEnum.CATALOGUE;
const can = (p: PermissionEnum) => [authenticate, authorize(MODULE, p)];
const byId = validateRequest({ schema: idParams, type: PayloadType.PARAMS });
const wrap =
  (fn: RequestHandler): RequestHandler =>
  async (req, res, next) => {
    try {
      await fn(req, res, next);
    } catch (error) {
      next(error);
    }
  };

/**
 * The catalogue master tree, mounted at /api:
 *   categories → products (each under one category) → media refs,
 *   with terms (crafts, occasions, colours, fabrics) and collections alongside.
 * Public reads come from one cached /storefront/catalogue payload.
 */
const router = Router();

/* --------------------------------------------------------------- public */

router.get(
  "/storefront/catalogue",
  publicCache(),
  wrap(async (_req, res) => sendSuccess(res, await StorefrontUseCase.catalogue())),
);

/* ------------------------------------------------------- master lists */

router.use(
  crudRouter({
    path: "/categories",
    label: "Category",
    model: CategoryModel,
    module: MODULE,
    schemas: categorySchemas,
    tags: [CacheTag.CATALOGUE],
    beforeSave: async (body, id) => {
      await CategoryUseCase.checkParent(body, id);
      if (id && !body.parent) await CategoryUseCase.syncChildren(id, body);
    },
    beforeDelete: (id) => CategoryUseCase.assertDeletable(id),
  }),
);

router.use(
  crudRouter({
    path: "/terms",
    label: "Term",
    model: TermModel,
    module: MODULE,
    schemas: termSchemas,
    tags: [CacheTag.CATALOGUE],
    list: { query: termKindQuery, filter: (q) => (q.kind ? { kind: q.kind } : {}) },
    slugScope: (body, existing) => ({ kind: body.kind ?? existing?.kind }),
    beforeDelete: async (id) => {
      await ProductModel.updateMany({}, { $pull: { crafts: id, occasions: id, fabrics: id } }).exec();
      await ProductModel.updateMany({ colour: id }, { $unset: { colour: 1 } }).exec();
      await CollectionModel.updateMany({ craft: id }, { $unset: { craft: 1 } }).exec();
    },
  }),
);

router.use(
  crudRouter({
    path: "/collections",
    label: "Collection",
    model: CollectionModel,
    module: MODULE,
    schemas: collectionSchemas,
    tags: [CacheTag.CATALOGUE],
    // Each product once, and only products that still exist.
    beforeSave: async (body) => {
      if (Array.isArray(body.products)) body.products = await ProductUseCase.existingIds(body.products as string[]);
    },
    // Its page goes with it.
    beforeDelete: async (id) => {
      await PageModel.deleteOne({ slug: collectionPage(id) }).exec();
    },
  }),
);

/** "Add to collection" from Products: adds to the list as it is now, never rewrites it. */
router.post(
  "/admin/collections/:id/products",
  ...can(PermissionEnum.EDIT),
  byId,
  validateRequest({ schema: collectionProductsSchema }),
  wrap(async (req, res) =>
    sendSuccess(res, await ProductUseCase.addToCollection(paramOf(req, "id"), bodyOf<CollectionProductsInput>(req).ids)),
  ),
);

/* ------------------------------------------------------------ products */

router.get(
  "/admin/products",
  ...can(PermissionEnum.VIEW),
  validateRequest({ schema: listProductsSchema, type: PayloadType.QUERY }),
  wrap(async (req, res) => sendCursorPage(res, await ProductUseCase.list(queryOf<ListProductsQuery>(req)))),
);
router.post(
  "/admin/products",
  ...can(PermissionEnum.CREATE),
  validateRequest({ schema: productSchemas.create }),
  wrap(async (req, res) => sendCreated(res, await ProductUseCase.create(bodyOf<ProductInput>(req)))),
);
router.post(
  "/admin/products/bulk-status",
  ...can(PermissionEnum.EDIT),
  validateRequest({ schema: bulkStatusSchema }),
  wrap(async (req, res) => sendSuccess(res, await ProductUseCase.bulkStatus(bodyOf<BulkStatusInput>(req)))),
);
router.get(
  "/admin/products/tags",
  ...can(PermissionEnum.VIEW),
  validateRequest({ schema: productTagSuggestionsSchema, type: PayloadType.QUERY }),
  wrap(async (req, res) => sendSuccess(res, await ProductUseCase.tagSuggestions(queryOf<ProductTagSuggestionsQuery>(req).q))),
);
router.get(
  "/admin/products/tags/all",
  ...can(PermissionEnum.VIEW),
  wrap(async (_req, res) => sendSuccess(res, await ProductUseCase.listTags())),
);
router.post(
  "/admin/products/tags/rename",
  ...can(PermissionEnum.EDIT),
  validateRequest({ schema: renameProductTagSchema }),
  wrap(async (req, res) => sendSuccess(res, await ProductUseCase.renameTag(bodyOf<RenameProductTagInput>(req)))),
);
router.post(
  "/admin/products/tags/delete",
  ...can(PermissionEnum.EDIT),
  validateRequest({ schema: deleteProductTagSchema }),
  wrap(async (req, res) => sendSuccess(res, await ProductUseCase.deleteTag(bodyOf<DeleteProductTagInput>(req)))),
);
router.get(
  "/admin/products/filters",
  ...can(PermissionEnum.VIEW),
  wrap(async (_req, res) => sendSuccess(res, await ShopFilterUseCase.get())),
);
router.put(
  "/admin/products/filters",
  ...can(PermissionEnum.EDIT),
  validateRequest({ schema: shopFiltersSchema }),
  wrap(async (req, res) => sendSuccess(res, await ShopFilterUseCase.save(bodyOf<ShopFiltersInput>(req), baseVersionOf(req)))),
);
router.post(
  "/admin/products/bulk-tags",
  ...can(PermissionEnum.EDIT),
  validateRequest({ schema: bulkProductTagsSchema }),
  wrap(async (req, res) => sendSuccess(res, await ProductUseCase.bulkTags(bodyOf<BulkProductTagsInput>(req)))),
);
router.get(
  "/admin/products/:id",
  ...can(PermissionEnum.VIEW),
  byId,
  wrap(async (req, res) => sendSuccess(res, await ProductUseCase.get(paramOf(req, "id")))),
);
router.patch(
  "/admin/products/:id",
  ...can(PermissionEnum.EDIT),
  byId,
  validateRequest({ schema: productSchemas.update }),
  wrap(async (req, res) =>
    sendSuccess(res, await ProductUseCase.update(paramOf(req, "id"), bodyOf<ProductInput>(req), baseVersionOf(req))),
  ),
);
router.post(
  "/admin/products/:id/duplicate",
  ...can(PermissionEnum.CREATE),
  byId,
  wrap(async (req, res) => sendCreated(res, await ProductUseCase.duplicate(paramOf(req, "id")))),
);
router.delete(
  "/admin/products/:id",
  ...can(PermissionEnum.DELETE),
  byId,
  wrap(async (req, res) => {
    await ProductUseCase.remove(paramOf(req, "id"));
    sendNoContent(res);
  }),
);

export default router;
