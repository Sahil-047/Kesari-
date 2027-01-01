import mongoose, { Schema } from "mongoose";
import { COLLECTION_MENUS } from "../util/enum/catalogue.enum.js";
import type { ICollection } from "../util/interface/catalogue.interface.js";
import { baseSchemaOptions, mediaRefSchema, seoSchema } from "./shared.js";

const lookSchema = new Schema(
  {
    image: { type: mediaRefSchema, required: true },
    product: { type: Schema.Types.ObjectId, ref: "Product" },
    caption: { type: String, trim: true, maxlength: 200 },
  },
  { _id: false },
);

const collectionSchema = new Schema<ICollection>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    eyebrow: { type: String, default: "", trim: true, maxlength: 80 },
    note: { type: String, default: "", trim: true, maxlength: 300 },
    story: { type: String, default: "", trim: true, maxlength: 2000 },
    hero: { type: mediaRefSchema },
    heroVideo: { type: mediaRefSchema },
    craft: { type: Schema.Types.ObjectId, ref: "Term" },
    looks: { type: [lookSchema], default: [] },
    products: [{ type: Schema.Types.ObjectId, ref: "Product" }],
    menus: { type: [{ type: String, enum: COLLECTION_MENUS }], default: () => [...COLLECTION_MENUS] },
    inNavbar: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
    seo: { type: seoSchema },
  },
  baseSchemaOptions,
);

const CollectionModel = mongoose.model<ICollection>("Collection", collectionSchema);

export default CollectionModel;
