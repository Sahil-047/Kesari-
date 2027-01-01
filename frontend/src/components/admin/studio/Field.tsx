"use client";

import { resized } from "@/lib/admin/mediaSrc";
import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Checkbox, Flex, Input, InputNumber, Select, Switch, Typography } from "antd";
import { useState } from "react";
import type { FieldDef } from "@/lib/cms/sections";
import { useMasters, type MediaRef, type TermKind } from "@/lib/admin/catalogue";
import { shopPath } from "@/lib/store/catalogue";
import MediaField from "./MediaField";

/**
 * One field definition renders the right control. CMS sections use the base
 * types; master lists add id pickers (term, products), tick boxes (checks) and repeaters (looks).
 */
export type AdminField =
  | FieldDef
  | (Omit<FieldDef, "type"> & {
      type: "term" | "terms" | "products" | "tags" | "looks" | "media-list" | "slug" | "parent-category" | "checks";
      kind?: TermKind;
    });

export function FieldLabel({ field }: { field: { label: string; hint?: string } }) {
  return (
    <div style={{ marginBottom: 6 }}>
      <Typography.Text strong style={{ fontSize: 13 }}>
        {field.label}
      </Typography.Text>
      {field.hint && (
        <Typography.Text type="secondary" style={{ display: "block", fontSize: 13 }}>
          {field.hint}
        </Typography.Text>
      )}
    </div>
  );
}

type Props = {
  field: AdminField;
  value: unknown;
  onChange: (v: unknown) => void;
  folder?: string;
  /** Id of the record being edited (so a category cannot pick itself as parent). */
  rowId?: string;
  /** Image/video fields pick from Files only, without uploading (page editor). */
  libraryOnly?: boolean;
};

