/**
 * One-time import of the web server's storefront files (frontend/public/images
 * and /videos) into the media library (S3), so every photo is served from one
 * place and the /images folder can be retired. Run `migrate` afterwards: it
 * points every reference at the library copies.
 *
 *   node dist/scripts/import-images.js <folder> [<folder>…]          # dry run
 *   node dist/scripts/import-images.js <folder> [<folder>…] --apply  # upload
 *
 * On the server (folders mounted read-only into a one-off container):
 *   docker compose run --rm -v "$PWD/frontend/public:/public:ro" backend \
 *     node dist/scripts/import-images.js /public/images /public/videos
 *
 * Skips files whose camera frame (DSC06377) or name is already in the library.
 * Never deletes or changes the source files.
 */
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { readdir, readFile, stat } from "node:fs/promises";
import { basename, extname, join, relative } from "node:path";
import { getStorage } from "../lib/aws/s3.js";
import { connectMongo, disconnectMongo } from "../lib/mongoose/index.js";
import logger from "../lib/winston/logger.js";
import MediaModel from "../model/media.model.js";
import { publicUrlFor } from "../util/helper/s3.js";
import { slugify } from "../util/helper/slug.js";

const APPLY = process.argv.includes("--apply");
const roots = process.argv.slice(2).filter((a) => !a.startsWith("--"));

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
};

const frame = (name: string) => name.toLowerCase().match(/(dsc\d{4,})\.(?:jpe?g|png|webp|avif)$/)?.[1];

async function walk(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(path)));
    else if (MIME[extname(entry.name).toLowerCase()]) out.push(path);
  }
  return out;
}

async function main() {
  if (!roots.length) {
    console.error("Usage: import-images <folder> [<folder>…] [--apply]");
    process.exit(1);
  }
  await connectMongo();
  const { client, bucket } = getStorage();

  // What the library already has: camera frames and original names.
  const have = new Set<string>();
  for (const m of await MediaModel.find().select("url originalName key").lean().exec()) {
    if (m.key.startsWith("site:")) continue;
    const f = frame(m.url);
    if (f) have.add(f);
    if (m.originalName) have.add(m.originalName.toLowerCase());
  }

  let uploaded = 0;
  let skipped = 0;
  for (const root of roots) {
    // A folder that is not there (e.g. no videos) is skipped, not fatal.
    if (!(await stat(root).then((st) => st.isDirectory(), () => false))) {
      logger.warn("Folder not found, skipped", { folder: root });
      continue;
    }
    for (const file of await walk(root)) {
      const name = basename(file);
      const f = frame(name);
      if ((f && have.has(f)) || have.has(name.toLowerCase())) {
        skipped++;
        continue;
      }
      const ext = extname(name).toLowerCase();
      const rel = relative(root, file).replace(/\\/g, "/");
      const folderPath = rel.split("/").slice(0, -1).map((p) => slugify(p)).filter(Boolean).join("/");
      const folder = ["storefront", basename(root), folderPath].filter(Boolean).join("/");
      const key = `media/${folder}/${slugify(name.slice(0, -ext.length))}${ext}`;
      const mimeType = MIME[ext]!;
      const size = (await stat(file)).size;
      console.log(`  • ${APPLY ? "upload" : "would upload"} ${rel} → ${key} (${Math.round(size / 1024)} KB)`);
      if (APPLY) {
        await client.send(
          new PutObjectCommand({
            Bucket: bucket,
            Key: key,
            Body: await readFile(file),
            ContentType: mimeType,
            CacheControl: "public, max-age=31536000, immutable",
          }),
        );
        // Raw write so `sourcePath` (the original /images/… path) is kept: migrate and the
        // storefront use it to point old references at this library copy.
        await MediaModel.collection.updateOne(
          { key },
          {
            $setOnInsert: {
              sourcePath: `/${basename(root)}/${rel}`,
              createdAt: new Date(),
              updatedAt: new Date(),
              key,
              url: publicUrlFor(key),
              kind: mimeType.startsWith("video/") ? "video" : "image",
              originalName: name,
              mimeType,
              size,
              alt: "",
              folder,
              tags: ["storefront"],
            },
          },
          { upsert: true },
        );
      }
      if (f) have.add(f);
      have.add(name.toLowerCase());
      uploaded++;
    }
  }
  logger.info(APPLY ? "Storefront files imported" : "Dry run: re-run with --apply to upload", { uploaded, alreadyInLibrary: skipped });
  if (APPLY && uploaded) logger.info("Next: run migrate --apply so references use the library copies");
}

main()
  .catch((error) => {
    logger.error("Import failed", { error: error instanceof Error ? error.message : error });
    process.exitCode = 1;
  })
  .finally(() => disconnectMongo());
