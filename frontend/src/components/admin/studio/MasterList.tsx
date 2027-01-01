"use client";

import TableSkeleton, { tableLoading } from "@/components/admin/TableSkeleton";
import { ArrowDownOutlined, ArrowUpOutlined, CopyOutlined, LayoutOutlined, PlusOutlined } from "@ant-design/icons";
import { Alert, App, Button, Drawer, Empty, Flex, Grid, Input, Popconfirm, Space, Table, Typography, type TableColumnsType } from "antd";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "@/lib/api/client";
import { invalidateMasters } from "@/lib/admin/catalogue";
import { friendlyError } from "@/lib/admin/errors";
import ScreenHeader, { ScreenBody } from "../ScreenHeader";
import Field, { FieldLabel, type AdminField } from "./Field";
import { Thumb } from "./MediaField";

type Row = { id: string; name: string; slug: string; sortOrder?: number } & Record<string, unknown>;

export type MasterConfig = {
  title: string;
  singular: string;
  /** Admin path, e.g. "/categories" → /admin/categories. */
  endpoint: string;
  fields: (AdminField & { section?: string })[];
  defaults: Record<string, unknown>;
  columns?: { key: string; label: string; render: (row: Row) => ReactNode }[];
  thumb?: (row: Row) => { url: string; kind: string } | undefined;
  /** Rows can be duplicated; these fields, not in the form, go with the copy. */
  copy?: string[];
  /** What else to copy once the copy is saved. */
  afterCopy?: (from: string, to: string) => Promise<void>;
  /** Where a row's own page is edited. */
  page?: (id: string) => string;
  /** Upload folder for media fields. */
  folder?: string;
  /** Rows form a two-level tree via `parent` (categories): children are listed under their parent. */
  tree?: boolean;
};

const ID_FIELDS = new Set(["term", "collection", "product", "parent-category"]);

/** Parents in order, each followed by its children (also in order). */
function asTree(rows: Row[]): Row[] {
  const tops = rows.filter((r) => !r.parent);
  const orphans = rows.filter((r) => r.parent && !tops.some((t) => t.id === r.parent));
  return [...tops.flatMap((t) => [t, ...rows.filter((r) => r.parent === t.id)]), ...orphans];
}

/** Turns form values into an API body: empty ids clear, an empty slug is generated. */
function toPayload(config: MasterConfig, values: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const f of config.fields) {
    let v = values[f.name];
    if (f.type === "slug" && !v) continue;
    if (ID_FIELDS.has(f.type) && !v) v = null;
    if (f.type === "looks" && Array.isArray(v)) v = v.filter((l: { image?: unknown }) => l.image);
    out[f.name] = v === undefined ? null : v;
  }
  return out;
}

/**
 * Shopify-style index for one master list (categories, collections):
 * an ordered table, drag-free reordering with arrows, and an edit drawer.
 */
