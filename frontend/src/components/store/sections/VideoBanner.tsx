"use client";

import { useEffect, useRef } from "react";
import Photo from "@/components/store/Photo";
import { SHOP } from "@/lib/store/shopFont";

const POSITION: Record<string, string> = { top: "50% 0%", middle: "50% 50%", bottom: "50% 100%" };

/**
 * A silent 16:9 film, edge to edge, with nothing written on it: the page's title
 * follows below it.
 * The photo shows until the film plays, or instead of it.
 */
export default function VideoBanner({ video, image, focus = "" }: { video?: string; image?: string; focus?: string }) {
  const position = POSITION[focus] ?? POSITION.middle;
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) ref.current?.pause();
  }, [video]);

  if (!video && !image) return null;
  return (
    <div className={`${SHOP} relative aspect-video overflow-hidden bg-champagne`}>
      {image ? <Photo src={image} alt="" sizes="100vw" priority position={position} /> : null}
      {video ? (
        <video
          ref={ref}
          src={video}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: position }}
          poster={image || undefined}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden
        />
      ) : null}
    </div>
  );
}
