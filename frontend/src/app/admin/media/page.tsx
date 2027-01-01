"use client";

import { resized } from "@/lib/admin/mediaSrc";
import { CopyOutlined, DeleteOutlined, InboxOutlined, LeftOutlined, RightOutlined } from "@ant-design/icons";
import { Alert, App, Button, Descriptions, Drawer, Empty, Flex, Grid, Input, Popconfirm, Segmented, Select, Space, Spin, Table, Typography, Upload, type TableColumnsType } from "antd";
import { useCallback, useEffect, useRef, useState } from "react";
import ScreenHeader, { ScreenBody } from "@/components/admin/ScreenHeader";
import TableSkeleton, { tableLoading } from "@/components/admin/TableSkeleton";
import { Thumb, uploadMedia } from "@/components/admin/studio/MediaField";
import type { LibraryMedia } from "@/lib/admin/catalogue";
import { IMAGE_ACCEPT, VIDEO_ACCEPT } from "@/lib/admin/uploadAccept";
import { api, type CursorMeta } from "@/lib/api/client";

const PAGE_SIZES = [25, 50, 100];
const size = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.round(b / 1e3)} KB`);
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const nameOf = (m: LibraryMedia) => m.originalName || m.key;

type Filters = { type: "all" | "image" | "video"; folder?: string; search: string; limit: number };
/** What is shown, and where its current page starts: nothing (first page), after a row, or before a row. */
type View = Filters & { after?: string; before?: string; pageNo: number };
const FIRST: Pick<View, "after" | "before" | "pageNo"> = { after: undefined, before: undefined, pageNo: 1 };

/**
 * Files: every image and film on the site in one library (S3 behind a CDN), newest first.
 * Products, categories, collections and pages all pick from here.
 */
export default function FilesPage() {
  const { message } = App.useApp();
  const wide = Boolean(Grid.useBreakpoint().md);
  const [view, setView] = useState<View>({ type: "all", search: "", limit: PAGE_SIZES[0], ...FIRST });
  const { type, folder, search, limit, after, before, pageNo } = view;
  const [folders, setFolders] = useState<string[]>([]);
  const [items, setItems] = useState<LibraryMedia[]>([]);
  const [meta, setMeta] = useState<CursorMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(0);
  const [open, setOpen] = useState<LibraryMedia | null>(null);
  const [usage, setUsage] = useState<number | null>(null);
  const latest = useRef(0);

  const load = useCallback(async () => {
    const request = ++latest.current;
    setLoading(true);
    try {
      const r = await api.cursor<LibraryMedia>("/admin/media", { paging: "cursor", limit, after, before, search, folder, type: type === "all" ? undefined : type });
      // A slower answer to an earlier question is out of date.
      if (request !== latest.current) return;
      // The last file of a page was deleted: start again from the first.
      if (!r.items.length && (after || before)) return setView((v) => ({ ...v, ...FIRST }));
      setItems(r.items);
      setMeta(r.meta);
      setError(null);
    } catch (e) {
      if (request === latest.current) setError(e instanceof Error ? e.message : "Could not load files");
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }, [limit, after, before, search, folder, type]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on filter change
    load();
  }, [load]);
  // The upload that finishes last shows the list as it is filtered by then.
  const reload = useRef(load);
  useEffect(() => {
    reload.current = load;
  }, [load]);

  useEffect(() => {
    api.get<string[]>("/admin/media/folders").then(setFolders, () => setFolders([]));
  }, [uploading]);

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset when another file opens
    setUsage(null);
    api.get<{ count: number }>(`/admin/media/${open.id}/usage`).then((r) => setUsage(r.count), () => setUsage(null));
  }, [open]);

  /** Other filters start from their first page. */
  const filter = (patch: Partial<Filters>) => setView((v) => ({ ...v, ...patch, ...FIRST }));
  const next = () => meta?.nextCursor && setView((v) => ({ ...v, after: meta.nextCursor!, before: undefined, pageNo: v.pageNo + 1 }));
  const prev = () => meta?.prevCursor && setView((v) => ({ ...v, before: meta.prevCursor!, after: undefined, pageNo: Math.max(1, v.pageNo - 1) }));
  const filtered = Boolean(search || folder || type !== "all");
  const from = (pageNo - 1) * limit + 1;

  const upload = async (file: File) => {
    setUploading((n) => n + 1);
    try {
      await uploadMedia(file, folder);
    } catch (e) {
      message.error(`${file.name}: ${e instanceof Error ? e.message : "upload failed"}`);
    } finally {
      setUploading((n) => {
        if (n === 1) void reload.current();
        return n - 1;
      });
    }
  };

  const saveDetails = async (patch: Partial<LibraryMedia>) => {
    if (!open) return;
    try {
      const updated = await api.patch<LibraryMedia>(`/admin/media/${open.id}`, patch);
      setOpen(updated);
      setItems((list) => list.map((m) => (m.id === updated.id ? updated : m)));
      message.success("Saved · updated everywhere it is used");
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Could not save");
    }
  };

  const copy = async (m: LibraryMedia) => {
    try {
      await navigator.clipboard.writeText(m.url);
      message.success("Link copied");
    } catch {
      message.error("Could not copy the link");
    }
  };

  /** The API refuses while the file is used somewhere, and says where that stands. */
  const remove = async (m: LibraryMedia) => {
    try {
      await api.delete(`/admin/media/${m.id}`);
      message.success("File deleted");
      setOpen(null);
      load();
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Could not delete");
    }
  };

  const columns: TableColumnsType<LibraryMedia> = [
    { key: "thumb", width: 64, render: (_, m) => <Thumb media={m} size={44} /> },
    {
      key: "name",
      title: "File",
      render: (_, m) => (
        <div style={{ minWidth: 0 }}>
          <Typography.Text strong ellipsis={{ tooltip: nameOf(m) }} style={{ display: "block" }}>
            {nameOf(m)}
          </Typography.Text>
          <Typography.Text type="secondary" ellipsis style={{ display: "block", fontSize: 13 }}>
            {[m.alt || "No alt text", m.tags.length > 0 && m.tags.join(", ")].filter(Boolean).join(" · ")}
          </Typography.Text>
        </div>
      ),
    },
    { key: "kind", title: "Type", width: 90, render: (_, m) => (m.kind === "video" ? "Video" : "Image") },
    { key: "folder", title: "Folder", width: 170, ellipsis: true, render: (_, m) => m.folder || "—" },
    { key: "dims", title: "Dimensions", width: 130, render: (_, m) => <span className="studio-num studio-nowrap">{m.width && m.height ? `${m.width} × ${m.height}` : "—"}</span> },
    { key: "size", title: "Size", width: 100, align: "right", render: (_, m) => <span className="studio-num studio-nowrap">{size(m.size)}</span> },
    { key: "added", title: "Added", width: 130, render: (_, m) => <span className="studio-nowrap">{day(m.createdAt)}</span> },
    {
      key: "actions",
      width: 96,
      align: "center",
      // Clicks here must not open the file (the whole row does).
      onCell: () => ({ onClick: (e) => e.stopPropagation() }),
      render: (_, m) => (
        <Space size={0}>
          <Button type="text" icon={<CopyOutlined />} onClick={() => copy(m)} aria-label={`Copy the link of ${nameOf(m)}`} title="Copy link" />
          <Popconfirm title="Delete this file?" description="It is removed from storage and cannot be recovered." okText="Delete" okButtonProps={{ danger: true }} onConfirm={() => remove(m)}>
            <Button type="text" danger icon={<DeleteOutlined />} aria-label={`Delete ${nameOf(m)}`} title="Delete" />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <ScreenHeader title="Files" />
      <ScreenBody>
        <Upload.Dragger multiple accept={`${IMAGE_ACCEPT},${VIDEO_ACCEPT}`} showUploadList={false} beforeUpload={(f) => (upload(f), false)} className="studio-media-drop" style={{ marginBottom: 16 }}>
          <Spin spinning={uploading > 0}>
            <Flex vertical align="center" gap={4} style={{ padding: "8px 0" }}>
              <InboxOutlined style={{ fontSize: 28 }} />
              <Typography.Text strong>Drop images or videos to upload</Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                JPG, PNG, WebP, AVIF, MP4, WebM or MOV{folder ? ` · into ${folder}` : ""}
              </Typography.Text>
            </Flex>
          </Spin>
        </Upload.Dragger>

        {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
        <div className="studio-panel">
          <div className="studio-toolbar">
            <Segmented
              value={type}
              onChange={(v) => filter({ type: v as Filters["type"] })}
              options={[
                { value: "all", label: "All" },
                { value: "image", label: "Images" },
                { value: "video", label: "Videos" },
              ]}
            />
            <Flex gap={8} wrap style={{ flex: 1, justifyContent: "flex-end" }}>
              <Input.Search allowClear placeholder="Search name, alt text or tag" onSearch={(v) => filter({ search: v.trim() })} style={{ maxWidth: 260 }} />
              <Select allowClear placeholder="All folders" value={folder} onChange={(v) => filter({ folder: v })} options={folders.map((f) => ({ value: f, label: f }))} style={{ minWidth: 180 }} />
            </Flex>
          </div>
          <Table<LibraryMedia>
            rowKey="id"
            size="middle"
            loading={tableLoading(loading, items.length)}
            locale={{ emptyText: loading ? <TableSkeleton /> : <Empty description={filtered ? "No files match" : "No files here yet"} style={{ padding: 32 }} /> }}
            columns={columns}
            dataSource={items}
            onRow={(m) => ({ onClick: () => setOpen(m), style: { cursor: "pointer" } })}
            pagination={false}
            tableLayout="fixed"
            // Fixed columns + ~280px for the name: narrower windows scroll inside the panel.
            scroll={{ x: 1060 }}
          />
          {meta && meta.total > 0 && (
            <div className="studio-pager">
              <Typography.Text type="secondary" className="studio-num">
                {from}–{from + items.length - 1} of {meta.total}
              </Typography.Text>
              <Space size={4}>
                <Select value={limit} onChange={(v) => filter({ limit: v })} options={PAGE_SIZES.map((n) => ({ value: n, label: `${n} per page` }))} style={{ width: 130 }} aria-label="Files per page" />
                <Button icon={<LeftOutlined />} disabled={!meta.prevCursor || loading} onClick={prev} aria-label="Previous page" />
                <Button icon={<RightOutlined />} disabled={!meta.nextCursor || loading} onClick={next} aria-label="Next page" />
              </Space>
            </div>
          )}
        </div>
      </ScreenBody>

      <Drawer open={open !== null} onClose={() => setOpen(null)} size={wide ? 520 : "100%"} title={open?.originalName ?? "File"} destroyOnHidden>
        {open && (
          <Flex vertical gap={16}>
            <div className="studio-media-preview">
              {open.kind === "video" ? (
                <video src={open.url} poster={open.poster} controls playsInline />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- library preview
                <img {...resized(open.url, 480)} alt={open.alt} />
              )}
            </div>
            <div>
              <Typography.Text strong>Alt text</Typography.Text>
              <Input.TextArea key={open.id} defaultValue={open.alt} autoSize placeholder="Describe the image for screen readers and search" onBlur={(e) => e.target.value !== open.alt && saveDetails({ alt: e.target.value })} />
            </div>
            <div>
              <Typography.Text strong>Tags</Typography.Text>
              <Select mode="tags" value={open.tags} onChange={(tags) => saveDetails({ tags })} style={{ width: "100%" }} placeholder="bridal, campaign…" />
            </div>
            <Descriptions
              size="small"
              column={1}
              items={[
                { key: "type", label: "Type", children: open.mimeType },
                { key: "size", label: "Size", children: size(open.size) },
                ...(open.width ? [{ key: "dims", label: "Dimensions", children: `${open.width} × ${open.height}` }] : []),
                ...(open.duration ? [{ key: "dur", label: "Length", children: `${open.duration}s` }] : []),
                { key: "folder", label: "Folder", children: open.folder || "—" },
                { key: "used", label: "Used in", children: usage === null ? "…" : usage ? `${usage} place${usage > 1 ? "s" : ""}` : "Not used yet" },
              ]}
            />
            <Flex gap={8} wrap>
              <Button icon={<CopyOutlined />} onClick={() => copy(open)}>
                Copy link
              </Button>
              <Popconfirm title="Delete this file?" description="It is removed from storage and cannot be recovered." okText="Delete" okButtonProps={{ danger: true }} onConfirm={() => remove(open)} disabled={Boolean(usage)}>
                <Button danger icon={<DeleteOutlined />} disabled={Boolean(usage)}>
                  {usage ? "In use" : "Delete"}
                </Button>
              </Popconfirm>
            </Flex>
          </Flex>
        )}
      </Drawer>
    </>
  );
}