export default function MasterList({ config }: { config: MasterConfig }) {
  const { message } = App.useApp();
  const router = useRouter();
  const wide = Boolean(Grid.useBreakpoint().md);
  const base = `/admin${config.endpoint}`;
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  /** The row a new one is a copy of. */
  const [source, setSource] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await api.get<Row[]>(base);
      setRows(config.tree ? asTree(list) : list);
      setError(null);
      return list;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load");
    } finally {
      setLoading(false);
    }
  }, [base, config.tree]);

  const open = (row: Row | "new") => {
    setEditing(row);
    setSource(null);
    setFormError(null);
    setValues(row === "new" ? { ...config.defaults } : { ...config.defaults, ...row });
  };

  /** Opens a copy to rename; nothing is saved until it is added. */
  const duplicate = (row: Row) => {
    setEditing("new");
    setSource(row.id);
    setFormError(null);
    setValues({ ...config.defaults, ...row, name: `${row.name} (copy)` });
  };

  useEffect(() => {
    // Pages links here to add, edit or duplicate one: ?new, ?edit=id, ?copy=id.
    const asked = new URLSearchParams(window.location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount
    load().then((list) => {
      const row = list?.find((r) => r.id === (asked.get("edit") ?? asked.get("copy")));
      if (asked.has("new")) open("new");
      else if (row) (asked.has("copy") ? duplicate : open)(row);
      if (asked.size) window.history.replaceState(null, "", window.location.pathname);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the screen opens
  }, [load]);

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    setFormError(null);
    try {
      const body = toPayload(config, values);
      if (editing === "new") {
        const added = await api.post<Row>(base, { ...Object.fromEntries((config.copy ?? []).filter((k) => values[k] != null).map((k) => [k, values[k]])), ...body });
        // The copy itself is saved: a design that could not follow is no reason to add it twice.
        if (source) await config.afterCopy?.(source, added.id).catch(() => message.warning("Added, but its page design could not be copied"));
      }
      // With the version the drawer opened, so a save by someone else in between is not overwritten.
      else await api.patch(`${base}/${editing.id}`, body, { baseVersion: editing.updatedAt as string | undefined });
      message.success(editing === "new" ? `${config.singular} added` : "Saved · the site updates in a few seconds");
      setEditing(null);
      invalidateMasters();
      await load();
    } catch (e) {
      const labels = Object.fromEntries(config.fields.map((f) => [f.name, f.label]));
      setFormError(friendlyError(e, labels, "Could not save"));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!editing || editing === "new") return;
    try {
      await api.delete(`${base}/${editing.id}`);
      message.success("Deleted");
      setEditing(null);
      invalidateMasters();
      await load();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Could not delete");
    }
  };

  /** Siblings of a row (same parent), in display order: arrows move within these. */
  const siblings = (r: Row) => rows.filter((x) => (x.parent ?? null) === (r.parent ?? null));

  const move = async (r: Row, d: -1 | 1) => {
    const sibs = siblings(r);
    const i = sibs.indexOf(r);
    [sibs[i], sibs[i + d]] = [sibs[i + d], sibs[i]];
    // Put the reordered siblings back into the slots the group occupied.
    const slots = rows.flatMap((x, n) => (sibs.includes(x) ? [n] : []));
    const reordered = [...rows];
    slots.forEach((slot, n) => (reordered[slot] = sibs[n]));
    const next = config.tree ? asTree(reordered) : reordered;
    setRows(next);
    try {
      await api.put(`${base}/order`, { ids: next.map((r) => r.id) });
      invalidateMasters();
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Could not reorder");
      load();
    }
  };

  const visible = useMemo(
    () => (search ? rows.filter((r) => `${r.name} ${r.slug}`.toLowerCase().includes(search.toLowerCase())) : rows),
    [rows, search],
  );

  const columns: TableColumnsType<Row> = [
    ...(config.thumb
      ? [{ key: "thumb", width: 64, render: (_: unknown, r: Row) => { const m = config.thumb!(r); return m ? <Thumb media={m} size={44} /> : <div className="studio-thumb" style={{ width: 44, height: 44 }} />; } }]
      : []),
    {
      key: "name",
      title: "Name",
      width: 280,
      render: (_, r) => (
        <div style={r.parent ? { paddingLeft: 22, borderLeft: "2px solid var(--studio-border)" } : undefined}>
          <Typography.Text strong={!r.parent}>{r.name}</Typography.Text>
          <Typography.Text type="secondary" style={{ display: "block", fontSize: 13 }}>
            /{r.slug}
          </Typography.Text>
        </div>
      ),
    },
    ...(config.columns ?? []).map((c) => ({ key: c.key, title: c.label, width: 150, render: (_: unknown, r: Row) => <span className="studio-nowrap">{c.render(r)}</span> })),
    {
      key: "order",
      title: "Order",
      width: 96,
      render: (_, r) => {
        const sibs = siblings(r);
        const i = sibs.indexOf(r);
        return (
          <Space size={0} onClick={(e) => e.stopPropagation()}>
            <Button size="small" type="text" icon={<ArrowUpOutlined />} disabled={search !== "" || i <= 0} onClick={() => move(r, -1)} aria-label="Move up" />
            <Button size="small" type="text" icon={<ArrowDownOutlined />} disabled={search !== "" || i === sibs.length - 1} onClick={() => move(r, 1)} aria-label="Move down" />
          </Space>
        );
      },
    },
    ...(config.page
      ? [{ key: "page", width: 120, render: (_: unknown, r: Row) => (
          <Button size="small" type="text" icon={<LayoutOutlined />} onClick={(e) => (e.stopPropagation(), router.push(config.page!(r.id)))} aria-label={`Edit the page of ${r.name}`}>
            Edit page
          </Button>
        ) }]
      : []),
    ...(config.copy
      ? [{ key: "copy", width: 130, render: (_: unknown, r: Row) => (
          <Button size="small" type="text" icon={<CopyOutlined />} onClick={(e) => (e.stopPropagation(), duplicate(r))} aria-label={`Duplicate ${r.name}`}>
            Duplicate
          </Button>
        ) }]
      : []),
  ];

  const sections = [...new Set(config.fields.map((f) => f.section ?? ""))];
  const body = (
    <>
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
      <div className="studio-panel">
        <div className="studio-toolbar">
          <Input.Search allowClear placeholder={`Filter ${config.title.toLowerCase()}`} onChange={(e) => setSearch(e.target.value)} style={{ maxWidth: 320 }} />
          <Typography.Text type="secondary">{rows.length} total</Typography.Text>
        </div>
        <Table<Row>
          rowKey="id"
          size="middle"
          loading={tableLoading(loading, visible.length)}
          columns={columns}
          dataSource={visible}
          pagination={false}
          scroll={{ x: 640 + (config.copy ? 130 : 0) + (config.page ? 120 : 0) + (config.columns?.length ?? 0) * 150 }}
          onRow={(r) => ({ onClick: () => open(r), style: { cursor: "pointer" } })}
          locale={{
            emptyText: loading ? <TableSkeleton /> : (
              <Empty description={`No ${config.title.toLowerCase()} yet`}>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => open("new")}>
                  Add {config.singular.toLowerCase()}
                </Button>
              </Empty>
            ),
          }}
        />
      </div>
    </>
  );

  return (
    <>
      <ScreenHeader
        title={config.title}
        actions={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => open("new")}>
            Add {config.singular.toLowerCase()}
          </Button>
        }
      />
      <ScreenBody>{body}</ScreenBody>

      <Drawer
        open={editing !== null}
        onClose={() => setEditing(null)}
        size={wide ? 640 : "100%"}
        title={editing === "new" ? `New ${config.singular.toLowerCase()}` : String(values.name ?? config.singular)}
        destroyOnHidden
        footer={
          <Flex justify="space-between">
            {editing !== "new" ? (
              <Popconfirm title={`Delete this ${config.singular.toLowerCase()}?`} okText="Delete" okButtonProps={{ danger: true }} onConfirm={remove}>
                <Button danger type="text">
                  Delete
                </Button>
              </Popconfirm>
            ) : (
              <span />
            )}
            <Space>
              <Button onClick={() => setEditing(null)}>Cancel</Button>
              <Button className="studio-save" type="primary" loading={saving} onClick={save}>
                {editing === "new" ? `Add ${config.singular.toLowerCase()}` : "Save"}
              </Button>
            </Space>
          </Flex>
        }
      >
        {formError && <Alert type="error" showIcon title={formError} style={{ marginBottom: 16 }} />}
        <Flex vertical gap={22}>
          {sections.map((section) => (
            <div key={section || "main"} className={section ? "studio-form-section" : undefined}>
              {section && (
                <Typography.Title level={5} style={{ marginTop: 0 }}>
                  {section}
                </Typography.Title>
              )}
              <Flex vertical gap={16}>
                {config.fields
                  .filter((f) => (f.section ?? "") === section)
                  .map((f) => (
                    <div key={f.name}>
                      <FieldLabel field={f} />
                      <Field field={f} value={values[f.name]} folder={config.folder} rowId={editing && editing !== "new" ? editing.id : undefined} onChange={(v) => setValues((s) => ({ ...s, [f.name]: v }))} />
                    </div>
                  ))}
              </Flex>
            </div>
          ))}
        </Flex>
      </Drawer>
    </>
  );
}
