"use client";

import Image, { type ImageLoader } from "next/image";
import { useState } from "react";
import CropFrame from "@/components/CropFrame";
import { splitCrop } from "@/lib/crop";
import { fitProxy, onProxy, proxied } from "@/lib/photoSizes";

type Props = {
  src?: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  /** CSS object-position; a photo cropped in the Studio is centred on its crop instead. */
  position?: string;
  /** "contain" shows all of it instead of filling the frame. */
  fit?: "cover" | "contain";
  onFailure?: () => void;
  /** Shown on the champagne panel when the photograph is missing. */
  label?: string;
};

/** Every width in a `sizes` list, larger: a cropped photo is drawn bigger than its frame. */
const enlarge = (sizes: string, by: number) =>
  sizes.replace(/([\d.]+)(vw|rem|px)(?=\s*(?:,|$))/g, (_, n: string, unit: string) => `${Math.ceil(Number(n) * by)}${unit}`);

/** Library photos come straight from the API in the size the screen needs. */
const fromApi: ImageLoader = ({ src, width }) => proxied(src, fitProxy(width));
/** An API on this computer is out of reach for a phone on the same Wi-Fi, so there Next still passes the photo on. */
const THIS_COMPUTER = /^https?:\/\/(localhost|127\.0\.0\.1)[:/]/;
export const source = (file: string) =>
  !onProxy(file) ? { src: file } : THIS_COMPUTER.test(file) ? { src: proxied(file, 2048) } : { src: file, loader: fromApi };

/**
 * A photograph that fills its (relative) parent. When the file is missing
 * it falls back to a calm champagne panel instead of a broken image.
 */
export default function Photo({ src, alt, sizes, priority, className = "", position, fit = "cover", label, onFailure }: Props) {
  // Remembers which file failed, so a different photo gets its own chance.
  const [failed, setFailed] = useState<string | null>(null);

  if (!src || failed === src) {
    return (
      <div
        role={alt ? "img" : undefined}
        aria-label={alt || undefined}
        className={`absolute inset-0 grid place-items-center bg-champagne ${className}`}
      >
        {label ? (
          <span className="px-4 text-center font-serif text-lead italic text-burgundy/50">{label}</span>
        ) : null}
      </div>
    );
  }

  const { src: file, crop } = splitCrop(src);
  const onError = () => {
    setFailed(src);
    onFailure?.();
  };
  if (crop) {
    return (
      <CropFrame crop={crop} fit={fit} className={`bg-champagne ${className}`}>
        <Image {...source(file)} alt={alt} fill sizes={enlarge(sizes, 100 / crop.width)} priority={priority} onError={onError} className="object-cover" />
      </CropFrame>
    );
  }
  return (
    <Image
      {...source(file)}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      onError={onError}
      className={`${fit === "contain" ? "object-contain" : "object-cover"} bg-champagne ${className}`}
      style={position ? { objectPosition: position } : undefined}
    />
  );
}
