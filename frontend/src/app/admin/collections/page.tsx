"use client";

import MasterList from "@/components/admin/studio/MasterList";
import StatusTag from "@/components/admin/StatusTag";

/** Editorial collections: a landing page each, with hand-ordered products and looks. */
export default function CollectionsPage() {
  return (
    <MasterList
      config={{
        title: "Collections",
        singular: "Collection",
        description: "Editorial edits with their own landing page. Pick and order the products; the first look leads the page.",
        endpoint: "/collections",
        folder: "collections",
        thumb: (r) => r.hero as { url: string; kind: string } | undefined,
        columns: [
          { key: "eyebrow", label: "Season", render: (r) => String(r.eyebrow ?? "") },
          { key: "products", label: "Products", render: (r) => (r.products as string[]).length },
          { key: "status", label: "Status", render: (r) => <StatusTag tone={r.isActive ? "solid" : "muted"}>{r.isActive ? "Visible" : "Hidden"}</StatusTag> },
        ],
        defaults: { isActive: true, looks: [], products: [], eyebrow: "", note: "", story: "" },
        fields: [
          { name: "name", label: "Name", type: "text" },
          { name: "slug", label: "URL handle", type: "slug", hint: "/collections/<handle>" },
          { name: "eyebrow", label: "Season or line", type: "text", hint: "e.g. Autumn / Winter 2026" },
          { name: "note", label: "One-line note", type: "textarea" },
          { name: "story", label: "Collection note", type: "textarea", hint: "The longer italic note on the landing page." },
          { name: "isActive", label: "Visible on the site", type: "boolean" },
          { name: "hero", label: "Hero image", type: "image", section: "Media" },
          { name: "heroVideo", label: "Hero film (optional)", type: "video", section: "Media" },
          { name: "craft", label: "Featured craft", type: "term", kind: "craft", section: "Media" },
          { name: "products", label: "Products, in order", type: "products", section: "Products" },
          { name: "looks", label: "Looks", type: "looks", section: "Looks", hint: "Editorial frames that link to a product." },
        ],
      }}
    />
  );
}
