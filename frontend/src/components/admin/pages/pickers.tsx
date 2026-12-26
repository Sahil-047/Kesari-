"use client";

import { CheckOutlined, CloseOutlined, FolderOpenOutlined, PictureOutlined, PlusOutlined, SearchOutlined, ShoppingOutlined, SwapOutlined } from "@ant-design/icons";
import { Button, Empty, Input, Modal, Select, Skeleton } from "antd";
import Link from "next/link";
import { useState, type DragEvent, type ReactNode } from "react";
import CropModal from "@/components/admin/studio/CropModal";
import { LibraryModal, Thumb } from "@/components/admin/studio/MediaField";
import { categoryOptions, toRef, useMasters, type MasterProduct, type MediaRef } from "@/lib/admin/catalogue";
import { productPrice } from "@/lib/admin/format";

/* ---------------------------------------------------------------- shared */

export function move<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/** Drag-to-reorder props for the items of one list (keyboard and touch use the arrow controls). */
export function useDragOrder(onMove: (from: number, to: number) => void) {
  const [from, setFrom] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const end = () => {
    setFrom(null);
    setOver(null);
  };
  return (i: number) => ({
    draggable: true,
    "data-dragging": from === i || undefined,
    "data-over": (from !== null && over === i && from !== i) || undefined,
    onDragStart: (e: DragEvent) => {
      e.stopPropagation();
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", String(i));
      setFrom(i);
    },
    onDragOver: (e: DragEvent) => {
      if (from === null) return;
      e.preventDefault();
      if (over !== i) setOver(i);
    },
    onDrop: (e: DragEvent) => {
      if (from === null) return;
      e.preventDefault();
      if (from !== i) onMove(from, i);
      end();
    },
    onDragEnd: end,
  });
}

/** Search box and category filter shared by the product and photo pickers. */
function Filters({ search, onSearch, category, onCategory }: { search: string; onSearch: (v: string) => void; category?: string; onCategory: (v?: string) => void }) {
  const masters = useMasters();
  return (
    <div className="pb-filters">
      <Input allowClear autoFocus prefix={<SearchOutlined />} placeholder="Search products by name" aria-label="Search products" value={search} onChange={(e) => onSearch(e.target.value)} />
      <Select allowClear placeholder="All categories" aria-label="Category" value={category} onChange={onCategory} options={categoryOptions(masters?.categories ?? [])} />
    </div>
  );
}

function useFiltered(search: string, category?: string) {
  const masters = useMasters();
  const term = search.trim().toLowerCase();
  const inside = new Set(masters?.categories.filter((c) => c.id === category || c.parent === category).map((c) => c.id));
  return {
    ready: masters !== null,
    products: (masters?.products ?? []).filter((p) => p.name.toLowerCase().includes(term) && (!category || inside.has(p.category))),
  };
}

/* -------------------------------------------------------------- products */

/** Photo grid of products. One click picks; with `multiple`, tick several in the order they should show. */
function ProductPicker({
  open,
  multiple,
  selected,
  onClose,
  onPick,
}: {
  open: boolean;
  multiple?: boolean;
  selected: string[];
  onClose: () => void;
  onPick: (slugs: string[]) => void;
}) {
  return (
    <Modal title={multiple ? "Choose products" : "Choose a product"} open={open} onCancel={onClose} width={920} footer={null} destroyOnHidden>
      <ProductGrid multiple={multiple} selected={selected} onPick={onPick} />
    </Modal>
  );
}

