"use client";

import { Segmented } from "antd";
import { useState } from "react";
import ScreenHeader, { ScreenBody } from "@/components/admin/ScreenHeader";
import MasterList from "@/components/admin/studio/MasterList";
import type { AdminField } from "@/components/admin/studio/Field";
import { TERM_KINDS, type TermKind } from "@/lib/admin/catalogue";

const EXTRA: Record<TermKind, AdminField[]> = {
  craft: [
    { name: "line", label: "One line", type: "text" },
    { name: "story", label: "Story", type: "textarea", hint: "Shown on the craft's page." },
    { name: "image", label: "Close-up image", type: "image" },
  ],
  occasion: [],
  colour: [{ name: "swatch", label: "Swatch colour", type: "text", hint: "Hex, e.g. #5B1A2C" }],
  fabric: [],
};

/** Crafts, occasions, colours and fabrics: the tags products are filtered by. */
export default function AttributesPage() {
  const [kind, setKind] = useState<TermKind>("craft");
  const meta = TERM_KINDS.find((k) => k.kind === kind)!;
  return (
    <>
      <ScreenHeader title="Attributes" description="The master lists products are tagged with. Each one becomes a filter on the shop." />
      <ScreenBody>
        <MasterList
          key={kind}
          config={{
            title: meta.plural,
            singular: meta.label,
            endpoint: "/terms",
            scope: { kind },
            folder: "crafts",
            embedded: true,
            toolbar: (
              <div style={{ marginBottom: 16 }}>
                <Segmented value={kind} onChange={(v) => setKind(v as TermKind)} options={TERM_KINDS.map((k) => ({ value: k.kind, label: k.plural }))} />
                <p className="studio-hint">{meta.hint}</p>
              </div>
            ),
            thumb: kind === "craft" ? (r) => r.image as { url: string; kind: string } | undefined : undefined,
            defaults: {},
            fields: [{ name: "name", label: "Name", type: "text" }, { name: "slug", label: "Handle", type: "slug" }, ...EXTRA[kind]],
          }}
        />
      </ScreenBody>
    </>
  );
}
