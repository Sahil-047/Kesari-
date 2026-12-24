/** Collection → what the Studio calls one of its records, for plain error messages. */
const RECORD_NAMES: Record<string, string> = {
  products: "product",
  categories: "category",
  collections: "collection",
  terms: "tag",
  users: "team member",
  orders: "order",
  pages: "page",
  media: "file",
};

/** Field → its label in the Studio. */
const FIELD_NAMES: Record<string, string> = {
  code: "product code",
  slug: "URL handle",
  email: "email",
  orderNumber: "order number",
  key: "file name",
};

export const recordName = (collection: string) => RECORD_NAMES[collection] ?? "record";
export const fieldName = (field: string) => FIELD_NAMES[field] ?? field;

/** "Another product already uses this product code (KES-018)." */
export const alreadyUsed = (collection: string, field: string, value?: unknown) =>
  `Another ${recordName(collection)} already uses this ${fieldName(field)}${
    typeof value === "string" || typeof value === "number" ? ` (${value})` : ""
  }.`;
