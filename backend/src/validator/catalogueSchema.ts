import * as yup from "yup";
import { COLLECTION_MENUS, DepartmentEnum, MediaKindEnum, TermKindEnum, VIDEO_FOCUS } from "../util/enum/catalogue.enum.js";
import { AvailabilityEnum, PRODUCT_SIZE_LABELS, ProductStatusEnum } from "../util/enum/product.enum.js";
import config from "../config/index.js";
import { assetUrl, objectId, slug, textList } from "./commonSchema.js";

/* ------------------------------------------------------------- shared */

/** The part of a photo to show, in percent. The file itself is never cropped. */
const crop = yup.object({
  x: yup.number().min(0).max(100).required(),
  y: yup.number().min(0).max(100).required(),
  width: yup.number().min(1).max(100).required(),
  height: yup.number().min(1).max(100).required(),
  ratio: yup.number().min(0.05).max(20).required(),
});

/** A library pick (or a seeded /images path). `null` clears it on PATCH. */
export const mediaRef = () =>
  yup
    .object({
      media: objectId().optional(),
      url: assetUrl().required(),
      kind: yup.string().oneOf(Object.values(MediaKindEnum)).default(MediaKindEnum.IMAGE),
      alt: yup.string().trim().max(300).default(""),
      width: yup.number().integer().positive().optional(),
      height: yup.number().integer().positive().optional(),
      poster: assetUrl().optional(),
      crop: crop.default(undefined).optional(),
    })
    .default(undefined)
    .nullable()
    .optional();

const seo = () =>
  yup
    .object({
      title: yup.string().trim().max(120).optional(),
      description: yup.string().trim().max(320).optional(),
    })
    .default(undefined)
    .optional();

const idList = () => yup.array(objectId().required()).max(200);

/** Turns field rules into a create schema (some required) and a PATCH schema (none). */
function pair<F extends Record<string, yup.AnySchema>>(fields: F, required: (keyof F)[]) {
  const create = yup.object(
    Object.fromEntries(
      Object.entries(fields).map(([k, s]) => [k, required.includes(k) ? s.required() : s]),
    ) as F,
  );
  return { create, update: yup.object(fields) };
}

export const reorderSchema = yup.object({
  ids: yup.array(objectId().required()).min(1).max(500).required(),
});

/* ---------------------------------------------------------- categories */

export const categorySchemas = pair(
  {
    name: yup.string().trim().min(1).max(80),
    slug: slug().optional(),
    /** Top-level category this one sits under; null makes it top-level. */
    parent: objectId().nullable().optional(),
    department: yup.string().oneOf(Object.values(DepartmentEnum)),
    description: yup.string().trim().max(600),
    image: mediaRef(),
    video: mediaRef(),
    videoFocus: yup.string().oneOf([...VIDEO_FOCUS]),
    sortOrder: yup.number().integer(),
    isActive: yup.boolean(),
    seo: seo(),
  },
  ["name"],
);

/* --------------------------------------------------------------- terms */

export const termKindQuery = yup.object({
  kind: yup.string().oneOf(Object.values(TermKindEnum)).optional(),
});

export const termSchemas = pair(
  {
    kind: yup.string().oneOf(Object.values(TermKindEnum)),
    name: yup.string().trim().min(1).max(80),
    slug: slug().optional(),
    line: yup.string().trim().max(200),
    story: yup.string().trim().max(2000),
    image: mediaRef(),
    swatch: yup.string().trim().max(20),
    sortOrder: yup.number().integer(),
  },
  ["kind", "name"],
);

/* --------------------------------------------------------- collections */

const look = yup.object({
  image: mediaRef().required(),
  product: objectId().optional(),
  caption: yup.string().trim().max(200).optional(),
});

export const collectionSchemas = pair(
  {
    name: yup.string().trim().min(1).max(120),
    slug: slug().optional(),
    eyebrow: yup.string().trim().max(80),
    note: yup.string().trim().max(300),
    story: yup.string().trim().max(2000),
    hero: mediaRef(),
    heroVideo: mediaRef(),
    craft: objectId().nullable().optional(),
    looks: yup.array(look.required()).max(24),
    products: idList(),
    menus: yup.array(yup.string().oneOf([...COLLECTION_MENUS]).required()).max(COLLECTION_MENUS.length),
    inNavbar: yup.boolean(),
    isActive: yup.boolean(),
    sortOrder: yup.number().integer(),
    seo: seo(),
  },
  ["name"],
);

/* ------------------------------------------------------------ products */

const productTag = () =>
  yup.string()
    .transform((_value, raw: unknown) => typeof raw === "string" ? raw.trim().replace(/\s+/g, " ").toLowerCase() : raw)
    .max(40, "Tags must be 40 characters or fewer");

const productTags = () => yup.array(productTag().required("Enter a tag"));

const sizing = yup.object({
  enabled: yup.boolean().required(),
  allowCustom: yup.boolean().required(),
  stock: yup
    .array(
      yup.object({
        size: yup.string().oneOf([...PRODUCT_SIZE_LABELS]).required(),
        quantity: yup.number().integer().min(0).required(),
      }),
    )
    .max(PRODUCT_SIZE_LABELS.length)
    .test("unique", "Each size may only appear once", (rows) => !rows || new Set(rows.map((r) => r.size)).size === rows.length),
});

