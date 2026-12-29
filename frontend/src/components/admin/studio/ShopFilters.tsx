"use client";

import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, HolderOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Input, Select } from "antd";
import { useState } from "react";
import { move, useDragOrder } from "@/components/admin/pages/pickers";

/** One heading of the shop's filters while it is edited; the id only tells the rows apart here. */
export type FilterRow = { id: number; name: string; tags: string[] };

let ids = 0;
export const filterRow = (f: { name: string; tags: string[] } = { name: "", tags: [] }): FilterRow => ({ id: ++ids, name: f.name, tags: f.tags });

/** Renames a tag wherever it is a filter, or takes it out (`to` null, or already a filter itself). */
export function swapTag(rows: FilterRow[], from: string, to: string | null): FilterRow[] {
  const taken = to !== null && rows.some((r) => r.tags.includes(to));
  return rows.map((r) => ({ ...r, tags: to === null || taken ? r.tags.filter((t) => t !== from) : r.tags.map((t) => (t === from ? to : t)) }));
}

/** Puts a tag under one heading, or under none. */
export const placeTag = (rows: FilterRow[], tag: string, id: number | undefined): FilterRow[] =>
  rows.map((r) => (r.id === id ? { ...r, tags: r.tags.includes(tag) ? r.tags : [...r.tags, tag] } : { ...r, tags: r.tags.filter((t) => t !== tag) }));

/** The shop's filters as customers see them, top to bottom: a heading and its tags. */
export default function ShopFilters({ rows, tags, onChange }: { rows: FilterRow[]; tags: string[]; onChange: (rows: FilterRow[]) => void }) {
  const drag = useDragOrder((from, to) => onChange(move(rows, from, to)));
  // Rows move by their grip only, so the text in them can still be selected.
  const [gripped, setGripped] = useState(false);
  const patch = (id: number, p: Partial<FilterRow>) => onChange(rows.map((r) => (r.id === id ? { ...r, ...p } : r)));
  return (
    <div className="tag-filters">
      <strong>Filters on the website</strong>
      {rows.length > 0 && (
        <ol>
          {rows.map((r, i) => {
            const elsewhere = new Set(rows.flatMap((x) => (x.id === r.id ? [] : x.tags)));
            const name = r.name || `filter ${i + 1}`;
            return (
              <li key={r.id} {...drag(i)} draggable={gripped}>
                <HolderOutlined className="pb-grip" aria-hidden onMouseEnter={() => setGripped(true)} onMouseLeave={() => setGripped(false)} />
                <Input value={r.name} maxLength={40} placeholder="Name, like Occasion" aria-label={`Name of filter ${i + 1}`} autoFocus={!r.name && !r.tags.length} onChange={(e) => patch(r.id, { name: e.target.value })} />
                <Select<string[]>
                  mode="multiple"
                  value={r.tags}
                  placeholder="Choose tags"
                  aria-label={`Tags of ${name}`}
                  options={tags.filter((t) => !elsewhere.has(t)).map((t) => ({ value: t, label: t }))}
                  notFoundContent="No more tags"
                  onChange={(next) => patch(r.id, { tags: next })}
                />
                <span className="pb-tools">
                  <Button size="small" type="text" icon={<ArrowUpOutlined />} disabled={i === 0} onClick={() => onChange(move(rows, i, i - 1))} aria-label={`Move ${name} up`} />
                  <Button size="small" type="text" icon={<ArrowDownOutlined />} disabled={i === rows.length - 1} onClick={() => onChange(move(rows, i, i + 1))} aria-label={`Move ${name} down`} />
                  <Button size="small" type="text" icon={<DeleteOutlined />} onClick={() => onChange(rows.filter((x) => x.id !== r.id))} aria-label={`Remove ${name}`} />
                </span>
              </li>
            );
          })}
        </ol>
      )}
      <Button icon={<PlusOutlined />} disabled={rows.length >= 20} onClick={() => onChange([...rows, filterRow()])}>
        Add filter
      </Button>
    </div>
  );
}
