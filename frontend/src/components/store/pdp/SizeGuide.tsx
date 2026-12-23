"use client";

import { useEffect, useRef } from "react";
import { CloseIcon } from "@/components/store/icons";
import { SHOP } from "@/lib/store/shopFont";

const WOMEN = [
  ["XS", "32", "26", "35"],
  ["S", "34", "28", "37"],
  ["M", "36", "30", "39"],
  ["L", "38", "32", "41"],
  ["XL", "40", "34", "43"],
];
const MEN = [
  ["XS", "36", "30", "15"],
  ["S", "38", "32", "15.5"],
  ["M", "40", "34", "16"],
  ["L", "42", "36", "16.5"],
  ["XL", "44", "38", "17"],
];

/** Fit guide. Indicative body measurements; the atelier confirms at fitting. */
export default function SizeGuide({ menswear, onClose }: { menswear: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  const head = menswear ? ["Size", "Chest", "Waist", "Collar"] : ["Size", "Bust", "Waist", "Hip"];
  const rows = menswear ? MEN : WOMEN;

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="size-guide-title"
      className={`${SHOP} m-auto w-[min(94vw,600px)] bg-ivory p-0 text-ink backdrop:bg-ink/40`}
    >
      <div className="p-6 sm:p-8">
        <div className="flex items-start justify-between">
          <h2 id="size-guide-title" className="text-[2.25rem] font-medium leading-tight tracking-[-0.02em] text-burgundy">
            Size guide
          </h2>
          <button type="button" onClick={onClose} className="-mr-3 -mt-2 grid h-11 w-11 place-items-center hover:text-rose" aria-label="Close size guide">
            <CloseIcon />
          </button>
        </div>
        <table className="mt-6 w-full text-left text-[1rem] tabular-nums">
          <caption className="sr-only">Body measurements in inches</caption>
          <thead>
            <tr>
              {head.map((h) => (
                <th key={h} scope="col" className="px-4 pb-3 text-[0.9375rem] font-normal text-ink-muted">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[0]} className="odd:bg-champagne/45">
                <th scope="row" className="px-4 py-3.5 font-normal text-burgundy">
                  {r[0]}
                </th>
                {r.slice(1).map((v, i) => (
                  <td key={i} className="px-4 py-3.5">
                    {v}″
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-5 text-[0.9375rem] leading-relaxed text-ink-muted">
          Body measurements in inches, indicative. Every piece is finished by hand, so the atelier confirms your
          measurements before cutting. Between sizes, or outside this range, choose Custom size.
        </p>
      </div>
    </dialog>
  );
}
