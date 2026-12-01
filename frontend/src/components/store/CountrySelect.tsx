"use client";

import { useStore } from "@/context/StoreContext";
import { REGIONS, type RegionCode } from "@/lib/store/region";

/** Country / currency picker. Compact in the header, labelled in the footer. */
export default function CountrySelect({
  id,
  compact = false,
  className = "",
}: {
  id?: string;
  compact?: boolean;
  className?: string;
}) {
  const { region, setRegion } = useStore();
  return (
    <label className={`relative inline-flex items-center ${className}`}>
      <span className="sr-only">Country and currency</span>
      <select
        id={id}
        value={region.code}
        onChange={(e) => setRegion(e.target.value as RegionCode)}
        className={
          compact
            ? "min-h-11 cursor-pointer appearance-none bg-transparent pr-1 text-[0.78rem] font-semibold tracking-[0.08em] text-ink hover:text-rose focus-visible:text-rose"
            : "field cursor-pointer pr-8"
        }
      >
        {REGIONS.map((r) => (
          <option key={r.code} value={r.code}>
            {compact ? `${r.code} · ${r.currency}` : `${r.country} (${r.currency})`}
          </option>
        ))}
      </select>
    </label>
  );
}
