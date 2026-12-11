"use client";

import { DeleteOutlined, EditOutlined } from "@ant-design/icons";
import { Alert, App, Button, Empty, Input, Modal, Popconfirm, Space, Table, Typography, type TableColumnsType } from "antd";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import ScreenHeader, { ScreenBody } from "@/components/admin/ScreenHeader";
import { normalizeTag, PRODUCT_TAG_MAX_LENGTH } from "@/components/admin/studio/ProductTags";
import TableSkeleton, { tableLoading } from "@/components/admin/TableSkeleton";
import { api } from "@/lib/api/client";

type Tag = { name: string; products: number };

const count = (n: number) => `${n} ${n === 1 ? "product" : "products"}`;
const failure = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

/** Every tag used on products, in one list. Tags are added on the products themselves. */
export default function TagsPage() {
  const { message } = App.useApp();
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [renaming, setRenaming] = useState<Tag | null>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(
    () =>
      api
        .get<Tag[]>("/admin/products/tags/all")
        .then(
          (list) => {
            setTags(list);
            setError(null);
          },
          (e) => setError(failure(e, "Could not load tags")),
        )
        .finally(() => setLoading(false)),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);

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
      await load();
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
      await load();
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
      <ScreenHeader title="Tags" />
      <ScreenBody>
        {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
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
