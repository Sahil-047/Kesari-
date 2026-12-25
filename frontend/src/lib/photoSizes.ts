/**
 * Library photos on the API's /img route, which serves small copies of them: /img/<key>?w=640.
 *
 * Originals are up to 35 MB. Next's own resizer has to download one whole within a fixed 7 seconds
 * and otherwise leaves the photo blank, so photos on /img are asked for in the right size instead.
 */

// Widths the API makes (backend util/helper/thumbnail.ts).
const WIDTHS = [64, 128, 256, 384, 640, 828, 1080, 1600, 2048, 3840];
const RESIZABLE = /\.(jpe?g|png|webp|avif|gif|tiff?)$/i;

/** Hosts that serve library files (see imgRemotePatterns in next.config). */
function mediaOrigins() {
  const out = new Set(["http://localhost:4000", "http://127.0.0.1:4000"]);
  for (const v of [process.env.NEXT_PUBLIC_API_URL, process.env.NEXT_PUBLIC_MEDIA_URL]) {
    if (v && URL.canParse(v)) out.add(new URL(v).origin);
  }
  return out;
}
export const ORIGINS = mediaOrigins();

/** Whether the API can serve `url` in other sizes. */
export function onProxy(url: string) {
  if (!URL.canParse(url)) return false;
  const u = new URL(url);
  return ORIGINS.has(u.origin) && u.pathname.startsWith("/img/") && RESIZABLE.test(u.pathname);
}

/** The smallest copy at least `px` wide. */
export const fitProxy = (px: number) => WIDTHS.find((w) => w >= px) ?? WIDTHS[WIDTHS.length - 1];

export const proxied = (url: string, w: number) => `${url}${url.includes("?") ? "&" : "?"}w=${w}`;
