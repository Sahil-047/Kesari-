import * as yup from "yup";
import { PageSlugEnum } from "../util/enum/page.enum.js";

const MAX_CONTENT_BYTES = 512 * 1024;

/** MongoDB rejects keys that start with "$" or contain "."; check every level. */
function hasUnsafeKey(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(hasUnsafeKey);
  if (value && typeof value === "object") {
    return Object.entries(value).some(
      ([key, child]) => key.startsWith("$") || key.includes(".") || hasUnsafeKey(child),
    );
  }
  return false;
}

const id = () => yup.string().trim().matches(/^[a-z0-9_-]{1,40}$/i, "Invalid id").required();
const type = () => yup.string().trim().matches(/^[a-z][a-z0-9-]{1,40}$/, "Invalid type").required();
const settings = () => yup.object().default({}).test("safe", 'Keys may not start with "$" or contain "."', (v) => !hasUnsafeKey(v));

export const pageSlugParams = yup.object({
  slug: yup.string().oneOf(Object.values(PageSlugEnum)).required(),
});

/**
 * A page is an ordered list of sections, each with settings and blocks.
 * Which section types exist (and their fields) is defined by the storefront's
 * section registry; the API checks the shape, not the field names.
 */
export const saveDraftSchema = yup.object({
  content: yup
    .object({
      sections: yup
        .array(
          yup.object({
            id: id(),
            type: type(),
            enabled: yup.boolean().default(true),
            settings: settings(),
            blocks: yup.array(yup.object({ id: id(), type: type(), settings: settings() })).max(50).default([]),
          }),
        )
        .max(40)
        .required(),
      seo: yup
        .object({ title: yup.string().trim().max(120).optional(), description: yup.string().trim().max(320).optional() })
        .default(undefined)
        .optional(),
    })
    .required()
    .test("size", "Page content is too large", (c) => JSON.stringify(c).length <= MAX_CONTENT_BYTES),
});

export type SaveDraftInput = yup.InferType<typeof saveDraftSchema>;
