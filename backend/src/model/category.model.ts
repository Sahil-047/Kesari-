import mongoose, { Schema } from "mongoose";
import { DepartmentEnum, VIDEO_FOCUS } from "../util/enum/catalogue.enum.js";
import type { ICategory } from "../util/interface/catalogue.interface.js";
import { baseSchemaOptions, mediaRefSchema, seoSchema } from "./shared.js";

const categorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 80 },
    parent: { type: Schema.Types.ObjectId, ref: "Category", default: null, index: true },
    department: { type: String, enum: Object.values(DepartmentEnum), default: DepartmentEnum.WOMEN },
    description: { type: String, default: "", trim: true, maxlength: 600 },
    image: { type: mediaRefSchema },
    /** 16:9 film across the top of the category page, and the part of it to keep in view. */
    video: { type: mediaRefSchema },
    videoFocus: { type: String, enum: VIDEO_FOCUS, default: "middle" },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
    seo: { type: seoSchema },
  },
  baseSchemaOptions,
);

categorySchema.index({ sortOrder: 1, name: 1 });

const CategoryModel = mongoose.model<ICategory>("Category", categorySchema);

export default CategoryModel;
