"use client";

import { CopyOutlined, DeleteOutlined, ExportOutlined, PlusOutlined } from "@ant-design/icons";
import {
  Alert,
  App,
  AutoComplete,
  Button,
  Card,
  Empty,
  Flex,
  Input,
  InputNumber,
  Popconfirm,
  Select,
  Skeleton,
  Space,
  Switch,
  Typography,
} from "antd";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import ScreenHeader, { ScreenBody } from "@/components/admin/ScreenHeader";
import StatusTag from "@/components/admin/StatusTag";
import Field from "@/components/admin/studio/Field";
import MediaField, { Thumb } from "@/components/admin/studio/MediaField";
import { categoryOptions, categoryTree, invalidateMasters, STATUS_LABEL, useMasters, type AdminProduct, type MediaRef } from "@/lib/admin/catalogue";
import { api, ApiRequestError } from "@/lib/api/client";

type Values = Omit<AdminProduct, "id" | "updatedAt" | "category"> & { category: string };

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
  description: "",
  details: [],
  media: [],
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

function fromProduct(p: AdminProduct): Values {
  const rest: Partial<AdminProduct> = { ...p };
  delete rest.id;
  delete rest.updatedAt;
  return { ...EMPTY, ...(rest as Omit<AdminProduct, "id" | "updatedAt">), category: typeof p.category === "object" ? p.category.id : p.category, code: p.code ?? "" };
}

function toPayload(v: Values) {
  return {
    ...v,
    code: v.code || undefined,
    slug: v.slug || undefined,
    colour: v.colour || null,
    details: v.details.filter(Boolean),
    priceOptions: v.priceOptions.filter((o) => o.label),
    addOns: v.addOns.filter((a) => a.name),
  };
}

function Section({ title, extra, children }: { title: string; extra?: ReactNode; children: ReactNode }) {
  return (
    <Card size="small" title={title} extra={extra} className="studio-card">
      <Flex vertical gap={14}>
        {children}
      </Flex>
    </Card>
  );
}

function Labelled({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label style={{ display: "block" }}>
      <Typography.Text strong style={{ fontSize: 13, display: "block", marginBottom: 6 }}>
        {label}
      </Typography.Text>
      {children}
      {hint && (
        <Typography.Text type="secondary" style={{ fontSize: 12, display: "block", marginTop: 4 }}>
          {hint}
        </Typography.Text>
      )}
    </label>
  );
}

/**
 * Product editor, Shopify-style: content on the left, status and organisation
 * on the right, and a save bar whenever there are unsaved changes. A new
 * product starts by choosing its category (step 1 of the master tree).
 */
