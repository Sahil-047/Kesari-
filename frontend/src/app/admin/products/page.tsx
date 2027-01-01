"use client";

import TableSkeleton, { tableLoading } from "@/components/admin/TableSkeleton";
import { DeleteOutlined, LeftOutlined, PlusOutlined, RightOutlined } from "@ant-design/icons";
import { Alert, App, Button, Empty, Input, Modal, Popconfirm, Segmented, Select, Space, Table, Typography, type TableColumnsType } from "antd";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import ScreenHeader, { ScreenBody } from "@/components/admin/ScreenHeader";
import StatusTag from "@/components/admin/StatusTag";
import { Thumb } from "@/components/admin/studio/MediaField";
import ProductSearch, { filterQuery, NO_FILTERS, readFilters, type ProductFilters } from "@/components/admin/studio/ProductSearch";
import ProductTags, { PRODUCT_TAG_MAX_LENGTH } from "@/components/admin/studio/ProductTags";
import { productPrice } from "@/lib/admin/format";
import { sellingPrice, invalidateMasters, STATUS_LABEL, useMasters, type AdminProduct, type ProductStatus } from "@/lib/admin/catalogue";
import { api, ApiRequestError, type CursorMeta } from "@/lib/api/client";

const TONE = { active: "solid", draft: "muted", archived: "soft" } as const;
const PAGE_SIZE = 25;

/** Where the current page starts: nothing (first page), after a row, or before a row. */
type Cursor = { after?: string; before?: string };
const FIRST_PAGE: { cursor: Cursor; pageNo: number } = { cursor: {}, pageNo: 1 };
type TagOperation = "add" | "remove";
type TagDialog = { operation: TagOperation; ids: string[]; available: string[] };
/** "Add to collection": a new one by name, or one that exists. */
type CollectionDialog = { ids: string[]; mode: "new" | "existing"; name: string; collection?: string };

