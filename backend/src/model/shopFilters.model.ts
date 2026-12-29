import mongoose, { Schema } from "mongoose";
import type { IShopFilters } from "../util/interface/catalogue.interface.js";

/** The shop's filters live in one record, so their order is saved with them. */
export const SHOP_FILTERS_ID = "shop";

const filterSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 40 },
    tags: { type: [String], default: [] },
  },
  { _id: false },
);

const shopFiltersSchema = new Schema<IShopFilters>(
  {
    _id: { type: String, required: true },
    filters: { type: [filterSchema], default: [] },
  },
  { timestamps: true, versionKey: false },
);

const ShopFiltersModel = mongoose.model<IShopFilters>("ShopFilters", shopFiltersSchema);

export default ShopFiltersModel;
