/**
 * In-memory cache of recently served media for the /img proxy.
 *
 * Every /img request used to be a fresh S3 GetObject (a network round trip plus
 * the whole download) even for a photo served a second earlier. Keys are unique
 * per upload and never change, so a copy kept in memory can never go stale.
 * Only whole images are kept (films are streamed with Range and are too large);
 * the least recently used entries are dropped past the byte budget.
 */
export type CachedObject = { body: Buffer; contentType: string; etag: string; cacheControl: string };

const MAX_BYTES = Number(process.env.IMG_CACHE_MB ?? 200) * 1024 * 1024;
const MAX_ITEM_BYTES = 8 * 1024 * 1024;

const entries = new Map<string, CachedObject>();
let total = 0;

export const objectCache = {
  /** Whether an object of this type and size is worth keeping. */
  accepts(contentType: string | undefined, size: number) {
    return Boolean(contentType?.startsWith("image/")) && size > 0 && size <= MAX_ITEM_BYTES && MAX_BYTES > 0;
  },

  get(key: string) {
    const hit = entries.get(key);
    if (!hit) return undefined;
    // Re-insert so Map order tracks recency (oldest first).
    entries.delete(key);
    entries.set(key, hit);
    return hit;
  },

  set(key: string, value: CachedObject) {
    if (!this.accepts(value.contentType, value.body.length)) return;
    this.delete(key);
    entries.set(key, value);
    total += value.body.length;
    for (const [k, v] of entries) {
      if (total <= MAX_BYTES) break;
      entries.delete(k);
      total -= v.body.length;
    }
  },

  delete(key: string) {
    const old = entries.get(key);
    if (!old) return;
    entries.delete(key);
    total -= old.body.length;
  },
};
