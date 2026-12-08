/**
 * Small, cached thumbnails for the Studio.
 *
 * Library URLs point at the original upload (often several MB). Thumbnails go
 * through Next's image optimizer instead: it resizes once, converts to AVIF/WebP
 * and keeps the result on disk for a month (next.config images.minimumCacheTTL),
 * so a 4 MB photo becomes a ~15 KB tile.
 */

// next.config.ts default widths (imageSizes + deviceSizes); the optimizer only accepts these.
const WIDTHS = [16, 32, 48, 64, 96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920, 2048, 3840];

/** Hosts next.config allows the optimizer to fetch from (see imgRemotePatterns). */
function allowedOrigins() {
  const out = new Set(["http://localhost:4000", "http://127.0.0.1:4000"]);
  for (const v of [process.env.NEXT_PUBLIC_API_URL, process.env.NEXT_PUBLIC_MEDIA_URL]) {
    if (v && URL.canParse(v)) out.add(new URL(v).origin);
  }
  return out;
}
const ORIGINS = allowedOrigins();

function optimizable(url: string) {
  if (url.startsWith("/") && !url.startsWith("//")) return !/\.svg($|\?)/i.test(url);
  if (!URL.canParse(url)) return false;
  const u = new URL(url);
  if (u.pathname.toLowerCase().endsWith(".svg")) return false;
  // Same rule as remotePatterns: the API serves media under /img/; a CDN serves any path.
  const media = process.env.NEXT_PUBLIC_MEDIA_URL;
  if (media && URL.canParse(media) && new URL(media).origin === u.origin) return true;
  return ORIGINS.has(u.origin) && u.pathname.startsWith("/img/");
}

const fit = (px: number) => WIDTHS.find((w) => w >= px) ?? WIDTHS[WIDTHS.length - 1];
const optimized = (url: string, w: number) => `/_next/image?url=${encodeURIComponent(url)}&w=${w}&q=75`;

// Widths the API's /img proxy resizes to (backend util/helper/thumbnail.ts).
const PROXY_WIDTHS = [64, 128, 256, 384, 640, 828, 1080, 1600];
const RESIZABLE = /\.(jpe?g|png|webp|avif|gif|tiff?)$/i;

/** Library files on the API's /img proxy: it resizes them itself, next to the bucket. */
function onProxy(url: string) {
  if (!URL.canParse(url)) return false;
  const u = new URL(url);
  return ORIGINS.has(u.origin) && u.pathname.startsWith("/img/") && RESIZABLE.test(u.pathname);
}
const proxied = (url: string, w: number) => `${url}${url.includes("?") ? "&" : "?"}w=${w}`;
const fitProxy = (px: number) => PROXY_WIDTHS.find((w) => w >= px) ?? PROXY_WIDTHS[PROXY_WIDTHS.length - 1];

/** `src` + `srcSet` for an image shown `px` CSS pixels wide (1x and 2x screens). */
export function thumbSources(url: string, px: number): { src: string; srcSet?: string } {
  const [make, pick] = onProxy(url) ? [proxied, fitProxy] : optimizable(url) ? [optimized, fit] : [null, fit];
  if (!make) return { src: url };
  const one = pick(px);
  const two = pick(px * 2);
  return { src: make(url, one), srcSet: two === one ? undefined : `${make(url, one)} 1x, ${make(url, two)} 2x` };
}

/**
 * Files just uploaded from this tab: their URL → a local blob of the same file,
 * so the new tile shows at once instead of waiting for the first CDN/optimizer
 * fetch. Lives as long as the tab (a handful of blobs per session).
 */
const local = new Map<string, string>();

export function rememberLocal(url: string, file: File) {
  if (!file.type.startsWith("image/") || local.has(url)) return;
  local.set(url, URL.createObjectURL(file));
}

export function localPreview(url: string | undefined) {
  return url ? local.get(url) : undefined;
}

/** Asks the optimizer for the thumbnail in the background so the next view is a cache hit. */
export function warmThumb(url: string, px: number) {
  if (typeof window === "undefined" || (!onProxy(url) && !optimizable(url))) return;
  const { src, srcSet } = thumbSources(url, px);
  const img = new window.Image();
  if (srcSet) img.srcset = srcSet;
  img.src = src;
}

/**
 * Props for a plain <img> showing `url` about `px` wide: resized through the
 * optimizer, falling back to the original file if the optimizer cannot load it.
 */
export function resized(url: string, px: number) {
  const local = localPreview(url);
  const { src, srcSet } = local ? { src: local, srcSet: undefined } : thumbSources(url, px);
  return {
    src,
    srcSet,
    decoding: "async" as const,
    onError: (e: { currentTarget: HTMLImageElement }) => {
      const img = e.currentTarget;
      if (img.getAttribute("src") === url) return;
      img.removeAttribute("srcset");
      img.src = url;
    },
  };
}
