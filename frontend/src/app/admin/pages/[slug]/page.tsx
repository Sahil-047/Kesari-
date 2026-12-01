"use client";

import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  DeleteOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  ExportOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import { Alert, App, Button, Card, Collapse, Dropdown, Empty, Flex, Input, Popconfirm, Skeleton, Space, Typography } from "antd";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import ScreenHeader, { ScreenBody } from "@/components/admin/ScreenHeader";
import StatusTag from "@/components/admin/StatusTag";
import Field, { FieldLabel } from "@/components/admin/studio/Field";
import { api } from "@/lib/api/client";
import {
  DEFAULT_PAGES,
  newBlock,
  newSection,
  PAGES,
  SECTION_BY_TYPE,
  SECTIONS,
  type PageContent,
  type PageSlug,
  type Section,
} from "@/lib/cms/sections";

type EditorView = { draft: PageContent | null; published: PageContent | null; publishedAt: string | null; hasUnpublishedChanges: boolean };

/** Only section-based content; anything else (e.g. from the previous CMS) counts as unsaved. */
const asContent = (c: unknown): PageContent | null =>
  c && typeof c === "object" && Array.isArray((c as PageContent).sections) ? (c as PageContent) : null;

function swap<T>(list: T[], i: number, d: -1 | 1): T[] {
  const next = [...list];
  [next[i], next[i + d]] = [next[i + d], next[i]];
  return next;
}

/** A short subtitle for a section or block in the outline. */
function summary(settings: Record<string, unknown>, key?: string) {
  const v = settings[key ?? "title"] ?? settings.title ?? settings.text ?? settings.quote ?? settings.eyebrow;
  return typeof v === "string" ? v : "";
}

/**
 * Page editor in the spirit of a theme editor: the section outline on the
 * left (add, reorder, hide, remove), the selected section's settings and
 * blocks on the right. Save keeps a draft; Publish puts it live and refreshes
 * the storefront cache for this page.
 */
