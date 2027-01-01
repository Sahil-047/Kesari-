"use client";

import { CloseOutlined, CopyOutlined, DeleteOutlined, ExportOutlined, PlusOutlined } from "@ant-design/icons";
import { Alert, App, Button, Checkbox, Empty, Input, InputNumber, Popconfirm, Select, Skeleton, Space, Switch, Typography } from "antd";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import ScreenHeader, { ScreenBody } from "@/components/admin/ScreenHeader";
import StatusTag from "@/components/admin/StatusTag";
import MediaField, { Thumb } from "@/components/admin/studio/MediaField";
import ProductTags, { PRODUCT_TAG_MAX_LENGTH } from "@/components/admin/studio/ProductTags";
import { categoryOptions, categoryTree, invalidateMasters, useMasters, type AdminProduct, type MediaRef } from "@/lib/admin/catalogue";
import { friendlyError } from "@/lib/admin/errors";
import { useLeaveGuard } from "@/lib/admin/useLeaveGuard";
import { api } from "@/lib/api/client";
import { DETAILS_MAX_BLOCKS, detailsToList, detailsToText, sortDetails } from "@/lib/productDetails";

type Values = Omit<AdminProduct, "id" | "updatedAt" | "category" | "details"> & { category: string; details: string };

const SIZES = ["XS", "S", "M", "L", "XL"];
const EMPTY: Values = {
  name: "",
  slug: "",
  code: "",
  category: "",
  garmentType: "",
  status: "draft",
  availability: "made-to-order",
  priceInr: 0,
  onSale: false,
  salePriceInr: 0,
  description: "",
  craftsmanship: "",
  details: "",
  media: [],
  tags: [],
  crafts: [],
  occasions: [],
  fabrics: [],
  colour: undefined,
  priceOptions: [],
  addOns: [],
  sizing: { enabled: true, allowCustom: true, stock: SIZES.map((size) => ({ size, quantity: 1 })) },
  newArrival: false,
  sortOrder: 0,
  seo: {},
};

/** API field names as this screen labels them, for error messages. */
const FIELD_LABELS: Record<string, string> = {
  name: "Title",
  slug: "URL handle",
  code: "Product code",
  category: "Category",
  garmentType: "Garment type",
  status: "Visibility",
  availability: "Availability",
  priceInr: "Price",
  salePriceInr: "Sale price",
  description: "Description",
  craftsmanship: "Craftsmanship",
  details: "Product details",
  media: "Photos and videos",
  tags: "Tags",
  priceOptions: "Price options",
  addOns: "Add-ons",
  sizing: "Sizes",
  seo: "Search listing",
};

function fromProduct(p: AdminProduct): Values {
  const rest: Partial<AdminProduct> = { ...p };
  delete rest.id;
  delete rest.updatedAt;
  return {
    ...EMPTY,
    ...rest,
    category: typeof p.category === "object" ? p.category.id : p.category,
    code: p.code ?? "",
    tags: p.tags ?? [],
    craftsmanship: p.craftsmanship ?? "",
    details: detailsToText(p.details ?? []),
  };
}

function toPayload(v: Values) {
  return {
    ...v,
    code: v.code || undefined,
    slug: v.slug || undefined,
    colour: v.colour || null,
    details: detailsToList(v.details),
    priceOptions: v.priceOptions.filter((o) => o.label),
    addOns: v.addOns.filter((a) => a.name),
  };
}

/** Preview of the handle the API makes from the title when none is typed. */
const slugFromTitle = (title: string) =>
  title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** A titled block of the form. One surface per block, no nested cards. */
function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <section className="pe-panel" aria-labelledby={id}>
      <header className="pe-panel-head">
        <h2 id={id}>{title}</h2>
        {action}
      </header>
      <div className="pe-panel-body">{children}</div>
    </section>
  );
}

/**
 * One labelled control. The label points at its input by id instead of wrapping
 * it: a wrapping <label> around rows of inputs and buttons made a click on the
 * label text press the first button inside (e.g. "remove option").
 */
