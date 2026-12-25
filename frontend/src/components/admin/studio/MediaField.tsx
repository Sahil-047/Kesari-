"use client";

import { ArrowLeftOutlined, ArrowRightOutlined, CloseOutlined, FileImageOutlined, FolderOpenOutlined, PlayCircleOutlined, PlusOutlined } from "@ant-design/icons";
import { App, Button, Card, Checkbox, Empty, Flex, Input, Modal, Pagination, Segmented, Spin, Typography, Upload } from "antd";
import { useEffect, useState } from "react";
import CropFrame from "@/components/CropFrame";
import { api, type PageMeta } from "@/lib/api/client";
import { toRef, type LibraryMedia, type MediaRef } from "@/lib/admin/catalogue";
import { IMAGE_ACCEPT, VIDEO_ACCEPT } from "@/lib/admin/uploadAccept";
import { localPreview, rememberLocal, thumbSources, warmThumb } from "@/lib/admin/mediaSrc";
import type { Crop } from "@/lib/crop";
import CropModal from "./CropModal";

type Kind = "image" | "video" | "any";

/** Reads an image's or video's dimensions in the browser so the API can store them. */
function probe(file: File): Promise<{ width?: number; height?: number; duration?: number }> {
  const url = URL.createObjectURL(file);
  return new Promise((resolve) => {
    const done = (v: { width?: number; height?: number; duration?: number }) => {
      URL.revokeObjectURL(url);
      resolve(v);
    };
    if (file.type.startsWith("video/")) {
      const v = document.createElement("video");
      v.preload = "metadata";
      v.onloadedmetadata = () => done({ width: v.videoWidth || undefined, height: v.videoHeight || undefined, duration: Math.round(v.duration) || undefined });
      v.onerror = () => done({});
      v.src = url;
    } else {
      const img = new Image();
      img.onload = () => done({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => done({});
      img.src = url;
    }
  });
}

/** Longest side kept for uploaded photos: sharp on a 4K screen, still a fraction of a camera file. */
const MAX_EDGE = 3200;
const SHRINK_TYPES = ["image/jpeg", "image/png", "image/webp"];

/**
 * Camera photos arrive at 25–35 MB. Before upload, photos larger than needed
 * are scaled to MAX_EDGE on the long side and re-encoded (JPEG stays JPEG,
 * PNG/WebP become WebP to keep transparency): ~1 MB, so uploading and every
 * later view is fast. Anything else (GIF, AVIF, films) is sent as it is.
 */
async function shrinkPhoto(file: File): Promise<File> {
  if (!SHRINK_TYPES.includes(file.type) || typeof createImageBitmap !== "function") return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return file;
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size <= 2_500_000) {
    bitmap.close();
    return file;
  }
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return file;
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const type = file.type === "image/jpeg" ? "image/jpeg" : "image/webp";
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.88));
  canvas.width = canvas.height = 0;
  // Keep the original if re-encoding did not actually make it smaller.
  if (!blob || blob.size >= file.size) return file;
  const name = file.name.replace(/\.[^.]+$/, "") + (type === "image/jpeg" ? ".jpg" : ".webp");
  return new File([blob], name, { type, lastModified: file.lastModified });
}

/** Uploads one file to the media library (S3 + CDN) and returns the library record. */
export async function uploadMedia(original: File, folder?: string): Promise<LibraryMedia> {
  const file = await shrinkPhoto(original);
  const form = new FormData();
  form.append("file", file);
  form.append("alt", original.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "));
  if (folder) form.append("folder", folder);
  const dims = await probe(file);
  for (const [k, v] of Object.entries(dims)) if (v) form.append(k, String(v));
  const media = await api.post<LibraryMedia>("/admin/media", form);
  // Show the new file from the browser's own copy at once, and have the small
  // thumbnail made in the background for every later view.
  rememberLocal(media.url, file);
  warmThumb(media.url, 200);
  return media;
}

/**
 * Square preview of an image or film. Images are served resized through the
 * image optimizer (cached), straight from the browser after an upload, and fall
 * back to the original file, then to a quiet placeholder.
 */
export function Thumb({ media, size = 96 }: { media?: { url: string; kind: string; poster?: string; crop?: Crop } | null; size?: number }) {
  const url = media?.url ?? "";
  // Which source failed for which URL: "small" = optimizer, "full" = original file.
  const [failed, setFailed] = useState<{ url: string; level: "small" | "full" } | null>(null);
  const [loaded, setLoaded] = useState<string | null>(null);
  const level = failed?.url === url ? failed.level : null;
  const broken = !url || level === "full";
  const isVideo = media?.kind === "video";
  const crop = isVideo ? undefined : media?.crop;
  const local = isVideo ? undefined : localPreview(url);
  // A cropped photo is drawn larger than the tile, so it needs a larger copy.
  const source = local ? { src: local } : level === "small" ? { src: url } : thumbSources(url, crop ? (size * 100) / crop.width : size);
  const fail = () => setFailed({ url, level: level === null && !local && source.src !== url ? "small" : "full" });

  return (
    <div className="studio-thumb" data-empty={broken || undefined} data-loaded={loaded === url || undefined} style={{ width: size, height: size }}>
      {broken ? (
        <FileImageOutlined className="studio-thumb-empty" aria-hidden />
      ) : isVideo ? (
        <>
          {media?.poster ? (
            // eslint-disable-next-line @next/next/no-img-element -- poster still, resized like any image
            <img {...thumbSources(media.poster, size)} alt="" loading="lazy" decoding="async" onLoad={() => setLoaded(url)} onError={() => setFailed({ url, level: "full" })} />
          ) : (
            <video src={url} muted playsInline preload="metadata" onLoadedData={() => setLoaded(url)} onError={() => setFailed({ url, level: "full" })} />
          )}
          <PlayCircleOutlined className="studio-thumb-badge" />
        </>
      ) : crop ? (
        <CropFrame crop={crop} className="studio-thumb-crop">
          {/* eslint-disable-next-line @next/next/no-img-element -- srcset to optimizer URLs, with fallbacks */}
          <img key={source.src} {...source} alt="" loading="lazy" decoding="async" onLoad={() => setLoaded(url)} onError={fail} />
        </CropFrame>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- srcset to optimizer URLs, with fallbacks
        <img key={source.src} {...source} alt="" loading="lazy" decoding="async" onLoad={() => setLoaded(url)} onError={fail} />
      )}
    </div>
  );
}

/** Placeholder tiles in the grid's exact shape, so the page does not jump when files arrive. */
export function MediaGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="studio-media-grid" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="studio-media-skeleton">
          <div className="studio-thumb" />
          <span />
          <span />
        </div>
      ))}
    </div>
  );
}

