"use client";

import MasterList from "@/components/admin/studio/MasterList";
import StatusTag from "@/components/admin/StatusTag";
import { VIDEO_FOCUS } from "@/lib/cms/sections";

/** Step 1 of the catalogue: the category master list every product is added under. */
export default function CategoriesPage() {
  return (
    <MasterList
      config={{
        title: "Categories",
        singular: "Category",
        endpoint: "/categories",
        folder: "categories",
        tree: true,
        thumb: (r) => r.image as { url: string; kind: string } | undefined,
        columns: [
          { key: "level", label: "Level", render: (r) => (r.parent ? "Subcategory" : "Top-level") },
          { key: "department", label: "Department", render: (r) => (r.department === "men" ? "Menswear" : "Womenswear") },
          { key: "status", label: "Status", render: (r) => <StatusTag tone={r.isActive ? "solid" : "muted"}>{r.isActive ? "Visible" : "Hidden"}</StatusTag> },
        ],
        defaults: { department: "women", isActive: true, description: "", parent: null, videoFocus: "middle" },
        fields: [
          { name: "name", label: "Name", type: "text" },
          { name: "slug", label: "URL handle", type: "slug" },
          { name: "parent", label: "Sub-category of", type: "parent-category" },
          {
            name: "department",
            label: "Department",
            type: "select",
            options: [
              { value: "women", label: "Womenswear" },
              { value: "men", label: "Menswear" },
            ],
          },
          { name: "description", label: "Short description", type: "textarea" },
          { name: "image", label: "Banner photo", type: "image", hint: "Use a wide 16:9 photo. Also used for category tiles and as the video poster." },
          { name: "video", label: "Video at the top of its page", type: "video", hint: "Wide, 16:9" },
          { name: "videoFocus", label: "Banner positioning", type: "select", options: VIDEO_FOCUS },
          { name: "isActive", label: "Visible on the site", type: "boolean" },
        ],
      }}
    />
  );
}
