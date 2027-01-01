import { NoSuchKey } from "@aws-sdk/client-s3";
import { HttpStatusCode } from "axios";
import type { RequestHandler } from "express";
import type { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import MediaUseCase from "../../usecase/media/mediaUseCase.js";
import { bodyOf, currentUser, paramOf, queryOf } from "../../util/helper/request.js";
import { sendCreated, sendCursorPage, sendNoContent, sendPage, sendSuccess } from "../../util/helper/response.js";
import { objectCache } from "../../util/helper/objectCache.js";
import { objectKeyFromParams } from "../../util/helper/s3.js";
import { getThumb, thumbWidth } from "../../util/helper/thumbnail.js";

const RESIZABLE = /\.(jpe?g|png|webp|avif|gif|tiff?)$/i;
const IMMUTABLE = "public, max-age=31536000, immutable";
import type {
  ListMediaQuery,
  UpdateMediaInput,
  UploadMediaInput,
} from "../../validator/mediaSchema.js";

class MediaController {
  uploadMedia: RequestHandler = async (req, res, next) => {
    try {
      const media = await MediaUseCase.upload(
        req.file,
        bodyOf<UploadMediaInput>(req),
        currentUser(req).id,
      );
      sendCreated(res, media);
    } catch (error) {
      next(error);
    }
  };

  listMedia: RequestHandler = async (req, res, next) => {
    try {
      const query = queryOf<ListMediaQuery>(req);
      if (query.paging === "cursor") sendCursorPage(res, await MediaUseCase.listByCursor(query));
      else sendPage(res, await MediaUseCase.list(query));
    } catch (error) {
      next(error);
    }
  };

  listFolders: RequestHandler = async (_req, res, next) => {
    try {
      sendSuccess(res, await MediaUseCase.folders());
    } catch (error) {
      next(error);
    }
  };

  getUsage: RequestHandler = async (req, res, next) => {
    try {
      sendSuccess(res, { count: await MediaUseCase.usage(paramOf(req, "id")) });
    } catch (error) {
      next(error);
    }
  };

  getMedia: RequestHandler = async (req, res, next) => {
    try {
      sendSuccess(res, await MediaUseCase.get(paramOf(req, "id")));
    } catch (error) {
      next(error);
    }
  };

  updateMedia: RequestHandler = async (req, res, next) => {
    try {
      sendSuccess(res, await MediaUseCase.update(paramOf(req, "id"), bodyOf<UpdateMediaInput>(req)));
    } catch (error) {
      next(error);
    }
  };

  deleteMedia: RequestHandler = async (req, res, next) => {
    try {
      await MediaUseCase.remove(paramOf(req, "id"));
      sendNoContent(res);
    } catch (error) {
      next(error);
    }
  };

  /** GET /img/<key>: streams a private S3 object to the browser. Supports Range for video. */
  serveObject: RequestHandler = async (req, res, next) => {
    try {
      const key = objectKeyFromParams(req.params.key);
      if (!key) {
        res.status(HttpStatusCode.BadRequest).type("text").send("Bad key");
        return;
      }

      const range = typeof req.headers.range === "string" ? req.headers.range : undefined;

      // The storefront loads these from a different origin (e.g. :3000 → :4000).
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
      res.setHeader("Accept-Ranges", "bytes");

      // ?w=256: a small WebP made from the original once, then served from memory/disk.
      const width = range ? undefined : thumbWidth(req.query.w);
      if (width && RESIZABLE.test(key)) {
        const body = await getThumb(key, width, async () => {
          const obj = await MediaUseCase.readObject(key);
          if (!obj.Body) throw new NoSuchKey({ message: "Not found", $metadata: {} });
          return Buffer.from(await obj.Body.transformToByteArray());
        }).catch((error: unknown) => {
          const status = (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
          if (error instanceof NoSuchKey || status === HttpStatusCode.NotFound) throw error;
          return undefined; // not decodable: serve the original below
        });
        if (body) {
          const etag = `"w${width}-${body.length}"`;
          res.setHeader("Content-Type", "image/webp");
          res.setHeader("Cache-Control", IMMUTABLE);
          res.setHeader("ETag", etag);
          if (req.headers["if-none-match"] === etag) {
            res.status(HttpStatusCode.NotModified).end();
            return;
          }
          res.setHeader("Content-Length", String(body.length));
          res.status(HttpStatusCode.Ok).end(body);
          return;
        }
      }

      // Recently served images come from memory: no S3 round trip.
      const hit = range ? undefined : objectCache.get(key);
      if (hit) {
        res.setHeader("Content-Type", hit.contentType);
        res.setHeader("Cache-Control", hit.cacheControl);
        res.setHeader("ETag", hit.etag);
        res.setHeader("X-Cache", "HIT");
        if (req.headers["if-none-match"] === hit.etag) {
          res.status(HttpStatusCode.NotModified).end();
          return;
        }
        res.setHeader("Content-Length", String(hit.body.length));
        res.status(HttpStatusCode.Ok).end(hit.body);
        return;
      }

      const obj = await MediaUseCase.readObject(key, range);
      if (!obj.Body) {
        res.status(HttpStatusCode.NotFound).type("text").send("Not found");
        return;
      }

      const cacheControl = obj.CacheControl ?? IMMUTABLE;
      if (!range && obj.ETag && objectCache.accepts(obj.ContentType, obj.ContentLength ?? 0)) {
        // Small image: read it whole, keep a copy, then send it.
        const body = Buffer.from(await obj.Body.transformToByteArray());
        objectCache.set(key, { body, contentType: obj.ContentType!, etag: obj.ETag, cacheControl });
        res.setHeader("Content-Type", obj.ContentType!);
        res.setHeader("Cache-Control", cacheControl);
        res.setHeader("ETag", obj.ETag);
        res.setHeader("Content-Length", String(body.length));
        res.setHeader("X-Cache", "MISS");
        res.status(HttpStatusCode.Ok).end(body);
        return;
      }

      res.setHeader("Content-Type", obj.ContentType ?? "application/octet-stream");
      res.setHeader("Cache-Control", cacheControl);
      if (obj.ETag) res.setHeader("ETag", obj.ETag);
      if (obj.ContentLength != null) res.setHeader("Content-Length", String(obj.ContentLength));
      if (obj.ContentRange) res.setHeader("Content-Range", obj.ContentRange);

      res.status(range && obj.ContentRange ? HttpStatusCode.PartialContent : HttpStatusCode.Ok);
      await pipeline(obj.Body as Readable, res);
    } catch (error) {
      const status = (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
      if (error instanceof NoSuchKey || status === HttpStatusCode.NotFound) {
        res.status(HttpStatusCode.NotFound).type("text").send("Not found");
        return;
      }
      // S3 returns 416 when the Range is unsatisfiable.
      if (status === HttpStatusCode.RangeNotSatisfiable) {
        res.status(HttpStatusCode.RangeNotSatisfiable).type("text").send("Range Not Satisfiable");
        return;
      }
      next(error);
    }
  };
}

export default new MediaController();
