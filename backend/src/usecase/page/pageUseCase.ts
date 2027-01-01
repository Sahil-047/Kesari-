import { revalidateStorefront } from "../../lib/storefront/revalidate.js";
import CollectionModel from "../../model/collection.model.js";
import PageModel from "../../model/page.model.js";
import { CacheTag } from "../../util/enum/catalogue.enum.js";
import { isCollectionPage, PageSlugEnum, type PageSlug } from "../../util/enum/page.enum.js";
import CustomError from "../../util/helper/customError.js";
import { assertUnchanged } from "../../util/helper/unchanged.js";
import type { IPage, IPageContent } from "../../util/interface/house.interface.js";

const EMPTY: IPageContent = { sections: [] };

/** Content saved by the previous CMS has no `sections`; treat it as never saved. */
export const asContent = (c: unknown): IPageContent | null =>
  c && typeof c === "object" && Array.isArray((c as IPageContent).sections) ? (c as IPageContent) : null;

const hasUnpublishedChanges = (page: IPage) =>
  JSON.stringify(asContent(page.draft) ?? EMPTY) !== JSON.stringify(asContent(page.published));

/** What the editor needs to show one page. */
function toEditorView(page: IPage) {
  return {
    slug: page.slug,
    draft: asContent(page.draft),
    published: asContent(page.published),
    publishedAt: page.publishedAt ?? null,
    updatedAt: page.updatedAt,
    hasUnpublishedChanges: hasUnpublishedChanges(page),
  };
}

/** CMS pages: ordered sections with blocks; draft per page, publish copies it live. */
class PageUseCase {
  /** Every editable page, including ones never saved yet, then the saved pages of single collections. */
  async listPages() {
    const saved = new Map((await PageModel.find().exec()).map((p) => [p.slug, p]));
    const slugs: PageSlug[] = [...Object.values(PageSlugEnum), ...[...saved.keys()].filter(isCollectionPage)];
    return slugs.map((slug) => {
      const page = saved.get(slug);
      return {
        slug,
        saved: Boolean(page),
        sectionCount: asContent(page?.draft)?.sections.length ?? 0,
        publishedAt: asContent(page?.published) ? (page?.publishedAt ?? null) : null,
        updatedAt: page?.updatedAt ?? null,
        hasUnpublishedChanges: page ? hasUnpublishedChanges(page) : false,
      };
    });
  }

  /** Editor view; a page that was never saved comes back empty (the editor fills defaults). */
  async getPageForEditor(slug: PageSlug) {
    const page = await PageModel.findOne({ slug }).exec();
    return page
      ? toEditorView(page)
      : { slug, draft: null, published: null, publishedAt: null, updatedAt: null, hasUnpublishedChanges: false };
  }

  /** Public: only the published version is ever served. */
  async getPublishedPage(slug: PageSlug) {
    const page = await PageModel.findOne({ slug }).lean().exec();
    const content = asContent(page?.published);
    // Not an error: a collection is on the site without anybody working on its page.
    if (!content && (isCollectionPage(slug) || slug === PageSlugEnum.COLLECTIONS)) return { slug, content: null, publishedAt: null };
    if (!page || !content) throw CustomError.notFound("Page");
    return { slug, content, publishedAt: page.publishedAt };
  }

  async saveDraft(slug: PageSlug, content: IPageContent, userId: string, baseVersion?: string) {
    if (isCollectionPage(slug) && !(await CollectionModel.exists({ _id: slug.slice("collection-".length) }))) throw CustomError.notFound("Collection");
    const current = await PageModel.findOne({ slug }).select("updatedAt").lean().exec();
    assertUnchanged(baseVersion, current?.updatedAt, "page");
    const page = await PageModel.findOneAndUpdate(
      { slug },
      { $set: { draft: content, updatedBy: userId } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    ).exec();
    return toEditorView(page);
  }

  async publishPage(slug: PageSlug, userId: string) {
    const page = await PageModel.findOne({ slug }).exec();
    if (!page || !asContent(page.draft)) throw new CustomError("Save the page before publishing it");
    page.published = page.draft;
    page.publishedAt = new Date();
    page.set("publishedBy", userId);
    page.markModified("published");
    await page.save();
    revalidateStorefront(CacheTag.page(slug));
    return toEditorView(page);
  }

  /** Throws away unpublished edits. */
  async discardDraft(slug: PageSlug) {
    const page = await PageModel.findOne({ slug }).exec();
    if (!page) throw CustomError.notFound("Page");
    page.draft = asContent(page.published) ?? EMPTY;
    page.markModified("draft");
    await page.save();
    return toEditorView(page);
  }
}

export default new PageUseCase();
