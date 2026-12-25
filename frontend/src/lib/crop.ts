/**
 * A crop is only a description of which part of a photo to show. The file in the
 * library is never changed and no second file is made: pages draw the original,
 * larger than its frame, with the rest hidden (components/CropFrame.tsx).
 *
 * The Studio stores it beside the photo it belongs to, so one photo can be framed
 * differently in each place it is used. On the storefront photos travel as plain
 * URLs, so the crop rides along in the part after "#", which is never requested.
 */
export type Crop = {
  /** The part shown, in percent of the whole photo. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Its width divided by its height, in pixels. */
  ratio: number;
};

const MARK = "#crop=";

export const withCrop = (url: string, crop?: Crop | null) =>
  url && crop ? `${url}${MARK}${[crop.x, crop.y, crop.width, crop.height, crop.ratio].join(",")}` : url;

/** The file's own address, and the crop it carries. */
export function splitCrop(url: string): { src: string; crop?: Crop } {
  const at = url.indexOf(MARK);
  if (at < 0) return { src: url };
  const src = url.slice(0, at);
  const [x, y, width, height, ratio] = url.slice(at + MARK.length).split(",").map(Number);
  const usable = [x, y, width, height, ratio].every(Number.isFinite) && width > 0 && height > 0 && ratio > 0;
  return usable ? { src, crop: { x, y, width, height, ratio } } : { src };
}
