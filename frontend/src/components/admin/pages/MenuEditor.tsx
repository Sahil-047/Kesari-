"use client";

import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, DownOutlined, HolderOutlined, PlusOutlined, RightOutlined } from "@ant-design/icons";
import { Button, Input, Select, Switch } from "antd";
import { useState, type ReactNode } from "react";
import { LinkPicker } from "@/components/admin/studio/Field";
import type { MediaRef } from "@/lib/admin/catalogue";
import { AUTO_LISTS, columnOf, menuItemOf, newBlock, PHOTO_LISTS, type Block, type LinkColumn, type LinkRow, type MenuItem, type MenuPhoto, type Section } from "@/lib/cms/sections";
import { Row } from "./controls";
import { move, PhotoField, useDragOrder } from "./pickers";

type Props = { section: Section; max: number; onChange: (blocks: Block[]) => void; onOpen?: (id: string | null) => void };

const replace = <T,>(list: T[], i: number, item: T) => list.map((x, j) => (j === i ? item : x));
const without = <T,>(list: T[], i: number) => list.filter((_, j) => j !== i);
/** The auto lists by name, for the line under a menu. */
const listName = (value: string) => AUTO_LISTS.find((l) => l.value === value)?.label;

/** Up, down and remove for one line of a list. */
function Tools({ name, i, count, onMove, onRemove }: { name: string; i: number; count: number; onMove: (to: number) => void; onRemove: () => void }) {
  return (
    <span className="pb-tools">
      <Button size="small" type="text" icon={<ArrowUpOutlined />} disabled={i === 0} onClick={() => onMove(i - 1)} aria-label={`Move ${name} up`} />
      <Button size="small" type="text" icon={<ArrowDownOutlined />} disabled={i === count - 1} onClick={() => onMove(i + 1)} aria-label={`Move ${name} down`} />
      <Button size="small" type="text" icon={<DeleteOutlined />} onClick={onRemove} aria-label={`Remove ${name}`} />
    </span>
  );
}

/** Links added by hand: the words and where they lead. */
function LinkRows({ links, onChange }: { links: LinkRow[]; onChange: (links: LinkRow[]) => void }) {
  return (
    <div className="pb-links">
      {links.map((l, i) => (
        <div key={i} className="pb-link">
          <Input value={l.label} placeholder="Name" aria-label={`Link ${i + 1} name`} onChange={(e) => onChange(replace(links, i, { ...l, label: e.target.value }))} />
          <Tools name={l.label || `link ${i + 1}`} i={i} count={links.length} onMove={(to) => onChange(move(links, i, to))} onRemove={() => onChange(without(links, i))} />
          <LinkPicker value={l.href} onChange={(href) => onChange(replace(links, i, { ...l, href }))} placeholder="Goes to" />
        </div>
      ))}
      <Button size="small" icon={<PlusOutlined />} className="pb-self-start" onClick={() => onChange([...links, { label: "", href: "" }])}>
        Add link
      </Button>
    </div>
  );
}

function ColumnFields({ column, onChange }: { column: LinkColumn; onChange: (c: LinkColumn) => void }) {
  return (
    <>
      <Input value={column.title} placeholder="Title" aria-label="Title of the list" onChange={(e) => onChange({ ...column, title: e.target.value })} />
      <Select value={column.list} aria-label="What the list shows" options={AUTO_LISTS.map((l) => ({ ...l }))} onChange={(list: string) => onChange({ ...column, list })} style={{ width: "100%" }} />
      <LinkRows links={column.links} onChange={(links) => onChange({ ...column, links })} />
    </>
  );
}

/** Draggable lines that open to show their settings, one at a time. */
function Folds({ blocks, max, word, name, note, onChange, onAdd, onOpen, children }: { blocks: Block[]; max: number; word: string; name: (b: Block) => string; note: (b: Block) => string; onChange: (blocks: Block[]) => void; onAdd: () => Block; onOpen?: (id: string | null) => void; children: (b: Block) => ReactNode }) {
  const [open, setOpen] = useState<string | null>(null);
  const drag = useDragOrder((from, to) => onChange(move(blocks, from, to)));
  const show = (id: string | null) => {
    setOpen(id);
    onOpen?.(id);
  };
  return (
    <div>
      <ol className="pb-sections">
        {blocks.map((b, i) => {
          const opened = open === b.id;
          const title = name(b) || `New ${word}`;
          return (
            <li key={b.id} className="pb-fold" data-open={opened || undefined} {...(opened ? {} : drag(i))}>
              <div className="pb-section">
                <HolderOutlined className="pb-grip" aria-hidden />
                <button type="button" className="pb-section-main" aria-expanded={opened} onClick={() => show(opened ? null : b.id)}>
                  <span>
                    <strong>{title}</strong>
                    <small>{note(b)}</small>
                  </span>
                  {opened ? <DownOutlined aria-hidden /> : <RightOutlined aria-hidden />}
                </button>
                <Tools name={title} i={i} count={blocks.length} onMove={(to) => onChange(move(blocks, i, to))} onRemove={() => {
                  if (opened) show(null);
                  onChange(blocks.filter((x) => x.id !== b.id));
                }} />
              </div>
              {opened && <div className="pb-fold-body">{children(b)}</div>}
            </li>
          );
        })}
      </ol>
      {blocks.length < max && (
        <Button
          icon={<PlusOutlined />}
          onClick={() => {
            const b = onAdd();
            onChange([...blocks, b]);
            show(b.id);
          }}
        >
          Add {word}
        </Button>
      )}
    </div>
  );
}

