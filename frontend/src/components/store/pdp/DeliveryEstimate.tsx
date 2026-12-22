"use client";

import { useState, type FormEvent } from "react";
import CountrySelect from "@/components/store/CountrySelect";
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
      return;
    }
    setError(null);
    const fmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });
    setResult(`If dispatched today, estimated delivery to ${pin} is between ${fmt.format(addWorkingDays(lo))} and ${fmt.format(addWorkingDays(hi))}. Please contact our team to confirm.`);
  };

  return (
    <div className="border border-hairline p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[0.78rem] font-semibold uppercase tracking-[0.14em] text-ink">Delivery estimate</p>
        <CountrySelect compact />
      </div>
      <p className="mt-1 text-[0.95rem] text-ink-muted">
        {ready
          ? `Estimated transit to ${region.country}: ${lo}–${hi} working days after dispatch. Delivery depends on the destination and courier.`
          : `Estimated production: ${MADE_TO_ORDER_WEEKS.join("–")} weeks from confirmed order, subject to design and customisation. Shipping and transit to ${region.country} are additional.`}
      </p>
      {ready && region.code === "IN" ? (
        <>
          <form onSubmit={check} className="mt-3 flex items-end gap-3">
            <label className="flex-1">
              <span className="sr-only">Pincode</span>
              <input
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value.replace(/\D/g, "").slice(0, 6));
                  setResult(null);
                  setError(null);
                }}
                inputMode="numeric"
                autoComplete="postal-code"
                placeholder="Pincode"
                className="field !min-h-11"
                aria-invalid={Boolean(error)}
                aria-describedby="pin-msg"
              />
            </label>
            <button type="submit" className="text-link">
              Check
            </button>
          </form>
          <p id="pin-msg" className={`mt-2 text-sm ${error ? "text-rose" : "text-ink"}`} role="status">
            {error ?? result}
          </p>
        </>
      ) : null}
    </div>
  );
}
