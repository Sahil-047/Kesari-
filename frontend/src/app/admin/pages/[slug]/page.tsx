"use client";

import { ArrowLeftOutlined, EllipsisOutlined, ExportOutlined, EyeInvisibleOutlined, EyeOutlined, HolderOutlined, PlusOutlined, RightOutlined, SettingOutlined } from "@ant-design/icons";
import { Alert, App, Button, Dropdown, Empty, Grid, Input, Popconfirm, Segmented, Skeleton, Space } from "antd";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import LivePreview from "@/components/admin/pages/LivePreview";
import { Row, SpaceField } from "@/components/admin/pages/controls";
import { move, useDragOrder } from "@/components/admin/pages/pickers";
import SectionForm, { sourceOf } from "@/components/admin/pages/SectionForm";
import ScreenHeader, { ScreenBody } from "@/components/admin/ScreenHeader";
import StatusTag from "@/components/admin/StatusTag";
import { Thumb } from "@/components/admin/studio/MediaField";
import { useMasters } from "@/lib/admin/catalogue";
import { asContent, pictureOf, type EditorView } from "@/lib/admin/pages";
import { friendlyError } from "@/lib/admin/errors";
import { useLeaveGuard } from "@/lib/admin/useLeaveGuard";
import { api } from "@/lib/api/client";
import { withCrop } from "@/lib/crop";
import { photoFinder, type ApiCatalogue, type Collection } from "@/lib/store/catalogue";
import { OWN_SPACES } from "@/lib/cms/sectionStyle";
import { copySection, editablePage, HELP_PAGES, newSection, pageKind, pageProblem, PAGES, resolveSection, SECTION_BY_TYPE, SECTIONS, startingPage, str, type PageContent, type PageLayout, type PageSlug, type Section } from "@/lib/cms/sections";

/** The collection a page belongs to, as the site would have it, so the page of a hidden one can be worked on before it is shown. */
function siteCollection(slug: PageSlug, masters: ReturnType<typeof useMasters>): Collection | undefined {
  const c = masters?.collections.find((c) => slug === `collection-${c.id}`);
  return c && {
    id: c.id,
    slug: c.slug,
    name: c.name,
    eyebrow: c.eyebrow,
    note: c.note,
    collectionNote: c.story,
    hero: withCrop(c.hero?.url ?? "", c.hero?.crop),
    heroVideo: c.heroVideo?.url,
    looks: [],
    craft: "",
    products: c.products.flatMap((id) => masters?.products.find((p) => p.id === id)?.slug ?? []),
    menus: c.menus,
  };
}

/**
 * Page editor: the page's sections (or the one being edited) beside a live
 * preview of the real page. Save keeps a draft; Publish puts it live.
 */