export default function Field({ field, value, onChange, folder, rowId, libraryOnly }: Props) {
  const masters = useMasters();
  const str = typeof value === "string" ? value : "";

  switch (field.type) {
    case "textarea":
      return <Input.TextArea value={str} autoSize={{ minRows: 2, maxRows: 10 }} onChange={(e) => onChange(e.target.value)} />;
    case "link":
      return <LinkPicker value={str} onChange={onChange} />;
    case "slug":
      return <Input value={str} prefix={<Typography.Text type="secondary">/</Typography.Text>} placeholder="Generated from the name" onChange={(e) => onChange(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} />;
    case "number":
      return <InputNumber value={typeof value === "number" ? value : null} onChange={(v) => onChange(v ?? 0)} style={{ width: 160 }} />;
    case "boolean":
      return <Switch checked={Boolean(value)} onChange={onChange} />;
    case "select":
      // A blank choice ("As designed") shows its name.
      return <Select value={str || (field.options?.some((o) => o.value === "") ? "" : undefined)} options={field.options?.map((o) => ({ ...o }))} onChange={onChange} style={{ minWidth: 220 }} />;
    case "checks":
      return <Checkbox.Group value={Array.isArray(value) ? value : []} options={field.options?.map((o) => ({ ...o }))} onChange={onChange} />;
    case "image":
    case "video":
      return <MediaField kind={field.type} value={value as MediaRef | null} onChange={onChange} folder={folder} libraryOnly={libraryOnly} />;
    case "media-list":
      return <MediaField kind="any" multiple value={value as MediaRef[]} onChange={onChange} folder={folder} libraryOnly={libraryOnly} />;
    case "tags":
      return (
        <Select
          mode="tags"
          value={Array.isArray(value) ? value : []}
          onChange={onChange}
          tokenSeparators={[","]}
          placeholder="Type and press Enter"
          style={{ width: "100%" }}
        />
      );
    case "collection":
      return (
        <Select
          allowClear
          showSearch
          optionFilterProp="label"
          loading={!masters}
          value={str || undefined}
          onChange={(v) => onChange(v ?? "")}
          options={masters?.collections.map((c) => ({ value: c.slug, label: c.name }))}
          style={{ width: "100%" }}
        />
      );
    case "category":
      return (
        <Select
          allowClear
          showSearch
          optionFilterProp="label"
          loading={!masters}
          value={str || undefined}
          onChange={(v) => onChange(v ?? "")}
          options={masters?.categories.map((c) => ({
            value: c.slug,
            label: c.parent ? `${masters.categories.find((p) => p.id === c.parent)?.name ?? ""} › ${c.name}` : c.name,
          }))}
          style={{ width: "100%" }}
        />
      );
    case "product":
      return (
        <Select
          allowClear
          showSearch
          optionFilterProp="label"
          loading={!masters}
          value={str || undefined}
          onChange={(v) => onChange(v ?? "")}
          options={masters?.products.map((p) => ({ value: p.slug, label: p.name }))}
          style={{ width: "100%" }}
        />
      );
    case "term":
    case "terms": {
      const kind = "kind" in field ? field.kind : undefined;
      const options = masters?.terms.filter((t) => t.kind === kind).map((t) => ({ value: t.id, label: t.name }));
      return (
        <Select
          allowClear
          showSearch
          optionFilterProp="label"
          mode={field.type === "terms" ? "multiple" : undefined}
          loading={!masters}
          value={field.type === "terms" ? (Array.isArray(value) ? value : []) : str || undefined}
          onChange={(v) => onChange(v ?? null)}
          options={options}
          style={{ width: "100%" }}
        />
      );
    }
    case "parent-category": {
      // Only top-level categories can be parents; a category with children stays top-level.
      const hasChildren = Boolean(rowId && masters?.categories.some((c) => c.parent === rowId));
      return (
        <Select
          allowClear
          disabled={hasChildren}
          placeholder={hasChildren ? "Has subcategories, so it stays top-level" : "None: a top-level category"}
          value={str || undefined}
          onChange={(v) => onChange(v ?? null)}
          options={masters?.categories.filter((c) => !c.parent && c.id !== rowId).map((c) => ({ value: c.id, label: c.name }))}
          style={{ width: "100%" }}
        />
      );
    }
    case "products":
      return <ProductsPicker value={Array.isArray(value) ? (value as string[]) : []} onChange={onChange} />;
    case "looks":
      return <LooksField value={Array.isArray(value) ? (value as Look[]) : []} onChange={onChange} folder={folder} />;
    default:
      return <Input value={str} onChange={(e) => onChange(e.target.value)} />;
  }
}

/** Hand-ordered product list (collections): add, reorder, remove. */
function ProductsPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const masters = useMasters();
  const byId = new Map(masters?.products.map((p) => [p.id, p]));
  const move = (i: number, d: -1 | 1) => {
    const next = [...value];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  return (
    <Flex vertical gap={8}>
      <Select
        showSearch
        optionFilterProp="label"
        placeholder="Add a product…"
        value={null}
        loading={!masters}
        onChange={(id: string) => id && !value.includes(id) && onChange([...value, id])}
        options={masters?.products.filter((p) => !value.includes(p.id)).map((p) => ({ value: p.id, label: p.name }))}
      />
      {value.map((id, i) => {
        const p = byId.get(id);
        return (
          <Flex key={id} align="center" gap={10} className="studio-row-item">
            {p?.cover ? (
              // eslint-disable-next-line @next/next/no-img-element -- small preview
              <img {...resized(p.cover, 44)} alt="" width={36} height={44} loading="lazy" style={{ objectFit: "cover" }} />
            ) : null}
            <Typography.Text style={{ flex: 1 }} ellipsis>
              {p?.name ?? "Removed product"}
            </Typography.Text>
            <Button size="small" type="text" icon={<ArrowUpOutlined />} disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up" />
            <Button size="small" type="text" icon={<ArrowDownOutlined />} disabled={i === value.length - 1} onClick={() => move(i, 1)} aria-label="Move down" />
            <Button size="small" type="text" icon={<DeleteOutlined />} onClick={() => onChange(value.filter((x) => x !== id))} aria-label="Remove" />
          </Flex>
        );
      })}
    </Flex>
  );
}

type Look = { image: MediaRef | null; product?: string; caption?: string };

/** Editorial looks on a collection page: an image, the product it shows, a caption. */
function LooksField({ value, onChange, folder }: { value: Look[]; onChange: (v: Look[]) => void; folder?: string }) {
  const masters = useMasters();
  const set = (i: number, patch: Partial<Look>) => onChange(value.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  return (
    <Flex vertical gap={12}>
      {value.map((look, i) => (
        <div key={i} className="studio-repeater-item">
          <Flex justify="space-between" align="center" style={{ marginBottom: 8 }}>
            <Typography.Text strong>Look {i + 1}</Typography.Text>
            <Button size="small" type="text" icon={<DeleteOutlined />} onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="Remove look" />
          </Flex>
          <MediaField kind="image" value={look.image} onChange={(v) => set(i, { image: v as MediaRef | null })} folder={folder} />
          <Flex gap={8} style={{ marginTop: 8 }} wrap>
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="Product in this look"
              value={look.product || undefined}
              onChange={(v) => set(i, { product: v })}
              options={masters?.products.map((p) => ({ value: p.id, label: p.name }))}
              style={{ flex: "1 1 200px" }}
            />
            <Input placeholder="Caption (optional)" value={look.caption ?? ""} onChange={(e) => set(i, { caption: e.target.value })} style={{ flex: "1 1 200px" }} />
          </Flex>
        </div>
      ))}
      <Button icon={<PlusOutlined />} onClick={() => onChange([...value, { image: null }])}>
        Add look
      </Button>
    </Flex>
  );
}

/** Site pages a button can open besides products and categories (routes, not content). */
const SITE_PAGES = [
  { value: "/", label: "Home" },
  { value: "/shop", label: "All pieces" },
  { value: "/whats-new", label: "What's New" },
  { value: shopPath("women"), label: "Womenswear" },
  { value: shopPath("men"), label: "Menswear" },
  { value: "/collections", label: "Collections" },
  { value: "/weddings", label: "Weddings" },
  { value: "/world-of-kesari", label: "World of Kesari" },
  { value: "/#lookbook", label: "Lookbook" },
  { value: "/appointments", label: "Book an appointment" },
  { value: "/appointments?occasion=Bridal", label: "Book an appointment, for the bride" },
  { value: "/appointments?occasion=Groom", label: "Book an appointment, for the groom" },
  { value: "/client-care", label: "Client care" },
  { value: "/client-care#sizing", label: "Size guide" },
  { value: "/faq", label: "FAQs" },
  { value: "/policies", label: "Website Policies" },
  { value: "/wishlist", label: "Wishlist" },
  { value: "/bag", label: "Bag" },
];

/** An address typed or pasted by hand: a web page, an email, a phone number or a path on this site. */
function typedAddress(text: string): string {
  const t = text.trim();
  if (/^(https?:\/\/\S+\.\S+|mailto:\S+@\S+|tel:\+?[\d\s()-]+|\/(?![/\\])\S*)$/i.test(t)) return t;
  if (/^[^\s@/]+@[^\s@]+\.[^\s@]{2,}$/.test(t)) return `mailto:${t}`;
  return /^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/\S*)?$/i.test(t) ? `https://${t}` : "";
}

/**
 * Where a button leads: one of your products (active ones, opening the
 * product page), a category, a collection, a site page, or any address typed in.
 */
export function LinkPicker({ value, onChange, placeholder = "Choose a product" }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const masters = useMasters();
  const [typed, setTyped] = useState("");
  const address = typedAddress(typed);
  // Links saved before categories moved under their department (/shop/lehenga, /womenswear) still show their name.
  const moved = masters?.categories.find((c) => value === `/shop/${c.slug}`);
  const link = moved ? shopPath(moved.department, moved.slug) : value === "/womenswear" || value === "/menswear" ? `/shop${value}` : value;
  const options = [
    {
      label: "Products",
      title: "Products",
      options: (masters?.products ?? []).filter((p) => p.status === "active").map((p) => ({ value: `/product/${p.slug}`, label: p.name })),
    },
    {
      label: "Categories",
      title: "Categories",
      options: (masters?.categories ?? [])
        .filter((c) => c.isActive)
        .map((c) => ({
          value: shopPath(c.department, c.slug),
          label: c.parent ? `${masters?.categories.find((p) => p.id === c.parent)?.name ?? ""} › ${c.name}` : c.name,
        })),
    },
    {
      label: "Collections",
      title: "Collections",
      options: (masters?.collections ?? []).filter((c) => c.isActive).map((c) => ({ value: `/collections/${c.slug}`, label: c.name })),
    },
    { label: "Pages", title: "Pages", options: SITE_PAGES },
    // Its label holds what was typed, so the search always finds it.
    ...(address ? [{ label: "Address", title: "Address", options: [{ value: address, label: typed.trim() }] }] : []),
  ];
  return (
    <Select
      allowClear
      showSearch
      onSearch={setTyped}
      optionFilterProp="label"
      loading={!masters}
      placeholder={placeholder}
      value={link || undefined}
      onChange={(v) => onChange(v ?? "")}
      notFoundContent="Nothing matches. Paste a full web address to use it"
      options={options}
      style={{ width: "100%" }}
    />
  );
}