/** The navbar's menus: each a link, with its own dropdown of lists and photos. */
export function MenuItems({ section, max, onChange, onOpen }: Props) {
  const blocks = section.blocks;
  const describe = (b: Block) => {
    const m = menuItemOf(b.settings);
    const inside = [...m.columns.map((c) => c.title || listName(c.list) || "Links"), ...(m.photos ? ["Photos"] : [])];
    return inside.length ? `Dropdown: ${inside.join(", ")}` : "Link";
  };
  return (
    <Folds
      blocks={blocks}
      max={max}
      word="menu"
      name={(b) => menuItemOf(b.settings).label}
      note={describe}
      onChange={onChange}
      onOpen={onOpen}
      onAdd={() => newBlock(section, menuItemOf({}))}
    >
      {(b) => {
        const m = menuItemOf(b.settings);
        const patch = (p: Partial<MenuItem>) => onChange(blocks.map((x) => (x.id === b.id ? { ...x, settings: { ...m, ...p } } : x)));
        const opens = m.columns.length > 0 || Boolean(m.photos);
        return (
          <>
            <Row label="Name" htmlFor={`${b.id}-label`}>
              <Input id={`${b.id}-label`} value={m.label} onChange={(e) => patch({ label: e.target.value })} />
            </Row>
            <Row label="Goes to">
              <LinkPicker value={m.href} onChange={(href) => patch({ href })} placeholder="Product, category or page" />
            </Row>
            <Row label="Dropdown lists">
              {m.columns.map((c, i) => (
                <div key={i} className="pb-sub">
                  <div className="pb-sub-head">
                    <strong>List {i + 1}</strong>
                    <Tools name={`list ${i + 1}`} i={i} count={m.columns.length} onMove={(to) => patch({ columns: move(m.columns, i, to) })} onRemove={() => patch({ columns: without(m.columns, i) })} />
                  </div>
                  <ColumnFields column={c} onChange={(next) => patch({ columns: replace(m.columns, i, next) })} />
                </div>
              ))}
              {m.columns.length < 4 && (
                <Button size="small" className="pb-after" icon={<PlusOutlined />} onClick={() => patch({ columns: [...m.columns, columnOf({})] })}>
                  Add list
                </Button>
              )}
            </Row>
            {m.columns.length < 4 && (
              <Row label="Dropdown photos">
                <Select value={m.photos} aria-label="Dropdown photos" options={PHOTO_LISTS.map((l) => ({ ...l }))} onChange={(photos: string) => patch({ photos })} />
                {m.photos === "own" && <Photos images={m.images} max={4 - m.columns.length} onChange={(images) => patch({ images })} />}
              </Row>
            )}
            {opens && (
              <div className="pb-switch-row">
                <label htmlFor={`${b.id}-phone`}>Only a link on phones</label>
                <Switch id={`${b.id}-phone`} checked={m.phoneLink} onChange={(phoneLink) => patch({ phoneLink })} />
              </div>
            )}
          </>
        );
      }}
    </Folds>
  );
}

/** Photos chosen for a dropdown, each with its name and link. */
function Photos({ images, max, onChange }: { images: MenuPhoto[]; max: number; onChange: (images: MenuPhoto[]) => void }) {
  return (
    <>
      {images.map((p, i) => (
        <div key={i} className="pb-sub">
          <div className="pb-sub-head">
            <strong>Photo {i + 1}</strong>
            <Tools name={`photo ${i + 1}`} i={i} count={images.length} onMove={(to) => onChange(move(images, i, to))} onRemove={() => onChange(without(images, i))} />
          </div>
          <PhotoField value={p.image as MediaRef | null} onChange={(image) => onChange(replace(images, i, { ...p, image }))} />
          <Input value={p.label} placeholder="Name" aria-label={`Photo ${i + 1} name`} onChange={(e) => onChange(replace(images, i, { ...p, label: e.target.value }))} />
          <LinkPicker value={p.href} onChange={(href) => onChange(replace(images, i, { ...p, href }))} placeholder="Goes to" />
        </div>
      ))}
      {images.length < max && (
        <Button size="small" className="pb-after" icon={<PlusOutlined />} onClick={() => onChange([...images, { label: "", href: "", image: null }])}>
          Add photo
        </Button>
      )}
    </>
  );
}

/** The footer's groups of links. */
export function FooterColumns({ section, max, onChange }: Props) {
  const blocks = section.blocks;
  return (
    <Folds
      blocks={blocks}
      max={max}
      word="column"
      name={(b) => columnOf(b.settings).title}
      note={(b) => {
        const c = columnOf(b.settings);
        return [c.list && listName(c.list), c.links.length && `${c.links.length} ${c.links.length === 1 ? "link" : "links"}`].filter(Boolean).join(", ") || "Empty";
      }}
      onChange={onChange}
      onAdd={() => newBlock(section, columnOf({}))}
    >
      {(b) => <ColumnFields column={columnOf(b.settings)} onChange={(c) => onChange(blocks.map((x) => (x.id === b.id ? { ...x, settings: { ...c } } : x)))} />}
    </Folds>
  );
}
