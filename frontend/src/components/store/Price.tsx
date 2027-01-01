"use client";

import { useSite } from "@/context/CatalogueContext";
import { useStore } from "@/context/StoreContext";

/**
 * A price as it stands everywhere on the site: what the piece costs, the price before
 * the sale with a line through it, and the tax line under it (Studio, Product page).
 */
export default function Price({ now, was, className = "", note = true }: { now: number; was?: number; className?: string; note?: boolean }) {
  const { price } = useStore();
  const { words } = useSite().productPage;
  return (
    <span className="block">
      <span className={`price block tabular-nums ${className}`}>
        {price(now)}
        {was && now ? (
          <>
            {" "}
            <s className="ml-1 whitespace-nowrap text-[0.85em] font-normal text-ink-muted">
              <span className="sr-only">Before the sale </span>
              {price(was)}
            </s>
            {words.saleLabel ? <span className="ml-2 inline-block whitespace-nowrap text-[0.75em] font-semibold text-rose">{words.saleLabel}</span> : null}
          </>
        ) : null}
      </span>
      {note && now && words.taxNote ? <span className="tax-note block text-fine font-normal leading-[max(1.25rem,1.3em)] tracking-normal text-ink-muted">{words.taxNote}</span> : null}
    </span>
  );
}