/** Products index: one search bar for everything, and actions on selected rows. */
export default function ProductsPage() {
  const router = useRouter();
  const { message } = App.useApp();
  const masters = useMasters();
  const pathname = usePathname();
  const params = useSearchParams().toString();
  // The page address follows the filters a moment late, so they live here and
  // are read back only when the address changes by itself (menu link, Back).
  const [{ address, filters }, setView] = useState(() => ({ address: params, filters: readFilters(new URLSearchParams(params)) }));
  const [seenParams, setSeenParams] = useState(params);
  if (seenParams !== params) {
    setSeenParams(params);
    if (params !== address) setView({ address: params, filters: readFilters(new URLSearchParams(params)) });
  }
  // A page number only means something for the filters it was reached with.
  const [paging, setPaging] = useState<{ address: string; cursor: Cursor; pageNo: number }>({ address, cursor: {}, pageNo: 1 });
  const { cursor, pageNo } = paging.address === address ? paging : FIRST_PAGE;
  const [rows, setRows] = useState<AdminProduct[]>([]);
  const [meta, setMeta] = useState<CursorMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [tagDialog, setTagDialog] = useState<TagDialog | null>(null);
  const [bulkTags, setBulkTags] = useState<string[]>([]);
  const [tagError, setTagError] = useState<string | null>(null);
  const [savingTags, setSavingTags] = useState(false);
  const [tagRevision, setTagRevision] = useState(0);
  const [collectionDialog, setCollectionDialog] = useState<CollectionDialog | null>(null);
  const [collectionError, setCollectionError] = useState<string | null>(null);
  const [savingCollection, setSavingCollection] = useState(false);
  const latestLoad = useRef(0);

  const load = useCallback(async () => {
    const request = ++latestLoad.current;
    setLoading(true);
    try {
      const r = await api.cursor<AdminProduct>("/admin/products", {
        limit: PAGE_SIZE,
        ...cursor,
        ...filterQuery(filters),
      });
      if (request !== latestLoad.current) return;
      if (r.items.length === 0 && (cursor.after || cursor.before)) {
        setPaging({ address, ...FIRST_PAGE });
        setSelected([]);
        return;
      }
      setRows(r.items);
      setMeta(r.meta);
      setError(null);
    } catch (e) {
      if (request === latestLoad.current) setError(e instanceof Error ? e.message : "Could not load products");
    } finally {
      if (request === latestLoad.current) setLoading(false);
    }
  }, [cursor, filters, address]);

  const setFilters = useCallback(
    (f: ProductFilters) => {
      const next = new URLSearchParams();
      for (const [key, value] of Object.entries(filterQuery(f))) {
        if (value !== undefined) [value].flat().forEach((v) => next.append(key, String(v)));
      }
      setSelected([]);
      setView({ address: next.toString(), filters: f });
      window.history.replaceState(null, "", next.size ? `${pathname}?${next}` : pathname);
    },
    [pathname],
  );
  const filtered = address !== "";
  const next = () => {
    if (!meta?.nextCursor) return;
    setPaging({ address, cursor: { after: meta.nextCursor }, pageNo: pageNo + 1 });
    setSelected([]);
  };
  const prev = () => {
    if (!meta?.prevCursor) return;
    setPaging({ address, cursor: { before: meta.prevCursor }, pageNo: Math.max(1, pageNo - 1) });
    setSelected([]);
  };
  const from = (pageNo - 1) * PAGE_SIZE + (rows.length ? 1 : 0);
  const to = (pageNo - 1) * PAGE_SIZE + rows.length;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch when filters change
    load();
  }, [load]);

  const bulk = async (to: ProductStatus) => {
    try {
      const { updated } = await api.post<{ updated: number }>("/admin/products/bulk-status", { ids: selected, status: to });
      message.success(`${updated} product${updated === 1 ? "" : "s"} set to ${STATUS_LABEL[to].toLowerCase()}`);
      setSelected([]);
      invalidateMasters();
      load();
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Could not update");
    }
  };

  const openTags = (operation: TagOperation) => {
    const available = rows.filter((row) => selected.includes(row.id)).flatMap((row) => row.tags ?? []);
    setTagDialog({ operation, ids: selected, available: [...new Set(available)].sort() });
    setBulkTags([]);
    setTagError(null);
  };

  const tagsTooLong = bulkTags.some((value) => value.length > PRODUCT_TAG_MAX_LENGTH);
  const saveTags = async () => {
    if (!tagDialog || savingTags || bulkTags.length === 0 || tagsTooLong) return;
    setSavingTags(true);
    setTagError(null);
    const { operation, ids } = tagDialog;
    try {
      const { requested, matched, changed } = await api.post<{ requested: number; matched: number; changed: number }>(
        "/admin/products/bulk-tags",
        { operation, ids, tags: bulkTags },
      );
      const missing = requested - matched;
      const unchanged = matched - changed;
      const summary = `Updated ${changed} of ${requested} selected products.`;
      const skipped = unchanged
        ? operation === "add" ? ` ${unchanged} already had all selected tags.` : ` ${unchanged} had none of the selected tags.`
        : "";
      const missingText = missing ? ` ${missing} could not be found.` : "";
      message.success(summary + skipped + missingText);
      setTagDialog(null);
      setSelected([]);
      setTagRevision((value) => value + 1);
      void load();
    } catch (e) {
      const detail = e instanceof ApiRequestError ? e.details?.[0] : undefined;
      setTagError(detail?.message ?? (e instanceof Error ? e.message : "Could not update tags"));
    } finally {
      setSavingTags(false);
    }
  };

  const openCollection = () => {
    setCollectionDialog({ ids: selected, mode: masters?.collections.length ? "existing" : "new", name: "" });
    setCollectionError(null);
  };
  const collectionReady = collectionDialog
    ? collectionDialog.mode === "new" ? collectionDialog.name.trim().length > 0 : Boolean(collectionDialog.collection)
    : false;

  /** Puts the selected products in a collection: a new one, or after the ones already in it. */
  const saveCollection = async () => {
    if (!collectionDialog || !collectionReady || savingCollection) return;
    const { ids, mode, name, collection } = collectionDialog;
    setSavingCollection(true);
    setCollectionError(null);
    try {
      if (mode === "new") {
        const title = name.trim();
        await api.post("/admin/collections", { name: title, products: ids, isActive: true });
        message.success(`Collection "${title}" created with ${ids.length} product${ids.length === 1 ? "" : "s"}. Add a banner photo in Collections.`);
      } else {
        const target = masters?.collections.find((c) => c.id === collection);
        if (!target) throw new Error("That collection no longer exists. Choose another.");
        // The API adds to the collection as it is now, so products others added meanwhile stay.
        const { added, already } = await api.post<{ added: number; already: number }>(`/admin/collections/${target.id}/products`, { ids });
        message.success(
          added
            ? `${added} product${added === 1 ? "" : "s"} added to "${target.name}".${already ? ` ${already} ${already === 1 ? "was" : "were"} already in it.` : ""}`
            : `All of them are already in "${target.name}".`,
        );
      }
      setCollectionDialog(null);
      setSelected([]);
      invalidateMasters();
    } catch (e) {
      const detail = e instanceof ApiRequestError ? e.details?.[0] : undefined;
      setCollectionError(detail?.message ?? (e instanceof Error ? e.message : "Could not save the collection"));
    } finally {
      setSavingCollection(false);
    }
  };

  /** Deletes products one by one (the API deletes by id) and reports what failed. */
  const removeProducts = async (ids: string[]) => {
    const results = await Promise.allSettled(ids.map((id) => api.delete(`/admin/products/${id}`)));
    const failed = results.filter((r): r is PromiseRejectedResult => r.status === "rejected");
    const done = ids.length - failed.length;
    if (done) message.success(`${done} product${done === 1 ? "" : "s"} deleted`);
    if (done) setTagRevision((value) => value + 1);
    if (failed.length) {
      const reason = failed[0].reason instanceof Error ? failed[0].reason.message : "Could not delete";
      message.error(`${failed.length} could not be deleted: ${reason}`);
    }
    // Keep the ones that failed selected so they can be retried.
    const failedIds = ids.filter((_, i) => results[i].status === "rejected");
    setSelected((s) => s.filter((id) => !ids.includes(id) || failedIds.includes(id)));
    invalidateMasters();
    load();
  };

  /** "Menswear › Sherwanis" for a subcategory, "Lehengas" for a top-level one. */
  const categoryPath = (p: AdminProduct) => {
    if (typeof p.category !== "object" || !p.category) return "—";
    const id = p.category.id;
    const own = masters?.categories.find((c) => c.id === id);
    const parent = own?.parent ? masters?.categories.find((c) => c.id === own.parent) : undefined;
    return parent ? `${parent.name} › ${p.category.name}` : p.category.name;
  };

  const columns: TableColumnsType<AdminProduct> = [
    {
      key: "thumb",
      width: 64,
      render: (_, p) => {
        return <Thumb media={p.media.find((m) => m.kind === "image") ?? p.media[0]} size={44} />;
      },
    },
    {
      key: "name",
      title: "Product",
      // No width: this column takes whatever the fixed columns leave (min. via scroll.x).
      render: (_, p) => (
        <div style={{ minWidth: 0 }}>
          <Typography.Text strong ellipsis={{ tooltip: p.name }} style={{ display: "block" }}>
            {p.name}
          </Typography.Text>
          <Typography.Text type="secondary" ellipsis style={{ display: "block", fontSize: 13 }}>
            {[p.code, p.garmentType.replace(/-/g, " ")].filter(Boolean).join(" · ")}
          </Typography.Text>
          {Boolean(p.tags?.length) && (
            <Typography.Text type="secondary" ellipsis={{ tooltip: p.tags.join(", ") }} style={{ display: "block", fontSize: 13 }}>
              Tags · {p.tags.join(", ")}
            </Typography.Text>
          )}
        </div>
      ),
    },
    { key: "status", title: "Status", width: 110, render: (_, p) => <StatusTag tone={TONE[p.status]}>{STATUS_LABEL[p.status]}</StatusTag> },
    { key: "availability", title: "Availability", width: 140, render: (_, p) => <span className="studio-nowrap">{p.availability === "ready" ? "Ready to ship" : p.availability === "made-to-order" ? "Made to order" : "—"}</span> },
    { key: "category", title: "Category", width: 150, ellipsis: true, render: (_, p) => categoryPath(p) },
    { key: "price", title: "Price", width: 120, align: "right", render: (_, p) => <span className="studio-num studio-nowrap">{productPrice(sellingPrice(p) || (p.priceOptions?.[0] && sellingPrice({ ...p.priceOptions[0], onSale: p.onSale })))}{p.onSale && <small className="studio-sale">On sale</small>}</span> },
    {
      key: "actions",
      width: 56,
      align: "center",
      // Clicks here must not open the product (the whole row is a link to the editor).
      onCell: () => ({ onClick: (e) => e.stopPropagation() }),
      render: (_, p) => (
        <Popconfirm
          title="Delete this product?"
          description="It is also removed from its collections. This cannot be undone."
          okText="Delete"
          okButtonProps={{ danger: true }}
          onConfirm={() => removeProducts([p.id])}
        >
          <Button type="text" danger icon={<DeleteOutlined />} aria-label={`Delete ${p.name}`} />
        </Popconfirm>
      ),
    },
  ];

  const noCategories = masters && masters.categories.length === 0;

  return (
    <>
      <ScreenHeader
        title="Products"
        actions={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            disabled={Boolean(noCategories)}
            onClick={() => router.push("/admin/products/new")}
          >
            Add product
          </Button>
        }
      />
      <ScreenBody>
        {noCategories && (
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
            title="Start with a category"
            description={
              <>
                Products are added under a category. <Link href="/admin/categories">Create your first category</Link>.
              </>
            }
          />
        )}
        {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
        <ProductSearch filters={filters} onChange={setFilters} revision={tagRevision} />
        <div className="studio-panel">
          {selected.length > 0 && (
            <div className="studio-bulkbar">
              <Typography.Text strong>{selected.length} selected</Typography.Text>
              <Space wrap>
                <Button size="small" type="primary" disabled={loading || !masters} onClick={openCollection}>
                  Add to collection
                </Button>
                <Button size="small" disabled={loading} onClick={() => openTags("add")}>
                  Add tags
                </Button>
                <Button size="small" disabled={loading} onClick={() => openTags("remove")}>
                  Remove tags
                </Button>
                <Button size="small" onClick={() => bulk("active")}>
                  Set active
                </Button>
                <Button size="small" onClick={() => bulk("draft")}>
                  Set draft
                </Button>
                <Button size="small" onClick={() => bulk("archived")}>
                  Archive
                </Button>
                <Popconfirm
                  title={`Delete ${selected.length} product${selected.length === 1 ? "" : "s"}?`}
                  description="They are also removed from their collections. This cannot be undone."
                  okText="Delete"
                  okButtonProps={{ danger: true }}
                  onConfirm={() => removeProducts(selected)}
                >
                  <Button size="small" danger icon={<DeleteOutlined />}>
                    Delete
                  </Button>
                </Popconfirm>
              </Space>
            </div>
          )}
          <Table<AdminProduct>
            rowKey="id"
            size="middle"
            loading={tableLoading(loading, rows.length)}
            locale={{
              emptyText: loading ? (
                <TableSkeleton />
              ) : (
                <Empty description={filtered ? "No products match" : "No products yet"} style={{ padding: 32 }}>
                  {filtered && <Button onClick={() => setFilters(NO_FILTERS)}>Clear search</Button>}
                </Empty>
              ),
            }}
            columns={columns}
            dataSource={rows}
            rowSelection={{
              selectedRowKeys: selected,
              onChange: (keys) => { if (!loading) setSelected(keys as string[]); },
              getCheckboxProps: () => ({ disabled: loading }),
            }}
            onRow={(p) => ({ onClick: () => router.push(`/admin/products/${p.id}`), style: { cursor: "pointer" } })}
            pagination={false}
            tableLayout="fixed"
            // Fixed columns + ~300px for Product: narrower windows scroll inside the panel.
            scroll={{ x: 940 }}
          />
          {meta && meta.total > 0 && (
            <div className="studio-pager">
              <Typography.Text type="secondary" className="studio-num">
                {from}–{to} of {meta.total}
              </Typography.Text>
              <Space size={4}>
                <Button icon={<LeftOutlined />} disabled={!meta.prevCursor || loading} onClick={prev} aria-label="Previous page" />
                <Button icon={<RightOutlined />} disabled={!meta.nextCursor || loading} onClick={next} aria-label="Next page" />
              </Space>
            </div>
          )}
        </div>
        {tagDialog && (
          <Modal
            open
            title={tagDialog.operation === "add" ? "Add tags" : "Remove tags"}
            okText={tagDialog.operation === "add" ? "Add tags" : "Remove tags"}
            onOk={saveTags}
            onCancel={() => { if (!savingTags) setTagDialog(null); }}
            confirmLoading={savingTags}
            okButtonProps={{ disabled: bulkTags.length === 0 || tagsTooLong }}
            cancelButtonProps={{ disabled: savingTags }}
          >
            <Space vertical style={{ width: "100%" }}>
              <Typography.Text>{tagDialog.ids.length} selected {tagDialog.ids.length === 1 ? "product" : "products"}</Typography.Text>
              {tagDialog.operation === "add" ? (
                <ProductTags mode="add" value={bulkTags} onChange={setBulkTags} disabled={savingTags} />
              ) : tagDialog.available.length ? (
                <ProductTags mode="remove" value={bulkTags} onChange={setBulkTags} available={tagDialog.available} disabled={savingTags} />
              ) : (
                <Typography.Text>These products have no tags to remove.</Typography.Text>
              )}
              {tagsTooLong && <Typography.Text type="danger">Tags must be 40 characters or fewer.</Typography.Text>}
              {tagError && <Alert type="error" showIcon title={tagError} />}
            </Space>
          </Modal>
        )}
        {collectionDialog && (
          <Modal
            open
            title="Add to collection"
            okText={collectionDialog.mode === "new" ? "Create collection" : "Add to collection"}
            onOk={saveCollection}
            onCancel={() => { if (!savingCollection) setCollectionDialog(null); }}
            confirmLoading={savingCollection}
            okButtonProps={{ disabled: !collectionReady }}
            cancelButtonProps={{ disabled: savingCollection }}
          >
            <Space vertical size={14} style={{ width: "100%" }}>
              <Typography.Text>
                {collectionDialog.ids.length} selected {collectionDialog.ids.length === 1 ? "product" : "products"}
              </Typography.Text>
              {masters?.collections.length ? (
                <Segmented
                  block
                  value={collectionDialog.mode}
                  disabled={savingCollection}
                  onChange={(mode) => setCollectionDialog({ ...collectionDialog, mode: mode as CollectionDialog["mode"] })}
                  options={[
                    { value: "existing", label: "Existing collection" },
                    { value: "new", label: "New collection" },
                  ]}
                />
              ) : null}
              {collectionDialog.mode === "new" ? (
                <Input
                  autoFocus
                  placeholder="Collection name, e.g. Winter Wedding"
                  maxLength={120}
                  value={collectionDialog.name}
                  disabled={savingCollection}
                  onChange={(e) => setCollectionDialog({ ...collectionDialog, name: e.target.value })}
                  onPressEnter={saveCollection}
                />
              ) : (
                <Select
                  showSearch
                  optionFilterProp="label"
                  style={{ width: "100%" }}
                  placeholder="Choose a collection"
                  value={collectionDialog.collection}
                  disabled={savingCollection}
                  onChange={(collection) => setCollectionDialog({ ...collectionDialog, collection })}
                  options={masters?.collections.map((c) => ({ value: c.id, label: `${c.name} · ${c.products.length} product${c.products.length === 1 ? "" : "s"}` }))}
                />
              )}
              {collectionError && <Alert type="error" showIcon title={collectionError} />}
            </Space>
          </Modal>
        )}
      </ScreenBody>
    </>
  );
}
