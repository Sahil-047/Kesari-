"use client";

import MasterList from "@/components/admin/studio/MasterList";
import StatusTag from "@/components/admin/StatusTag";

/** Step 1 of the catalogue: the category master list every product is added under. */
export default function CategoriesPage() {
  return (
    <MasterList
      config={{
        title: "Categories",
        singular: "Category",
        description:
          "Step 1 of the catalogue. Top-level categories (Lehengas, Menswear) can hold subcategories (Sherwanis, Kurta sets). Every product sits in one of them; the order here is the order on the site.",
        endpoint: "/categories",
        folder: "categories",
        tree: true,
        thumb: (r) => r.image as { url: string; kind: string } | undefined,
        columns: [
          { key: "level", label: "Level", render: (r) => (r.parent ? "Subcategory" : "Top-level") },
          { key: "department", label: "Department", render: (r) => (r.department === "men" ? "Menswear" : "Womenswear") },
          { key: "types", label: "Garment types", render: (r) => (r.garmentTypes as string[]).length },
          { key: "status", label: "Status", render: (r) => <StatusTag tone={r.isActive ? "solid" : "muted"}>{r.isActive ? "Visible" : "Hidden"}</StatusTag> },
        ],
        defaults: { department: "women", isActive: true, garmentTypes: [], description: "", parent: null },
        fields: [
          { name: "name", label: "Name", type: "text" },
          { name: "slug", label: "URL handle", type: "slug", hint: "/shop/<handle>. Leave empty to generate it." },
          { name: "parent", label: "Sits under", type: "parent-category", hint: "Leave empty for a top-level category. A subcategory takes its parent's department." },
          {
            name: "department",
            label: "Department",
            type: "select",
            options: [
              { value: "women", label: "Womenswear" },
              { value: "men", label: "Menswear" },
            ],
          },
          { name: "description", label: "Short description", type: "textarea", hint: "Shown under the category title on the site." },
          { name: "image", label: "Tile image", type: "image", hint: "Portrait 3:4, used for the arch tile." },
          { name: "garmentTypes", label: "Garment types", type: "tags", hint: "e.g. lehenga-set, bridal-lehenga-set. Offered when adding products." },
          { name: "isActive", label: "Visible on the site", type: "boolean" },
        ],
      }}
    />
  );
}
