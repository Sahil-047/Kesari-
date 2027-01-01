import type { MediaRef } from "@/lib/admin/catalogue";
import { api } from "@/lib/api/client";
import type { PageContent, Section } from "@/lib/cms/sections";

/** What the API returns for one page in the CMS. */
export type EditorView = {
  draft: PageContent | null;
  published: PageContent | null;
  publishedAt: string | null;
  /** Last save; sent back with the next one so a save by someone else in between is refused. */
  updatedAt: string | null;
  hasUnpublishedChanges: boolean;
};

/** Only section-based content; anything else (e.g. from the previous CMS) counts as unsaved. */
export const asContent = (c: unknown): PageContent | null =>
  c && typeof c === "object" && Array.isArray((c as PageContent).sections) ? (c as PageContent) : null;

/** Gives a copied collection the page design of the first one; the typed heading stays behind, so the new name shows. */
export async function copyCollectionPage(from: string, to: string) {
  const path = `/admin/pages/collection-${to}`;
  const first = await api.get<EditorView>(`/admin/pages/collection-${from}`);
  const save = ({ sections, layout }: PageContent) =>
    api.put(path, { content: { layout, sections: sections.map((s) => (s.type === "collection-products" ? { ...s, settings: { ...s.settings, title: "" } } : s)) } });
  const live = asContent(first.published);
  const draft = asContent(first.draft);
  if (live) {
    await save(live);
    await api.post(`${path}/publish`);
  }
  if (draft && (!live || first.hasUnpublishedChanges)) await save(draft);
}

/** The first picture a section shows. */
export function pictureOf(s: Section): MediaRef | undefined {
  const all = [s.settings.image, s.settings.left, s.settings.right, s.settings.portrait, s.settings.video, ...s.blocks.map((b) => b.settings.image)] as (MediaRef | null | undefined)[];
  return all.find((m) => m?.url) ?? undefined;
}
