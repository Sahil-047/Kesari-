"use client";

import MasterList from "@/components/admin/studio/MasterList";
import StatusTag from "@/components/admin/StatusTag";
import { COLLECTION_MENUS } from "@/lib/store/catalogue";

/**
 * Collections: a name, a banner and the products in it. The quickest way to fill one is
 * from Products: pick rows (search by tag first, if you like) and choose "Add to collection".
 */
export default function CollectionsPage() {
  return (
    <MasterList
      config={{
        title: "Collections",
        singular: "Collection",
        endpoint: "/collections",
        folder: "collections",
        thumb: (r) => r.hero as { url: string; kind: string } | undefined,
        columns: [
          { key: "products", label: "Products", render: (r) => (r.products as string[]).length },
          { key: "status", label: "Status", render: (r) => <StatusTag tone={r.isActive ? "solid" : "muted"}>{r.isActive ? "Visible" : "Hidden"}</StatusTag> },
        ],
        defaults: { isActive: true, menus: COLLECTION_MENUS.map((m) => m.value), products: [], note: "" },
        fields: [
          { name: "name", label: "Name", type: "text" },
          { name: "hero", label: "Banner photo", type: "image" },
          { name: "heroVideo", label: "Banner video (optional)", type: "video" },
          { name: "note", label: "Short note (optional)", type: "textarea" },
          { name: "isActive", label: "Visible on the site", type: "boolean" },
          { name: "menus", label: "Show in menus", type: "checks", options: COLLECTION_MENUS },
          { name: "products", label: "Products, in order", type: "products", section: "Products" },
        ],
      }}
    />
  );
}
