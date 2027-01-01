"use client";

import { useEffect, useRef, useState } from "react";
import Photo from "@/components/store/Photo";
import { SHOP } from "@/lib/store/shopFont";

const POSITION: Record<string, string> = { top: "50% 0%", middle: "50% 50%", bottom: "50% 100%" };

type BannerProps = {
  video?: string;
  image?: string;
  fallbacks?: (string | undefined)[];
  focus?: string;
};

/** Keep the banner photo visible until the film actually starts playing. */
export default function VideoBanner({ video, image, fallbacks = [], focus = "" }: BannerProps) {
  const position = POSITION[focus] ?? POSITION.middle;
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState<string[]>([]);
  const [playing, setPlaying] = useState<string>();
  const photo = [image, ...fallbacks].find((url) => url && !failed.includes(url));
  const film = video && !failed.includes(video) ? video : undefined;

  useEffect(() => {
    const player = ref.current;
    if (!player || !film) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      if (motion.matches) {
        player.pause();
      } else {
        player.play().catch(() => {
          // Autoplay may be blocked. Leave the poster visible.
        });
      }
    };
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, [film]);

  if (!film && !photo) return null;
  return (
    <div className={`${SHOP} relative aspect-[calc(16/9/var(--tall,1))] overflow-hidden bg-champagne`}>
      {photo ? (
        <Photo src={photo} alt="" sizes="100vw" priority position={position} onFailure={() => setFailed((urls) => [...urls, photo])} />
      ) : null}
      {film ? (
        <video
          key={film}
          ref={ref}
          src={film}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: position, opacity: photo && playing !== film ? 0 : 1 }}
          poster={photo}
          onPlaying={() => setPlaying(film)}
          onPause={() => setPlaying(undefined)}
          onError={() => setFailed((urls) => [...urls, film])}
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
