import type { MediaRef } from "@/lib/admin/catalogue";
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

/** The first picture a section shows. */
export function pictureOf(s: Section): MediaRef | undefined {
  const all = [s.settings.image, s.settings.left, s.settings.right, s.settings.portrait, s.settings.video, ...s.blocks.map((b) => b.settings.image)] as (MediaRef | null | undefined)[];
  return all.find((m) => m?.url) ?? undefined;
}