export default function PageEditor() {
  const { slug } = useParams<{ slug: PageSlug }>();
  const kind = pageKind(slug);
  const router = useRouter();
  const { message, modal } = App.useApp();
  const masters = useMasters();
  /** The collection this page belongs to, when it is the page of one. */
  const own = masters?.collections.find((c) => slug === `collection-${c.id}`);
  const meta = own ? { title: own.name, path: `/collections/${own.slug}` } : PAGES.find((p) => p.slug === slug);
  const collection = useMemo(() => siteCollection(slug, masters), [slug, masters]);
  const wide = Boolean(Grid.useBreakpoint().lg);
  const [view, setView] = useState<EditorView | null>(null);
  const [saved, setSaved] = useState<PageContent | null>(null);
  const [page, setPage] = useState<PageContent | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  /** The menu open in the navbar's settings; the preview keeps it open too. */
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [pane, setPane] = useState<"edit" | "preview">("edit");
  const [busy, setBusy] = useState<"save" | "publish" | "discard" | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** The page as it is before anybody saves it. */
  const [start, setStart] = useState<PageContent>(() => startingPage(slug));

  useEffect(() => {
    // Weddings begins with photos from the library; the other pages begin without any.
    const library = slug === "weddings" ? api.get<ApiCatalogue>("/storefront/catalogue", undefined, false) : null;
    Promise.all([api.get<EditorView>(`/admin/pages/${slug}`), library])
      .then(([v, catalogue]) => {
        const first = startingPage(slug, photoFinder(catalogue?.frames));
        const draft = editablePage(slug, asContent(v.draft), first);
        setStart(first);
        setView(v);
        setSaved(draft);
        setPage(draft ?? first);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load the page"));
  }, [slug]);

  const dirty = useMemo(() => JSON.stringify(saved ?? start) !== JSON.stringify(page ?? start), [saved, page, start]);

  // Closing the tab or following a link with unsaved work asks first.
  useLeaveGuard(dirty);

  /** Every edit goes through an updater, so two quick changes never overwrite each other. */
  const setSections = useCallback((fn: (list: Section[]) => Section[]) => setPage((p) => p && { ...p, sections: fn(p.sections) }), []);
  const patch = (id: string, fn: (s: Section) => Section) => setSections((list) => list.map((s) => (s.id === id ? fn(s) : s)));
  const reorder = (from: number, to: number) => setSections((list) => move(list, from, to));
  const drag = useDragOrder(reorder);
  const onPreviewSelect = useCallback((id: string) => {
    setSelected(id);
    setPane("edit");
  }, [setSelected, setPane]);
  // Another part of the page opens with its own lines closed.
  const [lastPart, setLastPart] = useState(selected);
  if (lastPart !== selected) {
    setLastPart(selected);
    setOpenMenu(null);
  }

  if (!meta && kind === "collection" && !masters) return <ScreenBody><Skeleton active paragraph={{ rows: 12 }} /></ScreenBody>;
  if (!meta) return <ScreenBody><Empty description="Unknown page" /></ScreenBody>;
  if (!page || !view) {
    return <ScreenBody>{error ? <Alert type="error" showIcon title={error} /> : <Skeleton active paragraph={{ rows: 12 }} />}</ScreenBody>;
  }

  const sections = page.sections;
  const current = sections.find((s) => s.id === selected);
  const def = current && SECTION_BY_TYPE.get(current.type);
  const addable = SECTIONS.filter((d) => d.pages.includes(kind) && !d.fixed && !(d.single && sections.some((s) => s.type === d.type)));
  const find = (productSlug: string) => sourceOf(masters?.products.find((p) => p.slug === productSlug));

  /** A field that fails its check (a contact detail, say) is shown before anything is sent. */
  const blocked = () => {
    const problem = pageProblem(page);
    if (!problem) return false;
    setSelected(problem.section.id);
    setPane("edit");
    message.error(`${problem.label}: ${problem.message}`);
    return true;
  };

  const setLayout = (patch: PageLayout) => setPage((p) => p && { ...p, layout: { ...p.layout, ...patch } });
  /** Sections with a space of their own, which the page's does not change. */
  const apart = sections.filter((s) => OWN_SPACES.some((k) => typeof s.settings[k] === "number"));
  const gap = page.layout?.gap;
  const gapPhone = page.layout?.gapPhone;
  const gaps = [typeof gap === "number" && `${gap}px on computers`, typeof gapPhone === "number" && `${gapPhone}px on phones`].filter(Boolean).join(", ");
  const heading = { shop: "All pieces", "new-arrivals": "New arrivals" }[slug as string];

  const save = async () => {
    if (blocked()) return false;
    setBusy("save");
    try {
      // Sent with the version this editor has, so a save by someone else in between is not overwritten.
      const v = await api.put<EditorView>(`/admin/pages/${slug}`, { content: page }, { baseVersion: view.updatedAt ?? undefined });
      setView(v);
      setSaved(page);
      return true;
    } catch (e) {
      message.error(friendlyError(e, {}, "Could not save"));
      return false;
    } finally {
      setBusy(null);
    }
  };

  const publish = async () => {
    if (blocked()) return;
    // A page never saved has nothing to publish yet: save it first, as with unsaved edits.
    if ((dirty || !saved) && !(await save())) return;
    setBusy("publish");
    try {
      setView(await api.post<EditorView>(`/admin/pages/${slug}/publish`));
      message.success("Published. Live in a few seconds");
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Could not publish");
    } finally {
      setBusy(null);
    }
  };

  const discard = async () => {
    setBusy("discard");
    try {
      if (!view.publishedAt) return setPage(saved ?? start);
      const v = await api.post<EditorView>(`/admin/pages/${slug}/discard`);
      setView(v);
      const draft = editablePage(slug, asContent(v.draft), start);
      setSaved(draft);
      setPage(draft ?? start);
      message.success("Changes discarded");
    } catch (e) {
      message.error(e instanceof Error ? e.message : "Could not discard");
    } finally {
      setBusy(null);
    }
  };

  const add = (type: string) => {
    const s = newSection(type);
    setSections((list) => [...list, s]);
    setSelected(s.id);
  };

  const remove = (s: Section) =>
    modal.confirm({
      title: `Remove “${SECTION_BY_TYPE.get(s.type)?.label ?? s.type}”?`,
      content: "The products and photos in it stay in your catalogue.",
      okText: "Remove",
      okButtonProps: { danger: true },
      onOk: () => {
        setSections((list) => list.filter((x) => x.id !== s.id));
        setSelected((id) => (id === s.id ? null : id));
      },
    });

  const toggle = (s: Section) => patch(s.id, (x) => ({ ...x, enabled: !x.enabled }));

  const menu = (s: Section, i: number) => ({
    items: [
      { key: "up", label: "Move up", disabled: i === 0 },
      { key: "down", label: "Move down", disabled: i === sections.length - 1 },
      ...(SECTION_BY_TYPE.get(s.type)?.single ? [] : [{ key: "copy", label: "Duplicate" }]),
      { key: "toggle", label: s.enabled ? "Hide on the site" : "Show on the site" },
      ...(SECTION_BY_TYPE.get(s.type)?.keep ? [] : [{ type: "divider" as const }, { key: "remove", label: "Remove", danger: true }]),
    ],
    onClick: ({ key }: { key: string }) => {
      if (key === "up") reorder(i, i - 1);
      if (key === "down") reorder(i, i + 1);
      if (key === "copy") setSections((list) => [...list.slice(0, i + 1), copySection(s), ...list.slice(i + 1)]);
      if (key === "toggle") toggle(s);
      if (key === "remove") remove(s);
    },
  });

  const status = !view.publishedAt ? (
    <StatusTag tone="outline">{kind.startsWith("collection") ? "Standard design" : "Not published"}</StatusTag>
  ) : view.hasUnpublishedChanges || dirty ? (
    <StatusTag tone="soft">Unpublished changes</StatusTag>
  ) : (
    <StatusTag tone="solid">Published</StatusTag>
  );

  const list = (
    <>
      {meta.path !== null && !HELP_PAGES.includes(kind) && (
        <button type="button" className="pb-seo pb-layout" onClick={() => setSelected("layout")}>
          <span>
            <strong>{heading ? "Heading and spacing" : "Space between sections"}</strong>
            <small>{gaps || "As designed"}</small>
          </span>
          <RightOutlined aria-hidden />
        </button>
      )}
      <ol className="pb-sections">
        {sections.map((s, i) => {
          const d = SECTION_BY_TYPE.get(s.type);
          const shown = resolveSection(s, find);
          const named = s.type === "faq-category" || s.type === "policy-section";
          const label = (named && str(s.settings, "title").trim()) || d?.label || s.type;
          const detail = s.type === "faq-category" ? s.blocks.length + (s.blocks.length === 1 ? " question" : " questions")
            : s.type === "policy-section" ? str(s.settings, "body").slice(0, 75)
            : str(shown.settings, "title") || str(shown.settings, "quote") || d?.description;
          const chosen = [s.settings.products, s.settings.bride, s.settings.groom].flatMap((v) => (Array.isArray(v) ? v : []));
          const picture = pictureOf(shown) ?? (s.type === "video-banner" ? own?.hero ?? own?.heroVideo : undefined) ?? masters?.products.find((p) => p.slug === chosen[0])?.photos[0];
          return (
            <li key={s.id} className="pb-section" data-hidden={!s.enabled || undefined} data-fixed={d?.fixed} {...(d?.fixed ? {} : drag(i))}>
              {!d?.fixed && <HolderOutlined className="pb-grip" aria-hidden />}
              <button type="button" className="pb-section-main" onClick={() => setSelected(s.id)}>
                {!named && !d?.fixed && <Thumb media={picture} size={44} />}
                <span>
                  <strong>{label}</strong>
                  <small>{[!s.enabled && "Hidden", detail].filter(Boolean).join(" · ")}</small>
                </span>
                <RightOutlined aria-hidden />
              </button>
              {!d?.fixed && (
                <Dropdown trigger={["click"]} menu={menu(s, i)}>
                  <Button type="text" icon={<EllipsisOutlined />} aria-label={`More actions for ${label}`} />
                </Dropdown>
              )}
            </li>
          );
        })}
      </ol>
      {addable.length === 1 && (slug === "faq" || slug === "policies") ? (
        <Button block icon={<PlusOutlined />} onClick={() => add(addable[0].type)}>
          {slug === "faq" ? "Add topic" : "Add policy"}
        </Button>
      ) : addable.length > 0 && (
        <Dropdown
          trigger={["click"]}
          menu={{
            style: { maxHeight: 420, overflowY: "auto" },
            items: addable.map((d) => ({ key: d.type, label: <span className="pb-add-item"><strong>{d.label}</strong><small>{d.description}</small></span> })),
            onClick: ({ key }) => add(key),
          }}
        >
          <Button block icon={<PlusOutlined />}>
            Add section
          </Button>
        </Dropdown>
      )}
      {meta.path !== null && (
        <button type="button" className="pb-seo" onClick={() => setSelected("seo")}>
          <span>
            <strong>Google search</strong>
            <small>{page.seo?.title || "How this page looks on Google"}</small>
          </span>
          <RightOutlined aria-hidden />
        </button>
      )}
    </>
  );

  const back = (title: string, tools?: React.ReactNode) => (
    <header className="pb-panel-head">
      <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => setSelected(null)} aria-label="Back to all sections" />
      <h2>{title}</h2>
      {tools}
    </header>
  );

  const editor =
    selected === "layout" ? (
      <>
        {back(heading ? "Heading and spacing" : "Space between sections")}
        <div className="pb-fields">
          {heading && (
            <Row label="Heading above the products" htmlFor="layout-title">
              <Input id="layout-title" value={page.layout?.title ?? ""} placeholder={heading} maxLength={80} onChange={(e) => setLayout({ title: e.target.value })} />
            </Row>
          )}
          <SpaceField label="Space between sections, computer" value={gap} onChange={(v) => setLayout({ gap: v === "" ? null : v })} />
          <SpaceField label="Space between sections, phone" value={gapPhone} onChange={(v) => setLayout({ gapPhone: v === "" ? null : v })} />
          {apart.length > 0 && (
            <div>
              <p className="pb-quiet">
                {apart.length === 1 ? "1 section has its own spacing" : `${apart.length} sections have their own spacing`}, which stays as it is.
              </p>
              <Button className="pb-after" onClick={() => setSections((all) => all.map((s) => ({ ...s, settings: { ...s.settings, ...Object.fromEntries(OWN_SPACES.filter((k) => k in s.settings).map((k) => [k, ""])) } })))}>
                Use the page spacing everywhere
              </Button>
            </div>
          )}
        </div>
      </>
    ) : selected === "seo" ? (
      <>
        {back("Google search")}
        <div className="pb-fields">
          <div className="pb-field">
            <div className="pb-field-head">
              <label htmlFor="seo-title">Page title</label>
              <small>{(page.seo?.title ?? "").length}/120</small>
            </div>
            <Input id="seo-title" value={page.seo?.title ?? ""} maxLength={120} onChange={(e) => setPage((p) => p && { ...p, seo: { ...p.seo, title: e.target.value } })} />
          </div>
          <div className="pb-field">
            <div className="pb-field-head">
              <label htmlFor="seo-description">Description</label>
              <small>{(page.seo?.description ?? "").length}/320</small>
            </div>
            <Input.TextArea id="seo-description" value={page.seo?.description ?? ""} maxLength={320} autoSize={{ minRows: 3 }} onChange={(e) => setPage((p) => p && { ...p, seo: { ...p.seo, description: e.target.value } })} />
          </div>
        </div>
      </>
    ) : current ? (
      <>
        {back(
          def?.label ?? current.type,
          <Space size={0}>
            {(!def?.fixed || def.hideable) && (
              <Button type="text" icon={current.enabled ? <EyeOutlined /> : <EyeInvisibleOutlined />} onClick={() => toggle(current)} aria-label={current.enabled ? "Hide on the site" : "Show on the site"} title={current.enabled ? "Shown on the site" : "Hidden on the site"} />
            )}
            {!def?.fixed && (
              <Dropdown trigger={["click"]} menu={menu(current, sections.indexOf(current))}>
                <Button type="text" icon={<EllipsisOutlined />} aria-label="More actions" />
              </Dropdown>
            )}
          </Space>,
        )}
        {/* Remount per section so open pickers and "More options" never carry over. */}
        <SectionForm key={current.id} section={current} onChange={(fn) => patch(current.id, fn)} onOpen={setOpenMenu} />
      </>
    ) : (
      list
    );

  return (
    <>
      <ScreenHeader
        title={meta.title}
        crumbs={[{ href: "/admin/pages", label: "Pages" }]}
        meta={status}
        actions={
          <Space wrap>
            {own && (
              <Button icon={<SettingOutlined />} onClick={() => (!dirty || window.confirm("Leave without saving your changes?")) && router.push(`/admin/collections?edit=${own.id}`)}>
                Name and products
              </Button>
            )}
            {meta.path && own?.isActive !== false && (
              <Button icon={<ExportOutlined />} href={meta.path} target="_blank">
                View page
              </Button>
            )}
            {(dirty || view.hasUnpublishedChanges) && (
              <Popconfirm title="Go back to the published page?" okText="Discard" okButtonProps={{ className: "studio-discard" }} onConfirm={discard}>
                <Button className="studio-discard" loading={busy === "discard"}>Discard</Button>
              </Popconfirm>
            )}
            <Button className="studio-save" onClick={async () => (await save()) && message.success("Draft saved")} disabled={!dirty} loading={busy === "save"}>
              Save draft
            </Button>
            <Button type="primary" onClick={publish} loading={busy === "publish"} disabled={!dirty && !view.hasUnpublishedChanges && Boolean(view.publishedAt)}>
              Publish
            </Button>
          </Space>
        }
      />
      <ScreenBody>
        {!wide && (
          <Segmented
            block
            className="pb-switch"
            value={pane}
            onChange={setPane}
            options={[
              { value: "edit", label: "Edit" },
              { value: "preview", label: "Preview" },
            ]}
          />
        )}
        <div className="pb-editor">
          {(wide || pane === "edit") && <aside className="pb-panel">{editor}</aside>}
          {(wide || pane === "preview") && <LivePreview slug={slug} page={page} collection={collection} selected={selected === "seo" || selected === "layout" ? null : selected} showing={openMenu} onSelect={onPreviewSelect} />}
        </div>
      </ScreenBody>
    </>
  );
}
