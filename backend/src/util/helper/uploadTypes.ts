/** MIME types accepted by the media library. */
export const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);

/**
 * Video MIME types. Includes QuickTime (.mov) — many phones export that —
 * plus empty-ish Windows reports for .mp4.
 */
export const ALLOWED_VIDEO_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/x-m4v",
  "application/mp4",
]);

const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"]);
const VIDEO_EXT = new Set([".mp4", ".webm", ".mov", ".m4v"]);

function extOf(name: string) {
  const i = name.lastIndexOf(".");
  return i >= 0 ? name.slice(i).toLowerCase() : "";
}

/** True when the browser-reported type or the filename looks like an allowed image. */
export function isAllowedImage(mime: string, originalName: string) {
  if (ALLOWED_IMAGE_TYPES.has(mime)) return true;
  if (mime.startsWith("image/") && IMAGE_EXT.has(extOf(originalName))) return true;
  return IMAGE_EXT.has(extOf(originalName)) && (!mime || mime === "application/octet-stream");
}

/** True when the browser-reported type or the filename looks like an allowed video. */
export function isAllowedVideo(mime: string, originalName: string) {
  if (ALLOWED_VIDEO_TYPES.has(mime)) return true;
  if (mime.startsWith("video/") && VIDEO_EXT.has(extOf(originalName))) return true;
  return VIDEO_EXT.has(extOf(originalName)) && (!mime || mime === "application/octet-stream");
}

export function isAllowedUpload(mime: string, originalName: string) {
  return isAllowedImage(mime, originalName) || isAllowedVideo(mime, originalName);
}

const ascii = (buf: Buffer, start: number, end: number) => buf.subarray(start, end).toString("latin1");

/** Image "brands" of the ISO media format (AVIF and HEIF stills); every other brand is a video. */
const STILL_BRANDS = new Set(["avif", "avis", "mif1", "msf1"]);
/** First atoms of a QuickTime file that does not start with "ftyp" (older .mov). */
const MOV_ATOMS = new Set(["moov", "mdat", "wide", "free", "skip", "pnot"]);

/**
 * The real type of a file from its first bytes, so a renamed text file or an
 * empty one is refused whatever name or type the browser reported.
 * Returns null for anything that is not an image or video the library takes.
 */
export function sniffType(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (ascii(buf, 0, 6) === "GIF87a" || ascii(buf, 0, 6) === "GIF89a") return "image/gif";
  if (ascii(buf, 0, 4) === "RIFF" && ascii(buf, 8, 12) === "WEBP") return "image/webp";
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return "video/webm";
  const box = ascii(buf, 4, 8);
  if (box === "ftyp") {
    const brand = ascii(buf, 8, 12).trim();
    if (STILL_BRANDS.has(brand)) return "image/avif";
    return brand === "qt" ? "video/quicktime" : "video/mp4";
  }
  if (MOV_ATOMS.has(box)) return "video/quicktime";
  return null;
}

/**
 * The type to store a file under: what the browser said when the contents agree
 * (keeping e.g. video/quicktime), else what the contents are. Throws a plain
 * message for empty files and files that are not really images or videos.
 */
export function verifiedType(buf: Buffer, reported: string): string {
  if (!buf.length) throw new Error("This file is empty. Choose the photo or video again.");
  const real = sniffType(buf);
  if (!real) throw new Error("This file is not a photo or video we can use. Upload a JPG, PNG, WebP, AVIF, GIF, MP4, MOV or WebM.");
  const sameKind = real.split("/")[0] === reported.split("/")[0];
  const reportedAllowed = ALLOWED_IMAGE_TYPES.has(reported) || ALLOWED_VIDEO_TYPES.has(reported);
  return sameKind && reportedAllowed && real.startsWith("video/") ? reported : real;
}
