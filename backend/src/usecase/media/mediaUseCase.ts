import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import type { FilterQuery } from "mongoose";
import { getStorage } from "../../lib/aws/s3.js";
import { revalidateStorefront } from "../../lib/storefront/revalidate.js";
import CategoryModel from "../../model/category.model.js";
import CollectionModel from "../../model/collection.model.js";
import MediaModel from "../../model/media.model.js";
import PageModel from "../../model/page.model.js";
import ProductModel from "../../model/product.model.js";
import TermModel from "../../model/term.model.js";
import { CacheTag, MediaKindEnum } from "../../util/enum/catalogue.enum.js";
import CustomError from "../../util/helper/customError.js";
import { cursorPaginate, paginate } from "../../util/helper/paginate.js";
import { searchFilter } from "../../util/helper/regex.js";
import { objectCache } from "../../util/helper/objectCache.js";
import { objectKey, publicUrlFor } from "../../util/helper/s3.js";
import { prewarmThumbs } from "../../util/helper/thumbnail.js";
import { verifiedType } from "../../util/helper/uploadTypes.js";
import type { IMedia } from "../../util/interface/house.interface.js";
import type { ListMediaQuery, UpdateMediaInput, UploadMediaInput } from "../../validator/mediaSchema.js";

/** Every place a media reference can live, as [model, path to the ref]. */
const REF_PATHS = [
  [ProductModel, "media"],
  [CategoryModel, "image"],
  [CategoryModel, "video"],
  [TermModel, "image"],
  [CollectionModel, "hero"],
  [CollectionModel, "heroVideo"],
  [CollectionModel, "looks.image"],
] as const;

type Ref = Record<string, unknown>;

/** Page content is free-form JSON, so its file references are found by walking it. */
function walkRefs(node: unknown, visit: (ref: Ref) => void) {
  if (Array.isArray(node)) {
    for (const item of node) walkRefs(item, visit);
  } else if (node && typeof node === "object") {
    const obj = node as Ref;
    if (typeof obj.url === "string" && ("media" in obj || "kind" in obj)) visit(obj);
    for (const value of Object.values(obj)) walkRefs(value, visit);
  }
}

/** A page ref points at this file by its id, or (older refs) only by its URL. */
const pointsAt = (ref: Ref, id: string, url?: string) =>
  (ref.media != null && String(ref.media) === id) || (url !== undefined && ref.url === url);

/**
 * The single media library: images and videos on S3, served through a CDN
 * (AWS_S3_PUBLIC_URL) with year-long immutable caching. Keys are unique per
 * upload, so a replaced file never needs a cache purge.
 */
class MediaUseCase {
  private async getOrThrow(id: string) {
    const media = await MediaModel.findById(id).exec();
    if (!media) throw CustomError.notFound("Media");
    return media;
  }

