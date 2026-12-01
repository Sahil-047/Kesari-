/**
 * What each CMS screen manages. ResourceManager renders the table and the
 * edit form from these definitions, so adding a field is a one-line change.
 */


export type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "select"
  | "boolean"
  | "list"
  | "color"
  | "date"
  | "image"
  | "images"
  | "video"
  | "product"
  | "checkbox"
  | "checkboxes"
  | "sizeConfig"
  | "category";

export type FieldOptionGroup = {
  group: string;
  options: readonly { value: string; label: string }[];
};

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  options?: readonly string[];
  /** Grouped multi-checkboxes (product placements). */
  optionGroups?: readonly FieldOptionGroup[];
  required?: boolean;
  hint?: string;
  /** Group heading in the edit drawer (fields with the same section sit together). */
  section?: string;
  /** half = share the row (e.g. images beside video). */
  width?: "half" | "full";
  /** Shown but never sent back to the API. */
  readOnly?: boolean;
};

export type ColumnFormat = "text" | "status" | "price" | "date" | "image" | "product";

export type Column = { key: string; label: string; format?: ColumnFormat };

export type ResourceConfig = {
  title: string;
  singular: string;
  /** Path under /admin on the API. */
  endpoint: string;
  columns: Column[];
  fields: Field[];
  defaults: Record<string, unknown>;
  canCreate?: boolean;
  /** List endpoint returns a plain array instead of a page. */
  unpaged?: boolean;
  /** Rows can be reordered; PUT {endpoint}/order with every id. */
  orderable?: boolean;
  searchable?: boolean;
  filters?: { name: string; label: string; options: readonly string[] }[];
  /** When true, image/video uploads go under products/{slug} on S3. */
  mediaFolderPrefix?: string;
};

export const enquiriesResource: ResourceConfig = {
  title: "Enquiries",
  singular: "enquiry",
  endpoint: "/enquiries",
  searchable: true,
  filters: [{ name: "status", label: "Status", options: ["new", "in_progress", "closed"] }],
  columns: [
    { key: "createdAt", label: "Received", format: "date" },
    { key: "name", label: "Name" },
    { key: "email", label: "Email" },
    { key: "status", label: "Status", format: "status" },
  ],
  fields: [
    { name: "name", label: "Name", type: "text", readOnly: true },
    { name: "email", label: "Email", type: "text", readOnly: true },
    { name: "weddingDate", label: "Wedding date", type: "date", readOnly: true },
    { name: "note", label: "Their note", type: "textarea", readOnly: true },
    { name: "status", label: "Status", type: "select", options: ["new", "in_progress", "closed"] },
    { name: "internalNote", label: "Internal note", type: "textarea" },
  ],
  defaults: {},
};

export const usersResource: ResourceConfig = {
  title: "Team",
  singular: "member",
  endpoint: "/users",
  canCreate: true,
  columns: [
    { key: "name", label: "Name" },
    { key: "email", label: "Email" },
    { key: "role", label: "Role" },
    { key: "isActive", label: "Active" },
    { key: "lastLoginAt", label: "Last sign-in", format: "date" },
  ],
  fields: [
    { name: "name", label: "Name", type: "text", required: true },
    { name: "email", label: "Email", type: "text", required: true },
    { name: "password", label: "Password", type: "text", hint: "At least 10 characters. Leave empty to keep the current one." },
    { name: "role", label: "Role", type: "select", options: ["editor", "admin"] },
    { name: "isActive", label: "Active", type: "boolean" },
  ],
  defaults: { role: "editor", isActive: true },
};
