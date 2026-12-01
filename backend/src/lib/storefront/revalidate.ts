import config from "../../config/index.js";
import logger from "../winston/logger.js";

/**
 * Tells the storefront which cache tags changed, so statically rendered pages
 * refresh within seconds of a save instead of waiting for their cache to expire.
 * Callers may ignore the promise: a failed call never throws or fails the admin request.
 */
export function revalidateStorefront(...tags: string[]): Promise<void> {
  const { url, revalidateSecret } = config.storefrontConfig;
  if (!url || !revalidateSecret || !tags.length) return Promise.resolve();

  return fetch(new URL("/api/revalidate", url), {
    method: "POST",
    headers: { "content-type": "application/json", "x-revalidate-secret": revalidateSecret },
    body: JSON.stringify({ tags: [...new Set(tags)] }),
    signal: AbortSignal.timeout(5000),
  })
    .then((res) => {
      if (!res.ok) logger.warn("Storefront revalidate failed", { status: res.status, tags });
    })
    .catch((error: unknown) => {
      logger.warn("Storefront revalidate unreachable", { error: String(error), tags });
    });
}