  async upload(file: Express.Multer.File | undefined, input: UploadMediaInput, userId: string) {
    if (!file) throw new CustomError('Attach a file in the "file" field');
    // Checked from the file's own bytes: the name and the browser's type can't be trusted.
    let mimeType: string;
    try {
      mimeType = verifiedType(file.buffer, file.mimetype);
    } catch (e) {
      throw new CustomError((e as Error).message);
    }

    const { client, bucket } = getStorage();
    const key = objectKey(file.originalname, input.folder);
    const cacheControl = "public, max-age=31536000, immutable";
    const put = await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: file.buffer,
        ContentType: mimeType,
        CacheControl: cacheControl,
      }),
    );
    // The Studio shows the new file straight away: serve that first view from memory, not S3.
    if (put.ETag) objectCache.set(key, { body: file.buffer, contentType: mimeType, etag: put.ETag, cacheControl });
    if (mimeType.startsWith("image/")) prewarmThumbs(key, file.buffer);

    return MediaModel.create({
      key,
      url: publicUrlFor(key),
      kind: mimeType.startsWith("video/") ? MediaKindEnum.VIDEO : MediaKindEnum.IMAGE,
      originalName: file.originalname,
      mimeType,
      size: file.size,
      ...input,
      folder: input.folder ?? "",
      uploadedBy: userId,
    });
  }

  private listFilter({ type, folder, search }: ListMediaQuery): FilterQuery<IMedia> {
    return {
      ...(type && { kind: type }),
      ...(folder && { folder }),
      ...(search && searchFilter(["originalName", "alt", "tags", "folder"], search)),
    };
  }

  list(query: ListMediaQuery) {
    return paginate(MediaModel, { filter: this.listFilter(query), page: query.page, limit: query.limit });
  }

  /** Newest upload first. By upload date, so a file keeps its place when its details are edited. */
  listByCursor(query: ListMediaQuery) {
    return cursorPaginate(MediaModel, { filter: this.listFilter(query), limit: query.limit, after: query.after, before: query.before, by: "createdAt" });
  }

  async folders() {
    return (await MediaModel.distinct("folder").exec()).filter(Boolean).sort();
  }

  get(id: string) {
    return this.getOrThrow(id);
  }

  /** Pages whose draft or live version shows this file. */
  private async pagesUsing(id: string, url?: string) {
    const pages = await PageModel.find().select("slug draft published").lean().exec();
    return pages.filter((page) => {
      let used = false;
      walkRefs([page.draft, page.published], (ref) => {
        if (pointsAt(ref, id, url)) used = true;
      });
      return used;
    });
  }

  /** How many records point at this file, so the library can warn before a delete. */
  async usage(id: string) {
    const media = await MediaModel.findById(id).select("url").lean().exec();
    const counts = await Promise.all([
      ...REF_PATHS.map(([model, path]) => (model as typeof ProductModel).countDocuments({ [`${path}.media`]: id }).exec()),
      this.pagesUsing(id, media?.url).then((pages) => pages.length),
    ]);
    return counts.reduce((a, b) => a + b, 0);
  }

  /** Copies alt/poster into every page ref to this file, without marking the page as edited. */
  private async updatePageRefs(id: string, url: string, snapshot: Ref) {
    for (const page of await this.pagesUsing(id, url)) {
      const set = (ref: Ref) => {
        if (pointsAt(ref, id, url)) Object.assign(ref, snapshot);
      };
      walkRefs(page.draft, set);
      walkRefs(page.published, set);
      await PageModel.updateOne(
        { _id: page._id },
        { $set: { draft: page.draft, published: page.published } },
        { timestamps: false },
      ).exec();
      revalidateStorefront(CacheTag.page(page.slug));
    }
  }

  /** Updates the file's details and copies alt/poster into every snapshot that references it. */
  async update(id: string, input: UpdateMediaInput) {
    await this.getOrThrow(id);
    const media = await MediaModel.findByIdAndUpdate(id, input, { new: true, runValidators: true }).exec();
    const snapshot = Object.fromEntries(
      Object.entries({ alt: input.alt, poster: input.poster }).filter(([, v]) => v !== undefined),
    );
    if (Object.keys(snapshot).length) {
      await Promise.all(
        REF_PATHS.map(([model, path]) => {
          const isArray = path === "media" || path === "looks.image";
          const target = path === "looks.image" ? "looks.$[ref].image" : isArray ? `${path}.$[ref]` : path;
          const $set = Object.fromEntries(Object.entries(snapshot).map(([k, v]) => [`${target}.${k}`, v]));
          const refKey = path === "looks.image" ? "ref.image.media" : "ref.media";
          return (model as typeof ProductModel)
            .updateMany(
              { [`${path}.media`]: id },
              { $set },
              isArray ? { arrayFilters: [{ [refKey]: media!._id }] } : {},
            )
            .exec();
        }),
      );
      await this.updatePageRefs(id, media!.url, snapshot);
      revalidateStorefront(CacheTag.CATALOGUE);
    }
    return media;
  }

  /** Refuses while the file is in use; then removes it from S3 and the library. */
  async remove(id: string) {
    const media = await this.getOrThrow(id);
    const used = await this.usage(id);
    if (used) throw CustomError.conflict(`This file is used in ${used} place${used > 1 ? "s" : ""}. Remove it there first.`);
    // Storefront files registered by the migration ("site:/images/…") live in the
    // frontend, not S3: only the library record is removed, never the file.
    if (!media.key.startsWith("site:")) {
      const { client, bucket } = getStorage();
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: media.key }));
      objectCache.delete(media.key);
    }
    await MediaModel.findByIdAndDelete(id).exec();
  }

  /** Reads an object (or a byte range of it) for the /img proxy. */
  readObject(key: string, range?: string) {
    const { client, bucket } = getStorage();
    return client.send(new GetObjectCommand({ Bucket: bucket, Key: key, ...(range ? { Range: range } : {}) }));
  }
}

export default new MediaUseCase();
