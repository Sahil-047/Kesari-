"use client";

import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { App, Button, Collapse, Input, InputNumber, Select, Switch, Typography } from "antd";
import { useId, useState, type KeyboardEvent, type MouseEvent } from "react";
import Field, { LinkPicker } from "@/components/admin/studio/Field";
import { Thumb } from "@/components/admin/studio/MediaField";
import { useMasters, type AdminCategory, type MasterProduct, type MediaRef } from "@/lib/admin/catalogue";
import { PRODUCT_TYPE } from "@/lib/cms/design";
import { fieldProblem, fontChoice, LEGACY_SOURCES, newBlock, resolveSettings, SECTION_BY_TYPE, str, type Block, type FieldDef, type Section, type SourceProduct } from "@/lib/cms/sections";
import { ColourField, FontField, RangeField, Row, SpaceField } from "./controls";
import { FooterColumns, MenuItems } from "./MenuEditor";
import { AddTile, move, PhotoField, PhotoPicker, ProductField, ProductsField, Tile, useDragOrder } from "./pickers";

type Settings = Record<string, unknown>;

/** The Studio's view of a product as the source of blank fields (the storefront builds the same from its catalogue). */
export const sourceOf = (p?: MasterProduct): SourceProduct | undefined =>
  p && p.status === "active" ? { slug: p.slug, name: p.name, image: p.photos[0] ?? null, film: p.film ?? null } : undefined;

/* ---------------------------------------------------------------- fields */