/** Modal of the media library; pick one or several files. */
export function LibraryModal({
  open,
  kind,
  multiple,
  onClose,
  onPick,
}: {
  open: boolean;
  kind: Kind;
  multiple?: boolean;
  onClose: () => void;
  onPick: (media: LibraryMedia[]) => void;
}) {
  const [type, setType] = useState<"all" | "image" | "video">(kind === "any" ? "all" : kind);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<LibraryMedia[]>([]);
  const [meta, setMeta] = useState<PageMeta | null>(null);
  const [loading, setLoading] = useState(false);
  const [picked, setPicked] = useState<LibraryMedia[]>([]);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on open / filter change
    setLoading(true);
    api
      .list<LibraryMedia>("/admin/media", { page, limit: 30, search, type: type === "all" ? undefined : type })
      .then((r) => alive && (setItems(r.items), setMeta(r.meta)))
      .catch(() => alive && setItems([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [open, page, search, type]);

  const toggle = (m: LibraryMedia) => {
    if (!multiple) return onPick([m]);
    setPicked((p) => (p.some((x) => x.id === m.id) ? p.filter((x) => x.id !== m.id) : [...p, m]));
  };

  return (
    <Modal
      title="Select from files"
      open={open}
      onCancel={() => (setPicked([]), onClose())}
      width={920}
      destroyOnHidden
      footer={
        multiple ? (
          <Button type="primary" disabled={!picked.length} onClick={() => (onPick(picked), setPicked([]))}>
            Add {picked.length || ""} file{picked.length === 1 ? "" : "s"}
          </Button>
        ) : null
      }
    >
      <Flex gap={8} wrap style={{ marginBottom: 14 }}>
        {kind === "any" && (
          <Segmented
            value={type}
            onChange={(v) => (setType(v as typeof type), setPage(1))}
            options={[
              { value: "all", label: "All" },
              { value: "image", label: "Images" },
              { value: "video", label: "Videos" },
            ]}
          />
        )}
        <Input.Search allowClear placeholder="Search by name, alt text or tag" onSearch={(v) => (setSearch(v), setPage(1))} style={{ maxWidth: 320 }} />
      </Flex>
      <Spin spinning={loading && items.length > 0} delay={200}>
        {loading && !items.length ? (
          <MediaGridSkeleton count={10} />
        ) : !items.length ? (
          <Empty description="No files yet. Upload from the field or the Files screen." />
        ) : (
          <div className="studio-media-grid">
            {items.map((m) => {
              const on = picked.some((x) => x.id === m.id);
              return (
                <Card key={m.id} hoverable size="small" onClick={() => toggle(m)} className={on ? "is-picked" : ""} cover={<Thumb media={m} size={150} />} styles={{ body: { padding: "6px 8px" } }}>
                  <Flex align="center" gap={6}>
                    {multiple && <Checkbox checked={on} />}
                    <Typography.Text ellipsis style={{ fontSize: 13 }}>
                      {m.alt || m.originalName}
                    </Typography.Text>
                  </Flex>
                </Card>
              );
            })}
          </div>
        )}
      </Spin>
      {meta && meta.pages > 1 && (
        <Flex justify="end" style={{ marginTop: 16 }}>
          <Pagination current={page} pageSize={meta.limit} total={meta.total} onChange={setPage} showSizeChanger={false} />
        </Flex>
      )}
    </Modal>
  );
}

/**
 * Every image/video field in the Studio: drop files (uploaded to the library
 * straight away), or select from Files. Single or a sortable gallery.
 */
export default function MediaField({
  value,
  onChange,
  kind = "image",
  multiple = false,
  folder,
  libraryOnly = false,
}: {
  value: MediaRef | MediaRef[] | null | undefined;
  onChange: (value: MediaRef | MediaRef[] | null) => void;
  kind?: Kind;
  multiple?: boolean;
  folder?: string;
  /** Pick from Files only (no upload here); used by the page editor. */
  libraryOnly?: boolean;
}) {
  const { message } = App.useApp();
  const [busy, setBusy] = useState(0);
  const [library, setLibrary] = useState(false);
  const [cropping, setCropping] = useState<number | null>(null);
  const list: MediaRef[] = multiple ? (Array.isArray(value) ? value : []) : value && !Array.isArray(value) ? [value] : [];
  const accept = kind === "image" ? IMAGE_ACCEPT : kind === "video" ? VIDEO_ACCEPT : `${IMAGE_ACCEPT},${VIDEO_ACCEPT}`;

  const commit = (next: MediaRef[]) => onChange(multiple ? next : (next.at(-1) ?? null));
  const add = (refs: MediaRef[]) => commit(multiple ? [...list, ...refs] : refs);

  const upload = async (file: File) => {
    setBusy((n) => n + 1);
    try {
      const media = await uploadMedia(file, folder);
      add([toRef(media)]);
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy((n) => n - 1);
    }
  };

  const move = (i: number, d: -1 | 1) => {
    const next = [...list];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    commit(next);
  };

  return (
    <div className="studio-media-field">
      {list.length > 0 && (
        <div className="studio-media-grid" data-single={!multiple || undefined}>
          {list.map((m, i) => (
            <div key={`${m.url}-${i}`} className="studio-media-tile" data-cover={multiple && i === 0 ? "true" : undefined}>
              <Thumb media={m} size={multiple ? 132 : 180} />
              {multiple && i === 0 && <span className="studio-media-cover-tag">Cover</span>}
              <Flex className="studio-media-tools" gap={2}>
                {multiple && (
                  <>
                    <Button size="small" type="text" icon={<ArrowLeftOutlined />} disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move earlier" />
                    <Button size="small" type="text" icon={<ArrowRightOutlined />} disabled={i === list.length - 1} onClick={() => move(i, 1)} aria-label="Move later" />
                  </>
                )}
                <Button size="small" type="text" icon={<CloseOutlined />} onClick={() => commit(list.filter((_, j) => j !== i))} aria-label="Remove" />
              </Flex>
              <Flex align="center">
                <Input
                  size="small"
                  variant="borderless"
                  placeholder="Alt text"
                  value={m.alt ?? ""}
                  onChange={(e) => commit(list.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))}
                />
                {m.kind !== "video" && (
                  <Button size="small" type="link" onClick={() => setCropping(i)} aria-label={`Crop photo ${i + 1}`}>
                    {m.crop ? "Cropped" : "Crop"}
                  </Button>
                )}
              </Flex>
            </div>
          ))}
        </div>
      )}
      {libraryOnly && (multiple || list.length === 0) && (
        <div className="studio-media-pick">
          <Button icon={<FolderOpenOutlined />} onClick={() => setLibrary(true)}>
            Select from files
          </Button>
          <Typography.Text type="secondary" style={{ fontSize: 13 }}>
            New {kind === "video" ? "videos" : "images"} are uploaded in{" "}
            <a href="/admin/media" target="_blank" rel="noreferrer">
              Files
            </a>
            .
          </Typography.Text>
        </div>
      )}
      {!libraryOnly && (multiple || list.length === 0) && (
        <Upload.Dragger
          accept={accept}
          multiple={multiple}
          showUploadList={false}
          beforeUpload={(file) => {
            upload(file);
            return false;
          }}
          className="studio-media-drop"
        >
          <Spin spinning={busy > 0}>
            <Flex vertical align="center" gap={6} style={{ padding: "6px 0" }}>
              <PlusOutlined />
              <Typography.Text>
                Drop {kind === "video" ? "a video" : multiple ? "images or videos" : "an image"} here, or click to upload
              </Typography.Text>
              <Button
                size="small"
                icon={<FolderOpenOutlined />}
                onClick={(e) => {
                  e.stopPropagation();
                  setLibrary(true);
                }}
              >
                Select from files
              </Button>
            </Flex>
          </Spin>
        </Upload.Dragger>
      )}
      {!multiple && list.length > 0 && (
        <Button size="small" type="link" icon={<FolderOpenOutlined />} onClick={() => setLibrary(true)} style={{ paddingInline: 0 }}>
          Replace
        </Button>
      )}
      {cropping !== null && list[cropping] && (
        <CropModal
          media={list[cropping]}
          onClose={() => setCropping(null)}
          onSave={(crop) => {
            commit(list.map((x, j) => (j === cropping ? { ...x, crop } : x)));
            setCropping(null);
          }}
        />
      )}
      <LibraryModal
        open={library}
        kind={kind}
        multiple={multiple}
        onClose={() => setLibrary(false)}
        onPick={(picked) => {
          add(picked.map(toRef));
          setLibrary(false);
        }}
      />
    </div>
  );
}
