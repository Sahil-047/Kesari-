"use client";

import TableSkeleton, { tableLoading } from "@/components/admin/TableSkeleton";
import { DeleteOutlined, LeftOutlined, PlusOutlined, RightOutlined } from "@ant-design/icons";
import { Alert, App, Button, Flex, Input, Popconfirm, Segmented, Select, Space, Table, Typography, type TableColumnsType } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import ScreenHeader, { ScreenBody } from "@/components/admin/ScreenHeader";
import StatusTag from "@/components/admin/StatusTag";
import { Thumb } from "@/components/admin/studio/MediaField";
import { categoryOptions, invalidateMasters, STATUS_LABEL, useMasters, type AdminProduct, type ProductStatus } from "@/lib/admin/catalogue";
import { api, type CursorMeta } from "@/lib/api/client";

const TONE = { active: "solid", draft: "muted", archived: "soft" } as const;
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const PAGE_SIZE = 25;

/** Where the current page starts: nothing (first page), after a row, or before a row. */
type Cursor = { after?: string; before?: string };

/** Products index: status tabs, search, category filter, bulk status changes. */
export default function ProductsPage() {
  const router = useRouter();
  const { message } = App.useApp();
  const masters = useMasters();
  const [status, setStatus] = useState<ProductStatus | "all">("all");
  const [category, setCategory] = useState<string>();
  const [search, setSearch] = useState("");
  const [cursor, setCursor] = useState<Cursor>({});
  const [pageNo, setPageNo] = useState(1);
  const [rows, setRows] = useState<AdminProduct[]>([]);
  const [meta, setMeta] = useState<CursorMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.cursor<AdminProduct>("/admin/products", {
        limit: PAGE_SIZE,
        ...cursor,
        search,
        category,
        status: status === "all" ? undefined : status,
      });
      setRows(r.items);
      setMeta(r.meta);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load products");
    } finally {
      setLoading(false);
    }
  }, [cursor, search, category, status]);

  /** Filters change the result set, so paging starts again from the first page. */
  const reset = () => {
    setCursor({});
    setPageNo(1);
    setSelected([]);
  };
  const next = () => {
    if (!meta?.nextCursor) return;
    setCursor({ after: meta.nextCursor });
    setPageNo((n) => n + 1);
  };
  const prev = () => {
    if (!meta?.prevCursor) return;
    setCursor({ before: meta.prevCursor });
    setPageNo((n) => Math.max(1, n - 1));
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

  /** Deletes products one by one (the API deletes by id) and reports what failed. */
  const removeProducts = async (ids: string[]) => {
    const results = await Promise.allSettled(ids.map((id) => api.delete(`/admin/products/${id}`)));
    const failed = results.filter((r): r is PromiseRejectedResult => r.status === "rejected");
    const done = ids.length - failed.length;
    if (done) message.success(`${done} product${done === 1 ? "" : "s"} deleted`);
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
          <Typography.Text type="secondary" ellipsis style={{ display: "block", fontSize: 12 }}>
            {[p.code, p.garmentType.replace(/-/g, " ")].filter(Boolean).join(" · ")}
          </Typography.Text>
        </div>
      ),
    },
    { key: "status", title: "Status", width: 110, render: (_, p) => <StatusTag tone={TONE[p.status]}>{STATUS_LABEL[p.status]}</StatusTag> },
    { key: "availability", title: "Availability", width: 140, render: (_, p) => <span className="studio-nowrap">{p.availability === "ready" ? "Ready to ship" : "Made to order"}</span> },
    { key: "category", title: "Category", width: 170, ellipsis: true, render: (_, p) => categoryPath(p) },
    { key: "price", title: "Price", width: 120, align: "right", render: (_, p) => <span className="studio-num studio-nowrap">{inr(p.priceInr)}</span> },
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
        <div className="studio-panel">
          <div className="studio-toolbar">
            <Segmented
              value={status}
              onChange={(v) => (setStatus(v as typeof status), reset())}
              options={[
                { value: "all", label: "All" },
                { value: "active", label: "Active" },
                { value: "draft", label: "Draft" },
                { value: "archived", label: "Archived" },
              ]}
            />
            <Flex gap={8} wrap style={{ flex: 1, justifyContent: "flex-end" }}>
              <Input.Search allowClear placeholder="Search name or code" onSearch={(v) => (setSearch(v), reset())} style={{ maxWidth: 260 }} />
              <Select
                allowClear
                placeholder="All categories"
                value={category}
                onChange={(v) => (setCategory(v), reset())}
                showSearch
                optionFilterProp="label"
                options={categoryOptions(masters?.categories ?? [])}
                style={{ minWidth: 180 }}
              />
            </Flex>
          </div>
          {selected.length > 0 && (
            <div className="studio-bulkbar">
              <Typography.Text strong>{selected.length} selected</Typography.Text>
              <Space wrap>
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
            locale={loading && !rows.length ? { emptyText: <TableSkeleton /> } : undefined}
            columns={columns}
            dataSource={rows}
            rowSelection={{ selectedRowKeys: selected, onChange: (keys) => setSelected(keys as string[]) }}
            onRow={(p) => ({ onClick: () => router.push(`/admin/products/${p.id}`), style: { cursor: "pointer" } })}
            pagination={false}
            tableLayout="fixed"
            // Fixed columns + ~300px for Product: narrower windows scroll inside the panel.
            scroll={{ x: 1016 }}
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
      </ScreenBody>
    </>
  );
}
