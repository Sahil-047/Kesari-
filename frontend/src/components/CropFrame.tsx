import type { ReactNode } from "react";
import type { Crop } from "@/lib/crop";

/**
 * Shows one part of a photo, treated as if it were the whole picture: it covers
 * the (relative) parent, or fits inside it with `fit="contain"`. The child is the
 * original image, filling the innermost box. Used by the storefront and the Studio.
 */
export default function CropFrame({ crop, fit = "cover", className = "", children }: { crop: Crop; fit?: "cover" | "contain"; className?: string; children: ReactNode }) {
  const { x, y, width, height, ratio } = crop;
  const byHeight = `${ratio * 100}cqh`;
  return (
    <span className={className} style={{ position: "absolute", inset: 0, display: "block", overflow: "hidden", containerType: "size" }}>
      <span
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          display: "block",
          overflow: "hidden",
          // The extra pixel hides the hairline that rounding can leave at an edge.
          width: fit === "cover" ? `calc(max(100cqw, ${byHeight}) + 1px)` : `min(100cqw, ${byHeight})`,
          aspectRatio: ratio,
          transform: "translate(-50%, -50%)",
        }}
      >
        <span
          style={{
            position: "absolute",
            display: "block",
            left: `${(-x / width) * 100}%`,
            top: `${(-y / height) * 100}%`,
            width: `${10000 / width}%`,
            height: `${10000 / height}%`,
          }}
        >
          {children}
        </span>
      </span>
    </span>
  );
}
