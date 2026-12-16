/**
 * Clean slate: deletes every uploaded file under media/ in the S3 bucket and
 * every database collection's documents EXCEPT the Studio login users.
 * Products, categories, attributes, collections, media records, pages,
 * orders, enquiries and counters all go. This cannot be undone.
 *
 *   node dist/scripts/reset-data.js                                          # dry run: counts only
 *   node dist/scripts/reset-data.js --apply --confirm=DELETE-EVERYTHING      # deletes
 *
 * Only the media/ prefix of the bucket is touched (where the Studio uploads).
 * Collections keep their indexes; only their documents are removed.
 */
import { DeleteObjectsCommand, ListObjectsV2Command } from "@aws-sdk/client-s3";
import mongoose from "mongoose";
import { getStorage } from "../lib/aws/s3.js";
import { connectMongo, disconnectMongo } from "../lib/mongoose/index.js";
import { revalidateStorefront } from "../lib/storefront/revalidate.js";
import logger from "../lib/winston/logger.js";

const APPLY = process.argv.includes("--apply");
const CONFIRMED = process.argv.includes("--confirm=DELETE-EVERYTHING");
const KEEP = new Set(["users"]);
const PREFIX = "media/";

async function listKeys(): Promise<string[]> {
  const { client, bucket } = getStorage();
  const keys: string[] = [];
  let token: string | undefined;
  do {
    const page = await client.send(new ListObjectsV2Command({ Bucket: bucket, Prefix: PREFIX, ContinuationToken: token }));
    for (const o of page.Contents ?? []) if (o.Key) keys.push(o.Key);
    token = page.NextContinuationToken;
  } while (token);
  return keys;
}

async function main() {
  if (APPLY && !CONFIRMED) {
    console.error("Refusing to delete: add --confirm=DELETE-EVERYTHING to confirm.");
    process.exit(1);
  }
  await connectMongo();
  const db = mongoose.connection.db!;
  const { bucket } = getStorage();

  // What would go.
  const keys = await listKeys();
  const collections = (await db.listCollections().toArray()).map((c) => c.name).filter((n) => !n.startsWith("system."));
  const counts = await Promise.all(collections.map(async (n) => [n, await db.collection(n).countDocuments()] as const));
  const users = counts.find(([n]) => n === "users")?.[1] ?? 0;

  console.log(`\n  Database "${db.databaseName}" — keeping ${users} login user(s); deleting:`);
  for (const [n, c] of counts) if (!KEEP.has(n)) console.log(`    • ${n}: ${c}`);
  console.log(`\n  S3 bucket "${bucket}" — deleting ${keys.length} file(s) under ${PREFIX}\n`);

  if (!APPLY) {
    logger.info("Dry run: nothing deleted. Re-run with --apply --confirm=DELETE-EVERYTHING");
    return;
  }

  // S3 first (the database still lists what is being removed if this fails half-way).
  const { client } = getStorage();
  for (let i = 0; i < keys.length; i += 1000) {
    const batch = keys.slice(i, i + 1000);
    const r = await client.send(new DeleteObjectsCommand({ Bucket: bucket, Delete: { Objects: batch.map((Key) => ({ Key })), Quiet: true } }));
    const err = r.Errors?.[0];
    if (err) throw new Error(`S3 refused ${r.Errors!.length} deletes, e.g. ${err.Key}: ${err.Message}`);
  }
  logger.info("S3 files deleted", { count: keys.length });

  for (const [n] of counts) {
    if (KEEP.has(n)) continue;
    const r = await db.collection(n).deleteMany({});
    logger.info("Collection emptied", { collection: n, deleted: r.deletedCount });
  }

  await revalidateStorefront("catalogue", "page:site", "page:home", "page:shop", "page:new-arrivals", "page:weddings", "page:world-of-kesari");
  logger.info("Reset complete", { keptUsers: users });
}

main()
  .catch((error) => {
    logger.error("Reset failed", { error: error instanceof Error ? error.message : error });
    process.exitCode = 1;
  })
  .finally(() => disconnectMongo());
