import mongoose, { Schema } from "mongoose";
import { isPageSlug } from "../util/enum/page.enum.js";
import type { IPage } from "../util/interface/house.interface.js";
import { baseSchemaOptions } from "./shared.js";

/**
 * A CMS page: an ordered list of sections, each with settings and blocks.
 * Editors work on `draft`; publishing copies it to `published`.
 */
const pageSchema = new Schema<IPage>(
  {
    slug: { type: String, validate: { validator: isPageSlug, message: "Unknown page" }, required: true, unique: true },
    draft: { type: Schema.Types.Mixed, default: () => ({ sections: [] }) },
    published: { type: Schema.Types.Mixed, default: null },
    publishedAt: { type: Date },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
    publishedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { ...baseSchemaOptions, minimize: false },
);

const PageModel = mongoose.model<IPage>("Page", pageSchema);

export default PageModel;
