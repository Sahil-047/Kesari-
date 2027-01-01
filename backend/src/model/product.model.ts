import mongoose, { Schema } from "mongoose";
import { AvailabilityEnum, PRODUCT_SIZE_LABELS, ProductStatusEnum } from "../util/enum/product.enum.js";
import type { IProduct } from "../util/interface/catalogue.interface.js";
import { baseSchemaOptions, mediaRefSchema, seoSchema } from "./shared.js";

const defaultSizeStock = () => PRODUCT_SIZE_LABELS.map((size) => ({ size, quantity: 1 }));

const sizeStockSchema = new Schema(
  {
    size: { type: String, enum: [...PRODUCT_SIZE_LABELS], required: true },
    quantity: { type: Number, required: true, min: 0, default: 0 },
  },
  { _id: false },
);

const priceOptionSchema = new Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 80 },
    priceInr: { type: Number, required: true, min: 0 },
    salePriceInr: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);

const addOnSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    priceInr: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const termRefs = { type: [{ type: Schema.Types.ObjectId, ref: "Term" }], default: [] };

/** Step 2 of the master tree: a product is always added under a category. */
const productSchema = new Schema<IProduct>(
  {
    code: { type: String, trim: true, uppercase: true, unique: true, sparse: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    category: { type: Schema.Types.ObjectId, ref: "Category", required: true, index: true },
    garmentType: { type: String, default: "", trim: true, maxlength: 80 },
    status: {
      type: String,
      enum: Object.values(ProductStatusEnum),
      default: ProductStatusEnum.DRAFT,
      index: true,
    },
    availability: {
      type: String,
      enum: Object.values(AvailabilityEnum),
      default: AvailabilityEnum.MADE_TO_ORDER,
    },
    // 0 = no price set: the shop shows "Price on request".
    priceInr: { type: Number, default: 0, min: 0 },
    // Sale prices, its own and its options', count only while it is on sale.
    onSale: { type: Boolean, default: false },
    salePriceInr: { type: Number, default: 0, min: 0 },
    description: { type: String, default: "", maxlength: 4000 },
    craftsmanship: { type: String, default: "", maxlength: 4000 },
    details: { type: [String], default: [] },
    media: { type: [mediaRefSchema], default: [] },
    tags: { type: [String], default: [], index: true },
    crafts: termRefs,
    occasions: termRefs,
    fabrics: termRefs,
    colour: { type: Schema.Types.ObjectId, ref: "Term" },
    priceOptions: { type: [priceOptionSchema], default: [] },
    addOns: { type: [addOnSchema], default: [] },
    sizing: {
      enabled: { type: Boolean, default: true },
      allowCustom: { type: Boolean, default: true },
      stock: { type: [sizeStockSchema], default: defaultSizeStock },
    },
    newArrival: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
    seo: { type: seoSchema },
  },
  baseSchemaOptions,
);

productSchema.index({ status: 1, category: 1, sortOrder: 1 });
productSchema.index({ name: "text", code: "text", description: "text" });

const ProductModel = mongoose.model<IProduct>("Product", productSchema);

export default ProductModel;
