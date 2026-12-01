import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";

/**
 * Webhook the API calls after any catalogue or page change:
 *   POST /api/revalidate  { tags: ["catalogue", "page:home"] }
 *   header x-revalidate-secret: REVALIDATE_SECRET
 * Expires those cache entries immediately, so the next visit renders fresh
 * data and the CDN picks it up on its next fetch.
 */
const TAG = /^(catalogue|page:[a-z-]{2,40})$/;

function authorised(header: string | null) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || !header) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  if (!authorised(request.headers.get("x-revalidate-secret"))) {
    return Response.json({ ok: false }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as { tags?: unknown } | null;
  const tags = Array.isArray(body?.tags) ? body.tags.filter((t): t is string => typeof t === "string" && TAG.test(t)) : [];
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
  return Response.json({ ok: true, tags });
}
