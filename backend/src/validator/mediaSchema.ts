import * as yup from "yup";
import { MediaKindEnum } from "../util/enum/catalogue.enum.js";
import { assetUrl, blankToUndefined, paginationQuery } from "./commonSchema.js";

const folder = () =>
  yup
    .string()
    .trim()
    .transform(blankToUndefined)
    .max(120)
    .matches(/^[a-z0-9]+(?:[/_-][a-z0-9]+)*$/i, "Use letters, numbers, /, -, _ only")
    .optional();

/** Comma-separated in multipart forms, an array in JSON. */
const tags = () =>
  yup
    .array(yup.string().trim().lowercase().min(1).max(40).required())
    .transform((v, raw) => (typeof raw === "string" ? raw.split(",").map((t) => t.trim()).filter(Boolean) : v))
    .max(20);

/** Multipart text fields sent alongside the uploaded file. Dimensions are read in the browser. */
export const uploadMediaSchema = yup.object({
  alt: yup.string().trim().max(300).default(""),
  folder: folder(),
  tags: tags().default([]),
  width: yup.number().integer().positive().transform(blankToUndefined).optional(),
  height: yup.number().integer().positive().transform(blankToUndefined).optional(),
  duration: yup.number().min(0).transform(blankToUndefined).optional(),
});

export const updateMediaSchema = yup.object({
  alt: yup.string().trim().max(300).optional(),
  folder: folder(),
  tags: tags().optional(),
  poster: assetUrl().optional(),
});

const cursor = () => yup.string().trim().matches(/^[A-Za-z0-9_-]{1,200}$/, "Invalid cursor").optional();

/** Numbered pages for the photo pickers; `paging=cursor` for the Files table, with `after` or `before`. */
export const listMediaSchema = paginationQuery.shape({
  paging: yup.string().oneOf(["page", "cursor"]).default("page"),
  after: cursor(),
  before: cursor(),
  type: yup.string().oneOf(Object.values(MediaKindEnum)).optional(),
  folder: folder(),
  search: yup.string().trim().max(100).optional(),
});

export type UploadMediaInput = yup.InferType<typeof uploadMediaSchema>;
export type UpdateMediaInput = yup.InferType<typeof updateMediaSchema>;
export type ListMediaQuery = yup.InferType<typeof listMediaSchema>;
