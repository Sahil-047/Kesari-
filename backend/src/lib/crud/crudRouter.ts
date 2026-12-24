import { Router, type RequestHandler } from "express";
import type { AnyObjectSchema } from "yup";
import type { FilterQuery, Model } from "mongoose";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { PayloadType } from "../../util/enum/common.enum.js";
import type { ModulesEnum } from "../../util/enum/modules.enum.js";
import { PermissionEnum } from "../../util/enum/permission.enum.js";
import CustomError from "../../util/helper/customError.js";
import { bodyOf, paramOf } from "../../util/helper/request.js";
import { sendCreated, sendNoContent, sendSuccess } from "../../util/helper/response.js";
import { resolveSlug } from "../../util/helper/slug.js";
import { assertUnchanged, baseVersionOf } from "../../util/helper/unchanged.js";
import { idParams } from "../../validator/commonSchema.js";
import { reorderSchema } from "../../validator/catalogueSchema.js";
import { revalidateStorefront } from "../storefront/revalidate.js";

type Doc = { _id: unknown; slug?: string; name?: string };

export type CrudOptions<T> = {
  /** Path under /admin, e.g. "/categories". */
  path: string;
  label: string;
  model: Model<T>;
  module: ModulesEnum;
  schemas: { create: AnyObjectSchema; update: AnyObjectSchema };
  /** Validated query → list filter (e.g. terms by kind). */
  list?: { query?: AnyObjectSchema; filter?: (query: Record<string, unknown>) => FilterQuery<T> };
  /** Slugs are unique within this scope (e.g. per term kind). */
  slugScope?: (body: Record<string, unknown>, existing?: Record<string, unknown>) => Record<string, unknown>;
  /**
   * Checks and adjusts a create/update body before it is written (e.g. a
   * subcategory's parent must be top-level). `id` is undefined on create.
   */
  beforeSave?: (body: Record<string, unknown>, id?: string) => Promise<void>;
  /** Throw to block a delete (e.g. a category that still has products). */
  beforeDelete?: (id: string) => Promise<void>;
  /** Storefront cache tags to refresh after any change. */
  tags: string[];
};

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
 * Admin CRUD for one master list (categories, terms, collections): list
 * (sorted, unpaged), create, update, delete and drag-to-reorder. Every write
 * refreshes the storefront cache tags it affects.
 */
export function crudRouter<T>(opts: CrudOptions<T>): Router {
  const { model, module, path, label, tags } = opts;
  const router = Router();
  const can = (p: PermissionEnum) => [authenticate, authorize(module, p)];
  const base = `/admin${path}`;
  const one = `${base}/:id`;

  const getOrThrow = async (id: string) => {
    const doc = await model.findById(id).exec();
    if (!doc) throw CustomError.notFound(label);
    return doc;
  };

  router.get(
    base,
    ...can(PermissionEnum.VIEW),
    ...(opts.list?.query ? [validateRequest({ schema: opts.list.query, type: PayloadType.QUERY })] : []),
    wrap(async (req, res) => {
      const filter = opts.list?.filter?.(req.query as Record<string, unknown>) ?? {};
      sendSuccess(res, await model.find(filter).sort({ sortOrder: 1, name: 1 }).exec());
    }),
  );

  router.get(
    one,
    ...can(PermissionEnum.VIEW),
    validateRequest({ schema: idParams, type: PayloadType.PARAMS }),
    wrap(async (req, res) => sendSuccess(res, await getOrThrow(paramOf(req, "id")))),
  );

  router.post(
    base,
    ...can(PermissionEnum.CREATE),
    validateRequest({ schema: opts.schemas.create }),
    wrap(async (req, res) => {
      const body = bodyOf<Record<string, unknown>>(req);
      await opts.beforeSave?.(body);
      const slug = await resolveSlug(model, {
        explicit: body.slug as string | undefined,
        source: String(body.name ?? ""),
        scope: opts.slugScope?.(body),
      });
      // New entries go to the end of the list.
      const last = await model.findOne().sort({ sortOrder: -1 }).select("sortOrder").lean<{ sortOrder?: number }>().exec();
      const created = await model.create({ sortOrder: (last?.sortOrder ?? 0) + 1, ...body, slug });
      revalidateStorefront(...tags);
      sendCreated(res, created);
    }),
  );

  router.patch(
    one,
    ...can(PermissionEnum.EDIT),
    validateRequest({ schema: idParams, type: PayloadType.PARAMS }),
    validateRequest({ schema: opts.schemas.update }),
    wrap(async (req, res) => {
      const id = paramOf(req, "id");
      const existing = (await getOrThrow(id)).toObject() as Doc & Record<string, unknown>;
      assertUnchanged(baseVersionOf(req), existing.updatedAt as Date | undefined, label.toLowerCase());
      const body = bodyOf<Record<string, unknown>>(req);
      await opts.beforeSave?.(body, id);
      if (body.slug && body.slug !== existing.slug) {
        body.slug = await resolveSlug(model, {
          explicit: body.slug as string,
          source: String(existing.name ?? ""),
          excludeId: id,
          scope: opts.slugScope?.(body, existing),
        });
      }
      // `null` from the editor clears an optional field.
      const $unset = Object.fromEntries(Object.entries(body).filter(([, v]) => v === null).map(([k]) => [k, 1]));
      const $set = Object.fromEntries(Object.entries(body).filter(([, v]) => v !== null));
      const updated = await model.findByIdAndUpdate(id, { $set, $unset } as never, { new: true, runValidators: true }).exec();
      revalidateStorefront(...tags);
      sendSuccess(res, updated);
    }),
  );

  router.delete(
    one,
    ...can(PermissionEnum.DELETE),
    validateRequest({ schema: idParams, type: PayloadType.PARAMS }),
    wrap(async (req, res) => {
      const id = paramOf(req, "id");
      await getOrThrow(id);
      await opts.beforeDelete?.(id);
      await model.findByIdAndDelete(id).exec();
      revalidateStorefront(...tags);
      sendNoContent(res);
    }),
  );

  router.put(
    `${base}/order`,
    ...can(PermissionEnum.EDIT),
    validateRequest({ schema: reorderSchema }),
    wrap(async (req, res) => {
      const { ids } = bodyOf<{ ids: string[] }>(req);
      await model.bulkWrite(
        // Moving rows is not an edit: leave updatedAt alone, so open editors don't see a conflict.
        ids.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { $set: { sortOrder: i + 1 } } } })) as never,
        { timestamps: false },
      );
      revalidateStorefront(...tags);
      sendNoContent(res);
    }),
  );

  return router;
}
