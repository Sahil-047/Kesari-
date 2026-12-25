import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { objectCache } from "./objectCache.js";

/**
 * Resized copies of library photos for /img/<key>?w=<width>.
 *
 * Originals straight from a camera are 25–35 MB; a grid of them took seconds per
 * tile and Next's image optimizer gave up on them (7 s upstream limit). Here the
 * API reads the original once (beside the bucket), makes a small WebP and keeps
 * it in memory and on local disk. Keys never change, so a copy is never stale.
 */

/** Widths the proxy makes; anything else is rounded up to the next one. */
export const THUMB_WIDTHS = [64, 128, 256, 384, 640, 828, 1080, 1600, 2048, 3840] as const;

export function thumbWidth(raw: unknown): number | undefined {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return THUMB_WIDTHS.find((w) => w >= n) ?? THUMB_WIDTHS[THUMB_WIDTHS.length - 1];
}

const DISK = path.join(process.env.IMG_THUMB_DIR || path.join(tmpdir(), "kesari-thumbs"));
const fileFor = (key: string, width: number) =>
  path.join(DISK, `${createHash("sha1").update(`${key}@${width}`).digest("hex")}.webp`);

/** Requests for the same thumbnail (or original) share one piece of work. */
const inFlight = new Map<string, Promise<Buffer>>();
function once(id: string, work: () => Promise<Buffer>) {
  const running = inFlight.get(id);
  if (running) return running;
  const p = work().finally(() => inFlight.delete(id));
  inFlight.set(id, p);
  return p;
}

/** Originals are large: only a few are opened at a time, the rest wait their turn. */
const AT_ONCE = 3;
let open = 0;
const waiting: (() => void)[] = [];
async function inTurn<T>(work: () => Promise<T>) {
  if (open < AT_ONCE) open++;
  else await new Promise<void>((go) => waiting.push(go));
  try {
    return await work();
  } finally {
    const next = waiting.shift();
    if (next) next(); // hands over its place
    else open--;
  }
}

export async function makeThumb(source: Buffer, width: number) {
  return sharp(source, { failOn: "none", limitInputPixels: 300_000_000 })
    .rotate() // apply the camera's EXIF orientation
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 78, effort: 4 })
    .toBuffer();
}

/**
 * The thumbnail for `key` at `width`: memory, then disk, then made from the
 * original (`loadOriginal` is only called on a full miss).
 */
export async function getThumb(key: string, width: number, loadOriginal: () => Promise<Buffer>) {
  const cacheKey = `${key}@w${width}`;
  const hit = objectCache.get(cacheKey);
  if (hit) return hit.body;

  return once(cacheKey, async () => {
    const file = fileFor(key, width);
    let body: Buffer | undefined = await readFile(file).catch(() => undefined);
    if (!body) {
      const made = await inTurn(async () => makeThumb(await once(`${key}@original`, loadOriginal), width));
      body = made;
      await mkdir(DISK, { recursive: true })
        .then(() => writeFile(file, made))
        .catch(() => undefined); // disk cache is best effort
    }
    objectCache.set(cacheKey, { body, contentType: "image/webp", etag: `"${width}-${body.length}"`, cacheControl: "" });
    return body;
  });
}

/** After an upload the file is already in memory: make the grid sizes now, in the background. */
export function prewarmThumbs(key: string, source: Buffer, widths: number[] = [256, 384]) {
  for (const width of widths) {
    void getThumb(key, width, async () => source).catch(() => undefined);
  }
}
