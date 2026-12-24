"use client";

import Image from "next/image";
import { useState } from "react";

type Props = {
  src?: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  /** CSS object-position */
  position?: string;
  onFailure?: () => void;
  /** Shown on the champagne panel when the photograph is missing. */
  label?: string;
};

/**
 * A photograph that fills its (relative) parent. When the file is missing
 * it falls back to a calm champagne panel instead of a broken image.
 */
export default function Photo({ src, alt, sizes, priority, className = "", position, label, onFailure }: Props) {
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

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      onError={() => {
        setFailed(src);
        onFailure?.();
      }}
      className={`object-cover bg-champagne ${className}`}
      style={position ? { objectPosition: position } : undefined}
    />
  );
}