/** The fields of a section or block; blanks show what the chosen product fills in. */
function Fields({ fields, settings, onPatch, onProduct }: { fields: FieldDef[]; settings: Settings; onPatch: (patch: Settings) => void; onProduct?: (slug: string) => void }) {
  const masters = useMasters();
  const base = useId();
  const chosen = masters?.products.find((p) => p.slug === settings.product);
  const product = chosen?.status === "active" ? chosen : undefined;
  const filled = resolveSettings(fields, settings, sourceOf(product));
  const visible = fields.filter((f) => !f.showIf || f.showIf.in.includes(str(settings, f.showIf.field)));

  const control = (f: FieldDef) => {
    const id = `${base}-${f.name}`;
    const value = settings[f.name];
    const set = (v: unknown) => onPatch({ [f.name]: v });
    const follows = Boolean(product && f.from && !value);

    switch (f.type) {
      case "product":
        return (
          <Row key={f.name} label={f.label}>
            <ProductField value={str(settings, f.name)} onChange={onProduct ?? set} />
          </Row>
        );
      case "products":
        return (
          <Row key={f.name} label={f.label}>
            <ProductsField value={Array.isArray(value) ? (value as string[]) : []} onChange={set} />
          </Row>
        );
      case "image":
      case "video":
        return (
          <Row key={f.name} label={f.label} note={f.hint}>
            <PhotoField kind={f.type} value={value as MediaRef | null} auto={(filled[f.name] as MediaRef | null) ?? null} product={f.from ? product : undefined} onChange={set} />
          </Row>
        );
      case "link":
        return (
          <Row key={f.name} label={f.label}>
            <LinkPicker value={str(settings, f.name, f.fallback)} onChange={set} placeholder={follows ? `${product!.name} (product page)` : "Product, category or page"} />
          </Row>
        );
      case "text":
      case "textarea": {
        if (f.policyFormat) return <PolicyText key={f.name} id={id} value={str(settings, f.name)} onChange={set} />;
        const problem = fieldProblem(f, value);
        const shared = {
          id,
          value: str(settings, f.name, f.fallback),
          placeholder: follows ? String(filled[f.name] ?? "") : undefined,
          onChange: (e: { target: { value: string } }) => set(e.target.value),
          status: problem ? ("error" as const) : undefined,
        };
        return (
          <Row key={f.name} label={f.label} htmlFor={id} note={follows && filled[f.name] ? (f.from === "action" ? "Filled in" : "From the product") : f.hint}>
            {f.type === "text" ? <Input {...shared} /> : <Input.TextArea {...shared} autoSize={{ minRows: 2, maxRows: 8 }} />}
            {problem && <Typography.Text type="danger">{problem}</Typography.Text>}
          </Row>
        );
      }
      case "font": {
        const control = <FontField key={f.name} value={fontChoice(settings, f.name)} follows={f.follows} onChange={set} />;
        // Alone in its group, the group's name says what it is.
        return f.label === f.group ? (
          control
        ) : (
          <div key={f.name} className="pb-sub">
            <strong>{f.label}</strong>
            {control}
          </div>
        );
      }
      case "colour":
        return (
          <Row key={f.name} label={f.label}>
            <ColourField value={value} onChange={set} />
          </Row>
        );
      case "range":
        return <RangeField key={f.name} label={f.label} value={value} min={f.min} max={f.max} onChange={set} />;
      case "space":
        return <SpaceField key={f.name} label={f.label} value={value} min={f.min} max={f.max} onChange={set} />;
      case "boolean":
        return (
          <div key={f.name} className="pb-switch-row">
            <label htmlFor={id}>{f.label}</label>
            <Switch id={id} checked={Boolean(value ?? f.initial)} onChange={set} />
          </div>
        );
      case "number":
        return (
          <Row key={f.name} label={f.label} htmlFor={id}>
            <InputNumber id={id} min={1} max={24} value={Number(value) || 8} onChange={(v) => set(v ?? 8)} />
          </Row>
        );
      case "select": {
        // A choice saved by an older editor stays listed until it is changed.
        const legacy = f.name === "source" ? LEGACY_SOURCES[String(value)] : undefined;
        const options = legacy ? [...(f.options ?? []), { value: String(value), label: legacy }] : f.options;
        const current = value || (f.name === "source" ? "curated" : (f.initial ?? f.options?.[0]?.value));
        return (
          <Row key={f.name} label={f.label}>
            <Field field={{ ...f, options }} value={current} onChange={set} />
          </Row>
        );
      }
      default:
        return (
          <Row key={f.name} label={f.label}>
            <Field field={f} value={value} onChange={set} />
          </Row>
        );
    }
  };

  const more = visible.filter((f) => f.more);
  const used = more.some((f) => settings[f.name] && settings[f.name] !== f.initial);
  return (
    <>
      {visible.filter((f) => !f.more).map(control)}
      {more.length > 0 && (
        <Collapse
          ghost
          size="small"
          className="pb-more"
          defaultActiveKey={used ? ["more"] : []}
          items={[{ key: "more", label: "More options", children: <div className="pb-fields">{more.map(control)}</div> }]}
        />
      )}
    </>
  );
}

/* ---------------------------------------------------------------- blocks */

