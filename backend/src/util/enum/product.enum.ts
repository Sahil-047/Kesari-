/** Shopify-style lifecycle: only `active` products reach the storefront. */
export enum ProductStatusEnum {
  DRAFT = "draft",
  ACTIVE = "active",
  ARCHIVED = "archived",
}

/** What the customer is promised on the product page. */
export enum AvailabilityEnum {
  READY = "ready",
  MADE_TO_ORDER = "made-to-order",
}

/** Standard size labels offered on the product page (Custom is a separate flag). */
export const PRODUCT_SIZE_LABELS = ["XS", "S", "M", "L", "XL"] as const;
export type ProductSizeLabel = (typeof PRODUCT_SIZE_LABELS)[number];
