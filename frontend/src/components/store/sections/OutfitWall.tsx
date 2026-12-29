"use client";

import { useState } from "react";
import ShopGrid from "@/components/store/ShopGrid";
import type { Piece } from "@/lib/store/catalogue";

type Side = "all" | "bride" | "groom";

/** Hers, his, hers, his, then the rest of the longer list; a piece for both appears once. */
const together = (bride: Piece[], groom: Piece[]) => [
  ...new Set(Array.from({ length: Math.max(bride.length, groom.length) }, (_, i) => [bride[i], groom[i]]).flat().filter(Boolean)),
];

/** The wall of wedding outfits and the buttons that show one side of it. */
export default function OutfitWall({ bride, groom, labels }: { bride: Piece[]; groom: Piece[]; labels: Record<Side, string> }) {
  const [side, setSide] = useState<Side>("all");
  const lists: Record<Side, Piece[]> = { all: together(bride, groom), bride, groom };
  // In the Studio's preview a side can lose its last outfit while it is open.
  const open = lists[side].length ? side : "all";
  const both = bride.length > 0 && groom.length > 0;
  return (
    <>
      {both ? (
        <div className="flex flex-wrap items-center justify-center px-4 pb-7 pt-3 lg:pb-9">
          {(["all", "bride", "groom"] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={open === k}
              onClick={() => setSide(k)}
              className={`action inline-flex min-h-11 min-w-20 items-center justify-center px-5 text-ui transition-colors duration-300 lg:min-w-28 ${open === k ? "bg-burgundy text-ivory" : "bg-champagne/45 text-ink hover:bg-champagne"}`}
            >
              {labels[k]}
            </button>
          ))}
          <p className="sr-only" aria-live="polite">
            {lists[open].length} {lists[open].length === 1 ? "outfit" : "outfits"}
          </p>
        </div>
      ) : (
        <div className="h-6" />
      )}
      <ShopGrid pieces={lists[open]} centred edge />
    </>
  );
}