function FormField({ label, htmlFor, note, children }: { label: string; htmlFor?: string; note?: string; children: ReactNode }) {
  const groupId = useId();
  return (
    <div className="pe-field" role={htmlFor ? undefined : "group"} aria-labelledby={htmlFor ? undefined : groupId}>
      <div className="pe-label-row">
        {htmlFor ? (
          <label htmlFor={htmlFor} className="pe-label">
            {label}
          </label>
        ) : (
          <span id={groupId} className="pe-label">
            {label}
          </span>
        )}
        {note && <span className="pe-note">{note}</span>}
      </div>
      {children}
    </div>
  );
}

/** A sale price has to be lower than the price. */
const tooHigh = ({ priceInr, salePriceInr = 0 }: { priceInr: number; salePriceInr?: number }) => salePriceInr > 0 && salePriceInr >= priceInr;

/** Rows of "name + price" (price options, add-ons) with add and remove. */
function PriceRows<T extends { priceInr: number; salePriceInr?: number }>({
  rows,
  sale,
  nameOf,
  withName,
  onChange,
  blank,
  namePlaceholder,
  addLabel,
  removeLabel,
}: {
  rows: T[];
  /** Each row has a sale price too. */
  sale?: boolean;
  nameOf: (row: T) => string;
  withName: (row: T, name: string) => T;
  onChange: (rows: T[]) => void;
  blank: () => T;
  namePlaceholder: string;
  addLabel: string;
  removeLabel: string;
}) {
  const update = (i: number, row: T) => onChange(rows.map((x, j) => (j === i ? row : x)));
  return (
    <div className="pe-rows">
      {rows.map((row, i) => (
        <div key={i} className="pe-row" data-sale={sale || undefined}>
          <Input placeholder={namePlaceholder} value={nameOf(row)} onChange={(e) => update(i, withName(row, e.target.value))} aria-label={`${namePlaceholder} ${i + 1}`} />
          <InputNumber
            min={0}
            precision={0}
            prefix="₹"
            value={row.priceInr}
            onChange={(n) => update(i, { ...row, priceInr: n ?? 0 })}
            aria-label={`Price ${i + 1}`}
            className="pe-row-price"
          />
          {sale && (
            <InputNumber
              min={0}
              precision={0}
              prefix="₹"
              placeholder="Sale"
              value={row.salePriceInr || null}
              onChange={(n) => update(i, { ...row, salePriceInr: n ?? 0 })}
              status={tooHigh(row) ? "error" : undefined}
              aria-label={`Sale price ${i + 1}`}
              className="pe-row-price"
            />
          )}
          <Button type="text" icon={<CloseOutlined />} onClick={() => onChange(rows.filter((_, j) => j !== i))} aria-label={`${removeLabel} ${i + 1}`} />
        </div>
      ))}
      <Button type="dashed" icon={<PlusOutlined />} onClick={() => onChange([...rows, blank()])} className="pe-add">
        {addLabel}
      </Button>
    </div>
  );
}