export default function PageEditor() {
  const { slug } = useParams<{ slug: PageSlug }>();
  const meta = PAGES.find((p) => p.slug === slug);
  const { message } = App.useApp();
  const [view, setView] = useState<EditorView | null>(null);
  const [saved, setSaved] = useState<PageContent | null>(null);
  const [page, setPage] = useState<PageContent | null>(null);
  const [selected, setSelected] = useState<string | "seo" | null>(null);
  const [busy, setBusy] = useState<"save" | "publish" | "discard" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<EditorView>(`/admin/pages/${slug}`)
      .then((v) => {
        const draft = asContent(v.draft);
        const content = draft ?? DEFAULT_PAGES[slug];
        setView(v);
        setSaved(draft);
        setPage(content);
        setSelected(content.sections[0]?.id ?? null);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load the page"));
  }, [slug]);

  const dirty = useMemo(() => JSON.stringify(saved) !== JSON.stringify(page), [saved, page]);

  if (!meta) return <ScreenBody><Empty description="Unknown page" /></ScreenBody>;
  if (!page || !view) {
    return <ScreenBody>{error ? <Alert type="error" showIcon title={error} /> : <Skeleton active paragraph={{ rows: 12 }} />}</ScreenBody>;
  }

  const sections = page.sections;
  const current = sections.find((s) => s.id === selected);
  const def = current ? SECTION_BY_TYPE.get(current.type) : undefined;
  const setSections = (next: Section[]) => setPage({ ...page, sections: next });
  const patch = (id: string, fn: (s: Section) => Section) => setSections(sections.map((s) => (s.id === id ? fn(s) : s)));

  const addable = SECTIONS.filter((d) => d.pages.includes(slug) && !(d.single && sections.some((s) => s.type === d.type)));

  const save = async () => {
    setBusy("save");
    try {
      const v = await api.put<EditorView>(`/admin/pages/${slug}`, { content: page });
      setView(v);
      setSaved(page);
      message.success("Draft saved");
      return true;
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Could not save");
      return false;
    } finally {
      setBusy(null);
    }
  };

  const publish = async () => {
    if (dirty && !(await save())) return;
    setBusy("publish");
    try {
      setView(await api.post<EditorView>(`/admin/pages/${slug}/publish`));
      message.success("Published · live in a few seconds");
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Could not publish");
    } finally {
      setBusy(null);
    }
  };

  const discard = async () => {
    if (!view.publishedAt) {
      setPage(saved ?? DEFAULT_PAGES[slug]);
      return;
    }
    setBusy("discard");
    try {
      const v = await api.post<EditorView>(`/admin/pages/${slug}/discard`);
      setView(v);
      setSaved(asContent(v.draft));
      setPage(asContent(v.draft) ?? DEFAULT_PAGES[slug]);
      message.success("Changes discarded");
    } finally {
      setBusy(null);
    }
  };

  const status = !view.publishedAt
    ? <StatusTag tone="outline">Not published</StatusTag>
    : view.hasUnpublishedChanges || dirty
      ? <StatusTag tone="soft">Unpublished changes</StatusTag>
      : <StatusTag tone="solid">Published</StatusTag>;

  return (
    <>
      <ScreenHeader
        title={meta.title}
        crumbs={[{ href: "/admin/pages", label: "Pages" }]}
        meta={status}
        description={meta.description}
        actions={
          <Space wrap>
            {meta.path && (
              <a href={meta.path} target="_blank" rel="noreferrer">
                <Button icon={<ExportOutlined />}>View page</Button>
              </a>
            )}
            {(dirty || view.hasUnpublishedChanges) && (
              <Popconfirm title="Discard unpublished changes?" okText="Discard" onConfirm={discard}>
                <Button loading={busy === "discard"}>Discard</Button>
              </Popconfirm>
            )}
            <Button onClick={save} disabled={!dirty} loading={busy === "save"}>
              Save draft
            </Button>
            <Button type="primary" onClick={publish} loading={busy === "publish"} disabled={!dirty && !view.hasUnpublishedChanges && Boolean(view.publishedAt)}>
              Publish
            </Button>
          </Space>
        }
      />
      <ScreenBody>
        <div className="studio-page-editor">
          <aside className="studio-outline" aria-label="Sections">
            <Typography.Text type="secondary" className="studio-outline-title">
              Sections
            </Typography.Text>
            {sections.map((s, i) => {
              const d = SECTION_BY_TYPE.get(s.type);
              return (
                <div key={s.id} className="studio-outline-item" data-active={selected === s.id || undefined} data-hidden={!s.enabled || undefined}>
                  <button type="button" className="studio-outline-main" onClick={() => setSelected(s.id)}>
                    <strong>{d?.label ?? s.type}</strong>
                    <span>{summary(s.settings) || d?.description}</span>
                  </button>
                  <Flex className="studio-outline-tools">
                    <Button size="small" type="text" icon={s.enabled ? <EyeOutlined /> : <EyeInvisibleOutlined />} onClick={() => patch(s.id, (x) => ({ ...x, enabled: !x.enabled }))} aria-label={s.enabled ? "Hide section" : "Show section"} />
                    <Button size="small" type="text" icon={<ArrowUpOutlined />} disabled={i === 0} onClick={() => setSections(swap(sections, i, -1))} aria-label="Move up" />
                    <Button size="small" type="text" icon={<ArrowDownOutlined />} disabled={i === sections.length - 1} onClick={() => setSections(swap(sections, i, 1))} aria-label="Move down" />
                  </Flex>
                </div>
              );
            })}
            {addable.length > 0 && (
              <Dropdown
                trigger={["click"]}
                menu={{
                  items: addable.map((d) => ({ key: d.type, label: <div><strong>{d.label}</strong><div style={{ fontSize: 12, opacity: 0.7 }}>{d.description}</div></div> })),
                  onClick: ({ key }) => {
                    const s = newSection(key);
                    setSections([...sections, s]);
                    setSelected(s.id);
                  },
                }}
              >
                <Button block icon={<PlusOutlined />} style={{ marginTop: 8 }}>
                  Add section
                </Button>
              </Dropdown>
            )}
            {slug !== "site" && (
              <button type="button" className="studio-outline-item studio-outline-main" data-active={selected === "seo" || undefined} onClick={() => setSelected("seo")} style={{ marginTop: 12 }}>
                <strong>Search engine listing</strong>
                <span>{page.seo?.title || "Title and description"}</span>
              </button>
            )}
          </aside>

          <section className="studio-settings">
            {selected === "seo" ? (
              <Card size="small" title="Search engine listing" className="studio-card">
                <Flex vertical gap={14}>
                  <div>
                    <FieldLabel field={{ label: "Page title" }} />
                    <Input value={page.seo?.title ?? ""} maxLength={120} showCount onChange={(e) => setPage({ ...page, seo: { ...page.seo, title: e.target.value } })} />
                  </div>
                  <div>
                    <FieldLabel field={{ label: "Meta description" }} />
                    <Input.TextArea value={page.seo?.description ?? ""} maxLength={320} showCount autoSize={{ minRows: 2 }} onChange={(e) => setPage({ ...page, seo: { ...page.seo, description: e.target.value } })} />
                  </div>
                </Flex>
              </Card>
            ) : current && def ? (
              <Card
                size="small"
                className="studio-card"
                title={def.label}
                extra={
                  <Popconfirm title="Remove this section?" okText="Remove" okButtonProps={{ danger: true }} onConfirm={() => (setSections(sections.filter((s) => s.id !== current.id)), setSelected(null))}>
                    <Button size="small" type="text" danger icon={<DeleteOutlined />}>
                      Remove
                    </Button>
                  </Popconfirm>
                }
              >
                <Typography.Paragraph type="secondary" style={{ marginTop: 0 }}>
                  {def.description}
                </Typography.Paragraph>
                <Flex vertical gap={16}>
                  {def.fields.map((f) => (
                    <div key={f.name}>
                      <FieldLabel field={f} />
                      <Field field={f} value={current.settings[f.name]} folder={`pages/${slug}`} onChange={(v) => patch(current.id, (s) => ({ ...s, settings: { ...s.settings, [f.name]: v } }))} />
                    </div>
                  ))}
                </Flex>

                {def.block && (
                  <div style={{ marginTop: 24 }}>
                    <Typography.Title level={5}>
                      {def.block.label}s ({current.blocks.length}
                      {def.maxBlocks ? ` of ${def.maxBlocks}` : ""})
                    </Typography.Title>
                    <Collapse
                      size="small"
                      items={current.blocks.map((b, i) => ({
                        key: b.id,
                        label: `${def.block!.label} ${i + 1}${summary(b.settings, def.block!.titleField) ? ` · ${summary(b.settings, def.block!.titleField)}` : ""}`,
                        extra: (
                          <Space size={0} onClick={(e) => e.stopPropagation()}>
                            <Button size="small" type="text" icon={<ArrowUpOutlined />} disabled={i === 0} onClick={() => patch(current.id, (s) => ({ ...s, blocks: swap(s.blocks, i, -1) }))} aria-label="Move up" />
                            <Button size="small" type="text" icon={<ArrowDownOutlined />} disabled={i === current.blocks.length - 1} onClick={() => patch(current.id, (s) => ({ ...s, blocks: swap(s.blocks, i, 1) }))} aria-label="Move down" />
                            <Button size="small" type="text" icon={<DeleteOutlined />} onClick={() => patch(current.id, (s) => ({ ...s, blocks: s.blocks.filter((x) => x.id !== b.id) }))} aria-label="Remove" />
                          </Space>
                        ),
                        children: (
                          <Flex vertical gap={14}>
                            {def.block!.fields.map((f) => (
                              <div key={f.name}>
                                <FieldLabel field={f} />
                                <Field
                                  field={f}
                                  value={b.settings[f.name]}
                                  folder={`pages/${slug}`}
                                  onChange={(v) => patch(current.id, (s) => ({ ...s, blocks: s.blocks.map((x) => (x.id === b.id ? { ...x, settings: { ...x.settings, [f.name]: v } } : x)) }))}
                                />
                              </div>
                            ))}
                          </Flex>
                        ),
                      }))}
                    />
                    {(!def.maxBlocks || current.blocks.length < def.maxBlocks) && (
                      <Button icon={<PlusOutlined />} style={{ marginTop: 10 }} onClick={() => patch(current.id, (s) => ({ ...s, blocks: [...s.blocks, newBlock(s)] }))}>
                        Add {def.block.label.toLowerCase()}
                      </Button>
                    )}
                  </div>
                )}
              </Card>
            ) : (
              <Empty description="Select a section to edit it" style={{ padding: 48 }} />
            )}
          </section>
        </div>
      </ScreenBody>

      {dirty && (
        <div className="studio-savebar" role="region" aria-label="Unsaved changes">
          <Typography.Text strong>Unsaved changes</Typography.Text>
          <Space>
            <Button onClick={() => setPage(saved ?? DEFAULT_PAGES[slug])}>Discard</Button>
            <Button onClick={save} loading={busy === "save"}>
              Save draft
            </Button>
            <Button type="primary" onClick={publish} loading={busy === "publish"}>
              Publish
            </Button>
          </Space>
        </div>
      )}
    </>
  );
}