function PolicyText({ id, value, onChange }: { id: string; value: string; onChange: (text: string) => void }) {
  function insert(marker: string) {
    const input = document.getElementById(id) as HTMLTextAreaElement;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const before = value.slice(0, start).trimEnd();
    const after = value.slice(end).trimStart();
    const prefix = before ? before + "\n\n" : "";
    const lines = value.slice(start, end).trim().split(/\n+/).map((line) => line.replace(/^(##|-)\s+/, ""));
    const body = marker + lines.join(marker === "- " ? "\n- " : " ");
    onChange(prefix + body + (after ? "\n\n" + after : ""));
    requestAnimationFrame(() => {
      input.focus();
      const cursor = prefix.length + body.length;
      input.setSelectionRange(cursor, cursor);
    });
  }
  return (
    <Row label="Policy text" htmlFor={id}>
      <div className="pb-sub-head">
        <Button size="small" onClick={() => insert("## ")}>Subheading</Button>
        <Button size="small" onClick={() => insert("- ")}>Bullet list</Button>
      </div>
      <Input.TextArea id={id} value={value} autoSize={{ minRows: 8, maxRows: 18 }} onChange={(e) => onChange(e.target.value)} />
      <p className="pb-quiet">Select text to format it. Leave a blank line between paragraphs.</p>
    </Row>
  );
}

type BlocksProps = { section: Section; max: number; onChange: (blocks: Block[]) => void; onOpen?: (id: string | null) => void };
const patchBlock = (blocks: Block[], id: string, patch: Settings) => blocks.map((b) => (b.id === id ? { ...b, settings: { ...b.settings, ...patch } } : b));

/** Category tiles, in the order of the Categories page: each shows its own photo (or its first product's) unless another is picked. */
function CategoryTiles({ section, max, onChange }: BlocksProps) {
  const masters = useMasters();
  const [editing, setEditing] = useState<string | null>(null);
  const categories = (masters?.categories ?? []).filter((c) => c.isActive);
  const place = (b: Block) => categories.findIndex((c) => c.slug === b.settings.category);
  const blocks = [...section.blocks].sort((a, b) => place(a) - place(b));
  const inBranch = (c: AdminCategory) => {
    const ids = new Set([c.id, ...categories.filter((x) => x.parent === c.id).map((x) => x.id)]);
    return (p: MasterProduct) => ids.has(p.category);
  };
  const photoOf = (c?: AdminCategory): MediaRef | null => {
    if (!c) return null;
    if (c.image?.url) return c.image;
    const belongs = inBranch(c);
    return masters?.products.find((p) => p.status === "active" && p.photos.length > 0 && belongs(p))?.photos[0] ?? null;
  };

  if (!blocks.length) {
    const top = categories.filter((c) => !c.parent).sort((a, b) => a.sortOrder - b.sortOrder);
    return (
      <Row label="Categories" note="All main categories">
        <div className="pb-strip">
          {top.map((c) => (
            <div key={c.id} className="pb-tile">
              <div className="pb-tile-main">
                <Thumb media={photoOf(c)} size={120} />
                <strong>{c.name}</strong>
              </div>
            </div>
          ))}
        </div>
        <Button className="pb-after" disabled={!top.length} onClick={() => onChange(top.slice(0, max).map((c) => newBlock(section, { category: c.slug })))}>
          Choose
        </Button>
      </Row>
    );
  }

  const used = new Set(blocks.map((b) => str(b.settings, "category")));
  const rest = categories.filter((c) => !used.has(c.slug));
  const current = blocks.find((b) => b.id === editing);
  const currentCategory = categories.find((c) => c.slug === current?.settings.category);
  return (
    <Row label="Categories" note="Click one to change its photo">
      <div className="pb-strip">
        {blocks.map((b) => {
          const c = categories.find((x) => x.slug === b.settings.category);
          const own = b.settings.image as MediaRef | null | undefined;
          return (
            <Tile
              key={b.id}
              media={own?.url ? own : photoOf(c)}
              name={c?.name ?? (masters ? "Hidden category" : "Loading…")}
              active={editing === b.id}
              onOpen={() => setEditing(editing === b.id ? null : b.id)}
              onRemove={() => onChange(blocks.filter((x) => x.id !== b.id))}
            />
          );
        })}
      </div>
      {current && (
        <div className="pb-sub">
          <strong>{currentCategory?.name ?? "Category"} photo</strong>
          <PhotoField value={current.settings.image as MediaRef | null} auto={photoOf(currentCategory)} first={currentCategory && inBranch(currentCategory)} onChange={(m) => onChange(patchBlock(blocks, current.id, { image: m }))} />
        </div>
      )}
      {rest.length > 0 && blocks.length < max && (
        <div className="pb-chips">
          {rest.map((c) => (
            <Button key={c.id} size="small" icon={<PlusOutlined />} onClick={() => onChange([...blocks, newBlock(section, { category: c.slug })])}>
              {c.name}
            </Button>
          ))}
        </div>
      )}
    </Row>
  );
}

const NUDGE: Record<string, [number, number]> = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] };

/** Lookbook: pick product photos; each one links to its product. Click the photo to place the dot. */
function LookbookFrames({ section, max, onChange }: BlocksProps) {
  const masters = useMasters();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const blocks = section.blocks;
  const reorder = (from: number, to: number) => onChange(move(blocks, from, to));
  const drag = useDragOrder(reorder);
  const productOf = (b: Block) => masters?.products.find((p) => p.slug === b.settings.product);
  const photoOf = (b: Block) => {
    const own = b.settings.image as MediaRef | null | undefined;
    return own?.url ? own : productOf(b)?.photos[0];
  };
  const current = blocks.find((b) => b.id === editing);
  const patch = (p: Settings) => current && onChange(patchBlock(blocks, current.id, p));
  const x = Number(current?.settings.x) || 50;
  const y = Number(current?.settings.y) || 50;

  const place = (e: MouseEvent<HTMLButtonElement>) => {
    // Enter and Space also fire a click, without a position: leave the dot alone.
    if (e.detail === 0) return;
    const box = e.currentTarget.getBoundingClientRect();
    patch({ x: Math.round(((e.clientX - box.left) / box.width) * 100), y: Math.round(((e.clientY - box.top) / box.height) * 100) });
  };
  const nudge = (e: KeyboardEvent) => {
    const step = NUDGE[e.key];
    if (!step) return;
    e.preventDefault();
    const keep = (n: number) => Math.min(98, Math.max(2, n));
    patch({ x: keep(x + step[0]), y: keep(y + step[1]) });
  };

  return (
    <Row label="Photos" note={`${blocks.length} of ${max}`}>
      <div className="pb-strip">
        {blocks.map((b, i) => (
          <Tile
            key={b.id}
            media={photoOf(b)}
            name={productOf(b)?.name ?? "No product"}
            index={i}
            count={blocks.length}
            drag={drag(i)}
            active={editing === b.id}
            onOpen={() => setEditing(editing === b.id ? null : b.id)}
            onMove={reorder}
            onRemove={() => onChange(blocks.filter((q) => q.id !== b.id))}
          />
        ))}
        {blocks.length < max && <AddTile label="Add photos" onClick={() => setAdding(true)} />}
      </div>
      {current && (
        <div className="pb-sub">
          <strong>Click the photo where the product dot should be</strong>
          <button type="button" className="pb-hotspot" style={{ aspectRatio: str(current.settings, "ratio", "3/4") }} onClick={place} onKeyDown={nudge} aria-label={`Product dot at ${x}% across, ${y}% down. Use the arrow keys to move it`}>
            <Thumb media={photoOf(current)} size={260} />
            <span style={{ left: `${x}%`, top: `${y}%` }} />
          </button>
          <div className="pb-fields">
            <Fields fields={(SECTION_BY_TYPE.get(section.type)?.block?.fields ?? []).filter((f) => f.name !== "x" && f.name !== "y")} settings={current.settings} onPatch={patch} />
          </div>
        </div>
      )}
      <PhotoPicker
        multiple
        open={adding}
        onClose={() => setAdding(false)}
        onPick={(list) => {
          setAdding(false);
          onChange([...blocks, ...list.slice(0, max - blocks.length).map((p) => newBlock(section, { image: p.media, product: p.product ?? "", ratio: "3/4" }))]);
        }}
      />
    </Row>
  );
}

/** Plain repeated rows: journey steps, announcement messages, the outfits of a ceremony. */
function Rows({ section, max, onChange }: BlocksProps) {
  const masters = useMasters();
  const def = SECTION_BY_TYPE.get(section.type)!.block!;
  const blocks = section.blocks;
  /** Another product brings its own photo and link; words already typed stay. */
  const chooseProduct = (id: string, slug: string) => {
    const pictured = Boolean(masters?.products.find((p) => p.slug === slug)?.photos.length);
    const follow = slug ? def.fields.filter((f) => f.from === "link" || (f.from === "image" && pictured)) : [];
    onChange(patchBlock(blocks, id, { product: slug, ...Object.fromEntries(follow.map((f) => [f.name, f.type === "link" ? "" : null])) }));
  };
  const word = def.label.toLowerCase();
  return (
    <div className="pb-fields">
      {blocks.map((b, i) => (
        <div key={b.id} className="pb-sub">
          <div className="pb-sub-head">
            <strong>
              {def.label} {i + 1}
            </strong>
            <span>
              <Button size="small" type="text" icon={<ArrowUpOutlined />} disabled={i === 0} onClick={() => onChange(move(blocks, i, i - 1))} aria-label={`Move ${word} ${i + 1} up`} />
              <Button size="small" type="text" icon={<ArrowDownOutlined />} disabled={i === blocks.length - 1} onClick={() => onChange(move(blocks, i, i + 1))} aria-label={`Move ${word} ${i + 1} down`} />
              <Button size="small" type="text" icon={<DeleteOutlined />} onClick={() => onChange(blocks.filter((x) => x.id !== b.id))} aria-label={`Remove ${word} ${i + 1}`} />
            </span>
          </div>
          {section.type === "faq-category" ? (
            <Collapse ghost defaultActiveKey={str(b.settings, "question") ? [] : ["edit"]} items={[{
              key: "edit",
              label: str(b.settings, "question") || "New question",
              children: (
                <div className="pb-fields">
                  <Fields fields={def.fields.slice(0, 2)} settings={b.settings} onPatch={(p) => onChange(patchBlock(blocks, b.id, p))} />
                  <Collapse ghost defaultActiveKey={b.settings.linkHref || b.settings.linkLabel ? ["link"] : []} items={[{
                    key: "link", label: "Answer link (optional)",
                    children: <Fields fields={def.fields.slice(2)} settings={b.settings} onPatch={(p) => onChange(patchBlock(blocks, b.id, p))} />,
                  }]} />
                </div>
              ),
            }]} />
          ) : (
            <Fields fields={def.fields} settings={b.settings} onPatch={(p) => onChange(patchBlock(blocks, b.id, p))} onProduct={(slug) => chooseProduct(b.id, slug)} />
          )}
        </div>
      ))}
      {blocks.length < max && (
        <Button icon={<PlusOutlined />} className="pb-self-start" onClick={() => onChange([...blocks, newBlock(section)])}>
          Add {word}
        </Button>
      )}
    </div>
  );
}

function Blocks(props: BlocksProps) {
  if (props.section.type === "categories") return <CategoryTiles {...props} />;
  if (props.section.type === "navbar") return <MenuItems {...props} />;
  if (props.section.type === "footer") return <FooterColumns {...props} />;
  if (props.section.type === "lookbook") return <LookbookFrames {...props} />;
  return <Rows {...props} />;
}

/* --------------------------------------------------------------- section */

const hasValue = (v: unknown) => (typeof v === "string" ? v !== "" : Boolean((v as { url?: string } | null)?.url));

/** Keep the product editor short even when a single accordion needs its own type. */
function ProductTypography({ settings, onPatch, onOpen }: { settings: Settings; onPatch: (patch: Settings) => void; onOpen?: (id: string) => void }) {
  const id = useId();
  const [part, setPart] = useState(PRODUCT_TYPE[0].name);
  return (
    <>
      <Row label="Text to style" htmlFor={id}>
        <Select
          id={id}
          showSearch
          optionFilterProp="label"
          value={part}
          options={PRODUCT_TYPE.map(({ name, label }) => ({ value: name, label }))}
          onChange={(name) => {
            setPart(name);
            onOpen?.(name);
          }}
        />
      </Row>
      <FontField key={part} value={fontChoice(settings, part)} follows="Inherit font" onChange={(v) => onPatch({ [part]: v })} />
      <p className="pb-quiet">Applies to every product. Individual accordion styles take priority over shared styles.</p>
    </>
  );
}

/** Everything there is to set on one section. `onChange` receives an updater, so late changes (Undo) never drop newer edits. */
export default function SectionForm({ section, onChange, onOpen }: { section: Section; onChange: (update: (s: Section) => Section) => void; onOpen?: (id: string | null) => void }) {
  const { message } = App.useApp();
  const masters = useMasters();
  const def = SECTION_BY_TYPE.get(section.type);
  if (!def) return null;
  const patch = (p: Settings) => onChange((s) => ({ ...s, settings: { ...s.settings, ...p } }));

  /** A newly chosen product brings its own photo, film and link; words already typed stay. */
  const chooseProduct = (slug: string) => {
    if (!slug) return patch({ product: "" });
    const next = masters?.products.find((p) => p.slug === slug);
    // A film-only section keeps its film when the product has none to offer.
    const pictured = def.fields.some((f) => f.from === "image") && Boolean(next?.photos.length);
    const follow = def.fields.filter((f) => f.from === "link" || (f.from === "image" && pictured) || (f.from === "film" && (next?.film || pictured)));
    const before = { product: section.settings.product, ...Object.fromEntries(follow.map((f) => [f.name, section.settings[f.name]])) };
    patch({ product: slug, ...Object.fromEntries(follow.map((f) => [f.name, f.type === "link" ? "" : null])) });
    if (!follow.some((f) => hasValue(section.settings[f.name]))) return;
    const key = `product-${section.id}`;
    message.open({
      key,
      type: "success",
      duration: 8,
      content: (
        <>
          Now showing {next?.name ?? "the product"}
          <Button
            size="small"
            type="link"
            onClick={() => {
              patch(before);
              message.destroy(key);
            }}
          >
            Undo
          </Button>
        </>
      ),
    });
  };

  const blocks = def.block && <Blocks section={section} max={def.maxBlocks ?? 50} onChange={(list) => onChange((s) => ({ ...s, blocks: list }))} onOpen={onOpen} />;
  const productPage = section.type === "product-page";
  const groups = [...new Set([...(productPage ? ["Typography"] : []), ...(def.block && def.blockGroup ? [def.blockGroup] : []), ...def.fields.flatMap((f) => f.group ?? [])])];
  const loose = def.fields.filter((f) => !f.group);
  const grouped = groups.length > 0 && (
      <Collapse
        accordion
        className="pb-groups"
        // Where everything is in groups the first is open; under other fields they wait closed.
        defaultActiveKey={def.fixed && !loose.length ? groups[0] : undefined}
        // Leaving the menus also closes the one held open in the preview; the fonts show the page they are for.
        destroyOnHidden
        onChange={(keys) => onOpen?.(section.type === "fonts" || productPage ? (keys[0] ?? null) : null)}
        items={groups.map((g) => ({
          key: g,
          label: g,
          children: (
            <div className="pb-fields">
              {g === def.blockGroup && blocks}
              {productPage && g === "Typography" ? (
                <ProductTypography settings={section.settings} onPatch={patch} onOpen={onOpen} />
              ) : (
                <Fields fields={def.fields.filter((f) => f.group === g)} settings={section.settings} onPatch={patch} />
              )}
            </div>
          ),
        }))}
      />
  );
  if (def.fixed && groups.length && !loose.length) return grouped;

  return (
    <div className="pb-fields">
      <Fields fields={loose} settings={section.settings} onPatch={patch} onProduct={chooseProduct} />
      {!def.blockGroup && blocks}
      {!loose.length && !def.block && <p className="pb-quiet">This section fills itself.</p>}
      {grouped}
    </div>
  );
}
