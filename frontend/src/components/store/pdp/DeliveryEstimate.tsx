"use client";

import { useState, type FormEvent } from "react";
import CountrySelect from "@/components/store/CountrySelect";
import { useStore } from "@/context/StoreContext";
import type { Status } from "@/lib/store/catalogue";

function addDays(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

/** 8 · Delivery estimate by country or pincode. Windows are configured in lib/store/region.ts. */
export default function DeliveryEstimate({ status }: { status: Status }) {
  const { region } = useStore();
  const [pin, setPin] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [lo, hi] = status === "ready" ? region.readyDays : region.madeWeeks.map((w) => w * 7);
  const span =
    status === "ready"
      ? `${region.readyDays[0]}–${region.readyDays[1]} working days`
      : `${region.madeWeeks[0]}–${region.madeWeeks[1]} weeks`;

  const check = (e: FormEvent) => {
    e.preventDefault();
    if (!/^[1-9]\d{5}$/.test(pin)) {
      setError("Enter a 6-digit pincode.");
      setResult(null);
      return;
    }
    setError(null);
    const fmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });
    setResult(`Arrives between ${fmt.format(addDays(lo))} and ${fmt.format(addDays(hi))} to ${pin}.`);
  };

  return (
    <div className="border border-hairline p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[0.78rem] font-semibold uppercase tracking-[0.14em] text-ink">Delivery estimate</p>
        <CountrySelect compact />
      </div>
      <p className="mt-1 text-[0.95rem] text-ink-muted">
        {status === "ready" ? "Dispatched from Ahmedabad, delivered in " : "Made for you and delivered in "}
        {span} to {region.country}.
      </p>
      {region.code === "IN" ? (
        <form onSubmit={check} className="mt-3 flex items-end gap-3">
          <label className="flex-1">
            <span className="sr-only">Pincode</span>
            <input
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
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
      ) : null}
      <p id="pin-msg" className={`mt-2 text-sm ${error ? "text-rose" : "text-ink"}`} role="status">
        {error ?? result}
      </p>
    </div>
  );
}
