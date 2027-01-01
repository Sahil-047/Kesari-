import mongoose, { Schema } from "mongoose";
import { MediaKindEnum } from "../util/enum/catalogue.enum.js";
import type { IMedia } from "../util/interface/house.interface.js";
import { baseSchemaOptions } from "./shared.js";

/** The one library every image and video on the site comes from. */
const mediaSchema = new Schema<IMedia>(
  {
    key: { type: String, required: true, unique: true },
    url: { type: String, required: true },
    kind: { type: String, enum: Object.values(MediaKindEnum), required: true, index: true },
    originalName: { type: String, trim: true, maxlength: 300 },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true, min: 0 },
    width: { type: Number, min: 1 },
    height: { type: Number, min: 1 },
    duration: { type: Number, min: 0 },
    poster: { type: String, trim: true },
    alt: { type: String, default: "", trim: true, maxlength: 300 },
    folder: { type: String, default: "", trim: true, maxlength: 120, index: true },
    tags: { type: [String], default: [], index: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  baseSchemaOptions,
);

// The Files table walks this order with a cursor.
mediaSchema.index({ createdAt: -1, _id: -1 });

const MediaModel = mongoose.model<IMedia>("Media", mediaSchema);

export default MediaModel;
