"use client";

import { useEffect, useRef } from "react";
import { CloseIcon } from "@/components/store/icons";
import { SHOP } from "@/lib/store/shopFont";
import SizeTable from "./SizeTable";

/** Fit guide, as written in the Studio. */
export default function SizeGuide({ title, table, note, menswear, onClose }: { title: string; table: string[][]; note: string; menswear: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="size-guide-title"
      className={`${SHOP} pdp-info m-auto w-[min(94vw,600px)] bg-ivory p-0 text-ink backdrop:bg-ink/40`}
    >
      <div className="p-6 sm:p-8">
        <div className="flex items-start justify-between">
          <h2 id="size-guide-title" className="text-h3 font-medium leading-tight tracking-[-0.02em] text-burgundy">
            {title}
          </h2>
          <button type="button" onClick={onClose} className="-mr-3 -mt-2 grid h-11 w-11 place-items-center hover:text-rose" aria-label="Close size guide">
            <CloseIcon />
          </button>
        </div>
        <SizeTable table={table} menswear={menswear} className="mt-6" />
        {note ? <p className="mt-5 whitespace-pre-line text-ui leading-relaxed text-ink-muted">{note}</p> : null}
      </div>
    </dialog>
  );
}
