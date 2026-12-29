"use client";

import { DeleteOutlined, EditOutlined } from "@ant-design/icons";
import { Alert, App, Button, Empty, Input, Modal, Popconfirm, Select, Space, Table, Typography, type TableColumnsType } from "antd";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import ScreenHeader, { ScreenBody } from "@/components/admin/ScreenHeader";
import { normalizeTag, PRODUCT_TAG_MAX_LENGTH } from "@/components/admin/studio/ProductTags";
import ShopFilters, { filterRow, placeTag, swapTag, type FilterRow } from "@/components/admin/studio/ShopFilters";
import TableSkeleton, { tableLoading } from "@/components/admin/TableSkeleton";
import { friendlyError } from "@/lib/admin/errors";
import { useLeaveGuard } from "@/lib/admin/useLeaveGuard";
import { api } from "@/lib/api/client";
import type { ShopFilter } from "@/lib/store/catalogue";

type Tag = { name: string; products: number };
type SavedFilters = { filters: ShopFilter[]; updatedAt: string | null };

const count = (n: number) => `${n} ${n === 1 ? "product" : "products"}`;
const failure = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

const bare = (rows: FilterRow[]): ShopFilter[] => rows.map(({ name, tags }) => ({ name: name.trim(), tags }));

/** Every tag used on products, in one list, and which of them customers can filter the shop by. Tags are added on the products themselves. */
export default function TagsPage() {
  const { message } = App.useApp();
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [renaming, setRenaming] = useState<Tag | null>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<SavedFilters>({ filters: [], updatedAt: null });
  const [rows, setRows] = useState<FilterRow[]>([]);
  const [savingFilters, setSavingFilters] = useState(false);
  const dirty = JSON.stringify(bare(rows)) !== JSON.stringify(saved.filters);
  useLeaveGuard(dirty);

  /** Shows the filters as saved; `keep` leaves unsaved changes to them in place. */
  const showFilters = useCallback((next: SavedFilters, keep = false) => {
    setSaved({ filters: next.filters.map(({ name, tags }) => ({ name, tags })), updatedAt: next.updatedAt });
    if (!keep) setRows(next.filters.map(filterRow));
  }, []);

  const load = useCallback(
    (keep = false) =>
      Promise.all([api.get<Tag[]>("/admin/products/tags/all"), api.get<SavedFilters>("/admin/products/filters")])
        .then(
          ([list, filters]) => {
            setTags(list);
            showFilters(filters, keep);
            setError(null);
          },
          (e) => setError(failure(e, "Could not load tags")),
        )
        .finally(() => setLoading(false)),
    [showFilters],
  );
  useEffect(() => {
    load();
  }, [load]);

  const saveFilters = async () => {
    setSavingFilters(true);
    try {
      showFilters(await api.put<SavedFilters>("/admin/products/filters", { filters: bare(rows) }, { baseVersion: saved.updatedAt ?? undefined }));
      message.success("Saved. On the website in a few seconds");
    } catch (e) {
      message.error(friendlyError(e, {}, "Could not save the filters"));
    } finally {
      setSavingFilters(false);
    }
  };
  /** After a tag is renamed or deleted: the server changed the saved filters the same way. */
  const follow = async (from: string, to: string | null) => {
    if (dirty) setRows((now) => swapTag(now, from, to));
    await load(dirty);
  };

  const next = normalizeTag(name);
  const merges = renaming && next !== renaming.name && tags.some((t) => t.name === next);
  const canRename = Boolean(next) && next !== renaming?.name;

  const rename = async () => {
    if (!renaming || !canRename) return;
    setSaving(true);
    try {
      const { updated } = await api.post<{ updated: number }>("/admin/products/tags/rename", { from: renaming.name, to: next });
      message.success(`${count(updated)} updated`);
      setRenaming(null);
      await follow(renaming.name, next);
    } catch (e) {
      message.error(failure(e, "Could not rename the tag"));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (tag: Tag) => {
    try {
      const { updated } = await api.post<{ updated: number }>("/admin/products/tags/delete", { tag: tag.name });
      message.success(`Tag removed from ${count(updated)}`);
      await follow(tag.name, null);
    } catch (e) {
      message.error(failure(e, "Could not delete the tag"));
    }
  };

  const term = normalizeTag(search);
  const visible = term ? tags.filter((t) => t.name.includes(term)) : tags;

  const columns: TableColumnsType<Tag> = [
    { key: "name", title: "Tag", sorter: (a, b) => a.name.localeCompare(b.name), render: (_, t) => <Typography.Text strong>{t.name}</Typography.Text> },
    {
      key: "products",
      title: "Used on",
      width: 160,
      sorter: (a, b) => a.products - b.products,
      render: (_, t) => (
        <Link href={`/admin/products?tags=${encodeURIComponent(t.name)}`} className="studio-nowrap">
          {count(t.products)}
        </Link>
      ),
    },
    {
      key: "filter",
      title: "Website filter",
      width: 220,
      render: (_, t) => (
        <Select
          allowClear
          value={rows.find((r) => r.tags.includes(t.name))?.id}
          placeholder="Not shown"
          aria-label={`Website filter for ${t.name}`}
          options={rows.map((r, i) => ({ value: r.id, label: r.name || `Filter ${i + 1}` }))}
          notFoundContent="Add a filter above first"
          onChange={(id?: number) => setRows((now) => placeTag(now, t.name, id))}
          style={{ width: "100%" }}
        />
      ),
    },
    {
      key: "actions",
      width: 104,
      align: "right",
      render: (_, t) => (
        <Space size={0}>
          <Button
            type="text"
            icon={<EditOutlined />}
            aria-label={`Rename ${t.name}`}
            title="Rename"
            onClick={() => {
              setRenaming(t);
              setName(t.name);
            }}
          />
          <Popconfirm
            title={`Delete “${t.name}”?`}
            description={`It comes off ${count(t.products)}. The products stay.`}
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => remove(t)}
          >
            <Button type="text" danger icon={<DeleteOutlined />} aria-label={`Delete ${t.name}`} title="Delete" />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <ScreenHeader
        title="Tags"
        actions={
          dirty && (
            <>
              <Button className="studio-discard" disabled={savingFilters} onClick={() => showFilters(saved)}>
                Discard
              </Button>
              <Button className="studio-save" loading={savingFilters} onClick={saveFilters}>
                Save
              </Button>
            </>
          )
        }
      />
      <ScreenBody>
        {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
        {!loading && !error && <ShopFilters rows={rows} tags={tags.map((t) => t.name)} onChange={setRows} />}
        <div className="studio-panel studio-tags">
          <div className="studio-toolbar">
            <Input allowClear placeholder="Search tags" aria-label="Search tags" value={search} onChange={(e) => setSearch(e.target.value)} style={{ maxWidth: 320 }} />
            <Typography.Text type="secondary">{tags.length} total</Typography.Text>
          </div>
          <Table<Tag>
            rowKey="name"
            size="middle"
            loading={tableLoading(loading, visible.length)}
            columns={columns}
            dataSource={visible}
            pagination={{ pageSize: 50, hideOnSinglePage: true, showSizeChanger: false }}
            locale={{ emptyText: loading ? <TableSkeleton /> : <Empty description={term ? "No tags match" : "No tags yet. Add them on a product."} style={{ padding: 32 }} /> }}
          />
        </div>
      </ScreenBody>

      <Modal
        open={renaming !== null}
        title="Rename tag"
        okText={merges ? "Merge tags" : "Save"}
        okButtonProps={{ className: "studio-save", disabled: !canRename, loading: saving }}
        onOk={rename}
        onCancel={() => setRenaming(null)}
        destroyOnHidden
      >
        <Input autoFocus value={name} maxLength={PRODUCT_TAG_MAX_LENGTH} aria-label="Tag name" onChange={(e) => setName(e.target.value)} onPressEnter={rename} />
        {merges && <p className="studio-hint">“{next}” already exists. The two tags become one.</p>}
      </Modal>
    </>
  );
}
