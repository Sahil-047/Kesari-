"use client";

import { useState, type FormEvent } from "react";
import CountrySelect from "@/components/store/CountrySelect";
import { nudge } from "@/lib/store/forms";
import { useStore } from "@/context/StoreContext";
import type { Status } from "@/lib/store/catalogue";
import { MADE_TO_ORDER_WEEKS } from "@/lib/store/region";

function addWorkingDays(days: number) {
  const d = new Date();
  while (days > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) days -= 1;
  }
  return d;
}

/** 8 · Delivery estimate by country or pincode. Windows are configured in lib/store/region.ts. */
export default function DeliveryEstimate({ status }: { status: Status }) {
  const { region } = useStore();
  const [pin, setPin] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [lo, hi] = region.readyDays;
  const ready = status === "ready";

  const check = (e: FormEvent) => {
    e.preventDefault();
    if (!/^[1-9]\d{5}$/.test(pin)) {
      setError("Enter a 6-digit pincode.");
      setResult(null);
      nudge(document.querySelector("#pincode"));
      return;
    }
    setError(null);
    const fmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });
    setResult(`If dispatched today, estimated delivery to ${pin} is between ${fmt.format(addWorkingDays(lo))} and ${fmt.format(addWorkingDays(hi))}. Please contact our team to confirm.`);
  };

  return (
    <div className="bg-champagne/45 px-4 py-4 lg:px-5">
      <div className="flex items-center justify-between gap-4">
        <p className="text-[1rem] leading-snug text-ink">
          {ready
            ? `Estimated transit: ${lo}–${hi} working days after dispatch`
            : `Estimated production: ${MADE_TO_ORDER_WEEKS.join("–")} weeks from confirmed order`}
        </p>
        <CountrySelect />
      </div>
      <p className="mt-1 text-[0.9375rem] leading-relaxed text-ink-muted">
        {ready
          ? `Estimates for ${region.country} depend on the destination and courier.`
          : `Production depends on design and customisation. Shipping and transit to ${region.country} are additional.`}
      </p>
      {ready && region.code === "IN" ? (
        <>
          <form onSubmit={check} className="mt-2 flex">
            <input
              id="pincode"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value.replace(/\D/g, "").slice(0, 6));
                setResult(null);
                setError(null);
              }}
              inputMode="numeric"
              autoComplete="postal-code"
              aria-label="Pincode"
              placeholder="Pincode"
              className="min-h-11 min-w-0 flex-1 bg-ivory px-4 text-[1rem] placeholder:text-ink-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-burgundy"
              aria-invalid={Boolean(error)}
              aria-describedby="pin-msg"
            />
            <button type="submit" className="min-h-11 bg-ivory px-5 text-[0.9375rem] text-burgundy transition-colors duration-300 hover:bg-burgundy hover:text-ivory">
              Check
            </button>
          </form>
          <p key={error ?? result} id="pin-msg" className={`field-problem text-[0.9375rem] empty:hidden ${error ? "text-rose" : "text-ink"} mt-3`} role="status">
            {error ?? result}
          </p>
        </>
      ) : null}
    </div>
  );
}