/** The pasted details as the product page will sort them. */
function DetailsPreview({ text }: { text: string }) {
  const { groups, notes, care } = useMemo(() => sortDetails(text), [text]);
  if (!groups.length && !notes.length && !care.length) return null;
  return (
    <div className="pe-details-preview" role="group" aria-label="How the details show on the product page">
      <span className="pe-note">On the product page</span>
      {groups.map((g, i) => (
        <div key={i}>
          {g.title && <strong>{g.title}</strong>}
          <dl>
            {g.rows.map((r, j) => (
              <div key={j}>
                <dt>{r.label}</dt>
                <dd>{r.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
      {notes.length > 0 && (
        <ul>
          {notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
      {care.length > 0 && (
        <dl>
          <div>
            <dt>Care</dt>
            <dd>{care.join(" · ")}</dd>
          </div>
        </dl>
      )}
    </div>
  );
}

/**
 * Product editor: content on the left, visibility and organisation on the
 * right, and a save bar while there are unsaved changes. A new product starts
 * by choosing its category. Attributes (crafts, occasions, fabrics, colour)
 * are kept from the saved product.
 */
export default function ProductEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === "new";
  const router = useRouter();
  const { message } = App.useApp();
  const masters = useMasters();
  const [initial, setInitial] = useState<Values | null>(isNew ? EMPTY : null);
  /** When the product was last saved, as this editor loaded it: a newer save by someone else is refused. */
  const [baseVersion, setBaseVersion] = useState<string | undefined>();
  const [v, setV] = useState<Values>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isNew) return;
    api
      .get<AdminProduct>(`/admin/products/${id}`)
      .then((p) => {
        const values = fromProduct(p);
        setInitial(values);
        setV(values);
        setBaseVersion(p.updatedAt);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load the product"));
  }, [id, isNew]);

  const dirty = useMemo(() => initial !== null && JSON.stringify(initial) !== JSON.stringify(v), [initial, v]);
  // Closing the tab or following a link with unsaved work asks first.
  useLeaveGuard(dirty && !saving);
  const set = <K extends keyof Values>(key: K, value: Values[K]) => setV((s) => ({ ...s, [key]: value }));

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const body = toPayload(v);
      const tagsChanged = JSON.stringify(initial?.tags) !== JSON.stringify(v.tags);
      // Only stock counts changed here are sent: shop orders take pieces out while this screen is open.
      const loaded = new Map(initial?.sizing.stock.map((r) => [r.size, r.quantity]));
      const editedStock = v.sizing.stock.filter((r) => loaded.get(r.size) !== r.quantity);
      const sizingChanged =
        editedStock.length > 0 || initial?.sizing.enabled !== v.sizing.enabled || initial?.sizing.allowCustom !== v.sizing.allowCustom;
      const patch = {
        ...body,
        tags: tagsChanged ? body.tags : undefined,
        sizing: sizingChanged ? { ...v.sizing, stock: editedStock } : undefined,
      };
      const saved = isNew
        ? await api.post<AdminProduct>("/admin/products", body)
        : await api.patch<AdminProduct>(`/admin/products/${id}`, patch, { baseVersion });
      const values = fromProduct(saved);
      setInitial(values);
      setV(values);
      setBaseVersion(saved.updatedAt);
      invalidateMasters();
      message.success(isNew ? "Product created" : "Saved · the site updates in a few seconds");
      if (isNew) router.replace(`/admin/products/${saved.id}`);
    } catch (e) {
      // Shown at the top and as a toast, so it is seen wherever the page is scrolled.
      const text = friendlyError(e, FIELD_LABELS, "Could not save the product");
      setError(text);
      message.error(text);
    } finally {
      setSaving(false);
    }
  };

  const duplicate = async () => {
    try {
      const copy = await api.post<AdminProduct>(`/admin/products/${id}/duplicate`);
      message.success("Duplicated · the copy is not active yet");
      router.push(`/admin/products/${copy.id}`);
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Could not duplicate the product");
    }
  };

  const remove = async () => {
    try {
      await api.delete(`/admin/products/${id}`);
    } catch (e) {
      // Previously a failure (e.g. no delete permission) did nothing visible.
      message.error(e instanceof Error ? e.message : "Could not delete the product");
      return;
    }
    invalidateMasters();
    message.success("Product deleted");
    router.push("/admin/products");
  };

  if (!initial) {
    return (
      <ScreenBody>
        {error ? <Alert type="error" showIcon title={error} /> : <Skeleton active paragraph={{ rows: 10 }} />}
      </ScreenBody>
    );
  }

  // Step 1 for a new product: choose its category.
  if (isNew && !v.category) {
    return (
      <>
        <ScreenHeader title="Add product" crumbs={[{ href: "/admin/products", label: "Products" }]} />
        <ScreenBody>
          {masters && !masters.categories.length ? (
            <Empty description="No categories yet">
              <Button type="primary" onClick={() => router.push("/admin/categories")}>
                Create a category
              </Button>
            </Empty>
          ) : (
            // One grid, side by side. A category with subcategories offers those; the parent stays pickable for general pieces.
            <div className="studio-choice-grid">
              {categoryTree(masters?.categories ?? []).flatMap(({ top, children }) =>
                [...children, top].map((c) => (
                  <button key={c.id} type="button" className="studio-choice" onClick={() => set("category", c.id)}>
                    <Thumb media={c.image} size={120} />
                    <strong>{c === top && children.length ? `Other ${top.name.toLowerCase()}` : c.name}</strong>
                    <span>{c.parent ? `in ${top.name}` : c.department === "men" ? "Menswear" : "Womenswear"}</span>
                  </button>
                )),
              )}
            </div>
          )}
        </ScreenBody>
      </>
    );
  }

  const live = !isNew && initial.status === "active";
  const active = v.status === "active";
  const canSave = Boolean(v.name.trim());
  const tagsTooLong = v.tags.some((tag) => tag.length > PRODUCT_TAG_MAX_LENGTH);
  const saleTooHigh = v.onSale && [v, ...v.priceOptions].some(tooHigh);
  const detailError = detailsToList(v.details).length > DETAILS_MAX_BLOCKS ? "This is too long. Remove some of the empty lines or text." : null;

  return (
    <>
      <ScreenHeader
        title={v.name || "New product"}
        crumbs={[{ href: "/admin/products", label: "Products" }]}
        crumbLabel={isNew ? "New" : v.name}
        meta={!isNew && <StatusTag tone={live ? "solid" : "muted"}>{live ? "Active" : "Not active"}</StatusTag>}
        actions={
          !isNew && (
            <Space wrap>
              {live && (
                <Button icon={<ExportOutlined />} href={`/product/${initial.slug}`} target="_blank">
                  View on site
                </Button>
              )}
              <Button icon={<CopyOutlined />} onClick={duplicate}>
                Duplicate
              </Button>
              <Popconfirm title="Delete this product?" description="It is also removed from its collections. This cannot be undone." okText="Delete" okButtonProps={{ danger: true }} onConfirm={remove}>
                <Button danger icon={<DeleteOutlined />}>
                  Delete
                </Button>
              </Popconfirm>
            </Space>
          )
        }
      />
      <ScreenBody>
        {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} closable={{ onClose: () => setError(null) }} />}
        <div className="pe-layout">
          <div className="pe-main">
            <Panel title="Details">
              <FormField label="Title" htmlFor="pe-name">
                <Input id="pe-name" value={v.name} onChange={(e) => set("name", e.target.value)} placeholder="Maharani Lehenga" status={!canSave && !isNew ? "error" : undefined} />
              </FormField>
              <FormField label="Description" htmlFor="pe-description">
                <Input.TextArea id="pe-description" value={v.description} autoSize={{ minRows: 4, maxRows: 14 }} onChange={(e) => set("description", e.target.value)} />
              </FormField>
              <FormField label="Product details" htmlFor="pe-details" note="Paste anything; it is sorted for you">
                <Input.TextArea
                  id="pe-details"
                  value={v.details}
                  placeholder={"Fabric: Raw silk\nTrousers: Silk\nDry clean only"}
                  autoSize={{ minRows: 4, maxRows: 14 }}
                  onChange={(e) => set("details", e.target.value)}
                />
                <DetailsPreview text={v.details} />
                {detailError && <Typography.Text type="danger">{detailError}</Typography.Text>}
              </FormField>
              <FormField label="Craftsmanship" htmlFor="pe-craftsmanship">
                <Input.TextArea
                  id="pe-craftsmanship"
                  value={v.craftsmanship}
                  maxLength={4000}
                  autoSize={{ minRows: 4, maxRows: 14 }}
                  onChange={(e) => set("craftsmanship", e.target.value)}
                />
              </FormField>
            </Panel>

            <Panel title="Photos and videos" action={<span className="pe-note">First image is the cover</span>}>
              <MediaField kind="any" multiple value={v.media} onChange={(m) => set("media", m as MediaRef[])} folder={`products/${v.slug || "new"}`} />
            </Panel>

            <Panel title="Price">
              <FormField label="Price" htmlFor="pe-price" note="Optional">
                <InputNumber id="pe-price" min={0} precision={0} prefix="₹" value={v.priceInr || null} onChange={(n) => set("priceInr", n ?? 0)} className="pe-price" />
              </FormField>
              <Checkbox checked={v.onSale} onChange={(e) => set("onSale", e.target.checked)}>
                On sale
                <span className="pe-check-note">{v.onSale ? "The price is crossed out beside the sale price" : "Tick to set a sale price"}</span>
              </Checkbox>
              {v.onSale && (
                <FormField label="Sale price" htmlFor="pe-sale-price" note={v.priceOptions.length ? "Options have their own below" : undefined}>
                  <InputNumber id="pe-sale-price" min={0} precision={0} prefix="₹" value={v.salePriceInr || null} onChange={(n) => set("salePriceInr", n ?? 0)} status={tooHigh(v) ? "error" : undefined} className="pe-price" />
                </FormField>
              )}
              {saleTooHigh && <Typography.Text type="danger">A sale price must be lower than its price.</Typography.Text>}
              <FormField label="Price options" note="The first is the default">
                <PriceRows
                  rows={v.priceOptions}
                  sale={v.onSale}
                  nameOf={(o) => o.label}
                  withName={(o, label) => ({ ...o, label })}
                  onChange={(rows) => set("priceOptions", rows)}
                  blank={() => ({ label: "", priceInr: v.priceInr })}
                  namePlaceholder="Option, e.g. Saree with blouse"
                  addLabel="Add price option"
                  removeLabel="Remove option"
                />
              </FormField>
              <FormField label="Add-ons">
                <PriceRows
                  rows={v.addOns}
                  nameOf={(a) => a.name}
                  withName={(a, name) => ({ ...a, name })}
                  onChange={(rows) => set("addOns", rows)}
                  blank={() => ({ name: "", priceInr: 0 })}
                  namePlaceholder="Add-on, e.g. Dupatta"
                  addLabel="Add add-on"
                  removeLabel="Remove add-on"
                />
              </FormField>
            </Panel>

            <Panel
              title="Sizes"
              action={
                <Switch
                  checked={v.sizing.enabled}
                  onChange={(enabled) => set("sizing", { ...v.sizing, enabled })}
                  aria-label="Offer sizes"
                  checkedChildren="On"
                  unCheckedChildren="Off"
                />
              }
            >
              {v.sizing.enabled ? (
                <>
                  <FormField label="Pieces in stock" note="0 allows enquiries only">
                    <div className="pe-sizes">
                      {SIZES.map((size) => {
                        const qty = v.sizing.stock.find((s) => s.size === size)?.quantity ?? 0;
                        return (
                          <div key={size} className="pe-size" data-empty={qty === 0 || undefined}>
                            <label htmlFor={`pe-size-${size}`}>{size}</label>
                            <InputNumber
                              id={`pe-size-${size}`}
                              min={0}
                              precision={0}
                              value={qty}
                              onChange={(q) =>
                                set("sizing", {
                                  ...v.sizing,
                                  stock: SIZES.map((s) => ({ size: s, quantity: s === size ? (q ?? 0) : (v.sizing.stock.find((x) => x.size === s)?.quantity ?? 0) })),
                                })
                              }
                            />
                          </div>
                        );
                      })}
                    </div>
                  </FormField>
                  <Checkbox checked={v.sizing.allowCustom} onChange={(e) => set("sizing", { ...v.sizing, allowCustom: e.target.checked })}>
                    Offer custom sizing (made to measure)
                  </Checkbox>
                </>
              ) : (
                <p className="pe-empty">Sizes are hidden on the product page. Customers can still enquire about this piece.</p>
              )}
            </Panel>

            <Panel title="Search listing">
              <FormField label="URL handle" htmlFor="pe-slug" note={`/product/${v.slug || slugFromTitle(v.name) || "…"}`}>
                <Input
                  id="pe-slug"
                  value={v.slug}
                  placeholder="Made from the title"
                  onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
                />
              </FormField>
              <FormField label="Page title" htmlFor="pe-seo-title" note={`${(v.seo?.title ?? "").length} / 120`}>
                <Input id="pe-seo-title" value={v.seo?.title ?? ""} placeholder={v.name} maxLength={120} onChange={(e) => set("seo", { ...v.seo, title: e.target.value })} />
              </FormField>
              {/* Counters sit in the label row: antd's own textarea counter is absolutely
                  positioned under an auto-sizing box and overlapped the panel edge. */}
              <FormField label="Meta description" htmlFor="pe-seo-desc" note={`${(v.seo?.description ?? "").length} / 320`}>
                <Input.TextArea id="pe-seo-desc" value={v.seo?.description ?? ""} placeholder={v.description.slice(0, 160)} maxLength={320} autoSize={{ minRows: 2, maxRows: 6 }} onChange={(e) => set("seo", { ...v.seo, description: e.target.value })} />
              </FormField>
            </Panel>
          </div>

          <aside className="pe-side">
            <Panel title="Visibility">
              <Checkbox checked={active} onChange={(e) => set("status", e.target.checked ? "active" : "draft")}>
                Active
                <span className="pe-check-note">{active ? "Shown on the site" : "Not shown on the site"}</span>
              </Checkbox>
              <Checkbox checked={v.newArrival} onChange={(e) => set("newArrival", e.target.checked)}>
                Show in What&apos;s New
              </Checkbox>
              <FormField label="Availability" htmlFor="pe-availability">
                <Select<Values["availability"] | undefined>
                  id="pe-availability"
                  allowClear
                  placeholder="Not set"
                  value={v.availability}
                  onChange={(availability) => set("availability", availability ?? null)}
                  options={[
                    { value: "made-to-order", label: "Made to order" },
                    { value: "ready", label: "Ready to ship" },
                  ]}
                />
              </FormField>
            </Panel>

            <Panel title="Organisation">
              <FormField label="Category" htmlFor="pe-category">
                <Select id="pe-category" showSearch optionFilterProp="label" value={v.category || undefined} onChange={(c) => set("category", c)} options={categoryOptions(masters?.categories ?? [])} />
              </FormField>
              <FormField label="Garment type" htmlFor="pe-garment">
                <Input id="pe-garment" value={v.garmentType} onChange={(e) => set("garmentType", e.target.value)} placeholder="Lehenga set" />
              </FormField>
              <FormField label="Product code" htmlFor="pe-code">
                <Input id="pe-code" value={v.code} placeholder="KES-018" onChange={(e) => set("code", e.target.value.toUpperCase())} />
              </FormField>
              <FormField label="Tags" htmlFor="pe-tags" note="Only tags chosen as website filters, under Tags, are shown to customers.">
                <ProductTags mode="add" id="pe-tags" value={v.tags} onChange={(tags) => set("tags", tags)} disabled={saving} />
                {tagsTooLong && <Typography.Text type="danger">Tags must be 40 characters or fewer.</Typography.Text>}
              </FormField>
            </Panel>

            {/* Save sits under Organisation, in the side column (sticky with it on desktop). */}
            {(dirty || isNew) && (
              <div className="pe-savebar" role="region" aria-label="Save changes">
                <span className="pe-savebar-text">{!canSave ? "Add a title to save" : isNew ? "New product, not saved yet" : "Unsaved changes"}</span>
                <div className="pe-savebar-actions">
                  <Button className="studio-discard" onClick={() => (isNew ? router.push("/admin/products") : setV(initial))} disabled={saving}>
                    Discard
                  </Button>
                  <Button className="studio-save" type="primary" loading={saving} onClick={save} disabled={!canSave || tagsTooLong || saleTooHigh || Boolean(detailError)}>
                    Save
                  </Button>
                </div>
              </div>
            )}
          </aside>
        </div>

      </ScreenBody>
    </>
  );
}
