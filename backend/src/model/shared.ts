import { Schema, type SchemaOptions } from "mongoose";
import { PublishStatusEnum } from "../util/enum/common.enum.js";
import type { IImage } from "../util/interface/common.interface.js";

/** Shared options: timestamps, and JSON output with `id` instead of `_id`/`__v`. */
export const baseSchemaOptions = {
  timestamps: true,
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: (_doc: unknown, ret: Record<string, unknown>) => {
      delete ret._id;
      return ret;
    },
  },
} satisfies SchemaOptions;

/** An image stored on S3 (or a site-relative path for existing assets). */
export const imageSchema = new Schema<IImage>(
  {
    url: { type: String, required: true, trim: true },
    key: { type: String, trim: true },
    alt: { type: String, default: "", trim: true, maxlength: 300 },
    width: { type: Number, min: 1 },
    height: { type: Number, min: 1 },
  },
  { _id: false },
);

/**
 * A pointer into the media library. `media` is the library record; url/kind/alt
 * are a snapshot so storefront reads need no join. Seeded site assets
 * (/images/…) may carry a url without a library record.
 */
export const mediaRefSchema = new Schema(
  {
    media: { type: Schema.Types.ObjectId, ref: "Media" },
    url: { type: String, required: true, trim: true },
    kind: { type: String, enum: ["image", "video"], default: "image" },
    alt: { type: String, default: "", trim: true, maxlength: 300 },
    width: { type: Number, min: 1 },
    height: { type: Number, min: 1 },
    poster: { type: String, trim: true },
    /** The part of the photo to show, in percent. Display only: the file itself is never cropped. */
    crop: {
      type: new Schema(
        {
          x: { type: Number, required: true },
          y: { type: Number, required: true },
          width: { type: Number, required: true },
          height: { type: Number, required: true },
          ratio: { type: Number, required: true },
        },
        { _id: false },
      ),
    },
  },
  { _id: false },
);

export const seoSchema = new Schema(
  {
    title: { type: String, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 320 },
  },
  { _id: false },
);

export const publishStatusField = {
  type: String,
  enum: Object.values(PublishStatusEnum),
  default: PublishStatusEnum.DRAFT,
  index: true,
};
