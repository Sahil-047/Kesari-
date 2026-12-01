import mongoose, { Schema } from "mongoose";
import { TermKindEnum } from "../util/enum/catalogue.enum.js";
import type { ITerm } from "../util/interface/catalogue.interface.js";
import { baseSchemaOptions, mediaRefSchema } from "./shared.js";

const termSchema = new Schema<ITerm>(
  {
    kind: { type: String, enum: Object.values(TermKindEnum), required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, lowercase: true, trim: true, maxlength: 80 },
    line: { type: String, trim: true, maxlength: 200 },
    story: { type: String, trim: true, maxlength: 2000 },
    image: { type: mediaRefSchema },
    swatch: { type: String, trim: true, maxlength: 20 },
    sortOrder: { type: Number, default: 0 },
  },
  baseSchemaOptions,
);

// A slug is unique within its kind ("ivory" can be a colour and a fabric).
termSchema.index({ kind: 1, slug: 1 }, { unique: true });

const TermModel = mongoose.model<ITerm>("Term", termSchema);

export default TermModel;
