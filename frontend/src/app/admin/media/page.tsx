"use client";

import { resized } from "@/lib/admin/mediaSrc";
import { CopyOutlined, DeleteOutlined, InboxOutlined } from "@ant-design/icons";
import { Alert, App, Button, Card, Descriptions, Drawer, Empty, Flex, Grid, Input, Pagination, Popconfirm, Segmented, Select, Spin, Typography, Upload } from "antd";
import { useCallback, useEffect, useState } from "react";
import ScreenHeader, { ScreenBody } from "@/components/admin/ScreenHeader";
import { MediaGridSkeleton, Thumb, uploadMedia } from "@/components/admin/studio/MediaField";
import type { LibraryMedia } from "@/lib/admin/catalogue";
import { IMAGE_ACCEPT, VIDEO_ACCEPT } from "@/lib/admin/uploadAccept";
import { api, type PageMeta } from "@/lib/api/client";

const size = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.round(b / 1e3)} KB`);

/**
 * Files: every image and film on the site in one library (S3 behind a CDN).
 * Products, categories, collections and pages all pick from here.
 */
export default function FilesPage() {
  const { message } = App.useApp();
  const wide = Boolean(Grid.useBreakpoint().md);
  const [type, setType] = useState<"all" | "image" | "video">("all");
  const [folder, setFolder] = useState<string>();
  const [folders, setFolders] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<LibraryMedia[]>([]);
  const [meta, setMeta] = useState<PageMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(0);
  const [open, setOpen] = useState<LibraryMedia | null>(null);
  const [usage, setUsage] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.list<LibraryMedia>("/admin/media", { page, limit: 36, search, folder, type: type === "all" ? undefined : type });
      setItems(r.items);
      setMeta(r.meta);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load files");
    } finally {
      setLoading(false);
    }
  }, [page, search, folder, type]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on filter change
    load();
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

  const upload = async (file: File) => {
    setUploading((n) => n + 1);
    try {
      await uploadMedia(file, folder);
    } catch (e) {
      message.error(`${file.name}: ${e instanceof Error ? e.message : "upload failed"}`);
    } finally {
      setUploading((n) => {
        if (n === 1) load();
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

  const remove = async () => {
    if (!open) return;
    try {
      await api.delete(`/admin/media/${open.id}`);
      message.success("File deleted");
      setOpen(null);
      load();
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Could not delete");
    }
  };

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
              onChange={(v) => (setType(v as typeof type), setPage(1))}
              options={[
                { value: "all", label: "All" },
                { value: "image", label: "Images" },
                { value: "video", label: "Videos" },
              ]}
            />
            <Flex gap={8} wrap style={{ flex: 1, justifyContent: "flex-end" }}>
              <Input.Search allowClear placeholder="Search name, alt text or tag" onSearch={(v) => (setSearch(v), setPage(1))} style={{ maxWidth: 260 }} />
              <Select allowClear placeholder="All folders" value={folder} onChange={(v) => (setFolder(v), setPage(1))} options={folders.map((f) => ({ value: f, label: f }))} style={{ minWidth: 180 }} />
            </Flex>
          </div>
          <Spin spinning={loading && items.length > 0} delay={200}>
            <div style={{ padding: 16 }}>
              {loading && !items.length ? (
                <MediaGridSkeleton />
              ) : !items.length ? (
                <Empty description="No files here yet" />
              ) : (
                <div className="studio-media-grid">
                  {items.map((m) => (
                    <Card key={m.id} hoverable size="small" onClick={() => setOpen(m)} cover={<Thumb media={m} size={170} />} styles={{ body: { padding: "6px 8px" } }}>
                      <Typography.Text ellipsis style={{ fontSize: 13, display: "block" }}>
                        {m.alt || m.originalName}
                      </Typography.Text>
                      <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>
                        {m.kind === "video" ? "Video" : "Image"} · {size(m.size)}
                      </Typography.Text>
                    </Card>
                  ))}
                </div>
              )}
              {meta && meta.pages > 1 && (
                <Flex justify="end" style={{ marginTop: 16 }}>
                  <Pagination current={page} pageSize={meta.limit} total={meta.total} onChange={setPage} showSizeChanger={false} />
                </Flex>
              )}
            </div>
          </Spin>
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
              <Button
                icon={<CopyOutlined />}
                onClick={() => {
                  navigator.clipboard.writeText(open.url);
                  message.success("Link copied");
                }}
              >
                Copy link
              </Button>
              <Popconfirm title="Delete this file?" description="It is removed from storage and cannot be recovered." okText="Delete" okButtonProps={{ danger: true }} onConfirm={remove} disabled={Boolean(usage)}>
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
