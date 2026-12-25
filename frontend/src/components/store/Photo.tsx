"use client";

import Image from "next/image";
import { useState } from "react";
import CropFrame from "@/components/CropFrame";
import { splitCrop } from "@/lib/crop";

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
        <Image src={file} alt={alt} fill sizes={enlarge(sizes, 100 / crop.width)} priority={priority} onError={onError} className="object-cover" />
      </CropFrame>
    );
  }
  return (
    <Image
      src={file}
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