export const productSchemas = pair(
  {
    code: yup.string().trim().uppercase().max(20).optional(),
    name: yup.string().trim().min(1).max(160),
    slug: slug().optional(),
    category: objectId(),
    garmentType: yup.string().trim().max(80),
    status: yup.string().oneOf(Object.values(ProductStatusEnum)),
    availability: yup.string().oneOf(Object.values(AvailabilityEnum)).nullable(),
    /** Optional: 0 or left out means the shop shows "Price on request". */
    priceInr: yup.number().integer().min(0),
    onSale: yup.boolean(),
    salePriceInr: yup.number().integer().min(0),
    description: yup.string().max(4000),
    craftsmanship: yup.string().max(4000),
    details: textList(),
    media: yup.array(mediaRef().required()).max(30),
    tags: productTags().optional(),
    crafts: idList(),
    occasions: idList(),
    fabrics: idList(),
    colour: objectId().nullable().optional(),
    priceOptions: yup
      .array(yup.object({ label: yup.string().trim().min(1).max(80).required(), priceInr: yup.number().integer().min(0).required(), salePriceInr: yup.number().integer().min(0).optional() }))
      .max(10),
    addOns: yup
      .array(yup.object({ name: yup.string().trim().min(1).max(80).required(), priceInr: yup.number().integer().min(0).required() }))
      .max(10),
    sizing: sizing.default(undefined).optional(),
    newArrival: yup.boolean(),
    sortOrder: yup.number().integer(),
    seo: seo(),
  },
  ["name", "category"],
);

const cursor = () => yup.string().trim().matches(/^[A-Za-z0-9_-]{1,200}$/, "Invalid cursor").optional();

/** Keyset pagination: `after` for the next page, `before` for the previous one. */
export const listProductsSchema = yup.object({
  limit: yup.number().integer().min(1).max(100).default(config.commonConfig.pageSize),
  after: cursor(),
  before: cursor(),
  search: yup.string().trim().max(100).optional(),
  tag: productTag().min(1, "Enter a tag").optional(),
  /** Repeat the parameter for several tags (?tags=a&tags=b); a product must have them all. */
  tags: yup
    .array(productTag().min(1, "Enter a tag").required("Enter a tag"))
    .transform((_value, raw: unknown) => (raw === undefined || Array.isArray(raw) ? raw : [raw]))
    .max(10)
    .optional(),
  newArrival: yup.boolean().optional(),
  minPrice: yup.number().integer().min(0).optional(),
  maxPrice: yup.number().integer().min(0).optional(),
  status: yup.string().oneOf(Object.values(ProductStatusEnum)).optional(),
  category: objectId().optional(),
  availability: yup.string().oneOf(Object.values(AvailabilityEnum)).optional(),
});

/** Products to add to a collection from the Products list. */
export const collectionProductsSchema = yup.object({
  ids: yup.array(objectId().required()).min(1).max(500).required(),
});

export const bulkStatusSchema = yup.object({
  ids: yup.array(objectId().required()).min(1).max(200).required(),
  status: yup.string().oneOf(Object.values(ProductStatusEnum)).required(),
});

export const productTagSuggestionsSchema = yup.object({
  q: productTag().optional(),
});

export const bulkProductTagsSchema = yup.object({
  ids: idList().min(1).required(),
  operation: yup.string<"add" | "remove">().oneOf(["add", "remove"]).required(),
  tags: productTags().min(1, "Choose at least one tag").required(),
});

export const renameProductTagSchema = yup.object({
  from: productTag().required("Choose a tag"),
  to: productTag().required("Enter a name"),
});

export const deleteProductTagSchema = yup.object({ tag: productTag().required("Choose a tag") });

/** The shop's filters: each a heading with product tags under it. A tag belongs to one heading only. */
export const shopFiltersSchema = yup.object({
  filters: yup
    .array(
      yup.object({
        name: yup.string().trim().max(40, "Filter names must be 40 characters or fewer").required("Give each filter a name"),
        tags: productTags().max(100, "A filter can have up to 100 tags").required(),
      }),
    )
    .max(20, "The shop can have up to 20 filters")
    .test("names", "Two filters have the same name", (list) => !list || new Set(list.map((f) => f.name?.toLowerCase())).size === list.length)
    .test("tags", "A tag can only be in one filter", (list) => {
      const tags = (list ?? []).flatMap((f) => f.tags ?? []);
      return new Set(tags).size === tags.length;
    })
    .required(),
});

export type ShopFiltersInput = yup.InferType<typeof shopFiltersSchema>;
export type ListProductsQuery = yup.InferType<typeof listProductsSchema>;
export type ProductInput = yup.InferType<typeof productSchemas.update>;
export type BulkStatusInput = yup.InferType<typeof bulkStatusSchema>;
export type CollectionProductsInput = yup.InferType<typeof collectionProductsSchema>;
export type ProductTagSuggestionsQuery = yup.InferType<typeof productTagSuggestionsSchema>;
export type RenameProductTagInput = yup.InferType<typeof renameProductTagSchema>;
export type DeleteProductTagInput = yup.InferType<typeof deleteProductTagSchema>;
export type BulkProductTagsInput = yup.InferType<typeof bulkProductTagsSchema>;