function ProductGrid({ multiple, selected, onPick }: { multiple?: boolean; selected: string[]; onPick: (slugs: string[]) => void }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>();
  const [picked, setPicked] = useState(selected);
  const { ready, products } = useFiltered(search, category);

  const choose = (slug: string) => {
    if (!multiple) return onPick([slug]);
    setPicked((list) => (list.includes(slug) ? list.filter((s) => s !== slug) : [...list, slug]));
  };

  return (
    <>
      <Filters search={search} onSearch={setSearch} category={category} onCategory={setCategory} />
      <div className="pb-scroll">
        {!ready ? (
          <Skeleton active paragraph={{ rows: 6 }} />
        ) : !products.length ? (
          <Empty description={search || category ? "No product matches" : "No products yet"} style={{ padding: 32 }}>
            {!search && !category && <Link href="/admin/products/new">Add your first product</Link>}
          </Empty>
        ) : (
          <div className="pb-grid">
            {products.map((p) => {
              const at = picked.indexOf(p.slug);
              const hidden = p.status !== "active";
              return (
                <button key={p.id} type="button" className="pb-pick" aria-pressed={at >= 0} disabled={hidden && at < 0} onClick={() => choose(p.slug)}>
                  <Thumb media={p.photos[0]} size={150} />
                  {at >= 0 && <span className="pb-check">{multiple ? at + 1 : <CheckOutlined />}</span>}
                  <strong>{p.name}</strong>
                  <span>{hidden ? "Not active" : productPrice(p.priceInr)}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      {multiple && (
        <div className="pb-modal-foot">
          <span>{picked.length ? `${picked.length} chosen` : "Click products in the order they should appear"}</span>
          <Button type="primary" onClick={() => onPick(picked)}>
            Use {picked.length} {picked.length === 1 ? "product" : "products"}
          </Button>
        </div>
      )}
    </>
  );
}

/** The product a section is about. */
export function ProductField({ value, onChange }: { value: string; onChange: (slug: string) => void }) {
  const masters = useMasters();
  const [open, setOpen] = useState(false);
  const p = masters?.products.find((x) => x.slug === value);
  const missing = Boolean(value && masters && !p);
  const inactive = Boolean(p && p.status !== "active");
  const note = missing ? "Choose another one" : inactive ? "Not active, so it won’t show on the site" : p ? productPrice(p.priceInr) : "";
  return (
    <>
      {value ? (
        <div className="pb-chosen" data-warn={missing || inactive || undefined}>
          <Thumb media={p?.photos[0]} size={56} />
          <div className="pb-chosen-text">
            <strong>{p?.name ?? (missing ? "This product was removed" : "Loading…")}</strong>
            <span>{note}</span>
          </div>
          <Button size="small" onClick={() => setOpen(true)}>
            Change
          </Button>
          <Button size="small" type="text" icon={<CloseOutlined />} onClick={() => onChange("")} aria-label="Remove product" />
        </div>
      ) : (
        <button type="button" className="pb-empty" onClick={() => setOpen(true)}>
          <ShoppingOutlined />
          <strong>Choose a product</strong>
          <span>Its photo, name and link fill in by themselves</span>
        </button>
      )}
      <ProductPicker
        open={open}
        selected={value ? [value] : []}
        onClose={() => setOpen(false)}
        onPick={([slug]) => {
          setOpen(false);
          onChange(slug ?? "");
        }}
      />
    </>
  );
}

type TileProps = {
  media?: MediaRef | null;
  name: string;
  note?: string;
  index?: number;
  count?: number;
  drag?: ReturnType<ReturnType<typeof useDragOrder>>;
  active?: boolean;
  onOpen?: () => void;
  /** Left out where the order is set elsewhere. */
  onMove?: (from: number, to: number) => void;
  onRemove: () => void;
};

/** A tile in a strip: photo, name, remove, and arrows for keyboard and touch where it can be moved. */
export function Tile({ media, name, note, index = 0, count = 0, drag, active, onOpen, onMove, onRemove }: TileProps) {
  const body = (
    <>
      <Thumb media={media} size={120} />
      <strong>{name}</strong>
      {note && <span>{note}</span>}
    </>
  );
  return (
    <div className="pb-tile" data-active={active || undefined} {...drag}>
      {onOpen ? (
        <button type="button" className="pb-tile-main" aria-expanded={Boolean(active)} onClick={onOpen}>
          {body}
        </button>
      ) : (
        <div className="pb-tile-main">{body}</div>
      )}
      <div className="pb-tile-tools">
        {onMove && (
          <>
            <button type="button" disabled={index === 0} onClick={() => onMove(index, index - 1)} aria-label={`Move ${name} earlier`}>
              ‹
            </button>
            <button type="button" disabled={index === count - 1} onClick={() => onMove(index, index + 1)} aria-label={`Move ${name} later`}>
              ›
            </button>
          </>
        )}
        <button type="button" onClick={onRemove} aria-label={`Remove ${name}`}>
          <CloseOutlined />
        </button>
      </div>
    </div>
  );
}

export function AddTile({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="pb-tile pb-tile-add" onClick={onClick}>
      <PlusOutlined />
      <span>{label}</span>
    </button>
  );
}

/** Hand-picked products in order. */
export function ProductsField({ value, onChange }: { value: string[]; onChange: (slugs: string[]) => void }) {
  const masters = useMasters();
  const [open, setOpen] = useState(false);
  const reorder = (from: number, to: number) => onChange(move(value, from, to));
  const drag = useDragOrder(reorder);
  return (
    <>
      <div className="pb-strip">
        {value.map((slug, i) => {
          const p = masters?.products.find((x) => x.slug === slug);
          return (
            <Tile
              key={slug}
              media={p?.photos[0]}
              name={p?.name ?? (masters ? "Removed product" : "Loading…")}
              note={p && p.status !== "active" ? "Not active" : undefined}
              index={i}
              count={value.length}
              drag={drag(i)}
              onMove={reorder}
              onRemove={() => onChange(value.filter((s) => s !== slug))}
            />
          );
        })}
        <AddTile label={value.length ? "Add or change" : "Choose products"} onClick={() => setOpen(true)} />
      </div>
      <ProductPicker
        multiple
        open={open}
        selected={value}
        onClose={() => setOpen(false)}
        onPick={(slugs) => {
          setOpen(false);
          onChange(slugs);
        }}
      />
    </>
  );
}

/* ---------------------------------------------------------------- photos */

type Media = "image" | "video";
type PickedPhoto = { media: MediaRef; product?: string };
type First = (p: MasterProduct) => boolean;

/**
 * Every product's own photos (or films), listed under its name, so nothing is
 * uploaded twice. Files stays one click away for pictures that belong to no product.
 */
export function PhotoPicker({
  open,
  kind = "image",
  multiple,
  first,
  onClose,
  onPick,
}: {
  open: boolean;
  kind?: Media;
  multiple?: boolean;
  /** Products to list first (the section's own product, or the category's). */
  first?: First;
  onClose: () => void;
  onPick: (picked: PickedPhoto[]) => void;
}) {
  const masters = useMasters();
  const [asked, setAsked] = useState(false);
  // With no product films to offer, Files is the only place to look.
  const only = kind === "video" && Boolean(masters && !masters.products.some((p) => p.film));
  const files = asked || only;
  const word = kind === "video" ? "video" : "photo";
  return (
    <>
      <Modal title={multiple ? `Choose ${word}s` : `Choose a ${word}`} open={open && !files} onCancel={onClose} width={920} footer={null} destroyOnHidden>
        <PhotoList kind={kind} multiple={multiple} first={first} onPick={onPick} onFiles={() => setAsked(true)} />
      </Modal>
      <LibraryModal
        open={open && files}
        kind={kind}
        multiple={multiple}
        onClose={() => (only ? onClose() : setAsked(false))}
        onPick={(list) => {
          setAsked(false);
          onPick(list.map((m) => ({ media: toRef(m) })));
        }}
      />
    </>
  );
}

function PhotoList({ kind, multiple, first, onPick, onFiles }: { kind: Media; multiple?: boolean; first?: First; onPick: (picked: PickedPhoto[]) => void; onFiles: () => void }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>();
  const [picked, setPicked] = useState<PickedPhoto[]>([]);
  const { ready, products } = useFiltered(search, category);
  const mediaOf = (p: MasterProduct) => (kind === "video" ? (p.film ? [p.film] : []) : p.photos);
  const rank = (p: MasterProduct) => (first?.(p) ? 0 : 1);
  const listed = products.filter((p) => mediaOf(p).length).sort((a, b) => rank(a) - rank(b));

  const choose = (item: PickedPhoto) => {
    if (!multiple) return onPick([item]);
    setPicked((list) => (list.some((x) => x.media.url === item.media.url) ? list.filter((x) => x.media.url !== item.media.url) : [...list, item]));
  };

  return (
    <>
      <Filters search={search} onSearch={setSearch} category={category} onCategory={setCategory} />
      <div className="pb-scroll">
        {!ready ? (
          <Skeleton active paragraph={{ rows: 6 }} />
        ) : !listed.length ? (
          <Empty description={search || category ? "Nothing matches" : kind === "video" ? "No product has a video yet" : "No product has photos yet"} style={{ padding: 32 }} />
        ) : (
          listed.map((p) => (
            <section key={p.id} className="pb-photo-row" aria-label={p.name}>
              <h3>{p.name}</h3>
              <div className="pb-photo-list">
                {mediaOf(p).map((m, i) => {
                  const at = picked.findIndex((x) => x.media.url === m.url);
                  return (
                    <button key={`${i}-${m.url}`} type="button" className="pb-photo" aria-pressed={at >= 0} aria-label={`${p.name}, ${kind === "video" ? "video" : `photo ${i + 1}`}`} onClick={() => choose({ media: m, product: p.slug })}>
                      <Thumb media={m} size={104} />
                      {at >= 0 && <span className="pb-check">{at + 1}</span>}
                    </button>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </div>
      <div className="pb-modal-foot">
        <Button icon={<FolderOpenOutlined />} onClick={onFiles}>
          Choose from Files instead
        </Button>
        {multiple && (
          <Button type="primary" disabled={!picked.length} onClick={() => onPick(picked)}>
            Add {picked.length || ""} {picked.length === 1 ? "photo" : "photos"}
          </Button>
        )}
      </div>
    </>
  );
}

/**
 * One photo or film of a section. Blank, it shows the chosen product's own;
 * that product's other photos sit right below for a one-click change.
 */
export function PhotoField({
  kind = "image",
  value,
  auto,
  product,
  first,
  onChange,
}: {
  kind?: Media;
  value?: MediaRef | null;
  /** What shows while nothing is picked by hand. */
  auto?: MediaRef | null;
  product?: MasterProduct;
  first?: First;
  onChange: (media: MediaRef | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [cropping, setCropping] = useState(false);
  const own = value?.url ? value : null;
  const shown = own ?? auto;
  const word = kind === "video" ? "video" : "photo";
  const choices = kind === "image" ? (product?.photos ?? []) : [];
  const offered = kind === "video" ? product?.film : product?.photos[0];
  const note: ReactNode = !own && auto?.url ? (product ? `From ${product.name}` : "Chosen automatically") : null;
  return (
    <div>
      {shown?.url ? (
        <div className="pb-photo-now">
          <Thumb media={shown} size={96} />
          <div className="pb-chosen-text">
            {note && <span>{note}</span>}
            <div className="pb-actions">
              <Button size="small" icon={<SwapOutlined />} onClick={() => setOpen(true)}>
                Change {word}
              </Button>
              {kind === "image" && (
                <Button size="small" onClick={() => setCropping(true)}>
                  {shown.crop ? "Edit crop" : "Crop"}
                </Button>
              )}
              {own && (
                <Button size="small" type="text" onClick={() => onChange(null)}>
                  {offered ? `Use the product’s ${word}` : "Remove"}
                </Button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <button type="button" className="pb-empty pb-empty-row" onClick={() => setOpen(true)}>
          <PictureOutlined />
          <strong>Choose a {word}</strong>
        </button>
      )}
      {choices.length > 1 && (
        <div className="pb-photo-list pb-photo-quick" role="group" aria-label={`Photos of ${product?.name}`}>
          {choices.map((m, i) => (
            <button key={`${i}-${m.url}`} type="button" className="pb-photo" aria-pressed={shown?.url === m.url} aria-label={`Photo ${i + 1}`} onClick={() => onChange(m)}>
              <Thumb media={m} size={52} />
            </button>
          ))}
        </div>
      )}
      {cropping && shown && (
        <CropModal
          media={shown}
          onClose={() => setCropping(false)}
          onSave={(crop) => {
            setCropping(false);
            onChange({ ...shown, crop });
          }}
        />
      )}
      <PhotoPicker
        open={open}
        kind={kind}
        first={first ?? ((p) => p.slug === product?.slug)}
        onClose={() => setOpen(false)}
        onPick={([item]) => {
          setOpen(false);
          if (item) onChange(item.media);
        }}
      />
    </div>
  );
}