export default function ProductEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === "new";
  const router = useRouter();
  const { message } = App.useApp();
  const masters = useMasters();
  const [initial, setInitial] = useState<Values | null>(isNew ? EMPTY : null);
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
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load the product"));
  }, [id, isNew]);

  const dirty = useMemo(() => initial !== null && JSON.stringify(initial) !== JSON.stringify(v), [initial, v]);
  const set = <K extends keyof Values>(key: K, value: Values[K]) => setV((s) => ({ ...s, [key]: value }));
  const category = masters?.categories.find((c) => c.id === v.category);
  const termOptions = (kind: string) => masters?.terms.filter((t) => t.kind === kind).map((t) => ({ value: t.id, label: t.name }));

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const body = toPayload(v);
      const saved = isNew ? await api.post<AdminProduct>("/admin/products", body) : await api.patch<AdminProduct>(`/admin/products/${id}`, body);
      const values = fromProduct(saved);
      setInitial(values);
      setV(values);
      invalidateMasters();
      message.success(isNew ? "Product created" : "Saved · the site updates in a few seconds");
      if (isNew) router.replace(`/admin/products/${saved.id}`);
    } catch (e) {
      const d = e instanceof ApiRequestError && e.details?.[0];
      setError(d ? `${d.path}: ${d.message}` : e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const duplicate = async () => {
    const copy = await api.post<AdminProduct>(`/admin/products/${id}/duplicate`);
    message.success("Duplicated as a draft");
    router.push(`/admin/products/${copy.id}`);
  };

  const remove = async () => {
    await api.delete(`/admin/products/${id}`);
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
        <ScreenHeader title="Add product" crumbs={[{ href: "/admin/products", label: "Products" }]} description="Step 1 · Choose the category this piece belongs to." />
        <ScreenBody>
          {masters && !masters.categories.length ? (
            <Empty description="No categories yet">
              <Button type="primary" onClick={() => router.push("/admin/categories")}>
                Create a category
              </Button>
            </Empty>
          ) : (
            <Flex vertical gap={28}>
              {categoryTree(masters?.categories ?? []).map(({ top, children }) => (
                <section key={top.id}>
                  <Typography.Title level={5} style={{ marginTop: 0 }}>
                    {top.name}
                  </Typography.Title>
                  <div className="studio-choice-grid">
                    {/* A category with subcategories offers those; the parent stays pickable for general pieces. */}
                    {[...children, top].map((c) => (
                      <button key={c.id} type="button" className="studio-choice" onClick={() => set("category", c.id)}>
                        <Thumb media={c.image} size={120} />
                        <strong>{c === top && children.length ? `Other ${top.name.toLowerCase()}` : c.name}</strong>
                        <span>{c.parent ? `in ${top.name}` : c.department === "men" ? "Menswear" : "Womenswear"}</span>
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </Flex>
          )}
        </ScreenBody>
      </>
    );
  }

  const live = !isNew && initial.status === "active";

  return (
    <>
      <ScreenHeader
        title={v.name || "Untitled product"}
        crumbs={[{ href: "/admin/products", label: "Products" }]}
        crumbLabel={isNew ? "New" : v.name}
        meta={<StatusTag tone={v.status === "active" ? "solid" : "muted"}>{STATUS_LABEL[v.status]}</StatusTag>}
        actions={
          !isNew && (
            <Space wrap>
              {live && (
                <a href={`/product/${initial.slug}`} target="_blank" rel="noreferrer">
                  <Button icon={<ExportOutlined />}>View</Button>
                </a>
              )}
              <Button icon={<CopyOutlined />} onClick={duplicate}>
                Duplicate
              </Button>
              <Popconfirm title="Delete this product?" description="It is also removed from its collections." okText="Delete" okButtonProps={{ danger: true }} onConfirm={remove}>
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
        <div className="studio-editor">
          <div className="studio-editor-main">
            <Section title="Product">
              <Labelled label="Title">
                <Input value={v.name} onChange={(e) => set("name", e.target.value)} placeholder="Maharani Lehenga" />
              </Labelled>
              <Labelled label="Description">
                <Input.TextArea value={v.description} autoSize={{ minRows: 4, maxRows: 14 }} onChange={(e) => set("description", e.target.value)} />
              </Labelled>
              <Labelled label="Details" hint="One per line: fabric, inclusions, care.">
                <Input.TextArea value={v.details.join("\n")} autoSize={{ minRows: 2, maxRows: 8 }} onChange={(e) => set("details", e.target.value.split("\n"))} />
              </Labelled>
            </Section>

            <Section title="Media" extra={<Typography.Text type="secondary">Images and films · the first image is the cover</Typography.Text>}>
              <MediaField kind="any" multiple value={v.media} onChange={(m) => set("media", m as MediaRef[])} folder={`products/${v.slug || "new"}`} />
            </Section>

            <Section title="Pricing">
              <Labelled label="Price (INR)" hint="Shown in the visitor's currency at indicative rates.">
                <InputNumber min={0} precision={0} prefix="₹" value={v.priceInr} onChange={(n) => set("priceInr", n ?? 0)} style={{ width: 200 }} />
              </Labelled>
              <Labelled label="Price options" hint="Different ways to buy it, e.g. Saree only / Saree with blouse. The first is the default.">
                <Flex vertical gap={8}>
                  {v.priceOptions.map((o, i) => (
                    <Flex key={i} gap={8}>
                      <Input placeholder="Label" value={o.label} onChange={(e) => set("priceOptions", v.priceOptions.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                      <InputNumber min={0} prefix="₹" value={o.priceInr} onChange={(n) => set("priceOptions", v.priceOptions.map((x, j) => (j === i ? { ...x, priceInr: n ?? 0 } : x)))} style={{ width: 160 }} />
                      <Button type="text" icon={<DeleteOutlined />} onClick={() => set("priceOptions", v.priceOptions.filter((_, j) => j !== i))} aria-label="Remove option" />
                    </Flex>
                  ))}
                  <Button size="small" icon={<PlusOutlined />} onClick={() => set("priceOptions", [...v.priceOptions, { label: "", priceInr: v.priceInr }])} style={{ alignSelf: "flex-start" }}>
                    Add option
                  </Button>
                </Flex>
              </Labelled>
              <Labelled label="Add-ons" hint="Optional extras added on top, e.g. Dupatta.">
                <Flex vertical gap={8}>
                  {v.addOns.map((a, i) => (
                    <Flex key={i} gap={8}>
                      <Input placeholder="Name" value={a.name} onChange={(e) => set("addOns", v.addOns.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                      <InputNumber min={0} prefix="₹" value={a.priceInr} onChange={(n) => set("addOns", v.addOns.map((x, j) => (j === i ? { ...x, priceInr: n ?? 0 } : x)))} style={{ width: 160 }} />
                      <Button type="text" icon={<DeleteOutlined />} onClick={() => set("addOns", v.addOns.filter((_, j) => j !== i))} aria-label="Remove add-on" />
                    </Flex>
                  ))}
                  <Button size="small" icon={<PlusOutlined />} onClick={() => set("addOns", [...v.addOns, { name: "", priceInr: 0 }])} style={{ alignSelf: "flex-start" }}>
                    Add add-on
                  </Button>
                </Flex>
              </Labelled>
            </Section>

            <Section title="Sizes" extra={<Switch checked={v.sizing.enabled} onChange={(enabled) => set("sizing", { ...v.sizing, enabled })} />}>
              {v.sizing.enabled ? (
                <>
                  <Flex gap={12} wrap>
                    {SIZES.map((size) => {
                      const row = v.sizing.stock.find((s) => s.size === size);
                      return (
                        <Labelled key={size} label={size}>
                          <InputNumber
                            min={0}
                            precision={0}
                            value={row?.quantity ?? 0}
                            style={{ width: 80 }}
                            onChange={(q) =>
                              set("sizing", {
                                ...v.sizing,
                                stock: SIZES.map((s) => ({ size: s, quantity: s === size ? (q ?? 0) : (v.sizing.stock.find((x) => x.size === s)?.quantity ?? 0) })),
                              })
                            }
                          />
                        </Labelled>
                      );
                    })}
                  </Flex>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    Quantity 0 hides that size.
                  </Typography.Text>
                  <Flex align="center" gap={10}>
                    <Switch size="small" checked={v.sizing.allowCustom} onChange={(allowCustom) => set("sizing", { ...v.sizing, allowCustom })} />
                    <Typography.Text>Offer custom sizing (made to measure)</Typography.Text>
                  </Flex>
                </>
              ) : (
                <Typography.Text type="secondary">No size picker, e.g. for sarees.</Typography.Text>
              )}
            </Section>

            <Section title="Search engine listing">
              <Labelled label="URL handle" hint={`/product/${v.slug || "generated-from-the-title"}`}>
                <Field field={{ name: "slug", label: "", type: "slug" }} value={v.slug} onChange={(s) => set("slug", String(s))} />
              </Labelled>
              <Labelled label="Page title">
                <Input value={v.seo?.title ?? ""} placeholder={v.name} maxLength={120} showCount onChange={(e) => set("seo", { ...v.seo, title: e.target.value })} />
              </Labelled>
              <Labelled label="Meta description">
                <Input.TextArea value={v.seo?.description ?? ""} placeholder={v.description.slice(0, 160)} maxLength={320} showCount autoSize={{ minRows: 2 }} onChange={(e) => set("seo", { ...v.seo, description: e.target.value })} />
              </Labelled>
            </Section>
          </div>

          <div className="studio-editor-side">
            <Section title="Status">
              <Select
                value={v.status}
                onChange={(s) => set("status", s)}
                options={[
                  { value: "active", label: "Active · on the site" },
                  { value: "draft", label: "Draft · hidden" },
                  { value: "archived", label: "Archived" },
                ]}
              />
              <Select
                value={v.availability}
                onChange={(a) => set("availability", a)}
                options={[
                  { value: "ready", label: "Ready to ship" },
                  { value: "made-to-order", label: "Made to order" },
                ]}
              />
              <Flex align="center" gap={10}>
                <Switch size="small" checked={v.newArrival} onChange={(n) => set("newArrival", n)} />
                <Typography.Text>Show in What&apos;s New</Typography.Text>
              </Flex>
            </Section>

            <Section title="Organisation">
              <Labelled label="Category">
                <Select showSearch optionFilterProp="label" value={v.category || undefined} onChange={(c) => set("category", c)} options={categoryOptions(masters?.categories ?? [])} style={{ width: "100%" }} />
              </Labelled>
              <Labelled label="Garment type">
                <AutoComplete
                  value={v.garmentType}
                  onChange={(g) => set("garmentType", g)}
                  options={category?.garmentTypes.map((g) => ({ value: g, label: g.replace(/-/g, " ") }))}
                  placeholder="lehenga-set"
                  style={{ width: "100%" }}
                />
              </Labelled>
              <Labelled label="Product code">
                <Input value={v.code} placeholder="KES-018" onChange={(e) => set("code", e.target.value.toUpperCase())} />
              </Labelled>
            </Section>

            <Section title="Attributes" extra={<Link href="/admin/attributes">Manage</Link>}>
              <Labelled label="Crafts">
                <Select mode="multiple" value={v.crafts} onChange={(x) => set("crafts", x)} options={termOptions("craft")} optionFilterProp="label" style={{ width: "100%" }} />
              </Labelled>
              <Labelled label="Occasions">
                <Select mode="multiple" value={v.occasions} onChange={(x) => set("occasions", x)} options={termOptions("occasion")} optionFilterProp="label" style={{ width: "100%" }} />
              </Labelled>
              <Labelled label="Fabrics">
                <Select mode="multiple" value={v.fabrics} onChange={(x) => set("fabrics", x)} options={termOptions("fabric")} optionFilterProp="label" style={{ width: "100%" }} />
              </Labelled>
              <Labelled label="Colour (optional)" hint="Leave empty if the piece has no single colour; the colour line is then not shown.">
                <Select allowClear placeholder="No colour" value={v.colour || undefined} onChange={(x) => set("colour", x ?? undefined)} options={termOptions("colour")} optionFilterProp="label" showSearch style={{ width: "100%" }} />
              </Labelled>
            </Section>
          </div>
        </div>
      </ScreenBody>

      {(dirty || isNew) && (
        <div className="studio-savebar" role="region" aria-label="Unsaved changes">
          <Typography.Text strong>{isNew ? "New product" : "Unsaved changes"}</Typography.Text>
          <Space>
            <Button onClick={() => (isNew ? router.push("/admin/products") : setV(initial))}>Discard</Button>
            <Button type="primary" loading={saving} onClick={save} disabled={!v.name}>
              Save
            </Button>
          </Space>
        </div>
      )}
    </>
  );
}
